/**
 * "+ LOG" on a recipe card: what reaches the diary, through the real modal, the
 * shared entry schema and the real diary service (a guest's diary, in memory).
 * The diary adds up each entry's stored nutrition, so an entry holds the total
 * for the servings logged.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { AddToDiaryModal, type AddToDiaryItem } from "@/components/food-diary/AddToDiaryModal";
import { CreateFoodDiaryEntrySchema } from "@/lib/validation/apiSchemas";
import { foodDiaryService } from "@/services/FoodDiaryService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import type { CreateFoodDiaryEntryInput, FoodDiaryEntry } from "@/types/foodDiary";
import { mapCosmicToStoreRecipe } from "@/utils/cosmicRecipeMapper";
import { recipeNutritionForServings, scaleNutrition } from "@/utils/foodDiary/diaryNutrients";

jest.mock("@/services/questEventReporter", () => ({ reportQuestEventBestEffort: jest.fn() }));
jest.mock("@/services/TokenEconomyService", () => ({ tokenEconomy: { creditMultipleTokens: jest.fn() } }));
const mockAddEntry = jest.fn();
jest.mock("@/hooks/useFoodDiary", () => ({
  useFoodDiary: () => ({ addEntry: mockAddEntry, isLoading: false }),
}));

const SERVING = { amount: 1, unit: "serving", grams: 100, description: "1 serving" };

/** The onboarding reveal's recipe shape, with a description too long to be a serving label. */
const RECIPE = mapCosmicToStoreRecipe(
  cosmicRecipeSchema.parse({
    ...VALID_RECIPE,
    short_description: "A restorative broth for a first night. ".repeat(9),
    yields: 4,
    nutrition: { calories: 400, protein: 20, carbohydrates: 30, fat: 12 },
  }),
);

let logged: FoodDiaryEntry[] = [];

/** Fills in the quantity, submits, and waits for the dialog to close. */
async function log(
  item: AddToDiaryItem,
  quantity = "1",
  itemType: "recipe" | "restaurant" = "recipe",
): Promise<FoodDiaryEntry> {
  const onClose = jest.fn();
  const view = render(<AddToDiaryModal item={item} itemType={itemType} onClose={onClose} />);
  fireEvent.change(screen.getByLabelText("Quantity (servings)"), { target: { value: quantity } });
  fireEvent.click(screen.getByRole("button", { name: "Log to Diary" }));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  view.unmount();
  const entry = logged.at(-1);
  if (!entry) throw new Error("nothing was logged");
  return entry;
}

