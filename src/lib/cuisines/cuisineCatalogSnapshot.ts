/**
 * Authoritative server-side catalog snapshot for the Cuisine Recommender v2.
 *
 * Indexes the unified 1,113-recipe catalog (`getServerRecipes`) across the 15
 * public traditions (excluding internal archive codes such as `HSCA`).
 */

import { getServerRecipes } from "@/actions/recipes";
import { readRecipeEsms } from "@/components/menu-planner/redesign/elementUtils";
import publicRecipeImageMap from "@/data/generated/publicRecipeImageMap.json";
import type { EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import type { Recipe } from "@/types/recipe";
import {
  averageEsmsShares,
  computeAxisStats,
  normalizeElemental,
  parseMinutes,
  readMetadataForTradition,
  signatureStrengthFor,
  type AxisStats4,
} from "./cuisineCatalogHelpers";
import {
  PUBLIC_CUISINE_TRADITIONS,
  resolveCanonicalCuisine,
  resolveCuisineFlavorVector,
  type PublicCuisineTradition,
} from "./culturalCoherence";
import { classifyPrimaryProtein } from "./mmrDiversify";
import { createCatalogDietaryEvaluator } from "./recipeDietaryEval";
import { verifyRecipeNutrition } from "./recipeNutritionGate";
import type {
  CuisineFlavorVector,
  ElementalShareVector,
  RecipeDietarySummary,
  VerifiedNutritionSummary,
} from "./types";

export type { AxisStats4 };

export interface SnapshotRecipeRecord {
  id: string;
  name: string;
  cuisine: string;
  regionalVariant?: string;
  elemental: ElementalShareVector;
  isUniformElementalStub: boolean;
  esms: EsmsQuantities | null;
  seasons: readonly string[];
  cookingMethods: readonly string[];
  primaryProtein: string;
  totalMinutes: number | null;
  nutrition: VerifiedNutritionSummary;
  diet: RecipeDietarySummary;
  keyIngredients: readonly string[];
  imageUrl?: string;
}

export interface SnapshotCuisineRecord {
  tradition: PublicCuisineTradition;
  elementalSignature: ElementalShareVector;
  flavorProfile: CuisineFlavorVector;
  signatureStrength: number;
  imageUrl?: string;
  recipes: readonly SnapshotRecipeRecord[];
  corpusEsmsMean: EsmsQuantities | null;
}

export interface CuisineCatalogSnapshot {
  totalCatalogRecipes: number;
  totalPublicRecipes: number;
  cuisines: readonly SnapshotCuisineRecord[];
  elementalStats: AxisStats4;
  esmsShareStats: AxisStats4;
}

function resolvePublicRecipeImageUrl(id: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(publicRecipeImageMap, id)) {
    return undefined;
  }
  const value: unknown = Reflect.get(publicRecipeImageMap, id);
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readNonEmptyList(value: unknown, lowercase = false): string[] {
  const arr = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return arr
    .filter((item): item is string => typeof item === "string" && item.length > 0)
    .map((item) => (lowercase ? item.toLowerCase() : item));
}

function readRecipeRecord(
  recipe: Recipe,
  canonicalCuisine: string,
  evaluateDiet: ReturnType<typeof createCatalogDietaryEvaluator>,
): SnapshotRecipeRecord {
  const { vector, isStub } = normalizeElemental(recipe.elementalProperties);
  const rawEsms = readRecipeEsms(recipe);
  const esms: EsmsQuantities | null = rawEsms
    ? { spirit: rawEsms.Spirit, essence: rawEsms.Essence, matter: rawEsms.Matter, substance: rawEsms.Substance }
    : null;
  const ingredientNames = recipe.ingredients.map((ing) => ing.name.trim()).filter((n) => n.length > 0);
  const seasons = readNonEmptyList(recipe.season, true);
  const id = String(recipe.id);
  const imageUrl = recipe.imageUrl ?? recipe.image ?? resolvePublicRecipeImageUrl(id);
  const regionalVariant =
    typeof recipe.regionalVariant === "string" && recipe.regionalVariant.length > 0
      ? recipe.regionalVariant
      : undefined;

  return {
    id,
    name: recipe.name,
    cuisine: canonicalCuisine,
    ...(regionalVariant ? { regionalVariant } : {}),
    elemental: vector,
    isUniformElementalStub: isStub,
    esms,
    seasons: seasons.length > 0 ? seasons : ["all"],
    cookingMethods: readNonEmptyList(recipe.cookingMethod),
    primaryProtein: classifyPrimaryProtein(ingredientNames, recipe.name),
    totalMinutes: parseMinutes(recipe),
    nutrition: verifyRecipeNutrition(recipe),
    diet: evaluateDiet(recipe),
    keyIngredients: ingredientNames.slice(0, 6),
    ...(imageUrl ? { imageUrl } : {}),
  };
}

function buildCuisineRecords(
  grouped: ReadonlyMap<string, SnapshotRecipeRecord[]>,
): { cuisines: SnapshotCuisineRecord[]; elemVectors: Array<[number, number, number, number]> } {
  const elemVectors: Array<[number, number, number, number]> = [];
  const cuisines: SnapshotCuisineRecord[] = PUBLIC_CUISINE_TRADITIONS.map((tradition) => {
    const meta = readMetadataForTradition(tradition.name);
    elemVectors.push([
      meta.elemental.Fire,
      meta.elemental.Water,
      meta.elemental.Earth,
      meta.elemental.Air,
    ]);
    const list = grouped.get(tradition.name) ?? [];
    return {
      tradition,
      elementalSignature: meta.elemental,
      flavorProfile: resolveCuisineFlavorVector(tradition),
      signatureStrength: signatureStrengthFor(tradition.name),
      ...(meta.imageUrl ? { imageUrl: meta.imageUrl } : {}),
      recipes: list,
      corpusEsmsMean: averageEsmsShares(list),
    };
  });
  return { cuisines, elemVectors };
}

function buildSnapshotFromRecipes(recipes: readonly Recipe[]): CuisineCatalogSnapshot {
  const evaluateDiet = createCatalogDietaryEvaluator();
  const grouped = new Map<string, SnapshotRecipeRecord[]>();
  for (const tradition of PUBLIC_CUISINE_TRADITIONS) grouped.set(tradition.name, []);

  let totalPublicRecipes = 0;
  const allEsmsShares: Array<[number, number, number, number]> = [];
  for (const recipe of recipes) {
    const canonical = resolveCanonicalCuisine(recipe.cuisine);
    if (!canonical) continue;
    const record = readRecipeRecord(recipe, canonical, evaluateDiet);
    const bucket = grouped.get(canonical);
    if (!bucket) continue;
    bucket.push(record);
    totalPublicRecipes++;
    if (record.esms) {
      const total =
        record.esms.spirit + record.esms.essence + record.esms.matter + record.esms.substance;
      if (total > 0) {
        allEsmsShares.push([
          record.esms.spirit / total,
          record.esms.essence / total,
          record.esms.matter / total,
          record.esms.substance / total,
        ]);
      }
    }
  }

  const { cuisines, elemVectors } = buildCuisineRecords(grouped);
  return {
    totalCatalogRecipes: recipes.length,
    totalPublicRecipes,
    cuisines,
    elementalStats: computeAxisStats(elemVectors),
    esmsShareStats: computeAxisStats(allEsmsShares),
  };
}

let _cachedSnapshot: CuisineCatalogSnapshot | null = null;
let _cachedRecipeRef: readonly Recipe[] | null = null;

/**
 * Build or return memoized snapshot over `getServerRecipes()`.
 */
export async function getCuisineCatalogSnapshot(): Promise<CuisineCatalogSnapshot> {
  const recipes = await getServerRecipes();
  if (_cachedSnapshot && _cachedRecipeRef === recipes) {
    return _cachedSnapshot;
  }
  const snapshot = buildSnapshotFromRecipes(recipes);
  _cachedRecipeRef = recipes;
  _cachedSnapshot = snapshot;
  return snapshot;
}
