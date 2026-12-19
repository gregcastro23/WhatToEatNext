/** @jest-environment node */

import { getServerRecipes } from "@/actions/recipes";
import { buildSimulatorCorpus } from "../corpusBuilder";
import { evaluatePanSimulation } from "../evaluate";
import { createInitialPanState, reducePanState } from "../reducer";
import type { PanSimulationState, PanTelemetry, SimulatorCorpus } from "../types";

let corpus: SimulatorCorpus;

beforeAll(async () => {
  const recipes = await getServerRecipes();
  corpus = buildSimulatorCorpus(recipes);
}, 120_000);

function assertFiniteTelemetry(t: PanTelemetry): void {
  const nums: readonly number[] = [
    t.effectiveMediumC,
    t.effectiveMediumF,
    t.totalGrams,
    t.estimatedServings,
    t.nutritionTotal.calories,
    t.nutritionTotal.protein,
    t.nutritionTotal.carbs,
    t.nutritionTotal.fat,
    t.nutritionTotal.fiber,
    t.nutritionPerServing.calories,
    t.nutritionPerServing.protein,
    t.nutritionPerServing.carbs,
    t.nutritionPerServing.fat,
    t.nutritionPerServing.fiber,
    t.elemental.Fire,
    t.elemental.Water,
    t.elemental.Earth,
    t.elemental.Air,
    t.esms.Spirit,
    t.esms.Essence,
    t.esms.Matter,
    t.esms.Substance,
    t.thermodynamics.heat,
    t.thermodynamics.entropy,
    t.thermodynamics.reactivity,
    t.thermodynamics.gregsEnergy,
    t.thermodynamics.kalchm,
    t.thermodynamics.monica,
  ];
  for (const val of nums) {
    expect(Number.isFinite(val)).toBe(true);
  }
  const elSum = t.elemental.Fire + t.elemental.Water + t.elemental.Earth + t.elemental.Air;
  expect(Math.abs(elSum - 1)).toBeLessThan(1e-6);
}

function panWith(method: string, ingredients: readonly string[]): PanSimulationState {
  return createInitialPanState(corpus, { method, ingredients });
}

