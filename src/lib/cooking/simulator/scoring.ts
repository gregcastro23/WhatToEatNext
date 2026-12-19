/**
 * Continuous recipe convergence scoring and MMR-diversified Dish Fork selection.
 *
 * @file src/lib/cooking/simulator/scoring.ts
 */

import { computeMethodAffinity, QUICK_SECONDARY_IDS } from "./methods";
import { ingredientMatchCredit, THICKENER_KEYS } from "./roleClassifier";
import type {
  BridgeIngredientChip,
  CulinaryRole,
  DishForkCard,
  PanSimulationState,
  ScoredRecipeMatch,
  SimulatorCorpus,
  SimulatorIngredientSpec,
  SimulatorMethodSpec,
  SimulatorRecipeSpec,
} from "./types";

const ARCHETYPE_WORDS: readonly string[] = [
  "spaghetti", "pasta", "noodle", "noodles", "soup", "stew", "salad", "tacos", "taco",
  "curry", "fried rice", "sandwich", "roll", "pizza", "stir fry", "burger", "risotto", "omelette",
];
const BINDER_SWEETENER_KEYS: ReadonlySet<string> = new Set([
  "granulated_sugar", "brown_sugar", "white_sugar", "sugar", "chicken_egg",
]);
const DIRECT_PAN_METHODS: ReadonlySet<string> = new Set([
  "saute", "stir_frying", "pan_sear", "frying", "grilling",
]);
const WET_VESSEL_METHODS: ReadonlySet<string> = new Set([
  "simmering", "boiling", "poaching", "steaming",
]);
const WET_OR_SKILLET_TOKENS: ReadonlySet<string> = new Set([
  "simmering", "boiling", "poaching", "steaming", "braising", "stewing",
  "pan_frying", "saute", "shallow_frying",
]);
const DOUGH_ANCHOR_KEYS: ReadonlySet<string> = new Set([
  "all_purpose_flour", "flour", "bread_flour", "cornmeal",
  "active_dry_yeast", "baking_powder", "baking_soda",
]);
const COLD_ONLY_TOKENS: ReadonlySet<string> = new Set([
  "raw", "chilling", "assembling", "mixing", "blending", "marinating",
  "pickling", "fermentation", "fermenting", "soaking", "whisking",
  "whipping", "layering", "folding",
]);
const COLD_DISH_NAME_RE = /\b(lassi|smoothie|lemonade|ice cream|sorbet|popsicle|mousse|panna cotta|parfait|tiramisu)\b/i;
const WET_OR_SAVORY_ROUX_RE = /\b(gravy|sauce|veloute|bechamel|mornay|espagnole|hollandaise|soup|chowder|stew|gumbo|curry|bisque|broth|braise|poached|steamed|boiled|dumplings?|bao|gnocchi|crab cakes?|fish cakes?|rice cakes?|cabbage rolls?|gratin|macaroni|lasagna|ziti|casserole|pot pie|shepherd|cottage pie|croque|moussaka|pastitsio|enchilada|tetrazzini|pudding)\b/i;
const DRY_BAKERY_PASTRY_RE = /\b(cookies?|shortbread|brownies?|blondies?|biscotti|macarons?|meringues?|challah|brioche|focaccia|ciabatta|baguette|sourdough|naan|pita|flatbread|cornbread|bread|loaf|biscuits?|croissants?|muffins?|scones?|cupcakes?|shortcake|cheesecake|cakes?|tarts?|pies?|galettes?|crust|dough|cinnamon rolls?|dinner rolls?|sticky buns?|pizza|rugelach|tuiles?|genoise|waffles?|pancakes?|crepes?|crackers?)\b/i;
const COVERAGE_PRIOR_WEIGHT = 4.5;

const roleWeight = (role: CulinaryRole): number => (role === "fat" ? 0.65 : role === "aromatic" ? 0.9 : 1.0);
const dishCompletenessBonus = (recipe: SimulatorRecipeSpec): number => (!recipe.isComponent && recipe.cuisine !== "Global" ? 0.035 : 0);
const titleTokens = (text: string): string[] => text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4);

