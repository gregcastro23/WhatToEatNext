/** @jest-environment jsdom */

import { fireEvent, render, screen, within } from "@testing-library/react";
import type { JSX } from "react";
import { buildSimulatorMethods } from "@/lib/cooking/simulator/methodCatalogBuilder";
import type { SimulatorCorpus, SimulatorIngredientSpec } from "@/lib/cooking/simulator";
import { CookingSimulatorApp } from "../_simulator/CookingSimulatorApp";

function ing(
  id: string,
  name: string,
  role: SimulatorIngredientSpec["role"],
  smokePointC: number | null = null,
): SimulatorIngredientSpec {
  return {
    id,
    slug: id.replace(/_/g, "-"),
    name,
    category: role === "fat" ? "oil" : "misc",
    role,
    isZeroSignalStaple: false,
    isKeptAromatic: id === "garlic",
    smokePointC,
    defaultGrams: role === "fat" ? 14 : 100,
    idf: 1.5,
    docFreq: 10,
    nutritionPer100g: { calories: 120, protein: 5, carbs: 10, fat: 6, fiber: 2 },
    elemental: { Fire: 0.3, Water: 0.25, Earth: 0.25, Air: 0.2 },
    esms: { Spirit: 0.4, Essence: 0.3, Matter: 0.2, Substance: 0.1 },
  };
}

const MINI_CORPUS: SimulatorCorpus = {
  totalRecipes: 2,
  methods: buildSimulatorMethods(),
  ingredients: [
    ing("olive_oil", "Olive Oil", "fat", 195),
    ing("unsalted_butter", "Unsalted Butter", "fat", 175),
    ing("garlic", "Garlic", "aromatic"),
    ing("shallot", "Shallot", "aromatic"),
    ing("spaghetti", "Spaghetti", "anchor"),
    ing("shrimp", "Shrimp", "anchor"),
    ing("parsley", "Parsley", "herb_spice_finish"),
  ],
  recipes: [
    {
      id: "italian-aglio",
      name: "Spaghetti Aglio e Olio",
      cuisine: "italian",
      mealTypes: ["dinner"],
      methodTokens: ["sauteing", "boiling"],
      ingredientIds: ["olive_oil", "garlic", "spaghetti", "parsley"],
      coreIngredientIds: ["olive_oil", "garlic", "spaghetti", "parsley"],
      headlineIngredientIds: ["spaghetti"],
      totalMinutes: 20,
      servings: 4,
      caloriesPerServing: 420,
      isComponent: false,
      componentKind: null,
    },
    {
      id: "italian-scampi",
      name: "Shrimp Scampi",
      cuisine: "italian",
      mealTypes: ["dinner"],
      methodTokens: ["sauteing", "deglazing"],
      ingredientIds: ["olive_oil", "unsalted_butter", "garlic", "shrimp", "parsley"],
      coreIngredientIds: ["olive_oil", "unsalted_butter", "garlic", "shrimp", "parsley"],
      headlineIngredientIds: ["shrimp"],
      totalMinutes: 25,
      servings: 4,
      caloriesPerServing: 480,
      isComponent: false,
      componentKind: null,
    },
  ],
};

function renderApp(): JSX.Element {
  return <CookingSimulatorApp corpus={MINI_CORPUS} />;
}

describe("CookingSimulatorApp", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/kitchen-lab/simulator");
  });

  it("guides method selection -> fat -> aromatic -> remove/exclude -> fork -> method swap", () => {
    render(renderApp());

    const methodGroup = screen.getByRole("group", { name: "Cooking methods" });
    fireEvent.click(within(methodGroup).getByRole("button", { name: /Sauté/i }));
    expect(screen.getByText(/2\. Choose Your Fat or Medium/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /\+ Olive Oil\?/i }));
    expect(screen.getByText(/3\. Build the Aromatic Base/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /\+ Garlic\?/i }));
    expect(screen.getByText(/4\. Add Anchors, Sauces & Finishes/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Exclude Shrimp/i }));
    expect(screen.getByText(/Routing around/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Restore Shrimp/i }));

    fireEvent.click(screen.getByRole("button", { name: /Swap Primary Method/i }));
    const swapGroup = screen.getByRole("group", { name: "Cooking methods" });
    fireEvent.click(within(swapGroup).getByRole("button", { name: /Roast/i }));
    expect(screen.getByRole("link", { name: /Olive Oil/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Garlic/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Remove Garlic from pan/i }));
    expect(screen.queryByRole("link", { name: /Garlic/i })).not.toBeInTheDocument();

    const [forkBtn] = screen.getAllByRole("button", { name: /Fork Toward This Dish/i });
    if (forkBtn) fireEvent.click(forkBtn);

    const builderLink = screen.getByRole("link", { name: /Open in Recipe Builder/i });
    expect(builderLink.getAttribute("href")).toContain("/recipe-builder?");
    expect(builderLink.getAttribute("href")).toContain("ingredients=Olive+Oil");
  });

  it("handles IME-safe Enter submission in pantry search", () => {
    render(<CookingSimulatorApp corpus={MINI_CORPUS} initialQuery={{ method: "saute" }} />);

    const input = screen.getByLabelText(/Add anything from your fridge or pantry/i);
    fireEvent.change(input, { target: { value: "shallot" } });

    const composingEvent = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    Object.defineProperty(composingEvent, "isComposing", { value: true });
    input.dispatchEvent(composingEvent);
    expect(screen.queryByRole("link", { name: /Shallot/i })).not.toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("link", { name: /Shallot/i })).toBeInTheDocument();
  });
});
