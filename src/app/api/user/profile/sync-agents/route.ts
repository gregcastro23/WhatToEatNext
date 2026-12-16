/**
 * Authenticated user pull-sync endpoint:
 * POST /api/user/profile/sync-agents
 *
 * Fetches the authenticated user's latest birth chart from Planetary Agents
 * (`GET ${PLANETARY_AGENTS_URL}/api/internal/profile-sync?email=...`),
 * recomputes the full natal chart & ESMS balances, and persists to WTEN
 * without triggering an outbound echo push.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  buildOutboundProfileSyncHeaders,
  resolveAgentsAppBaseUrl,
  trimNonEmpty,
} from "@/lib/agents/pushProfileChartToAgents";
import { readJson } from "@/lib/api/json";
import { computeAndBuildNatalChart } from "@/lib/astrology/computeAndBuildNatalChart";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import {
  AgentsProfileSyncGetResponseSchema,
  type AgentsProfileSyncGetResponse,
} from "@/lib/validation/apiSchemas";
import { userDatabase } from "@/services/userDatabaseService";
import { getBirthLocationLabel } from "@/utils/astrology/birthDisplay";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type FetchRemoteResult =
  | { ok: true; data: AgentsProfileSyncGetResponse }
  | { ok: false; response: NextResponse };

async function fetchAgentsProfileSync(
  email: string,
  headers: Record<string, string>,
): Promise<FetchRemoteResult> {
  const baseUrl = resolveAgentsAppBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/api/internal/profile-sync?email=${encodeURIComponent(email)}`,
      { method: "GET", headers, cache: "no-store", signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, message: `Unable to reach Planetary Agents profile sync (${res.status}).` },
          { status: 502 },
        ),
      };
    }
    const data = await readJson(res, {
      parse: (v) => AgentsProfileSyncGetResponseSchema.parse(v),
    });
    return { ok: true, data };
  } catch (error) {
    _logger.warn("[POST /api/user/profile/sync-agents] Upstream fetch failed:", error);
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Failed to contact Planetary Agents for chart import." },
        { status: 502 },
      ),
    };
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const headers = buildOutboundProfileSyncHeaders();
  if (!headers) {
    return NextResponse.json(
      { success: false, message: "Cross-site profile sync is not configured." },
      { status: 503 },
    );
  }

  const fetched = await fetchAgentsProfileSync(user.email.trim().toLowerCase(), headers);
  if (!fetched.ok) return fetched.response;

  const remote = fetched.data;
  if (!remote.ok || !remote.found || !remote.birthData) {
    return NextResponse.json(
      { success: false, found: false, message: "No birth chart found for your account on Planetary Agents." },
      { status: 404 },
    );
  }

  const existingBirth = user.profile.natalChart?.birthData ?? user.profile.birthData;
  const sameCoords =
    existingBirth &&
    Math.abs(existingBirth.latitude - remote.birthData.latitude) < 0.01 &&
    Math.abs(existingBirth.longitude - remote.birthData.longitude) < 0.01;
  const resolvedLocation =
    getBirthLocationLabel(remote.birthData.location) ??
    (sameCoords ? getBirthLocationLabel(existingBirth.location) : null);
  const resolvedTimezone = trimNonEmpty(remote.birthData.timezone);
  const remoteName = trimNonEmpty(remote.name);

  const computed = await computeAndBuildNatalChart({
    dateTime: remote.birthData.dateTime,
    latitude: remote.birthData.latitude,
    longitude: remote.birthData.longitude,
    ...(resolvedTimezone ? { timezone: resolvedTimezone } : {}),
    ...(resolvedLocation ? { location: resolvedLocation } : {}),
  });

  if (!computed.ok) {
    return NextResponse.json({ success: false, message: computed.message }, { status: computed.status });
  }

  try {
    const updatedUser = await userDatabase.updateUserProfile(
      user.id,
      {
        birthData: computed.birthData,
        natalChart: computed.natalChart,
        onboardingComplete: true,
        ...(remoteName ? { name: remoteName } : {}),
      },
      user.email,
    );
    return NextResponse.json({
      success: true,
      found: true,
      profile: updatedUser?.profile ?? null,
      natalChart: computed.natalChart,
      birthData: computed.birthData,
    });
  } catch (error) {
    _logger.error("[POST /api/user/profile/sync-agents] DB persistence failed:", error);
    return NextResponse.json({ success: false, message: "Failed to save imported birth chart." }, { status: 500 });
  }
}
