/**
 * @jest-environment node
 *
 * verifyRedeem: a burn transaction confirms a /shop order only when its receipt
 * holds the {Redeemed} event that PAYS for the order, from the buyer's wallet,
 * with the item's amounts. Receipt logs are encoded by viem from the deployed
 * ABI.
 */
jest.mock("server-only", () => ({}));
jest.mock("@/lib/privy/server", () => ({ getPrivyClient: () => null }));
jest.mock("@/lib/alchemy/bso", () => ({ resolveAlchemyBsoConfig: () => ({ enabled: false }), sendAlchemySponsoredCall: jest.fn() }));
jest.mock("@/lib/logger", () => ({ _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() } }));

const mockWaitForReceipt = jest.fn();
jest.mock("viem", () => ({
  ...jest.requireActual("viem"),
  createPublicClient: () => ({ waitForTransactionReceipt: (...args: unknown[]) => mockWaitForReceipt(...args) }),
}));

import { encodeAbiParameters, encodeEventTopics, formatLog, getAddress, parseEther, type Address, type Hex, type Log } from "viem";
import { ESMS_ABI, ESMS_IDS } from "@/lib/esms-chain/contract";
import { verifyRedeem, type EsmsAmounts } from "@/lib/esms-chain/redeemer";

const CONTRACT = getAddress("0x124eca1bb1e106d3614a22a256f9a412ffeead8f");
const BUYER = getAddress("0x1234567890123456789012345678901234567890");
const OTHER = getAddress("0x773159c59b7f6be7224f1572d16c69f3fba9a615");
const ORDER: Hex = `0x${"7a".repeat(32)}`;
const TX: Hex = `0x${"ab".repeat(32)}`;
const AMOUNTS: EsmsAmounts = { spirit: "0.0000", essence: "10.0000", matter: "10.0000", substance: "0.0000" };
const PRICE = [0n, parseEther("10"), parseEther("10"), 0n];

/** The event's topics as a log carries them (viem leaves an unset indexed arg null). */
function topicsOf(from: Address, orderId: Hex): [Hex, ...Hex[]] {
  const [signature, ...indexed] = encodeEventTopics({ abi: ESMS_ABI, eventName: "Redeemed", args: { from, orderId } });
  return [signature, ...indexed.flatMap((topic) => (typeof topic === "string" ? [topic] : []))];
}

function redeemedLog(from: Address, amounts: readonly bigint[]): Log {
  return formatLog({
    address: CONTRACT,
    topics: topicsOf(from, ORDER),
    data: encodeAbiParameters([{ type: "uint256[]" }, { type: "uint256[]" }], [ESMS_IDS, amounts]),
    blockHash: `0x${"cd".repeat(32)}`,
    blockNumber: "0x2a",
    transactionHash: TX,
    transactionIndex: "0x0",
    logIndex: "0x0",
    removed: false,
  });
}

function receipt(status: "success" | "reverted", logs: Log[]): { status: string; logs: Log[] } {
  return { status, logs };
}

const verify = (): Promise<boolean> => verifyRedeem({ txHash: TX, orderId: ORDER, from: BUYER, amounts: AMOUNTS });

describe("verifyRedeem", () => {
  const originalAddress = process.env.ESMS_CONTRACT_ADDRESS;
  beforeEach(() => {
    process.env.ESMS_CONTRACT_ADDRESS = CONTRACT;
    mockWaitForReceipt.mockReset();
  });
  afterAll(() => {
    if (originalAddress === undefined) delete process.env.ESMS_CONTRACT_ADDRESS;
    else process.env.ESMS_CONTRACT_ADDRESS = originalAddress;
  });

  it("confirms a successful burn whose event pays for the order", async () => {
    mockWaitForReceipt.mockResolvedValue(receipt("success", [redeemedLog(BUYER, PRICE)]));
    await expect(verify()).resolves.toBe(true);
    expect(mockWaitForReceipt).toHaveBeenCalledWith({ hash: TX, timeout: 60_000 });
  });

  it("refuses a successful redeem of the order by another wallet", async () => {
    mockWaitForReceipt.mockResolvedValue(receipt("success", [redeemedLog(OTHER, PRICE)]));
    await expect(verify()).resolves.toBe(false);
  });

  it("binds the burn to the price it is checked against", async () => {
    mockWaitForReceipt.mockResolvedValue(receipt("success", [redeemedLog(BUYER, PRICE)]));
    const dearer: EsmsAmounts = { ...AMOUNTS, substance: "0.0001" };
    await expect(verifyRedeem({ txHash: TX, orderId: ORDER, from: BUYER, amounts: dearer })).resolves.toBe(false);
    await expect(verify()).resolves.toBe(true);
  });

  it("refuses a successful redeem of the order for other amounts", async () => {
    mockWaitForReceipt.mockResolvedValue(receipt("success", [redeemedLog(BUYER, [0n, 0n, 0n, 0n])]));
    await expect(verify()).resolves.toBe(false);
  });

  it("refuses a reverted transaction, whatever its logs", async () => {
    mockWaitForReceipt.mockResolvedValue(receipt("reverted", [redeemedLog(BUYER, PRICE)]));
    await expect(verify()).resolves.toBe(false);
  });

  it("refuses when the receipt cannot be read", async () => {
    mockWaitForReceipt.mockRejectedValue(new Error("receipt timeout"));
    await expect(verify()).resolves.toBe(false);
  });
});
