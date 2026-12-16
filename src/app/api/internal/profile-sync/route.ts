/**
 * Internal Profile & Birth Chart Sync Endpoint
 *
 * GET  /api/internal/profile-sync?email=... — Export normalized birthData / birthInfo for an account
 * POST /api/internal/profile-sync           — Import birth chart updates from Planetary Agents
 *
 * Auth: constant-time comparison against `ALCHM_KITCHEN_SYNC_SECRET || INTERNAL_API_SECRET`
 * accepting `X-Sync-Secret`, `X-Internal-Secret`, or `Authorization: Bearer <secret>`.
 * Fails closed (401) if missing or invalid. Never triggers outbound push (no echo loops).
 */

import { NextResponse, type NextRequest } from "next/server";
import { trimNonEmpty } from "@/lib/agents/pushProfileChartToAgents";
import { computeAndBuildNatalChart } from "@/lib/astrology/computeAndBuildNatalChart";
import { safeEqual } from "@/lib/hooks/secureCompare";
import { _logger } from "@/lib/logger";
import {
  InternalProfileSyncPostSchema,
  type InternalProfileSyncPostInput,
} from "@/lib/validation/apiSchemas";
import { userDatabase } from "@/services/userDatabaseService";
import type { BirthData } from "@/types/natalChart";
import {
  getBirthLocationLabel,
  isPlaceholderCoordinates,
  parseWallClockParts,
} from "@/utils/astrology/birthDisplay";
import { enrichBirthDataWithInstant } from "@/utils/astrology/birthTimezone";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function extractBearerToken(authorization: string | null): string | null {
  if (!authorization) return null;
  const match = /^\s*Bearer\s+(.+?)\s*$/i.exec(authorization);
  return match?.[1] ?? authorization.trim();
}

function hasValidProfileSyncSecret(request: NextRequest): boolean {
  const expected =
    trimNonEmpty(process.env.ALCHM_KITCHEN_SYNC_SECRET) ??
    trimNonEmpty(process.env.INTERNAL_API_SECRET);
  if (!expected) return false;

  const candidates = [
    extractBearerToken(request.headers.get("authorization")),
    request.headers.get("x-sync-secret"),
    request.headers.get("x-internal-secret"),
  ];

  let matched = false;
  for (const candidate of candidates) {
    if (safeEqual(candidate, expected)) {
      matched = true;
    }
  }
  return matched;
}

function sameCoordinates(a: BirthData | undefined, lat: number, lon: number): boolean {
  if (!a) return false;
  return Math.abs(a.latitude - lat) < 0.01 && Math.abs(a.longitude - lon) < 0.01;
}

function buildFoundSyncPayload(
  email: string,
  userId: string,
  userName: string | undefined,
  rawBirth: BirthData,
): Record<string, unknown> | null {
  const wallParts = parseWallClockParts(rawBirth.dateTime);
  if (!wallParts || isPlaceholderCoordinates(rawBirth.latitude, rawBirth.longitude)) {
    return null;
  }

  const enriched = enrichBirthDataWithInstant({
    dateTime: rawBirth.dateTime,
    latitude: rawBirth.latitude,
    longitude: rawBirth.longitude,
    ...(rawBirth.timezone ? { timezone: rawBirth.timezone } : {}),
    ...(rawBirth.location ? { location: rawBirth.location } : {}),
  });

  const location = getBirthLocationLabel(enriched.location);
  const timezone = trimNonEmpty(enriched.timezone);

  return {
    ok: true,
    found: true,
    email,
    alchmKitchenUserId: userId,
    name: trimNonEmpty(userName) ?? null,
    birthInfo: {
      year: wallParts.year,
      month: wallParts.month - 1,
      day: wallParts.day,
      hour: wallParts.hour,
      minute: wallParts.minute,
      latitude: enriched.latitude,
      longitude: enriched.longitude,
      ...(location ? { locationName: location } : {}),
      ...(timezone ? { timezone } : {}),
    },
    birthData: {
      dateTime: enriched.dateTime,
      ...(enriched.utcInstant ? { utcInstant: enriched.utcInstant } : {}),
      latitude: enriched.latitude,
      longitude: enriched.longitude,
      ...(location ? { location } : {}),
      ...(timezone ? { timezone } : {}),
    },
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!hasValidProfileSyncSecret(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ ok: false, error: "email query parameter is required" }, { status: 400 });
  }

  try {
    const user = await userDatabase.getUserByEmail(email);
    const rawBirth = user?.profile.natalChart?.birthData ?? user?.profile.birthData;
    const payload = user && rawBirth
      ? buildFoundSyncPayload(email, user.id, user.profile.name, rawBirth)
      : null;

    return NextResponse.json(payload ?? { ok: true, found: false, email });
  } catch (error) {
    _logger.error("[GET /api/internal/profile-sync] Failed to read profile", error);
    return NextResponse.json({ ok: false, error: "Internal server error" }, { status: 500 });
  }
}

