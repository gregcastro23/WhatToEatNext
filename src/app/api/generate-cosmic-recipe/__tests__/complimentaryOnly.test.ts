/**
 * @jest-environment node
 *
 * The options onboarding passes in process: complimentary only (never debits)
 * and its own agents budget. No HTTP request can set them. A request that ends
 * with nothing charged releases the operation key it claimed, and only that one.
 */
import { NextRequest } from "next/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeLedgerFake } from "@/__tests__/helpers/recipeLedgerFake";
import { computeCosmicRequestFingerprint } from "@/lib/cooking/cosmicGenerationOperations";
import { attachRecipeCallOptions, type RecipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { VALID_RECIPE } from "./helpers/validCosmicRecipe";
import { POST } from "../route";

const mockPurchase = jest.fn();
const mockRefund = jest.fn();
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: async () => ({ isActive: true }),
    purchaseShopItem: (...args: unknown[]) => mockPurchase(...args),
    creditMultipleTokensDetailed: (...args: unknown[]) => mockRefund(...args),
  },
}));
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: async () => ({ mode: "auth", userId: "user-1" }),
}));
const mockGetUser = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { getUserById: (...args: unknown[]) => mockGetUser(...args) },
}));
const mockLedger = recipeLedgerFake();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockLedger.executeQuery(sql, params),
  withTransaction: <T>(work: (client: object) => Promise<T>) => mockLedger.withTransaction(work),
}));
jest.mock("@/lib/economy/livePricing", () => ({
  getPersonalizedPricingContext: async () => ({ personalized: false, multiplier: 1 }),
  applyPersonalizedPricing: () => ({ spirit: 2.5, essence: 2.5, matter: 2.5, substance: 2.5 }),
}));
const mockQuest = jest.fn(async () => undefined);
jest.mock("@/services/questEventReporter", () => ({ reportQuestEventBestEffort: () => mockQuest() }));
const mockEntries = jest.fn(async (): Promise<unknown[]> => []);
jest.mock("@/services/FoodDiaryService", () => ({ foodDiaryService: { getEntries: () => mockEntries() } }));

const KEY = "onboarding-recipe:user-1:today";
const PROMPT = "A nourishing meal";
const ONBOARDING: RecipeCallOptions = { complimentaryOnly: true, upstreamBudgetMs: 45_000 };

async function generate(options?: RecipeCallOptions, body: Record<string, unknown> = {}): Promise<Response> {
  const request = new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: PROMPT, idempotencyKey: KEY, ...body }),
  });
  if (options) attachRecipeCallOptions(request, options);
  return POST(request);
}

function agents(): jest.Mock {
  return installFetchMock(jest.fn(async () => new Response(JSON.stringify(VALID_RECIPE), { status: 200 })));
}

/** Makes the next ledger lookup of the operation fail once. */
function failNextClaim(): void {
  const real = mockLedger.executeQuery;
  mockLedger.executeQuery = async (sql, params) => {
    if (sql.trimStart().startsWith("SELECT operation_key")) {
      mockLedger.executeQuery = real;
      throw new Error("query timeout");
    }
    return real(sql, params);
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLedger.reset();
  mockEntries.mockResolvedValue([]);
  mockGetUser.mockResolvedValue({ id: "user-1", email: "u@example.com", roles: [] });
  mockPurchase.mockResolvedValue({ success: true, transactionGroupId: "grp-1" });
  for (const level of ["log", "info", "warn", "error"] as const) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
});

afterEach(() => jest.restoreAllMocks());

