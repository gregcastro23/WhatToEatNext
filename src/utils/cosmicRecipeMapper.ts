/**
 * Adapts the generator's `CosmicRecipe` into the `MonicaOptimizedRecipe` shape
 * consumed by `/generated-recipe/[id]` and `RecipeCard`. We don't fabricate
 * monica/seasonal metadata — those fields remain empty placeholders; the
 * destination page already guards each section with optional chaining.
 *
 * @file src/utils/cosmicRecipeMapper.ts
 */

import type { MonicaOptimizedRecipe } from "@/data/unified/recipeBuilding";
import type { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import type { RecipeIngredient } from "@/types/recipe";
import { recipeAmount } from "@/utils/recipeAmount";
import type { z } from "zod";

export type CosmicRecipe = z.infer<typeof cosmicRecipeSchema>;

export function mapCosmicToStoreRecipe(
  cosmic: CosmicRecipe,
  cuisineHint?: string,
): MonicaOptimizedRecipe {
  const id = `cosmic-${Date.now()}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const elementalRaw = cosmic.elementalBalance;
  // One scale for the whole recipe: a score of 1 out of 100 must not read as 100%.
  const scale = Object.values(elementalRaw).some((v) => Number(v) > 1) ? 100 : 1;
  const normalize = (v: number | undefined): number => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n / scale : 0;
  };
  const elementalProperties = {
    Fire: normalize(elementalRaw.fire),
    Water: normalize(elementalRaw.water),
    Earth: normalize(elementalRaw.earth),
    Air: normalize(elementalRaw.air),
  };

  const ingredients: RecipeIngredient[] = cosmic.ingredients.map((ing) => ({
    name: ing.name,
    // Three decimals, so a third of a cup prints as 0.333.
    amount: Math.round(recipeAmount(ing.quantity) * 1000) / 1000,
    unit: ing.unit,
    ...(ing.household_description ? { notes: ing.household_description } : {}),
  }));

  const instructions: string[] = cosmic.steps
    .slice()
    .sort((a, b) => a.step_number - b.step_number)
    .map((step) => step.instruction)
    .filter(Boolean);

  const cuisine = cosmic.cuisine.trim() !== "" ? cosmic.cuisine : (cuisineHint ?? "Fusion");
  const totalMinutes = cosmic.total_time;

  const nutrition = {
    calories: cosmic.nutrition.calories,
    protein: cosmic.nutrition.protein,
    carbs: cosmic.nutrition.carbohydrates,
    fat: cosmic.nutrition.fat,
  };

  return {
    id,
    name: cosmic.title,
    description: cosmic.short_description,
    cuisine,
    mealType: cosmic.tags.meal_type ? [cosmic.tags.meal_type] : [],
    prepTime: `${totalMinutes} min`,
    numberOfServings: cosmic.yields,
    ingredients,
    instructions,
    elementalProperties,
    nutrition,
    monicaOptimization: {
      originalMonica: null,
      optimizedMonica: 0,
      optimizationScore: 0,
      temperatureAdjustments: [],
      timingAdjustments: [],
      intensityModifications: [],
      planetaryTimingRecommendations: cosmic.astro_explanation.correspondences,
    },
    seasonalAdaptation: {
      currentSeason: "spring",
      seasonalScore: 0,
      seasonalIngredientSubstitutions: [],
      seasonalCookingMethodAdjustments: [],
    },
    cuisineIntegration: {
      authenticity: 0,
      fusionPotential: 0,
      culturalNotes: [cosmic.astro_explanation.summary],
      traditionalVariations: [],
      modernAdaptations: [],
    },
    nutritionalOptimization: {
      alchemicalNutrition: {
        spiritNutrients: [],
        essenceNutrients: [],
        matterNutrients: [],
        substanceNutrients: [],
      },
      elementalNutrition: elementalProperties,
      kalchmNutritionalBalance: 0,
      monicaNutritionalHarmony: 0,
    },
  };
}
