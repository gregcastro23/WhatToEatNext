// src/utils/ingredientResolution.test.ts

import { unifiedIngredients } from "@/data/unified/ingredients";
import {
  normName,
  parseIngredientLine,
  resolveIngredientByName,
} from "@/utils/ingredientResolution";

describe("ingredientResolution.normName", () => {
  it("treats underscores like spaces (slug-form catalog names)", () => {
    expect(normName("rice_vinegar")).toBe("rice vinegar");
    expect(normName("Extra-Virgin Olive Oil")).toBe("extra virgin olive oil");
  });

  it("drops an accent rather than splitting its word", () => {
    // NFKD splits "ñ" into "n" + a combining mark, which became a space:
    // "jalapen o", "cre me frai che".
    expect(normName("jalapeño")).toBe("jalapeno");
    expect(normName("crème fraîche")).toBe("creme fraiche");
    expect(normName("nước chấm")).toBe("nuoc cham");
  });
});

// Real static-recipe lines against the real catalog.
describe("accented and unaccented spellings meet", () => {
  it.each([
    ["jalapeño", "jalapenos"], // was unresolved; "jalapeno" already resolved
    ["jalapeño or bird's eye chili", "jalapenos"],
    ["creme fraiche or heavy cream", "crème fraîche"], // was unresolved
    ["gruyere cheese", "Gruyère Cheese"], // was unresolved: 4 oz in Mornay sauce
    ["mắm ruốc", "mam ruoc"], // was unresolved
  ])("%s → %s", (line, food) => {
    expect(resolveIngredientByName(line)?.name).toBe(food);
  });

  it("keeps every accented catalog name on its own row", () => {
    // The exact index is keyed through normName too, so an accented name's key
    // changed; none may now be taken by an earlier-indexed row.
    const accented = Object.values(unifiedIngredients).flatMap((ingredient) => {
      const aliases = "aliases" in ingredient ? ingredient.aliases : undefined;
      const names = [ingredient.name, ...(Array.isArray(aliases) ? aliases : [])];
      return names
        .filter((n): n is string => typeof n === "string" && n.normalize("NFKD") !== n)
        .map((name) => ({ name, ingredient }));
    });
    expect(accented.map((a) => a.name)).toEqual(
      expect.arrayContaining(["Gruyère Cheese", "béchamel sauce", "crème fraîche"]),
    );
    for (const { name, ingredient } of accented) {
      expect(resolveIngredientByName(name)).toBe(ingredient);
    }
  });
});

describe("resolveIngredientByName (shared)", () => {
  it("resolves an exact catalog name", () => {
    expect(resolveIngredientByName("Olive Oil")?.name).toBe("Olive Oil");
  });

  it("resolves a slug-named catalog entry from its human form", () => {
    // Several catalog entries store the slug in `name` ("rice_vinegar").
    // Normalizing underscores lets the human phrase resolve them.
    const hit = resolveIngredientByName("rice vinegar");
    expect(hit).toBeDefined();
    expect(hit!.name.toLowerCase()).toContain("rice");
    expect(hit!.name.toLowerCase()).toContain("vinegar");
  });

  it("strips prep adjectives and leading quantity/unit", () => {
    expect(
      resolveIngredientByName("2 tablespoons minced garlic")?.name.toLowerCase(),
    ).toContain("garlic");
  });

  it("does not over-match across word boundaries", () => {
    // Whole-word token subset: "egg" resolves an egg, never "eggplant".
    const egg = resolveIngredientByName("eggs");
    expect(egg).toBeDefined();
    expect(egg!.name.toLowerCase()).not.toContain("eggplant");
    // If "rice" resolves at all, it must be a rice — never "ice".
    const rice = resolveIngredientByName("rice");
    if (rice) expect(rice.name.toLowerCase()).toContain("rice");
  });

  it("returns undefined for nullish / empty input", () => {
    expect(resolveIngredientByName("")).toBeUndefined();
    expect(resolveIngredientByName(undefined)).toBeUndefined();
    expect(resolveIngredientByName(null)).toBeUndefined();
  });
});

// Real lines from the static recipe corpus, resolved against the real catalog.
describe("'X or Y noun': the options share the noun only the last one spells out", () => {
  it.each([
    // It resolved "beef" alone: Beef, 90% lean ground, 213 kcal per 85 g.
    ["beef or chicken broth", "beef broth"],
    ["chicken or vegetable stock", "chicken stock"],
    ["chickpea or mellow miso", "chickpea miso"], // was dried chickpeas
    ["vegetable or palm oil", "Vegetable Oil"], // was vegetables
    ["white or black pepper", "White Pepper"], // was blond roux
    // A post-modifier is not the head: "white pepper", not "white taste".
    ["white or cayenne pepper to taste", "White Pepper"],
    ["sesame or poppy seeds for top", "sesame seeds"], // was Sesame Oil
    // Three options: the head comes from the next one.
    ["white or red wine or 2 tablespoons balsamic vinegar", "white wine"],
    // A first option of qualifiers only takes the whole shared remainder.
    ["large or jumbo shrimp", "Shrimp"], // was unresolved
  ])("%s → %s", (line, food) => {
    expect(resolveIngredientByName(line)?.name).toBe(food);
  });
});