describe("complimentary only", () => {
  it("generates today's free recipe without a debit", async () => {
    agents();
    await expect(generate(ONBOARDING)).resolves.toMatchObject({ status: 200 });
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(mockLedger.count).toBe(1);
  });

  it("answers 402 once it is used, charging nothing and leaving the key free", async () => {
    mockLedger.count = 1;
    const fetch = agents();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await generate(ONBOARDING);
      expect(response.status).toBe(402);
      await expect(response.json()).resolves.toMatchObject({ error: "complimentary_used" });
    }
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(mockQuest).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("generates nothing without the ledger, leaving a stored recipe replayable", async () => {
    agents();
    await generate(ONBOARDING);
    const fetch = agents();
    failNextClaim();
    const refused = await generate(ONBOARDING);
    expect(refused.status).toBe(503);
    await expect(refused.json()).resolves.toMatchObject({ error: "ledger_unavailable" });
    await expect(generate(ONBOARDING).then((r) => r.json())).resolves.toMatchObject({ replayed: true });
    expect(fetch).not.toHaveBeenCalled();
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it.each([
    ["today's count", "FROM user_daily_limits"],
    ["the user", "getUserById"],
  ])("generates nothing when %s cannot be read, and frees the key", async (_label, failing) => {
    mockLedger.count = 1;
    const real = mockLedger.executeQuery;
    if (failing === "getUserById") {
      mockGetUser.mockRejectedValueOnce(new Error("query timeout"));
    } else {
      mockLedger.executeQuery = async (sql, params) => {
        if (sql.includes(failing)) {
          mockLedger.executeQuery = real;
          throw new Error("query timeout");
        }
        return real(sql, params);
      };
    }
    const fetch = agents();
    const refused = await generate(ONBOARDING);
    expect(refused.status).toBe(503);
    expect(mockLedger.operations.get(`user-1|${KEY}`)?.status).toBe("failed");
    expect(mockLedger.count).toBe(1);
    expect(fetch).not.toHaveBeenCalled();
    await expect(generate(ONBOARDING)).resolves.toMatchObject({ status: 402 });
  });

  it("is not something an HTTP caller can ask for", async () => {
    mockLedger.count = 1;
    agents();
    await expect(generate(undefined, { complimentaryOnly: true })).resolves.toMatchObject({ status: 200 });
    expect(mockPurchase).toHaveBeenCalledTimes(1);
  });
});

describe("the agents budget", () => {
  it("lets an in-process caller wait past 28 s", async () => {
    agents();
    const timeouts = jest.spyOn(AbortSignal, "timeout");
    await generate(ONBOARDING);
    expect(Math.max(...timeouts.mock.calls.map(([ms]) => ms))).toBeGreaterThan(40_000);
  });

  it("starts no call with too little time left", async () => {
    const fetch = agents();
    await expect(generate({ ...ONBOARDING, upstreamBudgetMs: 5_000 })).resolves.toMatchObject({ status: 500 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps 28 s for HTTP callers, whatever they send", async () => {
    agents();
    const timeouts = jest.spyOn(AbortSignal, "timeout");
    await generate(undefined, { maxUpstreamMs: 600_000, upstreamBudgetMs: 600_000 });
    expect(Math.max(...timeouts.mock.calls.map(([ms]) => ms))).toBeLessThanOrEqual(28_000);
  });
});

describe("a failure with nothing charged", () => {
  it("releases the key, so the next request runs", async () => {
    mockEntries.mockRejectedValueOnce(new Error("diary unavailable"));
    agents();
    await expect(generate(ONBOARDING)).resolves.toMatchObject({ status: 500 });
    await expect(generate(ONBOARDING)).resolves.toMatchObject({ status: 200 });
  });

  it("keeps an unrefunded charge open for the reconciler", async () => {
    mockLedger.count = 1;
    mockEntries.mockRejectedValue(new Error("diary unavailable"));
    mockRefund.mockResolvedValue({ status: "failed", written: 0, requested: 4, balances: null });
    agents();
    await generate();
    await expect(generate()).resolves.toMatchObject({ status: 409 });
  });

  it("leaves an earlier unrefunded charge for the reconciler", async () => {
    const requestFingerprint = computeCosmicRequestFingerprint({ prompt: PROMPT });
    mockLedger.seed("user-1", KEY, {
      status: "generating",
      request_fingerprint: requestFingerprint,
      debit_tx_id: "grp-old",
      expires_at: new Date(0),
    });
    mockEntries.mockRejectedValue(new Error("diary unavailable"));
    agents();
    await generate();
    // Open for the sweep, with its charge, and free for the next try.
    expect(mockLedger.operations.get(`user-1|${KEY}`)).toMatchObject({ status: "refund_pending", debit_tx_id: "grp-old" });
  });
});
