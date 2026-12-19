/**
 * Stage-aware guided next-ingredient recommender for the Pan Simulator.
 *
 * Stage 1 (`method`): user selects a cooking method to heat the pan.
 * Stage 2 (`fat`): cooking fats/mediums ranked by thermal smoke-point fitness
 *   and corpus co-occurrence with the active method.
 * Stage 3 (`aromatic`): classic aromatics ranked by conditional co-occurrence
 *   with the active method + fat.
 * Stage 4 (`build`): information-gain + cluster-branching ingredients drawn
 *   from the top reachable non-excluded catalog recipes.
 *
 * @file src/lib/cooking/simulator/recommender.ts
 */

import type {
  GuidedIngredientPrompt,
  PanSimulationState,
  ScoredRecipeMatch,
  SimulationStage,
  SimulatorCorpus,
  SimulatorIngredientSpec,
  SimulatorMethodSpec,
} from "./types";

const CURATED_FATS: readonly string[] = [
  "olive_oil",
  "unsalted_butter",
  "vegetable_oil",
  "peanut_oil",
  "sesame_oil",
  "ghee",
  "coconut_oil",
  "avocado_oil",
];

const CURATED_AROMATICS: readonly string[] = [
  "garlic",
  "shallot",
  "yellow_onion",
  "ginger",
  "scallion",
  "red_pepper_flakes",
  "celery",
  "leek",
  "lemongrass",
  "jalapeno",
];

export function determineSimulationStage(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
): { readonly stage: SimulationStage; readonly title: string; readonly subtitle: string } {
  if (!state.primaryMethodId) {
    return {
      stage: "method",
      title: "1. Heat the Vessel",
      subtitle: "Pick your primary cooking method first — you can swap it or chain techniques anytime.",
    };
  }
  const primary = corpus.methods.find((m) => m.id === state.primaryMethodId) ?? null;
  const hasFat = state.activeIngredients.some((item) => item.role === "fat");
  if (!state.fatSkipped && primary?.prefersFatStart && !hasFat) {
    return {
      stage: "fat",
      title: "2. Choose Your Fat or Medium",
      subtitle: `Ranked for ${primary.label} (${primary.mediumC} °C) by smoke point and recipe pairing.`,
    };
  }
  const hasAromatic = state.activeIngredients.some((item) => item.role === "aromatic");
  if (!hasAromatic) {
    return {
      stage: "aromatic",
      title: "3. Build the Aromatic Base",
      subtitle: "One-tap aromatics ordered by what cooks most naturally with your active technique and fat.",
    };
  }
  return {
    stage: "build",
    title: "4. Add Anchors, Sauces & Finishes",
    subtitle: "High-leverage ingredients that open distinct culinary forks across the 1,213-recipe catalog.",
  };
}

function fatReason(spec: SimulatorIngredientSpec, method: SimulatorMethodSpec | null): string {
  const sp = spec.smokePointC;
  if (!method || sp === null) return "Versatile cooking medium";
  if (sp < method.mediumC - 15) return `Lower smoke point (${sp} °C) — best blended or lower heat`;
  if (sp >= method.mediumC + 15) return `High-heat ready (${sp} °C smoke point)`;
  return `Suits ${method.label.toLowerCase()} (~${sp} °C smoke point)`;
}

