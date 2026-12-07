/**
 * Admin: manual agent re-sync to PA (planetary_agents).
 *
 * POST /api/admin/agent-sync
 *
 * Body (one of):
 *   { email:    "<agent>@agentic.alchm.kitchen" }   // re-sync a single user
 *   { agentId:  "<agent>"                       }   // re-sync by agentId
 *   { all:      true                            }   // re-sync ALL is_agent=true users
 *
 * Requires admin role. POSTs to PA's /api/internal/agent-sync with
 * X-Sync-Secret: INTERNAL_API_SECRET. PA forwards updates to alchm.kitchen
 * internally.
 *
 * @file src/app/api/admin/agent-sync/route.ts
 */

import { NextResponse } from "next/server";
import {
  AGENTIC_EMAIL_DOMAIN,
  canonicalizeAgentEmail,
} from "@/lib/agents/canonicalizeAgentEmail";
import { isRetiredAgentEmail } from "@/lib/agents/retiredAgentAddresses";
import { validateAdminRequest } from "@/lib/auth/validateRequest";
import { executeQuery } from "@/lib/database";
import { getServiceUrl } from "@/lib/serviceUrls";
import { AdminAgentSyncRequestSchema } from "@/lib/validation/apiSchemas";
import { userDatabase } from "@/services/userDatabaseService";
import type { AgentSyncBatchResponse, AgentSyncResult } from "@/types/adminAgentSync";
import { logger } from "@/utils/logger";
import type { NextRequest } from "next/server";

