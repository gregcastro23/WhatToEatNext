/**
 * Pure runtime wire parser helpers for `ScoredCuisineRecipeWire` inside
 * `GET /api/cuisines/recommend?v=2`.
 * Zero `zod`, `as`, `!`, or `any`.
 */

import type {
  AlchemicalEsmsKey,
  ClassicalElementKey,
  CuisineSubScoreBreakdown,
  ScoreTier,
  ScoreTierLabel,
} from "@/lib/cuisines/scoreScale";
import type {
  RecipeDietarySummary,
  ScoredCuisineRecipeWire,
  VerifiedNutritionSummary,
} from "@/lib/cuisines/types";
import { isPlainObject, readFiniteNumber, readString, readStringArray } from "./wirePrimitives";

export const TIER_LIST: readonly ScoreTier[] = ["S", "A", "B", "C"];
export const TIER_LABEL_LIST: readonly ScoreTierLabel[] = [
  "Prime",
  "Strong",
  "Balanced",
  "Subdued",
];
export const ELEMENT_LIST: readonly ClassicalElementKey[] = [
  "Fire",
  "Water",
  "Earth",
  "Air",
];
export const ESMS_LIST: readonly AlchemicalEsmsKey[] = [
  "Spirit",
  "Essence",
  "Matter",
  "Substance",
];

export function readBool(v: unknown): boolean | undefined {
  return typeof v === "boolean" ? v : undefined;
}

export function readSafeImageUrl(v: unknown): string | undefined {
  const s = readString(v);
  if (!s) return undefined;
  if (s.startsWith("/") && !s.startsWith("//") && !s.includes("..")) {
    return s;
  }
  if (s.startsWith("https://") && !s.includes("..")) {
    return s;
  }
  return undefined;
}

export function readScore(v: unknown): number | undefined {
  const n = readFiniteNumber(v);
  return n !== undefined && n >= 0 && n <= 100 ? n : undefined;
}

export function readNullableFinite(v: unknown): number | null | undefined {
  if (v === null) return null;
  const n = readFiniteNumber(v);
  return n !== undefined && n >= 0 ? n : undefined;
}

export function readEnum<T extends string>(v: unknown, list: readonly T[]): T | undefined {
  const s = readString(v);
  return s !== undefined ? list.find((item) => item === s) : undefined;
}

export function parseBreakdown(v: unknown): CuisineSubScoreBreakdown | undefined {
  if (!isPlainObject(v)) return undefined;
  const elemental = readScore(v.elemental);
  const esms = readScore(v.esms);
  const planetaryTransit = readScore(v.planetaryTransit);
  const seasonal = readScore(v.seasonal);
  const culturalCoherence = readScore(v.culturalCoherence);
  if (
    elemental === undefined ||
    esms === undefined ||
    planetaryTransit === undefined ||
    seasonal === undefined ||
    culturalCoherence === undefined
  ) {
    return undefined;
  }
  return { elemental, esms, planetaryTransit, seasonal, culturalCoherence };
}

function parseNutrition(v: unknown): VerifiedNutritionSummary | undefined {
  if (!isPlainObject(v)) return undefined;
  const hasVerifiedNutrition = readBool(v.hasVerifiedNutrition);
  const hasVerifiedSodium = readBool(v.hasVerifiedSodium);
  const calories = readNullableFinite(v.calories);
  const proteinG = readNullableFinite(v.proteinG);
  const carbsG = readNullableFinite(v.carbsG);
  const fatG = readNullableFinite(v.fatG);
  const fiberG = readNullableFinite(v.fiberG);
  const sodiumMg = readNullableFinite(v.sodiumMg);
  if (
    hasVerifiedNutrition === undefined ||
    hasVerifiedSodium === undefined ||
    calories === undefined ||
    proteinG === undefined ||
    carbsG === undefined ||
    fatG === undefined ||
    fiberG === undefined ||
    sodiumMg === undefined
  ) {
    return undefined;
  }
  return {
    hasVerifiedNutrition,
    hasVerifiedSodium,
    calories: hasVerifiedNutrition ? calories : null,
    proteinG: hasVerifiedNutrition ? proteinG : null,
    carbsG: hasVerifiedNutrition ? carbsG : null,
    fatG: hasVerifiedNutrition ? fatG : null,
    fiberG: hasVerifiedNutrition ? fiberG : null,
    sodiumMg: hasVerifiedSodium ? sodiumMg : null,
  };
}

function parseDiet(v: unknown): RecipeDietarySummary | undefined {
  if (!isPlainObject(v)) return undefined;
  const vegan = readBool(v.vegan);
  const vegetarian = readBool(v.vegetarian);
  const glutenFree = readBool(v.glutenFree);
  const dairyFree = readBool(v.dairyFree);
  if (
    vegan === undefined ||
    vegetarian === undefined ||
    glutenFree === undefined ||
    dairyFree === undefined
  ) {
    return undefined;
  }
  return { vegan, vegetarian, glutenFree, dairyFree };
}

export function parseRecipe(v: unknown): ScoredCuisineRecipeWire | undefined {
  if (!isPlainObject(v)) return undefined;
  const id = readString(v.id);
  const name = readString(v.name);
  const cuisine = readString(v.cuisine);
  const overallScore = readScore(v.overallScore);
  const tier = readEnum(v.tier, TIER_LIST);
  const tierLabel = readEnum(v.tierLabel, TIER_LABEL_LIST);
  const breakdown = parseBreakdown(v.breakdown);
  const dominantElement = readEnum(v.dominantElement, ELEMENT_LIST);
  const primaryProtein = readString(v.primaryProtein);
  const totalMinutes = readNullableFinite(v.totalMinutes);
  const nutrition = parseNutrition(v.nutrition);
  const diet = parseDiet(v.diet);
  const rationale = readString(v.rationale);
  if (
    !id || !name || !cuisine || overallScore === undefined || !tier || !tierLabel ||
    !breakdown || !dominantElement || !primaryProtein || totalMinutes === undefined ||
    !nutrition || !diet || rationale === undefined
  ) {
    return undefined;
  }
  const regionalVariant = readString(v.regionalVariant);
  const dominantEsms = readEnum(v.dominantEsms, ESMS_LIST);
  const imageUrl = readSafeImageUrl(v.imageUrl);
  return {
    id, name, cuisine,
    ...(regionalVariant ? { regionalVariant } : {}),
    overallScore, tier, tierLabel, breakdown, dominantElement,
    ...(dominantEsms ? { dominantEsms } : {}),
    primaryProtein,
    cookingMethods: readStringArray(v.cookingMethods),
    totalMinutes, nutrition, diet,
    keyIngredients: readStringArray(v.keyIngredients),
    ...(imageUrl ? { imageUrl } : {}),
    rationale,
  };
}

export function parseRecipesList(v: unknown): ScoredCuisineRecipeWire[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: ScoredCuisineRecipeWire[] = [];
  for (const item of v) {
    const parsed = parseRecipe(item);
    if (parsed) out.push(parsed);
  }
  return v.length > 0 && out.length === 0 ? undefined : out;
}
