/**
 * Strict server-only nutritional verification & filter evaluation for recipes.
 *
 * CRITICAL INVARIANT: Never treat missing, undefined, NaN, sub-1mg DV/gram,
 * macro-degenerate, or 1-ingredient uncomputed stubs as "Low Sodium".
 * Positive nutritional claims require verified finite nutrition data.
 */

import type { Recipe } from "@/types/recipe";
import { isPlausibleNutrition } from "@/utils/recipeNutrition";
import type { ActiveCuisineFilters } from "./scoreScale";
import type { RecipeDietarySummary, VerifiedNutritionSummary } from "./types";

const SODIUM_BEARING_RE =
  /\b(salt|soy\s+sauce|tamari|fish\s+sauce|nam\s+pla|nuoc\s+mam|miso|cheese|feta|parmesan|parmigiano|pecorino|cheddar|halloumi|paneer|butter|yogurt|yoghurt|labneh|baking\s+powder|baking\s+soda|broth|stock|bouillon|bacon|ham|prosciutto|pancetta|anchov\w*|olives?|capers|gochujang|doenjang|kimchi|worcestershire|oyster\s+sauce|shrimp\s+paste)\b/i;

const CARB_OR_GRAIN_RE =
  /\b(flour|semolina|sugar|honey|syrup|rice|pasta|noodles?|bread|beans?|mung|potato|corn)\b/i;

const SWEETENER_RE = /\b(sugar|honey|syrup)\b/i;

const UNVERIFIED_NUTRITION: VerifiedNutritionSummary = {
  hasVerifiedNutrition: false,
  hasVerifiedSodium: false,
  calories: null,
  proteinG: null,
  carbsG: null,
  fatG: null,
  fiberG: null,
  sodiumMg: null,
};

function isFiniteNonNeg(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function isMacroDegenerateStub(
  ingredients: ReadonlyArray<Recipe["ingredients"][number]>,
  protein: number,
  carbs: number,
): boolean {
  if (protein !== 0 || carbs !== 0) return false;
  return ingredients.some((ing) => CARB_OR_GRAIN_RE.test(ing.name));
}

function evaluateVerifiedSodium(
  recipe: Pick<Recipe, "ingredients" | "nutrition">,
  rawSodium: unknown,
  rawSugar: unknown,
  hasDailyValueProvenance: boolean,
): { hasVerifiedSodium: boolean; sodiumMg: number | null } {
  if (!isFiniteNonNeg(rawSodium)) {
    return { hasVerifiedSodium: false, sodiumMg: null };
  }
  if (rawSodium >= 1) {
    return { hasVerifiedSodium: true, sodiumMg: round1(rawSodium) };
  }
  // Values in (0, 1) are unscaled grams / Daily Value fractions (SODIUM_MG_FLOOR = 1).
  if (rawSodium > 0) {
    return { hasVerifiedSodium: false, sodiumMg: null };
  }
  // An exact 0 is trusted only when backed by ingredient-computed USDA dailyValue
  // provenance AND free of obvious salt/sodium/sweetener contradictions.
  if (!hasDailyValueProvenance) {
    return { hasVerifiedSodium: false, sodiumMg: null };
  }
  const hasSodiumBearing = recipe.ingredients.some((ing) =>
    SODIUM_BEARING_RE.test(ing.name),
  );
  if (hasSodiumBearing) {
    return { hasVerifiedSodium: false, sodiumMg: null };
  }
  const hasSweetenerStub =
    rawSugar === 0 &&
    recipe.ingredients.some((ing) => SWEETENER_RE.test(ing.name));
  if (hasSweetenerStub) {
    return { hasVerifiedSodium: false, sodiumMg: null };
  }
  return { hasVerifiedSodium: true, sodiumMg: 0 };
}

/**
 * Verify whether a recipe has trustworthy per-serving nutrition and sodium data.
 */
export function verifyRecipeNutrition(
  recipe: Pick<Recipe, "ingredients" | "nutrition">,
): VerifiedNutritionSummary {
  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length < 2) {
    return UNVERIFIED_NUTRITION;
  }
  const n = recipe.nutrition;
  if (!n || !isPlausibleNutrition(n)) {
    return UNVERIFIED_NUTRITION;
  }
  if (
    !isFiniteNonNeg(n.calories) ||
    !isFiniteNonNeg(n.protein) ||
    !isFiniteNonNeg(n.carbs) ||
    !isFiniteNonNeg(n.fat)
  ) {
    return UNVERIFIED_NUTRITION;
  }
  if (isMacroDegenerateStub(recipe.ingredients, n.protein, n.carbs)) {
    return UNVERIFIED_NUTRITION;
  }

  const hasDailyValue = "dailyValue" in n && n.dailyValue !== undefined;
  const sodiumCheck = evaluateVerifiedSodium(
    recipe,
    n.sodium,
    n.sugar,
    hasDailyValue,
  );

  return {
    hasVerifiedNutrition: true,
    hasVerifiedSodium: sodiumCheck.hasVerifiedSodium,
    calories: Math.round(n.calories),
    proteinG: round1(n.protein),
    carbsG: round1(n.carbs),
    fatG: round1(n.fat),
    fiberG: isFiniteNonNeg(n.fiber) ? round1(n.fiber) : null,
    sodiumMg: sodiumCheck.sodiumMg,
  };
}

export interface FilterableRecipeMetrics {
  nutrition: VerifiedNutritionSummary;
  diet: RecipeDietarySummary;
  totalMinutes: number | null;
}

function matchesNutritionThresholds(
  nutrition: VerifiedNutritionSummary,
  filters: ActiveCuisineFilters,
): boolean {
  if (
    filters.lowSodium &&
    (!nutrition.hasVerifiedSodium || nutrition.sodiumMg === null || nutrition.sodiumMg > 480)
  ) {
    return false;
  }
  if (
    filters.strictLowSodium &&
    (!nutrition.hasVerifiedSodium || nutrition.sodiumMg === null || nutrition.sodiumMg > 140)
  ) {
    return false;
  }
  if (
    filters.highProtein &&
    (!nutrition.hasVerifiedNutrition || nutrition.proteinG === null || nutrition.proteinG < 25)
  ) {
    return false;
  }
  if (
    filters.lighterCalorie &&
    (!nutrition.hasVerifiedNutrition || nutrition.calories === null || nutrition.calories > 450)
  ) {
    return false;
  }
  return true;
}

/**
 * Determine whether a recipe satisfies all active nutritional, time, and
 * dietary filters. Missing/unverified nutrition NEVER passes positive claims.
 */
export function matchesCuisineFilters(
  item: FilterableRecipeMetrics,
  filters: ActiveCuisineFilters,
): boolean {
  if (!matchesNutritionThresholds(item.nutrition, filters)) return false;
  if (
    filters.quick &&
    (item.totalMinutes === null || !Number.isFinite(item.totalMinutes) || item.totalMinutes <= 0 || item.totalMinutes > 30)
  ) {
    return false;
  }
  if (filters.vegan && !item.diet.vegan) return false;
  if (filters.vegetarian && !item.diet.vegetarian) return false;
  if (filters.glutenFree && !item.diet.glutenFree) return false;
  if (filters.dairyFree && !item.diet.dairyFree) return false;
  return true;
}
