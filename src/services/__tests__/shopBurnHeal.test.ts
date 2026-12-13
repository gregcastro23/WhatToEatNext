/**
 * @jest-environment node
 *
 * The hourly heal of burned-but-ungranted one-time shop purchases grants a pair
 * only when the order's {Redeemed} event PAYS for it (the user's wallet, the
 * item's exact amounts), only for slugs a reader honours, and through the
 * route's own grant with the order's deterministic transaction_group_id. The
 * chain is an in-memory stand-in; its logs are encoded by viem from the
 * deployed ABI.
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

interface PairRow {
  user_id: string;
  wallet_address: string;
  item_id: string;
  slug: string;
  cost_spirit: string | null;
  cost_essence: string | null;
  cost_matter: string | null;
  cost_substance: string | null;
}

function pairRow(n: number, over: Partial<PairRow> = {}): PairRow {
  return {
    user_id: `5b1f0c9e-2d4a-4b8e-9c3f-7a6d5e4c3b${n.toString().padStart(2, "0")}`,
    wallet_address: getAddress(`0x${n.toString(16).padStart(2, "0").repeat(20)}`),
    item_id: ITEM_ID,
    slug: SLUG,
    cost_spirit: "0.0000",
    cost_essence: "10.0000",
    cost_matter: "10.0000",
    cost_substance: "0.0000",
    ...over,
  };
}

const orderOf = (row: PairRow): Hex => shopOrderId(row.user_id, row.slug, "");

/** The event's topics as a log carries them (viem leaves an unset indexed arg null). */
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

/** An in-memory chain: each burned order flips to redeemed at its block and holds its logs there. */
function fakeChain(burns: Map<Hex, Burn>): RedeemChainReader & { headReads: () => number } {
  let headReads = 0;
  return {
    contract: CONTRACT,
    headReads: () => headReads,
    headBlock: () => {
      headReads++;
      return Promise.resolve(HEAD);
    },
    redeemedAt: (orderId, block) => Promise.resolve(block >= (burns.get(orderId)?.block ?? HEAD + 1n)),
    redeemedLogs: (orderId, block) => Promise.resolve(burns.get(orderId)?.block === block ? (burns.get(orderId)?.logs ?? []) : []),
  };
}

/** The user's order burned at `block`, by `from` (the user's own wallet by default), for `amounts`. */
function burnOf(row: PairRow, over: { from?: Address; amounts?: readonly bigint[]; block?: bigint } = {}): [Hex, Burn] {
  const block = over.block ?? HEAD - 9_000n;
  const from = over.from ?? getAddress(row.wallet_address);
  return [orderOf(row), { block, logs: [redeemedLog(from, orderOf(row), over.amounts ?? PRICE, block)] }];
}

function given(rows: PairRow[], burns: Array<[Hex, Burn]>): RedeemChainReader & { headReads: () => number } {
  mockExecute.mockImplementation((sql: string) => Promise.resolve({ rows: sql.includes("CROSS JOIN shop_items") ? rows : [] }));
  const chain = fakeChain(new Map(burns));
  mockReader.mockReturnValue(chain);
  return chain;
}

const grants = (): unknown[][] => mockExecute.mock.calls.filter(([sql]) => String(sql).includes("INSERT INTO user_purchases"));

beforeEach(() => {
  mockExecute.mockReset();
  mockReader.mockReset();
  mockLoggerError.mockReset();
});

