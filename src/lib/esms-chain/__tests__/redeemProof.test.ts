/**
 * @jest-environment node
 *
 * The on-chain proof every /shop grant needs: the order's {Redeemed} event,
 * burned from the buyer's wallet, with exactly the item's ids and amounts.
 * Stand-in logs are encoded by viem from the deployed ABI (bigint arrays,
 * checksummed addresses); one golden vector is a real Base Sepolia log.
 */
jest.mock("server-only", () => ({}));

const mockReadContract = jest.fn();
const mockGetLogs = jest.fn();
jest.mock("viem", () => ({
  ...jest.requireActual("viem"),
  createPublicClient: () => ({
    readContract: (...args: unknown[]) => mockReadContract(...args),
    getLogs: (...args: unknown[]) => mockGetLogs(...args),
    getBlockNumber: () => Promise.resolve(0n),
  }),
}));

import {
  ContractFunctionExecutionError,
  ContractFunctionZeroDataError,
  encodeAbiParameters,
  encodeEventTopics,
  formatLog,
  getAbiItem,
  getAddress,
  parseEther,
  type Address,
  type Hex,
  type Log,
} from "viem";
import { ESMS_ABI, ESMS_IDS } from "@/lib/esms-chain/contract";
import {
  esmsRedeemReader,
  findRedeemBlock,
  isRedeemedAt,
  paysForOrder,
  proveRedeem,
  proveRedeemedOrder,
  type RedeemChainReader,
  type RedeemExpectation,
} from "@/lib/esms-chain/redeemProof";

const CONTRACT = getAddress("0x124eca1bb1e106d3614a22a256f9a412ffeead8f");
const BUYER = getAddress("0x7d7e773f2d4f9263894ed053fdeeaf767dcdda43");
const OTHER = getAddress("0x773159c59b7f6be7224f1572d16c69f3fba9a615");
const ORDER: Hex = "0x7a94b0c7bcdb43d60f26f722e0cfe058812f9dbf4403efe9903dd8f83750897e";
const PRICE: readonly [bigint, bigint, bigint, bigint] = [parseEther("5"), parseEther("3"), parseEther("2"), parseEther("1")];

/**
 * eth_getLogs on https://sepolia.base.org for block 42,981,701 (0x28fd945), fetched 2026-12-13:
 * the ESMS proxy's first Redeemed event (tx 0xd8c9…26e8, log 0x10).
 */
const GOLDEN = formatLog({
  address: "0x124eca1bb1e106d3614a22a256f9a412ffeead8f",
  topics: [
    "0x66c3c27667e1fc054328889112bdad97b2ca77d3f4e301e6242e89cd106977ff",
    "0x0000000000000000000000007d7e773f2d4f9263894ed053fdeeaf767dcdda43",
    "0x7a94b0c7bcdb43d60f26f722e0cfe058812f9dbf4403efe9903dd8f83750897e",
  ],
  data: `0x${[
    "0000000000000000000000000000000000000000000000000000000000000040",
    "00000000000000000000000000000000000000000000000000000000000000e0",
    "0000000000000000000000000000000000000000000000000000000000000004",
    "0000000000000000000000000000000000000000000000000000000000000000",
    "0000000000000000000000000000000000000000000000000000000000000001",
    "0000000000000000000000000000000000000000000000000000000000000002",
    "0000000000000000000000000000000000000000000000000000000000000003",
    "0000000000000000000000000000000000000000000000000000000000000004",
    "0000000000000000000000000000000000000000000000004563918244f40000",
    "00000000000000000000000000000000000000000000000029a2241af62c0000",
    "0000000000000000000000000000000000000000000000001bc16d674ec80000",
    "0000000000000000000000000000000000000000000000000de0b6b3a7640000",
  ].join("")}`,
  blockHash: "0x66c2e1d59dac848b270d0e97dfb539ed7e466f1efc7985a8bc428ceb2aad8958",
  blockNumber: "0x28fd945",
  transactionHash: "0xd8c97b255419703a35aa1aff1d0c5bb6fb2949473d58de91fa81bfb997ed26e8",
  transactionIndex: "0xb",
  logIndex: "0x10",
  removed: false,
});

const expected = (over: Partial<RedeemExpectation> = {}): RedeemExpectation => ({
  orderId: ORDER,
  from: BUYER,
  values: PRICE,
  ...over,
});

interface StandIn {
  address?: Address;
  from?: Address;
  orderId?: Hex;
  ids?: readonly bigint[];
  amounts?: readonly bigint[];
  block?: bigint;
}

/** The event's topics as a log carries them (viem leaves an unset indexed arg null). */
function topicsOf(from: Address, orderId: Hex): [Hex, ...Hex[]] {
  const [signature, ...indexed] = encodeEventTopics({ abi: ESMS_ABI, eventName: "Redeemed", args: { from, orderId } });
  return [signature, ...indexed.flatMap((topic) => (typeof topic === "string" ? [topic] : []))];
}

