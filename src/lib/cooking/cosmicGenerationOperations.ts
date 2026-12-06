/**
 * Phase 45 Follow-Through — Durable Cosmic Generation Operations.
 *
 * PostgreSQL-backed `(user_id, operation_key)` durability (`cosmic_generation_operations`),
 * 90-second stale-lock recovery threshold, request fingerprint isolation,
 * and automatic token refund reconciliation on generation failure.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { tokenEconomy } from "@/services/TokenEconomyService";
import type { TokenType } from "@/types/economy";
import { findCosmicDebitGroup } from "./cosmicDebit";
import { storableJson, storableText } from "./cosmicStorable";
import type { PoolClient } from "pg";

export const COSMIC_GENERATION_STALE_LOCK_SECONDS = 90;

export const CosmicOperationStatusSchema = z.enum(["claimed", "debited", "generating", "completed", "refund_pending", "refunded", "failed"]);

export type CosmicOperationStatus = z.infer<typeof CosmicOperationStatusSchema>;

export interface CosmicGenerationOperationRow {
  operationKey: string;
  userId: string;
  status: CosmicOperationStatus;
  requestFingerprint: string;
  recipeId: string | null;
  debitTxId: string | null;
  refundTxId: string | null;
  errorMessage: string | null;
  responsePayload: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export type ClaimOperationResult =
  | { outcome: "claimed"; operation: CosmicGenerationOperationRow; recoveredStaleLock: boolean }
  | { outcome: "replayed"; operation: CosmicGenerationOperationRow }
  | { outcome: "in_progress"; operation: CosmicGenerationOperationRow }
  | { outcome: "fingerprint_mismatch"; operation: CosmicGenerationOperationRow };

interface DbOperationRow {
  operation_key: string;
  user_id: string;
  status: string;
  request_fingerprint: string;
  recipe_id: string | null;
  debit_tx_id: string | null;
  refund_tx_id: string | null;
  error_message: string | null;
  response_payload: unknown;
  created_at: Date | string;
  updated_at: Date | string;
  expires_at: Date | string;
  recovered_stale?: boolean;
}

function toIso(value?: Date | string): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapDbRow(row: DbOperationRow): CosmicGenerationOperationRow {
  const statusParsed = CosmicOperationStatusSchema.safeParse(row.status);
  const payloadParsed = z.record(z.string(), z.unknown()).safeParse(row.response_payload);
  return {
    operationKey: row.operation_key,
    userId: row.user_id,
    status: statusParsed.success ? statusParsed.data : "claimed",
    requestFingerprint: row.request_fingerprint,
    recipeId: row.recipe_id ?? null,
    debitTxId: row.debit_tx_id ?? null,
    refundTxId: row.refund_tx_id ?? null,
    errorMessage: row.error_message ?? null,
    responsePayload: payloadParsed.success ? payloadParsed.data : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    expiresAt: toIso(row.expires_at),
  };
}

/** Compute a deterministic SHA-256 fingerprint over normalized generation inputs. */
export function computeCosmicRequestFingerprint(input: {
  prompt?: string;
  diet?: string;
  preferredCuisine?: string;
  ingredientsMain?: readonly string[];
  disallowedIngredients?: readonly string[];
  equipment?: readonly string[];
}): string {
  const equipment = [...(input.equipment ?? [])].map((s) => s.trim().toLowerCase()).sort();
  const canonical = {
    prompt: (input.prompt ?? "").trim(),
    diet: (input.diet ?? "omnivore").trim().toLowerCase(),
    preferredCuisine: (input.preferredCuisine ?? "").trim().toLowerCase(),
    ingredientsMain: [...(input.ingredientsMain ?? [])].map((s) => s.trim().toLowerCase()).sort(),
    disallowedIngredients: [...(input.disallowedIngredients ?? [])].map((s) => s.trim().toLowerCase()).sort(),
    // Left out when empty, so keys claimed before equipment existed still match.
    ...(equipment.length > 0 ? { equipment } : {}),
  };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

async function resolveExistingOperation(
  existing: DbOperationRow,
  requestFingerprint: string,
  leaseSeconds: number,
): Promise<ClaimOperationResult> {
  const mapped = mapDbRow(existing);
  if (mapped.requestFingerprint !== requestFingerprint) {
    return { outcome: "fingerprint_mismatch", operation: mapped };
  }
  if (mapped.status === "completed") {
    return { outcome: "replayed", operation: mapped };
  }
  const isStale = existing.recovered_stale === true || new Date(mapped.expiresAt).getTime() <= Date.now();
  const isTerminalFailure = mapped.status === "refunded" || mapped.status === "failed";
  if (!isStale && !isTerminalFailure) {
    return { outcome: "in_progress", operation: mapped };
  }
  // Only while still reclaimable, so two requests cannot both take it over.
  const updatedRes = await executeQuery<DbOperationRow>(
    `UPDATE cosmic_generation_operations
     SET status = 'claimed', error_message = NULL, updated_at = NOW(),
         expires_at = NOW() + ($3::int * INTERVAL '1 second')
     WHERE user_id = $1 AND operation_key = $2
       AND (status IN ('refunded', 'failed') OR (status <> 'completed' AND expires_at <= NOW()))
     RETURNING operation_key, user_id, status, request_fingerprint, recipe_id,
               debit_tx_id, refund_tx_id, error_message, response_payload,
               created_at, updated_at, expires_at`,
    [mapped.userId, mapped.operationKey, leaseSeconds],
  );
  const [reclaimed] = updatedRes.rows;
  if (!reclaimed) return { outcome: "in_progress", operation: mapped };
  const operation = mapDbRow(reclaimed);
  return {
    outcome: "claimed",
    // A refunded operation owes nothing; any other may hold a debit it never recorded.
    operation: mapped.status === "refunded" ? operation : await withUnrecordedDebit(operation),
    recoveredStaleLock: isStale,
  };
}

/**
 * A request that never finished may have debited without recording it. Looks
 * before anything can close the row. A failed lookup fails the claim, so nothing
 * is charged, and leaves the row open with its key free for the next try.
 */
async function withUnrecordedDebit(operation: CosmicGenerationOperationRow): Promise<CosmicGenerationOperationRow> {
  if (operation.debitTxId) return operation;
  const { userId, operationKey, createdAt } = operation;
  const debitTxId = await findCosmicDebitGroup(userId, operationKey, createdAt).catch(async (err: unknown) => {
    const errorMessage = "A reopened operation's debit could not be looked up.";
    await markCosmicRefundPending({ userId, operationKey, errorMessage, recheckNow: true });
    throw err;
  });
  if (!debitTxId) return operation;
  const errorMessage = "A reopened operation had an unrecorded debit.";
  await markCosmicRefundPending({ userId, operationKey, debitTxId, errorMessage });
  return { ...operation, status: "refund_pending", debitTxId };
}

function buildFallbackOperationRow(
  params: { userId: string; operationKey: string; requestFingerprint: string },
  leaseSeconds: number,
): CosmicGenerationOperationRow {
  const nowIso = new Date().toISOString();
  return {
    operationKey: params.operationKey,
    userId: params.userId,
    status: "claimed",
    requestFingerprint: params.requestFingerprint,
    recipeId: null,
    debitTxId: null,
    refundTxId: null,
    errorMessage: null,
    responsePayload: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    expiresAt: new Date(Date.now() + leaseSeconds * 1000).toISOString(),
  };
}

async function selectOperation(userId: string, operationKey: string): Promise<DbOperationRow | null> {
  const res = await executeQuery<DbOperationRow>(
    `SELECT operation_key, user_id, status, request_fingerprint, recipe_id,
            debit_tx_id, refund_tx_id, error_message, response_payload,
            created_at, updated_at, expires_at, (expires_at <= NOW()) AS recovered_stale
     FROM cosmic_generation_operations
     WHERE user_id = $1 AND operation_key = $2
     LIMIT 1`,
    [userId, operationKey],
  );
  const [row] = res.rows;
  return row && typeof row.operation_key === "string" ? row : null;
}

/** Claim `(user_id, operation_key)` durability in PostgreSQL with a 90s stale-lock lease. */
export async function claimCosmicGenerationOperation(params: {
  userId: string;
  operationKey: string;
  requestFingerprint: string;
  staleLockSeconds?: number;
}): Promise<ClaimOperationResult> {
  const leaseSeconds = params.staleLockSeconds ?? COSMIC_GENERATION_STALE_LOCK_SECONDS;
  const existing = await selectOperation(params.userId, params.operationKey);
  if (existing) {
    return resolveExistingOperation(existing, params.requestFingerprint, leaseSeconds);
  }
  const insertRes = await executeQuery<DbOperationRow>(
    `INSERT INTO cosmic_generation_operations (
       operation_key, user_id, status, request_fingerprint, created_at, updated_at, expires_at
     )
     VALUES ($1, $2, 'claimed', $3, NOW(), NOW(), NOW() + ($4::int * INTERVAL '1 second'))
     ON CONFLICT (user_id, operation_key) DO NOTHING
     RETURNING operation_key, user_id, status, request_fingerprint, recipe_id,
               debit_tx_id, refund_tx_id, error_message, response_payload,
               created_at, updated_at, expires_at`,
    [params.operationKey, params.userId, params.requestFingerprint, leaseSeconds],
  );
  const [inserted] = insertRes.rows;
  if (inserted && typeof inserted.operation_key === "string") {
    return { outcome: "claimed", operation: mapDbRow(inserted), recoveredStaleLock: false };
  }
  // Nothing inserted: a simultaneous request holds the key now.
  const winner = await selectOperation(params.userId, params.operationKey);
  if (winner) return resolveExistingOperation(winner, params.requestFingerprint, leaseSeconds);
  const operation = buildFallbackOperationRow(params, leaseSeconds);
  return { outcome: "claimed", operation, recoveredStaleLock: false };
}

/**
 * Record the debit transaction group ID and transition status to `'generating'`.
 * False when the debit is not recorded: the write failed, or the operation
 * already holds a delivered recipe.
 */
export async function recordCosmicOperationDebit(params: {
  userId: string;
  operationKey: string;
  debitTxId: string | null;
}): Promise<boolean> {
  try {
    const result = await executeQuery(
      `UPDATE cosmic_generation_operations
       SET status = 'generating', debit_tx_id = COALESCE($3, debit_tx_id),
           updated_at = NOW(), expires_at = NOW() + ($4::int * INTERVAL '1 second')
       WHERE user_id = $1 AND operation_key = $2 AND status <> 'completed'
       RETURNING operation_key`,
      [params.userId, params.operationKey, params.debitTxId, COSMIC_GENERATION_STALE_LOCK_SECONDS],
    );
    return result.rows.length > 0;
  } catch (err) {
    _logger.warn("[cosmic-ops] failed to record debit state:", err);
    return false;
  }
}

interface CosmicCompletion {
  userId: string;
  operationKey: string;
  recipeId: string;
  responsePayload?: Record<string, unknown>;
}

/** Stores the recipe on its operation, `'completed'`; throws when the write fails. */
export async function storeCosmicCompletion(params: CosmicCompletion, client?: PoolClient): Promise<void> {
  await executeQuery(
    `UPDATE cosmic_generation_operations
     SET status = 'completed', recipe_id = $3, response_payload = $4::jsonb,
         error_message = NULL, updated_at = NOW()
     WHERE user_id = $1 AND operation_key = $2`,
    [
      params.userId,
      params.operationKey,
      storableText(params.recipeId),
      params.responsePayload ? storableJson(params.responsePayload) : null,
    ],
    client ? { client } : {},
  );
}

/** Mark a durable cosmic generation operation as `'completed'`; false when the write failed. */
export async function completeCosmicGenerationOperation(params: CosmicCompletion): Promise<boolean> {
  try {
    await storeCosmicCompletion(params);
    return true;
  } catch (err) {
    _logger.warn("[cosmic-ops] failed to mark operation completed:", err);
    return false;
  }
}

/** Mark a durable cosmic generation operation as `'refunded'` or `'failed'`; false when the write failed. */
export async function failCosmicGenerationOperation(params: {
  userId: string;
  operationKey: string;
  refunded: boolean;
  refundTxId: string | null;
  errorMessage: string;
}): Promise<boolean> {
  const nextStatus: CosmicOperationStatus = params.refunded ? "refunded" : "failed";
  try {
    await executeQuery(
      `UPDATE cosmic_generation_operations
       SET status = $3, refund_tx_id = COALESCE($4, refund_tx_id),
           error_message = $5, updated_at = NOW()
       WHERE user_id = $1 AND operation_key = $2 AND status <> 'completed'`,
      [
        params.userId,
        params.operationKey,
        nextStatus,
        params.refundTxId,
        storableText(params.errorMessage.slice(0, 500)),
      ],
    );
    return true;
  } catch (err) {
    _logger.warn("[cosmic-ops] failed to record failure state:", err);
    return false;
  }
}

/**
 * Leaves an operation whose charge may not have been returned open for the
 * reconciler to refund. `recheckNow` also frees its key at once, for a purchase
 * whose outcome is unknown: the reconciler looks the debit up again later.
 */
export async function markCosmicRefundPending(params: {
  userId: string;
  operationKey: string;
  errorMessage: string;
  debitTxId?: string | null;
  recheckNow?: boolean;
}): Promise<void> {
  try {
    await executeQuery(
      `UPDATE cosmic_generation_operations
       SET status = 'refund_pending', error_message = $3, debit_tx_id = COALESCE($4, debit_tx_id),
           expires_at = CASE WHEN $5::boolean THEN NOW() ELSE expires_at END, updated_at = NOW()
       WHERE user_id = $1 AND operation_key = $2 AND status <> 'completed'`,
      [
        params.userId,
        params.operationKey,
        storableText(params.errorMessage.slice(0, 500)),
        params.debitTxId ?? null,
        params.recheckNow ?? false,
      ],
    );
  } catch (err) {
    // The open row still holds its lease, so the reconciler reaches it anyway.
    _logger.warn("[cosmic-ops] failed to mark refund pending:", err);
  }
}

/** True when the operation carried a debit with no refund as it was claimed. */
export function holdsUnreturnedCharge(claim: CosmicGenerationOperationRow): boolean {
  return Boolean(claim.debitTxId && !claim.refundTxId);
}

/**
 * Frees a key the caller claimed, so the next try can run at once. A claim that
 * holds an earlier debit never refunded is left open for the reconciler.
 */
export async function releaseCosmicClaim(
  claim: CosmicGenerationOperationRow | null,
  {
    errorMessage,
    refund,
  }: {
    errorMessage: string;
    refund?: { refunded: boolean; refundReference?: { idempotencyKey: string } | null };
  },
): Promise<void> {
  if (!claim || holdsUnreturnedCharge(claim)) return;
  await failCosmicGenerationOperation({
    userId: claim.userId,
    operationKey: claim.operationKey,
    refunded: refund?.refunded ?? false,
    // A refund that did not happen is never recorded as one.
    refundTxId: refund?.refunded ? (refund.refundReference?.idempotencyKey ?? null) : null,
    errorMessage,
  });
}

/**
 * Closes the operation of a request that delivered nothing. A charge that was
 * not returned stays open for the reconciler. Either way the request is over, so
 * a retry with the key is answered at once.
 */
export async function closeUndeliveredClaim(
  claim: CosmicGenerationOperationRow | null,
  {
    errorMessage,
    debitTxId,
    refund,
  }: {
    errorMessage: string;
    /** The charge this request made, if it made one. */
    debitTxId: string | null;
    refund: { refunded: boolean; refundReference?: { idempotencyKey: string } | null } | null;
  },
): Promise<void> {
  if (!claim) return;
  // A charge not returned: this request's own, or one the claim already held.
  const own = debitTxId && !refund?.refunded ? debitTxId : null;
  const unreturned = own ?? (holdsUnreturnedCharge(claim) ? claim.debitTxId : null);
  if (unreturned) {
    const { userId, operationKey } = claim;
    await markCosmicRefundPending({ userId, operationKey, errorMessage, debitTxId: unreturned, recheckNow: true });
    return;
  }
  await releaseCosmicClaim(claim, { errorMessage, ...(refund ? { refund } : {}) });
}

/** Refund Spirit (and optional companion ESMS axes) idempotently on generation failure. */
export async function refundSpirit(params: {
  userId: string;
  operationKey: string;
  debitTxId: string;
  amountSpirit: number;
  amountEssence?: number;
  amountMatter?: number;
  amountSubstance?: number;
}): Promise<{ refunded: boolean; refundTxId: string | null }> {
  const refundTxId = `cosmic_recipe_refund:${params.debitTxId}`;
  const rawCredits: Array<{ tokenType: TokenType; amount: number }> = [
    { tokenType: "Spirit", amount: params.amountSpirit },
    { tokenType: "Essence", amount: params.amountEssence ?? 0 },
    { tokenType: "Matter", amount: params.amountMatter ?? 0 },
    { tokenType: "Substance", amount: params.amountSubstance ?? 0 },
  ];
  const credits = rawCredits.filter((c) => c.amount > 0);
  if (credits.length === 0) return { refunded: false, refundTxId: null };
  const outcome = await tokenEconomy.creditMultipleTokensDetailed(
    params.userId,
    credits,
    "cosmic_recipe_refund",
    {
      sourceId: params.debitTxId,
      idempotencyKey: refundTxId,
      description: `Refund - cosmic generation operation ${params.operationKey}`,
    },
  );
  const refunded = outcome.status === "credited" || outcome.status === "replayed";
  return { refunded, refundTxId: refunded ? refundTxId : null };
}
