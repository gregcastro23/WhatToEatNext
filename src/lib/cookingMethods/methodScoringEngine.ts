/**
 * Calibrated 5-Axis Cooking Method Scoring Engine (v2).
 *
 * Mirrors the Cuisine Recommender v2 (`#1140`) architecture:
 * - Orthogonal Classical Elements (`Fire`/`Water`/`Earth`/`Air`)
 * - Scale-invariant Alchemical ESMS (`Spirit`/`Essence`/`Matter`/`Substance`)
 * - Real Thermodynamic & Decision 17 Kinetic Resistance / Power coupling
 * - Planetary Transit + Diurnal/Nocturnal Sect + Chaldean Hour/Day alignment
 * - NY-Observer Seasonal Resonance
 * - Continuous Overall Score (`0.0–100.0`) + `S/A/B/C` tiers with zero `%` labels.
 */

import { getCookingMethodPillar } from "@/constants/alchemicalPillars";
import { contrastAmplifyElementals, normalizeSimplex } from "@/lib/ingredients/astrologicalAlignment";
import { esmsAffinity, type EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import type {
  AlchemicalProperties,
  BasicThermodynamicProperties,
  ElementalProperties,
  LunarPhase,
} from "@/types/alchemy";
import type { CookingMethodKineticProfile } from "@/types/cookingMethod";
import { inertialMassWeight, PLANETARY_SECTARIAN_ALCHEMICAL } from "@/utils/planetaryAlchemyMapping";
import type { FocusMode, UserIntent } from "@/utils/resonanceGapScoring";
import {
  matchesMethodFilterChips,
  scorePlanetaryTransitAxis,
  scoreSeasonalAxis,
} from "./methodAxisHelpers";
import { extractMethodObserverContext, normalizeCulinarySeason } from "./observerTime";
import {
  classifyScoreTier,
  roundScore1,
  type AlchemicalEsmsKey,
  type ClassicalElementKey,
  type ScoredCookingMethodV2,
} from "./scoreTypes";
import { scoreThermodynamicKineticAxis } from "./thermodynamicKineticScoring";

export { matchesMethodFilterChips };

export interface MethodScoringInput {
  methodId: string;
  methodName: string;
  category?: string;
  elementalEffect: ElementalProperties;
  thermodynamics: BasicThermodynamicProperties;
  gregsEnergy: number;
  monica?: number | null;
  duration?: { min: number; max: number };
  kineticProfile?: CookingMethodKineticProfile;
  kineticResistance?: number;
  kineticPower?: number;
  transformedESMS?: AlchemicalProperties;
  astrologicalInfluences?: {
    favorableZodiac?: string[];
    unfavorableZodiac?: string[];
    dominantPlanets?: string[];
  };
  seasonalPreference?: string[];
  culturalOrigin?: string;
  toolsRequired?: string[];
  targetElemental: ElementalProperties;
  targetESMS?: AlchemicalProperties;
  userElementalBias?: ElementalProperties | null;
  activePlanets?: string[];
  currentZodiac?: string;
  lunarPhase?: LunarPhase;
  season?: string;
  culturalPreference?: string;
  availableTools?: string[];
  focusMode?: FocusMode;
  userIntent?: UserIntent;
  highStress?: boolean;
  observerNow?: Date;
}

const ELEMENT_KEYS: readonly ClassicalElementKey[] = ["Fire", "Water", "Earth", "Air"];

function dominantElement(vec: ElementalProperties): ClassicalElementKey {
  let best: ClassicalElementKey = "Fire";
  let bestVal = -1;
  for (const key of ELEMENT_KEYS) {
    if (vec[key] > bestVal) {
      bestVal = vec[key];
      best = key;
    }
  }
  return best;
}

function dominantEsms(q: AlchemicalProperties): AlchemicalEsmsKey {
  const entries: ReadonlyArray<readonly [AlchemicalEsmsKey, number]> = [
    ["Spirit", q.Spirit],
    ["Essence", q.Essence],
    ["Matter", q.Matter],
    ["Substance", q.Substance],
  ];
  let best: AlchemicalEsmsKey = "Spirit";
  let bestVal = -1;
  for (const [k, v] of entries) {
    if (v > bestVal) {
      bestVal = v;
      best = k;
    }
  }
  return best;
}

function scoreElementalAxis(
  methodEffect: ElementalProperties,
  targetElemental: ElementalProperties,
  userBias?: ElementalProperties | null,
): number {
  const blended = userBias
    ? normalizeSimplex({
        Fire: 0.45 * targetElemental.Fire + 0.55 * userBias.Fire,
        Water: 0.45 * targetElemental.Water + 0.55 * userBias.Water,
        Earth: 0.45 * targetElemental.Earth + 0.55 * userBias.Earth,
        Air: 0.45 * targetElemental.Air + 0.55 * userBias.Air,
      })
    : normalizeSimplex(targetElemental);
  const methodNorm = normalizeSimplex(contrastAmplifyElementals(methodEffect, 1.35));
  const targetNorm = normalizeSimplex(contrastAmplifyElementals(blended, 1.35));

  let bc = 0;
  let l1Exp = 0;
  for (const key of ELEMENT_KEYS) {
    bc += Math.sqrt(methodNorm[key] * targetNorm[key]);
    l1Exp += Math.exp(-3.2 * Math.abs(methodNorm[key] - targetNorm[key]));
  }
  const domKey = dominantElement(blended);
  const directional = Math.min(1, methodNorm[domKey] / Math.max(0.24, targetNorm[domKey]));
  const raw01 = 0.42 * (bc * bc) + 0.34 * (l1Exp / 4) + 0.24 * directional;
  const stretched = Math.pow(Math.max(0, Math.min(1, (raw01 - 0.24) / 0.6)), 1.05);
  return roundScore1(15 + 83 * stretched);
}

function deriveIntrinsicMethodEsms(methodId: string, isDiurnal: boolean): EsmsQuantities {
  const pillar = getCookingMethodPillar(methodId);
  if (!pillar) return { spirit: 1.0, essence: 1.0, matter: 1.0, substance: 1.0 };

  const sectKey = isDiurnal ? "diurnal" : "nocturnal";
  const accum: EsmsQuantities = {
    spirit: Math.max(0.15, 1.0 + pillar.effects.Spirit * 0.45),
    essence: Math.max(0.15, 1.0 + pillar.effects.Essence * 0.45),
    matter: Math.max(0.15, 1.0 + pillar.effects.Matter * 0.45),
    substance: Math.max(0.15, 1.0 + pillar.effects.Substance * 0.45),
  };

  for (const planet of pillar.planetaryAssociations ?? []) {
    const sectTable: Record<string, { diurnal: AlchemicalProperties; nocturnal: AlchemicalProperties } | undefined> =
      PLANETARY_SECTARIAN_ALCHEMICAL;
    const entry = sectTable[planet];
    if (!entry) continue;
    const row = entry[sectKey];
    const w = inertialMassWeight(planet) * 0.35;
    accum.spirit += row.Spirit * w;
    accum.essence += row.Essence * w;
    accum.matter += row.Matter * w;
    accum.substance += row.Substance * w;
  }
  return accum;
}

function scoreEsmsAxis(input: MethodScoringInput, isDiurnal: boolean): { score: number; esms: AlchemicalProperties } {
  const intrinsic = deriveIntrinsicMethodEsms(input.methodId, isDiurnal);
  const target: EsmsQuantities = input.targetESMS
    ? {
        spirit: Math.max(0, input.targetESMS.Spirit),
        essence: Math.max(0, input.targetESMS.Essence),
        matter: Math.max(0, input.targetESMS.Matter),
        substance: Math.max(0, input.targetESMS.Substance),
      }
    : { spirit: 0.34, essence: 0.28, matter: 0.22, substance: 0.16 };

  const sum = target.spirit + target.essence + target.matter + target.substance;
  const activeTarget = sum > 0 ? target : { spirit: 0.25, essence: 0.25, matter: 0.25, substance: 0.25 };
  const stretched = Math.pow(Math.max(0, Math.min(1, (esmsAffinity(intrinsic, activeTarget) - 42) / 48)), 1.05);
  return {
    score: roundScore1(18 + 79 * stretched),
    esms: input.transformedESMS ?? {
      Spirit: intrinsic.spirit,
      Essence: intrinsic.essence,
      Matter: intrinsic.matter,
      Substance: intrinsic.substance,
    },
  };
}

function resolveFocusWeights(focusMode?: FocusMode): {
  elemental: number;
  esms: number;
  thermo: number;
  transit: number;
  seasonal: number;
} {
  switch (focusMode) {
    case "quickest":
      return { elemental: 0.20, esms: 0.14, thermo: 0.44, transit: 0.12, seasonal: 0.10 };
    case "stability":
      return { elemental: 0.22, esms: 0.20, thermo: 0.38, transit: 0.12, seasonal: 0.08 };
    case "flavorful":
      return { elemental: 0.28, esms: 0.24, thermo: 0.28, transit: 0.11, seasonal: 0.09 };
    default:
      return { elemental: 0.26, esms: 0.20, thermo: 0.28, transit: 0.15, seasonal: 0.11 };
  }
}

function computeBonusPoints(input: MethodScoringInput): number {
  let bonus = 0;
  if (input.culturalPreference && input.culturalOrigin === input.culturalPreference) bonus += 4.5;
  if (input.availableTools && input.toolsRequired && input.toolsRequired.length > 0) {
    const allPresent = input.toolsRequired.every((tool) =>
      input.availableTools?.some((a) => a.toLowerCase().includes(tool.toLowerCase())),
    );
    if (allPresent) bonus += 2.5;
  }
  return bonus;
}

function buildReasonsV2(params: {
  domEl: ClassicalElementKey;
  elemental: number;
  thermoScore: number;
  kineticResistance: number;
  planetaryTransit: number;
  planetaryHour: string;
  domEsms: AlchemicalEsmsKey;
  seasonal: number;
  activeSeason: string;
}): string[] {
  const reasons = [
    `${params.domEl} elemental resonance (${params.elemental.toFixed(1)})`,
    `Thermo-kinetic fit (${params.thermoScore.toFixed(1)}, R_k ${params.kineticResistance.toFixed(2)})`,
  ];
  if (params.planetaryTransit >= 68) reasons.push(`${params.planetaryHour} hour / ${params.domEsms} alignment`);
  if (params.seasonal >= 72) reasons.push(`In-season for ${params.activeSeason}`);
  return reasons;
}

export function scoreCookingMethodV2(input: MethodScoringInput): ScoredCookingMethodV2 {
  const observer = extractMethodObserverContext(input.observerNow);
  const activeSeason = normalizeCulinarySeason(input.season ?? observer.season, input.observerNow);
  const elemental = scoreElementalAxis(input.elementalEffect, input.targetElemental, input.userElementalBias);
  const { score: esms, esms: esmsVec } = scoreEsmsAxis(input, observer.isDiurnal);
  const thermoEval = scoreThermodynamicKineticAxis({
    methodId: input.methodId, elementalEffect: input.elementalEffect,
    thermodynamics: input.thermodynamics, gregsEnergy: input.gregsEnergy, monica: input.monica ?? null,
    ...(input.duration ? { duration: input.duration } : {}),
    ...(input.kineticProfile ? { kineticProfile: input.kineticProfile } : {}),
    ...(input.kineticResistance !== undefined ? { kineticResistance: input.kineticResistance } : {}),
    ...(input.kineticPower !== undefined ? { kineticPower: input.kineticPower } : {}),
    ...(input.transformedESMS ? { transformedESMS: input.transformedESMS } : {}),
    targetElemental: input.targetElemental, userIntent: input.userIntent ?? null,
    focusMode: input.focusMode ?? "harmony", highStress: Boolean(input.highStress),
  });
  const planetaryTransit = scorePlanetaryTransitAxis({
    methodId: input.methodId, methodName: input.methodName,
    ...(input.astrologicalInfluences ? { astrologicalInfluences: input.astrologicalInfluences } : {}),
    ...(input.activePlanets ? { activePlanets: input.activePlanets } : {}),
    ...(input.currentZodiac ? { currentZodiac: input.currentZodiac } : {}),
    planetaryDay: observer.planetaryDay, planetaryHour: observer.planetaryHour, isDiurnal: observer.isDiurnal,
  });
  const seasonal = scoreSeasonalAxis(
    input.methodId, input.methodName, input.thermodynamics, input.seasonalPreference, activeSeason,
  );
  const w = resolveFocusWeights(input.focusMode);
  const overallScore = roundScore1(
    elemental * w.elemental + esms * w.esms + thermoEval.axisScore * w.thermo +
      planetaryTransit * w.transit + seasonal * w.seasonal + computeBonusPoints(input),
  );
  const { tier, label } = classifyScoreTier(overallScore);
  const domEl = dominantElement(input.elementalEffect);
  const domEsms = dominantEsms(esmsVec);
  return {
    overallScore, legacyScore01: Number((overallScore / 100).toFixed(6)), tier, tierLabel: label,
    breakdown: { elemental, esms, thermodynamicKinetic: thermoEval.axisScore, planetaryTransit, seasonal },
    dominantElement: domEl, dominantEsms: domEsms,
    thermodynamicBaseScore: thermoEval.thermodynamicBaseScore,
    kineticResistance: thermoEval.kineticResistance, kineticPower: thermoEval.kineticPower,
    reasons: buildReasonsV2({
      domEl, elemental, thermoScore: thermoEval.axisScore,
      kineticResistance: thermoEval.kineticResistance,
      planetaryTransit, planetaryHour: observer.planetaryHour,
      domEsms, seasonal, activeSeason,
    }),
  };
}
