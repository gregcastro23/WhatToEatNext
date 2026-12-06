/**
 * Stale Cosmic Generation Operation Reconciler & Diagnostic Summary.
 *
 * Surfaces and settles stranded rows in `cosmic_generation_operations` whose
 * 90s lease has expired (`expires_at < NOW()`).
 *
 * Settlement never invents an amount: a debited row is refunded only with the
 * exact payment legs recorded under its `debit_tx_id` (= token_transactions
 * transaction_group_id, auto-swap `transmutation` legs excluded). A row without
 * a recorded debit is looked up by its debit key before it is closed, after it
 * has been quiet long enough for a late debit to appear. The ledger, not the row,
 * says whether a refund already happened. A row that cannot be settled stays
 * `refund_pending`, to be retried and reviewed.
 */
import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { findCosmicDebitGroup } from "./cosmicDebit";
import { refundCosmicDebit } from "./cosmicDebitRefund";
import {
  COSMIC_GENERATION_STALE_LOCK_SECONDS,
  CosmicOperationStatusSchema,
  failCosmicGenerationOperation,
  markCosmicRefundPending,
  type CosmicGenerationOperationRow,
} from "./cosmicGenerationOperations";
import { PREVIEW_SELECT, STRANDED_SELECT, SWEEPABLE, TOTALS_SELECT } from "./cosmicOperationSql";
import type { QueryResultRow } from "pg";

export interface AutomatedReconcileRunTelemetry {
  startedAt: string;
  status: "success" | "failure" | "timeout";
  scanned: number;
  refundedCount: number;
  failedCount: number;
  pendingCount: number;
}

interface SummaryTotalsRow {
  total: number | string | null;
  active_locks: number | string | null;
  expired_stranded: number | string | null;
  completed: number | string | null;
  refunded: number | string | null;
  failed: number | string | null;
  last_run_at?: Date | string | null;
  last_run_status?: string | null;
  last_run_payload?: Record<string, unknown> | null;
}

interface StrandedDbRow {
  operation_key: string;
  user_id: string;
  status: string;
  request_fingerprint: string;
  recipe_id: string | null;
  debit_tx_id: string | null;
  refund_tx_id: string | null;
  error_message: string | null;
  created_at: Date | string;
  updated_at: Date | string;
  expires_at: Date | string;
}

interface ClaimedDbRow {
  user_id: string;
  operation_key: string;
  previous_status: string;
  debit_tx_id: string | null;
  refund_tx_id: string | null;
  created_at?: Date | string;
}

type StrandedOperation = Omit<CosmicGenerationOperationRow, "responsePayload">;

export interface CosmicOperationsDiagnosticSummary {
  success: true;
  degraded?: boolean;
  generatedAt: string;
  totals: {
    total: number;
    activeLocks: number;
    expiredStranded: number;
    completed: number;
    refunded: number;
    failed: number;
  };
  strandedOperations: StrandedOperation[];
  lastAutomatedRun: AutomatedReconcileRunTelemetry | null;
}

export interface ReconciledOperationOutcome {
  userId: string;
  operationKey: string;
  previousStatus: string;
  nextStatus: "refunded" | "failed" | "refund_pending";
  refunded: boolean;
  refundTxId: string | null;
}

export interface ReconcileCosmicOperationsResult {
  success: true;
  dryRun: boolean;
  scanned: number;
  /** Rows whose settlement failed; they stay open for the next sweep. */
  unsettled: number;
  outcomes: ReconciledOperationOutcome[];
}

let inMemoryLastAutomatedRun: AutomatedReconcileRunTelemetry | null = null;
/** Record latest automated cron run telemetry in memory alongside DB heartbeat. */
export function recordAutomatedCosmicReconcileRun(run: AutomatedReconcileRunTelemetry): void {
  inMemoryLastAutomatedRun = run;
}
function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
function toCount(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}
function clampLimit(limit: number | undefined): number {
  return Math.min(Math.max(1, Math.trunc(limit ?? 25)), 100);
}