function isEligibleComponent(recipe: SimulatorRecipeSpec, primaryMethodId: string | null, rawCoverage: number): boolean {
  if (!recipe.isComponent) return true;
  if (primaryMethodId === "simmering" && recipe.componentKind === "sauce") return true;
  return rawCoverage >= 0.5;
}

function requiresUnstartedDough(recipe: SimulatorRecipeSpec, hasDoughAnchor: boolean): boolean {
  if (hasDoughAnchor) return false;
  if (recipe.coreIngredientIds.includes("active_dry_yeast") || recipe.methodTokens.includes("kneading")) return true;
  const hasLeavener = recipe.coreIngredientIds.includes("baking_powder") || recipe.coreIngredientIds.includes("baking_soda");
  const hasFlour = recipe.coreIngredientIds.some((id) => id === "all_purpose_flour" || id === "flour" || id === "cornmeal");
  return hasLeavener && hasFlour;
}

const isColdOnlyRecipe = (recipe: SimulatorRecipeSpec): boolean =>
  COLD_DISH_NAME_RE.test(recipe.name) ||
  (recipe.methodTokens.length > 0 && recipe.methodTokens.every((t) => COLD_ONLY_TOKENS.has(t)));

function isDryPastryForWetVessel(recipe: SimulatorRecipeSpec): boolean {
  const folded = recipe.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (WET_OR_SAVORY_ROUX_RE.test(folded)) return false;
  if (recipe.componentKind === "dough_crust" || DRY_BAKERY_PASTRY_RE.test(folded)) return true;
  const effectiveTokens = recipe.cuisine === "Global" && recipe.methodTokens.includes("baking")
    ? recipe.methodTokens.filter((t) => t !== "steaming" && t !== "simmering" && t !== "raw")
    : recipe.methodTokens;
  const hasWetOrSkillet = effectiveTokens.some((t) => WET_OR_SKILLET_TOKENS.has(t));
  const hasBakeOrKnead = effectiveTokens.some((t) => t === "baking" || t === "kneading");
  const hasFlour = recipe.coreIngredientIds.some((id) => id === "all_purpose_flour" || id === "flour" || id === "bread_flour" || id === "cornmeal");
  const hasLeavener = recipe.coreIngredientIds.some((id) => id === "active_dry_yeast" || id === "baking_powder" || id === "baking_soda");
  return !hasWetOrSkillet && hasFlour && (hasBakeOrKnead || hasLeavener);
}

function bestCredit(activeIds: readonly string[], recipeIngId: string): { readonly credit: number; readonly activeId: string | null } {
  let best = 0;
  let activeId: string | null = null;
  for (const id of activeIds) {
    const c = ingredientMatchCredit(id, recipeIngId);
    if (c > best) { best = c; activeId = id; }
  }
  return { credit: best, activeId };
}

function panUtil(activeIds: readonly string[], used: ReadonlySet<string>, ingById: ReadonlyMap<string, SimulatorIngredientSpec>): number {
  let total = 0;
  let matched = 0;
  for (const id of activeIds) {
    const spec = ingById.get(id);
    const w = Math.max(0.25, spec?.idf ?? 1.0) * roleWeight(spec?.role ?? "anchor");
    total += w;
    if (used.has(id)) matched += w;
  }
  return total > 0 ? matched / total : 1.0;
}

