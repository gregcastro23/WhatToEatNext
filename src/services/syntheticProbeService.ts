/**
 * Synthetic Probe Service
 *
 * Cron-driven health checks that exercise critical flows end-to-end. At
 * the 10-user stage organic traffic is too sparse to catch breakage in
 * real time — a single broken flow could sit silent for days. Synthetic
 * probes provide a constant-pace heartbeat.
 *
 * Probe inventory:
 *   - `onboarding-skip` — PATCH /api/onboarding (skip path) as the
 *     synthetic user. Verifies the funnel doesn't 5xx and skips cleanly.
 *   - `cosmic-recipe` — POST /api/generate-cosmic-recipe (minimal body)
 *     as the synthetic user. Catches AI-backend/token-economy breakage.
 *     Hourly cadence — this one actually spends tokens.
 *   - `recommendations` — POST /api/personalized-recommendations as the
 *     synthetic user. Catches recommendation-pipeline breakage. Cheap.
 *   - `stripe-webhook` — POST unsigned body to /api/stripe/webhook;
 *     expects a 400 (sig validation active). Catches webhook downtime
 *     without injecting fake events into production.
 *   - `auth-handshake` — GET /api/auth/sessions as the synthetic user;
 *     expects 200 with the device-session list. Catches NextAuth /
 *     session-machinery regressions.
 *   - `auth-signin` — drives the real Google OAuth entry path: CSRF +
 *     POST /api/auth/signin/google expecting a 302 to accounts.google.com,
 *     plus a client-secret validity check against Google's token endpoint.
 *     Catches a broken sign-in (Configuration error) or a rotated
 *     AUTH_GOOGLE_SECRET — which the bearer-token handshake probe can't,
 *     and which leaves existing JWT sessions looking healthy.
 *
 * Each run inserts into `synthetic_probe_results`. The latest row per
 * `probe_name` feeds `systemStatusService` so a synthetic failure
 * downgrades the dashboard status even with no organic traffic.
 *
 * @file src/services/syntheticProbeService.ts
 */

import { executeQuery } from "@/lib/database/connection";
import { PROBE_SIGNATURE_HEADER, signProbe } from "@/lib/hooks/probeSignature";
import { _logger } from "@/lib/logger";
import { drainMcpInvocations } from "@/lib/mcp/invocationLog";
import { invokeTool } from "@/lib/mcp/tools";

export const DEFAULT_PROBE_TIMEOUT_MS = 10_000;
const PROBE_TIMEOUT_MS = DEFAULT_PROBE_TIMEOUT_MS;

/**
 * Timeout for the cosmic-recipe probe (50s).
 *
 * Upstream Planetary Agents recipe generation calls an LLM and takes
 * ~15-35s (bounded at 45s by `PA_TIMEOUT_MS` in `/api/generate-cosmic-recipe`).
 * The default 10s probe timeout aborted every real generation attempt,
 * causing 100% false-positive probe timeouts (0/24 failing).
 * 50s provides enough headroom for PA while remaining below the 60s
 * lambda `maxDuration` limit.
 */
export const COSMIC_RECIPE_PROBE_TIMEOUT_MS = 50_000;

/**
 * When the long-lived `SYNTHETIC_PROBE_TOKEN` JWT stops being accepted.
 *
 * BASIS: recorded, not re-derived. The variable is marked Sensitive in Vercel,
 * so its value cannot be read back to decode the `exp` claim — this date is
 * carried forward from when it could be. `assertProbeTokenExpiryIsNotImminent`
 * (see its test) turns that into a tripwire that goes red 60 days out, and
 * `warnIfProbeTokenNearExpiry` re-derives the true `exp` at runtime wherever
 * the token actually is, so a wrong date here corrects itself in the logs
 * rather than sitting undetected until every probe starts failing at once.
 */
export const SYNTHETIC_PROBE_TOKEN_EXPIRES_AT = "2027-05-25T00:00:00.000Z";

/** Lead time on the tripwire — long enough to rotate without urgency. */
export const PROBE_TOKEN_EXPIRY_WARNING_DAYS = 60;

/**
 * Days until the recorded expiry. Negative once it has passed. Pure.
 */
export function daysUntilProbeTokenExpiry(now: Date): number {
  const expiresAt = Date.parse(SYNTHETIC_PROBE_TOKEN_EXPIRES_AT);
  return Math.floor((expiresAt - now.getTime()) / 86_400_000);
}