function mapLastAutomatedRun(row?: SummaryTotalsRow): AutomatedReconcileRunTelemetry | null {
  if (!row?.last_run_at) return inMemoryLastAutomatedRun;
  const rawStatus = row.last_run_status;
  const status = rawStatus === "failure" || rawStatus === "timeout" ? rawStatus : "success";
  const payload = row.last_run_payload ?? {};
  return {
    startedAt: toIso(row.last_run_at),
    status,
    scanned: toCount(payload.scanned),
    refundedCount: toCount(payload.refundedCount),
    failedCount: toCount(payload.failedCount),
    pendingCount: toCount(payload.pendingCount),
  };
}

function mapStrandedRow(row: StrandedDbRow): StrandedOperation {
  const parsed = CosmicOperationStatusSchema.safeParse(row.status);
  return {
    operationKey: row.operation_key,
    userId: row.user_id,
    status: parsed.success ? parsed.data : "claimed",
    requestFingerprint: row.request_fingerprint,
    recipeId: row.recipe_id,
    debitTxId: row.debit_tx_id,
    refundTxId: row.refund_tx_id,
    errorMessage: row.error_message,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    expiresAt: toIso(row.expires_at),
  };
}

async function runSummaryQuery<T extends QueryResultRow>(sql: string, params: unknown[] | undefined, label: string): Promise<{ rows: T[]; degraded: boolean }> {
  try {
    const result = params ? await executeQuery<T>(sql, params) : await executeQuery<T>(sql);
    return { rows: result.rows, degraded: false };
  } catch (err) {
    _logger.warn(`[cosmicOperationReconciler] ${label} query failed, returning degraded fallback:`, err);
    return { rows: [], degraded: true };
  }
}

/** Inspect active and expired open rows in `cosmic_generation_operations`. */
export async function getCosmicOperationsSummary(limit?: number): Promise<CosmicOperationsDiagnosticSummary> {
  // Run sequentially to consume at most 1 pooled connection at a time under admin bursts.
  const totalsRes = await runSummaryQuery<SummaryTotalsRow>(TOTALS_SELECT, undefined, "totals");
  const strandedRes = await runSummaryQuery<StrandedDbRow>(STRANDED_SELECT, [clampLimit(limit)], "stranded");
  const [row] = totalsRes.rows;
  const degraded = totalsRes.degraded || strandedRes.degraded;
  return {
    success: true,
    ...(degraded ? { degraded: true } : {}),
    generatedAt: new Date().toISOString(),
    totals: {
      total: toCount(row?.total), activeLocks: toCount(row?.active_locks),
      expiredStranded: toCount(row?.expired_stranded), completed: toCount(row?.completed),
      refunded: toCount(row?.refunded), failed: toCount(row?.failed),
    },
    strandedOperations: strandedRes.rows.map(mapStrandedRow),
    lastAutomatedRun: mapLastAutomatedRun(row),
  };
}

/** Atomically take expired open rows, leasing them while they are settled. */
async function claimStrandedRows(limit: number): Promise<ClaimedDbRow[]> {
  const result = await executeQuery<ClaimedDbRow>(
    `WITH stranded AS (
       SELECT user_id, operation_key, status AS previous_status
         FROM cosmic_generation_operations
        WHERE ${SWEEPABLE}
        ORDER BY expires_at ASC
        LIMIT $1
        FOR UPDATE SKIP LOCKED
     )
     UPDATE cosmic_generation_operations c
        SET status = 'refund_pending',
            error_message = 'Expired lease awaiting settlement by reconciler.',
            expires_at = NOW() + ($2::int * INTERVAL '1 second'),
            updated_at = NOW()
       FROM stranded s
      WHERE c.user_id = s.user_id AND c.operation_key = s.operation_key
      RETURNING c.user_id, c.operation_key, s.previous_status, c.debit_tx_id, c.refund_tx_id, c.created_at`,
    [limit, COSMIC_GENERATION_STALE_LOCK_SECONDS],
  );
  return result.rows;
}