function computeOverlapStats(
  recipe: SimulatorRecipeSpec,
  activeIds: readonly string[],
  ingById: ReadonlyMap<string, SimulatorIngredientSpec>,
): { readonly rawCoverage: number; readonly smoothedCoverage: number; readonly panUtilization: number; readonly matchedIds: readonly string[]; readonly missingCoreIds: readonly string[]; readonly headlineAnchorHit: boolean } {
  let totalW = 0; let matchedW = 0; let headlineAnchorHit = false;
  const matched = new Set<string>(); const used = new Set<string>(); const missingCoreIds: string[] = [];
  const headlineSet = new Set(recipe.headlineIngredientIds);

  for (const rId of recipe.coreIngredientIds) {
    const spec = ingById.get(rId);
    const w = Math.max(0.25, spec?.idf ?? 1.0) * roleWeight(spec?.role ?? "anchor") * (headlineSet.has(rId) ? 1.3 : 1.0);
    totalW += w;
    const hit = bestCredit(activeIds, rId);
    if (hit.credit > 0 && hit.activeId) {
      matchedW += w * hit.credit; matched.add(rId); used.add(hit.activeId);
      if (headlineSet.has(rId) && ingById.get(hit.activeId)?.role === "anchor") headlineAnchorHit = true;
    } else missingCoreIds.push(rId);
  }
  return {
    rawCoverage: totalW > 0 ? matchedW / totalW : 0,
    smoothedCoverage: totalW + COVERAGE_PRIOR_WEIGHT > 0 ? matchedW / (totalW + COVERAGE_PRIOR_WEIGHT) : 0,
    panUtilization: panUtil(activeIds, used, ingById), matchedIds: [...matched], missingCoreIds, headlineAnchorHit,
  };
}

function exclusionMultiplier(recipe: SimulatorRecipeSpec, excludedSet: ReadonlySet<string>): number {
  if (excludedSet.size === 0) return 1.0;
  let hits = 0;
  const headlineSet = new Set(recipe.headlineIngredientIds);
  for (const id of recipe.coreIngredientIds) {
    if (!excludedSet.has(id)) continue;
    if (headlineSet.has(id)) return 0.03;
    hits += 1;
  }
  return hits === 0 ? 1.0 : Math.pow(0.18, hits);
}

function contextPenalty(recipe: SimulatorRecipeSpec, primaryMethodId: string | null, rawCoverage: number, hasDoughAnchor: boolean): number {
  let mult = isEligibleComponent(recipe, primaryMethodId, rawCoverage) ? 1.0 : 0.84;
  if (primaryMethodId !== null && DIRECT_PAN_METHODS.has(primaryMethodId)) {
    if (requiresUnstartedDough(recipe, hasDoughAnchor)) mult *= 0.5;
    if (isColdOnlyRecipe(recipe)) mult *= 0.45;
  } else if (primaryMethodId !== null && WET_VESSEL_METHODS.has(primaryMethodId)) {
    if (isDryPastryForWetVessel(recipe)) mult *= 0.5;
    if (isColdOnlyRecipe(recipe)) mult *= 0.45;
  }
  return mult;
}

function activeMethods(corpus: SimulatorCorpus, state: PanSimulationState): { readonly primary: SimulatorMethodSpec | null; readonly secondary: readonly SimulatorMethodSpec[] } {
  const byId = new Map(corpus.methods.map((m) => [m.id, m]));
  return {
    primary: state.primaryMethodId ? (byId.get(state.primaryMethodId) ?? null) : null,
    secondary: state.secondaryMethodIds.map((id) => byId.get(id)).filter((m): m is SimulatorMethodSpec => m !== undefined),
  };
}

export function scoreRecipesForPan(corpus: SimulatorCorpus, state: PanSimulationState): readonly ScoredRecipeMatch[] {
  const ingById = new Map(corpus.ingredients.map((item) => [item.id, item]));
  const activeIds = state.activeIngredients.map((i) => i.ingredientId).filter((id) => !(ingById.get(id)?.isZeroSignalStaple ?? false));
  const hasDoughAnchor = activeIds.some((id) => DOUGH_ANCHOR_KEYS.has(id));
  const excludedSet = new Set(state.excludedIngredientIds);
  const { primary, secondary } = activeMethods(corpus, state);

  return corpus.recipes.map((recipe): ScoredRecipeMatch => {
    const ov = computeOverlapStats(recipe, activeIds, ingById);
    const mi = computeMethodAffinity(primary, secondary, recipe.methodTokens, corpus.methods);
    const comp = 1 / (1 + 0.14 * ov.missingCoreIds.length);
    const base = activeIds.length === 0 ? 0.55 * mi.affinity + 0.45 * comp : 0.4 * ov.panUtilization + 0.26 * ov.smoothedCoverage + 0.16 * comp + 0.18 * mi.affinity;
    const raw = base + dishCompletenessBonus(recipe) + (ov.headlineAnchorHit ? 0.08 : 0);
    const mult = exclusionMultiplier(recipe, excludedSet) * contextPenalty(recipe, state.primaryMethodId, ov.rawCoverage, hasDoughAnchor);
    return {
      recipeId: recipe.id, name: recipe.name, cuisine: recipe.cuisine, score: Math.min(1, Math.max(0, raw * mult)),
      panUtilization: ov.panUtilization, recipeCoverage: ov.rawCoverage, methodAffinity: mi.affinity, methodBadge: mi.badge,
      matchedIngredientIds: ov.matchedIds, missingCoreIds: ov.missingCoreIds, totalMinutes: recipe.totalMinutes, caloriesPerServing: recipe.caloriesPerServing,
    };
  }).sort((a, b) => b.score - a.score || a.missingCoreIds.length - b.missingCoreIds.length || a.name.localeCompare(b.name));
}

