/**
 * Shared localStorage store for generated recipes: the write side.
 * Used by the Recipe Builder and the Cosmic generator (to save). The Generated
 * Recipe page reads through `generatedRecipeStoreReader.ts`, which is kept apart
 * so that saving does not pull the recipe parser into the builder's bundle.
 *
 * @file src/utils/generatedRecipeStore.ts
 */

import type { MonicaOptimizedRecipe } from "@/data/unified/recipeBuilding";
import { isJsonRecord } from "@/lib/api/json";

export const RECIPE_STORE_KEY = "whatToEatNext_generatedRecipes";

/** Persist a generated recipe so the full-recipe page can retrieve it by ID. */
export function saveRecipeToStore(recipe: MonicaOptimizedRecipe): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(RECIPE_STORE_KEY);
    const store: unknown = raw ? JSON.parse(raw) : {};
    // Only an object can hold recipes by ID; anything else is left as it is.
    if (!isJsonRecord(store)) return;
    // Other entries are written back untouched, so they are not validated here.
    store[recipe.id] = recipe;
    // Keep store bounded: retain the 50 most-recent entries
    const keys = Object.keys(store);
    if (keys.length > 50) {
      keys.slice(0, keys.length - 50).forEach((k) => delete store[k]);
    }
    localStorage.setItem(RECIPE_STORE_KEY, JSON.stringify(store));
  } catch {
    // localStorage may be unavailable in some environments
  }
}
