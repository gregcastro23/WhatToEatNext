/**
 * @jest-environment node
 *
 * What an on-chain claim's refund is allowed to conclude.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ALERT_DEADLINE_MS,
  claimRefundKey,
  closeClaimRefundedInLedger,
  readClaimRefund,
  recordClaimMinted,
} from "@/services/esmsClaimRefund";
import { settleRevertedClaim } from "@/services/esmsClaimRevert";
import {
  CLAIM_SEND_LEASE_SECONDS,
  esmsOnchainClaimService,
  type EsmsOnchainClaim,
} from "@/services/esmsOnchainClaimService";

const mockExecuteQuery = jest.fn();
const mockReadEsmsClaimed = jest.fn();
const mockCreditDetailed = jest.fn();
const mockLogError = jest.fn();
const mockDispatchAlert = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  readEsmsClaimed: (...args: unknown[]) => mockReadEsmsClaimed(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: { creditMultipleTokensDetailed: (...args: unknown[]) => mockCreditDetailed(...args) },
}));

const CLAIM: EsmsOnchainClaim = {
  id: "claim-row-7",
  userId: "user-7",
  walletAddress: "0x1111111111111111111111111111111111111111",
  claimId: "0xclaim7",
  targetChain: "eip155:84532",
  amounts: { spirit: 2, essence: 0, matter: 0.5, substance: 0 },
  status: "pending",
  txHash: null,
  error: null,
  transactionGroupId: "grp-7",
  createdAt: "2026-11-24T00:00:00Z",
};

describe("claimRefundKey", () => {
  it("is the ledger key prefix the refund credit is written under", () => {
    expect(claimRefundKey("abc")).toBe("onchain_claim_refund:abc");
  });
});

describe("readClaimRefund", () => {
  beforeEach(() => mockExecuteQuery.mockReset());

  it("asks the ledger for credit rows under this claim's four per-coin refund keys", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await expect(readClaimRefund(CLAIM)).resolves.toBe("recorded");

    const [sql, values] = mockExecuteQuery.mock.calls[0] ?? [];
    expect(sql).toMatch(/token_transactions/);
    expect(sql).toMatch(/amount > 0/);
    expect(values).toEqual([
      "user-7",
      ["Spirit", "Essence", "Matter", "Substance"].map((coin) => `onchain_claim_refund:claim-row-7:${coin}`),
    ]);
  });

  it("answers missing when no refund row exists", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });

    await expect(readClaimRefund(CLAIM)).resolves.toBe("missing");
  });

  it("answers unreadable, never missing, when the ledger cannot be read", async () => {
    mockExecuteQuery.mockRejectedValue(new Error("ledger down"));

    await expect(readClaimRefund(CLAIM)).resolves.toBe("unreadable");
  });
});

describe("closeClaimRefundedInLedger", () => {
  let refunded: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatchAlert.mockResolvedValue({});
    refunded = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
  });
  afterEach(() => jest.restoreAllMocks());

  it("closes a claim whose refund rows exist", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("closed");

    expect(refunded).toHaveBeenCalledWith("claim-row-7", expect.any(String));
    expect(mockLogError).not.toHaveBeenCalled();
    expect(mockDispatchAlert).not.toHaveBeenCalled();
  });

  // The row's error text is what the sweep's alert points an operator at.
  it("writes a note that says the claim is minted when it is, not 'closed without minting'", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await closeClaimRefundedInLedger(CLAIM, true);

    const [, note] = refunded.mock.calls[0] ?? [];
    expect(note).toMatch(/minted/);
    expect(note).not.toMatch(/without minting/);
  });

  // The surplus is the user's to keep or an operator's to recover: not "your coins were returned".
  it("calls it a double, not unclosed, when a minted claim's row could not be closed", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });
    refunded.mockResolvedValue("failed");

    await expect(closeClaimRefundedInLedger(CLAIM, true)).resolves.toBe("double");

    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("AND is minted"),
      expect.objectContaining({ claimRowId: "claim-row-7", mintedOnchain: true }),
    );
  });

  // A claim closed here leaves `pending`, so the sweep never sees it, and the wallet check samples 20
  // wallets an hour: the alert is the only thing that reaches an operator in time.
  it("raises an operator alert that names the claim when it is minted AND refunded", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await closeClaimRefundedInLedger(CLAIM, true);

    expect(mockDispatchAlert).toHaveBeenCalledTimes(1);
    expect(mockDispatchAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        component: "chain-claim-double:claim-row-7",
        previous: "OK",
        current: "INCIDENT",
        severity: "error",
        message: expect.stringContaining("claim-row-7"),
      }),
    );
  });

  it("still answers double when the alert cannot be sent", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });
    mockDispatchAlert.mockRejectedValue(new Error("slack and email are down"));

    await expect(closeClaimRefundedInLedger(CLAIM, true)).resolves.toBe("double");

    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("alert"), expect.anything());
  });

  // The alert service sends to Slack and email at most once an hour per component. A second claim paid
  // twice inside that hour is still an incident: it is its own component, so it is still sent.
  it("gives each claim its own alert, so one cannot hide another inside the cooldown", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await closeClaimRefundedInLedger(CLAIM, true);
    await closeClaimRefundedInLedger({ ...CLAIM, id: "claim-row-8" }, true);

    const components = mockDispatchAlert.mock.calls.map(([alert]) => (typeof alert === "object" && alert !== null && "component" in alert ? alert.component : undefined));
    expect(components).toEqual(["chain-claim-double:claim-row-7", "chain-claim-double:claim-row-8"]);
  });

  // Slack's fetch has no timeout of its own: an alert that never answers must not hold the user's request
  // (the row is already closed) or the sweep's 60 s.
  describe("when the alert never answers", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      mockDispatchAlert.mockReturnValue(new Promise(() => undefined));
    });
    afterEach(() => jest.useRealTimers());

    it("stops waiting at the deadline, and still answers double", async () => {
      mockExecuteQuery.mockResolvedValue({ rows: [{}] });
      let answer: string | undefined;
      const pending = closeClaimRefundedInLedger(CLAIM, true).then((result) => {
        answer = result;
      });

      await jest.advanceTimersByTimeAsync(ALERT_DEADLINE_MS - 1_000);
      expect(answer).toBeUndefined();
      await jest.advanceTimersByTimeAsync(2_000);
      await pending;

      expect(answer).toBe("double");
      expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("alert"), expect.anything());
    });

    it("waits for far less than the route can run", () => {
      const route = readFileSync(join(process.cwd(), "src/app/api/economy/claim-onchain/route.ts"), "utf8");
      const limit = Number(/export const maxDuration = (\d+)/.exec(route)?.[1]);

      expect(ALERT_DEADLINE_MS).toBeLessThan((limit * 1000) / 4);
    });
  });

  it("closes the row before it raises the alert, so a slow alert cannot hold the claim open", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await closeClaimRefundedInLedger(CLAIM, true);

    expect(refunded.mock.invocationCallOrder[0]).toBeLessThan(mockDispatchAlert.mock.invocationCallOrder[0] ?? -Infinity);
  });

  it("calls it a double, and raises an error, when such a claim is also minted on-chain", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });

    await expect(closeClaimRefundedInLedger(CLAIM, true)).resolves.toBe("double");

    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("AND is minted"),
      expect.objectContaining({ claimRowId: "claim-row-7", mintedOnchain: true, rowAlreadyMinted: false }),
    );
  });

  it("calls it a double when the claim's row already says minted, whatever the chain read said", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });
    refunded.mockResolvedValue("conflict");

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("double");

    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("AND is minted"),
      expect.objectContaining({ rowAlreadyMinted: true }),
    );
    expect(mockDispatchAlert).toHaveBeenCalledTimes(1);
  });

  it("says the row is unclosed, not closed, when it could not be closed", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });
    refunded.mockResolvedValue("failed");

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("unclosed");
  });

  it("treats a claim that was already closed as refunded as closed", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{}] });
    refunded.mockResolvedValue("already");

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("closed");
  });

  it("leaves a claim with no refund rows alone", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("none");

    expect(refunded).not.toHaveBeenCalled();
  });

  it("reports an unreadable ledger without closing anything", async () => {
    mockExecuteQuery.mockRejectedValue(new Error("ledger down"));

    await expect(closeClaimRefundedInLedger(CLAIM, false)).resolves.toBe("unreadable");

    expect(refunded).not.toHaveBeenCalled();
  });
});

describe("recordClaimMinted", () => {
  let minted: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatchAlert.mockResolvedValue({});
    minted = jest.spyOn(esmsOnchainClaimService, "markMinted").mockResolvedValue("closed");
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["keeps the row's hash", [], ["claim-row-7"]],
    ["sets a hash", ["0xtx"], ["claim-row-7", "0xtx"]],
    ["clears the hash", [null], ["claim-row-7", null]],
  ])("%s", async (_case, given, passed) => {
    await expect(recordClaimMinted(CLAIM, ...given)).resolves.toBe("closed");

    expect(minted).toHaveBeenCalledWith(...passed);
    expect(mockLogError).not.toHaveBeenCalled();
    expect(mockDispatchAlert).not.toHaveBeenCalled();
  });

  it("raises an error and an alert, and still reports the conflict, for a claim that was already refunded", async () => {
    minted.mockResolvedValue("conflict");

    await expect(recordClaimMinted(CLAIM)).resolves.toBe("conflict");

    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("was refunded is minted"),
      expect.objectContaining({ claimRowId: "claim-row-7", userId: "user-7" }),
    );
    expect(mockDispatchAlert).toHaveBeenCalledWith(
      expect.objectContaining({ component: "chain-claim-double:claim-row-7", message: expect.stringContaining("claim-row-7") }),
    );
  });
});

describe("settleRevertedClaim", () => {
  let minted: jest.SpyInstance;
  let refunded: jest.SpyInstance;
  let noted: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatchAlert.mockResolvedValue({});
    mockReadEsmsClaimed.mockResolvedValue(false);
    mockCreditDetailed.mockResolvedValue({ status: "credited", balances: null, written: 2, requested: 2 });
    minted = jest.spyOn(esmsOnchainClaimService, "markMinted").mockResolvedValue("closed");
    refunded = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
    noted = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
  });
  afterEach(() => jest.restoreAllMocks());

  it("reads the claim as of the reverting block", async () => {
    await settleRevertedClaim(CLAIM, 99n);

    expect(mockReadEsmsClaimed).toHaveBeenCalledWith("0xclaim7", 99n);
  });

  it("does not refund when the chain cannot be read", async () => {
    mockReadEsmsClaimed.mockRejectedValue(new Error("header not found"));

    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("pending");

    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-7", expect.any(String));
  });

  it("does not refund a claim that is minted", async () => {
    mockReadEsmsClaimed.mockResolvedValue(true);

    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("minted");

    expect(mockCreditDetailed).not.toHaveBeenCalled();
    // Not our reverted transaction's hash: it is cleared from the row.
    expect(minted).toHaveBeenCalledWith("claim-row-7", null);
  });

  it("credits the stored amounts once under the claim's refund key, then closes the claim", async () => {
    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("refunded");

    expect(mockCreditDetailed).toHaveBeenCalledWith(
      "user-7",
      [
        { tokenType: "Spirit", amount: 2 },
        { tokenType: "Essence", amount: 0 },
        { tokenType: "Matter", amount: 0.5 },
        { tokenType: "Substance", amount: 0 },
      ],
      "onchain_claim_refund",
      { sourceId: "claim-row-7", description: expect.any(String), idempotencyKey: "onchain_claim_refund:claim-row-7" },
    );
    expect(refunded).toHaveBeenCalledTimes(1);
    expect(refunded.mock.invocationCallOrder[0]).toBeGreaterThan(mockCreditDetailed.mock.invocationCallOrder[0] ?? Infinity);
  });

  it("keeps the claim open when the credit is not confirmed, saying nothing about the cause", async () => {
    mockCreditDetailed.mockResolvedValue({ status: "failed", code: "57P01", constraint: null, message: "terminating connection" });

    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("refund_unconfirmed");

    expect(refunded).not.toHaveBeenCalled();
    const [, note] = noted.mock.calls[0] ?? [];
    expect(note).not.toContain("terminating connection");
  });

  it("still reports the refund when only closing the row failed", async () => {
    refunded.mockResolvedValue("failed");

    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("refunded");
  });

  it("raises an error when the claim turns out to be minted while its refund was being credited", async () => {
    refunded.mockResolvedValue("conflict");

    await expect(settleRevertedClaim(CLAIM, 99n)).resolves.toBe("refunded");

    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("refunded"),
      expect.objectContaining({ claimRowId: "claim-row-7" }),
    );
    expect(mockDispatchAlert).toHaveBeenCalledWith(
      expect.objectContaining({ component: "chain-claim-double:claim-row-7", message: expect.stringContaining("claim-row-7") }),
    );
  });
});

describe("the right to send a claim", () => {
  it("is not taken when the database cannot say whether it is free", async () => {
    mockExecuteQuery.mockRejectedValue(new Error("connection lost"));

    await expect(esmsOnchainClaimService.acquireSendSlot("claim-row-7", CLAIM.walletAddress)).resolves.toBe(false);
  });

  // A request can live as long as the route's `maxDuration`. The right to send is held for
  // longer than that, so no second request can send (and so cannot make a refund unsafe)
  // while the first is still deciding.
  it("is held for longer than the claim route can run", () => {
    const route = readFileSync(join(process.cwd(), "src/app/api/economy/claim-onchain/route.ts"), "utf8");
    const limit = /export const maxDuration = (\d+)/.exec(route)?.[1];

    expect(limit).toBeDefined();
    expect(CLAIM_SEND_LEASE_SECONDS).toBeGreaterThan(Number(limit));
  });
});
