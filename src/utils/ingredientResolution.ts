/**
 * Shared free-text → catalog ingredient resolver.
 */

import { unifiedIngredients } from "@/data/unified/ingredients";
import type { UnifiedIngredient } from "@/data/unified/unifiedTypes";
import {
  analyzeSharedHead,
  coreTokens,
  normName,
  parseIngredientLine,
  type ParsedIngredientLine,
  singularizeWord,
  stripLeadingQuantity,
} from "./ingredientLineParser";
import { CULINARY_ALIASES, CULINARY_CUT_FALLBACK_ALIASES } from "./ingredientResolutionAliases";
import { BOTANICAL_PART_TAILS, TRANSFORMATIVE_HEADS } from "./ingredientResolutionData";

export {
  normName,
  parseIngredientLine,
  singularizeWord,
  stripLeadingQuantity,
  type ParsedIngredientLine,
};

interface TokenEntry {
  tokens: Set<string>;
  count: number;
  ingredient: UnifiedIngredient;
}

export interface ResolveIngredientOptions {
  /**
   * When true, cross-cut meat aliases whose fat density differs materially from
   * the generic cut fall back to the parent protein card. Keep false for macro/calorie aggregation.
   */
  allowCutFallback?: boolean;
}

let exactIndex: Map<string, UnifiedIngredient> | null = null;
let cutFallbackIndex: Map<string, UnifiedIngredient> | null = null;
let tokenIndex: TokenEntry[] | null = null;

function indexTermForIngredient(
  term: string,
  ingredient: UnifiedIngredient,
  exact: Map<string, UnifiedIngredient>,
  tokensOut: TokenEntry[],
): void {
  const norm = normName(term);
  if (!exact.has(norm)) exact.set(norm, ingredient);
  const singular = norm.split(" ").map(singularizeWord).join(" ");
  if (!exact.has(singular)) exact.set(singular, ingredient);
  const tokens = new Set(coreTokens(term));
  if (tokens.size > 0) tokensOut.push({ tokens, count: tokens.size, ingredient });
}

function registerAliasMap(
  aliasMap: Readonly<Record<string, string>>,
  targetMap: Map<string, UnifiedIngredient>,
  canonicalMap: ReadonlyMap<string, UnifiedIngredient>,
): void {
  for (const [alias, targetName] of Object.entries(aliasMap)) {
    const normTarget = normName(targetName);
    const targetIng =
      unifiedIngredients[targetName] ??
      canonicalMap.get(normTarget) ??
      canonicalMap.get(normTarget.split(" ").map(singularizeWord).join(" "));
    if (!targetIng) continue;
    const normAlias = normName(alias);
    if (!targetMap.has(normAlias)) targetMap.set(normAlias, targetIng);
    const singAlias = normAlias.split(" ").map(singularizeWord).join(" ");
    if (!targetMap.has(singAlias)) targetMap.set(singAlias, targetIng);
  }
}

function buildIndex(): void {
  exactIndex = new Map();
  cutFallbackIndex = new Map();
  tokenIndex = [];
  for (const ingredient of Object.values(unifiedIngredients)) {
    if (typeof ingredient.name === "string" && ingredient.name) {
      indexTermForIngredient(ingredient.name, ingredient, exactIndex, tokenIndex);
    }
    const aliases = "aliases" in ingredient ? ingredient.aliases : undefined;
    if (!Array.isArray(aliases)) continue;
    for (const alias of aliases) {
      if (typeof alias === "string" && alias) indexTermForIngredient(alias, ingredient, exactIndex, tokenIndex);
    }
  }
  registerAliasMap(CULINARY_ALIASES, exactIndex, exactIndex);
  registerAliasMap(CULINARY_CUT_FALLBACK_ALIASES, cutFallbackIndex, exactIndex);
  tokenIndex.sort((a, b) =>
    a.count !== b.count ? a.count - b.count : a.ingredient.name.localeCompare(b.ingredient.name),
  );
}

