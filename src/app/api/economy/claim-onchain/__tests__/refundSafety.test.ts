/**
 * @jest-environment node
 *
 * POST /api/economy/claim-onchain — a refund is a conclusion, not a reflex.
 *
 * The claim debit commits before the mint, so the only way to give the coins
 * back is a refund credit, and the only safe time to give them back is when the
 * chain has shown the claim was never minted. These cases pin that down: the
 * claim is closed as refunded, and the user told so, only after the credit is
 * confirmed; a revert alone never refunds (another sender may have minted it);
 * an unreadable chain keeps the claim open; and a claim whose refund is already
 * in the ledger is closed, never minted again.
 */
import { NextRequest } from "next/server";

const mockGetDatabaseUserFromRequest = jest.fn();
const mockRateLimit = jest.fn();
const mockExecuteQuery = jest.fn();
const mockReadEsmsClaimed = jest.fn();
const mockWaitForTransactionReceipt = jest.fn();
const mockMintEsmsClaim = jest.fn();
const mockPreflightEsmsClaimMint = jest.fn();
const mockGetBalances = jest.fn();
const mockDebitAllTokens = jest.fn();
const mockCreditDetailed = jest.fn();
const mockFindPending = jest.fn();
const mockCreatePending = jest.fn();
const mockAttachDebit = jest.fn();
const mockRecordTxHash = jest.fn();
const mockMarkMinted = jest.fn();
const mockRecordError = jest.fn();
const mockMarkRefunded = jest.fn();
const mockAcquireSendSlot = jest.fn();
const mockLogError = jest.fn();
const mockDispatchAlert = jest.fn();

jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));
jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (...args: unknown[]) => mockGetDatabaseUserFromRequest(...args),
}));
jest.mock("@/lib/rateLimit", () => ({
  rateLimit: (...args: unknown[]) => mockRateLimit(...args),
}));
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsCaip2: () => "eip155:84532",
  esmsChain: () => ({ id: 84532, name: "Base Sepolia", testnet: true, blockExplorers: { default: { url: "https://sepolia.basescan.org" } } }),
  esmsContractAddress: () => "0x2222222222222222222222222222222222222222",
  esmsOnchainConfigured: () => true,
  esmsPublicClient: () => ({ waitForTransactionReceipt: (...args: unknown[]) => mockWaitForTransactionReceipt(...args) }),
  readEsmsBalances: jest.fn().mockResolvedValue({ spirit: 0n, essence: 0n, matter: 0n, substance: 0n }),
  readEsmsClaimed: (...args: unknown[]) => mockReadEsmsClaimed(...args),
}));
jest.mock("@/lib/esms-chain/minter", () => ({
  minterConfigured: () => true,
  mintEsmsClaim: (...args: unknown[]) => mockMintEsmsClaim(...args),
  preflightEsmsClaimMint: (...args: unknown[]) => mockPreflightEsmsClaimMint(...args),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getBalances: (...args: unknown[]) => mockGetBalances(...args),
    debitAllTokens: (...args: unknown[]) => mockDebitAllTokens(...args),
    creditMultipleTokensDetailed: (...args: unknown[]) => mockCreditDetailed(...args),
  },
}));
jest.mock("@/services/esmsOnchainClaimService", () => ({
  esmsOnchainClaimService: {
    findPending: (...args: unknown[]) => mockFindPending(...args),
    listRecent: jest.fn().mockResolvedValue([]),
    createPending: (...args: unknown[]) => mockCreatePending(...args),
    attachDebit: (...args: unknown[]) => mockAttachDebit(...args),
    recordTxHash: (...args: unknown[]) => mockRecordTxHash(...args),
    markMinted: (...args: unknown[]) => mockMarkMinted(...args),
    recordError: (...args: unknown[]) => mockRecordError(...args),
    markRefunded: (...args: unknown[]) => mockMarkRefunded(...args),
    acquireSendSlot: (...args: unknown[]) => mockAcquireSendSlot(...args),
  },
}));
jest.mock("@/utils/logger", () => ({
  createLogger: () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() }),
}));

import { POST } from "../route";

const WALLET = "0x1111111111111111111111111111111111111111";
const REVERTED_AT = 777n;
const REFUND_KEY = "onchain_claim_refund:claim-row-9";
const CREDITED = { status: "credited", balances: null, written: 3, requested: 3 };

