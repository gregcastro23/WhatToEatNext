/**
 * Geocoding API Route
 * GET /api/geocoding?q=location - Search for locations
 * GET /api/geocoding?lat=<num>&lon=<num> - Resolve canonical IANA timezone for coordinates
 */

import { NextResponse } from "next/server";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import { geocodeLocation } from "@/services/geocodingService";
import { resolveBirthZone } from "@/utils/astrology/birthTimezone";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
// Note: Removed `runtime = "edge"` - Cloudflare Workers are already edge functions
// and OpenNext requires edge functions to be configured separately.

function resolveCoordinateTimezoneResponse(latParam: string, lonParam: string): NextResponse {
  const latitude = Number(latParam);
  const longitude = Number(lonParam);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return NextResponse.json({ success: false, message: "Invalid lat/lon coordinates" }, { status: 400 });
  }
  const resolved = resolveBirthZone({ latitude, longitude });
  return NextResponse.json({ success: true, timezone: resolved.zone });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rl = await rateLimit(request, { window: 60_000, max: 30, bucket: "geocoding" });
  if (!rl.allowed) return rl.response ?? NextResponse.json({ success: false, message: "Rate limit exceeded" }, { status: 429 });
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const latParam = searchParams.get("lat");
    const lonParam = searchParams.get("lon");

    if (!query && latParam !== null && lonParam !== null) {
      return resolveCoordinateTimezoneResponse(latParam, lonParam);
    }

    if (!query || query.trim().length < 2) {
      return NextResponse.json({ success: false, message: "Query must be at least 2 characters" }, { status: 400 });
    }

    const results = await geocodeLocation(query);
    return NextResponse.json({ success: true, results });
  } catch (error) {
    _logger.error("Geocoding error:", error);
    return NextResponse.json({ success: false, message: "Failed to geocode location" }, { status: 500 });
  }
}
