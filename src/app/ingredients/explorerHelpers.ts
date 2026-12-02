/**
 * Pure filtering, URL-state parsing, and row-derivation helpers for `IngredientsExplorer`.
 */

import {
  getAmazonFreshMapping,
  normalizeAmazonIngredientKey,
  type AmazonFreshIngredientMapping,
} from "@/data/amazon";
import { resolveAsin } from "@/data/amazon/ingredientAsins";
import { formatIngredientDisplayName } from "@/lib/ingredients/coverageQuality";
import { ingredientHref, ingredientSlug } from "@/lib/ingredients/ingredientSlug";
import {
  buildMatchRationale,
  evaluateSeasonality,
  normalizeSeasonList,
  scoreIngredientForMoment,
  type MomentScoringContext,
  type SeasonalEvaluation,
  type SeasonalityInput,
} from "@/lib/ingredients/recommendationScoring";
import type { Ingredient } from "@/types";
import type { AmazonSearchResult } from "@/types/amazon";
import { classifyIngredientDiet, type DietaryClassification } from "@/utils/ingredientDietaryClassification";
import { looseIncludes } from "@/utils/searchNormalize";

export type ExplorerIngredient = Ingredient & {
  slug?: string;
  subcategory?: string;
  subCategory?: string;
  season?: SeasonalityInput;
};

export type SortOption = "best" | "peak_season" | "cart_ready" | "alpha";
export type DietaryFilter = "all" | "vegan" | "vegetarian";
export type ElementKey = "Fire" | "Water" | "Earth" | "Air";

export interface CulinaryDetailsSummary {
  flavorTags: string[];
  flavorNotes?: string;
  commonUses: string[];
  cookingMethods: string[];
  cuisines: string[];
  pairings: string[];
  substitutions: string[];
  storageSummary?: string;
  prepTips: string[];
}

export interface DerivedIngredientRow {
  ingredient: ExplorerIngredient;
  displayName: string;
  dossierHref: string;
  culinary: CulinaryDetailsSummary;
  diet: DietaryClassification;
  dominant: ElementKey;
  asin: string | null;
  asinSource?: AmazonSearchResult["source"];
  amazon: AmazonFreshIngredientMapping;
  lookup?: AmazonSearchResult;
  score: number;
  isPeakInSeason: boolean;
  seasonalEval: SeasonalEvaluation;
  seasons: string[];
  rationale: string;
  lookupPending: boolean;
  searchHaystack: string[];
}

export interface ExplorerUrlChoices<A extends string, C extends string, S extends string> {
  categoryIds: ReadonlySet<string>;
  aisles: readonly A[];
  chakras: readonly C[];
  seasons: readonly S[];
}

export interface ParsedExplorerUrlPatch<A extends string, C extends string, S extends string> {
  search?: string;
  category?: string;
  amazonCategory?: A;
  chakra?: C;
  element?: ElementKey;
  season?: S;
  verifiedOnly?: boolean;
  peakSeasonOnly?: boolean;
  inPantryOnly?: boolean;
  dietaryFilter?: DietaryFilter;
  sortBy?: SortOption;
  openMoreFilters: boolean;
}

/** Return true when `val` is a supported explorer sort option. */
export function isSortOption(val: string | null): val is SortOption {
  return val === "best" || val === "peak_season" || val === "cart_ready" || val === "alpha";
}

function isDietOpt(val: string | null): val is DietaryFilter {
  return val === "all" || val === "vegan" || val === "vegetarian";
}

function isElemOpt(val: string | null): val is ElementKey {
  return val === "Fire" || val === "Water" || val === "Earth" || val === "Air";
}

function matchChoice<T extends string>(val: string | null, choices: readonly T[]): T | undefined {
  return val ? choices.find((c) => c === val) : undefined;
}

/** Parse explorer query string parameters into validated initial filter overrides. */
export function parseExplorerUrlParams<A extends string, C extends string, S extends string>(
  searchStr: string,
  choices: ExplorerUrlChoices<A, C, S>,
): ParsedExplorerUrlPatch<A, C, S> {
  const params = new URLSearchParams(searchStr);
  const q = params.get("q");
  const cat = params.get("category");
  const aisle = matchChoice(params.get("aisle"), choices.aisles);
  const chakra = matchChoice(params.get("chakra"), choices.chakras);
  const elementParam = params.get("element");
  const season = matchChoice(params.get("season"), choices.seasons);
  const verified = params.get("verified") === "1";
  const sort = params.get("sort");
  const diet = params.get("diet");
  return {
    ...(q ? { search: q } : {}),
    ...(cat && choices.categoryIds.has(cat) ? { category: cat } : {}),
    ...(aisle ? { amazonCategory: aisle } : {}),
    ...(chakra ? { chakra } : {}),
    ...(isElemOpt(elementParam) ? { element: elementParam } : {}),
    ...(season ? { season } : {}),
    ...(verified ? { verifiedOnly: true } : {}),
    ...(params.get("peak") === "1" ? { peakSeasonOnly: true } : {}),
    ...(params.get("pantry") === "1" ? { inPantryOnly: true } : {}),
    ...(isDietOpt(diet) ? { dietaryFilter: diet } : {}),
    ...(isSortOption(sort) ? { sortBy: sort } : {}),
    openMoreFilters: Boolean(
      params.get("aisle") ?? params.get("chakra") ?? elementParam ?? params.get("season") ?? (verified ? "1" : undefined),
    ),
  };
}

