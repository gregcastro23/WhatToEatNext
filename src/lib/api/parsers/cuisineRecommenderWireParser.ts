/**
 * Pure runtime wire parser for `GET /api/cuisines/recommend?v=2`.
 * Producer: `src/app/api/cuisines/recommend/route.ts` &
 * `src/lib/cuisines/cuisineRecommendationService.ts`.
 * Zero `zod`, `as`, `!`, or `any`.
 */

import { parseCuisineRecommendResponse } from "@/components/home/cuisineRecommendParser";
import { CUISINE_FILTER_KEYS, type CuisineFilterKey } from "@/lib/cuisines/scoreScale";
import type {
  CuisineFilterSummaryWire,
  CuisineFlavorVector,
  CuisineOverhaulWireResponse,
  CuisineSkyContextWire,
  ElementalShareVector,
  ScoredCuisineWire,
} from "@/lib/cuisines/types";
import {
  ELEMENT_LIST,
  ESMS_LIST,
  TIER_LABEL_LIST,
  TIER_LIST,
  parseBreakdown,
  parseRecipesList,
  readBool,
  readEnum,
  readScore,
} from "./cuisineRecipeWireParser";
import { isPlainObject, readFiniteNumber, readString, readStringArray } from "./wirePrimitives";

export { parseCuisineRecommendResponse };

function parseElemental(v: unknown): ElementalShareVector | undefined {
  if (!isPlainObject(v)) return undefined;
  const Fire = readFiniteNumber(v.Fire);
  const Water = readFiniteNumber(v.Water);
  const Earth = readFiniteNumber(v.Earth);
  const Air = readFiniteNumber(v.Air);
  return Fire !== undefined && Water !== undefined && Earth !== undefined && Air !== undefined
    ? { Fire, Water, Earth, Air }
    : undefined;
}

function parseFlavorProfile(v: unknown): CuisineFlavorVector | undefined {
  if (!isPlainObject(v)) return undefined;
  const spicy = readFiniteNumber(v.spicy);
  const umami = readFiniteNumber(v.umami);
  const salty = readFiniteNumber(v.salty);
  const sweet = readFiniteNumber(v.sweet);
  const sour = readFiniteNumber(v.sour);
  const bitter = readFiniteNumber(v.bitter);
  return spicy !== undefined && umami !== undefined && salty !== undefined &&
    sweet !== undefined && sour !== undefined && bitter !== undefined
    ? { spicy, umami, salty, sweet, sour, bitter }
    : undefined;
}

function parseCuisineCore(v: Record<string, unknown>): Omit<
  ScoredCuisineWire,
  "breakdown" | "elementalSignature" | "flavorProfile" | "topRecipes" | "rulingPlanets"
> | undefined {
  const id = readString(v.id);
  const cuisine = readString(v.cuisine);
  const region = readString(v.region);
  const planet = readString(v.planet);
  const isRetrograde = readBool(v.isRetrograde);
  const overallScore = readScore(v.overallScore);
  const intrinsicScore = readScore(v.intrinsicScore);
  const empiricalRecipeScore = readScore(v.empiricalRecipeScore);
  const tier = readEnum(v.tier, TIER_LIST);
  const tierLabel = readEnum(v.tierLabel, TIER_LABEL_LIST);
  const dominantElement = readEnum(v.dominantElement, ELEMENT_LIST);
  const dominantEsms = readEnum(v.dominantEsms, ESMS_LIST);
  const totalRecipeCount = readFiniteNumber(v.totalRecipeCount);
  const qualifyingRecipeCount = readFiniteNumber(v.qualifyingRecipeCount);
  const optimalTiming = readString(v.optimalTiming);
  const reasoning = readString(v.reasoning);
  const culturalPrinciple = readString(v.culturalPrinciple);
  if (
    !id || !cuisine || !region || !planet || isRetrograde === undefined ||
    overallScore === undefined || intrinsicScore === undefined || empiricalRecipeScore === undefined ||
    !tier || !tierLabel || !dominantElement || !dominantEsms ||
    totalRecipeCount === undefined || qualifyingRecipeCount === undefined ||
    !optimalTiming || !reasoning || !culturalPrinciple
  ) {
    return undefined;
  }
  const imageUrl = readString(v.imageUrl);
  return {
    id, cuisine, region, planet, isRetrograde,
    overallScore, intrinsicScore, empiricalRecipeScore,
    tier, tierLabel, dominantElement, dominantEsms,
    totalRecipeCount, qualifyingRecipeCount, optimalTiming, reasoning, culturalPrinciple,
    ...(imageUrl ? { imageUrl } : {}),
  };
}

