/**
 * Read side of the shared localStorage store for generated recipes; the write
 * side is `generatedRecipeStore.ts`. They are separate modules so that a bundle
 * which only saves recipes (the Recipe Builder and the Cosmic generator, one of
 * which sits close to its route-size ceiling) does not also carry the recipe
 * parser that reading needs.
 *
 * @file src/utils/generatedRecipeStoreReader.ts
 */

import { isJsonRecord } from "@/lib/api/json";
import { _logger } from "@/lib/logger";
import {
  parseCustomRecipeResponse,
  type GeneratedRecipeView,
} from "@/utils/generatedRecipeParser";
import { RECIPE_STORE_KEY } from "@/utils/generatedRecipeStore";

/**
 * Retrieve a stored recipe by ID. Returns undefined if it is not found, or if
 * the entry fails the checks `parseCustomRecipeResponse` applies to database
 * recipes (logged, naming the field).
 *
 * Writers: `mapCosmicToStoreRecipe` (`CosmicRecipeGenerator.tsx:54`) and the
 * builder's `adaptRecipeToMonicaOptimized` (`recommendationBridge.ts:610`).
 * The same recipes reach `parseCustomRecipeResponse` from the database, so a
 * stored one gets the same checks and keeps every key it was saved with.
 */
export function getRecipeFromStore(
  id: string,
): GeneratedRecipeView | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem(RECIPE_STORE_KEY);
    if (!raw) return undefined;
    const store: unknown = JSON.parse(raw);
    if (!isJsonRecord(store)) return undefined;
    // The parser reads the route's envelope, so the entry is handed over in one.
    const envelope = { success: true, recipe: store[id] };
    return parseCustomRecipeResponse(envelope) ?? undefined;
  } catch (error) {
    _logger.error("[generatedRecipeStore] stored recipe could not be read", error);
    return undefined;
  }
}
