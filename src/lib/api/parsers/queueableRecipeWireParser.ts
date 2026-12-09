/**
 * Pure runtime wire parser for `GET /api/recipes/[recipeId]` when queueing a
 * recommended dish into `RecipeQueueContext`.
 *
 * Producer: `src/app/api/recipes/[recipeId]/route.ts:116` (`{ success: true, recipe, ... }`).
 * Zero `zod`, zero `as`, zero `!`, zero `any`.
 */

import type { ScoredCuisineRecipeWire } from "@/lib/cuisines/types";
import type { ElementalProperties, Recipe, RecipeIngredient } from "@/types/recipe";
import { isPlainObject, readFiniteNumber, readString, readStringArray } from "./wirePrimitives";

function parseIngredient(v: unknown): RecipeIngredient | undefined {
  if (!isPlainObject(v)) return undefined;
  const name = readString(v.name);
  if (!name) return undefined;
  const amount = readFiniteNumber(v.amount) ?? 1;
  const unit = readString(v.unit) ?? "";
  const category = readString(v.category);
  const optional = typeof v.optional === "boolean" ? v.optional : undefined;
  return {
    name,
    amount,
    unit,
    ...(category ? { category } : {}),
    ...(optional !== undefined ? { optional } : {}),
  };
}

function parseElemental(v: unknown): ElementalProperties | undefined {
  if (!isPlainObject(v)) return undefined;
  const Fire = readFiniteNumber(v.Fire);
  const Water = readFiniteNumber(v.Water);
  const Earth = readFiniteNumber(v.Earth);
  const Air = readFiniteNumber(v.Air);
  if (Fire === undefined || Water === undefined || Earth === undefined || Air === undefined) {
    return undefined;
  }
  return { Fire, Water, Earth, Air };
}

/** `parse` for `safeReadJson(response, null, parseQueueableRecipeResponse)`. */
export function parseQueueableRecipeResponse(raw: unknown): Recipe | null {
  if (!isPlainObject(raw) || raw.success !== true || !isPlainObject(raw.recipe)) {
    return null;
  }
  const r = raw.recipe;
  const id = readString(r.id);
  const name = readString(r.name);
  const elementalProperties = parseElemental(r.elementalProperties);
  if (!id || !name || !elementalProperties || !Array.isArray(r.ingredients)) {
    return null;
  }
  const ingredients: RecipeIngredient[] = [];
  for (const item of r.ingredients) {
    const parsed = parseIngredient(item);
    if (parsed) ingredients.push(parsed);
  }
  const instructions = readStringArray(r.instructions);
  const cuisine = readString(r.cuisine);
  const description = readString(r.description);
  const totalTime = readString(r.totalTime);
  const imageUrl = readString(r.imageUrl);
  const singleMethod = readString(r.cookingMethod);
  const cookingMethod = Array.isArray(r.cookingMethod)
    ? readStringArray(r.cookingMethod)
    : singleMethod
      ? [singleMethod]
      : undefined;

  return {
    id,
    name,
    ingredients,
    instructions: instructions.length > 0 ? instructions : ["Prepare according to recipe instructions."],
    elementalProperties,
    ...(cuisine ? { cuisine } : {}),
    ...(description ? { description } : {}),
    ...(totalTime ? { totalTime } : {}),
    ...(imageUrl ? { imageUrl, image: imageUrl } : {}),
    ...(cookingMethod !== undefined ? { cookingMethod } : {}),
  };
}

/** Build a schema-valid `Recipe` from a `ScoredCuisineRecipeWire` when offline or unpersisted. */
export function synthesizeFallbackQueueRecipe(card: ScoredCuisineRecipeWire): Recipe {
  const elementalProperties: ElementalProperties = {
    Fire: card.dominantElement === "Fire" ? 0.55 : 0.15,
    Water: card.dominantElement === "Water" ? 0.55 : 0.15,
    Earth: card.dominantElement === "Earth" ? 0.55 : 0.15,
    Air: card.dominantElement === "Air" ? 0.55 : 0.15,
  };
  return {
    id: card.id,
    name: card.name,
    cuisine: card.cuisine,
    ingredients: card.keyIngredients.map((name) => ({ name, amount: 1, unit: "serving" })),
    instructions: [card.rationale],
    elementalProperties,
    ...(card.totalMinutes !== null ? { totalTime: String(card.totalMinutes) } : {}),
    ...(card.cookingMethods.length > 0 ? { cookingMethod: [...card.cookingMethods] } : {}),
    ...(card.imageUrl ? { imageUrl: card.imageUrl, image: card.imageUrl } : {}),
    isVegan: card.diet.vegan,
    isVegetarian: card.diet.vegetarian,
    isGlutenFree: card.diet.glutenFree,
    isDairyFree: card.diet.dairyFree,
  };
}
