/**
 * Browser- and server-safe culinary profile view-model builders for Historical Agents.
 *
 * Synthesizes 5-axis Palate DNA radar scores, structured Dietary Protocol chips,
 * cooking method/cuisine affinities, and recipe-search links from an agent's
 * stored `historicalDiet`, `dominantElement`, and `tasteGraph`.
 *
 * @file src/lib/agents/culinaryAgentProfile.ts
 */

import type { TasteGraphData } from "@/components/profile/blocks/types";
import type {
  CraftedAgentProfile,
  Element,
  HistoricalDiet,
} from "@/lib/agents/craftedAgentTypes";
import { normalizeHistoricalAgentSlug } from "@/lib/recipes/historicalReviewTemplates";

export interface PalateRadarValues {
  spicy: number;
  sweet: number;
  umami: number;
  acidic: number;
  bitter: number;
}

export interface DietaryProtocolBadge {
  label: string;
  modifier: string;
  tone: "strict" | "avoid" | "balanced";
}

export interface CookingAffinitiesSummary {
  cuisines: string[];
  techniques: string[];
  diningStyle: string;
}

const VEGETARIAN_SLUGS = new Set([
  "leonardo-da-vinci",
  "mahatma-gandhi",
  "albert-einstein",
  "jean-jacques-rousseau-1712",
  "murasaki-shikibu",
  "siddhartha-gautama-buddha",
  "benjamin-franklin",
  "lao-tzu",
]);

const PORK_FREE_SLUGS = new Set([
  "cleopatra",
  "ibn-sina-avicenna",
  "rumi",
  "hildegard-of-bingen",
]);

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.94, Math.max(0.22, Number(value.toFixed(2))));
}

function dietCorpusText(agent: CraftedAgentProfile): string {
  const diet = agent.historicalDiet;
  if (!diet) return agent.name.toLowerCase();
  return [
    diet.culturalCuisine ?? "",
    diet.dietaryPhilosophy ?? "",
    diet.foodLore ?? "",
    ...(diet.staples ?? []),
    ...(diet.favoriteFoods ?? []),
    ...(diet.beverages ?? []),
  ]
    .join(" ")
    .toLowerCase();
}

function countKeywordMatches(text: string, terms: readonly string[]): number {
  let hits = 0;
  for (const term of terms) {
    if (text.includes(term)) hits += 1;
  }
  return hits;
}

const ELEMENT_PALATE_BASE: Record<Element, PalateRadarValues> = {
  Fire: { spicy: 0.72, sweet: 0.44, umami: 0.58, acidic: 0.46, bitter: 0.42 },
  Water: { spicy: 0.38, sweet: 0.52, umami: 0.62, acidic: 0.74, bitter: 0.48 },
  Earth: { spicy: 0.42, sweet: 0.48, umami: 0.78, acidic: 0.44, bitter: 0.66 },
  Air: { spicy: 0.46, sweet: 0.68, umami: 0.52, acidic: 0.62, bitter: 0.54 },
};

function computeDietPalateValues(
  agent: CraftedAgentProfile,
  dominantElement: Element,
): PalateRadarValues {
  const corpus = dietCorpusText(agent);
  const base = ELEMENT_PALATE_BASE[dominantElement];
  const spicyHits = countKeywordMatches(corpus, [
    "chili", "pepper", "ginger", "garlic", "mustard", "curry", "spice", "roast", "grill",
  ]);
  const sweetHits = countKeywordMatches(corpus, [
    "honey", "fruit", "date", "fig", "apple", "pear", "pastry", "cake", "sweet", "milk",
  ]);
  const umamiHits = countKeywordMatches(corpus, [
    "broth", "stock", "bean", "lentil", "mushroom", "cheese", "soy", "beef", "fish", "goose", "bread",
  ]);
  const acidicHits = countKeywordMatches(corpus, [
    "citrus", "lemon", "vinegar", "wine", "ferment", "yogurt", "berry", "sorrel", "pickle",
  ]);
  const bitterHits = countKeywordMatches(corpus, [
    "herb", "tea", "coffee", "kale", "greens", "olive", "walnut", "rosemary", "sage", "millet",
  ]);

  const avoided = (agent.historicalDiet?.avoidedFoods ?? []).join(" ").toLowerCase();
  const avoidsSpice = avoided.includes("spicy") || avoided.includes("pungent");
  const avoidsSugar = avoided.includes("sugar") || avoided.includes("sweet");

  return {
    spicy: clampScore(base.spicy + spicyHits * 0.08 - (avoidsSpice ? 0.2 : 0)),
    sweet: clampScore(base.sweet + sweetHits * 0.08 - (avoidsSugar ? 0.16 : 0)),
    umami: clampScore(base.umami + umamiHits * 0.07),
    acidic: clampScore(base.acidic + acidicHits * 0.08),
    bitter: clampScore(base.bitter + bitterHits * 0.08),
  };
}

