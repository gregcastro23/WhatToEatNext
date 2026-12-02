/**
 * Unified Ingredient Recommendation Scoring & Diversity Engine
 */

import {
  deriveAlchemicalFromElemental,
  performAlchemicalAnalysis,
} from "@/data/unified/alchemicalCalculations";
import type { UnifiedIngredient } from "@/data/unified/unifiedTypes";
import { isBoilerplateCoverageIngredient } from "@/lib/ingredients/coverageQuality";
import type { ElementalProperties } from "@/types/alchemy";
import type { AlchemicalProperties } from "@/types/celestial";
import { calculateKineticProperties } from "@/utils/kineticCalculations";
import {
  computeAstrologicalAlignment,
  computeDiurnalAlignment,
  computeLunarAlignment,
  contrastAmplifyElementals,
  getDominantElementKey,
  isScoringRecord,
  type MomentScoringContext,
  normalizeSimplex,
  type ScoreableIngredient,
  type ScoreBreakdown,
  type ScoredIngredientResult,
} from "./astrologicalAlignment";
import { diversifyScoredIngredients, type DiversifyOptions } from "./diversification";
import { findCategoryDefinition } from "./ingredientTaxonomy";
import { evaluateSeasonality, getCurrentCulinarySeason } from "./seasonalityScoring";

export {
  findCategoryDefinition, INGREDIENT_CATEGORIES, ingredientFamilySignature, matchesCategoryFilter, type CategoryDefinition,
} from "./ingredientTaxonomy";
export {
  evaluateSeasonality, getCurrentCulinarySeason, getPlanetaryDayRuler, normalizeSeasonList, type SeasonalEvaluation, type SeasonalityInput,
} from "./seasonalityScoring";
export {
  contrastAmplifyElementals, getDominantElementKey, normalizeSimplex,
  type MomentScoringContext, type ScoreableIngredient, type ScoreBreakdown, type ScoredIngredientResult,
} from "./astrologicalAlignment";
export { diversifyScoredIngredients, type DiversifyOptions } from "./diversification";

function normalizeAlchemicalProportions(alch: AlchemicalProperties): AlchemicalProperties {
  const sp = Math.max(0.01, Number(alch.Spirit) || 0);
  const es = Math.max(0.01, Number(alch.Essence) || 0);
  const ma = Math.max(0.01, Number(alch.Matter) || 0);
  const su = Math.max(0.01, Number(alch.Substance) || 0);
  const sum = sp + es + ma + su;
  return { Spirit: sp / sum, Essence: es / sum, Matter: ma / sum, Substance: su / sum };
}

function expCompat(a: number, b: number, sensitivity = 2.0): number {
  return Math.exp(-sensitivity * Math.abs(a - b));
}