type Reading = boolean | Error;
type LedgerReading = "recorded" | "missing" | "unreadable";

const chain: { now: Reading; atRevert: Reading } = { now: false, atRevert: false };
const ledger: { debit: LedgerReading; refund: LedgerReading } = { debit: "recorded", refund: "missing" };

function claim() {
  return {
    id: "claim-row-9",
    userId: "user-1",
    walletAddress: WALLET,
    claimId: "0xclaim9",
    targetChain: "eip155:84532",
    amounts: { spirit: 1.5, essence: 0, matter: 2, substance: 0.25 },
    status: "pending",
    txHash: null,
    error: null,
    transactionGroupId: "grp-9",
    createdAt: new Date().toISOString(),
  };
}

function postReq(): NextRequest {
  return new NextRequest("http://localhost:3000/api/economy/claim-onchain", { method: "POST" });
}

function rowsFor(reading: LedgerReading): { rows: unknown[] } {
  if (reading === "unreadable") throw new Error("ledger down");
  return { rows: reading === "recorded" ? [{}] : [] };
}

/** Everything the route needs, with the claim's debit recorded and nothing refunded. */
function arrange(): void {
  jest.clearAllMocks();
  chain.now = false;
  chain.atRevert = false;
  ledger.debit = "recorded";
  ledger.refund = "missing";
  mockGetDatabaseUserFromRequest.mockResolvedValue({ id: "user-1", walletAddress: WALLET });
  mockRateLimit.mockResolvedValue({ allowed: true });
  mockMintEsmsClaim.mockResolvedValue("0xtxhash");
  mockPreflightEsmsClaimMint.mockResolvedValue({ ok: true, minterAddress: WALLET, custody: "privy" });
  mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted", transactionHash: "0xtxhash", blockNumber: REVERTED_AT });
  mockAcquireSendSlot.mockResolvedValue(true);
  mockMarkMinted.mockResolvedValue("closed");
  mockMarkRefunded.mockResolvedValue("closed");
  mockCreditDetailed.mockResolvedValue(CREDITED);
  mockDispatchAlert.mockResolvedValue({});
  mockReadEsmsClaimed.mockImplementation(async (_claimId: string, atBlock?: bigint) => {
    const reading = atBlock === undefined ? chain.now : chain.atRevert;
    if (reading instanceof Error) throw reading;
    return reading;
  });
  mockExecuteQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("amount < 0")) return rowsFor(ledger.debit);
    if (sql.includes("amount > 0")) return rowsFor(ledger.refund);
    return { rows: [] };
  });
}

function openingNewClaim(): void {
  mockFindPending.mockResolvedValue(null);
  mockGetBalances.mockResolvedValue({ spirit: 1.5, essence: 0, matter: 2, substance: 0.25 });
  mockCreatePending.mockResolvedValue(claim());
  mockDebitAllTokens.mockResolvedValue({
    success: true,
    transactionGroupId: "grp-9",
    balances: { spirit: 0, essence: 0, matter: 0, substance: 0 },
  });
}

function resendingPendingClaim(): void {
  mockFindPending.mockResolvedValue(claim());
}

const PATHS: Array<[string, () => void]> = [
  ["a pending claim is re-sent", resendingPendingClaim],
  ["a new claim is sent", openingNewClaim],
];

