/**
 * Client-safe cooking method alias resolution and soft thermodynamic/culinary
 * method affinity scoring. Zero imports of editorial method data modules.
 *
 * @file src/lib/cooking/simulator/methods.ts
 */

import { normalizeCookingMethodKey } from "@/constants/cookingMethodKeys";
import type {
  MethodBadge,
  MethodFamily,
  SimulatorMethodSpec,
} from "./types";

const METHOD_ALIASES: Readonly<Record<string, string>> = {
  saute: "saute",
  sauteing: "saute",
  stir_fry: "stir_frying",
  stir_frying: "stir_frying",
  wok: "stir_frying",
  sear: "pan_sear",
  searing: "pan_sear",
  pan_sear: "pan_sear",
  pan_searing: "pan_sear",
  pan_fry: "pan_sear",
  pan_frying: "pan_sear",
  tilt_skillet: "pan_sear",
  deep_fry: "frying",
  deep_frying: "frying",
  fry: "frying",
  frying: "frying",
  simmer: "simmering",
  simmering: "simmering",
  braise: "braising",
  braising: "braising",
  roast: "roasting",
  roasting: "roasting",
  bake: "baking",
  baking: "baking",
  grill: "grilling",
  grilling: "grilling",
  steam: "steaming",
  steaming: "steaming",
  boil: "boiling",
  boiling: "boiling",
  poach: "poaching",
  poaching: "poaching",
};

export function normalizeMethodToken(raw: string): string {
  return normalizeCookingMethodKey(raw);
}

export function resolveSimulatorMethodId(
  raw: string | null | undefined,
  methods: readonly SimulatorMethodSpec[],
): string | null {
  if (!raw) return null;
  const norm = normalizeMethodToken(raw);
  const aliased = METHOD_ALIASES[norm] ?? norm;
  const hit = methods.find((m) => m.id === aliased);
  return hit?.id ?? null;
}

export const QUICK_SECONDARY_IDS: readonly string[] = [
  "simmering",
  "braising",
  "boiling",
  "broiling",
  "roasting",
  "steaming",
];

function familiesAreAdjacent(a: MethodFamily, b: MethodFamily): boolean {
  if (a === "dry_pan" && (b === "oven_radiant" || b === "wet_gentle")) return true;
  if (b === "dry_pan" && (a === "oven_radiant" || a === "wet_gentle")) return true;
  if (a === "wet_gentle" && b === "wet_intense") return true;
  if (b === "wet_gentle" && a === "wet_intense") return true;
  return false;
}

function methodMatchesTokens(
  method: SimulatorMethodSpec,
  recipeTokens: readonly string[],
): boolean {
  return method.recipeMethodTokens.some((tok) => recipeTokens.includes(tok));
}

export function computeMethodAffinity(
  primaryMethod: SimulatorMethodSpec | null,
  secondaryMethods: readonly SimulatorMethodSpec[],
  recipeTokens: readonly string[],
  allMethods: readonly SimulatorMethodSpec[],
): { readonly affinity: number; readonly badge: MethodBadge } {
  if (!primaryMethod) return { affinity: 0.65, badge: "flexible" };
  const primaryHit = methodMatchesTokens(primaryMethod, recipeTokens);
  const secondaryHit = secondaryMethods.some((m) => methodMatchesTokens(m, recipeTokens));
  if (primaryHit && secondaryHit) return { affinity: 1.0, badge: "chained" };
  if (primaryHit) return { affinity: 0.96, badge: "exact" };
  if (secondaryHit) return { affinity: 0.88, badge: "chained" };
  if (recipeTokens.length === 0) return { affinity: 0.55, badge: "flexible" };
  const hasSameFamily = recipeTokens.some((t) => {
    const mapped = METHOD_ALIASES[t] ?? t;
    return allMethods.some(
      (m) =>
        m.family === primaryMethod.family &&
        (m.id === mapped || m.recipeMethodTokens.includes(t)),
    );
  });
  if (hasSameFamily) return { affinity: 0.72, badge: "adjacent" };
  const adjacentViaSecondary = secondaryMethods.some((m) => familiesAreAdjacent(primaryMethod.family, m.family));
  if (adjacentViaSecondary || primaryMethod.family === "dry_pan") {
    return { affinity: 0.5, badge: "adjacent" };
  }
  return { affinity: 0.3, badge: "flexible" };
}
