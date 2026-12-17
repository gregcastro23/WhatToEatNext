/**
 * @jest-environment node
 *
 * Unlinked-wallet claim expiration: claims within the grace period stay held; claims past
 * 14 days without a linked wallet and without a broadcast transaction are atomically leased,
 * re-checked on-chain, credited back to the off-chain ledger, and closed as refunded.
 */
import {
  EXPIRED_UNLINKED_WALLET_DESCRIPTION,
  EXPIRED_UNLINKED_WALLET_NOTE,
  UNLINKED_WALLET_EXPIRE_DAYS,
  isPastUnlinkedGracePeriod,
  settleUnlinkedClaim,
} from "@/services/esmsClaimExpire";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const mockReadEsmsClaimed = jest.fn();
const mockCreditDetailed = jest.fn();
const mockDispatchAlert = jest.fn();
const mockLogError = jest.fn();
const mockLogInfo = jest.fn();

jest.mock("@/lib/database", () => ({
  executeQuery: jest.fn(),
}));
jest.mock("@/lib/logger", () => ({
  _logger: {
    error: (...args: unknown[]) => mockLogError(...args),
    warn: jest.fn(),
    info: (...args: unknown[]) => mockLogInfo(...args),
    debug: jest.fn(),
  },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  readEsmsClaimed: (...args: unknown[]) => mockReadEsmsClaimed(...args),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: { creditMultipleTokensDetailed: (...args: unknown[]) => mockCreditDetailed(...args) },
}));
jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

function makeClaim(overrides: Partial<EsmsOnchainClaim> = {}): EsmsOnchainClaim {
  return {
    id: "claim-expire-1",
    userId: "user-expire-1",
    walletAddress: "0x1111111111111111111111111111111111111111",
    claimId: "0xclaimexpire1",
    targetChain: "eip155:84532",
    amounts: { spirit: 2.5, essence: 0, matter: 1.25, substance: 0.5 },
    status: "pending",
    txHash: null,
    error: null,
    transactionGroupId: "grp-1",
    createdAt: new Date(Date.now() - (UNLINKED_WALLET_EXPIRE_DAYS + 1) * DAY_MS).toISOString(),
    ...overrides,
  };
}

describe("isPastUnlinkedGracePeriod", () => {
  it("distinguishes before, at, and past the 14-day threshold, and rejects invalid dates", () => {
    const now = Date.parse("2026-12-16T00:00:00Z");
    const exactCutoff = new Date(now - UNLINKED_WALLET_EXPIRE_DAYS * DAY_MS).toISOString();
    const justInside = new Date(now - UNLINKED_WALLET_EXPIRE_DAYS * DAY_MS + 1_000).toISOString();
    const pastCutoff = new Date(now - (UNLINKED_WALLET_EXPIRE_DAYS + 2) * DAY_MS).toISOString();

    expect(isPastUnlinkedGracePeriod(justInside, now)).toBe(false);
    expect(isPastUnlinkedGracePeriod(exactCutoff, now)).toBe(true);
    expect(isPastUnlinkedGracePeriod(pastCutoff, now)).toBe(true);
    expect(isPastUnlinkedGracePeriod("not-a-date", now)).toBe(false);
  });
});