describe.each(PATHS)("when %s and the mint reverts", (_path, setUp) => {
  beforeEach(() => {
    arrange();
    setUp();
  });

  it("asks the chain about the claim as of the block that reverted, not the chain head", async () => {
    await POST(postReq());

    expect(mockReadEsmsClaimed).toHaveBeenLastCalledWith("0xclaim9", REVERTED_AT);
  });

  it("refunds, closes the claim and says so only once the credit is confirmed", async () => {
    const res = await POST(postReq());

    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "mint_reverted",
      refunded: true,
      netRefund: 3.75,
      refundAmounts: { spirit: 1.5, essence: 0, matter: 2, substance: 0.25 },
      refundReference: { claimId: "claim-row-9", sourceId: "claim-row-9", idempotencyKey: REFUND_KEY },
    });
    expect(mockCreditDetailed).toHaveBeenCalledTimes(1);
    expect(mockCreditDetailed).toHaveBeenCalledWith(
      "user-1",
      [
        { tokenType: "Spirit", amount: 1.5 },
        { tokenType: "Essence", amount: 0 },
        { tokenType: "Matter", amount: 2 },
        { tokenType: "Substance", amount: 0.25 },
      ],
      "onchain_claim_refund",
      expect.objectContaining({ sourceId: "claim-row-9", idempotencyKey: REFUND_KEY }),
    );
    expect(mockMarkRefunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    // The claim is closed AFTER the credit: closing first would lose the coins on a failed credit.
    expect(mockMarkRefunded.mock.invocationCallOrder[0]).toBeGreaterThan(
      mockCreditDetailed.mock.invocationCallOrder[0] ?? Infinity,
    );
  });

  it("counts a replayed credit as confirmed", async () => {
    mockCreditDetailed.mockResolvedValue({ status: "replayed", balances: null });

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ code: "mint_reverted", refunded: true });
    expect(mockMarkRefunded).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["fails", { status: "failed", code: null, constraint: null, message: "connection lost" }],
    ["is reported as already applied", { status: "already_applied", balances: null }],
  ])("keeps the claim open and does not say refunded when the credit %s", async (_case, outcome) => {
    mockCreditDetailed.mockResolvedValue(outcome);

    const res = await POST(postReq());
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body).toMatchObject({ success: false, code: "refund_pending", retryable: true });
    expect(body.refunded).toBeUndefined();
    expect(body.netRefund).toBeUndefined();
    expect(body.claim).toMatchObject({ status: "pending" });
    expect(mockMarkRefunded).not.toHaveBeenCalled();
    expect(mockRecordError).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    // No internal detail leaks to the client.
    expect(JSON.stringify(body)).not.toContain("connection lost");
  });

  it("does not refund a claim another sender already minted", async () => {
    chain.atRevert = true;

    const res = await POST(postReq());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ success: true, claim: { status: "minted" } });
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(mockMarkRefunded).not.toHaveBeenCalled();
    // Our own reverted transaction is not the one that minted it: its hash is cleared from the row.
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", null);
  });

  it("keeps the claim open, and refunds nothing, when the chain cannot be read after the revert", async () => {
    chain.atRevert = new Error("header not found");

    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ success: false, code: "mint_pending", retryable: true });
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(mockMarkRefunded).not.toHaveBeenCalled();
    expect(mockRecordError).toHaveBeenCalledWith("claim-row-9", expect.any(String));
  });

  it("still answers the user when the claim cannot be closed after a confirmed refund", async () => {
    mockMarkRefunded.mockResolvedValue("failed");

    const res = await POST(postReq());

    // The refund is in the ledger, so the coins are back; the next request closes the row.
    expect(await res.json()).toMatchObject({ code: "mint_reverted", refunded: true });
  });
});