/**
 * Derive 5-axis Palate DNA scores for `PalateRadar`.
 * Uses live `tasteGraph.elementalAffinities` when populated; otherwise derives
 * deterministic culinary scores from `historicalDiet` and `dominantElement`.
 */
export function deriveAgentPalateValues(params: {
  agent: CraftedAgentProfile;
  dominantElement: Element;
  tasteGraph?: TasteGraphData;
}): PalateRadarValues {
  const { agent, dominantElement, tasteGraph } = params;
  const affinities = tasteGraph?.elementalAffinities;
  if (affinities) {
    const sum =
      (affinities.Fire ?? 0) +
      (affinities.Water ?? 0) +
      (affinities.Earth ?? 0) +
      (affinities.Air ?? 0);
    if (sum > 0) {
      return {
        spicy: clampScore((affinities.Fire ?? 0.3) * 0.9 + 0.2),
        sweet: clampScore((affinities.Air ?? 0.3) * 0.9 + 0.2),
        umami: clampScore((affinities.Earth ?? 0.3) * 0.95 + 0.22),
        acidic: clampScore((affinities.Water ?? 0.3) * 0.9 + 0.2),
        bitter: clampScore((affinities.Earth ?? 0.3) * 0.78 + 0.18),
      };
    }
  }
  return computeDietPalateValues(agent, dominantElement);
}

/** Derive structured dietary protocol badges from an agent's slug and diet record. */
export function deriveAgentDietaryProtocol(
  slug: string,
  diet?: HistoricalDiet,
): { protocols: DietaryProtocolBadge[]; avoidedFoods: string[] } {
  const avoidedFoods = (diet?.avoidedFoods ?? []).filter(
    (item) => typeof item === "string" && item.trim().length > 0,
  );
  const avoidedLower = avoidedFoods.join(" | ").toLowerCase();
  const philosophyLower = (diet?.dietaryPhilosophy ?? "").toLowerCase();
  const protocols: DietaryProtocolBadge[] = [];
  const lowerSlug = slug.trim().toLowerCase();
  const baseSlug = normalizeHistoricalAgentSlug(lowerSlug);
  const isVegetarian =
    VEGETARIAN_SLUGS.has(lowerSlug) ||
    VEGETARIAN_SLUGS.has(baseSlug) ||
    ["vegetarian", "excess meat", "heavy meats", "meat from animals"].some((h) => avoidedLower.includes(h)) ||
    philosophyLower.includes("lifelong vegetarian") ||
    philosophyLower.includes("tomb for animals");

  if (isVegetarian) protocols.push({ label: "Vegetarian", modifier: "STRICT", tone: "strict" });
  if (!isVegetarian && (PORK_FREE_SLUGS.has(lowerSlug) || PORK_FREE_SLUGS.has(baseSlug) || avoidedLower.includes("pork"))) {
    protocols.push({ label: "Pork-Free", modifier: "STRICT", tone: "strict" });
  }
  if (["garlic", "onion", "strong-smelling"].some((h) => avoidedLower.includes(h))) {
    protocols.push({ label: "Allium-Free", modifier: "AVOIDED", tone: "avoid" });
  }
  if (["alcohol", "intoxication", "drunken"].some((h) => avoidedLower.includes(h))) {
    protocols.push({ label: "Alcohol-Free", modifier: "STRICT", tone: "strict" });
  }
  if (["refined sugar", "excess sugar", "sweets and pastries"].some((h) => avoidedLower.includes(h))) {
    protocols.push({ label: "Low Refined Sugar", modifier: "AVOIDED", tone: "avoid" });
  }
  if (protocols.length === 0) {
    protocols.push({ label: diet?.culturalCuisine ? `${diet.culturalCuisine} Whole-Food` : "Seasonal Balance", modifier: "MODERATION", tone: "balanced" });
  }
  return { protocols, avoidedFoods };
}

