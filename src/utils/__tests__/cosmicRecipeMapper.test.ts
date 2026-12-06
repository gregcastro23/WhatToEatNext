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
