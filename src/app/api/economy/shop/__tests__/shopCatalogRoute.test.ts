/**
 * @jest-environment node
 *
 * GET /api/economy/shop: public by design. A signed-out visitor gets 200 with
 * the same active catalog, `authenticated: false`, no balances and nothing
 * owned; a signed-in one also gets balances, ownership and affordability.
 * recipe-nft-mint is never listed, and `fulfillable` comes from the real
 * fulfillment rule. Items are checked against the storefront's own schema.
 * A signed-in viewer's `liveCost` is the price a purchase charges them: the
 * personalized quote of src/lib/economy/purchaseQuote.ts.
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";
import { z } from "zod";
import { validNatalChart } from "@/__tests__/helpers/companionFixtures";
import { shopSignedOutResponseSchema } from "@/lib/economy/clientSchemas";
import { buyBlocker, countByAvailability, isAvailable } from "@/components/shop/shopModel";
import type { PersonalizedPricingContext } from "@/lib/economy/livePricing";
import { _logger } from "@/lib/logger";
import { RawShopItemsResponseSchema, ShopItemSchema } from "@/lib/validation/shopResponseSchemas";
import type { tokenEconomy } from "@/services/TokenEconomyService";
import type { UserWithProfile } from "@/services/userDatabaseService";
import type { TokenBalances } from "@/types/economy";
import { GET } from "../route";

type ShopListRow = Awaited<ReturnType<typeof tokenEconomy.getShopItems>>[number];
type ShopListOptions = { category?: string; onlyActive?: boolean } | undefined;

type Viewer = Pick<UserWithProfile, "id" | "profile">;

const mockUser = jest.fn<(req: NextRequest, opts?: { optional?: boolean }) => Promise<Viewer | null>>();
const mockGetShopItems = jest.fn<(opts: ShopListOptions) => Promise<ShopListRow[]>>();
const mockGetBalances = jest.fn<(userId: string) => Promise<TokenBalances>>();
const mockExecute = jest.fn<(sql: string, params: unknown[]) => Promise<{ rows: Array<{ slug: string }> }>>();

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (req: NextRequest, opts?: { optional?: boolean }): Promise<Viewer | null> =>
    mockUser(req, opts),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItems: (opts: ShopListOptions): Promise<ShopListRow[]> => mockGetShopItems(opts),
    getBalances: (userId: string): Promise<TokenBalances> => mockGetBalances(userId),
  },
}));
jest.mock("@/lib/economy/livePricing", () => ({
  ...jest.requireActual<typeof import("@/lib/economy/livePricing")>("@/lib/economy/livePricing"),
  getPersonalizedPricingContext: (natal: Record<string, string> | null | undefined): Promise<PersonalizedPricingContext> =>
    Promise.resolve(natal ? PERSONAL : PRICING),
}));
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params: unknown[]): Promise<{ rows: Array<{ slug: string }> }> => mockExecute(sql, params),
}));

const UNIFORM = { spirit: 1.2, essence: 1.2, matter: 1.2, substance: 1.2 };
const TRANSIT = { spirit: 0.25, essence: 0.25, matter: 0.25, substance: 0.25 };
/** The global rate: what a viewer without a chart, or signed out, is quoted. */
const PRICING: PersonalizedPricingContext = {
  multiplier: 1.2, aNumber: 5.46, dominantElement: "Fire", timestamp: "2026-12-12T00:00:00.000Z",
  perToken: UNIFORM, natalWeights: null, transitWeights: TRANSIT, personalized: false,
};
/** A viewer with a chart: Essence is cheaper for them, Matter dearer. */
const PERSONAL: PersonalizedPricingContext = {
  ...PRICING, perToken: { ...UNIFORM, essence: 0.8, matter: 1.5 }, natalWeights: TRANSIT, personalized: true,
};
const USER_ID = "5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b2a";
const NO_CHART: Viewer = { id: USER_ID, profile: { userId: USER_ID } };
const CHARTED: Viewer = {
  id: USER_ID,
  profile: {
    userId: USER_ID,
    natalChart: validNatalChart({
      dateTime: "1991-06-23T14:24:00.000Z", latitude: 40.69, longitude: -73.99, timezone: "America/New_York",
    }),
  },
};

