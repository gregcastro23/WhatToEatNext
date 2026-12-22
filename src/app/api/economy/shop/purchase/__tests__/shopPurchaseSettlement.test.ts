/**
 * @jest-environment node
 *
 * POST /api/economy/shop/purchase settlement safety with persisted nonced
 * `esms_shop_orders` (migration 113). Covers grant retries, fail-closed burn
 * checks, and all three #1161 residuals:
 *   1. Pre-redeemed one-time order mismatch marks the order mismatched and the
 *      next Step 1 rotates to a fresh unguessable orderId.
 *   2. Wallet re-link + price change after Step 1 still reconciles against the
 *      order's original snapshotted wallet and cost.
 *   3. Stored mismatch on a repeatable order returns 409 with zero chain reads.
 */
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";
import type { Address } from "viem";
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
import { POST } from "../route";

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;
interface VerifyArgs {
  txHash: string;
  orderId: string;
  from: string;
  amounts: EsmsAmounts;
}
interface OrderRecord {
  order_id: string;
  user_id: string;
  shop_item_id: string;
  item_slug: string;
  is_one_time: boolean;
  nonce: string;
  wallet_address: string;
  cost_spirit: string;
  cost_essence: string;
  cost_matter: string;
  cost_substance: string;
  status: string;
  tx_hash: string | null;
  redeemed_block: string | null;
  created_at: number;
}

const mockGetShopItem = jest.fn<(slug: string) => Promise<ShopItemRow | null>>();
const mockProve = jest.fn<(order: ShopBurnOrder) => Promise<RedeemProof>>();
const mockRedeem = jest.fn<() => Promise<string>>();
const mockVerify = jest.fn<(args: VerifyArgs) => Promise<boolean>>();
const mockFulfillable = jest.fn<(subject: FulfillmentSubject) => boolean>();
const mockGetUser = jest.fn<() => Promise<{ id: string; walletAddress: Address }>>();

let ordersDb: OrderRecord[] = [];
let grantCalls: Array<[string, unknown[]]> = [];
let nextGrantError: Error | null = null;
let seq = 0;

function handleOrdersSql(sql: string, params: unknown[]): { rows: unknown[]; rowCount: number } {
  if (sql.includes("INSERT INTO esms_shop_orders")) {
    const [order_id, user_id, shop_item_id, item_slug, is_one_time, nonce, wallet_address, cs, ce, cm, csu] = params;
    const dupNonce = ordersDb.some((o) => o.user_id === user_id && o.shop_item_id === shop_item_id && o.nonce === nonce);
    const dupTerms =
      is_one_time === true &&
      ordersDb.some(
        (o) =>
          o.user_id === user_id &&
          o.shop_item_id === shop_item_id &&
          o.is_one_time &&
          o.status === "open" &&
          o.wallet_address.toLowerCase() === String(wallet_address).toLowerCase() &&
          o.cost_spirit === String(cs) &&
          o.cost_essence === String(ce) &&
          o.cost_matter === String(cm) &&
          o.cost_substance === String(csu),
      );
    if (dupNonce || dupTerms) return { rows: [], rowCount: 0 };
    const rec: OrderRecord = {
      order_id: String(order_id),
      user_id: String(user_id),
      shop_item_id: String(shop_item_id),
      item_slug: String(item_slug),
      is_one_time: Boolean(is_one_time),
      nonce: String(nonce),
      wallet_address: String(wallet_address),
      cost_spirit: String(cs),
      cost_essence: String(ce),
      cost_matter: String(cm),
      cost_substance: String(csu),
      status: "open",
      tx_hash: null,
      redeemed_block: null,
      created_at: ++seq,
    };
    ordersDb.push(rec);
    return { rows: [{ ...rec }], rowCount: 1 };
  }
  if (sql.includes("SELECT COUNT(*)")) {
    const [uid, iid] = params;
    const count = ordersDb.filter((o) => o.user_id === uid && o.shop_item_id === iid && o.status === "open" && o.tx_hash === null).length;
    return { rows: [{ count }], rowCount: 1 };
  }
  if (sql.includes("AND is_one_time = true AND status = 'open'")) {
    const [uid, iid] = params;
    const rows = ordersDb
      .filter((o) => o.user_id === uid && o.shop_item_id === iid && o.is_one_time && o.status === "open")
      .sort((a, b) => Number(b.tx_hash !== null) - Number(a.tx_hash !== null) || b.created_at - a.created_at)
      .map((o) => ({ ...o }));
    return { rows, rowCount: rows.length };
  }
  if (sql.includes("AND nonce = $3")) {
    const [uid, iid, nonce] = params;
    const found = ordersDb.find((o) => o.user_id === uid && o.shop_item_id === iid && o.nonce === nonce);
    return found ? { rows: [{ ...found }], rowCount: 1 } : { rows: [], rowCount: 0 };
  }
  if (sql.includes("SET status = 'mismatch'")) {
    const [oid, block] = params;
    const row = ordersDb.find((o) => o.order_id === oid && o.status === "open");
    if (row) {
      row.status = "mismatch";
      row.redeemed_block = String(block);
    }
    return { rows: [], rowCount: row ? 1 : 0 };
  }
  if (sql.includes("SET status = 'granted'")) {
    const [oid, tx] = params;
    const row = ordersDb.find((o) => o.order_id === oid);
    if (row) {
      row.status = "granted";
      if (tx !== null) row.tx_hash = String(tx);
    }
    return { rows: [], rowCount: row ? 1 : 0 };
  }
  if (sql.includes("SET tx_hash = $2")) {
    const [oid, tx] = params;
    const row = ordersDb.find((o) => o.order_id === oid);
    if (row) row.tx_hash = String(tx);
    return { rows: [], rowCount: row ? 1 : 0 };
  }
  return { rows: [], rowCount: 0 };
}