interface ExtractedBirthFields {
  dateTimeWall: string;
  latitude: number;
  longitude: number;
  inboundLocation: string | null;
  inboundTimezone: string | undefined;
}

function extractInboundBirthFields(data: InternalProfileSyncPostInput): ExtractedBirthFields | null {
  if (data.birthData) {
    const { birthData: bd } = data;
    return {
      dateTimeWall: bd.dateTime,
      latitude: bd.latitude,
      longitude: bd.longitude,
      inboundLocation: getBirthLocationLabel(bd.location),
      inboundTimezone: trimNonEmpty(bd.timezone),
    };
  }
  if (data.birthInfo) {
    const { birthInfo: bi } = data;
    const datePart = `${bi.year}-${String(bi.month + 1).padStart(2, "0")}-${String(bi.day).padStart(2, "0")}`;
    const timePart = `${String(bi.hour).padStart(2, "0")}:${String(bi.minute).padStart(2, "0")}`;
    return {
      dateTimeWall: `${datePart}T${timePart}`,
      latitude: bi.latitude,
      longitude: bi.longitude,
      inboundLocation: getBirthLocationLabel(bi.locationName),
      inboundTimezone: trimNonEmpty(bi.timezone),
    };
  }
  return null;
}

async function resolveOrProvisionUser(email: string, cleanName: string | undefined) {
  const existing = await userDatabase.getUserByEmail(email);
  if (existing) return { user: existing, forbiddenAgent: false as const };
  if (email.endsWith("@agentic.alchm.kitchen")) {
    return { user: null, forbiddenAgent: true as const };
  }
  const created = await userDatabase.createUser({
    email,
    name: cleanName ?? email.split("@")[0] ?? "Practitioner",
  });
  return { user: created, forbiddenAgent: false as const };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasValidProfileSyncSecret(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = InternalProfileSyncPostSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid profile sync payload", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const fields = extractInboundBirthFields(parsed.data);
  if (!fields) {
    return NextResponse.json({ ok: false, error: "Either birthInfo or birthData is required" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const cleanName = trimNonEmpty(parsed.data.name);

  try {
    const resolved = await resolveOrProvisionUser(email, cleanName);
    if (resolved.forbiddenAgent || !resolved.user) {
      return NextResponse.json({ ok: false, error: "Agentic user not provisioned via human profile sync" }, { status: 404 });
    }

    const { user } = resolved;
    const existingBirth = user.profile.natalChart?.birthData ?? user.profile.birthData;
    const preservedLocation =
      fields.inboundLocation ??
      (sameCoordinates(existingBirth, fields.latitude, fields.longitude)
        ? getBirthLocationLabel(existingBirth?.location)
        : null);

    const computed = await computeAndBuildNatalChart({
      dateTime: fields.dateTimeWall,
      latitude: fields.latitude,
      longitude: fields.longitude,
      ...(fields.inboundTimezone ? { timezone: fields.inboundTimezone } : {}),
      ...(preservedLocation ? { location: preservedLocation } : {}),
    });

    if (!computed.ok) {
      return NextResponse.json({ ok: false, error: computed.message }, { status: computed.status });
    }

    await userDatabase.updateUserProfile(
      user.id,
      {
        birthData: computed.birthData,
        natalChart: computed.natalChart,
        onboardingComplete: true,
        ...(cleanName ? { name: cleanName } : {}),
      },
      email,
    );

    // Deliberately do NOT trigger pushProfileChartToAgents here to avoid echo loops.
    return NextResponse.json({
      ok: true,
      alchmKitchenUserId: user.id,
      email,
      birthData: computed.birthData,
      dominantElement: computed.natalChart.dominantElement,
    });
  } catch (error) {
    _logger.error("[POST /api/internal/profile-sync] Failed to sync profile", error);
    return NextResponse.json({ ok: false, error: "Failed to synchronize profile chart" }, { status: 500 });
  }
}
