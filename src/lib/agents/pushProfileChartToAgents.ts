/**
 * Outbound profile & birth chart sync helper to Planetary Agents (`agents.alchm.kitchen`).
 *
 * Best-effort and non-fatal: never blocks onboarding or profile updates when
 * `agents.alchm.kitchen` is unreachable or the shared sync secret is unset.
 */

import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { _logger } from "@/lib/logger";
import type { BirthData } from "@/types/natalChart";
import {
  getBirthLocationLabel,
  parseWallClockParts,
} from "@/utils/astrology/birthDisplay";
import { enrichBirthDataWithInstant } from "@/utils/astrology/birthTimezone";

export function trimNonEmpty(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Resolve the Planetary Agents Next.js web app URL (`https://agents.alchm.kitchen`).
 * Deliberately skips empty values and the Python FastAPI URL (`api.agents.*`).
 */
export function resolveAgentsAppBaseUrl(): string {
  const candidates = [
    process.env.PLANETARY_AGENTS_URL,
    process.env.AGENTS_BASE_URL,
    process.env.NEXT_PUBLIC_AGENTS_APP_URL,
    process.env.NEXT_PUBLIC_AGENTS_UI_URL,
    process.env.NEXT_PUBLIC_AGENTS_URL,
  ];
  for (const raw of candidates) {
    const trimmed = trimNonEmpty(raw);
    if (!trimmed || trimmed.includes("://api.agents.")) continue;
    return trimmed.replace(/\/+$/, "");
  }
  return "https://agents.alchm.kitchen";
}

export function buildOutboundProfileSyncHeaders(): Record<string, string> | null {
  const syncSecret = trimNonEmpty(process.env.ALCHM_KITCHEN_SYNC_SECRET);
  const internalSecret = trimNonEmpty(process.env.INTERNAL_API_SECRET);
  const primarySecret = syncSecret ?? internalSecret;
  if (!primarySecret) return null;

  return {
    "Content-Type": "application/json",
    "X-Sync-Secret": primarySecret,
    "X-Internal-Secret": internalSecret ?? primarySecret,
  };
}

function buildOutboundProfileSyncPayload(params: {
  userId: string;
  email: string;
  name?: string | null;
  birthData: BirthData;
}): Record<string, unknown> | null {
  const enriched = enrichBirthDataWithInstant({
    dateTime: params.birthData.dateTime,
    latitude: params.birthData.latitude,
    longitude: params.birthData.longitude,
    ...(params.birthData.timezone ? { timezone: params.birthData.timezone } : {}),
    ...(params.birthData.location ? { location: params.birthData.location } : {}),
  });
  const parts = parseWallClockParts(enriched.dateTime);
  if (!parts) return null;

  const cleanLocation = getBirthLocationLabel(enriched.location);
  const cleanName = trimNonEmpty(params.name);
  const cleanTimezone = trimNonEmpty(enriched.timezone);

  return {
    source: "alchm-kitchen",
    email: params.email,
    alchmKitchenUserId: params.userId,
    ...(cleanName ? { name: cleanName } : {}),
    birthInfo: {
      year: parts.year,
      month: parts.month - 1,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      latitude: enriched.latitude,
      longitude: enriched.longitude,
      ...(cleanLocation ? { locationName: cleanLocation } : {}),
      ...(cleanTimezone ? { timezone: cleanTimezone } : {}),
    },
    birthData: {
      dateTime: `${parts.dateInput}T${parts.timeInput}`,
      ...(enriched.utcInstant ? { utcInstant: enriched.utcInstant } : {}),
      latitude: enriched.latitude,
      longitude: enriched.longitude,
      ...(cleanLocation ? { location: cleanLocation } : {}),
      ...(cleanTimezone ? { timezone: cleanTimezone } : {}),
    },
  };
}

export async function pushProfileChartToAgents(params: {
  userId: string;
  email?: string | null;
  name?: string | null;
  birthData: BirthData;
}): Promise<{ synced: boolean; status?: number }> {
  const rawEmail = trimNonEmpty(params.email);
  if (!rawEmail) return { synced: false };

  const email = rawEmail.toLowerCase();
  if (email.endsWith("@agentic.alchm.kitchen")) return { synced: false };

  const headers = buildOutboundProfileSyncHeaders();
  if (!headers) return { synced: false };

  const payload = buildOutboundProfileSyncPayload({
    userId: params.userId,
    email,
    ...(params.name !== undefined ? { name: params.name } : {}),
    birthData: params.birthData,
  });
  if (!payload) return { synced: false };

  try {
    const res = await fetch(`${resolveAgentsAppBaseUrl()}/api/internal/profile-sync`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      _logger.warn("[pushProfileChartToAgents] remote returned non-OK status", {
        status: res.status,
        email,
      });
    }
    return { synced: res.ok, status: res.status };
  } catch (err) {
    _logger.warn("[pushProfileChartToAgents] outbound sync skipped/failed:", err);
    return { synced: false };
  }
}

export function scheduleOutboundAgentsProfileSync(params: {
  userId: string;
  email?: string | null;
  name?: string | null;
  birthData: BirthData;
}): void {
  runAfterResponse("profile.pushProfileChartToAgents", () =>
    pushProfileChartToAgents(params),
  );
}
