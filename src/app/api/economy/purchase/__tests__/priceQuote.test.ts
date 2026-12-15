/**
 * @jest-environment node
 *
 * The dashboard TokenGate shows the price `GET /api/economy/purchase` quotes,
 * and `POST` charges it: both come from one quote (src/lib/economy/purchaseQuote).
 * A POST carrying the price the buyer was shown (`maxCost`) is refused and
 * re-quoted, never charged, when the live price has risen above it.
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";
import { z } from "zod";
import type { PersonalizedPricingContext } from "@/lib/economy/livePricing";
import type { PurchaseResult, tokenEconomy } from "@/services/TokenEconomyService";
import type { TokenBalances } from "@/types/economy";
import { GET, POST } from "../route";

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;
type PurchaseOpts = Parameters<typeof tokenEconomy.purchaseShopItem>[2];
type Natal = Record<string, string> | null | undefined;

interface TestUser {
  id: string;
  email: string;
  profile: { userId: string };
}

const mockUser = jest.fn<() => Promise<TestUser | null>>();
const mockGetShopItem = jest.fn<(slug: string) => Promise<ShopItemRow | null>>();
const mockPurchase = jest.fn<(userId: string, slug: string, opts: PurchaseOpts) => Promise<PurchaseResult>>();
const mockHasActive = jest.fn<(userId: string, slug: string) => Promise<boolean>>();
const mockContext = jest.fn<(natal: Natal) => Promise<PersonalizedPricingContext>>();

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (): Promise<TestUser | null> => mockUser(),
}));
jest.mock("@/lib/rateLimit", () => ({
  rateLimit: (): Promise<{ allowed: boolean }> => Promise.resolve({ allowed: true }),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: (slug: string): Promise<ShopItemRow | null> => mockGetShopItem(slug),
    purchaseShopItem: (userId: string, slug: string, opts: PurchaseOpts): Promise<PurchaseResult> =>
      mockPurchase(userId, slug, opts),
    hasActivePurchase: (userId: string, slug: string): Promise<boolean> => mockHasActive(userId, slug),
    getBalances: (): Promise<TokenBalances> => Promise.resolve(BALANCES),
  },
}));
jest.mock("@/lib/economy/livePricing", () => ({
  ...jest.requireActual<typeof import("@/lib/economy/livePricing")>("@/lib/economy/livePricing"),
  getPersonalizedPricingContext: (natal: Natal): Promise<PersonalizedPricingContext> => mockContext(natal),
}));

const SLUG = "unlock-restaurant-creator";
const URL_BASE = "http://localhost/api/economy/purchase";
const USER: TestUser = { id: "5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b2a", email: "ada@example.com", profile: { userId: "u-1" } };
const BALANCES: TokenBalances = {
  spirit: 50, essence: 50, matter: 50, substance: 50,
  lastDailyClaimAt: null, lastDailyClaimAgentsAt: null, updatedAt: "2026-12-14T12:00:00.000Z",
};
const RESTAURANT_CREATOR: ShopItemRow = {
  id: "0d6f9a3e-1b2c-4d5e-8f70-123456789abc", slug: SLUG, title: "Restaurant Creator", description: null,
  category: "feature", costSpirit: 0, costEssence: 10, costMatter: 10, costSubstance: 0, isOneTime: true, isActive: true,
};
/** Restaurant Creator's stored 10/10 prices at 11.54 per axis under this context. */
const CONTEXT: PersonalizedPricingContext = {
  multiplier: 1.12, aNumber: 6.2, dominantElement: "Fire", timestamp: "2026-12-14T12:00:00.000Z",
  perToken: { spirit: 0.9, essence: 1.154, matter: 1.1537, substance: 1.3 },
  natalWeights: null, transitWeights: { spirit: 0.2, essence: 0.3, matter: 0.3, substance: 0.2 }, personalized: false,
};
const LIVE = { spirit: 0, essence: 11.54, matter: 11.54, substance: 0 };
/** What RecommendationsPanel hard-coded into the gate. */
const OLD_DISPLAY = { spirit: 0, essence: 10, matter: 10, substance: 0 };
const SUCCESS: PurchaseResult = { success: true, balances: BALANCES, transactionGroupId: "grp-1", autoSwap: null };

