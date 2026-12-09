/**
 * Maximal Marginal Relevance (MMR) recipe diversification (`lambda = 0.78`).
 *
 * Ensures top matched recipe shelves showcase distinct primary proteins,
 * cooking methods, and flavor/elemental profiles rather than near-duplicates.
 */

import type { ElementalShareVector } from "./types";

export interface MmrRecipeCandidate {
  id: string;
  name: string;
  cuisine: string;
  overallScore: number;
  primaryProtein: string;
  cookingMethods: readonly string[];
  elemental: ElementalShareVector;
}

const PROTEIN_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: "shellfish", pattern: /\b(shrimp|prawns?|crab|lobster|clams?|mussels?|oysters?|scallops?|squid|octopus|calamari)\b/i },
  { label: "fish", pattern: /\b(salmon|tuna|cod|halibut|trout|mackerel|sardines?|anchov\w*|snapper|sea bass|tilapia|fish)\b/i },
  { label: "lamb", pattern: /\b(lamb|mutton|goat)\b/i },
  { label: "beef", pattern: /\b(beef|steak|brisket|sirloin|ribeye|veal|short rib)\b/i },
  { label: "pork", pattern: /\b(pork|bacon|ham|prosciutto|pancetta|sausage|chorizo|lardons)\b/i },
  { label: "chicken", pattern: /\b(chicken|turkey|duck|poultry)\b/i },
  { label: "tofu-soy", pattern: /\b(tofu|tempeh|edamame|seitan|soybeans?)\b/i },
  { label: "egg", pattern: /\b(eggs?|egg yolk|egg white|tamago)\b/i },
  { label: "legume", pattern: /\b(lentils?|chickpeas?|garbanzo|black beans?|kidney beans?|mung beans?|dal)\b/i },
  { label: "dairy-cheese", pattern: /\b(paneer|halloumi|feta|ricotta|mozzarella|cheese|yogurt)\b/i },
];

/** Classify a recipe's primary protein anchor for MMR diversity. */
export function classifyPrimaryProtein(
  ingredientNames: readonly string[],
  dishName: string,
): string {
  const combined = `${dishName} ${ingredientNames.join(" ")}`;
  for (const entry of PROTEIN_PATTERNS) {
    if (entry.pattern.test(combined)) return entry.label;
  }
  return "plant-produce";
}

function jaccard(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setA = new Set(a.map((x) => x.toLowerCase()));
  const setB = new Set(b.map((x) => x.toLowerCase()));
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function dishNameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function elementalProximity(
  a: ElementalShareVector,
  b: ElementalShareVector,
): number {
  const l1 =
    Math.abs(a.Fire - b.Fire) +
    Math.abs(a.Water - b.Water) +
    Math.abs(a.Earth - b.Earth) +
    Math.abs(a.Air - b.Air);
  return Math.max(0, 1 - l1 / 2);
}

function pairSimilarity(
  a: MmrRecipeCandidate,
  b: MmrRecipeCandidate,
  crossCuisine: boolean,
): number {
  const proteinSim = a.primaryProtein === b.primaryProtein ? 1 : 0;
  const methodSim = jaccard(a.cookingMethods, b.cookingMethods);
  const titleSim = jaccard(dishNameTokens(a.name), dishNameTokens(b.name));
  const elemSim = elementalProximity(a.elemental, b.elemental);

  const base =
    0.4 * proteinSim + 0.25 * methodSim + 0.2 * titleSim + 0.15 * elemSim;
  if (!crossCuisine) return base;
  const sameCuisine = a.cuisine === b.cuisine ? 1 : 0;
  return Math.min(1, 0.78 * base + 0.22 * sameCuisine);
}

/**
 * Rerank pre-sorted recipes with Maximal Marginal Relevance (`lambda = 0.78`).
 */
export function diversifyRecipesMmr<T extends MmrRecipeCandidate>(
  sorted: readonly T[],
  limit: number,
  lambda = 0.78,
  crossCuisine = false,
): T[] {
  if (limit <= 0 || sorted.length === 0) return [];
  const cap = Math.min(limit, sorted.length);
  const poolCap = Math.min(sorted.length, Math.max(cap * 6, 36));
  const pool = sorted.slice(0, poolCap);

  const [first] = pool;
  if (!first) return [];

  const selected: T[] = [first];
  const used = new Set<number>([0]);

  while (selected.length < cap) {
    let bestIdx = -1;
    let bestMmr = -Infinity;

    for (let i = 0; i < pool.length; i++) {
      if (used.has(i)) continue;
      const candidate = pool[i];
      if (!candidate) continue;

      let maxSim = 0;
      for (const chosen of selected) {
        const sim = pairSimilarity(candidate, chosen, crossCuisine);
        if (sim > maxSim) maxSim = sim;
      }

      const relevance = candidate.overallScore / 100;
      const mmr = lambda * relevance - (1 - lambda) * maxSim;
      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    const chosen = pool[bestIdx];
    if (!chosen) break;
    used.add(bestIdx);
    selected.push(chosen);
  }

  return selected;
}