jest.mock("server-only", () => ({}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: (slug: string): Promise<ShopItemRow | null> => mockGetShopItem(slug),
    hasActivePurchase: (): Promise<boolean> => Promise.resolve(false),
  },
}));
jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (): Promise<{ id: string; walletAddress: Address }> => mockGetUser(),
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  ESMS_IDS: [0n, 1n, 2n, 3n] as const,
  REDEEM_AUTH_TYPES: { RedeemAuthorization: [] },
  esmsOnchainConfigured: (): boolean => true,
  readEsmsBalances: (): Promise<Record<string, bigint>> =>
    Promise.resolve({ spirit: 10n ** 20n, essence: 10n ** 20n, matter: 10n ** 20n, substance: 10n ** 20n }),
  buildRedeemAuthChallenge: (p: { from: string; orderId: string }): SignChallengeWire => ({
    domain: { name: "EsmsToken", version: "1", chainId: 84532, verifyingContract: "0x00000000000000000000000000000000000000e5" },
    types: { RedeemAuthorization: [{ name: "from", type: "address" }] },
    primaryType: "RedeemAuthorization",
    message: { from: p.from, orderId: p.orderId },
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
  executeQuery: (sql: string, params: unknown[] = []): Promise<{ rows: unknown[]; rowCount: number }> => {
    if (sql.includes("INSERT INTO user_purchases")) {
      grantCalls.push([sql, params]);
      if (nextGrantError) {
        const err = nextGrantError;
        nextGrantError = null;
        return Promise.reject(err);
      }
      return Promise.resolve({ rows: [], rowCount: 1 });
    }
    if (sql.includes("esms_shop_orders")) {
      return Promise.resolve(handleOrdersSql(sql, params));
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  },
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
const NEW_WALLET: Address = "0x9999999999999999999999999999999999999999";
const SIGNED = { signature: `0x${"11".repeat(65)}`, deadline: "1999999999" };
const BURN_TX = `0x${"ab".repeat(32)}`;
const NONCE = "3f2b8c1e-9a4d-4e6f-b2c3-1d2e3f4a5b6c";
const ONE_TIME_GUARD = "WHERE user_id = $1::uuid AND shop_item_id = $2::uuid";
const ORDER_GUARD = "WHERE transaction_group_id = $3::uuid";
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
  ordersDb = [];
  grantCalls = [];
  nextGrantError = null;
  seq = 0;
  for (const mock of [mockGetShopItem, mockProve, mockRedeem, mockVerify, mockFulfillable, mockGetUser]) {
    mock.mockReset();
  }
  mockGetUser.mockResolvedValue(USER);
  mockProve.mockResolvedValue({ state: "unredeemed" });
  mockRedeem.mockResolvedValue(BURN_TX);
  mockVerify.mockResolvedValue(true);
  mockFulfillable.mockImplementation(actualFulfillable);
});

describe("a verified burn whose grant fails", () => {
  it("answers 202 for a repeatable order, then a retry of it reconciles without a second burn", async () => {
    mockGetShopItem.mockResolvedValue(REPEATABLE);
    mockFulfillable.mockReturnValue(true);
    nextGrantError = new Error("connection reset");
    const orderId = shopOrderId(USER.id, REPEATABLE.slug, NONCE);

    const pending = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE, ...SIGNED });
    expect(pending.status).toBe(202);
    expect(pending.body).toMatchObject({
      ok: false, entitlementPending: true, retryable: true, code: "entitlement_pending", orderId, txHash: BURN_TX,
    });

    mockProve.mockResolvedValue({ state: "paid", block: 42n });
    const retried = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE });
    expect(retried).toMatchObject({ status: 200, body: { ok: true, reconciled: true, orderId } });
    expect(mockRedeem).toHaveBeenCalledTimes(1);
    const grant = [USER.id, REPEATABLE.id, orderTransactionGroupId(orderId)];
    expect(grantCalls[0]?.[0]).toContain(ORDER_GUARD);
    expect(grantCalls[0]?.[1]).toEqual(grant);
    expect(grantCalls[1]?.[1]).toEqual(grant);
  });

  it("answers 202 for a one-time order, and the retry reconciles the same nonced order", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    const step1 = await purchase({ itemId: ONE_TIME.slug });
    const orderId = step1.body.orderId;
    if (orderId === undefined || !orderId.startsWith("0x")) {
      throw new Error("Expected hex orderId from step 1");
    }

    nextGrantError = new Error("deadlock detected");
    const pending = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(pending).toMatchObject({ status: 202, body: { entitlementPending: true, retryable: true, orderId } });

    mockProve.mockResolvedValue({ state: "paid", block: 42n });
    const retried = await purchase({ itemId: ONE_TIME.slug });
    expect(retried).toMatchObject({ status: 200, body: { ok: true, reconciled: true, orderId } });
    expect(mockRedeem).toHaveBeenCalledTimes(1);
    expect(grantCalls[1]?.[0]).toContain(ONE_TIME_GUARD);
    expect(grantCalls[1]?.[1]).toEqual([USER.id, ONE_TIME.id, orderTransactionGroupId(`0x${orderId.slice(2)}`)]);
  });

  it("gives a second purchase of a repeatable item its own order and its own row", async () => {
    mockGetShopItem.mockResolvedValue(REPEATABLE);
    mockFulfillable.mockReturnValue(true);
    await purchase({ itemId: REPEATABLE.slug, nonce: NONCE, ...SIGNED });
    await purchase({ itemId: REPEATABLE.slug, nonce: "second-purchase-0002", ...SIGNED });
    expect(grantCalls.map(([, params]) => params[2])).toEqual([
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
    expect(grantCalls).toEqual([]);
    expect(ordersDb[0]?.tx_hash).toBe(BURN_TX);
  });

  it("502s burn_unconfirmed when the receipt read throws", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockVerify.mockRejectedValue(new Error("receipt timeout"));
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_unconfirmed", retryable: true } });
    expect(grantCalls).toEqual([]);
  });

  it("502s burn_failed when the sponsored burn throws, and verifies nothing", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockRedeem.mockRejectedValue(new Error("execution reverted"));
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_failed", retryable: true } });
    expect(mockVerify).not.toHaveBeenCalled();
    expect(grantCalls).toEqual([]);
  });

  it("502s verify_failed for a client-submitted burn that does not verify", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockVerify.mockResolvedValue(false);
    const res = await purchase({ itemId: ONE_TIME.slug, txHash: BURN_TX });
    expect(res).toMatchObject({ status: 502, body: { code: "verify_failed" } });
    expect(mockRedeem).not.toHaveBeenCalled();
    expect(grantCalls).toEqual([]);
  });

  it("burns, verifies the receipt for this exact order, then grants once", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    const step1 = await purchase({ itemId: ONE_TIME.slug });
    const orderId = step1.body.orderId;
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 200, body: { ok: true, txHash: BURN_TX, orderId } });
    expect(mockVerify).toHaveBeenCalledWith({ txHash: BURN_TX, orderId, from: USER.walletAddress, amounts: ONE_TIME_AMOUNTS });
    expect(grantCalls).toHaveLength(1);
    expect(ordersDb[0]?.status).toBe("granted");
  });
});

