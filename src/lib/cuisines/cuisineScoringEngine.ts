/**
 * Calibrated Cuisine & Recipe Overall Score Engine (v2).
 *
 * Combines orthogonal elemental, ESMS, transit, seasonal, and cultural axes
 * with coupled top-down + bottom-up empirical recipe scoring and MMR diversity.
 */

import type { EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import {
  computeTargetVectors,
  deriveTraditionSectEsms,
  dominantElementKey,
  dominantEsmsKey,
  scoreElementalVectors,
  scoreEsmsProfiles,
  scorePlanetaryTransit,
  scoreSeasons,
  type CuisineScoringContext,
  type SkyPlanetReading,
} from "./cuisineScoringPrimitives";
import {
  computeCuisineCulturalCoherence,
  computeRecipeCulturalCoherence,
  type PublicCuisineTradition,
} from "./culturalCoherence";
import { diversifyRecipesMmr, type MmrRecipeCandidate } from "./mmrDiversify";
import { matchesCuisineFilters } from "./recipeNutritionGate";
import {
  classifyScoreTier,
  listActiveCuisineFilters,
  roundScore1,
  type ActiveCuisineFilters,
  type CuisineSubScoreBreakdown,
} from "./scoreScale";
import type {
  CuisineCatalogSnapshot,
  SnapshotCuisineRecord,
  SnapshotRecipeRecord,
} from "./cuisineCatalogSnapshot";
import type {
  CuisineOverhaulWireResponse,
  ElementalShareVector,
  ScoredCuisineRecipeWire,
  ScoredCuisineWire,
} from "./types";

export type { CuisineScoringContext, SkyPlanetReading };

type ScoredRecipeCandidate = ScoredCuisineRecipeWire & MmrRecipeCandidate;

function scoreSingleRecipe(
  recipe: SnapshotRecipeRecord,
  tradition: PublicCuisineTradition,
  transitScore: number,
  targetElemental: ElementalShareVector,
  targetEsms: EsmsQuantities,
  snapshot: CuisineCatalogSnapshot,
  ctx: CuisineScoringContext,
): ScoredRecipeCandidate {
  const elemental = recipe.isUniformElementalStub
    ? 35
    : scoreElementalVectors(recipe.elemental, targetElemental, snapshot.elementalStats, 0.95);
  const esms = recipe.esms ? scoreEsmsProfiles(recipe.esms, targetEsms, snapshot.esmsShareStats) : 35;
  const seasonal = scoreSeasons(recipe.seasons, ctx.season);
  const culturalCoherence = computeRecipeCulturalCoherence(
    recipe.cookingMethods,
    recipe.keyIngredients.length,
    recipe.regionalVariant !== undefined,
    tradition,
    ctx.hour,
  );
  const planetaryTransit = roundScore1(
    0.75 * transitScore + 0.25 * (recipe.esms ? esms : transitScore),
  );
  const overallScore = roundScore1(
    0.34 * elemental + 0.26 * esms + 0.18 * planetaryTransit + 0.11 * seasonal + 0.11 * culturalCoherence,
  );
  const { tier, label } = classifyScoreTier(overallScore);
  const domEl = dominantElementKey(recipe.elemental);
  const domEsms = recipe.esms ? dominantEsmsKey(recipe.esms) : undefined;
  return {
    id: recipe.id, name: recipe.name, cuisine: recipe.cuisine,
    ...(recipe.regionalVariant ? { regionalVariant: recipe.regionalVariant } : {}),
    overallScore, tier, tierLabel: label,
    breakdown: { elemental, esms, planetaryTransit, seasonal, culturalCoherence },
    dominantElement: domEl, ...(domEsms ? { dominantEsms: domEsms } : {}),
    primaryProtein: recipe.primaryProtein,
    cookingMethods: [...recipe.cookingMethods],
    totalMinutes: recipe.totalMinutes,
    nutrition: recipe.nutrition,
    diet: recipe.diet,
    keyIngredients: [...recipe.keyIngredients],
    ...(recipe.imageUrl ? { imageUrl: recipe.imageUrl } : {}),
    rationale: `${domEl}${domEsms ? ` · ${domEsms}` : ""} resonance (${tradition.primaryPlanet} transit)`,
    elemental: recipe.elemental,
  };
}

function computeDecayedMean(recipes: readonly ScoredCuisineRecipeWire[]): number {
  let weighted = 0;
  let weightSum = 0;
  for (let i = 0; i < recipes.length; i++) {
    const rec = recipes[i];
    if (!rec) continue;
    const w = Math.pow(0.85, i);
    weighted += rec.overallScore * w;
    weightSum += w;
  }
  return weightSum > 0 ? weighted / weightSum : 0;
}

function coupleBreakdowns(
  intrinsic: CuisineSubScoreBreakdown,
  topRecipes: readonly ScoredCuisineRecipeWire[],
): CuisineSubScoreBreakdown {
  if (topRecipes.length === 0) return intrinsic;
  const n = topRecipes.length;
  const avg = (pick: (b: CuisineSubScoreBreakdown) => number): number =>
    topRecipes.reduce((s, r) => s + pick(r.breakdown), 0) / n;
  return {
    elemental: roundScore1(0.55 * intrinsic.elemental + 0.45 * avg((b) => b.elemental)),
    esms: roundScore1(0.55 * intrinsic.esms + 0.45 * avg((b) => b.esms)),
    planetaryTransit: roundScore1(
      0.55 * intrinsic.planetaryTransit + 0.45 * avg((b) => b.planetaryTransit),
    ),
    seasonal: roundScore1(0.55 * intrinsic.seasonal + 0.45 * avg((b) => b.seasonal)),
    culturalCoherence: roundScore1(
      0.55 * intrinsic.culturalCoherence + 0.45 * avg((b) => b.culturalCoherence),
    ),
  };
}

function toWireRecipe(item: ScoredRecipeCandidate): ScoredCuisineRecipeWire {
  const { elemental: _omit, ...wire } = item;
  return wire;
}

function buildScoredCuisineWire(
  record: SnapshotCuisineRecord,
  intrinsic: {
    breakdown: CuisineSubScoreBreakdown;
    score: number;
    isRetrograde: boolean;
    cuisineEsms: EsmsQuantities;
  },
  eligible: readonly ScoredRecipeCandidate[],
  ctx: CuisineScoringContext,
): ScoredCuisineWire {
  const { tradition } = record;
  const n = eligible.length;
  const topRecipes = diversifyRecipesMmr(eligible, 6, 0.78, false).map(toWireRecipe);
  const corpusMean = n === 0 ? 0 : eligible.reduce((sum, rec) => sum + rec.overallScore, 0) / n;
  const rawEmpirical = 0.58 * computeDecayedMean(topRecipes) + 0.42 * corpusMean;
  const empiricalRecipeScore =
    n === 0 ? 0 : roundScore1((n / (n + 4)) * rawEmpirical + (1 - n / (n + 4)) * 38);
  const overallScore =
    n === 0 ? roundScore1(0.18 * intrinsic.score) : roundScore1(0.52 * intrinsic.score + 0.48 * empiricalRecipeScore);
  const { tier, label } = classifyScoreTier(overallScore);
  const domEl = dominantElementKey(record.elementalSignature);
  const sign = ctx.planetaryPositions[tradition.primaryPlanet]?.sign ?? "";
  const reasoning =
    n === 0
      ? `${tradition.name} has 0 dishes matching active filters (${record.recipes.length} total in catalog)`
      : `${tradition.primaryPlanet}${sign ? ` in ${sign}` : ""} · ${domEl} signature · ${n} qualifying ${n === 1 ? "dish" : "dishes"}`;
  return {
    id: tradition.id, cuisine: tradition.name, region: tradition.region,
    planet: tradition.primaryPlanet, rulingPlanets: [...tradition.rulingPlanets],
    isRetrograde: intrinsic.isRetrograde, overallScore,
    intrinsicScore: intrinsic.score, empiricalRecipeScore,
    tier, tierLabel: label,
    breakdown: coupleBreakdowns(intrinsic.breakdown, topRecipes),
    dominantElement: domEl, dominantEsms: dominantEsmsKey(intrinsic.cuisineEsms),
    elementalSignature: record.elementalSignature, flavorProfile: record.flavorProfile,
    totalRecipeCount: record.recipes.length, qualifyingRecipeCount: n,
    optimalTiming: tradition.optimalTiming, reasoning,
    culturalPrinciple: tradition.culturalPrinciple,
    ...(record.imageUrl ? { imageUrl: record.imageUrl } : {}),
    topRecipes,
  };
}

function scoreCuisineRecord(
  record: SnapshotCuisineRecord,
  snapshot: CuisineCatalogSnapshot,
  ctx: CuisineScoringContext,
  filters: ActiveCuisineFilters,
  targetElemental: ElementalShareVector,
  targetEsms: EsmsQuantities,
): { cuisine: ScoredCuisineWire; allEligible: ScoredRecipeCandidate[] } {
  const { tradition } = record;
  const elemental = scoreElementalVectors(record.elementalSignature, targetElemental, snapshot.elementalStats, 1.35);
  const cuisineEsms = deriveTraditionSectEsms(tradition, ctx.isDiurnal, record.corpusEsmsMean);
  const esms = scoreEsmsProfiles(cuisineEsms, targetEsms, snapshot.esmsShareStats);
  const transit = scorePlanetaryTransit(tradition, ctx);
  const seasonal = scoreSeasons(tradition.peakSeasons, ctx.season);
  const culturalCoherence = computeCuisineCulturalCoherence(
    tradition,
    ctx.hour,
    record.signatureStrength,
    ctx.userElementalBias ? dominantElementKey(ctx.userElementalBias) : null,
    dominantElementKey(record.elementalSignature),
  );
  const breakdown: CuisineSubScoreBreakdown = {
    elemental,
    esms,
    planetaryTransit: transit.score,
    seasonal,
    culturalCoherence,
  };
  const intrinsicScore = roundScore1(
    0.34 * elemental + 0.26 * esms + 0.18 * transit.score + 0.11 * seasonal + 0.11 * culturalCoherence,
  );
  const allEligible = record.recipes
    .filter((rec) => matchesCuisineFilters(rec, filters))
    .map((rec) =>
      scoreSingleRecipe(rec, tradition, transit.score, targetElemental, targetEsms, snapshot, ctx),
    )
    .sort((a, b) => b.overallScore - a.overallScore || a.id.localeCompare(b.id));

  return {
    cuisine: buildScoredCuisineWire(
      record,
      { breakdown, score: intrinsicScore, isRetrograde: transit.isRetrograde, cuisineEsms },
      allEligible,
      ctx,
    ),
    allEligible,
  };
}

/**
 * Compute calibrated cuisine + recipe scores and MMR-diversified top shelves.
 */
export function scoreCuisineOverhaul(
  snapshot: CuisineCatalogSnapshot,
  ctx: CuisineScoringContext,
  filters: ActiveCuisineFilters,
): Omit<CuisineOverhaulWireResponse, "calculatedAt"> {
  const { targetElemental, targetEsms } = computeTargetVectors(ctx);
  const scoredCuisines: ScoredCuisineWire[] = [];
  const allEligiblePool: ScoredRecipeCandidate[] = [];

  for (const record of snapshot.cuisines) {
    const result = scoreCuisineRecord(record, snapshot, ctx, filters, targetElemental, targetEsms);
    scoredCuisines.push(result.cuisine);
    allEligiblePool.push(...result.allEligible);
  }

  scoredCuisines.sort(
    (a, b) =>
      (b.qualifyingRecipeCount > 0 ? 1 : 0) - (a.qualifyingRecipeCount > 0 ? 1 : 0) ||
      b.overallScore - a.overallScore ||
      a.cuisine.localeCompare(b.cuisine),
  );
  allEligiblePool.sort((a, b) => b.overallScore - a.overallScore || a.id.localeCompare(b.id));

  return {
    success: true,
    version: 2,
    source: "overhaul-v2",
    personalized: Boolean(ctx.userElementalBias ?? ctx.userNatalEsms),
    skyContext: {
      dominantElement: dominantElementKey(targetElemental),
      dominantEsms: dominantEsmsKey(targetEsms),
      planetaryHour: ctx.planetaryHour,
      planetaryDay: ctx.planetaryDay,
      season: ctx.season,
      isDiurnal: ctx.isDiurnal,
    },
    filterSummary: {
      activeFilters: listActiveCuisineFilters(filters),
      totalPublicRecipes: snapshot.totalPublicRecipes,
      qualifyingRecipes: allEligiblePool.length,
      qualifyingCuisines: scoredCuisines.filter((c) => c.qualifyingRecipeCount > 0).length,
    },
    scoredCuisines,
    topRecipesCrossCuisine: diversifyRecipesMmr(allEligiblePool, 12, 0.78, true).map(toWireRecipe),
  };
}
