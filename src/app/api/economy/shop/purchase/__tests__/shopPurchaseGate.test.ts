/**
 * @jest-environment node
 *
 * POST /api/economy/shop/purchase: the refusals that come before any chain
 * work. Items nothing reads (409 item_not_fulfillable, decided by the REAL
 * fulfillment rule), items off sale (404), and repeatable items without a
 * valid per-attempt nonce (400 missing_nonce). Also pins that every
 * repeatable attempt gets its own order id. Bodies are parsed with the
 * storefront's own response schema.
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";
import type { ShopBurnOrder } from "@/lib/economy/shopBurnProof";
import type { FulfillmentSubject } from "@/lib/economy/shopFulfillment";
import { shopOrderId } from "@/lib/economy/shopOrder";
import type { RedeemProof } from "@/lib/esms-chain/redeemProof";
import {
  ShopPurchaseResponseSchema,
  type ShopPurchaseResponseWire,
  type SignChallengeWire,
} from "@/lib/validation/shopResponseSchemas";
import type { tokenEconomy } from "@/services/TokenEconomyService";
import { POST } from "../route";

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;

const mockGetShopItem = jest.fn<(slug: string) => Promise<ShopItemRow | null>>();
const mockProve = jest.fn<(order: ShopBurnOrder) => Promise<RedeemProof>>();
const mockRedeem = jest.fn<() => Promise<string>>();
const mockFulfillable = jest.fn<(subject: FulfillmentSubject) => boolean>();

jest.mock("server-only", () => ({}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: (slug: string): Promise<ShopItemRow | null> => mockGetShopItem(slug),
    hasActivePurchase: (): Promise<boolean> => Promise.resolve(false),
  },
}));
jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (): Promise<typeof USER> => Promise.resolve(USER),
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsOnchainConfigured: (): boolean => true,
  readEsmsBalances: (): Promise<Record<string, bigint>> =>
    Promise.resolve({ spirit: 10n ** 20n, essence: 10n ** 20n, matter: 10n ** 20n, substance: 10n ** 20n }),
  buildRedeemAuthChallenge: (params: { from: string; orderId: string }): SignChallengeWire => challengeFor(params),
}));
jest.mock("@/lib/esms-chain/redeemer", () => ({
  redeemerConfigured: (): boolean => true,
  toOnchainAmounts: (): bigint[] => [0n, 0n, 0n, 0n],
  redeemEsmsFor: (): Promise<string> => mockRedeem(),
  verifyRedeem: (): Promise<boolean> => Promise.resolve(true),
}));
jest.mock("@/lib/economy/shopBurnProof", () => ({
  ...jest.requireActual<typeof import("@/lib/economy/shopBurnProof")>("@/lib/economy/shopBurnProof"),
  proveShopBurn: (order: ShopBurnOrder): Promise<RedeemProof> => mockProve(order),
}));
jest.mock("@/lib/database", () => ({
  executeQuery: (): Promise<{ rows: unknown[] }> => Promise.resolve({ rows: [] }),
}));
jest.mock("@/lib/economy/shopFulfillment", () => ({
  isShopItemFulfillable: (subject: FulfillmentSubject): boolean => mockFulfillable(subject),
}));

const { isShopItemFulfillable: actualFulfillable } = jest.requireActual<
  typeof import("@/lib/economy/shopFulfillment")
>("@/lib/economy/shopFulfillment");

const USER = { id: "5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b2a", walletAddress: "0x1234567890123456789012345678901234567890" };

function row(slug: string, overrides: Partial<ShopItemRow> = {}): ShopItemRow {
  return {
    id: "c0ffee00-0000-4000-8000-000000000001",
    slug,
    title: slug,
    description: null,
    category: "feature",
    costSpirit: 0,
    costEssence: 25,
    costMatter: 0,
    costSubstance: 0,
    isOneTime: true,
    isActive: true,
    ...overrides,
  };
}

function challengeFor(params: { from: string; orderId: string }): SignChallengeWire {
  return {
    domain: { name: "EsmsToken", version: "1", chainId: 84532, verifyingContract: "0x00000000000000000000000000000000000000e5" },
    types: { RedeemAuthorization: [{ name: "from", type: "address" }, { name: "orderId", type: "bytes32" }] },
    primaryType: "RedeemAuthorization",
    message: { from: params.from, orderId: params.orderId },
  };
}

async function purchase(body: Record<string, string>): Promise<{ status: number; body: ShopPurchaseResponseWire }> {
  const res = await POST(
    new NextRequest("http://localhost/api/economy/shop/purchase", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    }),
  );
  const json: unknown = await res.json();
  return { status: res.status, body: ShopPurchaseResponseSchema.parse(json) };
}

beforeEach(() => {
  mockGetShopItem.mockReset();
  mockProve.mockReset();
  mockProve.mockResolvedValue({ state: "unredeemed" });
  mockRedeem.mockReset();
  mockFulfillable.mockReset();
  mockFulfillable.mockImplementation(actualFulfillable);
});

describe("items an on-chain burn cannot honestly sell", () => {
  it.each<[string, ShopItemRow]>([
    ["an unread theme", row("theme-fire")],
    ["the internal recipe-nft-mint row", row("recipe-nft-mint", { costEssence: 0 })],
    ["the seeded repeatable restaurant unlock", row("unlock-restaurant-creator", { isOneTime: false })],
  ])("409s %s before reading or burning anything", async (_label, item) => {
    mockGetShopItem.mockResolvedValue(item);
    const { status, body } = await purchase({ itemId: item.slug, nonce: "nonce-0001" });
    expect(status).toBe(409);
    expect(body.code).toBe("item_not_fulfillable");
    expect(mockProve).not.toHaveBeenCalled();
    expect(mockRedeem).not.toHaveBeenCalled();
  });

  it("404s an item that is no longer on sale", async () => {
    mockGetShopItem.mockResolvedValue(row("unlock-restaurant-creator", { isActive: false }));
    const { status, body } = await purchase({ itemId: "unlock-restaurant-creator" });
    expect(status).toBe(404);
    expect(body.code).toBe("item_unavailable");
  });
});

describe("repeatable items need a per-attempt nonce", () => {
  it.each<[string, Record<string, string>]>([
    ["missing", {}],
    ["too short", { nonce: "short7" }],
    ["too long", { nonce: "x".repeat(65) }],
    ["not a token", { nonce: "has space 123" }],
  ])("400s a nonce that is %s, before any chain work", async (_label, extra) => {
    mockGetShopItem.mockResolvedValue(row("streak-freeze", { isOneTime: false, category: "freeze" }));
    mockFulfillable.mockReturnValue(true);
    const { status, body } = await purchase({ itemId: "streak-freeze", ...extra });
    expect(status).toBe(400);
    expect(body.code).toBe("missing_nonce");
    expect(mockProve).not.toHaveBeenCalled();
  });

  it("binds each attempt to its own order id, and a retry to the same one", async () => {
    mockGetShopItem.mockResolvedValue(row("streak-freeze", { isOneTime: false, category: "freeze" }));
    mockFulfillable.mockReturnValue(true);
    const first = await purchase({ itemId: "streak-freeze", nonce: "nonce-aaaa1" });
    const again = await purchase({ itemId: "streak-freeze", nonce: "nonce-aaaa1" });
    const other = await purchase({ itemId: "streak-freeze", nonce: "nonce-bbbb2" });
    expect(first.body.mode).toBe("sign");
    expect(first.body.orderId).toBe(shopOrderId(USER.id, "streak-freeze", "nonce-aaaa1"));
    expect(first.body.challenge?.message).toMatchObject({ orderId: first.body.orderId, from: USER.walletAddress });
    expect(again.body.orderId).toBe(first.body.orderId);
    expect(other.body.orderId).toBe(shopOrderId(USER.id, "streak-freeze", "nonce-bbbb2"));
    expect(other.body.orderId).not.toBe(first.body.orderId);
    // Control for the refusals above: a sellable item does reach the on-chain check.
    expect(mockProve).toHaveBeenCalledTimes(3);
  });
});