/** The local part of an email — everything before the first "@". */
function localPart(email: string): string {
  const at = email.indexOf("@");
  return at === -1 ? email : email.slice(0, at);
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PA_SYNC_TIMEOUT_MS = 5000;
const BATCH_CONCURRENCY = 4;

interface SyncTarget {
  agentId: string;
  email: string;
  displayName: string | null;
}

type SyncResult = AgentSyncResult;

function getPaConfig(): { url: string; secret: string } | { error: string } {
  const secret = process.env.INTERNAL_API_SECRET;
  // PA Python backend is at api.agents.alchm.kitchen — the bare
  // agents.alchm.kitchen domain is the Next.js UI and does NOT serve
  // /api/internal/agent-sync (would silently 404).
  const base = getServiceUrl("planetaryAgentsApi");
  if (!secret) return { error: "INTERNAL_API_SECRET not configured" };
  return { url: `${base}/api/internal/agent-sync`, secret };
}

async function postOne(
  url: string,
  secret: string,
  target: SyncTarget,
): Promise<SyncResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PA_SYNC_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sync-Secret": secret,
      },
      body: JSON.stringify({
        agentId: target.agentId,
        displayName: target.displayName ?? target.agentId,
        email: target.email,
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "(unreadable)");
      return {
        agentId: target.agentId,
        email: target.email,
        ok: false,
        status: resp.status,
        error: text.slice(0, 200),
      };
    }
    return { agentId: target.agentId, email: target.email, ok: true, status: resp.status };
  } catch (err) {
    return {
      agentId: target.agentId,
      email: target.email,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runBatched(
  url: string,
  secret: string,
  targets: SyncTarget[],
): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (let i = 0; i < targets.length; i += BATCH_CONCURRENCY) {
    const chunk = targets.slice(i, i + BATCH_CONCURRENCY);
    const settled = await Promise.all(chunk.map((t) => postOne(url, secret, t)));
    results.push(...settled);
  }
  return results;
}

type ResolveTargetsResult =
  | { ok: true; targets: SyncTarget[] }
  | { ok: false; response: NextResponse };

/** A refusal that sends nothing to the agents service. */
function refuseTarget(status: number, error: string): ResolveTargetsResult {
  return { ok: false, response: NextResponse.json({ success: false, error }, { status }) };
}

async function resolveSyncTargets(
  body: import("@/lib/validation/apiSchemas").AdminAgentSyncRequest,
): Promise<ResolveTargetsResult> {
  if (body.all) {
    try {
      const result = await executeQuery(
        `SELECT email, name FROM users WHERE is_agent = true ORDER BY email`,
        [],
      );
      const rows = (result.rows ?? []) as Array<{ email: string; name: string | null }>;
      const targets = rows
        .filter((r) => r.email.endsWith(AGENTIC_EMAIL_DOMAIN))
        .map((r) => ({
          agentId: localPart(r.email),
          email: r.email,
          displayName: r.name,
        }));
      return { ok: true, targets };
    } catch (err) {
      logger.error("[admin/agent-sync] DB enumerate failed", err);
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: "Failed to enumerate agentic users" },
          { status: 500 },
        ),
      };
    }
  }

  if (body.email) {
    const email = canonicalizeAgentEmail(body.email);
    if (!email.endsWith(AGENTIC_EMAIL_DOMAIN)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            success: false,
            error: `email must end in ${AGENTIC_EMAIL_DOMAIN}`,
          },
          { status: 400 },
        ),
      };
    }
    const user = await userDatabase.getUserByEmail(email);
    if (!user) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: "User not found" },
          { status: 404 },
        ),
      };
    }
    const userWithName = user as { profile?: { name?: string | null }; name?: string | null };
    const displayName =
      userWithName.profile?.name ?? userWithName.name ?? null;
    return { ok: true, targets: [{ agentId: localPart(email), email, displayName }] };
  }

  if (body.agentId) {
    const rawAgentId = body.agentId.trim();
    // An id, not an address: the agents service receives the part before "@",
    // which would skip the retired-address check below.
    if (rawAgentId.includes("@")) {
      return refuseTarget(400, 'agentId must not contain "@"; send an address as email');
    }
    const email = canonicalizeAgentEmail(`${rawAgentId}${AGENTIC_EMAIL_DOMAIN}`);
    const agentId = localPart(email);
    const { user, lookupFailed } = await userDatabase.getUserByEmail(email).then(
      (found) => ({ user: found, lookupFailed: false }),
      () => ({ user: null, lookupFailed: true }),
    );
    // The agents service would create the account it is asked to sync.
    if (!user && isRetiredAgentEmail(email)) {
      return lookupFailed
        ? refuseTarget(503, `Could not check whether ${email} still has an account; it is a retired agent address, so nothing was synced`)
        : refuseTarget(422, `No account found, and ${email} is a retired agent address`);
    }
    const userWithName = user as
      | { profile?: { name?: string | null }; name?: string | null }
      | null;
    const displayName =
      userWithName?.profile?.name ?? userWithName?.name ?? null;
    return { ok: true, targets: [{ agentId, email, displayName }] };
  }

  return {
    ok: false,
    response: NextResponse.json(
      { success: false, error: "Provide one of: email, agentId, all=true" },
      { status: 400 },
    ),
  };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authResult = await validateAdminRequest(request);
  if ("error" in authResult) return authResult.error;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const parseResult = AdminAgentSyncRequestSchema.safeParse(rawBody);
  if (!parseResult.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parseResult.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const body = parseResult.data;

  const cfg = getPaConfig();
  if ("error" in cfg) {
    return NextResponse.json(
      { success: false, error: cfg.error },
      { status: 503 },
    );
  }

  const resolved = await resolveSyncTargets(body);
  if (!resolved.ok) {
    return resolved.response;
  }

  const { targets } = resolved;

  if (targets.length === 0) {
    return NextResponse.json<AgentSyncBatchResponse>({
      success: true,
      synced: 0,
      failed: 0,
      results: [],
      note: "No agentic users matched",
    });
  }

  const results = await runBatched(cfg.url, cfg.secret, targets);
  const synced = results.filter((r) => r.ok).length;
  const failed = results.length - synced;

  logger.info(
    `[admin/agent-sync] complete: synced=${synced} failed=${failed} adminEmail=${authResult.user.email}`,
  );

  return NextResponse.json<AgentSyncBatchResponse>({
    success: true,
    synced,
    failed,
    results,
  });
}
