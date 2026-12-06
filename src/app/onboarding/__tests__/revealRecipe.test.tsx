/**
 * @jest-environment node
 *
 * The onboarding reveal's recipe from each producer to the rendered card: the
 * real ignite route calling the real generator route, and ignite's direct
 * fallback to the planetary agents. Only the network edges, auth and storage are
 * faked.
 */
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { POST as ignite } from "@/app/api/agent-forge/ignite/route";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { POST as generate } from "@/app/api/generate-cosmic-recipe/route";
import { RecipeCard } from "@/components/RecipeCard";
import { parseIgniteResponse } from "@/lib/api/parsers/igniteWireParser";

// The card's "+ LOG" dialog is not shown on first render.
jest.mock("@/components/food-diary/AddToDiaryModal", () => ({ AddToDiaryModal: () => null }));
jest.mock("@/lib/auth/auth", () => ({
  auth: async () => ({ user: { id: "onboarding-user", email: "new@example.com" } }),
}));
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: async () => ({ mode: "auth", userId: "onboarding-user" }),
}));
// A new account: nothing generated today, so the first recipe is complimentary.
const mockExecuteQuery = jest.fn(async (sql: string) => ({
  rows: sql.includes("SELECT recipes_generated") ? [] : [{ recipes_generated: 1 }],
}));
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string) => mockExecuteQuery(sql),
}));
jest.mock("@/lib/serviceUrls", () => ({
  getServiceUrl: () => "https://api.agents.example",
}));
jest.mock("@/services/natalChartService", () => ({
  calculateNatalChart: async () => ({
    alchemicalProperties: { Spirit: 4, Essence: 6, Matter: 1, Substance: 1 },
    elementalBalance: { Fire: 0.4, Water: 0.3, Earth: 0.2, Air: 0.1 },
    dominantElement: "Fire",
    planets: [],
  }),
}));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { updateUserProfile: async () => ({ id: "onboarding-user" }) },
}));

/** The planetary agents' `/api/generate-recipe` body: `cosmicRecipeSchema`. */
const AGENT_RECIPE = {
  ...VALID_RECIPE,
  title: "Saffron Hearth Broth",
  short_description: "A restorative broth for a first night.",
  cuisine: "Persian",
  elementalBalance: { fire: 40, water: 30, earth: 20, air: 10 },
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Runs ignition with the generator proxy either real or failing. */
async function igniteWith(proxy: "generator" | "down", agentRecipe: unknown = AGENT_RECIPE): Promise<unknown> {
  installFetchMock(
    jest.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/api/generate-recipe")) return json(agentRecipe);
      if (proxy === "down") return json({ error: "unavailable" }, 503);
      const { method = "POST", headers = {}, body = null } = init;
      return generate(new NextRequest(url, { method, headers, body }));
    }),
  );
  const response = await ignite(
    new Request("https://alchm.kitchen/api/agent-forge/ignite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dob: "1990-05-15T10:30:00.000Z", city: "New York", latitude: 40.7, longitude: -74 }),
    }),
  );
  const body: unknown = await response.json();
  return body;
}

/** How often today's recipe count went up. */
function dailyCounts(): number {
  return mockExecuteQuery.mock.calls.filter(([sql]) => sql.includes("INSERT INTO user_daily_limits")).length;
}

describe("the onboarding reveal's recipe", () => {
  beforeEach(() => {
    mockExecuteQuery.mockClear();
    for (const level of ["log", "info", "warn"] as const) {
      jest.spyOn(console, level).mockImplementation(() => {});
    }
  });

  afterEach(() => jest.restoreAllMocks());

  it.each([
    // Only the generator route adds `verification`, which shows who answered.
    { producer: "the recipe generator", proxy: "generator" as const, fromGenerator: true },
    { producer: "the planetary agents fallback", proxy: "down" as const, fromGenerator: false },
  ])("renders the recipe from $producer", async ({ proxy, fromGenerator }) => {
    const body = await igniteWith(proxy);
    expect(body).toHaveProperty("cosmicRecipe.title", "Saffron Hearth Broth");
    expect(JSON.stringify(body).includes('"verification"')).toBe(fromGenerator);
    expect(dailyCounts()).toBe(1);

    const { cosmicRecipe } = parseIgniteResponse(body);
    expect(cosmicRecipe).toMatchObject({
      name: "Saffron Hearth Broth",
      description: "A restorative broth for a first night.",
      cuisine: "Persian",
      elementalProperties: { Fire: 0.4, Water: 0.3, Earth: 0.2, Air: 0.1 },
      ingredients: [{ name: "salt", amount: 1, unit: "tsp" }],
      instructions: ["Do the thing."],
    });
    if (!cosmicRecipe) return;

    const html = renderToStaticMarkup(<RecipeCard recipe={cosmicRecipe} />);
    expect(html).toContain("Saffron Hearth Broth");
    expect(html).toContain("A restorative broth for a first night.");
    expect(html).toContain('style="width:40%" title="Fire"');
  });

  it("shows no recipe when the fallback's recipe fails the safety check", async () => {
    const undercooked = {
      ...AGENT_RECIPE,
      ingredients: [{ name: "chicken breast", quantity: "1", unit: "lb", optional: false, substitutions: [] }],
      steps: [
        {
          step_number: 1,
          instruction: "Cook chicken breast to 140°F internal temp.",
          time_minutes: 15,
          cooking_method: "bake",
          tips: [],
        },
      ],
    };
    const body = await igniteWith("down", undercooked);
    expect(body).toMatchObject({ success: true, cosmicRecipe: null });
    expect(dailyCounts()).toBe(0);
    expect(parseIgniteResponse(body).cosmicRecipe).toBeUndefined();
  });
});