describe("settleUnlinkedClaim", () => {
  let slotSpy: jest.SpyInstance;
  let refundedSpy: jest.SpyInstance;
  let mintedSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockReadEsmsClaimed.mockResolvedValue(false);
    mockCreditDetailed.mockResolvedValue({ status: "credited", balances: null, written: 3, requested: 3 });
    mockDispatchAlert.mockResolvedValue({});
    slotSpy = jest.spyOn(esmsOnchainClaimService, "acquireUnlinkedRefundSlot").mockResolvedValue(true);
    refundedSpy = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
    mintedSpy = jest.spyOn(esmsOnchainClaimService, "markMinted").mockResolvedValue("closed");
    errorSpy = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
  });

  afterEach(() => jest.restoreAllMocks());

  it("holds a claim that is still within the 14-day grace period", async () => {
    const claim = makeClaim({ createdAt: new Date(Date.now() - 3 * DAY_MS).toISOString() });

    await expect(settleUnlinkedClaim(claim)).resolves.toEqual({ status: "held" });

    expect(errorSpy).toHaveBeenCalledWith(claim.id, expect.stringMatching(/wallet/i));
    expect(slotSpy).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(refundedSpy).not.toHaveBeenCalled();
  });

  it("auto-refunds an unsent claim past 14 days and writes an expiration audit trail", async () => {
    const claim = makeClaim();

    await expect(settleUnlinkedClaim(claim)).resolves.toEqual({ status: "expired" });

    expect(slotSpy).toHaveBeenCalledWith(claim.id, claim.userId, UNLINKED_WALLET_EXPIRE_DAYS);
    expect(mockReadEsmsClaimed).toHaveBeenCalledWith(claim.claimId);
    expect(mockCreditDetailed).toHaveBeenCalledWith(
      claim.userId,
      [
        { tokenType: "Spirit", amount: 2.5 },
        { tokenType: "Essence", amount: 0 },
        { tokenType: "Matter", amount: 1.25 },
        { tokenType: "Substance", amount: 0.5 },
      ],
      "onchain_claim_refund",
      {
        sourceId: claim.id,
        description: EXPIRED_UNLINKED_WALLET_DESCRIPTION,
        idempotencyKey: `onchain_claim_refund:${claim.id}`,
      },
    );
    expect(refundedSpy).toHaveBeenCalledWith(claim.id, EXPIRED_UNLINKED_WALLET_NOTE);
    expect(mockLogInfo).toHaveBeenCalledWith(
      expect.stringContaining("Expired unlinked-wallet claim auto-refunded"),
      expect.objectContaining({ claimRowId: claim.id, userId: claim.userId, graceDays: UNLINKED_WALLET_EXPIRE_DAYS }),
    );
  });

  it("refuses to auto-refund a claim past 14 days when a mint tx_hash was already broadcast", async () => {
    const claim = makeClaim({ txHash: "0xpriorbroadcast" });

    const outcome = await settleUnlinkedClaim(claim);

    expect(outcome.status).toBe("failed");
    expect(slotSpy).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(refundedSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(claim.id, expect.stringContaining("tx_hash"));
  });

  it("skips without crediting when the atomic refund lease could not be acquired", async () => {
    slotSpy.mockResolvedValue(false);

    await expect(settleUnlinkedClaim(makeClaim())).resolves.toEqual({ status: "skipped" });

    expect(mockReadEsmsClaimed).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(refundedSpy).not.toHaveBeenCalled();
  });

  it("records as minted without refunding when the on-chain re-check finds it already claimed", async () => {
    const claim = makeClaim();
    mockReadEsmsClaimed.mockResolvedValue(true);

    await expect(settleUnlinkedClaim(claim)).resolves.toEqual({ status: "minted", recorded: "closed" });

    expect(mintedSpy).toHaveBeenCalledWith(claim.id, null);
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(refundedSpy).not.toHaveBeenCalled();
  });

  it("closes the claim when the ledger reports the refund credit was already replayed", async () => {
    mockCreditDetailed.mockResolvedValue({ status: "replayed", balances: null, written: 0, requested: 3 });

    await expect(settleUnlinkedClaim(makeClaim())).resolves.toEqual({ status: "expired" });

    expect(refundedSpy).toHaveBeenCalledWith(makeClaim().id, EXPIRED_UNLINKED_WALLET_NOTE);
  });

  it("keeps the claim open with a sanitized note when the refund credit fails", async () => {
    const claim = makeClaim();
    mockCreditDetailed.mockResolvedValue({
      status: "failed",
      code: "57P01",
      constraint: null,
      message: "terminating connection",
    });

    const outcome = await settleUnlinkedClaim(claim);

    expect(outcome.status).toBe("failed");
    expect(refundedSpy).not.toHaveBeenCalled();
    const [, note] = errorSpy.mock.calls[0] ?? [];
    expect(note).not.toContain("terminating connection");
  });

  it("dispatches a double-payout alert when markRefunded reports a minted conflict", async () => {
    const claim = makeClaim();
    refundedSpy.mockResolvedValue("conflict");

    const outcome = await settleUnlinkedClaim(claim);

    expect(outcome.status).toBe("failed");
    expect(mockDispatchAlert).toHaveBeenCalledWith(
      expect.objectContaining({ component: `chain-claim-double:${claim.id}` }),
    );
  });

  it("fails and records an error when markRefunded fails after crediting", async () => {
    const claim = makeClaim();
    refundedSpy.mockResolvedValue("failed");

    const outcome = await settleUnlinkedClaim(claim);

    expect(outcome.status).toBe("failed");
    expect(errorSpy).toHaveBeenCalledWith(claim.id, expect.stringContaining("could not be closed"));
  });
});