const CoinsSchema = z.object({ spirit: z.number(), essence: z.number(), matter: z.number(), substance: z.number() });
const QuoteSchema = z.object({
  success: z.literal(true),
  hasAccess: z.boolean(),
  item: z.object({ isOneTime: z.boolean(), cost: CoinsSchema, liveCost: CoinsSchema }),
});
const PriceChangedSchema = z.object({
  success: z.literal(false),
  reason: z.literal("price_changed"),
  message: z.string().min(1),
  liveCost: CoinsSchema,
});

async function call(pending: Promise<Response>): Promise<{ status: number; json: unknown }> {
  const res = await pending;
  const json: unknown = await res.json();
  return { status: res.status, json };
}

function quoteRequest(): NextRequest {
  return new NextRequest(`${URL_BASE}?shopItemSlug=${SLUG}`);
}

function buyRequest(body: unknown): NextRequest {
  return new NextRequest(URL_BASE, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

function chargedCost(): unknown {
  return mockPurchase.mock.calls[0]?.[2]?.overrideCosts;
}

beforeEach(() => {
  for (const mock of [mockUser, mockGetShopItem, mockPurchase, mockHasActive, mockContext]) mock.mockReset();
  mockUser.mockResolvedValue(USER);
  mockGetShopItem.mockResolvedValue(RESTAURANT_CREATOR);
  mockHasActive.mockResolvedValue(false);
  mockContext.mockResolvedValue(CONTEXT);
  mockPurchase.mockResolvedValue(SUCCESS);
});

describe("GET quotes the price POST charges", () => {
  it("returns the live personalized price beside the stored cost", async () => {
    const { status, json } = await call(GET(quoteRequest()));
    expect(status).toBe(200);
    const { item } = QuoteSchema.parse(json);
    expect(item.cost).toEqual(OLD_DISPLAY);
    expect(item.liveCost).toEqual(LIVE);
  });

  it("charges exactly the quoted price", async () => {
    const quoted = QuoteSchema.parse((await call(GET(quoteRequest()))).json).item.liveCost;
    const { status } = await call(POST(buyRequest({ shopItemSlug: SLUG, maxCost: quoted })));
    expect(status).toBe(200);
    expect(mockPurchase).toHaveBeenCalledTimes(1);
    expect(chargedCost()).toEqual(quoted);
  });
});

describe("POST never charges more than the price shown", () => {
  it("refuses and re-quotes when the live price is above the shown one (the old 10/10 display)", async () => {
    const { status, json } = await call(POST(buyRequest({ shopItemSlug: SLUG, maxCost: OLD_DISPLAY })));
    expect(status).toBe(409);
    expect(PriceChangedSchema.parse(json).liveCost).toEqual(LIVE);
    expect(mockPurchase).not.toHaveBeenCalled();
  });

  it("charges the live price, not the shown one, when the live price fell", async () => {
    const shown = { spirit: 0, essence: 12, matter: 12, substance: 0 };
    const { status } = await call(POST(buyRequest({ shopItemSlug: SLUG, maxCost: shown })));
    expect(status).toBe(200);
    expect(chargedCost()).toEqual(LIVE);
  });

  it("still charges the live price for a caller that sends no maxCost", async () => {
    const { status } = await call(POST(buyRequest({ shopItemSlug: SLUG })));
    expect(status).toBe(200);
    expect(chargedCost()).toEqual(LIVE);
  });

  const MALFORMED: ReadonlyArray<readonly [string, unknown]> = [
    ["a negative axis", { ...LIVE, essence: -1 }],
    ["a missing axis", { spirit: 0, essence: 11.54, matter: 11.54 }],
    ["a string amount", { ...LIVE, matter: "11.54" }],
    ["a bare number", 11.54],
  ];

  it.each(MALFORMED)("400s a maxCost with %s, before any charge", async (_label, maxCost) => {
    const { status } = await call(POST(buyRequest({ shopItemSlug: SLUG, maxCost })));
    expect(status).toBe(400);
    expect(mockPurchase).not.toHaveBeenCalled();
  });
});