function unmatchedTitleTokensFor(match: ScoredRecipeMatch, ingById: ReadonlyMap<string, SimulatorIngredientSpec>): ReadonlySet<string> {
  const covered = new Set<string>();
  for (const id of match.matchedIngredientIds) for (const tok of titleTokens(ingById.get(id)?.name ?? id)) covered.add(tok);
  return new Set(titleTokens(match.name).filter((tok) => !covered.has(tok)));
}

const sharesUnmatchedTitle = (name: string, unmatchedTitle: ReadonlySet<string>): boolean =>
  unmatchedTitle.size > 0 && titleTokens(name).some((tok) => unmatchedTitle.has(tok) || [...unmatchedTitle].some((u) => tok.startsWith(u) || u.startsWith(tok)));

function bridgePriority(id: string, unmatchedTitle: ReadonlySet<string>, ingById: ReadonlyMap<string, SimulatorIngredientSpec>): number {
  const spec = ingById.get(id);
  const role = spec?.role ?? "anchor";
  const matchesUnmatched = sharesUnmatchedTitle(spec?.name ?? id, unmatchedTitle);
  const roleRank = role === "anchor" ? 3.2 : role === "liquid_sauce" ? 2.8 : role === "herb_spice_finish" ? 2.5 : role === "fat" ? 1.1 : 2.0;
  const helperPenalty = (THICKENER_KEYS.has(id) ? -3.0 : 0) + (BINDER_SWEETENER_KEYS.has(id) && !matchesUnmatched ? -1.5 : 0);
  return (matchesUnmatched ? 10 : 0) + roleRank + helperPenalty + Math.min(4.0, spec?.idf ?? 1.5) * 0.65 + Math.min(1.5, Math.log1p(spec?.docFreq ?? 1) * 0.25);
}

function topBridgeChips(match: ScoredRecipeMatch, ingById: ReadonlyMap<string, SimulatorIngredientSpec>): readonly BridgeIngredientChip[] {
  const unmatchedTitle = unmatchedTitleTokensFor(match, ingById);
  return [...match.missingCoreIds]
    .sort((a, b) => bridgePriority(b, unmatchedTitle, ingById) - bridgePriority(a, unmatchedTitle, ingById))
    .slice(0, 3)
    .map((id) => ({ ingredientId: id, name: ingById.get(id)?.name ?? id, role: ingById.get(id)?.role ?? "anchor" }));
}

function jaccard(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let shared = 0;
  for (const item of a) if (b.has(item)) shared += 1;
  return a.size + b.size - shared > 0 ? shared / (a.size + b.size - shared) : 0;
}

function forkSimilarity(a: DishForkCard, b: DishForkCard): number {
  const bA = new Set(a.bridgeIngredients.map((c) => c.ingredientId));
  const bB = new Set(b.bridgeIngredients.map((c) => c.ingredientId));
  const archA = new Set(ARCHETYPE_WORDS.filter((w) => a.name.toLowerCase().includes(w)));
  const archB = new Set(ARCHETYPE_WORDS.filter((w) => b.name.toLowerCase().includes(w)));
  return 0.5 * jaccard(bA, bB) + 0.3 * jaccard(archA, archB) + 0.2 * (a.cuisine.toLowerCase() === b.cuisine.toLowerCase() ? 0.4 : 0);
}

