/**
 * Maximal Marginal Relevance (MMR) Ingredient Diversification
 *
 * Ensures cross-category balance when browsing all categories and prevents
 * near-duplicate food-family variants from crowding single-category top shelves.
 */

import { findCategoryDefinition, ingredientFamilySignature } from "./ingredientTaxonomy";

export interface DiversifyOptions {
  /** Selected category ID, or null when showing cross-category recommendations. */
  selectedCategory?: string | null;
  /** Number of top slots where strict diversity is enforced (defaults to 28). */
  topWindow?: number;
}

interface DiversifyCounts {
  categoryCounts: Map<string, number>;
  subcategoryCounts: Map<string, number>;
  familyCounts: Map<string, number>;
  elementCounts: Map<string, number>;
}

interface DiversifiableCandidate {
  name: string;
  category?: string;
  subcategory?: string;
  compatibilityScore: number;
  dominantElement?: string;
}

function candidateUtility(
  candidate: DiversifiableCandidate,
  isSingleCategory: boolean,
  counts: DiversifyCounts,
): number {
  const catId = findCategoryDefinition(candidate.category).id;
  const subId = (candidate.subcategory ?? "").toLowerCase();
  const fam = ingredientFamilySignature(candidate.name);
  const elem = candidate.dominantElement ?? "Earth";

  const catSeen = counts.categoryCounts.get(catId) ?? 0;
  const subSeen = subId ? (counts.subcategoryCounts.get(subId) ?? 0) : 0;
  const famSeen = counts.familyCounts.get(fam) ?? 0;
  const elemSeen = counts.elementCounts.get(elem) ?? 0;

  let penalty = famSeen * 0.22 + elemSeen * 0.015;
  if (!isSingleCategory) penalty += catSeen * 0.14;
  else if (subId) penalty += subSeen * 0.08;

  return candidate.compatibilityScore - penalty;
}

function recordSelection(chosen: DiversifiableCandidate, counts: DiversifyCounts): void {
  const catId = findCategoryDefinition(chosen.category).id;
  const subId = (chosen.subcategory ?? "").toLowerCase();
  const fam = ingredientFamilySignature(chosen.name);
  const elem = chosen.dominantElement ?? "Earth";

  counts.categoryCounts.set(catId, (counts.categoryCounts.get(catId) ?? 0) + 1);
  if (subId) counts.subcategoryCounts.set(subId, (counts.subcategoryCounts.get(subId) ?? 0) + 1);
  counts.familyCounts.set(fam, (counts.familyCounts.get(fam) ?? 0) + 1);
  counts.elementCounts.set(elem, (counts.elementCounts.get(elem) ?? 0) + 1);
}

function pickBestCandidateIndex<T extends DiversifiableCandidate>(
  pool: readonly T[],
  usedIndices: ReadonlySet<number>,
  isSingleCategory: boolean,
  counts: DiversifyCounts,
): number {
  let bestIdx = -1;
  let bestUtility = -Infinity;
  for (let i = 0; i < pool.length; i++) {
    if (usedIndices.has(i)) continue;
    const candidate = pool[i];
    if (!candidate) continue;
    const utility = candidateUtility(candidate, isSingleCategory, counts);
    if (utility > bestUtility) {
      bestUtility = utility;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Reorder scored ingredients using MMR so the top window maintains strict
 * cross-category balance and intra-category family diversity.
 */
export function diversifyScoredIngredients<T extends DiversifiableCandidate>(
  sortedItems: readonly T[],
  options: DiversifyOptions = {},
): T[] {
  const topWindow = Math.min(sortedItems.length, options.topWindow ?? 28);
  if (topWindow <= 1) return [...sortedItems];

  const isSingleCategory = Boolean(options.selectedCategory);
  const poolSize = Math.min(sortedItems.length, Math.max(topWindow * 5, 90));
  const pool = sortedItems.slice(0, poolSize);
  const rest = sortedItems.slice(poolSize);

  const selected: T[] = [];
  const usedIndices = new Set<number>();
  const counts: DiversifyCounts = {
    categoryCounts: new Map<string, number>(),
    subcategoryCounts: new Map<string, number>(),
    familyCounts: new Map<string, number>(),
    elementCounts: new Map<string, number>(),
  };

  for (let slot = 0; slot < topWindow; slot++) {
    const bestIdx = pickBestCandidateIndex(pool, usedIndices, isSingleCategory, counts);
    if (bestIdx === -1) break;
    usedIndices.add(bestIdx);
    const chosen = pool[bestIdx];
    if (!chosen) break;
    selected.push(chosen);
    recordSelection(chosen, counts);
  }

  const unchosenFromPool = pool.filter((_, idx) => !usedIndices.has(idx));
  return [...selected, ...unchosenFromPool, ...rest];
}
