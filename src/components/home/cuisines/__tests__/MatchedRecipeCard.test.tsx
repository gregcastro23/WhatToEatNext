/** @jest-environment jsdom */
import { render, screen } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import React from "react";
import type { ScoredCuisineRecipeWire } from "@/lib/cuisines/types";
import { MatchedRecipeCard } from "../MatchedRecipeCard";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: function MockImage({
    fill: _fill,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) {
    return <img {...rest} alt={rest.alt ?? ""} />;
  },
}));

function makeRecipe(overrides: Partial<ScoredCuisineRecipeWire> = {}): ScoredCuisineRecipeWire {
  return {
    id: "italian-risotto-test",
    name: "Saffron Risotto",
    cuisine: "Italian",
    overallScore: 88.4,
    tier: "S",
    tierLabel: "Prime",
    breakdown: {
      elemental: 90,
      esms: 88,
      planetaryTransit: 85,
      seasonal: 92,
      culturalCoherence: 84,
    },
    dominantElement: "Fire",
    dominantEsms: "Spirit",
    primaryProtein: "vegetarian",
    cookingMethods: ["simmer"],
    totalMinutes: 35,
    nutrition: {
      hasVerifiedNutrition: true,
      hasVerifiedSodium: true,
      calories: 520,
      proteinG: 14,
      sodiumMg: 410,
    },
    diet: {
      vegan: false,
      vegetarian: true,
      glutenFree: true,
      dairyFree: false,
    },
    keyIngredients: ["arborio rice", "saffron"],
    rationale: "Fire · Spirit resonance (Sun transit)",
    ...overrides,
  };
}

describe("MatchedRecipeCard", () => {
  it("renders a dish thumbnail when imageUrl is provided", () => {
    render(
      <MatchedRecipeCard
        recipe={makeRecipe({ imageUrl: "/api/assets/recipes/risotto.webp" })}
      />,
    );
    const img = screen.getByRole("img", { name: "Saffron Risotto" });
    expect(img).toHaveAttribute("src", "/api/assets/recipes/risotto.webp");
  });

  it("renders cleanly without an image element when imageUrl is omitted", () => {
    render(<MatchedRecipeCard recipe={makeRecipe()} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Saffron Risotto")).toBeInTheDocument();
  });
});