function parseCuisine(v: unknown): ScoredCuisineWire | undefined {
  if (!isPlainObject(v)) return undefined;
  const core = parseCuisineCore(v);
  const breakdown = parseBreakdown(v.breakdown);
  const elementalSignature = parseElemental(v.elementalSignature);
  const flavorProfile = parseFlavorProfile(v.flavorProfile);
  const topRecipes = parseRecipesList(v.topRecipes);
  if (!core || !breakdown || !elementalSignature || !flavorProfile || !topRecipes) {
    return undefined;
  }
  return {
    ...core,
    rulingPlanets: readStringArray(v.rulingPlanets),
    breakdown,
    elementalSignature,
    flavorProfile,
    topRecipes,
  };
}

function parseMeta(raw: Record<string, unknown>): {
  skyContext: CuisineSkyContextWire;
  filterSummary: CuisineFilterSummaryWire;
} | undefined {
  if (!isPlainObject(raw.skyContext) || !isPlainObject(raw.filterSummary)) return undefined;
  const s = raw.skyContext;
  const f = raw.filterSummary;
  const dominantElement = readEnum(s.dominantElement, ELEMENT_LIST);
  const dominantEsms = readEnum(s.dominantEsms, ESMS_LIST);
  const planetaryHour = readString(s.planetaryHour);
  const planetaryDay = readString(s.planetaryDay);
  const season = readString(s.season);
  const isDiurnal = readBool(s.isDiurnal);
  const totalPublicRecipes = readFiniteNumber(f.totalPublicRecipes);
  const qualifyingRecipes = readFiniteNumber(f.qualifyingRecipes);
  const qualifyingCuisines = readFiniteNumber(f.qualifyingCuisines);
  if (
    !dominantElement || !dominantEsms || !planetaryHour || !planetaryDay || !season ||
    isDiurnal === undefined || totalPublicRecipes === undefined ||
    qualifyingRecipes === undefined || qualifyingCuisines === undefined
  ) {
    return undefined;
  }
  const activeFilters: CuisineFilterKey[] = [];
  for (const token of readStringArray(f.activeFilters)) {
    const valid = CUISINE_FILTER_KEYS.find((k) => k === token);
    if (valid) activeFilters.push(valid);
  }
  return {
    skyContext: { dominantElement, dominantEsms, planetaryHour, planetaryDay, season, isDiurnal },
    filterSummary: { activeFilters, totalPublicRecipes, qualifyingRecipes, qualifyingCuisines },
  };
}

/** `parse` for `readJson(response, parseCuisineOverhaulResponse)`. */
export function parseCuisineOverhaulResponse(raw: unknown): CuisineOverhaulWireResponse {
  if (!isPlainObject(raw)) throw new TypeError("Cuisine overhaul response was not a JSON object");
  const success = readBool(raw.success);
  if (success === undefined || raw.version !== 2) {
    throw new TypeError("Cuisine overhaul response had invalid success or version");
  }
  const meta = parseMeta(raw);
  if (!meta || !Array.isArray(raw.scoredCuisines)) {
    throw new TypeError("Cuisine overhaul response missed skyContext, filterSummary, or scoredCuisines");
  }
  const scoredCuisines: ScoredCuisineWire[] = [];
  for (const item of raw.scoredCuisines) {
    const parsed = parseCuisine(item);
    if (parsed) scoredCuisines.push(parsed);
  }
  if (raw.scoredCuisines.length > 0 && scoredCuisines.length === 0) {
    throw new TypeError("No cuisine entry in v2 response matched the expected shape");
  }
  const topRecipesCrossCuisine = parseRecipesList(raw.topRecipesCrossCuisine);
  if (!topRecipesCrossCuisine) {
    throw new TypeError("Cuisine overhaul topRecipesCrossCuisine had invalid entries");
  }
  return {
    success,
    version: 2,
    source: "overhaul-v2",
    personalized: readBool(raw.personalized) ?? false,
    calculatedAt: readString(raw.calculatedAt) ?? new Date().toISOString(),
    skyContext: meta.skyContext,
    filterSummary: meta.filterSummary,
    scoredCuisines,
    topRecipesCrossCuisine,
  };
}
