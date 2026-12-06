import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import { mapCosmicToStoreRecipe } from "../cosmicRecipeMapper";

function mapped(elementalBalance: Record<"fire" | "earth" | "water" | "air", number>): unknown {
  const recipe = cosmicRecipeSchema.parse({ ...VALID_RECIPE, elementalBalance });
  return mapCosmicToStoreRecipe(recipe).elementalProperties;
}

describe("mapCosmicToStoreRecipe elemental scale", () => {
  it("reads percentages, including a score of 1, as fractions of 100", () => {
    expect(mapped({ fire: 60, earth: 37, water: 2, air: 1 })).toStrictEqual({
      Fire: 0.6,
      Water: 0.02,
      Earth: 0.37,
      Air: 0.01,
    });
  });

  it("keeps a recipe already given in fractions", () => {
    expect(mapped({ fire: 0.4, earth: 0.3, water: 0.2, air: 0.1 })).toStrictEqual({
      Fire: 0.4,
      Water: 0.2,
      Earth: 0.3,
      Air: 0.1,
    });
  });
});

describe("mapCosmicToStoreRecipe quantities", () => {
  it.each([
    ["1/2", 0.5],
    ["1 1/2", 1.5],
    ["3/4", 0.75],
    ["1/3", 0.333],
    ["½", 0.5],
    ["1½", 1.5],
    ["1-1/2", 1.5],
    ["1 ½", 1.5],
    ["1⁄4", 0.25],
    ["1/2 cup", 0.5],
    ["200", 200],
    ["200g", 200],
    ["1,000", 1000],
    ["2.25", 2.25],
    [".5", 0.5],
    ["2-3", 2],
    ["to taste", 0],
    ["about 2", 0],
    ["1/0", 0],
    ["1.5, divided", 1.5],
    ["2.50,", 2.5],
    ["10.5, chopped", 10.5],
    ["1-½", 1.5],
    ["2-¾", 2.75],
    ["1 and 1/2", 1.5],
    ["1 & 1/2", 1.5],
    ["1\u20111/2", 1.5],
    ["1-2", 1],
    ["12,500", 12500],
    // Not read with confidence, so no believable wrong figure.
    ["1,5", 0],
    ["0,125", 0],
    ["1¹⁄₂", 0],
    ["", 0],
    ["-1", 0],
    ["-1/2", 0],
    ["0", 0],
    ["0/4", 0],
    ["2 1/0", 0],
    ["1/2-3/4", 0.5],
    ["1 AND 1/2", 1.5],
    ["1\u20131/2", 1.5],
    ["1,000.5", 1000.5],
    ["1,000,0", 0],
    ["  1/2  ", 0.5],
  ])("keeps the value of %s", (quantity, amount) => {
    const [salt] = VALID_RECIPE.ingredients;
    const recipe = cosmicRecipeSchema.parse({ ...VALID_RECIPE, ingredients: [{ ...salt, quantity }] });
    expect(mapCosmicToStoreRecipe(recipe).ingredients).toMatchObject([{ amount }]);
  });
});