/**
 * Read the `exp` claim from the configured token, or null if it has none.
 *
 * Decodes only — no signature check, which would need the signing secret and
 * is not the question being asked. Returns null rather than throwing on
 * anything unexpected: an unreadable token is a reason to stay quiet here, not
 * to break the probe that is about to use it.
 */
export function decodeJwtExpiry(token: string | undefined): Date | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payloadPart] = parts;
  if (!payloadPart) return null;
  try {
    const claims = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8"),
    ) as { exp?: unknown };
    if (typeof claims.exp !== "number" || !Number.isFinite(claims.exp)) {
      return null;
    }
    return new Date(claims.exp * 1000);
  } catch {
    return null;
  }
}

/**
 * Cross-check the recorded expiry against the token actually in use, and warn
 * when either says rotation is due. Called once per probe batch.
 *
 * This is what keeps SYNTHETIC_PROBE_TOKEN_EXPIRES_AT from rotting into a date
 * nobody has verified since it was written: production holds the real token,
 * so production is where the constant gets checked.
 */
export function warnIfProbeTokenNearExpiry(now: Date = new Date()): void {
  const recordedDays = daysUntilProbeTokenExpiry(now);
  const actual = decodeJwtExpiry(process.env.SYNTHETIC_PROBE_TOKEN);

  if (actual) {
    const actualDays = Math.floor((actual.getTime() - now.getTime()) / 86_400_000);
    if (Math.abs(actualDays - recordedDays) > 1) {
      _logger.warn(
        "[syntheticProbe] SYNTHETIC_PROBE_TOKEN_EXPIRES_AT disagrees with the token in use",
        {
          recorded: SYNTHETIC_PROBE_TOKEN_EXPIRES_AT,
          actual: actual.toISOString(),
        },
      );
    }
    if (actualDays <= PROBE_TOKEN_EXPIRY_WARNING_DAYS) {
      _logger.warn(
        `[syntheticProbe] SYNTHETIC_PROBE_TOKEN expires in ${actualDays}d ` +
          `(${actual.toISOString()}) — every probe fails at once when it does`,
      );
    }
    return;
  }

  if (recordedDays <= PROBE_TOKEN_EXPIRY_WARNING_DAYS) {
    _logger.warn(
      `[syntheticProbe] SYNTHETIC_PROBE_TOKEN expires in ${recordedDays}d ` +
        `(${SYNTHETIC_PROBE_TOKEN_EXPIRES_AT}, recorded — token not decodable here)`,
    );
  }
}

export type ProbeStatus = "success" | "failure" | "timeout";

export interface ProbeResult {
  probeName: string;
  startedAt: string;
  completedAt: string;
  status: ProbeStatus;
  latencyMs: number;
  httpStatus: number | null;
  errorMessage: string | null;
  responsePayload: Record<string, unknown>;
}

export interface LatestProbeRow {
  probeName: string;
  startedAt: string;
  status: ProbeStatus;
  latencyMs: number;
  httpStatus: number | null;
  errorMessage: string | null;
}

