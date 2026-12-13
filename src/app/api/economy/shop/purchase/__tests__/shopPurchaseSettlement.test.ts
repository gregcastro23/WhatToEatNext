/**
 * @jest-environment node
 *
 * POST /api/economy/shop/purchase settlement safety. An entitlement is granted
 * only after the {Redeemed} event that PAYS for this order verifies: from the
 * buyer's wallet, with the item's amounts. A failed grant after a verified
 * burn answers 202 entitlementPending, and a retry of the same order
 * reconciles through that event without a second burn; an order redeemed by
 * another wallet or for other amounts is never granted. Bodies are parsed with
 * the storefront's own response schema.
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";
import type { ShopBurnOrder } from "@/lib/economy/shopBurnProof";
import type { FulfillmentSubject } from "@/lib/economy/shopFulfillment";
import { orderTransactionGroupId, shopOrderId } from "@/lib/economy/shopOrder";
import type { EsmsAmounts } from "@/lib/esms-chain/esmsAmounts";
import type { RedeemProof } from "@/lib/esms-chain/redeemProof";
import {
  ShopPurchaseResponseSchema,
  type ShopPurchaseResponseWire,
  type SignChallengeWire,
} from "@/lib/validation/shopResponseSchemas";
import type { tokenEconomy } from "@/services/TokenEconomyService";
import type { Address } from "viem";
import { POST } from "../route";

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;
interface VerifyArgs {
  txHash: string;
  orderId: string;
  from: string;
  amounts: EsmsAmounts;
}

const mockGetShopItem = jest.fn<(slug: string) => Promise<ShopItemRow | null>>();
const mockProve = jest.fn<(order: ShopBurnOrder) => Promise<RedeemProof>>();
const mockRedeem = jest.fn<() => Promise<string>>();
const mockVerify = jest.fn<(args: VerifyArgs) => Promise<boolean>>();
const mockExecute = jest.fn<(sql: string, params: unknown[]) => Promise<{ rows: unknown[] }>>();
const mockFulfillable = jest.fn<(subject: FulfillmentSubject) => boolean>();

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
  buildRedeemAuthChallenge: (): SignChallengeWire => ({
    domain: { name: "EsmsToken", version: "1", chainId: 84532, verifyingContract: "0x00000000000000000000000000000000000000e5" },
    types: { RedeemAuthorization: [{ name: "from", type: "address" }] },
    primaryType: "RedeemAuthorization",
    message: {},
  }),
}));
jest.mock("@/lib/esms-chain/redeemer", () => ({
  redeemerConfigured: (): boolean => true,
  toOnchainAmounts: (): bigint[] => [0n, 0n, 0n, 0n],
  redeemEsmsFor: (): Promise<string> => mockRedeem(),
  verifyRedeem: (args: VerifyArgs): Promise<boolean> => mockVerify(args),
}));
jest.mock("@/lib/economy/shopBurnProof", () => ({
  ...jest.requireActual<typeof import("@/lib/economy/shopBurnProof")>("@/lib/economy/shopBurnProof"),
  proveShopBurn: (order: ShopBurnOrder): Promise<RedeemProof> => mockProve(order),
}));
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params: unknown[]): Promise<{ rows: unknown[] }> => mockExecute(sql, params),
}));
jest.mock("@/lib/economy/shopFulfillment", () => ({
  isShopItemFulfillable: (subject: FulfillmentSubject): boolean => mockFulfillable(subject),
}));

const { isShopItemFulfillable: actualFulfillable } = jest.requireActual<
  typeof import("@/lib/economy/shopFulfillment")
>("@/lib/economy/shopFulfillment");

const USER: { id: string; walletAddress: Address } = {
  id: "5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b2a",
  walletAddress: "0x1234567890123456789012345678901234567890",
};
const SIGNED = { signature: `0x${"11".repeat(65)}`, deadline: "1999999999" };
const BURN_TX = `0x${"ab".repeat(32)}`;
const NONCE = "3f2b8c1e-9a4d-4e6f-b2c3-1d2e3f4a5b6c";
const ONE_TIME_GUARD = "WHERE user_id = $1::uuid AND shop_item_id = $2::uuid";
const ORDER_GUARD = "WHERE transaction_group_id = $3::uuid";
/** ONE_TIME's cost as the ledger strings a burn for it must carry. */
const ONE_TIME_AMOUNTS: EsmsAmounts = { spirit: "0.0000", essence: "25.0000", matter: "0.0000", substance: "0.0000" };

const ONE_TIME: ShopItemRow = {
  id: "c0ffee00-0000-4000-8000-000000000001",
  slug: "unlock-restaurant-creator",
  title: "Restaurant Creator Access",
  description: null,
  category: "feature",
  costSpirit: 0,
  costEssence: 25,
  costMatter: 0,
  costSubstance: 0,
  isOneTime: true,
  isActive: true,
};
const REPEATABLE: ShopItemRow = {
  ...ONE_TIME,
  id: "c0ffee00-0000-4000-8000-000000000002",
  slug: "streak-freeze",
  title: "Streak Freeze",
  category: "freeze",
  isOneTime: false,
};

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
  for (const mock of [mockGetShopItem, mockProve, mockRedeem, mockVerify, mockExecute, mockFulfillable]) {
    mock.mockReset();
  }
  mockProve.mockResolvedValue({ state: "unredeemed" });
  mockRedeem.mockResolvedValue(BURN_TX);
  mockVerify.mockResolvedValue(true);
  mockExecute.mockResolvedValue({ rows: [] });
  mockFulfillable.mockImplementation(actualFulfillable);
});

