/**
 * `getRecipeFromStore` reads localStorage, which holds whatever an earlier build
 * or a hand edit left there. The recipe used below is the real output of the
 * builder's producer, `generateDayRecommendations`; the 1e999 and mutation cases
 * are edits of that output.
 */
import { isJsonRecord } from "@/lib/api/json";
import { generateDayRecommendations } from "@/utils/menuPlanner/recommendationBridge";
import { RECIPE_STORE_KEY, saveRecipeToStore } from "../generatedRecipeStore";
import { getRecipeFromStore } from "../generatedRecipeStoreReader";
import type { MonicaOptimizedRecipe } from "@/data/unified/recipeBuilding";

let recipe: MonicaOptimizedRecipe;

beforeAll(async () => {
  const [meal] = await generateDayRecommendations(
    1,
    {
      currentZodiac: "libra",
      lunarPhase: "waxing crescent",
      activePlanets: ["Sun", "Venus"],
      domElements: { Fire: 0.3, Water: 0.2, Earth: 0.3, Air: 0.2 },
    },
    { mealTypes: ["dinner"] },
  );
  if (!meal) throw new Error("the producer returned no recipe");
  ({ recipe } = meal);
});

beforeEach(() => localStorage.clear());

/** The producer's recipe as JSON would hand it back, free to be edited. */
function wireCopy(): Record<string, unknown> {
  const copy: unknown = JSON.parse(JSON.stringify(recipe));
  if (!isJsonRecord(copy)) throw new Error("the recipe is not an object");
  return copy;
}

function storeEntry(entry: unknown): void {
  localStorage.setItem(RECIPE_STORE_KEY, JSON.stringify({ [recipe.id]: entry }));
}

function storedKeys(): string[] {
  const store: unknown = JSON.parse(localStorage.getItem(RECIPE_STORE_KEY) ?? "null");
  return isJsonRecord(store) ? Object.keys(store) : [];
}

describe("the producer's own recipe", () => {
  it("is read back with every key it was saved with", () => {
    saveRecipeToStore(recipe);
    const found = getRecipeFromStore(recipe.id);
    expect(found?.name).toBe(recipe.name);
    expect(JSON.stringify(found)).toBe(JSON.stringify(recipe));
  });

  it("is read back when a NaN amount was serialised as null", () => {
    const ingredients = recipe.ingredients.map((row) => ({ ...row, amount: Number.NaN }));
    saveRecipeToStore({ ...recipe, ingredients });
    expect(getRecipeFromStore(recipe.id)?.ingredients[0]?.amount).toBeNull();
  });

  it("is saved beside other entries without rewriting them", () => {
    localStorage.setItem(RECIPE_STORE_KEY, '{"older":{"shape":"unknown"}}');
    saveRecipeToStore(recipe);
    const raw = localStorage.getItem(RECIPE_STORE_KEY);
    expect(raw).toContain('"older":{"shape":"unknown"}');
    expect(storedKeys()).toEqual(["older", recipe.id]);
  });

  it("evicts the oldest entry once the store holds more than 50", () => {
    const older = Array.from({ length: 50 }, (_, i): [string, number] => [`old-${i}`, i]);
    localStorage.setItem(RECIPE_STORE_KEY, JSON.stringify(Object.fromEntries(older)));
    saveRecipeToStore(recipe);
    expect(storedKeys()).toHaveLength(50);
    expect(storedKeys()).not.toContain("old-0");
    expect(storedKeys()).toContain(recipe.id);
  });
});

describe("a store that is not an object of recipes", () => {
  it.each(["null", "5", "1e999", '"text"', "true", "[]", "{not json"])(
    "reads %s as holding nothing, and a save leaves it in place",
    (raw) => {
      localStorage.setItem(RECIPE_STORE_KEY, raw);
      expect(getRecipeFromStore(recipe.id)).toBeUndefined();
      expect(() => saveRecipeToStore(recipe)).not.toThrow();
      expect(localStorage.getItem(RECIPE_STORE_KEY)).toBe(raw);
    },
  );

  it.each(["missing", "constructor", "toString", "__proto__"])(
    "finds no recipe under the id %s",
    (id) => {
      storeEntry(wireCopy());
      expect(getRecipeFromStore(id)).toBeUndefined();
    },
  );
});

describe("a stored entry the page cannot render", () => {
  it.each([null, 0, "text", true, [], {}])("reads the entry %j as not found", (entry) => {
    storeEntry(entry);
    expect(getRecipeFromStore(recipe.id)).toBeUndefined();
  });

  it("rejects a 1e999 score, which JSON.parse turns into Infinity", () => {
    storeEntry(wireCopy());
    const raw = localStorage.getItem(RECIPE_STORE_KEY) ?? "";
    const edited = raw.replace(/"optimizedMonica":[\d.]+/, '"optimizedMonica":1e999');
    expect(edited).toContain("1e999");
    localStorage.setItem(RECIPE_STORE_KEY, edited);
    expect(getRecipeFromStore(recipe.id)).toBeUndefined();
  });

  it.each([
    "name",
    "ingredients",
    "instructions",
    "elementalProperties",
    "monicaOptimization",
    "seasonalAdaptation",
    "cuisineIntegration",
  ])("rejects the producer's recipe with %s removed", (key) => {
    const entry = wireCopy();
    delete entry[key];
    storeEntry(entry);
    expect(getRecipeFromStore(recipe.id)).toBeUndefined();
  });

  it("rejects an instruction that is not text", () => {
    storeEntry({ ...wireCopy(), instructions: ["Stir.", 2] });
    expect(getRecipeFromStore(recipe.id)).toBeUndefined();
  });
});