/** A {Redeemed} log as viem returns it, encoded from the deployed ABI. */
function redeemedLog(over: StandIn = {}): Log {
  const topics = topicsOf(over.from ?? BUYER, over.orderId ?? ORDER);
  const data = encodeAbiParameters(
    [{ type: "uint256[]" }, { type: "uint256[]" }],
    [over.ids ?? ESMS_IDS, over.amounts ?? PRICE],
  );
  return formatLog({
    address: over.address ?? CONTRACT,
    topics,
    data,
    blockHash: `0x${"ab".repeat(32)}`,
    blockNumber: `0x${(over.block ?? 42n).toString(16)}`,
    transactionHash: `0x${"cd".repeat(32)}`,
    transactionIndex: "0x0",
    logIndex: "0x0",
    removed: false,
  });
}

describe("paysForOrder", () => {
  it("accepts the real Base Sepolia Redeemed log for the order it paid", () => {
    expect(paysForOrder([GOLDEN], CONTRACT, expected())).toBe(true);
  });

  it("the same real log pays for no other order, burner or price", () => {
    expect(paysForOrder([GOLDEN], CONTRACT, expected({ orderId: `0x${"23".repeat(32)}` }))).toBe(false);
    expect(paysForOrder([GOLDEN], CONTRACT, expected({ from: OTHER }))).toBe(false);
    expect(paysForOrder([GOLDEN], CONTRACT, expected({ values: [PRICE[0], PRICE[1], PRICE[2], 0n] }))).toBe(false);
  });

  it("compares addresses by value, not by checksum casing", () => {
    const lower: Address = `0x${BUYER.slice(2).toLowerCase()}`;
    expect(paysForOrder([redeemedLog()], CONTRACT, expected({ from: lower }))).toBe(true);
  });

  it.each<[string, StandIn]>([
    ["another wallet's burn", { from: OTHER }],
    ["an amount one wei short", { amounts: [PRICE[0], PRICE[1], PRICE[2], PRICE[3] - 1n] }],
    ["a zero burn", { amounts: [0n, 0n, 0n, 0n] }],
    ["ids and amounts permuted together", { ids: [1n, 0n, 2n, 3n], amounts: [PRICE[1], PRICE[0], PRICE[2], PRICE[3]] }],
    ["the right amounts burned from the wrong coins", { ids: [3n, 2n, 1n, 0n] }],
    ["a repeated id", { ids: [0n, 0n, 2n, 3n] }],
    ["a missing axis", { ids: [0n, 1n, 2n], amounts: [PRICE[0], PRICE[1], PRICE[2]] }],
    ["an extra axis", { ids: [...ESMS_IDS, 3n], amounts: [...PRICE, 0n] }],
    ["another order", { orderId: `0x${"11".repeat(32)}` }],
    ["another contract's event", { address: getAddress(`0x${"e5".repeat(20)}`) }],
  ])("refuses %s", (_label, over) => {
    expect(paysForOrder([redeemedLog(over)], CONTRACT, expected())).toBe(false);
  });

  it("finds the paying event among unrelated logs", () => {
    const otherEvent: [Hex] = [`0x${"99".repeat(32)}`];
    const unrelated: Log = { ...redeemedLog(), topics: otherEvent };
    expect(paysForOrder([unrelated, redeemedLog({ from: OTHER, orderId: `0x${"22".repeat(32)}` }), redeemedLog()], CONTRACT, expected())).toBe(true);
    expect(paysForOrder([unrelated], CONTRACT, expected())).toBe(false);
  });
});

/** An in-memory chain: the order flips to redeemed at `flip`; no contract below `deployed`. */
function fakeChain(opts: { head: bigint; flip?: bigint; deployed?: bigint; logs?: Log[] }): RedeemChainReader & { reads: bigint[] } {
  const reads: bigint[] = [];
  const deployed = opts.deployed ?? 0n;
  return {
    contract: CONTRACT,
    reads,
    headBlock: () => Promise.resolve(opts.head),
    redeemedAt: (_orderId, block) => {
      reads.push(block);
      if (block < deployed) return Promise.resolve(null);
      return Promise.resolve(opts.flip !== undefined && block >= opts.flip);
    },
    redeemedLogs: jest.fn((_orderId: Hex, block: bigint) =>
      Promise.resolve(block === opts.flip ? (opts.logs ?? [redeemedLog({ block })]) : []),
    ),
  };
}

describe("findRedeemBlock", () => {
  it.each<[string, bigint, bigint, bigint]>([
    ["at the head", 1_000n, 1_000n, 0n],
    ["one block back", 1_000n, 999n, 0n],
    ["at genesis", 1_000n, 0n, 0n],
    ["just after deployment", 1_000n, 905n, 900n],
    ["one block after deployment", 1_000n, 901n, 900n],
    ["the real burn's depth", 71_385_297n, 42_981_701n, 42_900_000n],
  ])("finds a redeem %s", async (_label, head, flip, deployed) => {
    const chain = fakeChain({ head, flip, deployed });
    await expect(findRedeemBlock(chain, ORDER, head)).resolves.toBe(flip);
    const depth = Number(head - flip) + 1;
    expect(chain.reads.length).toBeLessThanOrEqual(2 * Math.ceil(Math.log2(depth + 1)) + 2);
  });
});