function suggestSecondary(corpus: SimulatorCorpus, state: PanSimulationState, recipe: SimulatorRecipeSpec): { readonly id: string | null; readonly label: string | null } {
  const active = new Set([state.primaryMethodId ?? "", ...state.secondaryMethodIds]);
  for (const secId of QUICK_SECONDARY_IDS) {
    if (active.has(secId)) continue;
    const method = corpus.methods.find((m) => m.id === secId);
    if (method?.recipeMethodTokens.some((tok) => recipe.methodTokens.includes(tok))) return { id: method.id, label: method.label };
  }
  return { id: null, label: null };
}

function mmrSelect(candidates: readonly DishForkCard[], limit: number): readonly DishForkCard[] {
  const selected: DishForkCard[] = [];
  const remaining = [...candidates];
  while (selected.length < limit && remaining.length > 0) {
    let bestIdx = 0; let bestMmr = -Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const cand = remaining[i];
      if (!cand) continue;
      let maxSim = 0;
      for (const picked of selected) maxSim = Math.max(maxSim, forkSimilarity(cand, picked));
      const mmr = 0.72 * cand.score - 0.28 * maxSim;
      if (mmr > bestMmr) { bestMmr = mmr; bestIdx = i; }
    }
    const [winner] = remaining.splice(bestIdx, 1);
    if (winner) selected.push(winner);
  }
  return selected;
}

export function selectDishForks(corpus: SimulatorCorpus, state: PanSimulationState, rankedRecipes: readonly ScoredRecipeMatch[], limit = 6): readonly DishForkCard[] {
  const excludedSet = new Set(state.excludedIngredientIds);
  const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));
  const ingById = new Map(corpus.ingredients.map((i) => [i.id, i]));
  const activeIds = state.activeIngredients.map((i) => i.ingredientId).filter((id) => !(ingById.get(id)?.isZeroSignalStaple ?? false));
  const hasDoughAnchor = activeIds.some((id) => DOUGH_ANCHOR_KEYS.has(id));
  const isClean = (m: ScoredRecipeMatch): boolean => {
    const r = recipeById.get(m.recipeId);
    return Boolean(r && m.missingCoreIds.length > 0 && r.coreIngredientIds.every((id) => !excludedSet.has(id)));
  };
  const isForkEligible = (m: ScoredRecipeMatch): boolean => {
    const r = recipeById.get(m.recipeId);
    if (!r || !isClean(m) || !isEligibleComponent(r, state.primaryMethodId, m.recipeCoverage)) return false;
    const mid = state.primaryMethodId;
    if (mid !== null && DIRECT_PAN_METHODS.has(mid) && (requiresUnstartedDough(r, hasDoughAnchor) || isColdOnlyRecipe(r))) return false;
    if (mid !== null && WET_VESSEL_METHODS.has(mid) && (isDryPastryForWetVessel(r) || isColdOnlyRecipe(r))) return false;
    return true;
  };
  let pool = rankedRecipes.filter((m) => isForkEligible(m) && (activeIds.length === 0 || m.matchedIngredientIds.length >= 1));
  if (pool.length < limit) pool = rankedRecipes.filter(isClean);

  const candidates = pool.slice(0, 45).flatMap((match): DishForkCard[] => {
    const recipe = recipeById.get(match.recipeId);
    if (!recipe) return [];
    const bridgeIngredients = topBridgeChips(match, ingById);
    const sec = suggestSecondary(corpus, state, recipe);
    return [{
      recipeId: match.recipeId, name: match.name, cuisine: match.cuisine, score: match.score, methodBadge: match.methodBadge,
      bridgeIngredients, suggestedSecondaryMethodId: sec.id, suggestedSecondaryMethodLabel: sec.label,
      remainingMissingCount: Math.max(0, match.missingCoreIds.length - bridgeIngredients.length),
      panUtilizationPct: Math.round(match.panUtilization * 100), totalMinutes: match.totalMinutes,
    }];
  });
  return mmrSelect(candidates, limit);
}
