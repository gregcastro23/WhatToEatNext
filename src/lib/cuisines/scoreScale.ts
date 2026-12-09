/**
 * Shared Overall Score scale, tier classification, and filter keys for the
 * Cuisine Recommender v2 overhaul. Pure and client-safe (zero runtime data).
 */

export type ClassicalElementKey = "Fire" | "Water" | "Earth" | "Air";

export type AlchemicalEsmsKey = "Spirit" | "Essence" | "Matter" | "Substance";

export type ScoreTier = "S" | "A" | "B" | "C";

export type ScoreTierLabel = "Prime" | "Strong" | "Balanced" | "Subdued";

export interface CuisineSubScoreBreakdown {
  elemental: number;
  esms: number;
  planetaryTransit: number;
  seasonal: number;
  culturalCoherence: number;
}

export type CuisineFilterKey =
  | "lowSodium"
  | "strictLowSodium"
  | "highProtein"
  | "lighterCalorie"
  | "quick"
  | "vegan"
  | "vegetarian"
  | "glutenFree"
  | "dairyFree";

export const CUISINE_FILTER_KEYS: readonly CuisineFilterKey[] = [
  "lowSodium",
  "strictLowSodium",
  "highProtein",
  "lighterCalorie",
  "quick",
  "vegan",
  "vegetarian",
  "glutenFree",
  "dairyFree",
];

export type ActiveCuisineFilters = Readonly<Record<CuisineFilterKey, boolean>>;

export const EMPTY_CUISINE_FILTERS: ActiveCuisineFilters = {
  lowSodium: false,
  strictLowSodium: false,
  highProtein: false,
  lighterCalorie: false,
  quick: false,
  vegan: false,
  vegetarian: false,
  glutenFree: false,
  dairyFree: false,
};

/** Clamp a raw score onto [0, 100] and round to 1 decimal place. */
export function roundScore1(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  const clamped = Math.max(0, Math.min(100, raw));
  return Math.round(clamped * 10) / 10;
}

/** Format an Overall Score to 1 decimal place with NO percentage suffix. */
export function formatOverallScore(score: number): string {
  return roundScore1(score).toFixed(1);
}

/** Classify a calibrated Overall Score into an ASOL-style tier badge. */
export function classifyScoreTier(score: number): {
  tier: ScoreTier;
  label: ScoreTierLabel;
} {
  const s = roundScore1(score);
  if (s >= 80) return { tier: "S", label: "Prime" };
  if (s >= 68) return { tier: "A", label: "Strong" };
  if (s >= 54) return { tier: "B", label: "Balanced" };
  return { tier: "C", label: "Subdued" };
}

export function hasAnyActiveCuisineFilter(filters: ActiveCuisineFilters): boolean {
  return CUISINE_FILTER_KEYS.some((key) => filters[key]);
}

export function listActiveCuisineFilters(
  filters: ActiveCuisineFilters,
): CuisineFilterKey[] {
  return CUISINE_FILTER_KEYS.filter((key) => filters[key]);
}
