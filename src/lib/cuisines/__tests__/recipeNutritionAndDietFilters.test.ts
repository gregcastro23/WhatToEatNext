/** @jest-environment node */

import type { Recipe } from "@/types/recipe";
import { getCuisineOverhaulRecommendations } from "../cuisineRecommendationService";
import { matchesCuisineFilters, verifyRecipeNutrition } from "../recipeNutritionGate";
import { EMPTY_CUISINE_FILTERS } from "../scoreScale";

const FIXED_DATE = new Date("2026-05-15T18:00:00.000Z");

function buildSyntheticRecipe(overrides: Partial<Recipe>): Recipe {
  return {
    id: "test-recipe",
    name: "Test Recipe",
    cuisine: "Indian",
    ingredients: [
      { name: "spinach", amount: 200, unit: "g" },
      { name: "paneer", amount: 150, unit: "g" },
    ],
    instructions: ["Simmer gently."],
    cookingMethod: "simmering",
    nutrition: {
      calories: 380,
      protein: 28,
      carbs: 18,
      fat: 22,
      fiber: 6,
      sodium: 210,
      dailyValue: { sodium: 9 },
    },
    ...overrides,
  };
}

describe("recipeNutritionGate & sodium/dietary filters", () => {
  it("accepts verified plausible nutrition including positive sodium under threshold", () => {
    const recipe = buildSyntheticRecipe({});
    const summary = verifyRecipeNutrition(recipe);

    expect(summary.hasVerifiedNutrition).toBe(true);
    expect(summary.hasVerifiedSodium).toBe(true);
    expect(summary.sodiumMg).toBe(210);

    expect(
      matchesCuisineFilters(
        {
          nutrition: summary,
          diet: { vegan: false, vegetarian: true, glutenFree: true, dairyFree: false },
          totalMinutes: 25,
        },
        { ...EMPTY_CUISINE_FILTERS, lowSodium: true, highProtein: true, lighterCalorie: true, quick: true },
      ),
    ).toBe(true);
  });

  it("refuses zero/missing/NaN/below-floor sodium stubs for lowSodium and strictLowSodium", () => {
    const zeroSodiumWithoutDaily = buildSyntheticRecipe({
      nutrition: { calories: 340, protein: 12, carbs: 42, fat: 10, fiber: 4, sodium: 0 },
    });
    const missingSodium = buildSyntheticRecipe({
      nutrition: { calories: 340, protein: 12, carbs: 42, fat: 10, fiber: 4 },
    });
    const nanSodium = buildSyntheticRecipe({
      nutrition: { calories: 340, protein: 12, carbs: 42, fat: 10, sodium: Number.NaN },
    });
    const subFloorSodium = buildSyntheticRecipe({
      nutrition: { calories: 340, protein: 12, carbs: 42, fat: 10, sodium: 0.4 },
    });
    const singleIngredientStub = buildSyntheticRecipe({
      ingredients: [{ name: "clams", amount: 4, unit: "kg" }],
    });

    for (const candidate of [
      zeroSodiumWithoutDaily,
      missingSodium,
      nanSodium,
      subFloorSodium,
      singleIngredientStub,
    ]) {
      const verified = verifyRecipeNutrition(candidate);
      expect(verified.hasVerifiedSodium).toBe(false);

      const item = {
        nutrition: verified,
        diet: { vegan: true, vegetarian: true, glutenFree: true, dairyFree: true },
        totalMinutes: 20,
      };
      expect(matchesCuisineFilters(item, { ...EMPTY_CUISINE_FILTERS, lowSodium: true })).toBe(false);
      expect(matchesCuisineFilters(item, { ...EMPTY_CUISINE_FILTERS, strictLowSodium: true })).toBe(false);
    }
  });

  it("excludes known catalog zero-sodium stubs under lowSodium and enforces threshold", async () => {
    const lowNa = await getCuisineOverhaulRecommendations(
      new URLSearchParams("v=2&lowSodium=1"),
      FIXED_DATE,
    );
    const stubNames = new Set([
      "Authentic New England Clam Chowder",
      "Authentic Som Tam",
      "Loukoumades",
      "Basbousa",
      "Che Ba Mau",
    ]);

    const allReturnedRecipes = lowNa.scoredCuisines.flatMap((c) => c.topRecipes);
    expect(allReturnedRecipes.length).toBeGreaterThan(20);
    for (const recipe of allReturnedRecipes) {
      expect(stubNames.has(recipe.name)).toBe(false);
      expect(recipe.nutrition.hasVerifiedSodium).toBe(true);
      expect(recipe.nutrition.sodiumMg).not.toBeNull();
      expect(recipe.nutrition.sodiumMg ?? 9999).toBeLessThanOrEqual(480);
    }
  });

  it("enforces vegan and glutenFree dietary filters consistently", async () => {
    const result = await getCuisineOverhaulRecommendations(
      new URLSearchParams("v=2&vegan=1&glutenFree=1"),
      FIXED_DATE,
    );
    const returned = result.scoredCuisines.flatMap((c) => c.topRecipes);
    expect(returned.length).toBeGreaterThan(10);

    for (const recipe of returned) {
      expect(recipe.diet.vegan).toBe(true);
      expect(recipe.diet.vegetarian).toBe(true);
      expect(recipe.diet.dairyFree).toBe(true);
      expect(recipe.diet.glutenFree).toBe(true);
    }
  });
});
