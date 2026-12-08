/**
 * Ingredient → Recipe Index Generator (Rulings 18 & 22)
 *
 * Rebuilds the drawer reverse index from the authoritative static recipe
 * catalog (`getServerRecipes()`) and union ingredient catalog
 * (`getIngredientCatalog()`) through the same Step 3 line resolver
 * (`keysForLine` + `buildIngredientKeyResolver`) that powers the omnibar.
 *
 * Outputs:
 *   - src/data/generated/ingredientRecipeIndex.json           (full map)
 *   - src/data/generated/ingredientRecipeIndex.summary.json   (slug → count)
 *   - src/data/generated/ingredientRecipeUnmatched.summary.json
 *
 * Run with:
 *   bun run build:ingredient-recipe-index
 */

import { mkdirSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { getServerRecipes } from "@/actions/recipes";
import { buildSlugMatcherForKeys } from "@/data/ingredientRecipeIndex";
import { getIngredientCatalog } from "@/lib/ingredients/ingredientCatalog";
import { indexRecipeIdAliases } from "@/lib/recipes/recipeIdentity";
import { ingredientRecords } from "@/lib/search/catalogRecords";
import { buildIngredientKeyResolver } from "@/lib/search/ingredientKeys";
import { keysForLine, type IngredientKeyResolver } from "@/lib/search/recipeIngredientIndex";
import { normalizeText } from "@/lib/search/text";
import type { Recipe } from "@/types/recipe";

interface RecipeMatch {
  recipeId: string;
  recipeName: string;
  cuisine: string;
  rawIngredientName: string;
  amount?: number | string;
  unit?: string;
}

interface UnmatchedIngredientUsage {
  name: string;
  occurrences: number;
  sampleRecipes: string[];
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(SCRIPT_DIR, "..", "src", "data", "generated");

function createEmptyBuckets(keys: readonly string[]): Record<string, RecipeMatch[]> {
  const index: Record<string, RecipeMatch[]> = {};
  for (const key of keys) {
    index[key] = [];
  }
  return index;
}

function formatMatchRow(
  recipeId: string,
  recipe: Recipe,
  cuisine: string,
  ingredient: Recipe["ingredients"][number],
): RecipeMatch {
  const row: RecipeMatch = {
    recipeId,
    recipeName: recipe.name,
    cuisine,
    rawIngredientName: ingredient.name,
  };
  if (ingredient.amount !== undefined) row.amount = ingredient.amount;
  if (ingredient.unit !== undefined && ingredient.unit !== "") row.unit = ingredient.unit;
  return row;
}

function buildDrawerIndex(
  recipes: readonly Recipe[],
  catalogKeys: readonly string[],
  keyOf: IngredientKeyResolver,
): {
  index: Record<string, RecipeMatch[]>;
  unmatched: UnmatchedIngredientUsage[];
  uniqueRecipeIds: number;
} {
  const index = createEmptyBuckets(catalogKeys);
  const unmatched = new Map<string, { count: number; recipes: Set<string> }>();
  const seenRecipeIds = new Set<string>();

  for (const recipe of recipes) {
    const cuisine = (recipe.cuisine ?? "other").toLowerCase();
    const [recipeId] = indexRecipeIdAliases(cuisine, recipe.name);
    if (!recipeId) continue;

    for (const ingredient of recipe.ingredients) {
      const rawName = ingredient.name;
      if (!rawName.trim()) continue;
      const { keys } = keysForLine(rawName, keyOf);
      if (keys.length === 0) {
        const normName = normalizeText(rawName).folded || rawName;
        const current = unmatched.get(normName) ?? { count: 0, recipes: new Set<string>() };
        current.count += 1;
        current.recipes.add(`${cuisine} / ${recipe.name}`);
        unmatched.set(normName, current);
        continue;
      }
      seenRecipeIds.add(recipeId);
      const row = formatMatchRow(recipeId, recipe, cuisine, ingredient);
      for (const key of keys) {
        const bucket = index[key];
        if (!bucket) throw new Error(`Index bucket missing for canonical key "${key}"`);
        bucket.push(row);
      }
    }
  }

  const unmatchedRows: UnmatchedIngredientUsage[] = [...unmatched.entries()]
    .map(([name, value]) => ({
      name,
      occurrences: value.count,
      sampleRecipes: [...value.recipes].sort().slice(0, 3),
    }))
    .sort((a, b) => b.occurrences - a.occurrences || a.name.localeCompare(b.name));

  return { index, unmatched: unmatchedRows, uniqueRecipeIds: seenRecipeIds.size };
}

async function main(): Promise<void> {
  const recipes = await getServerRecipes();
  const ingredients = ingredientRecords(getIngredientCatalog().entries);
  const catalogKeys = ingredients.map((entry) => entry.key).sort();
  const resolveSlug = buildSlugMatcherForKeys(catalogKeys);
  const keyOf = buildIngredientKeyResolver(ingredients, resolveSlug);

  const { index, unmatched, uniqueRecipeIds } = buildDrawerIndex(recipes, catalogKeys, keyOf);

  mkdirSync(OUT_DIR, { recursive: true });
  const fullPath = path.join(OUT_DIR, "ingredientRecipeIndex.json");
  writeFileSync(fullPath, `${JSON.stringify(index, null, 2)}\n`);

  const summary = Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.length]));
  const summaryPath = path.join(OUT_DIR, "ingredientRecipeIndex.summary.json");
  writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);

  const unmatchedPath = path.join(OUT_DIR, "ingredientRecipeUnmatched.summary.json");
  writeFileSync(unmatchedPath, `${JSON.stringify(unmatched, null, 2)}\n`);

  const nonEmpty = Object.values(index).filter((v) => v.length > 0).length;
  const totalRefs = Object.values(index).reduce((sum, v) => sum + v.length, 0);

  console.log(`Canonical ingredients: ${catalogKeys.length}`);
  console.log(`Static recipes: ${recipes.length} (${uniqueRecipeIds} matched in index)`);
  console.log(`Index: ${nonEmpty}/${catalogKeys.length} ingredients matched by ≥1 recipe; ${totalRefs} total references.`);
  console.log(`Written: ${path.relative(process.cwd(), fullPath)}`);
  console.log(`Unmatched recipe ingredient names: ${unmatched.length} (summary: ${path.relative(process.cwd(), unmatchedPath)})`);
}

await main();
