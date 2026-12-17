/**
 * `/recipes/[recipeId]` is cached and prebuilt with no visitor `localStorage`.
 * Returning visitors with scheduled entries in `alchm:meal-plan:v1` must still
 * hydrate without React #418 errors and display their saved count badge after mount.
 */
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { AddToMealPlanButton } from "@/components/recipes/AddToMealPlanButton";
import type { Recipe } from "@/types/recipe";

jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
}));

const SAMPLE_RECIPE: Recipe = {
  id: "recipe-saffron-risotto",
  name: "Saffron Risotto",
  ingredients: [],
  instructions: [],
  elementalProperties: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
};

const BUILT_AT = "2026-12-16T12:00:00Z";
const OPENED_AT = "2026-12-17T18:30:00Z";

let opened: OpenedPage;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(async () => {
  await opened.close();
  window.localStorage.clear();
});

it("defers reading saved meal-plan slot counts until mount so cached recipe HTML hydrates cleanly", async () => {
  opened = await openPrebuilt(<AddToMealPlanButton recipe={SAMPLE_RECIPE} servings={2} />, {
    builtAt: BUILT_AT,
    openedAt: OPENED_AT,
    beforeHydrate: () => {
      window.localStorage.setItem(
        "alchm:meal-plan:v1",
        JSON.stringify([
          {
            id: "slot-1",
            date: "2026-12-17",
            recipeId: SAMPLE_RECIPE.id,
            recipeName: SAMPLE_RECIPE.name,
            mealType: "dinner",
            servings: 2,
            addedAt: 1700000000000,
          },
          {
            id: "slot-2",
            date: "2026-12-18",
            recipeId: SAMPLE_RECIPE.id,
            recipeName: SAMPLE_RECIPE.name,
            mealType: "lunch",
            servings: 2,
            addedAt: 1700000001000,
          },
        ]),
      );
    },
  });

  const prebuilt = document.createElement("div");
  prebuilt.innerHTML = opened.html;
  expect(prebuilt.querySelector("button")?.textContent).toBe("Add to Meal Plan");
  expect(opened.errors).toEqual([]);
  expect(document.querySelector("button")?.textContent).toBe("Add to Meal Plan2");
});
