/**
 * Cuisine compatibility helpers & commensal/composite recommendation entry point.
 *
 * Uses calibrated Overall Score framing (0.0-100.0 + tier badge, zero `%`)
 * without dead fallback stubs or unchecked type assertions.
 */

import { cuisineFlavorProfiles } from "@/data/cuisineFlavorProfiles";
import { classifyScoreTier, roundScore1, type ScoreTier } from "@/lib/cuisines/scoreScale";
import type { ElementalProperties } from "@/types/alchemy";
import type { AstrologicalState } from "@/types/celestial";

export interface ScoredCompositeCuisine {
  [key: string]: unknown;
  id: string;
  name: string;
  score: number;
  overallScore: number;
  tier: ScoreTier;
  reasoning: string[];
  elementalAlignment: ElementalProperties;
  planetaryResonance: string[];
}

const ELEMENTS: ReadonlyArray<keyof ElementalProperties> = [
  "Fire",
  "Water",
  "Earth",
  "Air",
];

function normalizeVec(p: ElementalProperties): ElementalProperties {
  const f = Math.max(0, Number(p.Fire) || 0);
  const w = Math.max(0, Number(p.Water) || 0);
  const e = Math.max(0, Number(p.Earth) || 0);
  const a = Math.max(0, Number(p.Air) || 0);
  const sum = f + w + e + a;
  if (!(sum > 0)) return { Fire: 0, Water: 0, Earth: 0, Air: 0 };
  return { Fire: f / sum, Water: w / sum, Earth: e / sum, Air: a / sum };
}

/**
 * Compute elemental compatibility in [0, 1] using Bhattacharyya + L1 affinity.
 * Exported for `restaurantScoring.ts` and commensal scoring.
 */
export function calculateElementalMatch(
  profile1?: ElementalProperties | null,
  profile2?: ElementalProperties | null,
): number {
  if (!profile1 || !profile2) return 0;
  const a = normalizeVec(profile1);
  const b = normalizeVec(profile2);
  let bc = 0;
  let l1Exp = 0;
  for (const el of ELEMENTS) {
    const va = a[el] ?? 0;
    const vb = b[el] ?? 0;
    bc += Math.sqrt(va * vb);
    l1Exp += Math.exp(-2.8 * Math.abs(va - vb));
  }
  const score = 0.55 * (bc * bc) + 0.45 * (l1Exp / ELEMENTS.length);
  return Math.max(0, Math.min(1, score));
}

function readStringArrayProp(obj: object, key: string): string[] {
  const entry = Object.entries(obj).find(([k]) => k === key);
  const raw: unknown = entry?.[1];
  return Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === "string")
    : [];
}

function computeAstroScore(
  cuisine: (typeof cuisineFlavorProfiles)[keyof typeof cuisineFlavorProfiles],
  astrologicalState: AstrologicalState,
  reasoning: string[],
): number {
  let astroPoints = 50;
  const zodiacInfluences = readStringArrayProp(cuisine, "zodiacInfluences");
  if (
    typeof astrologicalState.zodiacSign === "string" &&
    zodiacInfluences.includes(astrologicalState.zodiacSign)
  ) {
    astroPoints += 26;
    reasoning.push(`Favorable for ${astrologicalState.zodiacSign}`);
  }
  const lunarPhaseInfluences = readStringArrayProp(cuisine, "lunarPhaseInfluences");
  if (
    astrologicalState.lunarPhase &&
    lunarPhaseInfluences.includes(astrologicalState.lunarPhase)
  ) {
    astroPoints += 14;
    reasoning.push(`Harmonizes with the ${astrologicalState.lunarPhase}`);
  }
  const planetaryRulers = cuisine.planetaryResonance;
  if (astrologicalState.planetaryPositions) {
    let rulerHits = 0;
    for (const planet of Object.keys(astrologicalState.planetaryPositions)) {
      if (planetaryRulers.includes(planet)) rulerHits += 1;
    }
    if (rulerHits > 0) {
      astroPoints += Math.min(10, rulerHits * 5);
      reasoning.push("Aligned with ruling planets");
    }
  }
  return Math.min(100, astroPoints);
}

function scoreSingleCompositeCuisine(
  cuisine: (typeof cuisineFlavorProfiles)[keyof typeof cuisineFlavorProfiles],
  elementalState: ElementalProperties,
  astrologicalState?: AstrologicalState,
): ScoredCompositeCuisine {
  const id = cuisine.id || cuisine.name.toLowerCase().replace(/\s+/g, "-") || "unknown";
  const name = cuisine.name || "Unknown Cuisine";
  const elementalMatch = calculateElementalMatch(cuisine.elementalAlignment, elementalState);
  const elemPoints = roundScore1(12 + 84 * Math.pow(elementalMatch, 1.15));
  const reasoning: string[] = [`Elemental resonance ${elemPoints.toFixed(1)}`];

  const overallScore = astrologicalState
    ? roundScore1(0.62 * elemPoints + 0.38 * computeAstroScore(cuisine, astrologicalState, reasoning))
    : elemPoints;
  const { tier } = classifyScoreTier(overallScore);

  return {
    ...cuisine,
    id,
    name,
    overallScore,
    score: Number((overallScore / 100).toFixed(4)),
    tier,
    reasoning,
    elementalAlignment: cuisine.elementalAlignment,
    planetaryResonance: cuisine.planetaryResonance,
  };
}

/**
 * Enhanced cuisine recommendations based on elemental and astrological
 * alignments, returning calibrated `overallScore` (0.0-100.0) and `score` (0-1).
 */
export function getCuisineRecommendations(
  elementalState: ElementalProperties,
  astrologicalState?: AstrologicalState,
  options: { count?: number; includeRegional?: boolean } = {},
): ScoredCompositeCuisine[] {
  const { count = 10, includeRegional = true } = options;

  const cuisines = Object.values(cuisineFlavorProfiles).filter((cuisine) =>
    includeRegional ? true : !("parentCuisine" in cuisine && Boolean(cuisine.parentCuisine)),
  );

  return cuisines
    .map((cuisine) => scoreSingleCompositeCuisine(cuisine, elementalState, astrologicalState))
    .sort((a, b) => b.overallScore - a.overallScore || a.name.localeCompare(b.name))
    .slice(0, count);
}
