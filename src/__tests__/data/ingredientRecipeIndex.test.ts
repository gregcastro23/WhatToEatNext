import {
  getRecipeCountForIngredient,
  getRecipesForIngredient,
  resolveIngredientSlug,
  resolveIngredientSlugMatch,
} from "@/data/ingredientRecipeIndex";

describe("ingredientRecipeIndex", () => {
  it("resolves canonical slug directly", () => {
    expect(resolveIngredientSlug("pandan_jelly")).toBe("pandan_jelly");
  });

  it("resolves descriptive ingredient input to canonical slug", () => {
    expect(resolveIngredientSlug("Fresh pandan leaves")).toBe("pandan_leaves");
  });

  describe("containment names the head, not a portion or a modifier", () => {
    it.each([
      ["garlic cloves", "garlic"],
      ["large garlic cloves", "garlic"],
      ["-4 cloves garlic", "garlic"],
      ["lemon juice", "lemon"],
      ["fresh lemon juice", "lemon"],
      ["juice of 1 lemon", "lemon"],
      ["freshly squeezed lime juice", "lime"],
      ["garlic chives", "chives"],
      ["salt pork", "pork"],
    ])("%s → %s", (input, slug) => {
      expect(resolveIngredientSlug(input)).toBe(slug);
    });

    it("a portion word still resolves when it is the only name", () => {
      expect(resolveIngredientSlug("ground cloves")).toBe("cloves");
      expect(resolveIngredientSlug("whole cloves")).toBe("cloves");
      expect(resolveIngredientSlug("juice")).toBe("juice");
    });

    it("a longer name that contains a portion word wins over its parts", () => {
      expect(resolveIngredientSlug("bottled clam juice")).toBe("clam_juice");
    });

    it("an uncarded derived product attributes to its base ingredient; dedicated cards stay non-derived", () => {
      expect(resolveIngredientSlug("unsweetened peanut butter")).toBe("peanuts");
      expect(resolveIngredientSlugMatch("unsweetened peanut butter")).toEqual({
        slug: "peanuts",
        derived: true,
      });
      expect(resolveIngredientSlugMatch("creamy almond butter")).toEqual({
        slug: "almond_butter",
        derived: false,
      });
      expect(resolveIngredientSlugMatch("salted butter")).toEqual({
        slug: "butter",
        derived: false,
      });
    });
  });

  describe("accepts: slugs a caller cannot use", () => {
    it("aligns ground beef with the catalog beef card (Rulings 7 & 18)", () => {
      expect(resolveIngredientSlug("ground beef")).toBe("beef");
    });

    it("by default every card slug is usable, and a rejected slug is skipped to reach the head", () => {
      expect(resolveIngredientSlug("beef flank steak")).toBe("flank_steak");
      expect(resolveIngredientSlug("beef flank steak", (slug) => slug !== "flank_steak")).toBe("beef");
    });
  });

  it.each([
    ["juice of 2 lemons", "lemon"],
    ["navel oranges", "orange"],
    ["-2 jalapeño peppers", "jalapenos"],
    ["crème fraîche", "creme_fraiche"],
    ["large eggs", "chicken_egg"],
    ["large egg", "chicken_egg"],
    ["sachet of 2 bay leaves", "bay_leaf"],
    ["roasted hazelnuts", "hazelnuts"],
    ["chopped tarragon", "tarragon"],
    ["shoyu", "soy_sauce"],
    ["sheet nori", "nori_seaweed"],
  ])("plurals and accents fold: %s → %s", (input, slug) => {
    expect(resolveIngredientSlug(input)).toBe(slug);
  });

  it("returns matches and count consistently", () => {
    const slug = resolveIngredientSlug("Pandan jelly");
    expect(slug).toBe("pandan_jelly");
    const matches = getRecipesForIngredient("Pandan jelly");
    expect(matches.length).toBe(getRecipeCountForIngredient("Pandan jelly"));
  });
});

