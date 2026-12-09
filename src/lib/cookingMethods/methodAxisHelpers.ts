/**
 * Auxiliary axis evaluators and category/physics filter helpers for Cooking Methods v2.
 * Kept separate from `methodScoringEngine.ts` so every module stays `< 250` lines.
 */

import { getCookingMethodPillar, type AlchemicalPillar } from "@/constants/alchemicalPillars";
import type { BasicThermodynamicProperties } from "@/types/alchemy";
import {
  roundScore1,
  type ActiveMethodFilterChips,
  type ConcreteMethodCategoryId,
} from "./scoreTypes";

const PLANETARY_DAY_AFFINITIES: Readonly<Record<string, readonly string[]>> = {
  Sun: ["grill", "roast", "broil", "sear", "smoke"],
  Moon: ["steam", "poach", "simmer", "braise", "sous"],
  Mars: ["fry", "stir", "sear", "grill", "pressure"],
  Mercury: ["emulsif", "gel", "spher", "infus", "cryo"],
  Jupiter: ["roast", "braise", "stew", "tilt", "boil"],
  Venus: ["poach", "steam", "infus", "marinat", "raw"],
  Saturn: ["ferment", "pickl", "cur", "dehydrat", "smok"],
};

const SEASONAL_METHOD_HINTS: Readonly<Record<string, readonly string[]>> = {
  spring: ["steam", "poach", "sous", "ferment", "marinat", "infus", "emulsif", "raw"],
  summer: ["grill", "broil", "stir", "fry", "raw", "pickl", "cryo", "spher"],
  autumn: ["roast", "braise", "stew", "smok", "cur", "dehydrat", "distill", "tilt"],
  winter: ["braise", "stew", "simmer", "roast", "pressure", "boil", "cur", "smok"],
};

function sectDelta(pillar: AlchemicalPillar | undefined, isDiurnal: boolean): number {
  if (!pillar?.sect) return 0;
  if (pillar.sect === "both") return 6;
  const matches = (pillar.sect === "diurnal") === isDiurnal;
  return matches ? 6 : -4;
}

function zodiacDelta(
  currentZodiac: string | undefined,
  astro?: { favorableZodiac?: string[]; unfavorableZodiac?: string[] },
): number {
  const zLower = currentZodiac?.trim().toLowerCase();
  if (!zLower || !astro) return 0;
  if (astro.favorableZodiac?.some((z) => z.toLowerCase() === zLower)) return 11;
  if (astro.unfavorableZodiac?.some((z) => z.toLowerCase() === zLower)) return -8;
  return 0;
}

export interface TransitScoreParams {
  methodId: string;
  methodName: string;
  astrologicalInfluences?: {
    favorableZodiac?: string[];
    unfavorableZodiac?: string[];
    dominantPlanets?: string[];
  };
  activePlanets?: string[];
  currentZodiac?: string;
  planetaryDay: string;
  planetaryHour: string;
  isDiurnal: boolean;
}

export function scorePlanetaryTransitAxis(params: TransitScoreParams): number {
  const pillar = getCookingMethodPillar(params.methodId);
  const nameLower = params.methodName.toLowerCase();
  const idLower = params.methodId.toLowerCase();
  const ruling = new Set<string>([
    ...(pillar?.planetaryAssociations ?? []),
    ...(params.astrologicalInfluences?.dominantPlanets ?? []),
  ]);

  let score = 50;
  if (ruling.has(params.planetaryHour)) score += 16;
  if (ruling.has(params.planetaryDay)) score += 10;
  if (params.activePlanets && params.activePlanets.length > 0) {
    const matches = params.activePlanets.filter((p) => ruling.has(p)).length;
    score += Math.min(18, matches * 9);
  }
  const dayHints = PLANETARY_DAY_AFFINITIES[params.planetaryDay] ?? [];
  if (dayHints.some((h) => nameLower.includes(h) || idLower.includes(h))) score += 9;

  score += sectDelta(pillar, params.isDiurnal);
  score += zodiacDelta(params.currentZodiac, params.astrologicalInfluences);
  return roundScore1(score);
}

export function scoreSeasonalAxis(
  methodId: string,
  methodName: string,
  thermodynamics: BasicThermodynamicProperties,
  seasonalPreference: string[] | undefined,
  currentSeason: string,
): number {
  const pref = (seasonalPreference ?? []).map((s) => s.trim().toLowerCase());
  const normCurrent = currentSeason === "fall" ? "autumn" : currentSeason.toLowerCase();
  const idLower = `${methodId} ${methodName}`.toLowerCase();

  let score = 52;
  if (pref.includes(normCurrent) || (normCurrent === "autumn" && pref.includes("fall"))) {
    score = pref.length === 1 ? 92 : 84;
  } else if (pref.includes("all")) {
    score = 62;
  }

  const hints = SEASONAL_METHOD_HINTS[normCurrent] ?? [];
  if (hints.some((h) => idLower.includes(h))) score = Math.max(score, 78) + 8;

  if ((normCurrent === "winter" || normCurrent === "autumn") && thermodynamics.heat >= 0.5) {
    score += 5;
  } else if (normCurrent === "summer" && (thermodynamics.heat >= 0.75 || thermodynamics.heat <= 0.35)) {
    score += 5;
  }
  return roundScore1(score);
}

function isMaillardMatch(idLower: string, heat: number): boolean {
  return heat >= 0.65 || idLower.includes("sear") || idLower.includes("roast");
}

function isWetMatch(idLower: string, categoryId?: ConcreteMethodCategoryId): boolean {
  return categoryId === "wet" || idLower.includes("brais") || idLower.includes("stew");
}

function isTransformationMatch(categoryId?: ConcreteMethodCategoryId): boolean {
  return categoryId === "transformation" || categoryId === "traditional" || categoryId === "molecular";
}

export function matchesMethodFilterChips(
  candidate: {
    id: string;
    categoryId?: ConcreteMethodCategoryId;
    thermodynamics: BasicThermodynamicProperties;
    duration?: { min: number; max: number };
    kineticVelocityFactor?: number;
  },
  chips: ActiveMethodFilterChips,
): boolean {
  const avgMin = candidate.duration ? (candidate.duration.min + candidate.duration.max) / 2 : 45;
  const idLower = candidate.id.toLowerCase();
  const { thermodynamics, categoryId } = candidate;
  if (chips.highHeatMaillard && !isMaillardMatch(idLower, thermodynamics.heat)) return false;
  if (chips.gentleLowEntropy && (thermodynamics.entropy > 0.45 || thermodynamics.heat > 0.55)) return false;
  if (chips.quick && avgMin > 30 && (candidate.kineticVelocityFactor ?? 0) < 0.7) return false;
  if (chips.wetBraise && !isWetMatch(idLower, categoryId)) return false;
  if (chips.transformation && !isTransformationMatch(categoryId)) return false;
  return true;
}
