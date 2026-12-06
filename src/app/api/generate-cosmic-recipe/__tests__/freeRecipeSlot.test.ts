/**
 * @jest-environment node
 *
 * Today's free recipe is held before it is generated: parallel requests cannot
 * both have it, an unreadable limit refuses, and every failure frees it.
 *
 * @file src/app/api/generate-cosmic-recipe/__tests__/freeRecipeSlot.test.ts
 */
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeLedgerFake } from "@/__tests__/helpers/recipeLedgerFake";
import { computeCosmicRequestFingerprint } from "@/lib/cooking/cosmicGenerationOperations";
import { VALID_RECIPE } from "./helpers/validCosmicRecipe";
import { POST } from "../route";

const USER = "00000000-0000-4000-8000-000000000001";
const KEY = "quiz-dal-retry-0001";
const PROMPT = "A nourishing meal";
const CRON = "test-cron-secret";
const ADMIN = "operator@alchm.kitchen";

const mockPurchase = jest.fn();
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: async () => ({ isActive: true }),
    purchaseShopItem: (...args: unknown[]) => mockPurchase(...args),
    creditMultipleTokensDetailed: jest.fn(),
  },
}));
jest.mock("@/lib/auth/demoAccess", () => ({ gateDemoOrAuth: async () => ({ mode: "auth", userId: USER }) }));
const mockGetUser = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({ userDatabase: { getUserById: () => mockGetUser() } }));
const mockAdmin = jest.fn();
jest.mock("@/lib/auth/adminEmails", () => ({
  isOperatorAccount: (user: unknown) => mockAdmin(user),
  isAdminEmail: () => false,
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
jest.mock("@/services/questEventReporter", () => ({ reportQuestEventBestEffort: async () => undefined }));
jest.mock("@/services/FoodDiaryService", () => ({ foodDiaryService: { getEntries: async () => [] } }));

interface Send {
  key?: string | null;
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
}

function generate({ key = KEY, headers = {}, body = {} }: Send = {}): Promise<Response> {
  return POST(
    new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ prompt: PROMPT, ...(key === null ? {} : { idempotencyKey: key }), ...body }),
    }),
  );
}

async function answer(response: Promise<Response>): Promise<[number, unknown]> {
  const settled = await response;
  const body: unknown = await settled.json();
  return [settled.status, body];
}

function agents(status = 200): jest.Mock {
  const text = status === 200 ? JSON.stringify(VALID_RECIPE) : "{}";
  return installFetchMock(jest.fn(async () => new Response(text, { status })));
}

/** The agents service answering only once `release` is called. */
function slowAgents(): { release: () => void; fetch: jest.Mock } {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const fetch = installFetchMock(
    jest.fn(async () => {
      await gate;
      return new Response(JSON.stringify(VALID_RECIPE), { status: 200 });
    }),
  );
  return { release, fetch };
}

function operation(key = KEY) {
  return mockLedger.operations.get(`${USER}|${key}`);
}

/** Fails the next statement containing `text`, with a PostgreSQL error code if given. */
function failNext(text: string, code?: string): void {
  const real = mockLedger.executeQuery;
  mockLedger.executeQuery = async (sql, params) => {
    if (sql.includes(text)) {
      mockLedger.executeQuery = real;
      throw Object.assign(new Error("query failed"), code ? { code } : {});
    }
    return real(sql, params);
  };
}

const ledgerQuery = mockLedger.executeQuery;
const originalCronSecret = process.env.CRON_SECRET;