/** Derive favored cooking techniques, cuisines, and a readable eating-style summary. */
export function deriveAgentCookingAffinities(
  agent: CraftedAgentProfile,
  dominantElement: Element,
  tasteGraph?: TasteGraphData,
): CookingAffinitiesSummary {
  const cuisinesSet = new Set<string>();
  if (agent.historicalDiet?.culturalCuisine?.trim()) {
    cuisinesSet.add(agent.historicalDiet.culturalCuisine.trim());
  }
  for (const c of tasteGraph?.cuisines ?? []) {
    if (c.name.trim()) cuisinesSet.add(c.name.trim());
  }
  const corpus = dietCorpusText(agent);
  const candidates: Array<readonly [RegExp, string]> = [
    [/\b(roast|hearth|oven|bake|pastry|bread)\b/, "Hearth Baking & Roasting"],
    [/\b(simmer|broth|soup|porridge|stew|boil)\b/, "Gentle Simmering"],
    [/\b(tea|tisane|infus|herb|spice)\b/, "Botanical Infusion"],
    [/\b(ferment|vinegar|yogurt|pickle|wine|cheese)\b/, "Slow Fermentation"],
    [/\b(grill|char|sear|flame)\b/, "Direct-Heat Searing"],
    [/\b(salad|fresh|raw|oil|fruit)\b/, "Fresh Cold Dressing"],
  ];
  const matched = candidates.filter(([p]) => p.test(corpus)).map(([, label]) => label);
  const defaultsByElement: Record<Element, string[]> = {
    Fire: ["Hearth Roasting", "Direct-Heat Searing", "Warm Spicing"],
    Water: ["Gentle Simmering", "Botanical Infusion", "Broth Reduction"],
    Earth: ["Slow Braising", "Stone-Griddle Baking", "Root Roasting"],
    Air: ["Fresh Cold Dressing", "Light Steaming", "Aromatic Tempering"],
  };
  const techniques = matched.length > 0 ? matched : defaultsByElement[dominantElement];
  const staples = (agent.historicalDiet?.staples ?? []).slice(0, 3);
  const rawCuisine = agent.historicalDiet?.culturalCuisine?.trim();
  const cuisineLabel = rawCuisine && rawCuisine.length > 0 ? rawCuisine : "classical";
  const diningStyle =
    staples.length > 0
      ? `Centers daily meals on ${cuisineLabel} traditions with staples like ${staples.join(", ").toLowerCase()}.`
      : `Favors balanced ${cuisineLabel} preparations aligned with ${dominantElement}-element pacing.`;
  return { cuisines: Array.from(cuisinesSet).slice(0, 5), techniques: techniques.slice(0, 4), diningStyle };
}

/** Build a `/recipes?search=...` link for any staple or favorite food tag. */
export function buildIngredientExploreHref(item: string): string {
  const cleaned = item
    .replace(/\([^)]*\)/g, " ")
    .split(",")[0]
    ?.replace(/\s+/g, " ")
    .trim();
  const term = cleaned && cleaned.length > 0 ? cleaned : item.trim();
  return `/recipes?search=${encodeURIComponent(term)}`;
}
