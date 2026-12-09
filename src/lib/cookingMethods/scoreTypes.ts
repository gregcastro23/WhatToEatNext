/**
 * Shared Overall Score scale, 5-axis breakdown, category IDs, and filter chip
 * types for the Cooking Methods Recommender v2 overhaul.
 *
 * Pure and client-safe (imports zero runtime catalog data, zero `zod`, and
 * zero `astronomy-engine`).
 */

import {
  classifyScoreTier,
  formatOverallScore,
  roundScore1,
  type AlchemicalEsmsKey,
  type ClassicalElementKey,
  type ScoreTier,
  type ScoreTierLabel,
} from "@/lib/cuisines/scoreScale";

export {
  classifyScoreTier,
  formatOverallScore,
  roundScore1,
  type AlchemicalEsmsKey,
  type ClassicalElementKey,
  type ScoreTier,
  type ScoreTierLabel,
};

export interface CookingMethodScoreBreakdown {
  elemental: number;
  esms: number;
  thermodynamicKinetic: number;
  planetaryTransit: number;
  seasonal: number;
}

export type MethodCategoryId =
  | "all"
  | "dry"
  | "wet"
  | "molecular"
  | "traditional"
  | "transformation";

export type ConcreteMethodCategoryId = Exclude<MethodCategoryId, "all">;

export type MethodFilterChipKey =
  | "highHeatMaillard"
  | "gentleLowEntropy"
  | "quick"
  | "wetBraise"
  | "transformation";

export interface MethodFilterChipDef {
  readonly key: MethodFilterChipKey;
  readonly label: string;
  readonly description: string;
}

export const METHOD_FILTER_CHIP_DEFS: readonly MethodFilterChipDef[] = [
  {
    key: "highHeatMaillard",
    label: "High Heat / Maillard",
    description: "Heat >= 0.65 or radiant/conductive browning methods",
  },
  {
    key: "gentleLowEntropy",
    label: "Gentle / Low Entropy",
    description: "Entropy <= 0.45 and heat <= 0.55 for delicate preservation",
  },
  {
    key: "quick",
    label: "Quick <= 30m",
    description: "Median duration <= 30 min or rapid surface transformation",
  },
  {
    key: "wetBraise",
    label: "Wet / Braise",
    description: "Liquid, steam, braising, stewing, or water-bath methods",
  },
  {
    key: "transformation",
    label: "Transformation",
    description: "Fermentation, curing, smoking, dehydrating, or molecular",
  },
];

export type ActiveMethodFilterChips = Readonly<Record<MethodFilterChipKey, boolean>>;

export const EMPTY_METHOD_FILTER_CHIPS: ActiveMethodFilterChips = {
  highHeatMaillard: false,
  gentleLowEntropy: false,
  quick: false,
  wetBraise: false,
  transformation: false,
};

export interface ScoredCookingMethodV2 {
  overallScore: number;
  legacyScore01: number;
  tier: ScoreTier;
  tierLabel: ScoreTierLabel;
  breakdown: CookingMethodScoreBreakdown;
  dominantElement: ClassicalElementKey;
  dominantEsms: AlchemicalEsmsKey;
  thermodynamicBaseScore: number;
  kineticResistance: number;
  kineticPower: number;
  reasons: string[];
}

export function hasAnyActiveMethodFilter(chips: ActiveMethodFilterChips): boolean {
  return METHOD_FILTER_CHIP_DEFS.some((def) => chips[def.key]);
}

export function countActiveMethodFilters(chips: ActiveMethodFilterChips): number {
  let count = 0;
  for (const def of METHOD_FILTER_CHIP_DEFS) {
    if (chips[def.key]) count++;
  }
  return count;
}
