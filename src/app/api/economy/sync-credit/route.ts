import { NextResponse } from "next/server";
import {
  AGENTIC_EMAIL_DOMAIN,
  canonicalizeAgentEmail,
} from "@/lib/agents/canonicalizeAgentEmail";
import {
  RetiredAgentAddressError,
  isRetiredAgentEmail,
} from "@/lib/agents/retiredAgentAddresses";
import { executeQuery } from "@/lib/database";
import { uncoveredPentacleRefund } from "@/lib/economy/pentacleRefundGuard";
import { safeEqual } from "@/lib/hooks/secureCompare";
import { _logger } from "@/lib/logger";
import { withObservability } from "@/lib/observability/withObservability";
import { SyncCreditRequestSchema } from "@/lib/validation/apiSchemas";
import { feedDatabase } from "@/services/feedDatabaseService";
import { notificationDatabase } from "@/services/notificationDatabaseService";
import { DAILY_YIELD_SOURCES } from "@/services/tokenEconomyQueries";
import { tokenEconomy } from "@/services/TokenEconomyService";
import type { TokenType } from "@/types/economy";
import type { NextRequest } from "next/server";

/**
 * POST /api/economy/sync-credit
 * 
 * Internal server-to-server endpoint for syncing token credits from planetary-agents.
 * 
 * Headers:
 *   X-Sync-Secret: <ALCHM_KITCHEN_SYNC_SECRET>
 * 
 * Body:
 *   {
 *     userEmail: string,
 *     amounts: { spirit: string, essence: string, matter: string, substance: string },
 *     source: string,
 *     idempotencyKey: string
 *   }
 */
/**
 * Sources that are once-per-user-per-UTC-day BY DEFINITION, and therefore get
 * the semantic daily guard in §3b plus the chart requirement in §2b.
 *
 * `agents_yield` is also the value `source` defaults to when a caller omits it,
 * so an omitted source lands here too — deliberately, since that is exactly what
 * Planetary Agents' push does.
 *
 * Everything else routed through this endpoint (transit_attunement / Sky Drops,
 * and the rest) is legitimately multi-per-day and must NOT be day-capped.
 */
const DAILY_YIELD_SOURCE_SET: ReadonlySet<string> = new Set(
  DAILY_YIELD_SOURCES,
);

