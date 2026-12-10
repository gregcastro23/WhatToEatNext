import { randomUUID } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  AGENTIC_EMAIL_DOMAIN,
  canonicalizeAgentEmail,
} from "@/lib/agents/canonicalizeAgentEmail";
import {
  RetiredAgentAddressError,
  isRetiredAgentEmail,
} from "@/lib/agents/retiredAgentAddresses";
import { executeQuery, withTransaction } from "@/lib/database";
import type {
  AutoSwapExecution,
  AutoSwapRefusal,
} from "@/lib/economy/swappingBridge";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { safeEqual, bearerMatches } from "@/lib/hooks/secureCompare";
import { withObservability } from "@/lib/observability/withObservability";
import { SyncDebitRequestSchema } from "@/lib/validation/apiSchemas";
import { recordDebitRefusal, toDebitRefusal } from "@/services/debitRefusalService";
import { agentMonicaWithMethod } from "@/utils/agentMonicaResolver";
import { normaliseNatalPositions } from "@/utils/fullChartMonica";
import { createLogger } from "@/utils/logger";

const logger = createLogger("economy:sync-debit");

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/economy/sync-debit
 *
 * Internal server-to-server endpoint for the planetary-agents action engine
 * to debit ESMS tokens from an agentic user when they perform an action
 * (feed post, transmutation, etc).
 *
 * Auth: X-Sync-Secret header matched against ALCHM_KITCHEN_SYNC_SECRET env var.
 *
 * Swapping Bridge: when the basket is short on some axis but the agent's
 * TOTAL value covers it, the surplus coins are swapped into the short ones at
 * live EEI parity (no spread) inside the same transaction as the debit, under
 * the same transaction group. Opt out per call with `autoSwap: false`.
 *
 * Responses:
 *   200 { ok: true, transactionGroupId, balances, autoSwap: {legs, prices, …} | null }
 *   401 { error: "Unauthorized" }
 *   400 { ok: false, reason: "invalid_request", message }
 *   404 { ok: false, reason: "user_not_found" }
 *   402 { ok: false, reason: "insufficient_funds", balances, autoSwap?: {reason, shortfallValue, deficits} }
 *   409 { ok: false, reason: "already_applied" }
 *   500 { ok: false, reason: "internal_error", message }
 */

function deriveAgentDisplayName(
  email: string,
  metadata: Record<string, unknown> | undefined,
): string {
  const fromMeta = typeof metadata?.agentName === "string" ? metadata.agentName.trim() : "";
  if (fromMeta) return fromMeta;
  const local = (email.split("@")[0] ?? "").replace(/^planetary-/, "");
  if (!local) return "Agent";
  return local
    .split("-")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ")
    .trim() || "Agent";
}