describe("a verified burn whose grant fails", () => {
  it("answers 202 for a repeatable order, then a retry of it reconciles without a second burn", async () => {
    mockGetShopItem.mockResolvedValue(REPEATABLE);
    mockFulfillable.mockReturnValue(true);
    mockExecute.mockRejectedValueOnce(new Error("connection reset"));
    const orderId = shopOrderId(USER.id, REPEATABLE.slug, NONCE);

    const pending = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE, ...SIGNED });
    expect(pending.status).toBe(202);
    expect(pending.body).toMatchObject({
      ok: false, entitlementPending: true, retryable: true, code: "entitlement_pending", orderId, txHash: BURN_TX,
    });

    mockProve.mockResolvedValue({ state: "paid", block: 42n }); // the burn's {Redeemed} event pays for the order
    const retried = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE });
    expect(retried).toMatchObject({ status: 200, body: { ok: true, reconciled: true, orderId } });
    expect(mockRedeem).toHaveBeenCalledTimes(1);
    const grant = [USER.id, REPEATABLE.id, orderTransactionGroupId(orderId)];
    expect(mockExecute).toHaveBeenNthCalledWith(1, expect.stringContaining(ORDER_GUARD), grant);
    expect(mockExecute).toHaveBeenNthCalledWith(2, expect.stringContaining(ORDER_GUARD), grant);
  });

  it("answers 202 for a one-time order, and the retry is keyed on (user, item)", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME); // the REAL rule: one-time, read, priced
    mockExecute.mockRejectedValueOnce(new Error("deadlock detected"));
    const orderId = shopOrderId(USER.id, ONE_TIME.slug, "");

    const pending = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(pending).toMatchObject({ status: 202, body: { entitlementPending: true, retryable: true, orderId } });

    mockProve.mockResolvedValue({ state: "paid", block: 42n });
    const retried = await purchase({ itemId: ONE_TIME.slug });
    expect(retried).toMatchObject({ status: 200, body: { ok: true, reconciled: true, orderId } });
    expect(mockRedeem).toHaveBeenCalledTimes(1);
    expect(mockExecute).toHaveBeenLastCalledWith(
      expect.stringContaining(ONE_TIME_GUARD),
      [USER.id, ONE_TIME.id, orderTransactionGroupId(orderId)],
    );
  });

  it("gives a second purchase of a repeatable item its own order and its own row", async () => {
    mockGetShopItem.mockResolvedValue(REPEATABLE);
    mockFulfillable.mockReturnValue(true);
    await purchase({ itemId: REPEATABLE.slug, nonce: NONCE, ...SIGNED });
    await purchase({ itemId: REPEATABLE.slug, nonce: "second-purchase-0002", ...SIGNED });
    expect(mockExecute.mock.calls.map(([, params]) => params[2])).toEqual([
      orderTransactionGroupId(shopOrderId(USER.id, REPEATABLE.slug, NONCE)),
      orderTransactionGroupId(shopOrderId(USER.id, REPEATABLE.slug, "second-purchase-0002")),
    ]);
    expect(mockRedeem).toHaveBeenCalledTimes(2);
  });
});

describe("no grant without a verified burn", () => {
  it("502s burn_unconfirmed when the receipt has no {Redeemed} for this order", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockVerify.mockResolvedValue(false);
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_unconfirmed", retryable: true, txHash: BURN_TX } });
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("502s burn_unconfirmed when the receipt read throws", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockVerify.mockRejectedValue(new Error("receipt timeout"));
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_unconfirmed", retryable: true } });
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("502s burn_failed when the sponsored burn throws, and verifies nothing", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockRedeem.mockRejectedValue(new Error("execution reverted"));
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_failed", retryable: true } });
    expect(mockVerify).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("502s verify_failed for a client-submitted burn that does not verify", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockVerify.mockResolvedValue(false);
    const res = await purchase({ itemId: ONE_TIME.slug, txHash: BURN_TX });
    expect(res).toMatchObject({ status: 502, body: { code: "verify_failed" } });
    expect(mockRedeem).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("burns, verifies the receipt for this exact order, then grants once", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    const orderId = shopOrderId(USER.id, ONE_TIME.slug, "");
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 200, body: { ok: true, txHash: BURN_TX, orderId } });
    expect(mockVerify).toHaveBeenCalledWith({ txHash: BURN_TX, orderId, from: USER.walletAddress, amounts: ONE_TIME_AMOUNTS });
    expect(mockExecute).toHaveBeenCalledTimes(1);
  });
});

describe("an order already redeemed on-chain", () => {
  const orderId = shopOrderId(USER.id, ONE_TIME.slug, "");

  it("asks for proof against the buyer's wallet and the item's own ledger amounts", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    await purchase({ itemId: ONE_TIME.slug });
    expect(mockProve).toHaveBeenCalledWith({ orderId, wallet: USER.walletAddress, amounts: ONE_TIME_AMOUNTS });
  });

  it("409s redeem_mismatch, and neither burns nor grants, when the burn does not pay for the order", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockProve.mockResolvedValue({ state: "mismatch", block: 42n });
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 409, body: { code: "redeem_mismatch" } });
    expect(res.body).not.toHaveProperty("retryable");
    expect(mockRedeem).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("502s redeem_unverified (retryable), and neither burns nor grants, when its burn cannot be checked", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockProve.mockResolvedValue({ state: "unverified", reason: "eth_getLogs failed" });
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "redeem_unverified", retryable: true } });
    expect(mockRedeem).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("grants nothing from an unreadable order state; only its own verified burn grants", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockProve.mockRejectedValue(new Error("RPC down"));
    mockVerify.mockResolvedValue(false);
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_unconfirmed" } });
    expect(mockExecute).not.toHaveBeenCalled();
  });
});
