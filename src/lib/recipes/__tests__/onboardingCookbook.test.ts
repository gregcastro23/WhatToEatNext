/**
 * @jest-environment node
 *
 * Onboarding's recipe as a cookbook row: readable by the full-recipe page, one
 * row per recipe however it arrives, and found again only for its owner.
 */
import { randomUUID } from "node:crypto";
import { cookbookFake, type CookbookRow } from "@/__tests__/helpers/cookbookFake";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { GET as readRecipe } from "@/app/api/recipes/custom/route";
import { isJsonRecord } from "@/lib/api/json";
import { findFirstOnboardingRecipe, saveOnboardingRecipe } from "@/lib/recipes/onboardingCookbook";
import { parseCustomRecipeResponse } from "@/utils/generatedRecipeParser";

const mockCookbook = cookbookFake();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockCookbook.executeQuery(sql, params),
}));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockCookbook.executeQuery(sql, params),
}));
// The recipe's owner is signed in: others may not open it.
jest.mock("@/lib/auth/auth", () => ({ auth: async (): Promise<{ user: { id: string } }> => ({ user: { id: "user-1" } }) }));

const RECIPE = {
  ...VALID_RECIPE,
  title: "Saffron Hearth Broth",
  ingredients: [
    { name: "salt", quantity: "1 1/2", unit: "tsp", optional: false, substitutions: [] },
    { name: "water", quantity: "2", unit: "cup", optional: false, substitutions: [] },
  ],
};

/** The same recipe as each producer hands it over. */
const FROM_GENERATOR = { success: true, ...RECIPE, recipesGeneratedToday: 1, attempts: 1 };
const FROM_FALLBACK = { success: true, ...RECIPE };

/** Reverses every object's keys: a copy read back from JSONB keeps no key order. */
function reordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reordered);
  if (!isJsonRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, entry]) => [key, reordered(entry)]),
  );
}

function replayOf(recipe: Record<string, unknown>): Record<string, unknown> {
  const stored = reordered(recipe);
  if (!isJsonRecord(stored)) throw new Error("a recipe is an object");
  return { ...stored, replayed: true };
}

let errors: jest.SpyInstance;