function resolveTokens(
  tokens: string[],
  idx: ReadonlyMap<string, UnifiedIngredient>,
  entries: readonly TokenEntry[],
  cutIdx?: ReadonlyMap<string, UnifiedIngredient>,
): UnifiedIngredient | undefined {
  if (tokens.length === 0) return undefined;
  const joined = tokens.join(" ");
  const cleanedHit = idx.get(joined) ?? cutIdx?.get(joined);
  if (cleanedHit) return cleanedHit;

  const query = new Set(tokens);
  const subsetEntry = entries.find((entry) => tokens.every((t) => entry.tokens.has(t)) && query.size > 0);
  if (subsetEntry) return subsetEntry.ingredient;

  if (tokens.length < 2) return undefined;
  const tail = tokens[tokens.length - 1];
  if (tail && BOTANICAL_PART_TAILS.has(tail) && !TRANSFORMATIVE_HEADS.has(tail)) {
    const stemHit = resolveTokens(tokens.slice(0, -1), idx, entries, cutIdx);
    if (stemHit) return stemHit;
  }
  const [lead] = tokens;
  if (lead && BOTANICAL_PART_TAILS.has(lead)) {
    return resolveTokens(tokens.slice(1), idx, entries, cutIdx);
  }
  return undefined;
}

function ensureIndexes(): {
  idx: ReadonlyMap<string, UnifiedIngredient>;
  cutMap: ReadonlyMap<string, UnifiedIngredient>;
  entries: readonly TokenEntry[];
} {
  if (!exactIndex || !tokenIndex || !cutFallbackIndex) buildIndex();
  return {
    idx: exactIndex ?? new Map<string, UnifiedIngredient>(),
    cutMap: cutFallbackIndex ?? new Map<string, UnifiedIngredient>(),
    entries: tokenIndex ?? [],
  };
}

function lookupDirectOrStripped(
  name: string,
  idx: ReadonlyMap<string, UnifiedIngredient>,
  cutIdx?: ReadonlyMap<string, UnifiedIngredient>,
): UnifiedIngredient | undefined {
  const rawNorm = normName(name);
  if (!rawNorm) return undefined;
  const rawAlias = CULINARY_ALIASES[rawNorm];
  const aliasedRaw = rawAlias ? normName(rawAlias) : rawNorm;
  const exact = idx.get(aliasedRaw) ?? idx.get(rawNorm) ?? cutIdx?.get(rawNorm);
  if (exact) return exact;

  const preComma = name.includes(",") && !/,\s*or\b/i.test(name) ? (name.split(",")[0] ?? name) : name;
  const strippedNorm = normName(stripLeadingQuantity(preComma));
  if (strippedNorm && strippedNorm !== rawNorm) {
    return idx.get(strippedNorm) ?? cutIdx?.get(strippedNorm);
  }
  return undefined;
}

function resolveSharedReadings(
  name: string,
  idx: ReadonlyMap<string, UnifiedIngredient>,
  entries: readonly TokenEntry[],
  cutIdx?: ReadonlyMap<string, UnifiedIngredient>,
): { match?: UnifiedIngredient; abort: boolean } {
  const shared = analyzeSharedHead(name);
  for (const reading of shared.readings) {
    const rNorm = normName(reading);
    const direct = idx.get(rNorm) ?? cutIdx?.get(rNorm);
    if (direct) return { match: direct, abort: false };
    const hit = resolveTokens(coreTokens(reading), idx, entries, cutIdx);
    if (hit) return { match: hit, abort: false };
  }
  return { abort: shared.hasTransformativeSharedHead && shared.readings.length > 0 };
}

/**
 * Resolve a free-text ingredient name or recipe line to a catalog ingredient.
 */
export function resolveIngredientByName(
  name: string | undefined | null,
  options?: ResolveIngredientOptions,
): UnifiedIngredient | undefined {
  if (!name || typeof name !== "string") return undefined;
  const { idx, cutMap, entries } = ensureIndexes();
  const cutIdx = options?.allowCutFallback ? cutMap : undefined;

  const direct = lookupDirectOrStripped(name, idx, cutIdx);
  if (direct) return direct;

  const shared = resolveSharedReadings(name, idx, entries, cutIdx);
  if (shared.match) return shared.match;
  if (shared.abort) return undefined;

  const tokenHit = resolveTokens(coreTokens(name), idx, entries, cutIdx);
  if (tokenHit) return tokenHit;

  for (const pm of name.matchAll(/\(([^)]+)\)/g)) {
    const inner = pm[1]?.trim();
    if (inner && inner !== name) {
      const innerHit = resolveIngredientByName(inner, options);
      if (innerHit) return innerHit;
    }
  }
  const [firstSegment] = name.split(/\s+and\s+/i);
  if (firstSegment?.trim() && firstSegment !== name) {
    return resolveIngredientByName(firstSegment, options);
  }
  return undefined;
}

/** Test-only hook: drop memoized indexes so a fresh catalog is reindexed. */
export function __resetIngredientResolutionIndex(): void {
  exactIndex = null;
  cutFallbackIndex = null;
  tokenIndex = null;
}