async function handlePost(req: NextRequest) {
  const authHeader = req.headers.get("X-Sync-Secret");
  const authBearer = req.headers.get("Authorization");
  const syncSecret = process.env.ALCHM_KITCHEN_SYNC_SECRET;
  const internalSecret = process.env.INTERNAL_API_SECRET;

  const isAuthorized =
    safeEqual(authHeader, syncSecret) ||
    safeEqual(authHeader, internalSecret) ||
    bearerMatches(authBearer, internalSecret) ||
    bearerMatches(authBearer, syncSecret);

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, reason: "invalid_request", message: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const parseResult = SyncDebitRequestSchema.safeParse(rawBody);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        ok: false,
        reason: "invalid_request",
        message: "userEmail, amounts, and idempotencyKey are required",
        details: parseResult.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const {
    userEmail,
    amounts,
    idempotencyKey,
    operationType,
    source,
    metadata,
    autoSwap: autoSwapRequested,
  } = parseResult.data;
  const autoSwapEnabled = autoSwapRequested ?? true;

  // Parse and validate amounts — pass as strings so pg sends text, avoiding
  // 'operator is not unique' on DECIMAL columns
  const spirit = Math.max(0, Number(amounts.spirit) || 0);
  const essence = Math.max(0, Number(amounts.essence) || 0);
  const matter = Math.max(0, Number(amounts.matter) || 0);
  const substance = Math.max(0, Number(amounts.substance) || 0);

  if (spirit + essence + matter + substance <= 0) {
    return NextResponse.json(
      { ok: false, reason: "invalid_request", message: "At least one token amount must be positive" },
      { status: 400 },
    );
  }

  // Pass amounts as fixed-point strings so pg treats them as text and Postgres
  // can unambiguously coerce to DECIMAL(12,4)
  const sSpirit = spirit.toFixed(4);
  const sEssence = essence.toFixed(4);
  const sMatter = matter.toFixed(4);
  const sSubstance = substance.toFixed(4);

  const email = canonicalizeAgentEmail(userEmail);
  const description = [
    operationType ? `Agent op: ${operationType}` : "Agent op",
    source ? `(${source})` : null,
    metadata && Object.keys(metadata).length > 0 ? JSON.stringify(metadata) : null,
  ].filter(Boolean).join(" ");

  try {
    // 1. Look up user — auto-provision agentic emails.
    //
    // The monica below MUST be resolved from the name the row actually STORES,
    // so it is read back from the profile before classifying.
    // `checkAgentMonicaDrift.ts` re-derives every value from
    // `user_profiles.name`, so a writer that classified some other string would
    // be reported as drift on a row it wrote correctly.
    /** The name the row carries — the string the monica must be resolved from. */
    let storedName: string | null = null;
    let userResult = await executeQuery<{ id: string; profile_name: string | null }>(
      `SELECT u.id, up.name AS profile_name
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.email = $1 LIMIT 1`,
      [email],
    );

    if (userResult.rows.length === 0) {
      if (!email.endsWith(AGENTIC_EMAIL_DOMAIN)) {
        return NextResponse.json({ ok: false, reason: "user_not_found" }, { status: 404 });
      }
      if (isRetiredAgentEmail(email)) {
        return NextResponse.json(
          {
            ok: false,
            reason: "retired_agent_address",
            error: "retired_agent_address",
            message: new RetiredAgentAddressError(email).message,
          },
          { status: 422 },
        );
      }
      const displayName = deriveAgentDisplayName(email, metadata);
      userResult = await executeQuery<{ id: string; profile_name: string | null }>(
        `INSERT INTO users (email, password_hash, role, is_active, email_verified, is_agent, name, profile, preferences, login_count, created_at, updated_at)
         VALUES ($1, 'AGENT_NO_LOGIN', 'USER'::user_role, true, true, true, $2, $3, '{}'::jsonb, 0, now(), now())
         ON CONFLICT (email) DO UPDATE SET is_agent = true
         RETURNING id`,
        [email, displayName, JSON.stringify({ email, isAgent: true, name: displayName })],
      );
      const [insertedUser] = userResult.rows;
      if (!insertedUser) {
        throw new Error("sync-debit: agent user upsert returned no row");
      }
      // Create matching user_profiles row so feed/commensals lookups surface a name.
      // Done as a separate statement (with ON CONFLICT) so it's a no-op for concurrent inserts.
      // A profile written concurrently keeps its name; Monica is derived from it.
      await executeQuery(
        `INSERT INTO user_profiles (user_id, name, physics_model_version)
         VALUES ($1, $2, 'esms-v2.0')
         ON CONFLICT (user_id) DO UPDATE
           SET name = COALESCE(
                 CASE WHEN user_profiles.name ~ '[^[:space:]]' THEN user_profiles.name END,
                 EXCLUDED.name),
               physics_model_version = COALESCE(user_profiles.physics_model_version, 'esms-v2.0'),
               updated_at = now()`,
        [insertedUser.id, displayName],
      );
    }
    const [userRow] = userResult.rows;
    if (!userRow) {
      return NextResponse.json({ ok: false, reason: "user_not_found" }, { status: 404 });
    }
    const userId = userRow.id;
    storedName ??= userRow.profile_name;

    // 1.5 Update Agent Profile if metadata present.
    // Treat the payload as Record<string, unknown> — the planetary-agents
    // engine ships untyped JSON so we can't lean on the route's own interface.
    const agentProfileRaw = metadata?.agentProfile;
    // ── Enrichment is deliberately NON-FATAL ──────────────────────────────
    //
    // This block used to be able to kill the debit, and did: a single bad
    // parameter binding threw here, before step 4, so every call carrying birth
    // data returned 500 and NOTHING was charged for twelve weeks (#733).
    // Profile enrichment is a nice-to-have; charging for the operation is the
    // point of the endpoint. A failure here must degrade to "the profile is
    // stale" and never to "no revenue".
    //
    // The four §18o CHECK constraints below make this a live risk rather than a
    // hypothetical — any of them can reject a write on data we do not control,
    // since the payload comes from another repo's engine. Logged at error level
    // with a greppable marker so it degrades loudly rather than silently.
    try {
    if (agentProfileRaw && typeof agentProfileRaw === "object") {
      const ap = agentProfileRaw as Record<string, unknown>;
      /** A blank name in the payload is no name. */
      const payloadName = typeof ap.name === "string" && ap.name.trim() ? ap.name : null;
      const payloadImage = typeof ap.image === "string" && ap.image ? ap.image : null;

      // Ensure base user identity stays fresh
      if (payloadImage || payloadName) {
        // A stored name is never replaced. An unnamed account takes the
        // profile's name, and only then the payload's.
        await executeQuery(
          `UPDATE users SET
             image = COALESCE($2, image),
             name = COALESCE(
               CASE WHEN name ~ '[^[:space:]]' THEN name END,
               (SELECT p.name FROM user_profiles p
                 WHERE p.user_id = users.id AND p.name ~ '[^[:space:]]'),
               $3, name)
           WHERE id = $1`,
          [userId, payloadImage, payloadName],
        );
      }

      // The profile row keeps its name. One with no name and no Monica yet takes
      // the account's. Monica below is classified from what the row then holds.
      const keptProfile = await executeQuery<{ name: string | null }>(
        `UPDATE user_profiles AS p
            SET name = COALESCE(
                  CASE WHEN p.name ~ '[^[:space:]]' THEN p.name END,
                  (SELECT u.name FROM users u
                    WHERE u.id = p.user_id AND p.monica_method IS NULL
                      AND u.name ~ '[^[:space:]]'),
                  p.name)
          WHERE p.user_id = $1
          RETURNING CASE WHEN p.name ~ '[^[:space:]]' THEN p.name END AS name`,
        [userId],
      );
      storedName = keptProfile.rows[0]?.name ?? null;

      const bioCandidate =
        (ap.bio as string | undefined) ??
        (ap.monicaCreationStory as string | undefined) ??
        null;
      const dominantElementCandidate = (ap.dominantElement as string | undefined) ?? null;

      // §18e/§18h — WTEN owns the monica. It is computed here from the agent's
      // OWN name, never taken from the AlchmAgentsETH payload: the old
      // `COALESCE(payload.monicaConstant, ...)` is how 3600 rows came to hold
      // round (0,1) sentinels that were never a thermodynamic monica at all.
      // A name that resolves to no construction yields null, which the COALESCE
      // below reads as "leave the stored value alone".
      //
      // ── Two bugs lived in the two lines this replaces ────────────────────
      //
      //     const agentName = (ap.name as string | undefined) ?? null;
      //     const resolvedMonica = agentName ? agentMonicaFromName(agentName) : null;
      //
      // 1. WRONG INPUT. `ap.name` is an optional payload field, while the name
      //    this endpoint DERIVES and STORES comes from `deriveAgentDisplayName`
      //    (the email local-part, title-cased). When the producer omits
      //    `agentProfile.name` — which it evidently does — `agentName` was null,
      //    so no monica was computed, while `hasNatalChart` was evaluated from a
      //    different field and the chart WAS written. Hence rows with a chart, a
      //    perfectly resolvable stored name, and a NULL monica.
      // 2. MISSING CONSTRUCTION. `agentMonicaFromName` covers single-body only
      //    and returns null for a Moon-phase agent, so every phase agent was
      //    inserted unclassified even when a name was supplied.
      //
      // `[MEASURED 2026-07-28]` 110 agents were sitting unclassified: 92 phase
      // (bug 2), 16 single-body whose stored names resolve fine (bug 1), 2
      // genuinely unparseable. NONE of the 1506 agents in this family had EVER
      // been classified within five minutes of creation — every value they hold
      // came from a backfill.
      //
      // Resolution is from the stored name only. `checkAgentMonicaDrift.ts`
      // re-derives from `user_profiles.name`, so classifying any other string
      // would report as drift on a row written correctly. With no profile row, or
      // no name on it, nothing is written here: a row created a moment later may
      // carry another name, and the nightly backfill classifies it.
      const onUnclassifiedPhase = (error: unknown) =>
        logger.warn(
          `[sync-debit] phase agent with an unclassifiable phase: ${storedName ?? "(no name)"} —` +
            ` left for the nightly backfill to surface. ${String(error)}`,
        );
      const resolved = storedName
        ? agentMonicaWithMethod(storedName, onUnclassifiedPhase)
        : null;
      const resolvedMonica = resolved?.monica ?? null;
      const monicaCandidate = resolvedMonica?.combined ?? null;
      // Every one of these three is bound to a `$n::boolean` in the UPDATE
      // below, so each MUST be a real boolean. `||` and `&&` return the
      // *operand*, not a boolean — `ap.birthDate || ap.birthTime || ...`
      // evaluated to the birth date itself, and Postgres rejected it with
      // `invalid input syntax for type boolean: "1756-01-27"` (22P02). That
      // threw before the debit ran, so EVERY call carrying birth data 500'd and
      // no agent operation was charged. Boolean() is the whole fix; keep it on
      // all three so the next field added here can't reintroduce it.
      const hasNatalChart = Boolean(
        ap.natalChart && typeof ap.natalChart === "object" && Object.keys(ap.natalChart).length > 0,
      );
      // Strip the fabricated `longitude: 0` on the way in — see
      // normaliseNatalPositions. This endpoint is a live ingest path, so
      // cleaning stored rows without cleaning here would let the key return.
      const natalPositions = normaliseNatalPositions(ap.natalPositions);
      const hasNatalPositions = Boolean(
        Array.isArray(natalPositions) && (natalPositions as unknown[]).length > 0,
      );
      const hasBirthData = Boolean(ap.birthDate ?? ap.birthTime ?? ap.birthLocation);

      // COALESCE so a null/empty field in this fire never wipes a previously
      // written value — every tick keeps the row fresh without regression.
      //
      // ── §18o: each construction writes its OWN column ────────────────────
      //
      // Four CHECK constraints police this, and the previous statement satisfied
      // them only by accident. It wrote `monica_constant` plus
      // `monica_method='single-body'` and never `monica_single`, which
      // `monica_method_matches_column` REJECTS:
      //
      //   monica_constant_single_body_only  constant IS NULL OR method='single-body'
      //   monica_method_matches_column      method='X' requires monica_X NOT NULL
      //   monica_one_construction           at most ONE construction column set
      //
      // It never fired only because the resolution bug above left the method NULL.
      // Fixing the resolution ALONE would therefore have converted a silent NULL
      // into a failed debit on every agent-provisioning call — which is why this
      // is verified by executing it, not by reading it.
      //
      // Every write is gated on `monica_method IS NULL`, so this performs
      // FIRST-TIME classification only. Re-classification belongs to the backfill;
      // an unconditional write could set a second construction column on a row
      // that already has one (violating monica_one_construction) or overwrite the
      // hand-authored full-chart value of a chart-bearing agent.
      //
      // NB: SQL comments inside this template literal must not contain backticks —
      // a backtick terminates the literal and breaks the build.
      await executeQuery(
        `UPDATE user_profiles SET
           bio              = COALESCE($2, bio),
           natal_chart      = CASE WHEN $3::boolean THEN $4::jsonb ELSE natal_chart END,
           natal_positions  = CASE WHEN $5::boolean THEN $6::jsonb ELSE natal_positions END,
           dominant_element = COALESCE($7, dominant_element),
           -- See the note above this statement: value into its own construction
           -- column, first-time classification only.
           monica_constant  = CASE WHEN monica_method IS NULL AND $13 = 'single-body'
                                   THEN $8::numeric ELSE monica_constant END,
           monica_single    = CASE WHEN monica_method IS NULL AND $13 = 'single-body'
                                   THEN $8::numeric ELSE monica_single END,
           monica_two_body  = CASE WHEN monica_method IS NULL AND $13 = 'two-body'
                                   THEN $8::numeric ELSE monica_two_body END,
           monica_diurnal   = CASE WHEN monica_method IS NULL AND $13 IS NOT NULL
                                   THEN $11::numeric ELSE monica_diurnal END,
           monica_nocturnal = CASE WHEN monica_method IS NULL AND $13 IS NOT NULL
                                   THEN $12::numeric ELSE monica_nocturnal END,
           monica_method    = COALESCE(monica_method, $13),
           physics_model_version = 'esms-v2.0',
           birth_data       = CASE WHEN $9::boolean THEN $10::jsonb ELSE birth_data END,
           updated_at       = now()
         WHERE user_id = $1`,
        [
          userId,
          bioCandidate,
          hasNatalChart,
          JSON.stringify(ap.natalChart ?? {}),
          hasNatalPositions,
          JSON.stringify(natalPositions ?? []),
          dominantElementCandidate,
          monicaCandidate,
          hasBirthData,
          JSON.stringify({
            date: ap.birthDate ?? null,
            time: ap.birthTime ?? null,
            location: ap.birthLocation ?? null,
          }),
          resolvedMonica?.diurnal ?? null,
          resolvedMonica?.nocturnal ?? null,
          // The construction that actually produced the value — 'two-body' for a
          // Moon-phase agent. Hardcoding 'single-body' here would have stamped a
          // phase agent with the wrong method, which `checkAgentMonicaDrift.ts`
          // reports as `wrong-method` and the §18o column constraint rejects.
          resolved?.method ?? null,
        ]
      );
    }
    } catch (enrichmentError) {
      // Never rethrow: the debit below is the reason this endpoint exists.
      logger.error(
        "[sync-debit] PROFILE_ENRICHMENT_FAILED — continuing to the debit.",
        { userId, name: storedName, error: enrichmentError },
      );
    }

    // ── Steps 2-5 are ONE transaction ─────────────────────────────────────
    //
    // Every statement here used to autocommit independently, so a failure
    // between the debit and the ledger writes would leave the balance reduced
    // with no transaction rows to account for it — a user charged with no
    // record, and permanent drift in a ledger whose whole purpose is to
    // reconcile. Nothing detects that after the fact; the sums simply disagree
    // forever. The twelve-week outage happened to be clean only because the
    // throw landed before step 4, which was luck, not design.
    //
    // Provisioning and enrichment stay OUTSIDE deliberately: they are
    // idempotent (ON CONFLICT) and worth keeping even when the debit is
    // refused, and folding them in would mean an enrichment failure could roll
    // back a completed charge.
    //
    // Early returns inside commit, which is correct — none of them has written
    // anything that should be undone. Only a throw rolls back.
    const outcome = await withTransaction(async (client) => {
      // 2. Ensure balance row, read current balances — and HOLD the row. The
      //    Swapping Bridge below plans its legs from these numbers, so no
      //    concurrent debit may land between this read and its writes.
      await executeQuery(
        `INSERT INTO token_balances (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [userId],
        { client },
      );
      const balRow = await executeQuery<{
        spirit: string; essence: string; matter: string; substance: string;
      }>(
        `SELECT spirit::text, essence::text, matter::text, substance::text FROM token_balances WHERE user_id = $1 FOR UPDATE`,
        [userId],
        { client },
      );

      // 3. Idempotency check, AFTER the lock and as its own statement: a replay
      //    that waited for the original then sees its ledger rows, and is
      //    answered 409 rather than judged against the spent balance.
      const dup = await executeQuery(
        `SELECT 1 FROM token_transactions WHERE idempotency_key LIKE $1 LIMIT 1`,
        [`${idempotencyKey}:%`],
        { client },
      );
      if (dup.rows.length > 0) {
        return { kind: "already_applied" as const };
      }

      const bal = balRow.rows[0] ?? { spirit: "0", essence: "0", matter: "0", substance: "0" };
      const curSpirit = parseFloat(bal.spirit) || 0;
      const curEssence = parseFloat(bal.essence) || 0;
      const curMatter = parseFloat(bal.matter) || 0;
      const curSubstance = parseFloat(bal.substance) || 0;
      const current = { spirit: curSpirit, essence: curEssence, matter: curMatter, substance: curSubstance };

      // One group for the whole charge: any swap legs AND the debit rows.
      const groupId = randomUUID();
      let swapExecution: AutoSwapExecution | null = null;

      if (curSpirit < spirit || curEssence < essence || curMatter < matter || curSubstance < substance) {
        if (!autoSwapEnabled) {
          return { kind: "insufficient_funds" as const, cause: "auto_swap_off" as const, balances: current };
        }

        // 3b. Swapping Bridge. Loaded only for a short basket — the oracle pulls
        //     in the ephemeris engine. The quote is one memoized sky sample per
        //     oracle minute, so the row lock is held for at most one sample.
        const bridge = await import("@/lib/economy/swappingBridge");
        let quote: ReturnType<typeof bridge.getLiveSwapQuote>;
        try {
          quote = bridge.getLiveSwapQuote();
          bridge.assertUsablePrices(quote.prices);
        } catch (oracleError) {
          // Never swap at a guessed rate: an unpriceable sky leaves the basket
          // exactly as short as it was before the bridge existed.
          logger.warn("[sync-debit] auto-swap skipped — oracle unavailable", { userId, error: oracleError });
          const refusal: AutoSwapRefusal = { reason: "rates_unavailable", shortfallValue: null, deficits: null };
          return { kind: "insufficient_funds" as const, cause: refusal.reason, balances: current, autoSwap: refusal };
        }

        // Plan against exactly what step 4 debits: the 4dp amounts.
        const plan = bridge.planAutoSwap({
          costs: {
            spirit: Number(sSpirit),
            essence: Number(sEssence),
            matter: Number(sMatter),
            substance: Number(sSubstance),
          },
          balances: current,
          prices: quote.prices,
        });
        if (!plan.canCover) {
          const refusal = bridge.describeRefusal(plan);
          return { kind: "insufficient_funds" as const, cause: refusal.reason, balances: current, autoSwap: refusal };
        }

        // Legs are written on THIS transaction's client: they commit with the
        // debit below or roll back with it. A leg that moves nothing throws.
        await bridge.executeSwapPlan(
          (sql, values) => executeQuery(sql, values, { client }),
          { userId, plan, transactionGroupId: groupId, idempotencyKey, purpose: description },
        );
        swapExecution = bridge.describeExecution(plan, quote);
      }

      // 4. Atomic debit — UPDATE using text-cast params to avoid operator ambiguity.
      //    The amounts are passed as fixed-point strings (e.g. "2.0000"), which
      //    Postgres coerces to DECIMAL without ambiguity.
      const updateRes = await executeQuery<{ spirit: string; essence: string; matter: string; substance: string }>(
        `UPDATE token_balances
       SET spirit    = spirit    - $2::decimal,
           essence   = essence   - $3::decimal,
           matter    = matter    - $4::decimal,
           substance = substance - $5::decimal,
           updated_at = now()
       WHERE user_id = $1
         AND spirit    >= $2::decimal
         AND essence   >= $3::decimal
         AND matter    >= $4::decimal
         AND substance >= $5::decimal
       RETURNING spirit::text, essence::text, matter::text, substance::text`,
        [userId, sSpirit, sEssence, sMatter, sSubstance],
        { client },
      );

      if (updateRes.rows.length === 0) {
        if (swapExecution) {
          // Returning would COMMIT the swaps without the charge they funded.
          // The row is locked and the plan covered it, so this is a bug, not a
          // race — throw so the whole transaction, swaps included, rolls back.
          throw new Error("sync-debit: debit refused after auto-swap; rolling the swaps back");
        }
        // Race condition lost — re-read and return 402
        const cur2 = await executeQuery<{ spirit: string; essence: string; matter: string; substance: string }>(
          `SELECT spirit::text, essence::text, matter::text, substance::text FROM token_balances WHERE user_id = $1`,
          [userId],
          { client },
        );
        const b2 = cur2.rows[0] ?? { spirit: "0", essence: "0", matter: "0", substance: "0" };
        return {
          kind: "insufficient_funds" as const,
          cause: "lost_race" as const,
          balances: {
            spirit: parseFloat(b2.spirit) || 0,
            essence: parseFloat(b2.essence) || 0,
            matter: parseFloat(b2.matter) || 0,
            substance: parseFloat(b2.substance) || 0,
          },
        };
      }

      // 5. Write ledger rows — per non-zero token type, with child idempotency keys.
      //    These share the transaction with the debit above: the balance change
      //    and the rows that account for it commit together or not at all.
      const tokenEntries: Array<{ type: string; amount: string }> = [
        { type: "Spirit", amount: sSpirit },
        { type: "Essence", amount: sEssence },
        { type: "Matter", amount: sMatter },
        { type: "Substance", amount: sSubstance },
      ].filter((e) => parseFloat(e.amount) > 0);

      for (const entry of tokenEntries) {
        await executeQuery(
          `INSERT INTO token_transactions
           (transaction_group_id, user_id, token_type, amount, source_type, source_id, description, idempotency_key)
         VALUES ($1, $2, $3, -$4::decimal, 'agents_operation', $5, $6, $7)`,
          [
            groupId,
            userId,
            entry.type,
            entry.amount,
            operationType ?? null,
            description,
            `${idempotencyKey}:${entry.type}`,
          ],
          { client },
        );
      }

      const [final] = updateRes.rows;
      if (!final) {
        throw new Error(
          "sync-debit: balance UPDATE returned no row; refusing to report a balance",
        );
      }
      return {
        kind: "ok" as const,
        groupId,
        autoSwap: swapExecution,
        balances: {
          spirit: parseFloat(final.spirit) || 0,
          essence: parseFloat(final.essence) || 0,
          matter: parseFloat(final.matter) || 0,
          substance: parseFloat(final.substance) || 0,
        },
      };
    });

    if (outcome.kind === "already_applied") {
      // Even on idempotency hit, return userId so the caller can persist the
      // alchm.kitchen UUID for downstream profile linking.
      return NextResponse.json(
        { ok: false, reason: "already_applied", userId },
        { status: 409 },
      );
    }
    if (outcome.kind === "insufficient_funds") {
      // Counted after the response: the 402 body is unchanged and never waits on the counter.
      runAfterResponse("economy.recordDebitRefusal", () => recordDebitRefusal(toDebitRefusal(outcome)));
      return NextResponse.json(
        {
          ok: false,
          reason: "insufficient_funds",
          userId,
          balances: outcome.balances,
          ...("autoSwap" in outcome && outcome.autoSwap ? { autoSwap: outcome.autoSwap } : {}),
        },
        { status: 402 },
      );
    }

    return NextResponse.json({
      ok: true,
      userId,
      transactionGroupId: outcome.groupId,
      balances: outcome.balances,
      autoSwap: outcome.autoSwap,
    });
  } catch (error) {
    // Unique-violation on idempotency_key (race condition) → 409
    if ((error as { code?: string })?.code === "23505") {
      return NextResponse.json({ ok: false, reason: "already_applied" }, { status: 409 });
    }
    logger.error("[sync-debit] Internal Error:", error);
    try {
      await executeQuery(
        `INSERT INTO system_metrics (metric_name, metric_value, tags, timestamp)
         VALUES ('failed_agent_debit', 1, $1::jsonb, NOW())`,
        [
          JSON.stringify({
            userEmail,
            amounts,
            operationType,
            error: error instanceof Error ? error.message : String(error),
          }),
        ],
      );
    } catch (metricErr) {
      logger.error("[sync-debit] Dead-letter log write failed:", metricErr);
    }
    return NextResponse.json(
      { ok: false, reason: "internal_error", message: (error as Error).message },
      { status: 500 },
    );
  }
}

/**
 * Instrumented so the debit path has a DURABLE record of being called.
 *
 * The liveness check for this endpoint (agentDebitPathHealth) has to answer
 * "are agents calling while nothing is landing?". Until now the calling half
 * was proxied by agent-authored feed_events, because sync-debit requests were
 * persisted nowhere — so the check could not distinguish "sync-debit is broken"
 * from "the producer stopped calling sync-debit but kept posting feed events".
 * request_log_entries makes the traffic signal measure the thing it is about.
 *
 * It also matters that STATUS is recorded: the outage was 1,349 calls/day at
 * 100% HTTP 500, which is unmistakable in this table and was invisible without
 * it. `/api/admin/observability` could not have shown it either — that ring is
 * in-memory and resets on every Vercel cold start.
 *
 * skipUserResolution: this is a machine-to-machine endpoint authenticated by
 * X-Sync-Secret, with no session cookie to resolve. Attempting resolution would
 * spend a database round-trip per call to always return null.
 */
export const POST = withObservability(
  { routeName: "/api/economy/sync-debit", skipUserResolution: true },
  handlePost,
);
