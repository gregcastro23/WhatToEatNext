/**
 * Restaurant discovery API — orchestrates Google Places → Yelp → Foursquare.
 *
 * Returns 200 with graceful degradation when a single provider is unavailable.
 * Returns 503 only when an unexpected runtime error occurs in the orchestrator.
 * Favorite markers come from the signed-in user's saved restaurants; a `userId`
 * query parameter is ignored.
 *
 * @file src/app/api/restaurants/discover/route.ts
 */

import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import { RestaurantsDiscoverRequestSchema } from "@/lib/validation/apiSchemas";
import {
  discoverRestaurants,
  emptyCosmicContext,
} from "@/services/restaurantDiscoveryService";
import type { RestaurantSearchResponse } from "@/types/yelp";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function numberFrom(value: unknown): number | null {
  // A missing search param is `null`, and `Number(null) === 0` — guard empty/null
  // explicitly so an absent `limit`/`radius` doesn't collapse to 0 (→ clamped to 1).
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

interface DiscoverInput {
  cuisine?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  radius?: unknown;
  limit?: unknown;
  userId?: string;
  favoriteIds?: string[];
}

async function discover(input: DiscoverInput) {
  const latitude = numberFrom(input.latitude);
  const longitude = numberFrom(input.longitude);

  if (latitude === null || longitude === null) {
    return NextResponse.json(
      {
        restaurants: [],
        cosmicContext: emptyCosmicContext(),
        source: "google",
        error: "lat and lng query parameters are required",
      } satisfies RestaurantSearchResponse,
      { status: 400 },
    );
  }
  try {
    const radiusMeters = numberFrom(input.radius);
    const limit = numberFrom(input.limit);
    const data = await discoverRestaurants({
      cuisine: textValue(input.cuisine),
      latitude,
      longitude,
      ...(radiusMeters !== null ? { radiusMeters } : {}),
      ...(limit !== null ? { limit } : {}),
      ...(input.userId !== undefined ? { userId: input.userId } : {}),
      ...(input.favoriteIds !== undefined ? { favoriteIds: input.favoriteIds } : {}),
    });
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    _logger.error("[api/restaurants/discover] orchestrator failed:", err);
    return NextResponse.json(
      {
        restaurants: [],
        cosmicContext: emptyCosmicContext(),
        source: "google",
        error: "Restaurant discovery failed unexpectedly. Please try again.",
      } satisfies RestaurantSearchResponse,
      { status: 503 },
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const favsParam = searchParams.get("favorites") || searchParams.get("favoriteIds");
  const favoriteIds = favsParam
    ? favsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;
  const userId = await getUserIdFromRequest(request);

  return discover({
    cuisine: searchParams.get("cuisine"),
    latitude: searchParams.get("lat"),
    longitude: searchParams.get("lng"),
    radius: searchParams.get("radius"),
    limit: searchParams.get("limit"),
    ...(userId ? { userId } : {}),
    ...(favoriteIds ? { favoriteIds } : {}),
  });
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        restaurants: [],
        cosmicContext: emptyCosmicContext(),
        source: "google",
        error: "Invalid JSON body",
      } satisfies RestaurantSearchResponse,
      { status: 400 },
    );
  }

  const parsed = RestaurantsDiscoverRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        restaurants: [],
        cosmicContext: emptyCosmicContext(),
        source: "google",
        error: "Invalid request payload",
      } satisfies RestaurantSearchResponse,
      { status: 400 },
    );
  }

  return discover(parsed.data);
}