/** Derive precomputed Amazon, seasonal, alignment, and search fields for one ingredient row. */
export function deriveIngredientRow(
  ing: ExplorerIngredient,
  culinary: CulinaryDetailsSummary,
  currentSeason: string,
  skyContext: MomentScoringContext,
  amazonLookups: Readonly<Record<string, AmazonSearchResult>>,
  lookupStatus: "idle" | "loading" | "rate_limited" | "error",
): DerivedIngredientRow {
  const displayName = formatIngredientDisplayName(ing.name);
  const rawSeason = ing.seasonality ?? ing.season;
  const staticAsin = resolveAsin(ing.name);
  const liveLookup = amazonLookups[normalizeAmazonIngredientKey(ing.name)];
  const asin = staticAsin ?? liveLookup?.asin ?? null;
  const amazon = getAmazonFreshMapping(ing, asin);
  const scored = scoreIngredientForMoment(
    {
      name: ing.name,
      category: ing.category,
      ...(ing.subcategory ? { subcategory: ing.subcategory } : {}),
      elementalProperties: ing.elementalProperties,
      ...(ing.qualities ? { qualities: ing.qualities } : {}),
      ...(rawSeason !== undefined ? { seasonality: rawSeason } : {}),
    },
    skyContext,
  );
  const asinSource = staticAsin ? "verified_static_asin_map" : liveLookup?.source;
  const searchHaystack = [
    ing.name, displayName, ing.category, ing.subcategory, ing.description,
    amazon.optimizedSearchString, amazon.primaryBrand, amazon.categoryNode, amazon.chakraAlignment,
    ...culinary.flavorTags, ...culinary.cookingMethods, ...culinary.pairings,
    ...culinary.substitutions, ...culinary.commonUses,
  ].filter((field): field is string => typeof field === "string" && field.length > 0);
  return {
    ingredient: ing, displayName, dossierHref: ingredientHref(ing.slug ?? ingredientSlug(ing.name)),
    culinary, diet: classifyIngredientDiet(ing), dominant: scored.dominantElement, asin,
    ...(asinSource !== undefined ? { asinSource } : {}),
    amazon, ...(liveLookup !== undefined ? { lookup: liveLookup } : {}),
    score: scored.score, isPeakInSeason: scored.isInSeason,
    seasonalEval: evaluateSeasonality(rawSeason, currentSeason), seasons: normalizeSeasonList(rawSeason),
    rationale: buildMatchRationale(scored, skyContext),
    lookupPending: lookupStatus === "loading" && !staticAsin && !liveLookup, searchHaystack,
  };
}

export interface ExplorerFilterCriteria {
  amazonCategory: string;
  chakra: string;
  element: "all" | ElementKey;
  season: string;
  verifiedOnly: boolean;
  peakSeasonOnly: boolean;
  inPantryOnly: boolean;
  dietaryFilter: DietaryFilter;
  trimmedSearch: string;
}

function matchesDietaryFilter(diet: DietaryClassification, filter: DietaryFilter): boolean {
  if (filter === "vegan") return diet.isVegan === "compliant";
  if (filter === "vegetarian") {
    return diet.isVegetarian === "compliant" || diet.isVegan === "compliant";
  }
  return true;
}

/** Return true when a derived row satisfies all active secondary, dietary, and search filters. */
export function matchesExplorerBaseFilters(
  row: DerivedIngredientRow,
  criteria: ExplorerFilterCriteria,
  hasPantryItem: (name: string) => boolean,
): boolean {
  if (criteria.amazonCategory !== "all" && row.amazon.categoryNode !== criteria.amazonCategory) return false;
  if (criteria.chakra !== "all" && row.amazon.chakraAlignment !== criteria.chakra) return false;
  if (criteria.element !== "all" && row.dominant !== criteria.element) return false;
  if (criteria.season !== "all" && !row.seasons.includes(criteria.season)) return false;
  if (criteria.verifiedOnly && !row.asin) return false;
  if (criteria.peakSeasonOnly && !row.isPeakInSeason) return false;
  if (criteria.inPantryOnly && !hasPantryItem(row.ingredient.name)) return false;
  if (!matchesDietaryFilter(row.diet, criteria.dietaryFilter)) return false;
  if (criteria.trimmedSearch && !row.searchHaystack.some((f) => looseIncludes(f, criteria.trimmedSearch))) {
    return false;
  }
  return true;
}
