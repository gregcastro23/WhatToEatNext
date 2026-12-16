import type { AmazonFreshIngredientMapping } from "@/data/amazon";
import type { SeasonalEvaluation } from "@/lib/ingredients/recommendationScoring";
import {
  type DerivedIngredientRow,
  type ExplorerFilterCriteria,
  matchesExplorerBaseFilters,
  parseExplorerUrlParams,
} from "../explorerHelpers";

function makeRow(overrides: Partial<DerivedIngredientRow> = {}): DerivedIngredientRow {
  const amazon: AmazonFreshIngredientMapping = {
    ingredient: "Garlic",
    optimizedSearchString: "organic fresh garlic",
    primaryBrand: "365 by Whole Foods",
    categoryNode: "Produce",
    chakraAlignment: "Root",
    asin: "B000000001",
  };
  const seasonalEval: SeasonalEvaluation = {
    isPeakInSeason: true,
    isYearRound: false,
    score: 0.95,
  };
  return {
    ingredient: {
      name: "garlic",
      category: "vegetable",
      elementalProperties: { Fire: 0.5, Water: 0.1, Earth: 0.2, Air: 0.2 },
    },
    displayName: "Garlic",
    dossierHref: "/ingredients/garlic",
    culinary: {
      flavorTags: ["pungent", "savory"],
      commonUses: ["soffritto"],
      cookingMethods: ["sauté"],
      cuisines: ["Italian"],
      pairings: ["olive oil"],
      substitutions: ["shallot"],
      prepTips: [],
    },
    diet: {
      isVegan: "compliant",
      isVegetarian: "compliant",
      reasons: [],
    },
    dominant: "Fire",
    asin: "B000000001",
    amazon,
    score: 0.92,
    matchLabel: "92% match",
    isPeakInSeason: true,
    seasonalEval,
    seasons: ["autumn", "winter"],
    rationale: "Fire transit",
    lookupPending: false,
    searchHaystack: ["garlic", "Garlic", "vegetable", "soffritto"],
    ...overrides,
  };
}

describe("explorerHelpers", () => {
  it("parses valid URL query parameters and ignores invalid choices", () => {
    const choices = {
      categoryIds: new Set(["all", "vegetables", "oils"]),
      aisles: ["all", "Produce", "Pantry"] as const,
      chakras: ["all", "Root", "Heart"] as const,
      seasons: ["all", "spring", "autumn"] as const,
    };

    const valid = parseExplorerUrlParams(
      "?q=garlic&category=vegetables&aisle=Produce&chakra=Root&element=Fire&season=autumn&verified=1&peak=1&pantry=1&diet=vegan&sort=peak_season",
      choices,
    );
    expect(valid).toEqual({
      search: "garlic",
      category: "vegetables",
      amazonCategory: "Produce",
      chakra: "Root",
      element: "Fire",
      season: "autumn",
      verifiedOnly: true,
      peakSeasonOnly: true,
      inPantryOnly: true,
      dietaryFilter: "vegan",
      sortBy: "peak_season",
      openMoreFilters: true,
    });

    const invalid = parseExplorerUrlParams(
      "?category=unknown&aisle=Fake&element=Plasma&diet=paleo&sort=invalid",
      choices,
    );
    expect(invalid.category).toBeUndefined();
    expect(invalid.amazonCategory).toBeUndefined();
    expect(invalid.element).toBeUndefined();
    expect(invalid.dietaryFilter).toBeUndefined();
    expect(invalid.sortBy).toBeUndefined();
  });

  it("filters rows accurately across toggles, diet, season, and search haystack", () => {
    const baseCriteria: ExplorerFilterCriteria = {
      amazonCategory: "all",
      chakra: "all",
      element: "all",
      season: "all",
      verifiedOnly: false,
      peakSeasonOnly: false,
      inPantryOnly: false,
      dietaryFilter: "all",
      trimmedSearch: "",
    };
    const row = makeRow();
    const pantryHit = (name: string): boolean => name === "garlic";

    expect(matchesExplorerBaseFilters(row, baseCriteria, pantryHit)).toBe(true);
    expect(matchesExplorerBaseFilters(row, { ...baseCriteria, element: "Water" }, pantryHit)).toBe(false);
    expect(matchesExplorerBaseFilters(row, { ...baseCriteria, season: "summer" }, pantryHit)).toBe(false);
    expect(matchesExplorerBaseFilters(row, { ...baseCriteria, inPantryOnly: true }, () => false)).toBe(false);
    expect(matchesExplorerBaseFilters(row, { ...baseCriteria, trimmedSearch: "soffritto" }, pantryHit)).toBe(true);
    expect(matchesExplorerBaseFilters(row, { ...baseCriteria, trimmedSearch: "cinnamon" }, pantryHit)).toBe(false);

    const dairyRow = makeRow({
      diet: { isVegan: "non-compliant", isVegetarian: "compliant", reasons: ["dairy"] },
    });
    expect(matchesExplorerBaseFilters(dairyRow, { ...baseCriteria, dietaryFilter: "vegan" }, pantryHit)).toBe(false);
    expect(matchesExplorerBaseFilters(dairyRow, { ...baseCriteria, dietaryFilter: "vegetarian" }, pantryHit)).toBe(true);
  });
});
