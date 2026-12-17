/**
 * @jest-environment node
 *
 * The claim sweep confirms what it sends. A claim the chain has minted is recorded minutes after it
 * was sent, not an hour; a re-sent mint is waited for, within one budget for the whole run; and a
 * claim whose transactions keep going unconfirmed raises the alert instead of being re-sent quietly
 * for ever.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CONFIRM_AFTER_MINUTES,
  RESEND_AFTER_MINUTES,
  RESEND_CONFIRM_BUDGET_MS,
  settleStaleClaims,
} from "@/services/esmsClaimSettler";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const mockExecuteQuery = jest.fn();
const mockLogError = jest.fn();
const mockDispatchAlert = jest.fn();
const mockReadEsmsClaimed = jest.fn();
const mockWaitForTransactionReceipt = jest.fn();
const mockMintEsmsClaim = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsOnchainConfigured: () => true,
  readEsmsClaimed: (...args: unknown[]) => mockReadEsmsClaimed(...args),
  esmsPublicClient: () => ({ waitForTransactionReceipt: (...args: unknown[]) => mockWaitForTransactionReceipt(...args) }),
}));
jest.mock("@/lib/esms-chain/minter", () => ({
  minterConfigured: () => true,
  mintEsmsClaim: (...args: unknown[]) => mockMintEsmsClaim(...args),
  preflightEsmsClaimMint: () => Promise.resolve({ ok: true, minterAddress: "0x9999999999999999999999999999999999999999", custody: "privy" }),
}));

const RAIL = "eip155:84532";
const WALLET = "0x1111111111111111111111111111111111111111";

function claim(id: string, txHash: string | null = null): EsmsOnchainClaim {
  return {
    id,
    userId: "user-9",
    walletAddress: WALLET,
    claimId: `0x${id}`,
    targetChain: RAIL,
    amounts: { spirit: 1, essence: 0, matter: 0, substance: 0 },
    status: "pending",
    txHash,
    error: null,
    transactionGroupId: null,
    createdAt: "2026-11-24T00:00:00Z",
  };
}

let sent: jest.SpyInstance;
let stale: jest.SpyInstance;
let hashed: jest.SpyInstance;
let minted: jest.SpyInstance;
let refunded: jest.SpyInstance;
let noted: jest.SpyInstance;
/** Whether the claim's refund is in the ledger. Its debit always is. */
let refundRecorded = false;

beforeEach(() => {
  jest.clearAllMocks();
  refundRecorded = false;
  mockDispatchAlert.mockResolvedValue({});
  mockReadEsmsClaimed.mockResolvedValue(false);
  mockMintEsmsClaim.mockResolvedValue("0xresent");
  mockWaitForTransactionReceipt.mockRejectedValue(new Error("timed out"));
  mockExecuteQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("amount < 0")) return { rows: [{}] };
    if (sql.includes("amount > 0")) return { rows: refundRecorded ? [{}] : [] };
    if (sql.includes("FROM users")) return { rows: [{ wallet_address: WALLET }] };
    throw new Error(`unexpected statement: ${sql}`);
  });
  sent = jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
  stale = jest.spyOn(esmsOnchainClaimService, "listStalePending").mockResolvedValue([]);
  hashed = jest.spyOn(esmsOnchainClaimService, "recordTxHash").mockResolvedValue();
  minted = jest.spyOn(esmsOnchainClaimService, "markMinted").mockResolvedValue("closed");
  refunded = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
  noted = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
  jest.spyOn(esmsOnchainClaimService, "acquireSendSlot").mockResolvedValue(true);
});
afterEach(() => jest.restoreAllMocks());

