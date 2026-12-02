import { findCategoryDefinition, ingredientFamilySignature } from "@/lib/ingredients/ingredientTaxonomy";
import { getBuilderIngredients } from "../builderIngredientCatalog";
import { computeSuggestions } from "../ingredientSuggestionScoring";

describe("builderIngredientCatalog & ingredientSuggestionScoring", () => {
  const catalog = getBuilderIngredients();

  it("loads curated canonical ingredients including unified-only staples and proper beverage taxonomy", () => {
    expect(catalog.length).toBeGreaterThan(940);
    const byLower = new Map(catalog.map((i) => [i.name.toLowerCase(), i]));
    expect(byLower.get("chicken egg")?.category).toBe("protein");
    expect(byLower.get("black beans")?.category).toBe("protein");
    expect(byLower.get("oat milk")?.category).toBe("beverage");
  });

  it("returns empty suggestions when no ingredients are selected", () => {
    expect(computeSuggestions([], catalog)).toEqual([]);
  });

  it("suggests up to 8 diverse, non-duplicate, meal-balancing pairings", () => {
    const salmon = catalog.find((i) => i.name.toLowerCase() === "salmon");
    expect(salmon).toBeDefined();
    if (!salmon) return;

    const suggestions = computeSuggestions(
      [{ name: salmon.name, category: salmon.category, elementalProperties: salmon.elementalProperties }],
      catalog,
    );

    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.length).toBeLessThanOrEqual(8);

    // No family repeats and at most 2 per category
    const families = new Set<string>();
    const catCounts = new Map<string, number>();
    for (const s of suggestions) {
      const fam = ingredientFamilySignature(s.ingredient.name);
      expect(families.has(fam)).toBe(false);
      families.add(fam);
      const catId = findCategoryDefinition(s.ingredient.category).id;
      const count = (catCounts.get(catId) ?? 0) + 1;
      expect(count).toBeLessThanOrEqual(2);
      catCounts.set(catId, count);
    }
  });

  it("boosts bidirectional curated pairing targets", () => {
    const lemon = catalog.find((i) => i.name.toLowerCase() === "lemon");
    const garlic = catalog.find((i) => i.name.toLowerCase() === "garlic");
    expect(lemon).toBeDefined();
    expect(garlic).toBeDefined();
    if (!lemon || !garlic) return;

    const miniCatalog = [
      lemon,
      {
        ...garlic,
        pairingRecommendations: { complementary: ["lemon"], contrasting: [] },
      },
      {
        name: "Plain Starch",
        category: "grain",
        elementalProperties: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
      },
    ];
    const suggestions = computeSuggestions(
      [{ name: lemon.name, category: lemon.category, elementalProperties: lemon.elementalProperties }],
      miniCatalog,
    );
    expect(suggestions[0]?.ingredient.name).toBe(garlic.name);
    expect(suggestions[0]?.reason).toMatch(/Classic culinary pairing/);
  });
});