const CatalogSchema = z.object({
  success: z.literal(true),
  authenticated: z.boolean(),
  balances: z.object({ spirit: z.number(), essence: z.number(), matter: z.number(), substance: z.number() }).nullable(),
  items: z.array(
    z.object({
      slug: z.string(), isOneTime: z.boolean(), owned: z.boolean(), canAfford: z.boolean(), fulfillable: z.boolean(),
      liveCost: z.object({ spirit: z.number(), essence: z.number(), matter: z.number(), substance: z.number() }),
    }),
  ),
});
type Catalog = z.infer<typeof CatalogSchema>;

function listRow(slug: string, category: string, overrides: Partial<ShopListRow> = {}): ShopListRow {
  return {
    id: `id-${slug}`, slug, title: slug, description: null, category,
    costSpirit: 0, costEssence: 25, costMatter: 0, costSubstance: 0,
    isOneTime: true, isActive: true, sortOrder: 1, ...overrides,
  };
}

const ROWS: ShopListRow[] = [
  listRow("unlock-restaurant-creator", "feature"),
  listRow("theme-fire", "theme", { costEssence: 0, costMatter: 50 }),
  listRow("streak-freeze", "freeze", { isOneTime: false, costEssence: 5 }),
  listRow("recipe-nft-mint", "feature", { costEssence: 0 }),
  listRow("report-natal-deep", "report", { isOneTime: null }),
];

function balances(amounts: Partial<Pick<TokenBalances, "spirit" | "essence" | "matter" | "substance">>): TokenBalances {
  return {
    spirit: 0, essence: 0, matter: 0, substance: 0,
    lastDailyClaimAt: null, lastDailyClaimAgentsAt: null, updatedAt: "2026-12-12T00:00:00.000Z", ...amounts,
  };
}

async function getCatalog(query = "?category=all"): Promise<{ status: number; json: unknown }> {
  const res = await GET(new NextRequest(`http://localhost/api/economy/shop${query}`));
  const json: unknown = await res.json();
  return { status: res.status, json };
}

function bySlug(catalog: Catalog): Map<string, Catalog["items"][number]> {
  return new Map(catalog.items.map((entry) => [entry.slug, entry]));
}

beforeEach(() => {
  for (const mock of [mockUser, mockGetShopItems, mockGetBalances, mockExecute]) mock.mockReset();
  mockGetShopItems.mockResolvedValue(ROWS);
  mockExecute.mockResolvedValue({ rows: [] });
});

