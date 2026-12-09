/**
 * GET/POST /api/cuisines/recommend
 *
 * `v=2`: Calibrated Overall Score + Orthogonal ESMS + MMR + Nutrition/Diet Filters.
 * Default (`v!==2`): Legacy Railway / local fallback shape for `LiveHero` compatibility.
 */
import { NextResponse } from "next/server";
import { getCuisineOverhaulRecommendations } from "@/lib/cuisines/cuisineRecommendationService";
import { withObservability } from "@/lib/observability/withObservability";
import { rateLimit } from "@/lib/rateLimit";
import { CuisinesQuerySchema } from "@/lib/validation/railway";
import { createLogger } from "@/utils/logger";
import {
  computeLocalRecommendations,
  fetchFromBackend,
  getRecipeCounts,
  parseBias,
} from "./legacyRecommendHelper";

const logger = createLogger("cuisines:recommend");
const CUISINES_LIMIT = { window: 60_000, max: 60, bucket: "cuisines-recommend" };

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function handleLegacyRecommend(searchParams: URLSearchParams): Promise<NextResponse> {
  const { zodiacSign, season, mealType } = CuisinesQuerySchema.parse({
    zodiacSign: searchParams.get("zodiacSign") ?? undefined,
    season: searchParams.get("season") ?? undefined,
    mealType: searchParams.get("mealType") ?? undefined,
  });
  const bias = parseBias(searchParams.get("bias"));
  const recipeCounts = await getRecipeCounts();

  const backendData = bias
    ? null
    : await fetchFromBackend({
        ...(zodiacSign !== undefined ? { zodiacSign } : {}),
        ...(season !== undefined ? { season } : {}),
        ...(mealType !== undefined ? { mealType } : {}),
      });
  if (backendData) {
    return NextResponse.json({
      success: true,
      source: "backend",
      personalized: false,
      dominantElement: backendData.dominantElement,
      secondaryElement: backendData.secondaryElement,
      recommendations: backendData.recommendations,
      elementDistribution: backendData.elementDistribution,
      cuisines: backendData.cuisines,
      topCuisines: backendData.topCuisines,
      cuisineRecommendations: backendData.cuisine_recommendations,
      recipeCounts,
      calculatedAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({
    success: true,
    source: "local",
    ...computeLocalRecommendations(bias),
    recipeCounts,
    calculatedAt: new Date().toISOString(),
  });
}

async function handleRequest(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("v") === "2") {
      const overhaul = await getCuisineOverhaulRecommendations(searchParams);
      return NextResponse.json(overhaul, {
        headers: {
          "Cache-Control": overhaul.personalized
            ? "private, no-store"
            : "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }
    return await handleLegacyRecommend(searchParams);
  } catch (error) {
    logger.error("Cuisine recommendation error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to compute recommendations" },
      { status: 500 },
    );
  }
}

async function handleGet(request: Request): Promise<NextResponse> {
  const rl = await rateLimit(request, CUISINES_LIMIT);
  if (!rl.allowed) {
    return (
      rl.response ??
      NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 })
    );
  }
  return handleRequest(request);
}

async function handlePost(request: Request): Promise<NextResponse> {
  const rl = await rateLimit(request, CUISINES_LIMIT);
  if (!rl.allowed) {
    return (
      rl.response ??
      NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 })
    );
  }
  return handleRequest(request);
}

export const GET = withObservability(
  { routeName: "/api/cuisines/recommend" },
  handleGet,
);
export const POST = withObservability(
  { routeName: "/api/cuisines/recommend" },
  handlePost,
);