describe("#1161 residual protections (nonced orders, snapshots, stored mismatch)", () => {
  it("asks for proof against the order's wallet and ledger amounts, then rotates past a griefed one-time order", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    const first = await purchase({ itemId: ONE_TIME.slug });
    const firstId = first.body.orderId;
    expect(mockProve).toHaveBeenCalledWith({ orderId: firstId, wallet: USER.walletAddress, amounts: ONE_TIME_AMOUNTS });

    mockProve.mockResolvedValueOnce({ state: "mismatch", block: 42n });
    const blocked = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(blocked).toMatchObject({ status: 409, body: { code: "redeem_mismatch" } });
    expect(ordersDb[0]).toMatchObject({ order_id: firstId, status: "mismatch", redeemed_block: "42" });
    expect(mockRedeem).not.toHaveBeenCalled();

    const rotated = await purchase({ itemId: ONE_TIME.slug });
    expect(rotated.status).toBe(200);
    expect(rotated.body.mode).toBe("sign");
    expect(rotated.body.orderId).not.toBe(firstId);
    expect(ordersDb).toHaveLength(2);
    expect(ordersDb[1]?.status).toBe("open");
  });

  it("reconciles against the snapshotted wallet and price after a wallet re-link and price change", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    const step1 = await purchase({ itemId: ONE_TIME.slug });
    const orderId = step1.body.orderId;

    // Simulate wallet re-link and live price increase before retry.
    mockGetUser.mockResolvedValue({ id: USER.id, walletAddress: NEW_WALLET });
    mockGetShopItem.mockResolvedValue({ ...ONE_TIME, costEssence: 40 });
    mockProve.mockResolvedValue({ state: "paid", block: 99n });

    const retried = await purchase({ itemId: ONE_TIME.slug });
    expect(retried).toMatchObject({ status: 200, body: { ok: true, reconciled: true, orderId } });
    expect(mockProve).toHaveBeenLastCalledWith({ orderId, wallet: USER.walletAddress, amounts: ONE_TIME_AMOUNTS });
    expect(grantCalls).toHaveLength(1);
    expect(ordersDb[0]?.status).toBe("granted");
  });

  it("returns 409 without re-reading the chain for a repeatable order already stored as mismatch", async () => {
    mockGetShopItem.mockResolvedValue(REPEATABLE);
    mockFulfillable.mockReturnValue(true);
    mockProve.mockResolvedValueOnce({ state: "mismatch", block: 50n });

    const first = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE, ...SIGNED });
    expect(first).toMatchObject({ status: 409, body: { code: "redeem_mismatch" } });
    expect(mockProve).toHaveBeenCalledTimes(1);

    const second = await purchase({ itemId: REPEATABLE.slug, nonce: NONCE });
    expect(second).toMatchObject({ status: 409, body: { code: "redeem_mismatch" } });
    expect(mockProve).toHaveBeenCalledTimes(1);
  });

  it("502s redeem_unverified (retryable) when a redeemed order cannot be verified", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockProve.mockResolvedValue({ state: "unverified", reason: "eth_getLogs failed" });
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "redeem_unverified", retryable: true } });
    expect(mockRedeem).not.toHaveBeenCalled();
    expect(grantCalls).toEqual([]);
  });

  it("grants nothing from an unreadable order state; only its own verified burn grants", async () => {
    mockGetShopItem.mockResolvedValue(ONE_TIME);
    mockProve.mockRejectedValue(new Error("RPC down"));
    mockVerify.mockResolvedValue(false);
    const res = await purchase({ itemId: ONE_TIME.slug, ...SIGNED });
    expect(res).toMatchObject({ status: 502, body: { code: "burn_unconfirmed" } });
    expect(grantCalls).toEqual([]);
  });
});