function deterministicRotationJitter(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

function capitalizeWord(word: string): string {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** Build a 1-line explanation of why an ingredient aligns with the active moment and season. */
export function buildMatchRationale(
  result: Pick<ScoredIngredientResult, "dominantElement" | "breakdown" | "isInSeason">,
  ctx: Pick<
    MomentScoringContext,
    "currentElementals" | "hourRuler" | "zodiacSign" | "isDaytime" | "date"
  >,
): string {
  const parts: string[] = [];
  const targetDominant = getDominantElementKey(ctx.currentElementals);
  parts.push(
    result.dominantElement === targetDominant
      ? `${result.dominantElement} transit`
      : `${result.dominantElement} balance`,
  );

  if (ctx.hourRuler && result.breakdown.astrological >= 0.56) {
    parts.push(`${capitalizeWord(ctx.hourRuler)} hour`);
  } else if (ctx.zodiacSign && result.breakdown.astrological >= 0.56) {
    parts.push(`${capitalizeWord(ctx.zodiacSign)} sky`);
  } else if (result.breakdown.diurnal >= 0.8) {
    parts.push(ctx.isDaytime === false ? "Evening warmth" : "Daytime vitality");
  }

  if (result.isInSeason) {
    parts.push(`Peak ${getCurrentCulinarySeason(ctx.date ?? new Date())}`);
  }
  return parts.join(" · ");
}

function computeElementalScore(ingEl: ElementalProperties, targetEl: ElementalProperties): number {
  const bhattacharyya = Math.pow(
    Math.sqrt(ingEl.Fire * targetEl.Fire) +
      Math.sqrt(ingEl.Water * targetEl.Water) +
      Math.sqrt(ingEl.Earth * targetEl.Earth) +
      Math.sqrt(ingEl.Air * targetEl.Air),
    2,
  );
  const l1Compat =
    (expCompat(ingEl.Fire, targetEl.Fire, 2.6) +
      expCompat(ingEl.Water, targetEl.Water, 2.6) +
      expCompat(ingEl.Earth, targetEl.Earth, 2.6) +
      expCompat(ingEl.Air, targetEl.Air, 2.6)) /
    4;
  const dominantTarget = getDominantElementKey(targetEl);
  const directional = Math.min(1, ingEl[dominantTarget] / Math.max(0.22, targetEl[dominantTarget]));
  return bhattacharyya * 0.45 + l1Compat * 0.35 + directional * 0.2;
}

function extractRawAlchemical(
  ap: Partial<AlchemicalProperties> | undefined,
  ingEl: ElementalProperties,
): AlchemicalProperties {
  if (
    ap &&
    typeof ap.Spirit === "number" &&
    typeof ap.Essence === "number" &&
    typeof ap.Matter === "number" &&
    typeof ap.Substance === "number"
  ) {
    return { Spirit: ap.Spirit, Essence: ap.Essence, Matter: ap.Matter, Substance: ap.Substance };
  }
  return deriveAlchemicalFromElemental(ingEl);
}

function computeThermoAndKineticScores(
  ingredient: ScoreableIngredient,
  ingEl: ElementalProperties,
  targetEl: ElementalProperties,
  skyAlchRaw: AlchemicalProperties | undefined,
): { thermoScore: number; kineticScore: number } {
  const ingAlch = normalizeAlchemicalProportions(
    extractRawAlchemical(ingredient.alchemicalProperties, ingEl),
  );
  const skyAlch = normalizeAlchemicalProportions(skyAlchRaw ?? deriveAlchemicalFromElemental(targetEl));
  const ingThermo = performAlchemicalAnalysis(ingAlch, ingEl);
  const skyThermo = performAlchemicalAnalysis(skyAlch, targetEl);

  const kMax = Math.max(ingThermo.kalchm, skyThermo.kalchm);
  const kalchmRatio = kMax > 0 ? Math.min(ingThermo.kalchm, skyThermo.kalchm) / kMax : 0.5;
  const safeIngMonica = Number.isFinite(ingThermo.monica) ? ingThermo.monica : 0;
  const safeSkyMonica = Number.isFinite(skyThermo.monica) ? skyThermo.monica : 0;
  const normIngMonica = Math.atan(safeIngMonica / 8) / (Math.PI / 2);
  const normSkyMonica = Math.atan(safeSkyMonica / 8) / (Math.PI / 2);
  const thermoScore =
    expCompat(ingThermo.heat, skyThermo.heat, 2.8) * 0.26 +
    expCompat(ingThermo.entropy, skyThermo.entropy, 2.4) * 0.22 +
    expCompat(ingThermo.reactivity, skyThermo.reactivity, 2.0) * 0.2 +
    kalchmRatio * 0.17 +
    expCompat(normIngMonica, normSkyMonica, 1.6) * 0.15;

  const ingKin = calculateKineticProperties(ingAlch, ingEl, ingThermo);
  const skyKin = calculateKineticProperties(skyAlch, targetEl, skyThermo);
  const kineticScore =
    expCompat(ingKin.power, skyKin.power, 2.0) * 0.6 +
    expCompat(ingKin.forceMagnitude, skyKin.forceMagnitude, 1.0) * 0.4;
  return { thermoScore, kineticScore };
}

function computeCulinaryPrimacy(ingredient: ScoreableIngredient): number {
  const catDef = findCategoryDefinition(ingredient.category);
  const subLower = (ingredient.subcategory ?? "").toLowerCase();
  const nameLower = ingredient.name.toLowerCase();
  if (subLower === "cooking_wine_spirit") return catDef.culinaryWeight * 0.9;
  if (/\b(pastry|dough|crust|buns|rolls|shells|wrappers|biscotti|ladyfingers|crackers|croutons)\b/.test(nameLower)) {
    return catDef.culinaryWeight * 0.92;
  }
  return catDef.culinaryWeight;
}

function combineBreakdownScore(
  ingredient: ScoreableIngredient,
  breakdown: Pick<
    ScoreBreakdown,
    "elemental" | "thermodynamic" | "kinetic" | "seasonal" | "astrological" | "lunar" | "diurnal"
  >,
  isPeakInSeason: boolean,
  ctx: MomentScoringContext,
  now: Date,
): number {
  const geometricCore = Math.pow(
    Math.max(breakdown.elemental, 0.08) *
      Math.max(breakdown.thermodynamic, 0.08) *
      Math.max(breakdown.kinetic, 0.08),
    1 / 3,
  );
  const weighted =
    breakdown.elemental * 0.26 +
    breakdown.thermodynamic * 0.18 +
    breakdown.kinetic * 0.1 +
    breakdown.astrological * 0.18 +
    breakdown.lunar * 0.09 +
    breakdown.diurnal * 0.11 +
    breakdown.seasonal * 0.08;
  let composite = (geometricCore * 0.35 + weighted * 0.65) * computeCulinaryPrimacy(ingredient);
  if (isPeakInSeason) composite *= 1.045;
  const dateSlot = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${Math.floor(now.getUTCHours() / 2)}`;
  const jitter = deterministicRotationJitter(`${dateSlot}:${ctx.hourRuler ?? ""}:${ingredient.name}`) * 0.015;
  return Math.max(0.05, Math.min(0.99, Math.pow(Math.max(0.05, composite + jitter), 0.88)));
}

/** Score a single ingredient against the live astrological/culinary moment. */
export function scoreIngredientForMoment(
  ingredient: ScoreableIngredient,
  ctx: MomentScoringContext,
): ScoredIngredientResult {
  const now = ctx.date ?? new Date();
  const ingEl = normalizeSimplex(ingredient.elementalProperties);
  const targetEl = contrastAmplifyElementals(ctx.currentElementals, 1.85);
  const elemental = computeElementalScore(ingEl, targetEl);
  const { thermoScore: thermodynamic, kineticScore: kinetic } = computeThermoAndKineticScores(
    ingredient,
    ingEl,
    targetEl,
    ctx.alchemical,
  );
  const astroProfile = isScoringRecord(ingredient.astrologicalProfile)
    ? ingredient.astrologicalProfile
    : undefined;
  const astrological = computeAstrologicalAlignment(astroProfile, ctx, now);
  const lunar = computeLunarAlignment(astroProfile, ctx.lunarPhase, ingEl);
  const diurnal = computeDiurnalAlignment(ingredient.qualities, ingredient.kineticsImpact, ingEl, ctx.isDaytime);
  const seasonalEval = evaluateSeasonality(ingredient.seasonality ?? ingredient.season, getCurrentCulinarySeason(now));
  const finalScore = combineBreakdownScore(
    ingredient,
    { elemental, thermodynamic, kinetic, seasonal: seasonalEval.score, astrological, lunar, diurnal },
    seasonalEval.isPeakInSeason,
    ctx,
    now,
  );
  return {
    score: finalScore,
    isInSeason: seasonalEval.isPeakInSeason,
    dominantElement: getDominantElementKey(ingEl),
    breakdown: {
      elemental,
      thermodynamic,
      kinetic,
      seasonal: seasonalEval.score,
      astrological,
      lunar,
      diurnal,
      final: finalScore,
    },
  };
}

/** Filter out boilerplate entries, score each candidate for `ctx`, and apply MMR diversification. */
export function rankRecommendableIngredients(
  candidates: readonly UnifiedIngredient[],
  ctx: MomentScoringContext,
  options: DiversifyOptions & { limit?: number } = {},
): Array<
  UnifiedIngredient & {
    compatibilityScore: number;
    scoreBreakdown: ScoreBreakdown;
    dominantElement: "Fire" | "Water" | "Earth" | "Air";
    isInSeason: boolean;
  }
> {
  const scored = candidates
    .filter((ing) => !isBoilerplateCoverageIngredient(ing))
    .map((ing) => {
      const res = scoreIngredientForMoment(ing, ctx);
      return {
        ...ing,
        compatibilityScore: res.score,
        scoreBreakdown: res.breakdown,
        dominantElement: res.dominantElement,
        isInSeason: res.isInSeason,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

  const diversified = diversifyScoredIngredients(scored, {
    ...(options.selectedCategory !== undefined ? { selectedCategory: options.selectedCategory } : {}),
    topWindow: options.limit ? Math.max(options.limit, 16) : 28,
  });
  return options.limit ? diversified.slice(0, options.limit) : diversified;
}
