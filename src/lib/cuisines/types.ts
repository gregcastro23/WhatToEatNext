/**
 * Wire and domain types for the Cuisine Recommender v2 overhaul.
 * Pure type definitions (zero runtime imports).
 */

import type {
  AlchemicalEsmsKey,
  ClassicalElementKey,
  CuisineFilterKey,
  CuisineSubScoreBreakdown,
  ScoreTier,
  ScoreTierLabel,
} from "./scoreScale";

export interface CuisineFlavorVector {
  spicy: number;
  umami: number;
  salty: number;
  sweet: number;
  sour: number;
  bitter: number;
}

export interface ElementalShareVector {
  Fire: number;
  Water: number;
  Earth: number;
  Air: number;
}

export interface VerifiedNutritionSummary {
  hasVerifiedNutrition: boolean;
  hasVerifiedSodium: boolean;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sodiumMg: number | null;
}

export interface RecipeDietarySummary {
  vegan: boolean;
  vegetarian: boolean;
  glutenFree: boolean;
  dairyFree: boolean;
}

export interface ScoredCuisineRecipeWire {
  id: string;
  name: string;
  cuisine: string;
  regionalVariant?: string;
  overallScore: number;
  tier: ScoreTier;
  tierLabel: ScoreTierLabel;
  breakdown: CuisineSubScoreBreakdown;
  dominantElement: ClassicalElementKey;
  dominantEsms?: AlchemicalEsmsKey;
  primaryProtein: string;
  cookingMethods: string[];
  totalMinutes: number | null;
  nutrition: VerifiedNutritionSummary;
  diet: RecipeDietarySummary;
  keyIngredients: string[];
  imageUrl?: string;
  rationale: string;
}

export interface ScoredCuisineWire {
  id: string;
  cuisine: string;
  region: string;
  planet: string;
  rulingPlanets: string[];
  isRetrograde: boolean;
  overallScore: number;
  intrinsicScore: number;
  empiricalRecipeScore: number;
  tier: ScoreTier;
  tierLabel: ScoreTierLabel;
  breakdown: CuisineSubScoreBreakdown;
  dominantElement: ClassicalElementKey;
  dominantEsms: AlchemicalEsmsKey;
  elementalSignature: ElementalShareVector;
  flavorProfile: CuisineFlavorVector;
  totalRecipeCount: number;
  qualifyingRecipeCount: number;
  optimalTiming: string;
  reasoning: string;
  culturalPrinciple: string;
  imageUrl?: string;
  topRecipes: ScoredCuisineRecipeWire[];
}

export interface CuisineSkyContextWire {
  dominantElement: ClassicalElementKey;
  dominantEsms: AlchemicalEsmsKey;
  planetaryHour: string;
  planetaryDay: string;
  season: string;
  isDiurnal: boolean;
}

export interface CuisineFilterSummaryWire {
  activeFilters: CuisineFilterKey[];
  totalPublicRecipes: number;
  qualifyingRecipes: number;
  qualifyingCuisines: number;
}

export interface CuisineOverhaulWireResponse {
  success: boolean;
  version: 2;
  source: "overhaul-v2";
  personalized: boolean;
  calculatedAt: string;
  skyContext: CuisineSkyContextWire;
  filterSummary: CuisineFilterSummaryWire;
  scoredCuisines: ScoredCuisineWire[];
  topRecipesCrossCuisine: ScoredCuisineRecipeWire[];
}
