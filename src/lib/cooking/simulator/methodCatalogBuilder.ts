/**
 * Server- and test-only builder that constructs `SimulatorMethodSpec` entries
 * from `allCookingMethods` and `METHOD_PHYSICS`.
 *
 * Kept separate from `methods.ts` so client components importing from
 * `@/lib/cooking/simulator` never pull editorial cooking-method prose files
 * into the browser bundle.
 *
 * @file src/lib/cooking/simulator/methodCatalogBuilder.ts
 */

import { SERVABLE_COOKING_METHOD_KEYS } from "@/constants/cookingMethodKeys";
import { METHOD_PHYSICS } from "@/data/cooking/methodPhysics";
import { allCookingMethods } from "@/data/cooking/methods";
import type {
  ElementalQuad,
  HermeticOpId,
  MethodFamily,
  MoistureFlux,
  SimulatorMethodSpec,
} from "./types";

const DEFAULT_ELEMENTAL: ElementalQuad = {
  Fire: 0.4,
  Water: 0.2,
  Earth: 0.2,
  Air: 0.2,
};

function readElementalEffect(canonicalKey: string): ElementalQuad {
  const raw: unknown = Reflect.get(allCookingMethods, canonicalKey);
  if (!raw || typeof raw !== "object") return DEFAULT_ELEMENTAL;
  const eff: unknown = Reflect.get(raw, "elementalEffect");
  if (!eff || typeof eff !== "object") return DEFAULT_ELEMENTAL;
  const f: unknown = Reflect.get(eff, "Fire");
  const w: unknown = Reflect.get(eff, "Water");
  const e: unknown = Reflect.get(eff, "Earth");
  const a: unknown = Reflect.get(eff, "Air");
  if (typeof f === "number" && typeof w === "number" && typeof e === "number" && typeof a === "number") {
    return { Fire: f, Water: w, Earth: e, Air: a };
  }
  return DEFAULT_ELEMENTAL;
}

interface MethodSeed {
  readonly id: string;
  readonly canonicalMethodKey: string;
  readonly builderMethodLabel: string;
  readonly label: string;
  readonly shortCue: string;
  readonly family: MethodFamily;
  readonly isFeaturedStarter: boolean;
  readonly mediumC?: number;
  readonly mediumKind?: string;
  readonly surfaceCanBrown?: boolean;
  readonly moistureFlux?: MoistureFlux;
  readonly hTypical?: number | null;
  readonly prefersFatStart: boolean;
  readonly hermeticOp: HermeticOpId;
  readonly tokens: readonly string[];
}

function buildMethodSpec(seed: MethodSeed): SimulatorMethodSpec {
  const physics = METHOD_PHYSICS[seed.canonicalMethodKey];
  return {
    id: seed.id,
    canonicalMethodKey: seed.canonicalMethodKey,
    builderMethodLabel: seed.builderMethodLabel,
    label: seed.label,
    shortCue: seed.shortCue,
    family: seed.family,
    isFeaturedStarter: seed.isFeaturedStarter,
    mediumC: seed.mediumC ?? physics?.mediumC ?? 100,
    mediumKind: seed.mediumKind ?? physics?.mediumKind ?? "ambient",
    surfaceCanBrown: seed.surfaceCanBrown ?? physics?.surfaceCanBrown ?? false,
    moistureFlux: seed.moistureFlux ?? physics?.moistureFlux ?? "neutral",
    hTypical: seed.hTypical !== undefined ? seed.hTypical : (physics?.h?.typical ?? null),
    prefersFatStart: seed.prefersFatStart,
    hermeticOp: seed.hermeticOp,
    elementalEffect: readElementalEffect(seed.canonicalMethodKey),
    recipeMethodTokens: seed.tokens,
  };
}