describe("logging a recipe", () => {
  beforeEach(() => {
    logged = [];
    mockAddEntry.mockReset();
    mockAddEntry.mockImplementation(async (input: CreateFoodDiaryEntryInput) => {
      // The hook sends the parsed entry, so the schema must keep the nutrition.
      const parsed = CreateFoodDiaryEntrySchema.parse(input);
      expect(parsed.nutrition).toEqual(input.nutrition);
      const entry = await foodDiaryService.createEntry("guest", input);
      logged.push(entry);
      return entry;
    });
  });

  it("keeps its calories and macros for the servings logged, with a serving label", async () => {
    const entry = await log({ ...RECIPE, servingSize: 4 }, "2");
    expect(entry.nutrition).toEqual({ calories: 800, protein: 40, carbs: 60, fat: 24 });
    expect(entry).toMatchObject({ foodSource: "recipe", quantity: 2, nutritionConfidence: "medium" });
    expect(entry.serving).toEqual(SERVING);
    const day = await foodDiaryService.getDailySummary("guest", entry.date);
    expect(day.totalNutrition).toMatchObject({ calories: 800, protein: 40, carbs: 60, fat: 24 });
  });

  it("keeps only what a recipe states", async () => {
    const entry = await log(
      { name: "Partial", nutrition: { calories: 300, potassium: 500, dailyValue: { iron: 0.2 } } },
      "2",
    );
    expect(entry.nutrition).toEqual({ calories: 600 });
  });

  it("reads zero calories beside other amounts as unknown calories", async () => {
    const entry = await log({ name: "Broth", nutrition: { calories: 0, protein: 12 } });
    expect(entry.nutrition).toEqual({ protein: 12 });
  });

  it("scales the totals when the servings of an entry change", async () => {
    const entry = await log(RECIPE, "2");
    const updated = await foodDiaryService.updateEntry("guest", { id: entry.id, quantity: 1 });
    expect(updated?.nutrition).toEqual({ calories: 400, protein: 20, carbs: 30, fat: 12 });
  });

  it("logs once for a double click", async () => {
    let finish = (): void => undefined;
    mockAddEntry.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({});
        }),
    );
    render(<AddToDiaryModal item={RECIPE} itemType="recipe" onClose={jest.fn()} />);
    const button = screen.getByRole("button", { name: "Log to Diary" });
    const form = button.closest("form");
    if (!form) throw new Error("the log form is missing");
    await act(async () => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    expect(button).toHaveProperty("disabled", true);
    await act(async () => finish());
    expect(mockAddEntry).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no nutrition", { name: "Unknown" }],
    ["nutrition of all zeros", { name: "Zeros", nutrition: { calories: 0, protein: 0 } }],
  ])("logs a recipe with %s as unknown", async (_label, item) => {
    const entry = await log(item);
    expect(mockAddEntry).toHaveBeenCalledWith(expect.not.objectContaining({ nutrition: expect.anything() }));
    expect(entry).toMatchObject({ nutrition: {}, nutritionConfidence: "low", serving: SERVING });
  });

  it("never labels a serving with a description of the item", async () => {
    const entry = await log(
      { name: "Trattoria", business: { id: "r1", name: "Trattoria" }, description: "A long blurb" },
      "1",
      "restaurant",
    );
    expect(entry.serving.description).toBe("1 serving");
    expect(entry.nutrition).toEqual({});
  });

  it("keeps the dialog open and says so when the save fails", async () => {
    mockAddEntry.mockResolvedValueOnce(null);
    const onClose = jest.fn();
    render(<AddToDiaryModal item={RECIPE} itemType="recipe" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Log to Diary" }));
    await expect(screen.findByRole("alert")).resolves.toHaveTextContent("Could not save this entry");
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Log to Diary" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the dialog open and re-enables submit when addEntry rejects", async () => {
    mockAddEntry.mockRejectedValueOnce(new Error("network"));
    const onClose = jest.fn();
    render(<AddToDiaryModal item={RECIPE} itemType="recipe" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Log to Diary" }));
    await expect(screen.findByRole("alert")).resolves.toHaveTextContent("Could not save this entry");
    expect(onClose).not.toHaveBeenCalled();
    const button = screen.getByRole("button", { name: "Log to Diary" });
    expect(button).toHaveProperty("disabled", false);
    fireEvent.click(button);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("falls back to 1 serving when the entered quantity is negative", async () => {
    const onClose = jest.fn();
    render(<AddToDiaryModal item={RECIPE} itemType="recipe" onClose={onClose} />);
    fireEvent.change(screen.getByLabelText("Quantity (servings)"), { target: { value: "-2" } });
    const form = screen.getByRole("button", { name: "Log to Diary" }).closest("form");
    if (!form) throw new Error("the log form is missing");
    fireEvent.submit(form);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(logged.at(-1)).toMatchObject({
      quantity: 1,
      nutrition: { calories: 400, protein: 20, carbs: 30, fat: 12 },
    });
  });
});

describe("recipeNutritionForServings", () => {
  it("rounds to one decimal and ignores values that are not amounts", () => {
    expect(
      recipeNutritionForServings({ calories: 12.25, protein: -1, carbs: "30", fat: Number.NaN }, 0.5),
    ).toEqual({ calories: 6.1 });
    expect(recipeNutritionForServings("400 kcal", 1)).toBeUndefined();
  });

  it("returns undefined for non-positive or non-finite servings", () => {
    for (const servings of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(recipeNutritionForServings({ calories: 400, protein: 20 }, servings)).toBeUndefined();
    }
  });
});

describe("scaleNutrition", () => {
  it("returns an unchanged copy for non-positive or non-finite factors", () => {
    const base = { calories: 400, protein: 20 };
    for (const factor of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = scaleNutrition(base, factor);
      expect(result).toEqual(base);
      expect(result).not.toBe(base);
    }
  });
});
