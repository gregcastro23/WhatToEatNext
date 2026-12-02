/**
 * GET /api/recommendations/ingredients
 *
 * Ranks genuine culinary ingredients against the live sky using contrast-amplified
 * elemental/thermodynamic/planetary alignment and Maximal Marginal Relevance (MMR)
 * cross-category diversification so top results span distinct food families.
 *
 * Response contract: RecommendedIngredientsResponseSchema in
 * src/lib/schemas/dashboard.ts. The schema is `.parse()`d before responding so
 * drift between this route and consumers fails loudly.
 */

import { NextResponse } from "next/server";
import { calculatePlanetaryHoursInfluence } from "@/calculations/core/planetaryInfluences";
import { unifiedIngredients } from "@/data/unified/ingredients";
import type { UnifiedIngredient } from "@/data/unified/unifiedTypes";
import { formatIngredientDisplayName } from "@/lib/ingredients/coverageQuality";
import { resolveCatalogIngredient } from "@/lib/ingredients/ingredientCatalog";
import {
  getPlanetaryDayRuler,
  rankRecommendableIngredients,
} from "@/lib/ingredients/recommendationScoring";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import {
  RecommendedIngredientsResponseSchema,
  type RecommendedIngredient,
} from "@/lib/schemas/dashboard";
import { getAccuratePlanetaryPositions } from "@/utils/astrology/positions";
import { deriveLiveSkyQuantities } from "@/utils/liveSkyQuantities";
import { calculateElementalInfluences } from "@/utils/recommendation/ingredientRecommendation";

export const revalidate = 300;

/** Deterministic hue 0-360 from a string. djb2 modulo 360. */
function hueFromName(name: string): number {
  let h = 5381;
  for (let i = 0; i < name.length; i++) {
    h = ((h << 5) + h + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 360;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function pickPlanet(ingredient: UnifiedIngredient): string {
  const planet =
    ingredient.planetaryRuler ?? ingredient.astrologicalProfile?.rulingPlanets?.[0];
  return typeof planet === "string" && planet.length > 0 ? planet : "Sun";
}

const AFFINITY_MAP: Record<
  "Fire" | "Water" | "Earth" | "Air",
  RecommendedIngredient["elemental_affinity"]
> = {
  Fire: "fire",
  Water: "water",
  Earth: "earth",
  Air: "air",
};

function buildLiveAstrologicalContext(now: Date): {
  hourRuler: string;
  context: Parameters<typeof rankRecommendableIngredients>[1];
} {
  const positions = getAccuratePlanetaryPositions(now);
  const alignment: Record<string, { sign: string; degree: number }> = {};
  for (const [planet, data] of Object.entries(positions)) {
    alignment[planet] = { sign: data.sign, degree: data.degree };
  }
  const skyWeights = calculateElementalInfluences(alignment);
  const { hourRuler } = calculatePlanetaryHoursInfluence(now);
  const dayRuler = getPlanetaryDayRuler(now);
  const utcHour = now.getUTCHours();
  const isDaytime = utcHour >= 6 && utcHour < 18;
  const sunSign = alignment.Sun?.sign ?? alignment.sun?.sign;
  const liveAlch = deriveLiveSkyQuantities(positions, isDaytime);
  return {
    hourRuler,
    context: {
      currentElementals: skyWeights,
      ...(sunSign ? { zodiacSign: sunSign } : {}),
      planetaryPositions: alignment,
      isDaytime,
      hourRuler,
      dayRuler,
      ...(liveAlch ? { alchemical: liveAlch } : {}),
      date: now,
    },
  };
}

function toRecommendedIngredient(
  ing: ReturnType<typeof rankRecommendableIngredients>[number],
): RecommendedIngredient {
  const resolved = resolveCatalogIngredient(ing.name);
  const displayName = resolved?.entry.name
    ? formatIngredientDisplayName(resolved.entry.name)
    : formatIngredientDisplayName(ing.name);
  const alch = ing.alchemicalProperties;
  const rawImage =
    resolved?.entry.imageUrl ??
    Reflect.get(ing, "image_url") ??
    Reflect.get(ing, "imageUrl") ??
    Reflect.get(ing, "image");
  return {
    id: resolved?.entry.slug ?? slugify(ing.name),
    name: displayName,
    category: ing.category,
    elemental_affinity: AFFINITY_MAP[ing.dominantElement],
    planet: pickPlanet(ing),
    hue: hueFromName(displayName),
    match_score: Number(ing.compatibilityScore.toFixed(4)),
    thermo: {
      spirit: Number(alch.Spirit.toFixed(4)),
      essence: Number(alch.Essence.toFixed(4)),
      matter: Number(alch.Matter.toFixed(4)),
      substance: Number(alch.Substance.toFixed(4)),
    },
    image_url: typeof rawImage === "string" && rawImage.trim().length > 0 ? rawImage : undefined,
  };
}

export async function GET(request: Request): Promise<NextResponse> {
  const rl = await rateLimit(request, {
    window: 60_000,
    max: 60,
    bucket: "recommendations-ingredients",
  });
  if (!rl.allowed) return rl.response!;

  try {
    const { searchParams } = new URL(request.url);
    const limitParam = parseInt(searchParams.get("limit") ?? "8", 10);
    const limit = Math.max(1, Math.min(48, Number.isFinite(limitParam) ? limitParam : 8));
    const categoryParam = searchParams.get("category") ?? undefined;
    const now = new Date();
    const { hourRuler, context } = buildLiveAstrologicalContext(now);
    const ranked = rankRecommendableIngredients(Object.values(unifiedIngredients), context, {
      ...(categoryParam ? { selectedCategory: categoryParam } : {}),
      limit,
    });
    const body = RecommendedIngredientsResponseSchema.parse({
      generated_at: now.toISOString(),
      hour_ruler: hourRuler,
      ingredients: ranked.map(toRecommendedIngredient),
    });
    return NextResponse.json(body, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch (error) {
    _logger.error("[recommendations/ingredients] Error:", error);
    return NextResponse.json(
      { error: "Failed to compute ingredient recommendations" },
      { status: 500 },
    );
  }
}
