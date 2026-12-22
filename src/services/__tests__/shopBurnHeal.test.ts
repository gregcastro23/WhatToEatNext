/**
 * @jest-environment node
 *
 * The hourly heal of persisted shop orders (`esms_shop_orders`, migration 113)
 * grants an open order only when its {Redeemed} event pays against the order's
 * own snapshotted wallet and cost. Mismatch verdicts persist on the row so
 * subsequent runs count them in `unpaid` via SQL without wasting
 * MAX_BURN_SEARCHES_PER_RUN re-searching them.
 */
jest.mock("server-only", () => ({}));

const mockExecute = jest.fn();
jest.mock("@/lib/database", () => ({ executeQuery: (...args: unknown[]) => mockExecute(...args) }));
const mockLoggerError = jest.fn();
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLoggerError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  ...jest.requireActual("@/lib/esms-chain/contract"),
  esmsOnchainConfigured: () => true,
  probeEsmsContract: () => Promise.resolve({ status: "ready", message: "ready" }),
}));
const mockReader = jest.fn();
jest.mock("@/lib/esms-chain/redeemProof", () => ({
  ...jest.requireActual("@/lib/esms-chain/redeemProof"),
  esmsRedeemReader: () => mockReader(),
}));

import { encodeAbiParameters, encodeEventTopics, formatLog, getAddress, parseEther, type Address, type Hex, type Log } from "viem";
import { FULFILLABLE_SHOP_SLUGS } from "@/lib/economy/shopFulfillment";
import { orderTransactionGroupId, shopOrderId } from "@/lib/economy/shopOrder";
import { ESMS_ABI, ESMS_IDS } from "@/lib/esms-chain/contract";
import type { RedeemChainReader } from "@/lib/esms-chain/redeemProof";
import { MAX_BURN_SEARCHES_PER_RUN, healBurnedPurchases } from "@/services/shopBurnHeal";

const CONTRACT = getAddress("0x124eca1bb1e106d3614a22a256f9a412ffeead8f");
const SLUG = "unlock-restaurant-creator";
const ITEM_ID = "c0ffee00-0000-4000-8000-000000000001";
const PRICE = [0n, parseEther("10"), parseEther("10"), 0n];
const HEAD = 71_385_297n;
const ONE_TIME_GUARD = "WHERE user_id = $1::uuid AND shop_item_id = $2::uuid";

interface OrderRow {
  order_id: Hex;
  user_id: string;
  item_id: string;
  slug: string;
  is_one_time: boolean;
  wallet_address: string;
  cost_spirit: string | null;
  cost_essence: string | null;
  cost_matter: string | null;
  cost_substance: string | null;
  tx_hash: string | null;
  stale_unattempted: boolean;
}

function orderRow(n: number, over: Partial<OrderRow> = {}): OrderRow {
  const user_id = `5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b${n.toString().padStart(2, "0")}`;
  const slug = over.slug ?? SLUG;
  const nonce = `order-nonce-${n.toString().padStart(4, "0")}`;
  return {
    order_id: shopOrderId(user_id, slug, nonce),
    user_id,
    item_id: ITEM_ID,
    slug,
    is_one_time: true,
    wallet_address: getAddress(`0x${n.toString(16).padStart(2, "0").repeat(20)}`),
    cost_spirit: "0.0000",
    cost_essence: "10.0000",
    cost_matter: "10.0000",
    cost_substance: "0.0000",
    tx_hash: null,
    stale_unattempted: false,
    ...over,
  };
}

function topicsOf(from: Address, orderId: Hex): [Hex, ...Hex[]] {
  const [signature, ...indexed] = encodeEventTopics({ abi: ESMS_ABI, eventName: "Redeemed", args: { from, orderId } });
  return [signature, ...indexed.flatMap((topic) => (typeof topic === "string" ? [topic] : []))];
}