function pendingOutcome(row: ClaimedDbRow): ReconciledOperationOutcome {
  return {
    userId: row.user_id, operationKey: row.operation_key, previousStatus: row.previous_status,
    nextStatus: "refund_pending", refunded: false, refundTxId: null,
  };
}

/** Settles one claimed row; throws when its refund or its final state cannot be written. */
async function settleClaimedRow(row: ClaimedDbRow): Promise<ReconciledOperationOutcome> {
  const { user_id: userId, operation_key: operationKey } = row;
  const debitTxId = row.debit_tx_id ?? (await findCosmicDebitGroup(userId, operationKey, row.created_at));
  if (debitTxId && !row.debit_tx_id) {
    // The request never recorded its charge: keep it on the row from here on.
    const errorMessage = "Reconciler found a debit the request never recorded.";
    await markCosmicRefundPending({ userId, operationKey, debitTxId, errorMessage });
  }
  const refundTxId = debitTxId ? await refundCosmicDebit(userId, operationKey, debitTxId) : null;
  if (debitTxId && !refundTxId) return pendingOutcome(row);
  const refunded = refundTxId !== null;
  const errorMessage = refunded
    ? "Expired lease refunded by reconciler (90s lease exceeded)."
    : "Expired lease settled by reconciler; no debit was recorded.";
  const closed = await failCosmicGenerationOperation({ userId, operationKey, refunded, refundTxId, errorMessage });
  if (!closed) throw new Error(`The settlement of ${operationKey} could not be written`);
  const nextStatus = refunded ? "refunded" : "failed";
  return { userId, operationKey, previousStatus: row.previous_status, nextStatus, refunded, refundTxId };
}

/** False only when the ledger shows no debit: an unread ledger may hold one. */
async function mayHoldDebit(row: StrandedDbRow): Promise<boolean> {
  if (row.debit_tx_id) return true;
  try {
    return Boolean(await findCosmicDebitGroup(row.user_id, row.operation_key, row.created_at));
  } catch {
    return true;
  }
}

/** What a sweep would do, reading only. */
async function previewSweep(limit: number): Promise<ReconcileCosmicOperationsResult> {
  const preview = await executeQuery<StrandedDbRow>(PREVIEW_SELECT, [limit]);
  const outcomes: ReconciledOperationOutcome[] = [];
  for (const row of preview.rows) {
    outcomes.push({
      userId: row.user_id,
      operationKey: row.operation_key,
      previousStatus: row.status,
      nextStatus: (await mayHoldDebit(row)) ? "refund_pending" : "failed",
      refunded: false,
      refundTxId: row.refund_tx_id,
    });
  }
  return { success: true, dryRun: true, scanned: preview.rows.length, unsettled: 0, outcomes };
}

/** Sweep and settle expired open rows in `cosmic_generation_operations`. */
export async function reconcileExpiredCosmicOperations(options?: {
  limit?: number;
  dryRun?: boolean;
}): Promise<ReconcileCosmicOperationsResult> {
  const limit = clampLimit(options?.limit);
  if (options?.dryRun === true) return previewSweep(limit);
  const claimed = await claimStrandedRows(limit);
  const outcomes: ReconciledOperationOutcome[] = [];
  let unsettled = 0;
  for (const row of claimed) {
    outcomes.push(
      await settleClaimedRow(row).catch((err: unknown) => {
        // One unreadable row never strands the rest; its lease runs out again.
        _logger.error(`[cosmicOperationReconciler] could not settle ${row.operation_key}:`, err);
        unsettled += 1;
        return pendingOutcome(row);
      }),
    );
  }
  return { success: true, dryRun: false, scanned: claimed.length, unsettled, outcomes };
}