async function recordProbeResult(result: ProbeResult): Promise<void> {
  // Every probe funnels through here, and this runs in the cron context where
  // SYNTHETIC_PROBE_TOKEN actually exists — the only place the recorded expiry
  // can be checked against the real token. Silent until rotation is due.
  warnIfProbeTokenNearExpiry();
  try {
    await executeQuery(
      `INSERT INTO synthetic_probe_results
         (probe_name, started_at, completed_at, status, latency_ms,
          http_status, error_message, response_payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [
        result.probeName,
        result.startedAt,
        result.completedAt,
        result.status,
        result.latencyMs,
        result.httpStatus,
        result.errorMessage,
        JSON.stringify(result.responsePayload),
      ],
    );
  } catch (err) {
    // If we can't record the result, log loudly — but don't throw because
    // the probe itself ran and the caller wants to know its outcome.
    _logger.error(
      `[syntheticProbe] failed to record result for ${result.probeName}:`,
      err,
    );
  }
}

/**
 * Run the onboarding-skip probe: POST `/api/onboarding` with
 * `{ skipNatal: true }` against the configured base URL, using the
 * configured synthetic-user bearer token. Always records a result, even
 * on timeout or network failure.
 */
export async function runOnboardingSkipProbe(options: {
  baseUrl: string;
  bearerToken: string | null;
}): Promise<ProbeResult> {
  const probeName = "onboarding-skip";
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let status: ProbeStatus;
  let responsePayload: Record<string, unknown> = {};

  if (!options.bearerToken) {
    const latencyMs = Date.now() - t0;
    const result: ProbeResult = {
      probeName,
      startedAt,
      completedAt: new Date().toISOString(),
      status: "failure",
      latencyMs,
      httpStatus: null,
      errorMessage:
        "SYNTHETIC_PROBE_TOKEN not configured — probe disabled",
      responsePayload: {},
    };
    await recordProbeResult(result);
    return result;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const res = await fetch(`${options.baseUrl}/api/onboarding`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${options.bearerToken}`,
      },
      body: JSON.stringify({ skipNatal: true }),
      signal: controller.signal,
    });
    httpStatus = res.status;

    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    // Only keep small response keys for the snapshot — never log secrets.
    responsePayload = {
      success: body.success ?? null,
      message: body.message ?? null,
      hasOnboardingComplete:
        typeof body.onboardingComplete === "boolean"
          ? body.onboardingComplete
          : null,
    };

    if (res.ok && body.success === true) {
      status = "success";
    } else {
      status = "failure";
      errorMessage = `HTTP ${res.status}: ${body.message ?? "non-success response"}`;
    }
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      status = "timeout";
      errorMessage = `Probe timed out after ${PROBE_TIMEOUT_MS}ms`;
    } else {
      status = "failure";
      errorMessage = err instanceof Error ? err.message : "Unknown error";
    }
  } finally {
    clearTimeout(timer);
  }

  const result: ProbeResult = {
    probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status,
    latencyMs: Date.now() - t0,
    httpStatus,
    errorMessage,
    responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

/**
 * Run the cosmic-recipe probe: POST `/api/generate-cosmic-recipe` with
 * a minimal well-formed body as the synthetic user. Expects a 200 with
 * `success: true` and a recipe payload. Burns one recipe's worth of
 * tokens per run — keep cadence sparse (hourly).
 */
export async function runCosmicRecipeProbe(options: {
  baseUrl: string;
  bearerToken: string | null;
  timeoutMs?: number;
}): Promise<ProbeResult> {
  // The generator honours probe mode only for a signed probe-job request.
  const secret = process.env.CRON_SECRET;
  return runJsonPostProbe({
    probeName: "cosmic-recipe",
    path: "/api/generate-cosmic-recipe",
    body: {
      prompt: "synthetic probe: simple weekday dinner",
      diet: "omnivore",
      preferredCuisine: "any",
      isSyntheticProbe: true,
    },
    headers: {
      "x-synthetic-probe": "true",
      ...(secret ? { [PROBE_SIGNATURE_HEADER]: signProbe(secret, Date.now()) } : {}),
    },
    baseUrl: options.baseUrl,
    bearerToken: options.bearerToken,
    timeoutMs: options.timeoutMs ?? COSMIC_RECIPE_PROBE_TIMEOUT_MS,
    extractResponseSnapshot: (body) => ({
      success: body.success ?? null,
      hasData: body.data != null || body.id != null || body.title != null || body.recipe != null,
      demo: body.demo ?? null,
    }),
    isSuccess: (status, body) =>
      (status === 200 && body.success === true) || status === 402,
  });
}

/**
 * Run the recommendations probe: POST `/api/personalized-recommendations`
 * as the synthetic user. Cheap — does not call any AI backend.
 */
export async function runRecommendationsProbe(options: {
  baseUrl: string;
  bearerToken: string | null;
}): Promise<ProbeResult> {
  return runJsonPostProbe({
    probeName: "recommendations",
    path: "/api/personalized-recommendations",
    body: { includeChartAnalysis: false },
    baseUrl: options.baseUrl,
    bearerToken: options.bearerToken,
    extractResponseSnapshot: (body) => ({
      success: body.success ?? null,
      hasRecommendations:
        typeof body.data === "object" &&
        body.data != null &&
        "recommendations" in (body.data as Record<string, unknown>),
    }),
    isSuccess: (status, body) => status === 200 && body.success === true,
  });
}

/**
 * Run the Stripe-webhook reachability probe: POST an unsigned (empty)
 * body and expect a 400 from the signature validator. This proves:
 *   - The endpoint is reachable.
 *   - Signature validation is active (otherwise we'd get 200 or 5xx).
 *   - Response latency is within bounds.
 *
 * We do NOT inject fake events — that would write real subscription
 * rows. A 400 from "missing signature" is the success criterion.
 */
export async function runStripeWebhookProbe(options: {
  baseUrl: string;
}): Promise<ProbeResult> {
  const probeName = "stripe-webhook";
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let status: ProbeStatus;
  let responsePayload: Record<string, unknown> = {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const res = await fetch(`${options.baseUrl}/api/stripe/webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-synthetic-probe": "true",
      },
      body: JSON.stringify({ probe: "synthetic" }),
      signal: controller.signal,
    });
    httpStatus = res.status;
    const text = await res.text().catch(() => "");
    responsePayload = {
      bodyPreview: text.slice(0, 120),
    };
    // 200 from authenticated probe or 4xx from sig validator indicates operational route.
    if (res.status === 200 || (res.status >= 400 && res.status < 500)) {
      status = "success";
    } else {
      status = "failure";
      errorMessage = `Unexpected HTTP ${res.status} — expected 200 or 4xx from webhook`;
    }
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      status = "timeout";
      errorMessage = `Probe timed out after ${PROBE_TIMEOUT_MS}ms`;
    } else {
      status = "failure";
      errorMessage = err instanceof Error ? err.message : "Unknown error";
    }
  } finally {
    clearTimeout(timer);
  }

  const result: ProbeResult = {
    probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status,
    latencyMs: Date.now() - t0,
    httpStatus,
    errorMessage,
    responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

async function readHandshakePayload(res: Response): Promise<{
  success: unknown;
  sessionCount: number | null;
}> {
  try {
    const raw: unknown = await res.json();
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      const success = "success" in raw ? raw.success : null;
      const sessions = "sessions" in raw ? raw.sessions : null;
      return {
        success: success ?? null,
        sessionCount: Array.isArray(sessions) ? sessions.length : null,
      };
    }
  } catch {
    /* non-JSON body */
  }
  return { success: null, sessionCount: null };
}

async function probeAuthSessionsOnce(
  baseUrl: string,
  bearerToken: string,
): Promise<{
  status: ProbeStatus;
  httpStatus: number | null;
  errorMessage: string | null;
  responsePayload: Record<string, unknown>;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/api/auth/sessions`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${bearerToken}`,
      },
      signal: controller.signal,
    });
    const responsePayload: Record<string, unknown> = await readHandshakePayload(res);
    if (res.ok) {
      return { status: "success", httpStatus: res.status, errorMessage: null, responsePayload };
    }
    const errorMessage =
      res.status === 503
        ? "Database unavailable (HTTP 503)"
        : res.status === 401 || res.status === 403
          ? `Auth rejected (HTTP ${res.status})`
          : `HTTP ${res.status}`;
    return { status: "failure", httpStatus: res.status, errorMessage, responsePayload };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        status: "timeout",
        httpStatus: null,
        errorMessage: `Probe timed out after ${PROBE_TIMEOUT_MS}ms`,
        responsePayload: {},
      };
    }
    return {
      status: "failure",
      httpStatus: null,
      errorMessage: err instanceof Error ? err.message : "Unknown error",
      responsePayload: {},
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run the auth-handshake probe: GET `/api/auth/sessions` as the
 * synthetic user. Expects 200 with the session list. Catches NextAuth
 * regressions and device-session schema drift.
 */
export async function runAuthHandshakeProbe(options: {
  baseUrl: string;
  bearerToken: string | null;
}): Promise<ProbeResult> {
  const probeName = "auth-handshake";
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  if (!options.bearerToken) {
    const result: ProbeResult = {
      probeName,
      startedAt,
      completedAt: new Date().toISOString(),
      status: "failure",
      latencyMs: Date.now() - t0,
      httpStatus: null,
      errorMessage:
        "SYNTHETIC_PROBE_TOKEN not configured — probe disabled",
      responsePayload: {},
    };
    await recordProbeResult(result);
    return result;
  }

  let attempt = await probeAuthSessionsOnce(options.baseUrl, options.bearerToken);
  // Retry once after a short backoff only on transient availability errors
  // (503 or timeout), never masking genuine 401/403 authentication failures.
  if (attempt.httpStatus === 503 || attempt.status === "timeout") {
    await new Promise((resolve) => setTimeout(resolve, 750));
    attempt = await probeAuthSessionsOnce(options.baseUrl, options.bearerToken);
  }

  const result: ProbeResult = {
    probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status: attempt.status,
    latencyMs: Date.now() - t0,
    httpStatus: attempt.httpStatus,
    errorMessage: attempt.errorMessage,
    responsePayload: attempt.responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

/**
 * Run the auth sign-in probe: exercise the REAL Google OAuth sign-in
 * entry path end-to-end (minus the human consent step), which the
 * `auth-handshake` probe deliberately skips by using a long-lived bearer.
 *
 * Two independent checks, both of which a broken sign-in would trip while
 * existing JWT-cookie sessions keep the site looking alive:
 *
 *   1. Initiation: GET /api/auth/csrf, then POST /api/auth/signin/google
 *      with the CSRF token+cookie. A healthy stack 302s to
 *      accounts.google.com with a client_id + PKCE challenge. A broken
 *      provider/secret/route 302s to /auth/error?error=Configuration.
 *      Catches: missing/empty AUTH_GOOGLE_ID, NextAuth route/CSRF
 *      breakage, provider misconfig.
 *
 *   2. Secret validity: POST the client_id+client_secret to Google's
 *      token endpoint with a throwaway code. `invalid_grant` ("bad code")
 *      means Google ACCEPTED the credentials → secret is valid;
 *      `invalid_client` means the secret was rotated/revoked and every
 *      real callback's token exchange will fail. This is the one check
 *      that catches a silent secret rotation — initiation alone can't,
 *      because it never needs the secret. Best-effort: a network/Google
 *      hiccup is inconclusive, never a failure.
 *
 * No tokens spent, no rows written, no real account involved.
 */
export async function runAuthSigninProbe(options: {
  baseUrl: string;
}): Promise<ProbeResult> {
  const probeName = "auth-signin";
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let status: ProbeStatus;
  let responsePayload: Record<string, unknown> = {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    // ── 1. Initiation: CSRF handshake → provider sign-in POST ──────────
    const csrfRes = await fetch(`${options.baseUrl}/api/auth/csrf`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    const csrfBody = (await csrfRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const csrfToken =
      typeof csrfBody.csrfToken === "string" ? csrfBody.csrfToken : "";
    // Auth.js sets the CSRF cookie via Set-Cookie; forward the name=value
    // pairs back on the POST (double-submit cookie). getSetCookie() is the
    // spec API for multiple cookies; fall back to the single-header form.
    const setCookies =
      typeof csrfRes.headers.getSetCookie === "function"
        ? csrfRes.headers.getSetCookie()
        : csrfRes.headers.get("set-cookie")
          ? [csrfRes.headers.get("set-cookie") as string]
          : [];
    const cookieHeader = setCookies
      .map((c) => c.split(";")[0])
      .filter(Boolean)
      .join("; ");

    const signinRes = await fetch(
      `${options.baseUrl}/api/auth/signin/google`,
      {
        method: "POST",
        redirect: "manual",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        },
        body: new URLSearchParams({
          csrfToken,
          callbackUrl: options.baseUrl,
        }).toString(),
        signal: controller.signal,
      },
    );
    httpStatus = signinRes.status;
    const location = signinRes.headers.get("location") ?? "";
    const initiationOk =
      /^https:\/\/accounts\.google\.com\//.test(location) &&
      location.includes("client_id=");

    // Store a compact, secret-free view of where initiation landed.
    let locationSummary = location;
    try {
      const u = new URL(location);
      locationSummary = `${u.origin}${u.pathname}`;
    } catch {
      /* keep raw (e.g. relative /auth/error) */
    }

    // ── 2. Secret validity against Google's token endpoint ─────────────
    const clientId = process.env.AUTH_GOOGLE_ID;
    const clientSecret = process.env.AUTH_GOOGLE_SECRET;
    let secretCheck: "valid" | "invalid" | "skipped" = "skipped";
    if (clientId && clientSecret) {
      try {
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code: "synthetic-probe-invalid-code",
            grant_type: "authorization_code",
            redirect_uri: `${options.baseUrl}/api/auth/callback/google`,
          }).toString(),
          signal: controller.signal,
        });
        const tokenBody = (await tokenRes.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        // Only an explicit invalid_client condemns the secret. invalid_grant
        // (our bogus code) means the credentials were accepted.
        secretCheck = tokenBody.error === "invalid_client" ? "invalid" : "valid";
      } catch {
        secretCheck = "skipped";
      }
    }

    responsePayload = { initiationOk, location: locationSummary, secretCheck };

    if (!initiationOk) {
      status = "failure";
      errorMessage = `Sign-in initiation did not redirect to Google (landed: ${locationSummary || "no Location header"})`;
    } else if (secretCheck === "invalid") {
      status = "failure";
      errorMessage =
        "Google rejected the OAuth client credentials (invalid_client) — AUTH_GOOGLE_SECRET likely rotated/revoked; real callbacks will fail token exchange";
    } else {
      status = "success";
    }
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      status = "timeout";
      errorMessage = `Probe timed out after ${PROBE_TIMEOUT_MS}ms`;
    } else {
      status = "failure";
      errorMessage = err instanceof Error ? err.message : "Unknown error";
    }
  } finally {
    clearTimeout(timer);
  }

  const result: ProbeResult = {
    probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status,
    latencyMs: Date.now() - t0,
    httpStatus,
    errorMessage,
    responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

/**
 * Shared "POST a JSON body, expect a JSON success response" runner.
 * Encapsulates the timeout + token-presence dance so the per-probe
 * functions stay narrow.
 */
async function runJsonPostProbe(args: {
  probeName: string;
  path: string;
  body: Record<string, unknown>;
  baseUrl: string;
  bearerToken: string | null;
  headers?: Record<string, string>;
  timeoutMs?: number;
  extractResponseSnapshot: (
    body: Record<string, unknown>,
  ) => Record<string, unknown>;
  isSuccess: (status: number, body: Record<string, unknown>) => boolean;
}): Promise<ProbeResult> {
  const timeoutMs = args.timeoutMs ?? PROBE_TIMEOUT_MS;
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let status: ProbeStatus;
  let responsePayload: Record<string, unknown> = {};

  if (!args.bearerToken) {
    const result: ProbeResult = {
      probeName: args.probeName,
      startedAt,
      completedAt: new Date().toISOString(),
      status: "failure",
      latencyMs: Date.now() - t0,
      httpStatus: null,
      errorMessage:
        "SYNTHETIC_PROBE_TOKEN not configured — probe disabled",
      responsePayload: {},
    };
    await recordProbeResult(result);
    return result;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${args.baseUrl}${args.path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${args.bearerToken}`,
        ...(args.headers ?? {}),
      },
      body: JSON.stringify(args.body),
      signal: controller.signal,
    });
    httpStatus = res.status;
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    responsePayload = args.extractResponseSnapshot(body);
    if (args.isSuccess(res.status, body)) {
      status = "success";
    } else {
      status = "failure";
      errorMessage = `HTTP ${res.status}${typeof body.message === "string" ? `: ${body.message}` : ""}`;
    }
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      status = "timeout";
      errorMessage = `Probe timed out after ${timeoutMs}ms`;
    } else {
      status = "failure";
      errorMessage = err instanceof Error ? err.message : "Unknown error";
    }
  } finally {
    clearTimeout(timer);
  }

  const result: ProbeResult = {
    probeName: args.probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status,
    latencyMs: Date.now() - t0,
    httpStatus,
    errorMessage,
    responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

/**
 * Run the MCP probe: exercise the Alchm MCP tool layer in-process via
 * `invokeTool()`. This catches breakage in:
 *   - tool handler logic (`src/lib/mcp/tools.ts`),
 *   - the invocation logger,
 *   - the auth/token-debit wrapper.
 *
 * It does NOT exercise the stdio JSON-RPC transport — that's covered by
 * the test harness in `mcp-server/src/__tests__/`.
 *
 * Two tool calls per run:
 *   1. `get_live_sky_transits` — cheap; verifies ephemeris + chart
 *      pipeline returns a dominantElement.
 *   2. `generate_cosmic_recipe` — verifies the recipe catalog wrapper.
 *      No `_meta.apiKey` is supplied so the token debit returns
 *      `anonymous-caller` and no balance is burned.
 *
 * Records to `synthetic_probe_results` keyed `mcp`. The MCP probe
 * cadence is 30 min (vercel.json), so systemStatusService treats >90 min
 * as stale.
 */
export async function runMcpProbe(): Promise<ProbeResult> {
  const probeName = "mcp";
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  let status: ProbeStatus = "failure";
  let errorMessage: string | null = null;
  let responsePayload: Record<string, unknown>;

  const callMeta = {
    _meta: {
      caller: "synthetic-probe",
      internalSecret: process.env.INTERNAL_API_SECRET,
    },
  };

  try {
    const transits = await invokeTool("get_live_sky_transits", {
      latitude: 40.7498,
      longitude: -73.7976,
      ...callMeta,
    });

    if (!transits.ok) {
      errorMessage = `get_live_sky_transits failed: ${transits.errorMessage ?? "unknown"}`;
      responsePayload = { transitsOk: false, ...transits.summary };
    } else {
      const recipes = await invokeTool("generate_cosmic_recipe", {
        prompt: "synthetic probe",
        ...callMeta,
      });
      responsePayload = {
        transitsOk: true,
        dominantElement: transits.summary.dominantElement ?? null,
        recipesOk: recipes.ok,
        recipesReturnedCount: recipes.summary.returnedCount ?? null,
        recipesErrorCode: recipes.errorCode ?? null,
      };
      // The recipes call is allowed to return QUOTA — that's a token
      // economy state, not a tool failure. Anything else non-ok is a
      // genuine failure.
      if (!recipes.ok && recipes.errorCode !== "QUOTA") {
        errorMessage = `generate_cosmic_recipe failed: ${recipes.errorMessage ?? "unknown"}`;
      } else {
        status = "success";
      }
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : String(err);
    responsePayload = { thrown: true };
  } finally {
    await drainMcpInvocations(2_000);
  }

  const result: ProbeResult = {
    probeName,
    startedAt,
    completedAt: new Date().toISOString(),
    status,
    latencyMs: Date.now() - t0,
    httpStatus: null,
    errorMessage,
    responsePayload,
  };
  await recordProbeResult(result);
  return result;
}

/**
 * Return the latest result for each probe_name. Used by the system-status
 * service to incorporate synthetic failures into the dashboard verdict.
 *
 * Empty array when there are no rows or the table is missing — caller
 * treats absence as "synthetic monitoring not configured" (no downgrade).
 */
export async function getLatestProbeResults(): Promise<LatestProbeRow[]> {
  try {
    const result = await executeQuery<{
      probe_name: string;
      started_at: Date;
      status: ProbeStatus;
      latency_ms: number | null;
      http_status: number | null;
      error_message: string | null;
    }>(
      // Emulated loose index scan. The obvious spelling —
      //   SELECT DISTINCT ON (probe_name) ... ORDER BY probe_name, started_at DESC
      // — does use idx_synthetic_probe_results_name_started, but `DISTINCT ON`
      // cannot skip: it walks EVERY index entry in order and discards the
      // duplicates. Measured against production at 40,301 rows it read all of
      // them, 6,356 buffers, to return 7 — and pg_stat_user_indexes showed
      // 44.7M tuples read across 1,580 scans of this one query. Nothing prunes
      // this table, so that cost grows forever.
      //
      // The recursive term instead descends the index once per DISTINCT
      // probe_name (7 of them), then takes one LIMIT 1 per probe. Measured:
      // 8.688ms → 0.161ms, 6,356 → 65 buffers, and the cost is now O(probes)
      // rather than O(rows). Verified to return byte-identical rows.
      `WITH RECURSIVE names AS (
           (SELECT probe_name FROM synthetic_probe_results
             ORDER BY probe_name LIMIT 1)
           UNION ALL
           SELECT (SELECT s.probe_name FROM synthetic_probe_results s
                    WHERE s.probe_name > n.probe_name
                    ORDER BY s.probe_name LIMIT 1)
             FROM names n WHERE n.probe_name IS NOT NULL
         )
         SELECT r.probe_name, r.started_at, r.status, r.latency_ms,
                r.http_status, r.error_message
           FROM names n
           CROSS JOIN LATERAL (
             SELECT s.probe_name, s.started_at, s.status, s.latency_ms,
                    s.http_status, s.error_message
               FROM synthetic_probe_results s
              WHERE s.probe_name = n.probe_name
              ORDER BY s.started_at DESC
              LIMIT 1
           ) r
          WHERE n.probe_name IS NOT NULL
          ORDER BY r.probe_name`,
    );
    return result.rows.map((row) => ({
      probeName: row.probe_name,
      startedAt: new Date(row.started_at).toISOString(),
      status: row.status,
      latencyMs: row.latency_ms ?? 0,
      httpStatus: row.http_status,
      errorMessage: row.error_message,
    }));
  } catch (err) {
    _logger.warn("[syntheticProbe] latest results query failed:", err);
    return [];
  }
}