beforeEach(() => {
  mockCookbook.reset();
  jest.spyOn(console, "warn").mockImplementation(() => {});
  errors = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("saveOnboardingRecipe", () => {
  it("saves a recipe whose text carries what PostgreSQL refuses", async () => {
    await saveOnboardingRecipe("user-1", {
      ...FROM_GENERATOR,
      title: "Broth\u0000",
      short_description: "Warm\ud800",
    });

    expect(mockCookbook.rows).toHaveLength(1);
    expect(mockCookbook.rows[0]).toMatchObject({ name: "Broth" });
    await saveOnboardingRecipe("user-1", { ...FROM_FALLBACK, title: "Broth", short_description: "Warm\ufffd" });
    expect(mockCookbook.rows).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it("stores the recipe as the full-recipe page reads it, keeping fractions as written", async () => {
    await saveOnboardingRecipe("user-1", FROM_GENERATOR);

    const [row] = mockCookbook.rows;
    expect(row?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const response = await readRecipe(new Request(`http://localhost/api/recipes/custom?id=${row?.id}`));
    const recipe = parseCustomRecipeResponse(await response.json());
    expect(recipe).toMatchObject({
      name: "Saffron Hearth Broth",
      description: "A test dish.",
      ingredients: [
        { name: "salt", amount: "1 1/2", unit: "tsp" },
        { name: "water", amount: 2, unit: "cup" },
      ],
      instructions: ["Do the thing."],
      numberOfServings: 2,
    });
    // A Like from that page sends the recipe's own id and "generator", so it finds this row.
    expect(row).toMatchObject({ source: "generator", source_recipe_id: recipe?.id });
    // The profile card finds the row by this: its marker names its own id.
    expect(row?.source_recipe_id).toBe(`onboarding-recipe:${row?.id}`);
  });

  it("keeps one row however the same recipe arrives", async () => {
    for (const arrival of [FROM_GENERATOR, replayOf(FROM_GENERATOR), FROM_FALLBACK, replayOf(FROM_FALLBACK)]) {
      await saveOnboardingRecipe("user-1", arrival);
    }
    expect(mockCookbook.rows).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it("keeps one row for two saves at the same time", async () => {
    await Promise.all([
      saveOnboardingRecipe("user-1", FROM_GENERATOR),
      saveOnboardingRecipe("user-1", FROM_GENERATOR),
    ]);
    expect(mockCookbook.rows).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it("gives each user and each recipe its own row, under an id that needs the recipe", async () => {
    await saveOnboardingRecipe("user-1", FROM_FALLBACK);
    await saveOnboardingRecipe("user-2", FROM_FALLBACK);
    await saveOnboardingRecipe("user-1", { ...FROM_FALLBACK, title: "A Later Day's Broth" });
    expect(mockCookbook.rows.map((row) => row.user_id)).toEqual(["user-1", "user-2", "user-1"]);
    expect(new Set(mockCookbook.rows.map((row) => row.id)).size).toBe(3);
  });

  it("logs a recipe it cannot read, and stores nothing in its place", async () => {
    await expect(saveOnboardingRecipe("user-1", { title: "Not a recipe" })).resolves.toBeUndefined();
    expect(mockCookbook.statements).toEqual([]);
    expect(errors).toHaveBeenCalledTimes(1);
  });
});

const INSERT = "INSERT INTO user_custom_recipes";

/** How many times the recipe was sent to the cookbook. */
function inserts(): number {
  return mockCookbook.statements.filter((sql) => sql.startsWith(INSERT)).length;
}

describe("saveOnboardingRecipe when an insert fails", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("saves the recipe on a further attempt", async () => {
    mockCookbook.failNext(INSERT);
    const saved = saveOnboardingRecipe("user-1", FROM_FALLBACK);
    await jest.advanceTimersByTimeAsync(5_000);
    await saved;
    expect(mockCookbook.rows).toHaveLength(1);
    expect(inserts()).toBe(2);
    expect(errors).not.toHaveBeenCalled();
  });

  it("makes a few attempts with a wait between them, then logs once without throwing", async () => {
    mockCookbook.failEvery(INSERT);
    const saved = saveOnboardingRecipe("user-1", FROM_FALLBACK, Date.now() + 60_000);
    await jest.advanceTimersByTimeAsync(0);
    expect(inserts()).toBe(1);
    await jest.advanceTimersByTimeAsync(60_000);
    await expect(saved).resolves.toBeUndefined();
    expect(inserts()).toBe(4);
    expect(mockCookbook.rows).toEqual([]);
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it("makes no further attempt when the time for the save is up", async () => {
    mockCookbook.failEvery(INSERT);
    await expect(saveOnboardingRecipe("user-1", FROM_FALLBACK, Date.now())).resolves.toBeUndefined();
    expect(inserts()).toBe(1);
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a first attempt", 1],
    ["a further attempt", 2],
  ])("stops waiting, when that time is up, for %s that has not answered", async (_label, unanswered) => {
    if (unanswered === 2) mockCookbook.failNext(INSERT);
    else mockCookbook.holdNext(INSERT);
    let done = false;
    const saved = saveOnboardingRecipe("user-1", FROM_FALLBACK, Date.now() + 3_000).then(() => {
      done = true;
    });
    await jest.advanceTimersByTimeAsync(0);
    if (unanswered === 2) mockCookbook.holdNext(INSERT);
    await jest.advanceTimersByTimeAsync(3_000);
    expect(inserts()).toBe(unanswered);
    expect(done).toBe(true);
    expect(errors).toHaveBeenCalledTimes(1);
    await saved;
  });

  it("still gives the first attempt a moment when the time is already up", async () => {
    const answer = mockCookbook.holdNext(INSERT);
    const saved = saveOnboardingRecipe("user-1", FROM_FALLBACK, Date.now() - 1_000);
    await jest.advanceTimersByTimeAsync(100);
    answer();
    await saved;
    expect(mockCookbook.rows).toHaveLength(1);
    expect(errors).not.toHaveBeenCalled();
  });
});

/** A row marked as onboarding marks its own: the prefix, then the row's id. */
function seedMarkedRow(row: Partial<CookbookRow> & { user_id: string }): CookbookRow {
  const id = randomUUID();
  return mockCookbook.seed({ id, source: "generator", source_recipe_id: `onboarding-recipe:${id}`, payload: {}, ...row });
}

describe("findFirstOnboardingRecipe", () => {
  it("finds none among the user's other recipes, or anyone else's", async () => {
    mockCookbook.seed({ user_id: "user-1", name: "Scanned", source: "scan", payload: {} });
    mockCookbook.seed({ user_id: "user-1", name: "Liked", source: "generator", source_recipe_id: "cosmic-1", payload: {} });
    seedMarkedRow({ user_id: "user-1", name: "Imported", source: "import" });
    await saveOnboardingRecipe("user-2", FROM_GENERATOR);
    await expect(findFirstOnboardingRecipe("user-1")).resolves.toBeNull();
  });

  it("passes over an older row that carries another row's marker", async () => {
    await saveOnboardingRecipe("user-2", FROM_GENERATOR);
    mockCookbook.seed({
      user_id: "user-1",
      name: "Copied",
      source: "generator",
      source_recipe_id: mockCookbook.rows[0]?.source_recipe_id ?? null,
      payload: {},
      created_at: "2026-01-01T00:00:00.000Z",
    });
    await expect(findFirstOnboardingRecipe("user-1")).resolves.toBeNull();

    await saveOnboardingRecipe("user-1", { ...FROM_GENERATOR, title: "My Own Broth" });
    await expect(findFirstOnboardingRecipe("user-1")).resolves.toMatchObject({ name: "My Own Broth" });
  });

  it("finds the earliest of the user's onboarding recipes", async () => {
    await saveOnboardingRecipe("user-1", { ...FROM_GENERATOR, title: "A Later Day's Broth" });
    const first = seedMarkedRow({
      user_id: "user-1",
      name: "First Broth",
      cuisine: "Persian",
      payload: { description: "A restorative broth." },
      created_at: "2026-01-01T00:00:00.000Z",
    });
    await expect(findFirstOnboardingRecipe("user-1")).resolves.toEqual({
      id: first.id,
      name: "First Broth",
      cuisine: "Persian",
      description: "A restorative broth.",
    });
  });

  it("fails, rather than answering that there is none, when it cannot read", async () => {
    mockCookbook.failNext("FROM user_custom_recipes");
    await expect(findFirstOnboardingRecipe("user-1")).rejects.toThrow("query timeout");
  });
});