describe("proveRedeem", () => {
  it("reads only the head for an unredeemed order", async () => {
    const chain = fakeChain({ head: 1_000n });
    await expect(proveRedeem(chain, expected())).resolves.toEqual({ state: "unredeemed" });
    expect(chain.reads).toEqual([1_000n]);
    expect(chain.redeemedLogs).not.toHaveBeenCalled();
  });

  it("throws when the contract does not answer at the head", async () => {
    const chain = fakeChain({ head: 1_000n, deployed: 2_000n });
    await expect(proveRedeem(chain, expected())).rejects.toThrow("no data at the chain head");
    await expect(isRedeemedAt(chain, ORDER, 1_000n)).rejects.toThrow("no data at the chain head");
  });

  it("is paid by the order's own event in the block where it became redeemed", async () => {
    const chain = fakeChain({ head: 1_000n, flip: 640n });
    await expect(proveRedeem(chain, expected())).resolves.toEqual({ state: "paid", block: 640n });
    expect(chain.redeemedLogs).toHaveBeenCalledTimes(1);
    expect(chain.redeemedLogs).toHaveBeenCalledWith(ORDER, 640n);
  });

  it("is a mismatch when that event names another burner or another price", async () => {
    const stolen = fakeChain({ head: 1_000n, flip: 640n, logs: [redeemedLog({ from: OTHER })] });
    await expect(proveRedeem(stolen, expected())).resolves.toEqual({ state: "mismatch", block: 640n });
    const free = fakeChain({ head: 1_000n, flip: 640n, logs: [redeemedLog({ amounts: [0n, 0n, 0n, 0n] })] });
    await expect(proveRedeem(free, expected())).resolves.toEqual({ state: "mismatch", block: 640n });
  });

  it("is unverified, not a mismatch, when the located block holds no event for the order", async () => {
    const chain = fakeChain({ head: 1_000n, flip: 640n, logs: [redeemedLog({ orderId: `0x${"33".repeat(32)}` })] });
    const proof = await proveRedeem(chain, expected());
    expect(proof).toMatchObject({ state: "unverified", reason: expect.stringContaining("No Redeemed event") });
  });

  it("is unverified when a historical read fails", async () => {
    const chain = fakeChain({ head: 1_000n, flip: 640n });
    const pruned: RedeemChainReader = {
      ...chain,
      redeemedAt: (orderId, block) => (block === 1_000n ? chain.redeemedAt(orderId, block) : Promise.reject(new Error("missing trie node"))),
    };
    await expect(proveRedeem(pruned, expected())).resolves.toEqual({ state: "unverified", reason: "missing trie node" });
    await expect(proveRedeemedOrder(pruned, expected(), 1_000n)).resolves.toMatchObject({ state: "unverified" });
  });
});

describe("esmsRedeemReader", () => {
  const originalAddress = process.env.ESMS_CONTRACT_ADDRESS;
  beforeEach(() => {
    process.env.ESMS_CONTRACT_ADDRESS = CONTRACT;
    mockReadContract.mockReset();
    mockGetLogs.mockReset();
  });
  afterAll(() => {
    if (originalAddress === undefined) delete process.env.ESMS_CONTRACT_ADDRESS;
    else process.env.ESMS_CONTRACT_ADDRESS = originalAddress;
  });

  it("reads redeemedOrders as of the given block", async () => {
    mockReadContract.mockResolvedValue(true);
    await expect(esmsRedeemReader().redeemedAt(ORDER, 640n)).resolves.toBe(true);
    expect(mockReadContract).toHaveBeenCalledWith(
      expect.objectContaining({ address: CONTRACT, functionName: "redeemedOrders", args: [ORDER], blockNumber: 640n }),
    );
  });

  it("answers null where the call returned no data (no contract at that block yet)", async () => {
    const zero = new ContractFunctionZeroDataError({ functionName: "redeemedOrders" });
    mockReadContract.mockRejectedValue(
      new ContractFunctionExecutionError(zero, { abi: ESMS_ABI, functionName: "redeemedOrders", args: [ORDER], contractAddress: CONTRACT }),
    );
    await expect(esmsRedeemReader().redeemedAt(ORDER, 1n)).resolves.toBeNull();
  });

  it("rethrows any other read failure", async () => {
    mockReadContract.mockRejectedValue(new Error("missing trie node"));
    await expect(esmsRedeemReader().redeemedAt(ORDER, 1n)).rejects.toThrow("missing trie node");
  });

  it("reads the order's Redeemed logs from exactly one block", async () => {
    mockGetLogs.mockResolvedValue([GOLDEN]);
    await expect(esmsRedeemReader().redeemedLogs(ORDER, 640n)).resolves.toEqual([GOLDEN]);
    expect(mockGetLogs).toHaveBeenCalledWith({
      address: CONTRACT,
      event: getAbiItem({ abi: ESMS_ABI, name: "Redeemed" }),
      args: { orderId: ORDER },
      fromBlock: 640n,
      toBlock: 640n,
    });
  });
});