async function handlePost(req: NextRequest) {
  try {
    // 1. Validate Sync Secret
    const authHeader = req.headers.get("X-Sync-Secret");
    const syncSecret = process.env.ALCHM_KITCHEN_SYNC_SECRET;

    if (!safeEqual(authHeader, syncSecret)) {
      return NextResponse.json(
        { ok: false, reason: "unauthorized", error: "Unauthorized" },
        { status: 401 }
      );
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

    const parseResult = SyncCreditRequestSchema.safeParse(rawBody);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          ok: false,
          reason: "invalid_request",
          message: "Missing required fields",
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { userEmail, amounts, source, idempotencyKey, metadata } = parseResult.data;

    // `source` defaults to agents_yield when the caller omits it, so the
    // resolved value — not the raw field — decides which rules apply below.
    const resolvedSource = source ?? "agents_yield";
    const isDailyYield = DAILY_YIELD_SOURCE_SET.has(resolvedSource);

    const normalizedEmail = canonicalizeAgentEmail(userEmail);

    // 2. Look up user ID by email.
    let userResult = await executeQuery<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [normalizedEmail]
    );

    if (userResult.rows.length === 0) {
      if (!normalizedEmail.endsWith(AGENTIC_EMAIL_DOMAIN)) {
        return NextResponse.json(
          { ok: false, reason: "user_not_found", error: "user_not_found" },
          { status: 404 }
        );
      }

      // A daily-yield credit must never CREATE the account it pays. Auto-
      // provisioning here minted paid, chart-less users for any unrecognised
      // @agentic.alchm.kitchen address — which is how two 2026-07-19 smoke-test
      // vessels ended up drawing daily yield. Identity creation belongs to the
      // agent-creation path (which builds a chart); this endpoint only credits
      // identities that already exist.
      if (isDailyYield) {
        return NextResponse.json(
          {
            ok: false,
            reason: "user_not_found",
            error: "user_not_found",
            message:
              "Daily yield cannot auto-provision an account. Create the agent first.",
          },
          { status: 404 }
        );
      }

      if (isRetiredAgentEmail(normalizedEmail)) {
        return NextResponse.json(
          {
            ok: false,
            reason: "retired_agent_address",
            error: "retired_agent_address",
            message: new RetiredAgentAddressError(normalizedEmail).message,
          },
          { status: 422 },
        );
      }

      // Auto-provision agentic user (non-yield sources only)
      userResult = await executeQuery<{ id: string }>(
        `INSERT INTO users (email, password_hash, role, is_active, email_verified, is_agent, profile, preferences, login_count, created_at, updated_at)
         VALUES ($1, 'AGENT_NO_LOGIN', 'USER'::user_role, true, true, true, $2, '{}'::jsonb, 0, now(), now())
         ON CONFLICT (email) DO UPDATE SET is_agent = true
         RETURNING id`,
        [normalizedEmail, JSON.stringify({ email: normalizedEmail, isAgent: true })]
      );
    }

    const [creditUserRow] = userResult.rows;
    if (!creditUserRow) {
      throw new Error("sync-credit: user upsert returned no row");
    }
    const userId = creditUserRow.id;

    // 2b. Daily yield requires a chart — the SAME eligibility predicate the
    // in-repo cron uses (agentDailyYield.ts: non-empty `natal_positions`). Two
    // producers paying the same population must agree on who that population
    // is, or the one with the looser rule silently defines it.
    if (isDailyYield) {
      const chart = await executeQuery<{ ok: boolean }>(
        `SELECT (up.natal_positions IS NOT NULL
                 AND up.natal_positions::text NOT IN ('[]', 'null', '{}')) AS ok
           FROM user_profiles up WHERE up.user_id = $1 LIMIT 1`,
        [userId]
      );
      if (!chart.rows[0]?.ok) {
        return NextResponse.json(
          {
            ok: false,
            reason: "no_chart",
            message:
              "Daily yield requires a natal chart (matches the agents-daily-yield cron predicate).",
          },
          { status: 422 }
        );
      }
    }

    // 3. Idempotency pre-check. creditMultipleTokens stores per-axis keys suffixed
    // with the token type (`<key>:Spirit` …), so probing the raw key alone would
    // miss a prior credit — the replay would then fall through to a 200 and (for
    // transit_attunement) re-fire the Sky Drop feed/bell every hour the engine
    // re-checks. Probe the raw key AND the four suffixed forms so a replay is
    // reliably caught here → 409, no double credit, no duplicate surfacing.
    const idempotencyVariants = [
      idempotencyKey,
      ...(["Spirit", "Essence", "Matter", "Substance"] as const).map(
        (t) => `${idempotencyKey}:${t}`,
      ),
    ];
    const existingTxn = await executeQuery(
      "SELECT id FROM token_transactions WHERE idempotency_key = ANY($1::text[]) LIMIT 1",
      [idempotencyVariants]
    );

    if (existingTxn.rows.length > 0) {
      return NextResponse.json(
        { ok: false, reason: "already_applied" },
        { status: 409 }
      );
    }

    // 3b. SEMANTIC daily guard — the one that actually stops the double-credit.
    //
    // Key-based idempotency cannot catch this class of duplicate. Two producers
    // pay the same daily yield under structurally non-colliding namespaces:
    //   in-repo cron   DailyYieldService.ts:330  `daily:agents:<uuid>:<date>`
    //   this endpoint  caller-supplied           `agentic:yield:<email>:<date>`
    // Different strings for the same economic event, so §3 above can never
    // return 409 no matter how many key variants it probes. Measured
    // 2026-07-19..21: 30 agents/day paid twice, ~240 tokens/day of excess.
    //
    // Daily yield is once-per-user-per-UTC-day BY DEFINITION, so check that
    // invariant directly instead of trying to make the key strings agree. This
    // is deliberately scoped to the daily-yield sources — transit attunement,
    // Sky Drops and the other sync sources are legitimately multi-per-day.
    if (isDailyYield) {
      const sameDay = await executeQuery<{ id: string }>(
        `SELECT id FROM token_transactions
          WHERE user_id = $1
            AND source_type = $2
            AND (created_at AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date
          LIMIT 1`,
        [userId, resolvedSource]
      );
      if (sameDay.rows.length > 0) {
        return NextResponse.json(
          {
            ok: false,
            reason: "already_applied",
            message: `${resolvedSource} already credited for this UTC day`,
          },
          { status: 409 }
        );
      }
    }

    // 4. Transform amounts to Credit array
    const credits: Array<{ tokenType: TokenType; amount: number }> = [
      { tokenType: "Spirit" as const, amount: Math.max(0, Number(amounts.spirit) || 0) },
      { tokenType: "Essence" as const, amount: Math.max(0, Number(amounts.essence) || 0) },
      { tokenType: "Matter" as const, amount: Math.max(0, Number(amounts.matter) || 0) },
      { tokenType: "Substance" as const, amount: Math.max(0, Number(amounts.substance) || 0) },
    ].filter(c => c.amount > 0);

    // 4b. A Pentacles conversion refund returns ESMS that sync-debit took for
    // the same quote. It may return no more than that debit, axis by axis, or
    // it would mint.
    if (resolvedSource === "pentacle_conversion_refund") {
      const uncovered = await uncoveredPentacleRefund(userId, idempotencyKey, credits);
      if (uncovered !== null) {
        return NextResponse.json(
          { ok: false, reason: "no_matching_debit", message: uncovered },
          { status: 422 },
        );
      }
    }

    // 5. Apply credits. `resolvedSource` (not a third copy of the `source ||
    // "agents_yield"` fallback) — the value that was GUARDED above must be the
    // value that is WRITTEN, or a future edit to one can silently desync them.
    //
    // The *Detailed* variant: `creditMultipleTokens` answers null both for a
    // lost once-per-day race and for a failed transaction, and a producer may
    // take "already_applied" to mean the credit was delivered.
    const outcome = await tokenEconomy.creditMultipleTokensDetailed(
      userId,
      credits,
      resolvedSource,
      {
        idempotencyKey,
        description: `Sync: ${resolvedSource}`,
      }
    );

    if (outcome.status === "failed") {
      // The service has logged the cause. Sending the same key again is safe:
      // §3 refuses it if the credit turns out to be in the ledger.
      return NextResponse.json(
        {
          ok: false,
          reason: "credit_failed",
          retryable: true,
          message: "The credit could not be confirmed. Retry with the same idempotencyKey.",
        },
        { status: 503 }
      );
    }

    if (outcome.status === "already_applied") {
      // The once-per-day index caught a concurrent daily-yield credit.
      return NextResponse.json(
        { ok: false, reason: "already_applied" },
        { status: 409 }
      );
    }

    // "credited" or "replayed". The balances are null only if reading them
    // after a replay failed.
    const balances = outcome.balances ?? (await tokenEconomy.getBalances(userId));

    // 5a. Stamp the daily-claim timestamp, so the guard works in BOTH
    // directions. §3b stops this endpoint double-paying after the cron; this
    // stops the CRON double-paying after this endpoint, by reusing the check it
    // already performs (`tokenEconomy.hasClaimedToday`, which reads
    // last_daily_claim_agents_at). Without it the fix would be one-sided and
    // hold only by scheduling luck — the cron fires at 00:30 UTC and PA has so
    // far trickled in later, but nothing guarantees that ordering.
    if (isDailyYield) {
      await tokenEconomy.updateDailyClaimTimestamp(
        userId,
        resolvedSource === "agents_yield" ? "agents" : "main",
      );
    }

    // 5b. Surface user-visible Sky Drops (automatic transit airdrops) in the
    // community feed + the notification bell. Best-effort: never block or fail
    // the credit on a surfacing error. PA routes only HUMAN transit_attunement
    // credits through this endpoint (agent attunements stay on the PA/Neon side),
    // so the feed actor is always a human and won't forward back to PA.
    if (source === "transit_attunement") {
      const total =
        metadata?.totalTokens ?? credits.reduce((s, c) => s + c.amount, 0);
      if (total > 0) {
        const { planet, sign, degree, degreeAgentId } = metadata ?? {};
        const where =
          planet && sign && degree !== undefined
            ? `${planet} at ${sign} ${Math.round(degree)}°`
            : planet ?? "an active transit";

        feedDatabase
          .createEvent(userId, "transit_attunement", {
            planet,
            sign,
            degree,
            totalTokens: total,
            degreeAgentId,
          })
          .catch((e) => _logger.error("[sync-credit] sky-drop feed event failed:", e));

        notificationDatabase
          .createNotification(
            userId,
            "transit_attunement",
            "🌠 Sky Drop received",
            `Your ${where} airdropped +${total.toFixed(1)} ESMS across Spirit, Essence, Matter & Substance.`,
            { metadata: { tokenType: "all", tokenAmount: total, planet, sign, degree } },
          )
          .catch((e) => _logger.error("[sync-credit] sky-drop notification failed:", e));
      }
    }

    // 6. Success Response
    return NextResponse.json({
      ok: true,
      balances: {
        spirit: balances.spirit,
        essence: balances.essence,
        matter: balances.matter,
        substance: balances.substance,
      },
    });

  } catch (error) {
    _logger.error("[sync-credit] Internal Error:", error);
    return NextResponse.json(
      { ok: false, reason: "internal_error", message: (error as Error).message },
      { status: 500 }
    );
  }
}

/**
 * Request-logged so agentCreditPathHealth's traffic half is real: the credit
 * check counts request_log_entries on this exact route, and an unwrapped
 * handler would leave its INCIDENT branch (traffic with zero credit rows —
 * the historic 12-week silent-500 shape) permanently unreachable.
 *
 * skipUserResolution: machine-to-machine (X-Sync-Secret), no session cookie.
 */
export const POST = withObservability(
  { routeName: "/api/economy/sync-credit", skipUserResolution: true },
  handlePost,
);