describe("Guided Pan Simulator Engine (real 1,213-recipe corpus)", () => {
  it("indexes all 1,213 recipes, hides internal archive codes, and populates every culinary role", () => {
    expect(corpus.totalRecipes).toBe(1213);
    expect(corpus.recipes.some((r) => /hsca/i.test(r.cuisine))).toBe(false);
    const roles = new Set(corpus.ingredients.map((item) => item.role));
    expect(roles.has("fat")).toBe(true);
    expect(roles.has("aromatic")).toBe(true);
    expect(roles.has("anchor")).toBe(true);
    expect(roles.has("liquid_sauce")).toBe(true);
    expect(roles.has("herb_spice_finish")).toBe(true);
  });

  it("preserves ingredients across primary method swaps and secondary technique toggles", () => {
    let state = panWith("saute", ["olive_oil", "garlic", "shrimp"]);
    for (const nextMethod of ["stir_frying", "roasting", "simmering"]) {
      state = reducePanState(corpus, state, { type: "SET_PRIMARY_METHOD", methodId: nextMethod });
      expect(state.primaryMethodId).toBe(nextMethod);
      expect(state.activeIngredients.map((i) => i.ingredientId)).toEqual(["olive_oil", "garlic", "shrimp"]);
      const ev = evaluatePanSimulation(corpus, state);
      expect(ev.closestRecipes.length).toBeGreaterThan(0);
      expect(ev.forks.length).toBeGreaterThanOrEqual(4);
    }

    state = reducePanState(corpus, state, { type: "TOGGLE_SECONDARY_METHOD", methodId: "boiling" });
    expect(state.secondaryMethodIds).toContain("boiling");
    state = reducePanState(corpus, state, { type: "REMOVE_SECONDARY_METHOD", methodId: "boiling" });
    expect(state.secondaryMethodIds).not.toContain("boiling");
  });

  it("guides stage progression from fat to aromatics conditioned on method and fat", () => {
    const sauteEmpty = evaluatePanSimulation(corpus, panWith("saute", []));
    expect(sauteEmpty.stage).toBe("fat");
    const sauteFatIds = sauteEmpty.prompts.map((p) => p.ingredientId);
    expect(sauteFatIds).toContain("olive_oil");
    expect(sauteFatIds).toContain("unsalted_butter");

    const wokEmpty = evaluatePanSimulation(corpus, panWith("stir_frying", []));
    expect(wokEmpty.stage).toBe("fat");
    const wokIds = wokEmpty.prompts.map((p) => p.ingredientId);
    const butterIdx = wokIds.indexOf("unsalted_butter");
    const topHighHeat = Math.min(
      ...["vegetable_oil", "peanut_oil", "ghee", "sesame_oil"]
        .map((id) => wokIds.indexOf(id))
        .filter((idx) => idx >= 0),
    );
    expect(topHighHeat).toBeGreaterThanOrEqual(0);
    if (butterIdx >= 0) expect(topHighHeat).toBeLessThan(butterIdx);

    const sauteFat = evaluatePanSimulation(corpus, panWith("saute", ["olive_oil"]));
    expect(sauteFat.stage).toBe("aromatic");
    const sauteAromatics = sauteFat.prompts.map((p) => p.ingredientId);
    expect(sauteAromatics).toContain("garlic");
    expect(sauteAromatics).toContain("shallot");

    const wokFat = evaluatePanSimulation(corpus, panWith("stir_frying", ["peanut_oil"]));
    expect(wokFat.stage).toBe("aromatic");
    const wokAromatics = wokFat.prompts.map((p) => p.ingredientId);
    expect(wokAromatics).toContain("garlic");
    expect(wokAromatics).toContain("ginger");
    expect(wokAromatics).toContain("scallion");
  });

  it("surfaces Spaghetti Aglio e Olio and Sesame Chicken in canonical fork scenarios", () => {
    const italian = evaluatePanSimulation(corpus, panWith("saute", ["olive_oil", "garlic"]));
    const italianNames = [...italian.forks.map((f) => f.name), ...italian.closestRecipes.slice(0, 12).map((r) => r.name)];
    expect(italianNames.some((name) => /aglio e olio/i.test(name))).toBe(true);
    const aglio = italian.forks.find((f) => /aglio e olio/i.test(f.name));
    if (aglio) {
      expect(aglio.bridgeIngredients.map((b) => b.ingredientId)).toContain("spaghetti");
    }

    const wok = evaluatePanSimulation(corpus, panWith("stir_frying", ["peanut_oil", "garlic", "ginger", "chicken"]));
    expect(wok.forks.some((f) => /hsca/i.test(f.cuisine))).toBe(false);
    expect(wok.closestRecipes.some((r) => /hsca/i.test(r.cuisine))).toBe(false);
    const sesame = wok.forks.find((f) => f.recipeId === "chinese-dinner-all-sesame-chicken");
    expect(sesame).toBeDefined();
    if (sesame) {
      const bridgeIds = sesame.bridgeIngredients.map((b) => b.ingredientId);
      const signatureHits = ["sesame_oil", "sesame_seeds", "soy_sauce"].filter((id) => bridgeIds.includes(id));
      expect(signatureHits.length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(wok.forks.map((f) => f.name)).size).toBe(wok.forks.length);
  });

  it("routes forks strictly around excluded ingredients and applies forks cleanly", () => {
    const base = panWith("stir_frying", ["peanut_oil", "garlic", "ginger", "chicken"]);
    const excluded = reducePanState(corpus, base, { type: "EXCLUDE_INGREDIENT", ingredientId: "sesame_seeds" });
    const evExcluded = evaluatePanSimulation(corpus, excluded);
    const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));

    for (const fork of evExcluded.forks) {
      const rec = recipeById.get(fork.recipeId);
      expect(rec?.coreIngredientIds).not.toContain("sesame_seeds");
    }

    const target = evExcluded.forks[0];
    expect(target).toBeDefined();
    if (target) {
      const forked = reducePanState(corpus, excluded, {
        type: "APPLY_FORK",
        ingredientIds: target.bridgeIngredients.map((b) => b.ingredientId),
      });
      const evForked = evaluatePanSimulation(corpus, forked);
      expect(evForked.closestRecipes[0]?.recipeId === target.recipeId || evForked.closestRecipes.slice(0, 5).some((r) => r.recipeId === target.recipeId)).toBe(true);
    }

    const restored = reducePanState(corpus, excluded, { type: "UNEXCLUDE_INGREDIENT", ingredientId: "sesame_seeds" });
    expect(restored.excludedIngredientIds).not.toContain("sesame_seeds");

    const removed = reducePanState(corpus, panWith("saute", ["olive_oil", "garlic"]), {
      type: "REMOVE_INGREDIENT",
      ingredientId: "garlic",
    });
    expect(evaluatePanSimulation(corpus, removed).stage).toBe("aromatic");
  });

  it("maintains finite telemetry across 0, 1, 5, and 15 ingredients and emits smoke-point/deglaze callouts", () => {
    const fifteen = corpus.ingredients
      .filter((i) => !i.isZeroSignalStaple)
      .slice(0, 15)
      .map((i) => i.id);

    for (const list of [[], ["olive_oil"], ["olive_oil", "garlic", "chicken", "lemon", "parsley"], fifteen]) {
      const ev = evaluatePanSimulation(corpus, panWith("saute", list));
      assertFiniteTelemetry(ev.telemetry);
    }

    const scorch = evaluatePanSimulation(corpus, panWith("stir_frying", ["unsalted_butter"]));
    expect(scorch.telemetry.callouts.some((c) => c.id === "butter-smoke-point")).toBe(true);

    const buffered = evaluatePanSimulation(corpus, panWith("stir_frying", ["unsalted_butter", "peanut_oil"]));
    expect(buffered.telemetry.callouts.some((c) => c.id === "butter-oil-synergy")).toBe(true);

    const deglaze = evaluatePanSimulation(corpus, panWith("pan_sear", ["olive_oil", "garlic", "dry_white_wine"]));
    expect(deglaze.telemetry.callouts.some((c) => c.id === "deglaze-shift")).toBe(true);
  });

  it("excludes yeast flatbreads and cold dips from Sauté + Olive Oil + Garlic forks", () => {
    const ev = evaluatePanSimulation(corpus, panWith("saute", ["olive_oil", "garlic"]));
    const recipeById = new Map(corpus.recipes.map((r) => [r.id, r]));
    expect(ev.forks).toHaveLength(6);
    for (const fork of ev.forks) {
      const rec = recipeById.get(fork.recipeId);
      expect(rec?.isComponent).toBe(false);
      expect(rec?.coreIngredientIds).not.toContain("active_dry_yeast");
      expect(fork.name).not.toMatch(/garlic butter naan|french onion dip/i);
    }
    const names = ev.forks.map((f) => f.name);
    expect(names.some((n) => /aglio e olio/i.test(n))).toBe(true);
    expect(names.some((n) => /shrimp scampi|arrabbiata|chicken piccata|vongole|ratatouille/i.test(n))).toBe(true);
    const arrabbiata = ev.forks.find((f) => f.recipeId === "italian-dinner-all-penne-allarrabbiata");
    if (arrabbiata) {
      expect(arrabbiata.bridgeIngredients.map((b) => b.ingredientId)).toContain("penne");
      expect(arrabbiata.bridgeIngredients.map((b) => b.name)).toContain("Penne");
      expect(arrabbiata.bridgeIngredients.map((b) => b.ingredientId)).not.toContain("macaroni");
    }
    const penneRec = recipeById.get("italian-dinner-all-penne-allarrabbiata");
    expect(penneRec?.coreIngredientIds).toContain("penne");
    expect(penneRec?.coreIngredientIds).not.toContain("macaroni");
  });

  it("prioritizes complete pan-deglazed dishes over standalone Almond Sauce on Pan-Sear", () => {
    const ev = evaluatePanSimulation(corpus, panWith("pan_sear", ["olive_oil", "garlic", "dry_white_wine"]));
    expect(ev.forks.some((f) => f.recipeId === "hsca-lunch-all-almond-sauce")).toBe(false);
    const names = ev.forks.map((f) => f.name);
    const entreeHits = names.filter((n) => /chicken piccata|shrimp scampi|ossobuco|acqua pazza|mussels/i.test(n));
    expect(entreeHits.length).toBeGreaterThanOrEqual(2);
  });

  it("preserves classic roux sauces and excludes dry-oven pastries for Simmer + Unsalted Butter + All-Purpose Flour", () => {
    const ev = evaluatePanSimulation(corpus, panWith("simmering", ["unsalted_butter", "all_purpose_flour"]));
    const names = ev.forks.map((f) => f.name);
    expect(names.some((n) => /velout[eé]|b[eé]chamel|mornay/i.test(n))).toBe(true);
    for (const name of names) {
      expect(name).not.toMatch(/shortbread|cookies?|challah|waffles?|flaky biscuits?|cr[eê]pes?/i);
    }
  });
});