beforeEach(() => {
  jest.resetAllMocks();
  process.env.CRON_SECRET = CRON;
  mockLedger.reset();
  mockLedger.executeQuery = ledgerQuery;
  mockGetUser.mockResolvedValue({ id: USER, email: "u@example.com", roles: [] });
  mockAdmin.mockReturnValue(false);
  mockPurchase.mockResolvedValue({ success: false, reason: "insufficient_funds" });
  for (const level of ["log", "info", "warn", "error"] as const) jest.spyOn(console, level).mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());
afterAll(() => {
  process.env.CRON_SECRET = originalCronSecret;
});

describe("parallel first requests of the day", () => {
  it.each([["another key", "second-request-0002"], ["no key", null]])(
    "get one free recipe, and the other (%s) is told to retry without a charge",
    async (_case, key) => {
      const { release } = slowAgents();
      const first = generate();
      await new Promise((resolve) => setTimeout(resolve, 20));
      const second = generate({ key });
      setTimeout(release, 50);

      const [[firstStatus], [secondStatus, secondBody]] = await Promise.all([answer(first), answer(second)]);

      expect([firstStatus, secondStatus]).toEqual([200, 409]);
      expect(secondBody).toMatchObject({ error: "free_recipe_in_progress" });
      expect(mockPurchase).not.toHaveBeenCalled();
      expect(mockLedger.count).toBe(1);
      expect(mockLedger.hold).toBeNull();
      if (key) expect(operation(key)).toMatchObject({ status: "failed" });
    },
  );
});

describe("the free recipe's hold", () => {
  const held = (holder: string, until = new Date(Date.now() + 60_000)) => {
    mockLedger.hold = { holder, until };
  };

  it("refuses while another request holds it, and frees the key", async () => {
    agents();
    held("other-request");

    const [status, body] = await answer(generate());

    expect(status).toBe(409);
    expect(body).toMatchObject({ error: "free_recipe_in_progress" });
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "failed" });
  });

  it("is taken again by the same operation retrying", async () => {
    agents();
    held(KEY);
    mockLedger.seed(USER, KEY, {
      request_fingerprint: computeCosmicRequestFingerprint({ prompt: PROMPT }),
      expires_at: new Date(0),
    });

    expect((await generate()).status).toBe(200);
    expect(mockLedger.count).toBe(1);
  });

  it("is taken once the earlier hold has expired", async () => {
    agents();
    held("crashed-request", new Date(Date.now() - 1));

    expect((await generate()).status).toBe(200);
  });

  it("is freed at once when the generation fails", async () => {
    agents(502);
    expect((await generate()).status).toBe(502);
    expect(mockLedger.hold).toBeNull();

    agents();
    expect((await generate({ key: "second-request-0002" })).status).toBe(200);
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it("does not apply once today's free recipe is used", async () => {
    agents();
    mockLedger.count = 1;

    expect((await generate()).status).toBe(402);
    expect(mockPurchase).toHaveBeenCalledTimes(1);
    expect(mockLedger.hold).toBeNull();
  });

  it("is not taken by the scheduled probe", async () => {
    held("other-request");
    const time = Date.now();
    const signature = `${time}.${createHmac("sha256", CRON).update(`synthetic-probe:${time}`).digest("hex")}`;

    const response = await generate({
      headers: { "x-synthetic-probe": "true", "x-synthetic-probe-signature": signature },
    });

    expect(response.status).toBe(200);
    expect(mockLedger.hold?.holder).toBe("other-request");
  });

  it("does not stop an operator", async () => {
    agents();
    mockAdmin.mockReturnValue(true);
    held("other-request");

    expect((await generate()).status).toBe(200);
    expect(mockPurchase).not.toHaveBeenCalled();
  });
});

describe("an unreadable daily limit", () => {
  it("refuses before generating, charges nothing and frees the key", async () => {
    const fetch = agents();
    failNext("user_daily_limits");

    const [status, body] = await answer(generate());

    expect(status).toBe(503);
    expect(body).toMatchObject({ error: "ledger_unavailable" });
    expect(fetch).not.toHaveBeenCalled();
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "failed" });
  });

  it("refuses the same way when the user cannot be read either", async () => {
    agents();
    mockGetUser.mockRejectedValue(new Error("database down"));
    failNext("user_daily_limits");

    const [status, body] = await answer(generate());

    expect(status).toBe(503);
    expect(body).toMatchObject({ error: "ledger_unavailable" });
  });

  it("still lets an operator generate", async () => {
    agents();
    mockAdmin.mockReturnValue(true);
    failNext("user_daily_limits");

    expect((await generate()).status).toBe(200);
  });

  it.each([
    [0, 200],
    [1, 402],
  ])("falls back to the count while the hold columns do not exist (count %i)", async (count, status) => {
    agents();
    mockLedger.count = count;
    failNext("free_reserved_until", "42703");

    expect((await generate()).status).toBe(status);
  });
});

describe("a delivered free recipe whose count cannot be written with its replay", () => {
  it("is counted again on its own once the replay is stored", async () => {
    agents();
    failNext("recipes_generated + 1");

    const response = await generate();

    expect(response.status).toBe(200);
    expect(operation()).toMatchObject({ status: "completed" });
    expect(mockLedger.count).toBe(1);
    expect(mockLedger.hold).toBeNull();
  });
});