describe("a claim that was sent and whose sender is gone", () => {
  it("is recorded once the chain has minted it, and nothing is sent", async () => {
    sent.mockResolvedValue([claim("a1", "0xfirst")]);
    mockReadEsmsClaimed.mockResolvedValue(true);

    const summary = await settleStaleClaims(RAIL);

    expect(sent).toHaveBeenCalledWith({ minMinutes: CONFIRM_AFTER_MINUTES, maxMinutes: RESEND_AFTER_MINUTES }, 25, RAIL);
    expect(minted).toHaveBeenCalledWith("a1");
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(summary).toEqual({ scanned: 1, reconciled: 1, retried: 0, held: 0, expired: 0, failures: 0 });
  });

  it("is left alone while the chain has not minted it: it may still be mining", async () => {
    sent.mockResolvedValue([claim("a1", "0xfirst")]);

    const summary = await settleStaleClaims(RAIL);

    expect(minted).not.toHaveBeenCalled();
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(noted).not.toHaveBeenCalled();
    expect(summary).toEqual({ scanned: 0, reconciled: 0, retried: 0, held: 0, expired: 0, failures: 0 });
  });

  it("counts as a failure when it is minted and its refund is in the ledger: the user holds the coins twice", async () => {
    sent.mockResolvedValue([claim("a1", "0xfirst")]);
    mockReadEsmsClaimed.mockResolvedValue(true);
    refundRecorded = true;

    const summary = await settleStaleClaims(RAIL);

    expect(minted).not.toHaveBeenCalled();
    expect(mockDispatchAlert).toHaveBeenCalledWith(expect.objectContaining({ component: "chain-claim-double:a1" }));
    expect(summary).toMatchObject({ scanned: 1, reconciled: 0, failures: 1 });
  });

  it("is logged, not counted as a failure, when the chain cannot be read, and the next one is still checked", async () => {
    sent.mockResolvedValue([claim("a1", "0xfirst"), claim("a2", "0xsecond")]);
    mockReadEsmsClaimed.mockRejectedValueOnce(new Error("over rate limit")).mockResolvedValueOnce(true);

    const summary = await settleStaleClaims(RAIL);

    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("a1"), expect.anything());
    expect(minted).toHaveBeenCalledWith("a2");
    expect(summary).toEqual({ scanned: 1, reconciled: 1, retried: 0, held: 0, expired: 0, failures: 0 });
  });

  // Until the request that sent it is over, the claim is that request's to confirm.
  it("is checked only once no request can still be confirming it", () => {
    const route = readFileSync(join(process.cwd(), "src/app/api/economy/claim-onchain/route.ts"), "utf8");
    const limit = /export const maxDuration = (\d+)/.exec(route)?.[1];

    expect(limit).toBeDefined();
    expect(CONFIRM_AFTER_MINUTES * 60).toBeGreaterThanOrEqual(Number(limit));
  });
});

describe("a worklist that cannot be read", () => {
  it.each([
    ["the claims sent recently", () => sent],
    ["the claims to send again", () => stale],
  ])("is reported, not taken as an empty one, and no claim is called stuck: %s", async (_which, list) => {
    list().mockRejectedValue(new Error("connection lost"));

    const summary = await settleStaleClaims(RAIL);

    expect(summary).toEqual({ scanned: 0, reconciled: 0, retried: 0, held: 0, expired: 0, failures: 0, listError: "connection lost" });
  });
});

describe("a mint the sweep sends again", () => {
  it("is confirmed in the same run", async () => {
    stale.mockResolvedValue([claim("b1")]);
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xRESENT", blockNumber: 7n });

    const summary = await settleStaleClaims(RAIL);

    expect(hashed).toHaveBeenCalledWith("b1", "0xresent");
    expect(minted).toHaveBeenCalledWith("b1", "0xresent");
    expect(summary).toEqual({ scanned: 1, reconciled: 1, retried: 1, held: 0, expired: 0, failures: 0 });
  });

  it("records no hash when the receipt that arrives is another transaction's and the claim is minted", async () => {
    stale.mockResolvedValue([claim("b1")]);
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xother", blockNumber: 7n });
    mockReadEsmsClaimed.mockImplementation(async (_id: string, atBlock?: bigint) => atBlock === 7n);

    const summary = await settleStaleClaims(RAIL);

    expect(minted).toHaveBeenCalledWith("b1", null);
    expect(summary).toMatchObject({ reconciled: 1, retried: 1, failures: 0 });
  });

  it("counts as a failure when the claim is minted but its row says refunded", async () => {
    stale.mockResolvedValue([claim("b1")]);
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xresent", blockNumber: 7n });
    minted.mockResolvedValue("conflict");

    const summary = await settleStaleClaims(RAIL);

    expect(summary).toMatchObject({ reconciled: 0, retried: 1, failures: 1 });
  });

  it("is left to the next run when it is not confirmed in time, with its hash on the claim", async () => {
    stale.mockResolvedValue([claim("b1")]);

    const summary = await settleStaleClaims(RAIL);

    expect(hashed).toHaveBeenCalledWith("b1", "0xresent");
    expect(minted).not.toHaveBeenCalled();
    expect(summary).toEqual({ scanned: 1, reconciled: 0, retried: 1, held: 0, expired: 0, failures: 0 });
  });

  // Each re-send touches the row, so no query on the row's age can see this: a nonce that never
  // clears would be re-sent every hour with nothing to show for it.
  it("raises the alert, naming both transactions, when the claim's earlier one never confirmed either", async () => {
    stale.mockResolvedValue([claim("b1", "0xstuck")]);

    const summary = await settleStaleClaims(RAIL);

    expect(summary).toMatchObject({ retried: 1, reconciled: 0, failures: 1 });
    expect(summary.firstError).toContain("b1");
    expect(summary.firstError).toContain("0xstuck");
    expect(summary.firstError).toContain("0xresent");
  });

  it("is not a failure when the claim's earlier transaction never confirmed but this one does", async () => {
    stale.mockResolvedValue([claim("b1", "0xstuck")]);
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xresent", blockNumber: 7n });

    await expect(settleStaleClaims(RAIL)).resolves.toMatchObject({ reconciled: 1, retried: 1, failures: 0 });
  });
});