function redeemedLog(from: Address, orderId: Hex, amounts: readonly bigint[], block: bigint): Log {
  return formatLog({
    address: CONTRACT,
    topics: topicsOf(from, orderId),
    data: encodeAbiParameters([{ type: "uint256[]" }, { type: "uint256[]" }], [ESMS_IDS, amounts]),
    blockHash: `0x${"cd".repeat(32)}`,
    blockNumber: `0x${block.toString(16)}`,
    transactionHash: `0x${"ab".repeat(32)}`,
    transactionIndex: "0x0",
    logIndex: "0x0",
    removed: false,
  });
}

interface Burn {
  block: bigint;
  logs: Log[];
}

function fakeChain(burns: Map<Hex, Burn>): RedeemChainReader & { headReads: () => number; logReads: () => Hex[] } {
  let headReads = 0;
  const logReads: Hex[] = [];
  return {
    contract: CONTRACT,
    headReads: () => headReads,
    logReads: () => logReads,
    headBlock: () => {
      headReads++;
      return Promise.resolve(HEAD);
    },
    redeemedAt: (orderId, block) => Promise.resolve(block >= (burns.get(orderId)?.block ?? HEAD + 1n)),
    redeemedLogs: (orderId, block) => {
      logReads.push(orderId);
      return Promise.resolve(burns.get(orderId)?.block === block ? (burns.get(orderId)?.logs ?? []) : []);
    },
  };
}

function burnOf(row: OrderRow, over: { from?: Address; amounts?: readonly bigint[]; block?: bigint } = {}): [Hex, Burn] {
  const block = over.block ?? HEAD - 9_000n;
  const from = over.from ?? getAddress(row.wallet_address);
  return [row.order_id, { block, logs: [redeemedLog(from, row.order_id, over.amounts ?? PRICE, block)] }];
}

function given(rows: OrderRow[], burns: Array<[Hex, Burn]>, storedMismatches = 0) {
  mockExecute.mockImplementation((sql: string) => {
    if (sql.includes("SELECT COUNT(*)")) return Promise.resolve({ rows: [{ count: storedMismatches }] });
    if (sql.includes("FROM esms_shop_orders o")) return Promise.resolve({ rows });
    return Promise.resolve({ rows: [] });
  });
  const chain = fakeChain(new Map(burns));
  mockReader.mockReturnValue(chain);
  return chain;
}

const grants = (): unknown[][] => mockExecute.mock.calls.filter(([sql]) => String(sql).includes("INSERT INTO user_purchases"));
const updates = (fragment: string): unknown[][] =>
  mockExecute.mock.calls.filter(([sql]) => String(sql).includes("UPDATE esms_shop_orders") && String(sql).includes(fragment));

beforeEach(() => {
  mockExecute.mockReset();
  mockReader.mockReset();
  mockLoggerError.mockReset();
});

