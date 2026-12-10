/** @jest-environment node */

import type { EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import { getCuisineCatalogSnapshot } from "../cuisineCatalogSnapshot";
import {
  extractObserverCalendar,
  getCuisineOverhaulRecommendations,
} from "../cuisineRecommendationService";
import { scoreCuisineOverhaul } from "../cuisineScoringEngine";
import { diversifyRecipesMmr, type MmrRecipeCandidate } from "../mmrDiversify";
import { EMPTY_CUISINE_FILTERS } from "../scoreScale";
import type { CuisineScoringContext } from "../cuisineScoringEngine";
import type { ScoredCuisineRecipeWire } from "../types";

const FIXED_DATE = new Date("2026-05-15T18:00:00.000Z");

function buildSyntheticContext(
  skyElementals: { Fire: number; Water: number; Earth: number; Air: number },
  skyEsms: EsmsQuantities,
): CuisineScoringContext {
  return {
    skyElementals,
    skyEsms,
    planetaryPositions: {
      Sun: { sign: "Taurus", degree: 24, isRetrograde: false },
      Moon: { sign: "Cancer", degree: 12, isRetrograde: false },
    },
    planetaryHour: "Sun",
    planetaryDay: "Sun",
    season: "spring",
    isDiurnal: true,
    hour: 14,
    userElementalBias: skyElementals,
    userNatalEsms: skyEsms,
  };
}

function makeCandidate(
  id: string,
  primaryProtein: string,
  overallScore: number,
  cuisine = "Indian",
): ScoredCuisineRecipeWire & MmrRecipeCandidate {
  return {
    id,
    name: `Recipe ${id}`,
    cuisine,
    overallScore,
    tier: "A",
    tierLabel: "Strong",
    breakdown: {
      elemental: overallScore,
      esms: overallScore,
      planetaryTransit: overallScore,
      seasonal: overallScore,
      culturalCoherence: overallScore,
    },
    dominantElement: "Fire",
    dominantEsms: "Spirit",
    primaryProtein,
    cookingMethods: [id === "3" ? "steaming" : "roasting"],
    totalMinutes: 30,
    nutrition: {
      hasVerifiedNutrition: true,
      hasVerifiedSodium: true,
      calories: 380,
      proteinG: 26,
      carbsG: 30,
      fatG: 14,
      fiberG: 6,
      sodiumMg: 210,
    },
    diet: { vegan: false, vegetarian: false, glutenFree: true, dairyFree: true },
    keyIngredients: ["garlic", "ginger", primaryProtein],
    elemental: { Fire: 0.7, Water: 0.1, Earth: 0.1, Air: 0.1 },
    rationale: "Calibrated test fixture.",
  };
}

describe("cuisineScoringEngine overhaul", () => {
  it("produces deterministic calibrated scores across all 15 public cuisines", async () => {
    const first = await getCuisineOverhaulRecommendations(new URLSearchParams("v=2"), FIXED_DATE);
    const second = await getCuisineOverhaulRecommendations(new URLSearchParams("v=2"), FIXED_DATE);

    expect(first.scoredCuisines).toEqual(second.scoredCuisines);
    expect(first.scoredCuisines).toHaveLength(15);
    expect(first.filterSummary.totalPublicRecipes).toBe(578);

    const names = first.scoredCuisines.map((c) => c.cuisine);
    expect(names).not.toContain("HSCA");
    expect(names).not.toContain("hsca");

    const indian = first.scoredCuisines.find((c) => c.cuisine === "Indian");
    expect(indian?.totalRecipeCount).toBe(39);

    const scores = first.scoredCuisines.map((c) => c.overallScore);
    const spread = Math.max(...scores) - Math.min(...scores);
    expect(spread).toBeGreaterThanOrEqual(20);
    for (const c of first.scoredCuisines) {
      expect(c.overallScore).toBeGreaterThanOrEqual(0);
      expect(c.overallScore).toBeLessThanOrEqual(100);
      expect(["S", "A", "B", "C"]).toContain(c.tier);
    }
  });

  it("keeps Classical Elements orthogonal to Alchemical ESMS", async () => {
    const snapshot = await getCuisineCatalogSnapshot();
    const fireDominant = { Fire: 0.85, Water: 0.05, Earth: 0.05, Air: 0.05 };
    const waterDominant = { Fire: 0.05, Water: 0.85, Earth: 0.05, Air: 0.05 };
    const spiritDominant: EsmsQuantities = { spirit: 0.85, essence: 0.05, matter: 0.05, substance: 0.05 };
    const essenceDominant: EsmsQuantities = { spirit: 0.05, essence: 0.85, matter: 0.05, substance: 0.05 };

    const fireSpirit = scoreCuisineOverhaul(
      snapshot,
      buildSyntheticContext(fireDominant, spiritDominant),
      EMPTY_CUISINE_FILTERS,
    );
    const waterSpirit = scoreCuisineOverhaul(
      snapshot,
      buildSyntheticContext(waterDominant, spiritDominant),
      EMPTY_CUISINE_FILTERS,
    );
    const fireEssence = scoreCuisineOverhaul(
      snapshot,
      buildSyntheticContext(fireDominant, essenceDominant),
      EMPTY_CUISINE_FILTERS,
    );

    const mexicanFireSpirit = fireSpirit.scoredCuisines.find((c) => c.cuisine === "Mexican");
    const mexicanWaterSpirit = waterSpirit.scoredCuisines.find((c) => c.cuisine === "Mexican");
    const mexicanFireEssence = fireEssence.scoredCuisines.find((c) => c.cuisine === "Mexican");

    expect(mexicanFireSpirit).toBeDefined();
    expect(mexicanWaterSpirit).toBeDefined();
    expect(mexicanFireEssence).toBeDefined();
    if (!mexicanFireSpirit || !mexicanWaterSpirit || !mexicanFireEssence) return;

    // Varying elements shifts elemental sub-score without changing the cuisine's dominant ESMS signature
    expect(mexicanFireSpirit.breakdown.elemental).not.toBe(mexicanWaterSpirit.breakdown.elemental);
    expect(mexicanFireSpirit.dominantEsms).toBe(mexicanWaterSpirit.dominantEsms);
    // Varying ESMS shifts ESMS alignment without altering the cuisine's dominant element signature
    expect(mexicanFireSpirit.breakdown.esms).not.toBe(mexicanFireEssence.breakdown.esms);
    expect(mexicanFireSpirit.dominantElement).toBe(mexicanFireEssence.dominantElement);
  });

  it("couples top-down intrinsic score with bottom-up qualifying recipe count", async () => {
    const strictVeganProtein = new URLSearchParams("v=2&vegan=1&highProtein=1");
    const result = await getCuisineOverhaulRecommendations(strictVeganProtein, FIXED_DATE);

    const zeroQualifying = result.scoredCuisines.filter((c) => c.qualifyingRecipeCount === 0);
    const withQualifying = result.scoredCuisines.filter((c) => c.qualifyingRecipeCount > 0);

    expect(withQualifying.length).toBeGreaterThan(0);
    expect(zeroQualifying.length).toBeGreaterThan(0);

    for (const z of zeroQualifying) {
      expect(z.empiricalRecipeScore).toBe(0);
      expect(z.overallScore).toBeLessThanOrEqual(z.intrinsicScore * 0.25 + 0.1);
    }

    const lastWithIndex = result.scoredCuisines.reduce(
      (acc, c, idx) => (c.qualifyingRecipeCount > 0 ? idx : acc),
      -1,
    );
    const firstZeroIndex = result.scoredCuisines.findIndex((c) => c.qualifyingRecipeCount === 0);
    expect(lastWithIndex).toBeLessThan(firstZeroIndex);
  });

  it("applies MMR diversity to prevent near-duplicate protein domination", () => {
    const pool = [
      makeCandidate("1", "chicken", 86.0),
      makeCandidate("2", "chicken", 85.4),
      makeCandidate("3", "lentil", 83.2),
      makeCandidate("4", "tofu", 81.0),
    ];

    const selected = diversifyRecipesMmr(pool, 3, 0.78, false);
    expect(selected.map((r) => r.id)).toEqual(["1", "3", "4"]);
  });

  it("resolves observer calendar deterministically and maintains wide unpersonalized spread across UTC hours", async () => {
    expect(extractObserverCalendar(FIXED_DATE)).toEqual({
      hour: 14,
      planetaryDay: "Venus",
      season: "spring",
    });

    const instants = [
      "2026-05-15T06:00:00.000Z",
      "2026-05-15T12:00:00.000Z",
      "2026-05-15T18:00:00.000Z",
      "2026-05-16T00:00:00.000Z",
    ];
    for (const iso of instants) {
      const res = await getCuisineOverhaulRecommendations(new URLSearchParams("v=2"), new Date(iso));
      const scores = res.scoredCuisines.map((c) => c.overallScore);
      const spread = Math.max(...scores) - Math.min(...scores);
      expect(spread).toBeGreaterThanOrEqual(18);
    }
  });

  it("populates verified /api/assets/recipes/*.webp imageUrls on public snapshot recipes", async () => {
    const snap = await getCuisineCatalogSnapshot();
    const withImage = snap.cuisines
      .flatMap((c) => c.recipes)
      .filter((r) => typeof r.imageUrl === "string" && r.imageUrl.startsWith("/api/assets/recipes/"));
    expect(withImage.length).toBe(572);
  });
});