const FEATURED_SEEDS: readonly MethodSeed[] = [
  { id: "saute", canonicalMethodKey: "frying", builderMethodLabel: "Sauteed", label: "Sauté", shortCue: "Quick pan toss in hot fat", family: "dry_pan", isFeaturedStarter: true, mediumC: 175, mediumKind: "oil", surfaceCanBrown: true, moistureFlux: "out-of-food", hTypical: 180, prefersFatStart: true, hermeticOp: "calcination", tokens: ["sauteing", "saute", "sweating", "pan_frying"] },
  { id: "stir_frying", canonicalMethodKey: "stir_frying", builderMethodLabel: "Stir-Fried", label: "Stir-Fry", shortCue: "Blazing wok heat & fast toss", family: "dry_pan", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "calcination", tokens: ["stir_frying", "stir_fry"] },
  { id: "pan_sear", canonicalMethodKey: "tilt_skillet", builderMethodLabel: "Fried", label: "Pan-Sear", shortCue: "High-heat crust & fond build", family: "dry_pan", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "calcination", tokens: ["searing", "pan_searing", "pan_frying", "griddling", "charring", "tilt_skillet"] },
  { id: "simmering", canonicalMethodKey: "simmering", builderMethodLabel: "Slow-Cooked", label: "Simmer", shortCue: "Gentle sub-boiling extraction", family: "wet_gentle", isFeaturedStarter: true, prefersFatStart: false, hermeticOp: "digestion", tokens: ["simmering", "simmer", "deglazing", "reducing"] },
  { id: "braising", canonicalMethodKey: "braising", builderMethodLabel: "Braised", label: "Braise", shortCue: "Sear first, finish covered in liquid", family: "wet_gentle", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "dissolution", tokens: ["braising", "braise", "stewing", "slow_cooking"] },
  { id: "roasting", canonicalMethodKey: "roasting", builderMethodLabel: "Roasted", label: "Roast", shortCue: "Dry radiant oven caramelization", family: "oven_radiant", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "calcination", tokens: ["roasting", "roast"] },
  { id: "baking", canonicalMethodKey: "baking", builderMethodLabel: "Baked", label: "Bake", shortCue: "Even oven heat & structure set", family: "oven_radiant", isFeaturedStarter: true, mediumC: 180, mediumKind: "dry-air", surfaceCanBrown: true, moistureFlux: "out-of-food", hTypical: 25, prefersFatStart: false, hermeticOp: "coagulation", tokens: ["baking", "bake"] },
  { id: "frying", canonicalMethodKey: "frying", builderMethodLabel: "Fried", label: "Deep-Fry", shortCue: "Submerged crisp oil shell", family: "dry_pan", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "calcination", tokens: ["deep_frying", "frying"] },
  { id: "grilling", canonicalMethodKey: "grilling", builderMethodLabel: "Grilled", label: "Grill", shortCue: "Intense live radiant char", family: "oven_radiant", isFeaturedStarter: true, prefersFatStart: true, hermeticOp: "calcination", tokens: ["grilling", "grill", "charring"] },
  { id: "steaming", canonicalMethodKey: "steaming", builderMethodLabel: "Steamed", label: "Steam", shortCue: "Condensing vapor, crisp retention", family: "wet_intense", isFeaturedStarter: true, prefersFatStart: false, hermeticOp: "circulatio", tokens: ["steaming", "steam"] },
  { id: "boiling", canonicalMethodKey: "boiling", builderMethodLabel: "Steamed", label: "Boil", shortCue: "Rolling 100 °C rapid cook", family: "wet_intense", isFeaturedStarter: true, prefersFatStart: false, hermeticOp: "dissolution", tokens: ["boiling", "boil", "blanching"] },
  { id: "poaching", canonicalMethodKey: "poaching", builderMethodLabel: "Poached", label: "Poach", shortCue: "Delicate bath below simmer", family: "wet_gentle", isFeaturedStarter: true, prefersFatStart: false, hermeticOp: "digestion", tokens: ["poaching", "poach"] },
];

const EXTRA_METHOD_META: Readonly<
  Record<string, { readonly family: MethodFamily; readonly label: string; readonly op: HermeticOpId; readonly builder: string; readonly fat: boolean }>
> = {
  broiling: { family: "oven_radiant", label: "Broil", op: "calcination", builder: "Roasted", fat: true },
  stewing: { family: "wet_gentle", label: "Stew", op: "digestion", builder: "Slow-Cooked", fat: true },
  pressure_cooking: { family: "wet_intense", label: "Pressure Cook", op: "circulatio", builder: "Braised", fat: false },
  sous_vide: { family: "wet_gentle", label: "Sous Vide", op: "digestion", builder: "Poached", fat: false },
  smoking: { family: "oven_radiant", label: "Smoke", op: "calcination", builder: "Slow-Cooked", fat: false },
  marinating: { family: "cold_prep", label: "Marinate", op: "fermentation", builder: "Blended", fat: false },
  emulsification: { family: "cold_prep", label: "Emulsify", op: "coagulation", builder: "Blended", fat: true },
  fermentation: { family: "cold_prep", label: "Ferment", op: "fermentation", builder: "Blended", fat: false },
  pickling: { family: "cold_prep", label: "Pickle", op: "dissolution", builder: "Blended", fat: false },
  curing: { family: "cold_prep", label: "Cure", op: "coagulation", builder: "Blended", fat: false },
  dehydrating: { family: "oven_radiant", label: "Dehydrate", op: "calcination", builder: "Baked", fat: false },
  infusing: { family: "wet_gentle", label: "Infuse", op: "dissolution", builder: "Slow-Cooked", fat: false },
  raw: { family: "cold_prep", label: "Raw Prep", op: "fermentation", builder: "Blended", fat: false },
  distilling: { family: "wet_intense", label: "Distill", op: "distillation", builder: "Slow-Cooked", fat: false },
  spherification: { family: "cold_prep", label: "Spherify", op: "coagulation", builder: "Blended", fat: false },
  gelification: { family: "wet_gentle", label: "Gelify", op: "coagulation", builder: "Blended", fat: false },
  cryo_cooking: { family: "cold_prep", label: "Cryo", op: "coagulation", builder: "Blended", fat: false },
  tilt_skillet: { family: "dry_pan", label: "Tilt Skillet", op: "calcination", builder: "Fried", fat: true },
};

const FEATURED_KEYS = new Set(FEATURED_SEEDS.map((s) => s.id));

function buildExtraSeeds(): readonly MethodSeed[] {
  const seeds: MethodSeed[] = [];
  for (const key of SERVABLE_COOKING_METHOD_KEYS) {
    if (FEATURED_KEYS.has(key)) continue;
    const meta = EXTRA_METHOD_META[key];
    if (!meta) continue;
    const raw: unknown = Reflect.get(allCookingMethods, key);
    const shortVal: unknown = raw && typeof raw === "object" ? Reflect.get(raw, "shortDescription") : undefined;
    const shortCue = typeof shortVal === "string" ? shortVal.slice(0, 48) : `${meta.label} technique`;
    seeds.push({
      id: key,
      canonicalMethodKey: key,
      builderMethodLabel: meta.builder,
      label: meta.label,
      shortCue,
      family: meta.family,
      isFeaturedStarter: false,
      prefersFatStart: meta.fat,
      hermeticOp: meta.op,
      tokens: [key],
    });
  }
  return seeds;
}

export function buildSimulatorMethods(): readonly SimulatorMethodSpec[] {
  return [...FEATURED_SEEDS, ...buildExtraSeeds()].map(buildMethodSpec);
}