describe("healBurnedPurchases", () => {
  it("grants an open order whose burn pays for its snapshot, then marks it granted", async () => {
    const row = orderRow(1);
    given([row], [burnOf(row)]);
    await expect(healBurnedPurchases(40)).resolves.toEqual({
      pairsChecked: 1, healed: 1, unpaid: 0, deferred: 0, failures: 0, preflight: "ready",
    });
    expect(grants()).toEqual([[expect.stringContaining(ONE_TIME_GUARD), [row.user_id, ITEM_ID, orderTransactionGroupId(row.order_id)]]]);
    expect(updates("status = 'granted'")).toHaveLength(1);
  });

  it("persists mismatch verdicts and counts them via SQL without re-searching them on the next run", async () => {
    const bad = orderRow(1);
    const good = orderRow(2);
    const firstChain = given([bad], [burnOf(bad, { from: getAddress(`0x${"66".repeat(20)}`) })], 0);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 0, unpaid: 1, failures: 0 });
    expect(firstChain.logReads()).toEqual([bad.order_id]);
    expect(updates("status = 'mismatch'")).toHaveLength(1);
    expect(grants()).toEqual([]);

    // Next hourly run: bad is stored as mismatch (excluded from open rows), so good heals immediately.
    mockExecute.mockReset();
    const secondChain = given([good], [burnOf(good)], 1);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 1, unpaid: 1, deferred: 0, failures: 0 });
    expect(secondChain.logReads()).toEqual([good.order_id]);
    expect(grants()).toHaveLength(1);
  });

  it.each<[string, readonly bigint[]]>([
    ["a zero burn", [0n, 0n, 0n, 0n]],
    ["a burn one wei short", [0n, parseEther("10"), parseEther("10") - 1n, 0n]],
  ])("never grants %s from the order's wallet", async (_label, amounts) => {
    const row = orderRow(1);
    given([row], [burnOf(row, { amounts })]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ healed: 0, unpaid: 1, failures: 0 });
    expect(grants()).toEqual([]);
    expect(updates("status = 'mismatch'")).toHaveLength(1);
  });

  it("enumerates only fulfillable slugs and skips invalid snapshot rows before reading chain head", async () => {
    const unpriced = orderRow(1, { cost_essence: "0.0000", cost_matter: null });
    const unread = orderRow(2, { slug: "theme-fire" });
    const badWallet = orderRow(3, { wallet_address: "not-a-wallet" });
    const chain = given([unpriced, unread, badWallet], [burnOf(unpriced), burnOf(unread), burnOf(orderRow(3))]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 0, healed: 0, failures: 0 });
    const openQueryCall = mockExecute.mock.calls.find(([sql]) => String(sql).includes("o.status = 'open'"));
    expect(openQueryCall?.[0]).toContain("o.item_slug = ANY($2::text[])");
    expect(openQueryCall?.[1]).toEqual([40, [...FULFILLABLE_SHOP_SLUGS]]);
    expect(chain.headReads()).toBe(0);
    expect(grants()).toEqual([]);
  });

  it("expires stale unredeemed orders without tx_hash while leaving orders with tx_hash open", async () => {
    const stale = orderRow(1, { stale_unattempted: true, tx_hash: null });
    const sent = orderRow(2, { stale_unattempted: false, tx_hash: `0x${"aa".repeat(32)}` });
    given([stale, sent], []);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 2, healed: 0, unpaid: 0, failures: 0 });
    expect(updates("status = 'expired'")).toEqual([[expect.any(String), [stale.order_id]]]);
  });

  it("counts a burn it cannot verify as a failure, and grants nothing", async () => {
    const row = orderRow(1);
    given([row], [[row.order_id, { block: HEAD - 5n, logs: [] }]]);
    const summary = await healBurnedPurchases(40);
    expect(summary).toMatchObject({ healed: 0, unpaid: 0, failures: 1 });
    expect(summary.firstError).toContain("could not be verified");
    expect(grants()).toEqual([]);
  });

  it("searches for one redeemed order's burn per run, reads the head once, and defers the rest", async () => {
    expect(MAX_BURN_SEARCHES_PER_RUN).toBe(1);
    const [first, second, third] = [orderRow(1), orderRow(2), orderRow(3)];
    const chain = given([first, second, third], [burnOf(first), burnOf(third)]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 3, healed: 1, deferred: 1, failures: 0 });
    expect(chain.headReads()).toBe(1);
    expect(grants()).toHaveLength(1);
  });

  it("fails the run, reading no order, when the chain head cannot be read", async () => {
    given([orderRow(1)], []);
    mockReader.mockReturnValue({ ...fakeChain(new Map()), headBlock: () => Promise.reject(new Error("RPC down")) });
    const summary = await healBurnedPurchases(40);
    expect(summary).toMatchObject({ pairsChecked: 0, failures: 1 });
    expect(summary.firstError).toContain("RPC down");
  });

  it("counts a failed grant as a failure", async () => {
    const row = orderRow(1);
    given([row], [burnOf(row)]);
    mockExecute.mockImplementation((sql: string) => {
      if (sql.includes("SELECT COUNT(*)")) return Promise.resolve({ rows: [{ count: 0 }] });
      if (sql.includes("FROM esms_shop_orders o")) return Promise.resolve({ rows: [row] });
      if (sql.includes("INSERT INTO user_purchases")) return Promise.reject(new Error("deadlock detected"));
      return Promise.resolve({ rows: [] });
    });
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ healed: 0, failures: 1, firstError: "deadlock detected" });
  });
});