describe("signed out", () => {
  it("serves the catalog with no balances, nothing owned, and reads no wallet data", async () => {
    mockUser.mockResolvedValue(null);
    const { status, json } = await getCatalog();
    expect(status).toBe(200);
    expect(mockUser).toHaveBeenCalledWith(expect.any(NextRequest), { optional: true });
    expect(shopSignedOutResponseSchema.safeParse(json).success).toBe(true);
    const catalog = CatalogSchema.parse(json);
    expect(catalog).toMatchObject({ authenticated: false, balances: null });
    expect(catalog.items.filter((entry) => entry.owned || entry.canAfford)).toEqual([]);
    expect(mockGetBalances).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("never lists recipe-nft-mint, and every item satisfies the storefront schema", async () => {
    mockUser.mockResolvedValue(null);
    const { json } = await getCatalog();
    const raw = RawShopItemsResponseSchema.parse(json).items ?? [];
    expect(raw.map((entry) => ShopItemSchema.safeParse(entry).success)).toEqual([true, true, true, true]);
    expect(CatalogSchema.parse(json).items.map((entry) => entry.slug)).toEqual([
      "unlock-restaurant-creator", "theme-fire", "streak-freeze", "report-natal-deep",
    ]);
  });

  it("marks only reader-backed one-time items fulfillable, reading a null isOneTime as one-time", async () => {
    mockUser.mockResolvedValue(null);
    const items = bySlug(CatalogSchema.parse((await getCatalog()).json));
    expect([...items].map(([slug, entry]) => [slug, entry.fulfillable])).toEqual([
      ["unlock-restaurant-creator", true], ["theme-fire", false], ["streak-freeze", false], ["report-natal-deep", false],
    ]);
    expect(items.get("report-natal-deep")?.isOneTime).toBe(true);
  });
});

describe("signed in", () => {
  it("adds balances, ownership and affordability against the live price", async () => {
    mockUser.mockResolvedValue(NO_CHART);
    mockGetBalances.mockResolvedValue(balances({ essence: 40, matter: 10 }));
    mockExecute.mockResolvedValue({ rows: [{ slug: "theme-fire" }] });
    const { json } = await getCatalog();
    const catalog = CatalogSchema.parse(json);
    expect(catalog).toMatchObject({ authenticated: true, balances: { essence: 40, matter: 10 } });
    expect(shopSignedOutResponseSchema.safeParse(json).success).toBe(false);
    const items = bySlug(catalog);
    expect(items.get("theme-fire")?.owned).toBe(true);
    expect(items.get("unlock-restaurant-creator")?.canAfford).toBe(true); // 25 × 1.2 = 30 ≤ 40
    expect(items.get("theme-fire")?.canAfford).toBe(false); // 50 × 1.2 = 60 > 10
    expect(mockExecute).toHaveBeenCalledWith(expect.stringContaining("FROM user_purchases"), [USER_ID]);
  });

  it("quotes a viewer with a chart their personalized price: the price a purchase charges them", async () => {
    mockUser.mockResolvedValue(CHARTED);
    mockGetBalances.mockResolvedValue(balances({ essence: 25, matter: 60 }));
    const items = bySlug(CatalogSchema.parse((await getCatalog()).json));
    expect(items.get("unlock-restaurant-creator")?.liveCost).toEqual({ spirit: 0, essence: 20, matter: 0, substance: 0 });
    expect(items.get("theme-fire")?.liveCost).toEqual({ spirit: 0, essence: 0, matter: 75, substance: 0 });
    // Affordability follows the same price: 20 ≤ 25 essence; 75 > 60 matter.
    expect(items.get("unlock-restaurant-creator")?.canAfford).toBe(true);
    expect(items.get("theme-fire")?.canAfford).toBe(false);
  });

  it("quotes a signed-out viewer the global rate", async () => {
    mockUser.mockResolvedValue(null);
    const items = bySlug(CatalogSchema.parse((await getCatalog()).json));
    expect(items.get("unlock-restaurant-creator")?.liveCost).toEqual({ spirit: 0, essence: 30, matter: 0, substance: 0 });
  });

  it("marks a fulfillable one-time item bought off-chain as owned on /shop and blocks duplicate burning", async () => {
    mockUser.mockResolvedValue(NO_CHART);
    mockGetBalances.mockResolvedValue(balances({ essence: 100 }));
    mockExecute.mockResolvedValue({ rows: [{ slug: "unlock-restaurant-creator" }] });
    const { json } = await getCatalog();
    const parsed = RawShopItemsResponseSchema.parse(json);
    const items = parsed.items ?? [];
    const unlock = items.find((entry) => entry.slug === "unlock-restaurant-creator");
    expect(unlock).toBeDefined();
    expect(unlock?.owned).toBe(true);
    expect(unlock ? isAvailable(unlock) : true).toBe(false);
    expect(countByAvailability(items, "all")).toEqual({ all: 4, available: 0, owned: 1 });
    if (unlock) {
      expect(
        buyBlocker(unlock, {
          authenticated: true,
          status: {
            configured: true,
            walletLinked: true,
            walletAddress: "0x1111111111111111111111111111111111111111",
            onchain: { spirit: 100, essence: 100, matter: 100, substance: 100 },
            pendingCount: 0,
            settledCount: 0,
            rail: "eip155:84532",
          },
          busySlug: null,
          isResumable: () => false,
        }),
      ).toBe("owned");
    }
  });

  it("degrades a failed ownership lookup to nothing owned, and logs it", async () => {
    const logError = jest.spyOn(_logger, "error").mockImplementation((): void => undefined);
    mockUser.mockResolvedValue(NO_CHART);
    mockGetBalances.mockResolvedValue(balances({}));
    mockExecute.mockRejectedValue(new Error("pool exhausted"));
    const { status, json } = await getCatalog();
    expect(status).toBe(200);
    expect(CatalogSchema.parse(json).items.filter((entry) => entry.owned)).toEqual([]);
    expect(logError).toHaveBeenCalledWith("[economy/shop] owned-slug lookup failed:", expect.any(Error));
  });
});

describe("query and failure handling", () => {
  it("defaults to the feature category and lists everything for category=all", async () => {
    mockUser.mockResolvedValue(null);
    await getCatalog("");
    await getCatalog("?category=all");
    expect(mockGetShopItems.mock.calls).toEqual([[{ category: "feature", onlyActive: true }], [{ onlyActive: true }]]);
  });

  it("answers 500 when the catalog itself cannot be read", async () => {
    mockUser.mockResolvedValue(null);
    mockGetShopItems.mockRejectedValue(new Error("db down"));
    const { status, json } = await getCatalog();
    expect(status).toBe(500);
    expect(json).toMatchObject({ success: false });
  });
});