describe("when a pending claim is found", () => {
  beforeEach(() => {
    arrange();
    resendingPendingClaim();
  });

  it("closes a claim whose refund is already in the ledger, and never mints it", async () => {
    ledger.refund = "recorded";

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ code: "mint_reverted", refunded: true });
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(mockMarkRefunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(mockMarkMinted).not.toHaveBeenCalled();
  });

  it("checks the ledger for a refund before it asks for the right to send", async () => {
    ledger.refund = "recorded";

    await POST(postReq());

    expect(mockAcquireSendSlot).not.toHaveBeenCalled();
  });

  it("does not close as minted a claim that is minted on-chain but already refunded", async () => {
    ledger.refund = "recorded";
    chain.now = true;

    const res = await POST(postReq());

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true });
    // `minted` would hide the double from the wallet invariant check; the row stays out of it.
    expect(mockMarkMinted).not.toHaveBeenCalled();
    expect(mockMarkRefunded).toHaveBeenCalledTimes(1);
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("AND is minted"), expect.anything());
    // The request path is the only place this is seen: the row has left `pending`, so the sweep never will.
    expect(mockDispatchAlert).toHaveBeenCalledWith(
      expect.objectContaining({ component: "chain-claim-double:claim-row-9", message: expect.stringContaining("claim-row-9") }),
    );
  });

  it("does not send while the ledger cannot say whether the claim was refunded", async () => {
    ledger.refund = "unreadable";

    const res = await POST(postReq());

    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ success: false, code: "ledger_unavailable", retryable: true });
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(mockMarkRefunded).not.toHaveBeenCalled();
  });

  it("asks for the right to send before it sends, and does not send without it", async () => {
    mockAcquireSendSlot.mockResolvedValue(false);

    const res = await POST(postReq());

    expect(res.status).toBe(202);
    // The lease is 90 s; a client that retries sooner is told when to.
    expect(await res.json()).toMatchObject({ success: false, code: "mint_pending", retryable: true, retryAfterSeconds: 90 });
    expect(mockAcquireSendSlot).toHaveBeenCalledWith("claim-row-9", WALLET);
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
  });

  it("sends only after it holds the right to send", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xtxhash", blockNumber: 5n });

    await POST(postReq());

    expect(mockAcquireSendSlot.mock.invocationCallOrder[0]).toBeLessThan(
      mockMintEsmsClaim.mock.invocationCallOrder[0] ?? -Infinity,
    );
  });

  it("mints to the wallet linked now, and has the claim record it in place of the one it was opened for", async () => {
    const linkedNow = "0x3333333333333333333333333333333333333333";
    mockGetDatabaseUserFromRequest.mockResolvedValue({ id: "user-1", walletAddress: linkedNow });
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xtxhash", blockNumber: 5n });

    await POST(postReq());

    expect(mockAcquireSendSlot).toHaveBeenCalledWith("claim-row-9", linkedNow);
    expect(mockMintEsmsClaim).toHaveBeenCalledWith(expect.objectContaining({ to: linkedNow }));
  });

  it("still reconciles a claim that is already minted on-chain, without needing the right to send", async () => {
    chain.now = true;
    mockAcquireSendSlot.mockResolvedValue(false);

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, reconciled: true });
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9");
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
  });
});

describe("when the receipt that arrives is for another transaction", () => {
  // viem answers with the replacement transaction's receipt when the nonce was reused.
  beforeEach(() => {
    arrange();
    resendingPendingClaim();
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xsomeoneelse", blockNumber: 5n });
  });

  it("does not record the claim as minted unless the chain says so as of that block", async () => {
    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(mockMarkMinted).not.toHaveBeenCalled();
    expect(mockRecordError).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(mockReadEsmsClaimed).toHaveBeenLastCalledWith("0xclaim9", 5n);
  });

  it("records the claim as minted when claimed() says so as of that block, without our hash: it never mined", async () => {
    chain.atRevert = true;

    const res = await POST(postReq());
    const body = await res.json();

    expect(body).toMatchObject({ success: true, retried: true });
    // The hash on the row is the one this request sent and was replaced; the explorer link would be dead.
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", null);
    expect(body.claim.txHash).toBeNull();
    expect(body.claim.explorerUrl).toBeNull();
  });

  // The replacement's receipt says nothing about THIS claim, reverted or not: the claim was never
  // attempted, and refunding on it would deny the user a mint that would most likely have worked.
  // The read as of the replacement's block can fail on a node that lags behind it; the fallback read at
  // the chain head can then say minted. The hash on the row is still the one that never mined.
  it("records no hash when the read as of that block fails and the chain head says minted", async () => {
    // The reads, in order: the head before sending (not minted), as of the receipt's block (fails), the head again.
    mockReadEsmsClaimed.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error("header not found")).mockResolvedValueOnce(true);

    const res = await POST(postReq());
    const body = await res.json();

    expect(body).toMatchObject({ success: true, retried: true, claim: { status: "minted", txHash: null, explorerUrl: null } });
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", null);
  });

  it("still records the hash when no receipt arrived at all and the chain head says minted", async () => {
    mockWaitForTransactionReceipt.mockRejectedValue(new Error("Timed out while waiting for transaction"));
    // The head before sending (not minted), then the head again once the receipt did not come.
    mockReadEsmsClaimed.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, retried: true, claim: { status: "minted", txHash: "0xtxhash" } });
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", "0xtxhash");
  });

  it("does not take a reverted receipt of another transaction as this claim's revert", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted", transactionHash: "0xsomeoneelse", blockNumber: 5n });

    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ success: false, code: "mint_pending", retryable: true });
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(mockMarkRefunded).not.toHaveBeenCalled();
    expect(mockMarkMinted).not.toHaveBeenCalled();
    expect(mockRecordError).toHaveBeenCalledWith("claim-row-9", expect.any(String));
  });

  it("still refunds on a reverted receipt that is this transaction's, whatever its letter case", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted", transactionHash: "0xTXHASH", blockNumber: 5n });

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ code: "mint_reverted", refunded: true });
  });

  it("takes a receipt for this very transaction as the confirmation, whatever its letter case", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xTXHASH", blockNumber: 5n });

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, retried: true });
    expect(mockReadEsmsClaimed).toHaveBeenCalledTimes(1);
  });
});

