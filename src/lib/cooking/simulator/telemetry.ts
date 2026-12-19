/**
 * Live thermal, nutritional, elemental, ESMS, and thermodynamic telemetry
 * coupled to the active pan state. Every numeric output is guarded finite so
 * 0-, 1-, 5-, and 15-ingredient states never emit NaN.
 *
 * @file src/lib/cooking/simulator/telemetry.ts
 */

import { performAlchemicalAnalysis } from "@/data/unified/alchemicalCalculations";
import type { AlchemicalProperties, ElementalProperties } from "@/types/alchemy";
import {
  applyHermeticOperationAlchemy,
  HERMETIC_OPERATIONS,
} from "@/utils/cauldronTransformation";
import { isAcidOrDeglazeLiquid } from "./roleClassifier";
import type {
  CulinaryCallout,
  ElementalQuad,
  EsmsQuad,
  NutritionQuad,
  PanSimulationState,
  PanTelemetry,
  SimulatorCorpus,
  SimulatorIngredientSpec,
  SimulatorMethodSpec,
} from "./types";

const DEEP_FRY_ABSORPTION = 0.18;
const UNIFORM_ELEMENTAL: ElementalQuad = { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };
const BASELINE_ESMS: EsmsQuad = { Spirit: 0.25, Essence: 0.25, Matter: 0.25, Substance: 0.25 };
const EMPTY_NUTRITION: NutritionQuad = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

function finite(n: number, fallback = 0): number {
  return Number.isFinite(n) ? n : fallback;
}

function round1(n: number): number {
  return Math.round(finite(n) * 10) / 10;
}

function round2(n: number): number {
  return Math.round(finite(n) * 100) / 100;
}

function normalizeElemental(el: ElementalQuad): ElementalQuad {
  const f = Math.max(0, finite(el.Fire));
  const w = Math.max(0, finite(el.Water));
  const e = Math.max(0, finite(el.Earth));
  const a = Math.max(0, finite(el.Air));
  const sum = f + w + e + a;
  if (sum <= 0) return UNIFORM_ELEMENTAL;
  return { Fire: f / sum, Water: w / sum, Earth: e / sum, Air: a / sum };
}

