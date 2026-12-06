/**
 * @jest-environment node
 *
 * The onboarding reveal's recipe from each producer to the rendered card: the
 * real ignite route running the real generator in its own process, ignite's
 * direct fallback to the planetary agents, and the real operation ledger. Only
 * the network edges, auth, storage and the token ledger are faked.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeLedgerFake } from "@/__tests__/helpers/recipeLedgerFake";
import { POST as ignite } from "@/app/api/agent-forge/ignite/route";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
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
const mockLedger = recipeLedgerFake();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockLedger.executeQuery(sql, params),
  withTransaction: (work: (client: object) => Promise<unknown>) => mockLedger.withTransaction(work),
}));
const mockPurchase = jest.fn();
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: { purchaseShopItem: (...args: unknown[]) => mockPurchase(...args) },
}));
jest.mock("@/services/questEventReporter", () => ({ reportQuestEventBestEffort: async () => undefined }));
jest.mock("@/services/FoodDiaryService", () => ({ foodDiaryService: { getEntries: async () => [] } }));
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
  userDatabase: {
    updateUserProfile: async () => ({ id: "onboarding-user" }),
    getUserById: async () => ({ id: "onboarding-user", email: "new@example.com", roles: [] }),
  },
}));

/** The planetary agents' `/api/generate-recipe` body: `cosmicRecipeSchema`. */
const AGENT_RECIPE = {
  ...VALID_RECIPE,
  title: "Saffron Hearth Broth",
  short_description: "A restorative broth for a first night.",
  cuisine: "Persian",
  elementalBalance: { fire: 40, water: 30, earth: 20, air: 10 },
};

const UNDERCOOKED = {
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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** The planetary agents. The direct fallback is the only call that asks for the free tier. */
function agents({ generator, fallback }: { generator: () => Response; fallback?: () => Response }): jest.Mock {
  return installFetchMock(
    jest.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("https://api.agents.example/api/generate-recipe");
      const direct = String(init.body).includes('"tier":"free"');
      return direct ? (fallback ?? generator)() : generator();
    }),
  );
}

const healthy = (): Response => json(AGENT_RECIPE);
const broken = (): Response => json({ detail: "agents unavailable" }, 502);

async function igniteOnce(): Promise<unknown> {
  const response = await ignite(
    new Request("https://alchm.kitchen/api/agent-forge/ignite", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: "session=onboarding" },
      body: JSON.stringify({ dob: "1990-05-15T10:30:00.000Z", city: "New York", latitude: 40.7, longitude: -74 }),
    }),
  );
  const body: unknown = await response.json();
  return body;
}

function expectCard(body: unknown): void {
  const { cosmicRecipe, recipeStatus } = parseIgniteResponse(body);
  expect(recipeStatus).toBe("ready");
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
}

beforeEach(() => {
  mockLedger.reset();
  mockPurchase.mockClear();
  for (const level of ["log", "info", "warn", "error"] as const) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
});

afterEach(() => jest.restoreAllMocks());

describe("the onboarding reveal's recipe", () => {
  it.each([
    // Only the generator route adds `verification`, which shows who answered.
    { producer: "the recipe generator", calls: { generator: healthy }, fromGenerator: true, requests: 1 },
    {
      producer: "the planetary agents fallback",
      calls: { generator: broken, fallback: healthy },
      fromGenerator: false,
      // The generator's attempt and one retry, then the fallback.
      requests: 3,
    },
  ])("renders the recipe from $producer", async ({ calls, fromGenerator, requests }) => {
    const fetch = agents(calls);
    const body = await igniteOnce();
    expect(JSON.stringify(body).includes('"verification"')).toBe(fromGenerator);
    expect(fetch).toHaveBeenCalledTimes(requests);
    expect(mockLedger.count).toBe(1);
    expectCard(body);
  });

  it("shows no recipe when the fallback's recipe fails the safety check", async () => {
    agents({ generator: broken, fallback: () => json(UNDERCOOKED) });
    const body = await igniteOnce();
    expect(body).toMatchObject({ success: true, cosmicRecipe: null, recipeStatus: "retry" });
    expect(mockLedger.count).toBe(0);
    expect(parseIgniteResponse(body).cosmicRecipe).toBeUndefined();
  });
});

describe("asking for the onboarding recipe again", () => {
  it.each([
    ["the generator's", { generator: healthy }],
    ["the fallback's", { generator: broken, fallback: healthy }],
  ])("returns %s recipe without making or charging for another", async (_label, calls) => {
    agents(calls);
    await igniteOnce();
    const fetch = agents(calls);
    expectCard(await igniteOnce());
    expect(fetch).not.toHaveBeenCalled();
    expect(mockLedger.count).toBe(1);
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it("still has today's free recipe after a failed generation", async () => {
    agents({ generator: broken });
    await expect(igniteOnce()).resolves.toMatchObject({ recipeStatus: "retry" });
    expect(mockLedger.count).toBe(0);
    agents({ generator: healthy });
    expectCard(await igniteOnce());
    expect(mockLedger.count).toBe(1);
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it("never charges when today's free recipe was used elsewhere", async () => {
    mockLedger.count = 1;
    const fetch = agents({ generator: healthy });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await expect(igniteOnce()).resolves.toMatchObject({
        cosmicRecipe: null,
        recipeStatus: "complimentary_used",
        recipeMessage: "Today's complimentary recipe has already been used.",
      });
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(mockLedger.count).toBe(1);
  });

  it("keeps today's recipe when a later ledger read fails", async () => {
    agents({ generator: healthy });
    await igniteOnce();
    const real = mockLedger.executeQuery;
    let failures = 1;
    mockLedger.executeQuery = async (sql, params) => {
      if (sql.trimStart().startsWith("SELECT operation_key") && failures-- > 0) throw new Error("query timeout");
      return real(sql, params);
    };
    await expect(igniteOnce()).resolves.toMatchObject({ recipeStatus: "unchecked" });
    mockLedger.executeQuery = real;
    expectCard(await igniteOnce());
    expect(mockLedger.count).toBe(1);
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it("makes one generation for two submissions at once", async () => {
    const fetch = agents({ generator: healthy });
    const bodies = await Promise.all([igniteOnce(), igniteOnce()]);
    expect(bodies.map((body) => parseIgniteResponse(body).recipeStatus).sort()).toEqual(["pending", "ready"]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mockLedger.count).toBe(1);
  });
});