describe("when a new claim is sent and the receipt that arrives is for another transaction", () => {
  beforeEach(() => {
    arrange();
    openingNewClaim();
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xsomeoneelse", blockNumber: 5n });
  });

  it("keeps the claim open unless the chain says it is minted as of that block", async () => {
    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ success: false, code: "mint_pending", retryable: true });
    expect(mockMarkMinted).not.toHaveBeenCalled();
  });

  it("answers minted, without the hash of a transaction that never mined, when the chain says so", async () => {
    chain.atRevert = true;

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, claim: { status: "minted", txHash: null, explorerUrl: null } });
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", null);
  });

  it("answers with the transaction's own hash when the receipt is its own", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xtxhash", blockNumber: 5n });

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, claim: { status: "minted", txHash: "0xtxhash" } });
    expect(mockMarkMinted).toHaveBeenCalledWith("claim-row-9", "0xtxhash");
  });

  it("does not refund on a reverted receipt that is another transaction's", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted", transactionHash: "0xsomeoneelse", blockNumber: 5n });

    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(mockMarkRefunded).not.toHaveBeenCalled();
  });
});

describe("when closing a claim finds the other final status", () => {
  beforeEach(() => {
    arrange();
    resendingPendingClaim();
  });

  it("logs a claim that was refunded and has now minted, and still answers that it minted", async () => {
    mockWaitForTransactionReceipt.mockResolvedValue({ status: "success", transactionHash: "0xtxhash", blockNumber: 5n });
    mockMarkMinted.mockResolvedValue("conflict");

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ success: true, retried: true });
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("was refunded is minted"), expect.objectContaining({ claimRowId: "claim-row-9" }));
  });

  it("logs a refund in the ledger for a claim whose row already says minted", async () => {
    ledger.refund = "recorded";
    mockMarkRefunded.mockResolvedValue("conflict");

    const res = await POST(postReq());

    // The user holds the coins on-chain, so the answer is that the claim is minted.
    expect(await res.json()).toMatchObject({ success: true, reconciled: true });
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("AND is minted"), expect.objectContaining({ rowAlreadyMinted: true }));
  });

  it("answers refunded, though the row could not be closed, when the refund is in the ledger", async () => {
    ledger.refund = "recorded";
    mockMarkRefunded.mockResolvedValue("failed");

    const res = await POST(postReq());

    expect(await res.json()).toMatchObject({ code: "mint_reverted", refunded: true });
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
  });
});

describe("a claim whose debit is not in the ledger", () => {
  it("is neither minted nor credited back", async () => {
    arrange();
    mockFindPending.mockResolvedValue({ ...claim(), createdAt: "2026-11-24T00:00:00Z" });
    ledger.debit = "missing";

    const res = await POST(postReq());

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ success: false, code: "claim_closed" });
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
  });

  // The close result is the only proof the row left `pending`: "closed" is not said without it.
  it.each(["failed", "conflict"] as const)("is not called closed when the row could not be closed (%s)", async (outcome) => {
    arrange();
    mockFindPending.mockResolvedValue({ ...claim(), createdAt: "2026-11-24T00:00:00Z" });
    ledger.debit = "missing";
    mockMarkRefunded.mockResolvedValue(outcome);

    const res = await POST(postReq());

    expect(res.status).toBe(202);
    expect(await res.json()).toMatchObject({ success: false, code: "claim_pending_debit", retryable: true });
    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
  });
});