describe("a mint the sweep sends again and that reverts", () => {
  beforeEach(() => {
    stale.mockResolvedValue([claim("c1", "0xstuck")]);
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted", transactionHash: "0xresent", blockNumber: 8n });
  });

  // A stuck transaction and its re-send mine in order: the first mints the claim, the second is a repeat.
  it("records the claim as minted, without the reverted hash, when an earlier transaction minted it", async () => {
    mockReadEsmsClaimed.mockImplementation(async (_id: string, atBlock?: bigint) => atBlock === 8n);

    const summary = await settleStaleClaims(RAIL);

    expect(minted).toHaveBeenCalledWith("c1", null);
    expect(summary).toMatchObject({ reconciled: 1, retried: 1, failures: 0 });
  });

  it("raises the alert and leaves the claim open when nothing minted it", async () => {
    const summary = await settleStaleClaims(RAIL);

    expect(minted).not.toHaveBeenCalled();
    expect(refunded).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("c1", expect.stringContaining("reverted"));
    expect(summary).toMatchObject({ reconciled: 0, retried: 1, failures: 1 });
    expect(summary.firstError).toContain("0xresent");
  });
});

describe("the time one run waits for the mints it sends", () => {
  /** Every wait for a receipt times out, and takes this long. */
  function eachWaitTakes(ms: number): void {
    let now = Date.parse("2026-12-16T00:00:00Z");
    jest.spyOn(Date, "now").mockImplementation(() => now);
    mockWaitForTransactionReceipt.mockImplementation(async () => {
      now += ms;
      throw new Error("timed out");
    });
  }

  it("is one budget for all of them, and a claim past it is sent but not waited for", async () => {
    eachWaitTakes(6_000);
    stale.mockResolvedValue([claim("d1"), claim("d2"), claim("d3")]);

    const summary = await settleStaleClaims(RAIL);

    expect(mockWaitForTransactionReceipt.mock.calls.map(([options]) => options)).toEqual([
      { hash: "0xresent", timeout: RESEND_CONFIRM_BUDGET_MS },
      { hash: "0xresent", timeout: RESEND_CONFIRM_BUDGET_MS - 6_000 },
    ]);
    expect(hashed.mock.calls.map(([id]) => id)).toEqual(["d1", "d2", "d3"]);
    expect(summary).toEqual({ scanned: 3, reconciled: 0, retried: 3, held: 0, expired: 0, failures: 0 });
  });

  // After an outage is fixed, a run re-sends many claims at once: those it had no time for are not stuck.
  it("raises no alert for a claim it had no time left to confirm, though its earlier one never did", async () => {
    eachWaitTakes(7_000);
    stale.mockResolvedValue([claim("d1"), claim("d2", "0xstuck")]);

    const summary = await settleStaleClaims(RAIL);

    expect(mockWaitForTransactionReceipt).toHaveBeenCalledTimes(1);
    expect(hashed).toHaveBeenCalledWith("d2", "0xresent");
    expect(summary).toEqual({ scanned: 2, reconciled: 0, retried: 2, held: 0, expired: 0, failures: 0 });
  });
});
