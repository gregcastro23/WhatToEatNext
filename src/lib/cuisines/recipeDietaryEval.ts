/**
 * Server-only dietary evaluator built over the 1,009-card union ingredient
 * catalog and the canonical reverse-index `createRecipeDietDeriver`.
 *
 * Evaluates vegan, vegetarian, gluten-free, and dairy-free consistently
 * against both raw ingredient lines and resolved catalog cards.
 */

import { resolveIngredientSlugMatch } from "@/data/ingredientRecipeIndex";
import { isKnownGlutenSource } from "@/lib/cooking/recipeGateDietCoverage";
import { getIngredientCatalog } from "@/lib/ingredients/ingredientCatalog";
import { allergensNamedBy } from "@/lib/quiz/dishSafety";
import { ingredientRecords } from "@/lib/search/catalogRecords";
import { buildIngredientKeyResolver } from "@/lib/search/ingredientKeys";
import { createRecipeDietDeriver } from "@/lib/search/recipeDiet";
import {
  keysForLine,
  type IngredientKeyResolver,
} from "@/lib/search/recipeIngredientIndex";
import type { DietVerdicts } from "@/lib/search/types";
import type { Recipe } from "@/types/recipe";
import { classifyIngredientDiet } from "@/utils/ingredientDietaryClassification";
import type { RecipeDietarySummary } from "./types";

interface CatalogCardMeta {
  name: string;
  category: string;
  diet: DietVerdicts;
}

export type RecipeDietaryEvaluator = (
  recipe: Pick<
    Recipe,
    "ingredients" | "isVegan" | "isVegetarian" | "isGlutenFree" | "isDairyFree"
  >,
) => RecipeDietarySummary;

function isDairyCard(
  line: string,
  card: CatalogCardMeta | undefined,
): boolean {
  if (allergensNamedBy([line]).includes("dairy")) return true;
  if (!card) return false;
  if (allergensNamedBy([card.name]).includes("dairy")) return true;
  if (card.category.toLowerCase() !== "dairy") return false;
  const lineVerdict = classifyIngredientDiet({ name: line });
  return lineVerdict.isVegan !== "compliant";
}

function isLineGlutenSource(
  line: string,
  card: CatalogCardMeta | undefined,
): boolean {
  if (isKnownGlutenSource(line)) return true;
  if (!card) return false;
  return isKnownGlutenSource(card.name);
}

function evaluateGlutenAndDairy(
  lines: readonly string[],
  keyOf: IngredientKeyResolver,
  cardsByKey: ReadonlyMap<string, CatalogCardMeta>,
  recipe: Pick<Recipe, "isGlutenFree" | "isDairyFree">,
): { glutenFree: boolean; dairyFree: boolean } {
  if (lines.length === 0) {
    return { glutenFree: false, dairyFree: false };
  }
  let glutenFree = recipe.isGlutenFree !== false;
  let dairyFree = recipe.isDairyFree !== false;

  for (const line of lines) {
    const resolvedKeys = keysForLine(line, keyOf).keys;
    if (resolvedKeys.length === 0) {
      if (glutenFree && isKnownGlutenSource(line)) glutenFree = false;
      if (dairyFree && allergensNamedBy([line]).includes("dairy")) {
        dairyFree = false;
      }
      continue;
    }
    for (const key of resolvedKeys) {
      const card = cardsByKey.get(key);
      if (glutenFree && isLineGlutenSource(line, card)) glutenFree = false;
      if (dairyFree && isDairyCard(line, card)) dairyFree = false;
    }
    if (!glutenFree && !dairyFree) break;
  }

  return { glutenFree, dairyFree };
}

/**
 * Create a memoized dietary evaluator backed by the 1,009-card union catalog.
 */
export function createCatalogDietaryEvaluator(): RecipeDietaryEvaluator {
  const catalog = getIngredientCatalog();
  const records = ingredientRecords(catalog.entries);
  const keyOf = buildIngredientKeyResolver(records, resolveIngredientSlugMatch);
  const cardsByKey = new Map<string, CatalogCardMeta>();
  for (const record of records) {
    cardsByKey.set(record.key, {
      name: record.name,
      category: record.category,
      diet: record.diet,
    });
  }

  const deriveDiet = createRecipeDietDeriver(
    keyOf,
    (key) => cardsByKey.get(key)?.diet,
  );

  return (recipe): RecipeDietarySummary => {
    const lines = recipe.ingredients
      .map((ing) => ing.name.trim())
      .filter((name) => name.length > 0);
    if (lines.length === 0) {
      return {
        vegan: false,
        vegetarian: false,
        glutenFree: false,
        dairyFree: false,
      };
    }

    const verdicts = deriveDiet(lines);
    const vegan = verdicts.vegan === "compliant" && recipe.isVegan !== false;
    const vegetarian =
      (vegan || verdicts.vegetarian === "compliant") &&
      recipe.isVegetarian !== false;
    const { glutenFree, dairyFree } = evaluateGlutenAndDairy(
      lines,
      keyOf,
      cardsByKey,
      recipe,
    );

    return { vegan, vegetarian, glutenFree, dairyFree };
  };
}
