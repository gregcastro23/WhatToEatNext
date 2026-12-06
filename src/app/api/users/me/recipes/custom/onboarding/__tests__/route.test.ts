/**
 * @jest-environment node
 *
 * GET /api/users/me/recipes/custom/onboarding: the signed-in user's own first
 * onboarding recipe, or an honest nothing.
 */
import { randomUUID } from "node:crypto";
import { cookbookFake } from "@/__tests__/helpers/cookbookFake";
import { GET } from "../route";

const mockAuth = jest.fn();
jest.mock("@/lib/auth/auth", () => ({ auth: () => mockAuth() }));
const mockCookbook = cookbookFake();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockCookbook.executeQuery(sql, params),
}));

function storeOnboardingRecipe(userId: string): string {
  const id = randomUUID();
  return mockCookbook.seed({
    id,
    user_id: userId,
    name: "Saffron Hearth Broth",
    cuisine: "Persian",
    source: "generator",
    source_recipe_id: `onboarding-recipe:${id}`,
    payload: { description: "A restorative broth.", instructions: ["Simmer."] },
  }).id;
}

async function answer(): Promise<{ status: number; body: unknown }> {
  const response = await GET();
  const body: unknown = await response.json();
  return { status: response.status, body };
}

beforeEach(() => {
  mockCookbook.reset();
  mockAuth.mockReset();
  mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe("GET /api/users/me/recipes/custom/onboarding", () => {
  it("answers the owner with their first recipe, reading only", async () => {
    const id = storeOnboardingRecipe("user-1");
    await expect(answer()).resolves.toEqual({
      status: 200,
      body: {
        authenticated: true,
        recipe: { id, name: "Saffron Hearth Broth", cuisine: "Persian", description: "A restorative broth." },
      },
    });
    expect(mockCookbook.statements).toEqual([expect.stringMatching(/^SELECT /)]);
  });

  it("shows no one else's recipe", async () => {
    storeOnboardingRecipe("user-2");
    await expect(answer()).resolves.toEqual({ status: 200, body: { authenticated: true, recipe: null } });
  });

  it.each([
    ["signed out", null],
    ["a session without a user id", { user: { id: "" } }],
  ])("reads nothing when %s", async (_label, session) => {
    storeOnboardingRecipe("");
    mockAuth.mockResolvedValue(session);
    await expect(answer()).resolves.toEqual({ status: 200, body: { authenticated: false, recipe: null } });
    expect(mockCookbook.statements).toEqual([]);
  });

  it("says it could not read, never that there is nothing", async () => {
    storeOnboardingRecipe("user-1");
    mockCookbook.failNext("FROM user_custom_recipes");
    const { status, body } = await answer();
    expect(status).toBe(500);
    expect(body).toEqual({ error: "Failed to load your first recipe" });
  });

  it("answers 500 without querying the cookbook when auth throws", async () => {
    mockAuth.mockRejectedValueOnce(new Error("auth db down"));
    const { status, body } = await answer();
    expect(status).toBe(500);
    expect(body).toEqual({ error: "Failed to load your first recipe" });
    expect(mockCookbook.statements).toEqual([]);
  });
});