function computeNutrition(
  state: PanSimulationState,
  ingById: ReadonlyMap<string, SimulatorIngredientSpec>,
): { readonly total: NutritionQuad; readonly perServing: NutritionQuad; readonly totalGrams: number; readonly servings: number } {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;
  let totalGrams = 0;
  const isDeepFry = state.primaryMethodId === "frying";

  for (const item of state.activeIngredients) {
    const spec = ingById.get(item.ingredientId);
    if (!spec) continue;
    const rawGrams = Math.max(0, finite(item.grams));
    totalGrams += rawGrams;
    const effGrams = isDeepFry && spec.role === "fat" && rawGrams > 60 ? rawGrams * DEEP_FRY_ABSORPTION : rawGrams;
    const factor = effGrams / 100;
    calories += finite(spec.nutritionPer100g.calories) * factor;
    protein += finite(spec.nutritionPer100g.protein) * factor;
    carbs += finite(spec.nutritionPer100g.carbs) * factor;
    fat += finite(spec.nutritionPer100g.fat) * factor;
    fiber += finite(spec.nutritionPer100g.fiber) * factor;
  }

  const servings = totalGrams > 420 ? Math.max(1, Math.round(totalGrams / 280)) : 1;
  const total: NutritionQuad = {
    calories: round1(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
    fiber: round1(fiber),
  };
  const perServing: NutritionQuad = {
    calories: round1(calories / servings),
    protein: round1(protein / servings),
    carbs: round1(carbs / servings),
    fat: round1(fat / servings),
    fiber: round1(fiber / servings),
  };
  return { total, perServing, totalGrams: round1(totalGrams), servings };
}

function sumActiveVectors(
  state: PanSimulationState,
  ingById: ReadonlyMap<string, SimulatorIngredientSpec>,
): { readonly el: ElementalQuad; readonly esms: EsmsQuad } {
  let f = 0; let w = 0; let e = 0; let a = 0;
  let s = 0; let ess = 0; let m = 0; let sub = 0;
  for (const item of state.activeIngredients) {
    const spec = ingById.get(item.ingredientId);
    if (!spec) continue;
    f += finite(spec.elemental.Fire, 0.25); w += finite(spec.elemental.Water, 0.25);
    e += finite(spec.elemental.Earth, 0.25); a += finite(spec.elemental.Air, 0.25);
    s += finite(spec.esms.Spirit, 0.25); ess += finite(spec.esms.Essence, 0.25);
    m += finite(spec.esms.Matter, 0.25); sub += finite(spec.esms.Substance, 0.25);
  }
  return {
    el: normalizeElemental({ Fire: f, Water: w, Earth: e, Air: a }),
    esms: {
      Spirit: Math.max(0.05, finite(s, 0.25)), Essence: Math.max(0.05, finite(ess, 0.25)),
      Matter: Math.max(0.05, finite(m, 0.25)), Substance: Math.max(0.05, finite(sub, 0.25)),
    },
  };
}

function buildElementalAndEsms(
  state: PanSimulationState,
  primary: SimulatorMethodSpec | null,
  ingById: ReadonlyMap<string, SimulatorIngredientSpec>,
): { readonly elemental: ElementalQuad; readonly esms: EsmsQuad; readonly hermeticId: keyof typeof HERMETIC_OPERATIONS } {
  const vec = state.activeIngredients.length > 0
    ? sumActiveVectors(state, ingById)
    : { el: primary ? normalizeElemental(primary.elementalEffect) : UNIFORM_ELEMENTAL, esms: BASELINE_ESMS };
  const hermeticId = primary?.hermeticOp ?? "digestion";
  const elInput: ElementalProperties = { Fire: vec.el.Fire, Water: vec.el.Water, Earth: vec.el.Earth, Air: vec.el.Air };
  const esmsInput: AlchemicalProperties = { Spirit: vec.esms.Spirit, Essence: vec.esms.Essence, Matter: vec.esms.Matter, Substance: vec.esms.Substance };
  const transformed = applyHermeticOperationAlchemy(hermeticId, elInput, esmsInput);
  return {
    elemental: normalizeElemental(transformed.elemental),
    esms: {
      Spirit: round2(transformed.esms.Spirit), Essence: round2(transformed.esms.Essence),
      Matter: round2(transformed.esms.Matter), Substance: round2(transformed.esms.Substance),
    },
    hermeticId,
  };
}

function butterCallout(primary: SimulatorMethodSpec, hasHighSmokeOil: boolean): CulinaryCallout {
  if (hasHighSmokeOil) {
    return {
      id: "butter-oil-synergy", tone: "tip", title: "Oil + butter emulsion buffer",
      detail: "High-smoke-point oil takes the initial sear while butter adds milk-solid browning and richness at lower risk of scorching.",
    };
  }
  return {
    id: "butter-smoke-point", tone: "warn", title: `Butter smoke-point warning (${primary.mediumC} °C pan)`,
    detail: `Whole butter smokes around 175 °C. Add a neutral/high-smoke oil or ghee to buffer the ${primary.label.toLowerCase()} heat.`,
  };
}

function buildCallouts(
  state: PanSimulationState,
  primary: SimulatorMethodSpec | null,
  ingById: ReadonlyMap<string, SimulatorIngredientSpec>,
): readonly CulinaryCallout[] {
  if (!primary) return [];
  const callouts: CulinaryCallout[] = [];
  const activeIds = new Set(state.activeIngredients.map((item) => item.ingredientId));
  const hasButter = activeIds.has("unsalted_butter") || activeIds.has("butter");
  const hasHighSmokeOil = [...activeIds].some((id) => (ingById.get(id)?.smokePointC ?? 0) >= 195);
  const hasDeglaze = [...activeIds].some((id) => isAcidOrDeglazeLiquid(id));

  if (hasButter && primary.mediumC >= 200) callouts.push(butterCallout(primary, hasHighSmokeOil));
  if (hasDeglaze && primary.surfaceCanBrown && primary.family === "dry_pan") {
    callouts.push({ id: "deglaze-shift", tone: "tip", title: "Deglaze & fond dissolution", detail: "Adding wine, vinegar, or stock cools the surface toward ~100 °C, lifts browned Maillard fond, and shifts the pan toward simmering or pan sauce." });
  } else if (!primary.surfaceCanBrown && activeIds.size > 0) {
    callouts.push({ id: "wet-ceiling", tone: "info", title: "Water-pinned thermal ceiling (~100 °C)", detail: `${primary.label} holds ingredients below the 140 °C Maillard threshold. Chain Pan-Sear or Roast if you want browned crust flavor.` });
  }
  if (activeIds.has("garlic") && primary.mediumC >= 210) {
    callouts.push({ id: "garlic-timing", tone: "info", title: "Watch garlic timing at high heat", detail: "Minced garlic burns quickly above 200 °C. Toss it in the last 30–60 seconds of searing or right before deglazing." });
  }
  return callouts;
}

function effectiveMedium(
  primary: SimulatorMethodSpec | null,
  hasWetSecondary: boolean,
  hasDryLiquid: boolean,
): number {
  const raw = primary ? primary.mediumC : 22;
  return primary?.family === "dry_pan" && (hasWetSecondary || hasDryLiquid) ? Math.min(raw, 100) : raw;
}

export function computePanTelemetry(corpus: SimulatorCorpus, state: PanSimulationState): PanTelemetry {
  const ingById = new Map(corpus.ingredients.map((item) => [item.id, item]));
  const primary = state.primaryMethodId ? (corpus.methods.find((m) => m.id === state.primaryMethodId) ?? null) : null;
  const secondary = state.secondaryMethodIds.map((id) => corpus.methods.find((m) => m.id === id)).filter((m): m is SimulatorMethodSpec => m !== undefined);
  const hasWetSecondary = secondary.some((m) => m.family === "wet_gentle" || m.family === "wet_intense");
  const effectiveMediumC = effectiveMedium(primary, hasWetSecondary, state.activeIngredients.some((item) => isAcidOrDeglazeLiquid(item.ingredientId)));
  const nutr = state.activeIngredients.length > 0 ? computeNutrition(state, ingById) : { total: EMPTY_NUTRITION, perServing: EMPTY_NUTRITION, totalGrams: 0, servings: 1 };
  const { elemental, esms, hermeticId } = buildElementalAndEsms(state, primary, ingById);
  const opInfo = HERMETIC_OPERATIONS[hermeticId];
  const rawThermo = performAlchemicalAnalysis(
    { Spirit: esms.Spirit, Essence: esms.Essence, Matter: esms.Matter, Substance: esms.Substance },
    { Fire: elemental.Fire, Water: elemental.Water, Earth: elemental.Earth, Air: elemental.Air },
  );
  return {
    effectiveMediumC: round1(effectiveMediumC), effectiveMediumF: round1(effectiveMediumC * (9 / 5) + 32),
    hTypical: primary?.hTypical ?? null, moistureFlux: hasWetSecondary ? "into-food" : (primary?.moistureFlux ?? "neutral"),
    surfaceCanBrown: primary?.surfaceCanBrown ?? false, hermeticOperationLabel: opInfo.label, hermeticPrinciple: opInfo.principle,
    totalGrams: nutr.totalGrams, estimatedServings: nutr.servings, nutritionTotal: nutr.total, nutritionPerServing: nutr.perServing,
    elemental, esms,
    thermodynamics: {
      heat: round2(rawThermo.heat), entropy: round2(rawThermo.entropy), reactivity: round2(rawThermo.reactivity),
      gregsEnergy: round2(rawThermo.gregsEnergy), kalchm: round2(rawThermo.kalchm), monica: round2(rawThermo.monica),
    },
    callouts: buildCallouts(state, primary, ingById),
  };
}