function fatPrompts(
  corpus: SimulatorCorpus,
  method: SimulatorMethodSpec | null,
  rankedRecipes: readonly ScoredRecipeMatch[],
  blocked: ReadonlySet<string>,
): readonly GuidedIngredientPrompt[] {
  const ingById = new Map(corpus.ingredients.map((i) => [i.id, i]));
  const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));
  const freq = new Map<string, number>();

  for (const m of rankedRecipes.slice(0, 120)) {
    const r = recipeById.get(m.recipeId);
    if (!r) continue;
    for (const id of r.coreIngredientIds) {
      if (ingById.get(id)?.role === "fat") {
        freq.set(id, (freq.get(id) ?? 0) + m.methodAffinity);
      }
    }
  }

  const out: GuidedIngredientPrompt[] = [];
  for (const id of CURATED_FATS) {
    if (blocked.has(id)) continue;
    const spec = ingById.get(id);
    if (!spec) continue;
    const sp = spec.smokePointC ?? 190;
    const thermalDelta = method ? sp - method.mediumC : 20;
    const thermalFit = thermalDelta >= 0 ? 1.25 : Math.max(0.35, 1.0 + thermalDelta / 90);
    const score = ((freq.get(id) ?? 0.5) + 1.0) * thermalFit;
    out.push({
      ingredientId: spec.id,
      name: spec.name,
      slug: spec.slug,
      role: spec.role,
      score,
      reason: fatReason(spec, method),
      smokePointC: spec.smokePointC,
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

function aromaticPrompts(
  corpus: SimulatorCorpus,
  rankedRecipes: readonly ScoredRecipeMatch[],
  blocked: ReadonlySet<string>,
): readonly GuidedIngredientPrompt[] {
  const ingById = new Map(corpus.ingredients.map((i) => [i.id, i]));
  const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));
  const freq = new Map<string, number>();

  for (const m of rankedRecipes.slice(0, 80)) {
    const r = recipeById.get(m.recipeId);
    if (!r) continue;
    for (const id of r.coreIngredientIds) {
      if (ingById.get(id)?.role === "aromatic") {
        freq.set(id, (freq.get(id) ?? 0) + m.score);
      }
    }
  }

  const out: GuidedIngredientPrompt[] = [];
  for (const id of CURATED_AROMATICS) {
    if (blocked.has(id)) continue;
    const spec = ingById.get(id);
    if (!spec) continue;
    const co = freq.get(id) ?? 0;
    out.push({
      ingredientId: spec.id,
      name: spec.name,
      slug: spec.slug,
      role: spec.role,
      score: co + spec.docFreq * 0.002,
      reason: co > 1 ? "Common aromatic pairing for this pan" : "Classic aromatic foundation",
      smokePointC: null,
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

function buildStagePrompts(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
  rankedRecipes: readonly ScoredRecipeMatch[],
  blocked: ReadonlySet<string>,
): readonly GuidedIngredientPrompt[] {
  const ingById = new Map(corpus.ingredients.map((i) => [i.id, i]));
  const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));
  const excludedSet = new Set(state.excludedIngredientIds);
  const topPool = rankedRecipes
    .filter((m) => {
      const r = recipeById.get(m.recipeId);
      return r ? r.coreIngredientIds.every((id) => !excludedSet.has(id)) : false;
    })
    .slice(0, 30);

  const tally = new Map<string, { weight: number; count: number }>();
  for (const m of topPool) {
    for (const id of m.missingCoreIds) {
      if (blocked.has(id)) continue;
      const spec = ingById.get(id);
      if (!spec || spec.isZeroSignalStaple) continue;
      const prev = tally.get(id) ?? { weight: 0, count: 0 };
      tally.set(id, { weight: prev.weight + m.score, count: prev.count + 1 });
    }
  }

  const denom = Math.max(1, topPool.length);
  const prompts: GuidedIngredientPrompt[] = [];
  for (const [id, entry] of tally) {
    const spec = ingById.get(id);
    if (!spec) continue;
    const p = entry.count / denom;
    const entropyBonus = 4 * p * (1 - p);
    const score = entry.weight * (1 + 0.5 * entropyBonus);
    prompts.push({
      ingredientId: spec.id,
      name: spec.name,
      slug: spec.slug,
      role: spec.role,
      score,
      reason: `Branches ${entry.count} of top ${topPool.length} reachable dishes`,
      smokePointC: spec.smokePointC,
    });
  }
  return prompts.sort((a, b) => b.score - a.score).slice(0, 10);
}

export function recommendNextIngredients(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
  rankedRecipes: readonly ScoredRecipeMatch[],
): readonly GuidedIngredientPrompt[] {
  const stageInfo = determineSimulationStage(corpus, state);
  if (stageInfo.stage === "method") return [];

  const blocked = new Set<string>([
    ...state.activeIngredients.map((item) => item.ingredientId),
    ...state.excludedIngredientIds,
  ]);
  const primary = corpus.methods.find((m) => m.id === state.primaryMethodId) ?? null;

  if (stageInfo.stage === "fat") return fatPrompts(corpus, primary, rankedRecipes, blocked);
  if (stageInfo.stage === "aromatic") return aromaticPrompts(corpus, rankedRecipes, blocked);
  return buildStagePrompts(corpus, state, rankedRecipes, blocked);
}