describe("healBurnedPurchases", () => {
  it("grants a pair whose burn pays for its order, with the route's deterministic transaction_group_id", async () => {
    const row = pairRow(1);
    given([row], [burnOf(row)]);
    await expect(healBurnedPurchases(40)).resolves.toEqual({
      pairsChecked: 1, healed: 1, unpaid: 0, deferred: 0, failures: 0, preflight: "ready",
    });
    expect(grants()).toEqual([[expect.stringContaining(ONE_TIME_GUARD), [row.user_id, ITEM_ID, orderTransactionGroupId(orderOf(row))]]]);
  });

  it("never grants a redemption of the user's order by another address", async () => {
    const row = pairRow(1);
    given([row], [burnOf(row, { from: getAddress(`0x${"66".repeat(20)}`) })]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 0, unpaid: 1, failures: 0 });
    expect(grants()).toEqual([]);
    expect(mockLoggerError).toHaveBeenCalledWith(
      expect.stringContaining("not by a burn that pays for it"),
      expect.objectContaining({ userId: row.user_id, orderId: orderOf(row) }),
    );
  });

  it.each<[string, readonly bigint[]]>([
    ["a zero burn", [0n, 0n, 0n, 0n]],
    ["a burn one wei short", [0n, parseEther("10"), parseEther("10") - 1n, 0n]],
  ])("never grants %s from the user's own wallet", async (_label, amounts) => {
    const row = pairRow(1);
    given([row], [burnOf(row, { amounts })]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ healed: 0, unpaid: 1, failures: 0 });
    expect(grants()).toEqual([]);
  });

  it("enumerates only fulfillable one-time slugs, and checks no pair a burn could not pay for", async () => {
    const unpriced = pairRow(1, { cost_essence: "0.0000", cost_matter: null });
    const unread = pairRow(2, { slug: "theme-fire" });
    const badWallet = pairRow(3, { wallet_address: "not-a-wallet" });
    const chain = given([unpriced, unread, badWallet], [burnOf(unpriced), burnOf(unread), burnOf(pairRow(3))]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 0, healed: 0, failures: 0 });
    const [[sql, params]] = mockExecute.mock.calls;
    expect(sql).toContain("si.slug = ANY($2::text[])");
    expect(sql).toContain("si.is_one_time = true");
    expect(params).toEqual([40, [...FULFILLABLE_SHOP_SLUGS]]);
    expect(chain.headReads()).toBe(0);
    expect(grants()).toEqual([]);
  });

  it("counts a burn it cannot verify as a failure, and grants nothing", async () => {
    const row = pairRow(1);
    given([row], [[orderOf(row), { block: HEAD - 5n, logs: [] }]]);
    const summary = await healBurnedPurchases(40);
    expect(summary).toMatchObject({ healed: 0, unpaid: 0, failures: 1 });
    expect(summary.firstError).toContain("could not be verified");
    expect(grants()).toEqual([]);
  });

  it("searches for one redeemed order's burn per run, reads the head once, and leaves the rest for a later run", async () => {
    expect(MAX_BURN_SEARCHES_PER_RUN).toBe(1);
    const [first, second, third] = [pairRow(1), pairRow(2), pairRow(3)];
    const chain = given([first, second, third], [burnOf(first), burnOf(third)]);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 3, healed: 1, deferred: 1, failures: 0 });
    expect(chain.headReads()).toBe(1);
    expect(grants()).toHaveLength(1);
  });

  it("leaves an unredeemed order alone", async () => {
    given([pairRow(1)], []);
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 0, unpaid: 0, deferred: 0, failures: 0 });
    expect(grants()).toEqual([]);
  });

  it("fails the run, reading no pair, when the chain head cannot be read", async () => {
    given([pairRow(1)], []);
    mockReader.mockReturnValue({ ...fakeChain(new Map()), headBlock: () => Promise.reject(new Error("RPC down")) });
    const summary = await healBurnedPurchases(40);
    expect(summary).toMatchObject({ pairsChecked: 0, failures: 1 });
    expect(summary.firstError).toContain("RPC down");
  });

  it("counts a failed grant as a failure", async () => {
    const row = pairRow(1);
    given([row], [burnOf(row)]);
    mockExecute.mockImplementation((sql: string) =>
      sql.includes("CROSS JOIN shop_items") ? Promise.resolve({ rows: [row] }) : Promise.reject(new Error("deadlock detected")),
    );
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ healed: 0, failures: 1, firstError: "deadlock detected" });
  });
});