describe("the first option stands alone when there is no shared food", () => {
  it.each([
    ["honey or maple syrup", "honey"], // the catalog names no "honey syrup"
    ["water or chicken broth", "Water"],
    // "melted" is a preparation, not a kind: "ghee butter" would match
    // Clarified Butter / Ghee, a different catalog row.
    ["ghee or melted butter", "Ghee"],
    ["olive oil or neutral oil", "Olive Oil"], // the first has its own head
    ["rice syrup or 1/2 cup honey", "brown rice syrup"], // its own quantity
    ["lamb or mutton", "Lamb"],
  ])("%s → %s", (line, food) => {
    expect(resolveIngredientByName(line)?.name).toBe(food);
  });

  it("a qualifier-only first option never shrinks to a bare head noun", () => {
    // The catalog has no corn syrup and no egg noodles. "syrup" or "noodles"
    // alone would token-match an arbitrary row (agave syrup, dried soba noodles).
    expect(resolveIngredientByName("light or dark corn syrup")?.name).toBeUndefined();
    expect(resolveIngredientByName("fresh or dried egg noodles")?.name).toBeUndefined();
  });
});

describe("parseIngredientLine & extended culinary resolution", () => {
  it("parses Unicode fractions, parenthetical sizes, units, prep notes, and alternatives", () => {
    const parsed = parseIngredientLine("1 ½ (14-oz) cans crushed tomatoes, drained and rinsed");
    expect(parsed).toMatchObject({
      quantity: "1 1/2",
      unit: "cans",
      item: "crushed tomatoes",
      parentheticals: ["14-oz"],
      prepNotes: ["drained and rinsed"],
    });

    const alt = parseIngredientLine("2-3 tbsp lemon or lime juice");
    expect(alt.unit).toBe("tbsp");
    expect(alt.alternatives).toEqual(["lemon", "lime juice"]);
  });

  it.each([
    ["fresh lemon juice", "Lemon"],
    ["juice of 2 limes", "Lime"],
    ["1 tbsp finely grated orange zest", "Orange"],
    ["pinch saffron threads", "Saffron"],
    ["2 ribs celery, finely diced", "celery"],
    ["1/2 tsp ground cloves", "cloves"],
    ["1 whole vanilla bean, split", "vanilla"],
    ["2 tbsp dijon mustard", "mustard"],
    ["1 ½ cups unbleached all-purpose flour, sifted", "All-Purpose Flour"],
    ["chicken breast, boneless and skinless", "Chicken"],
    ["8 oz pork loin, sliced", "Pork"],
    ["1 lb ground beef", "Beef"],
    ["6 dried shiitake mushrooms", "mushrooms"],
    ["1 cup red lentils, rinsed", "Lentils"],
    ["panko breadcrumbs for topping", "panko"],
    ["full-fat coconut milk", "coconut milk"],
    ["4 oz feta cheese, crumbled", "feta"],
    ["1 cup whole-milk ricotta cheese", "Ricotta"],
    ["2 cups tomato passata", "tomato sauce"],
    ["2 Granny Smith apples, peeled and sliced", "Apple"],
    ["1 ½ cups semolina flour", "semolina"],
    ["4 oz bittersweet chocolate, chopped", "dark chocolate"],
    ["1 tbsp Chinkiang black vinegar", "Black Vinegar"],
    ["1 ½ cups short-grain white rice", "short grain rice"],
  ])("resolves messy culinary line %s → %s", (line, expectedName) => {
    expect(resolveIngredientByName(line)?.name).toBe(expectedName);
  });

  it("keeps nutrition-safe default resolution conservative for fatty cross-cuts, while allowCutFallback resolves them for pantry/search", () => {
    // Nutrition aggregation must NOT silently weigh 600g of pork belly/shoulder or
    // 1.5kg of beef brisket as lean pork loin / 90%-lean ground beef.
    expect(resolveIngredientByName("pork shoulder or belly")).toBeUndefined();
    expect(resolveIngredientByName("1.5 kg beef brisket")).toBeUndefined();

    // Culinary lookup / pantry matching opts into cut-to-protein fallback explicitly.
    expect(
      resolveIngredientByName("1 lb boneless, skinless chicken thighs", {
        allowCutFallback: true,
      })?.name,
    ).toBe("Chicken");
    expect(
      resolveIngredientByName("8 oz pork belly, sliced", {
        allowCutFallback: true,
      })?.name,
    ).toBe("Pork");
    expect(
      resolveIngredientByName("pork shoulder or belly", {
        allowCutFallback: true,
      })?.name,
    ).toBe("Pork");
    expect(
      resolveIngredientByName("1.5 kg beef brisket", {
        allowCutFallback: true,
      })?.name,
    ).toBe("Beef");
  });

  it("resolves uncarded first stock alternative to the explicit stock card rather than raw meat or mushrooms", () => {
    expect(resolveIngredientByName("pork or chicken stock")?.name).toBe("chicken stock");
    expect(resolveIngredientByName("mushroom or vegetable stock")?.name).toBe("vegetable stock");
  });
});
