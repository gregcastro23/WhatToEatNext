/**
 * @jest-environment node
 *
 * The claim sweep never mints a claim whose refund is already in the ledger, and
 * never sends a claim that another worker is already sending.
 */
import { settleStaleClaims } from "@/services/chainReconcileService";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

type LedgerReading = "recorded" | "missing" | "unreadable";

const ledger: { debit: LedgerReading; refund: LedgerReading } = { debit: "recorded", refund: "missing" };
let claimedOnchain = false;
let minterReady = true;
/** The wallet the user has linked now: a string, none, or a lookup that fails. */
let currentWallet: string | null | Error = null;

const mockExecuteQuery = jest.fn();
const mockLogError = jest.fn();
const mockDispatchAlert = jest.fn();
const mockCreditDetailed = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: { creditMultipleTokensDetailed: (...args: unknown[]) => mockCreditDetailed(...args) },
}));
jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsOnchainConfigured: () => true,
  esmsPublicClient: () => ({ waitForTransactionReceipt: () => Promise.reject(new Error("no receipt yet")) }),
  readEsmsClaimed: () => Promise.resolve(claimedOnchain),
}));
const mockMintEsmsClaim = jest.fn();
const mockPreflightEsmsClaimMint = jest.fn();
jest.mock("@/lib/esms-chain/minter", () => ({
  mintEsmsClaim: (opts: unknown) => mockMintEsmsClaim(opts),
  minterConfigured: () => minterReady,
  preflightEsmsClaimMint: (opts: unknown) => mockPreflightEsmsClaimMint(opts),
}));
jest.mock("@/lib/recipe-nft/contract", () => ({ recipeNftEnabled: () => false }));
jest.mock("@/lib/recipe-nft/minter", () => ({ defaultRecipient: () => "", mintRecipeOnChain: jest.fn() }));

const CLAIM: EsmsOnchainClaim = {
  id: "claim-row-9",
  userId: "user-9",
  walletAddress: "0x1111111111111111111111111111111111111111",
  claimId: "0xclaim9",
  targetChain: "eip155:84532",
  amounts: { spirit: 1, essence: 0, matter: 0, substance: 0 },
  status: "pending",
  txHash: null,
  error: null,
  transactionGroupId: null,
  createdAt: "2026-11-24T00:00:00Z",
};

function rowsFor(reading: LedgerReading): { rows: unknown[] } {
  if (reading === "unreadable") throw new Error("ledger down");
  return { rows: reading === "recorded" ? [{}] : [] };
}

describe("settleStaleClaims and refunds", () => {
  let refunded: jest.SpyInstance;
  let minted: jest.SpyInstance;
  let noted: jest.SpyInstance;
  let slot: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    ledger.debit = "recorded";
    ledger.refund = "missing";
    claimedOnchain = false;
    minterReady = true;
    // The user's linked wallet is the claim's, so a claim that is re-sent is sent.
    currentWallet = CLAIM.walletAddress;
    mockDispatchAlert.mockResolvedValue({});
    mockMintEsmsClaim.mockResolvedValue("0xtx");
    mockPreflightEsmsClaimMint.mockResolvedValue({ ok: true, minterAddress: "0x1111111111111111111111111111111111111111", custody: "privy" });
    mockExecuteQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("amount < 0")) return rowsFor(ledger.debit);
      if (sql.includes("amount > 0")) return rowsFor(ledger.refund);
      if (sql.includes("FROM users")) {
        if (currentWallet instanceof Error) throw currentWallet;
        return { rows: currentWallet === null ? [] : [{ wallet_address: currentWallet }] };
      }
      return { rows: [] };
    });
    jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
    jest.spyOn(esmsOnchainClaimService, "listStalePending").mockResolvedValue([CLAIM]);
    jest.spyOn(esmsOnchainClaimService, "recordTxHash").mockResolvedValue();
    refunded = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
    minted = jest.spyOn(esmsOnchainClaimService, "markMinted").mockResolvedValue("closed");
    noted = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
    slot = jest.spyOn(esmsOnchainClaimService, "acquireSendSlot").mockResolvedValue(true);
  });

  afterEach(() => jest.restoreAllMocks());

  it("closes a claim whose refund is in the ledger instead of minting it", async () => {
    ledger.refund = "recorded";

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(refunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(minted).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ scanned: 1, reconciled: 1, retried: 0, failures: 0 });
  });

  // Nothing else samples every wallet, so the sweep's failure count is what raises the alert.
  it("counts a claim that is minted on-chain but already refunded as a failure, and does not record it as minted", async () => {
    ledger.refund = "recorded";
    claimedOnchain = true;

    const summary = await settleStaleClaims("eip155:84532");

    expect(minted).not.toHaveBeenCalled();
    expect(refunded).toHaveBeenCalledTimes(1);
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("AND is minted"), expect.anything());
    expect(mockDispatchAlert).toHaveBeenCalledWith(expect.objectContaining({ component: "chain-claim-double:claim-row-9" }));
    expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
  });

  // The sweep's own alert carries counts, not claims: a double has to be named by its own alert.
  it("counts a minted claim whose refund is in the ledger as a failure even when its row could not be closed", async () => {
    ledger.refund = "recorded";
    claimedOnchain = true;
    refunded.mockResolvedValue("failed");

    const summary = await settleStaleClaims("eip155:84532");

    expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("AND is minted"), expect.anything());
  });

  // Closing a claim writes nothing on-chain, so it needs neither a minter nor a wallet.
  describe("closing a claim needs neither the minter nor the user's wallet", () => {
    it("closes a claim whose refund is in the ledger when the minter is not configured", async () => {
      ledger.refund = "recorded";
      minterReady = false;

      const summary = await settleStaleClaims("eip155:84532");

      expect(refunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
      expect(summary).toMatchObject({ reconciled: 1, failures: 0 });
    });

    it("closes a claim whose refund is in the ledger when the user's wallet cannot be read", async () => {
      ledger.refund = "recorded";
      currentWallet = new Error("users table unreadable");

      const summary = await settleStaleClaims("eip155:84532");

      expect(refunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
      expect(summary).toMatchObject({ reconciled: 1, failures: 0 });
      expect(noted).not.toHaveBeenCalled();
    });

    it("closes a never-debited claim when the minter is not configured and the wallet cannot be read", async () => {
      ledger.debit = "missing";
      minterReady = false;
      currentWallet = new Error("users table unreadable");

      const summary = await settleStaleClaims("eip155:84532");

      expect(refunded).toHaveBeenCalledWith("claim-row-9", expect.any(String));
      expect(summary).toMatchObject({ reconciled: 1, failures: 0 });
    });

    it("records a claim minted on-chain when the minter is not configured", async () => {
      claimedOnchain = true;
      minterReady = false;

      const summary = await settleStaleClaims("eip155:84532");

      expect(minted).toHaveBeenCalledWith("claim-row-9");
      expect(summary).toMatchObject({ reconciled: 1, failures: 0 });
    });

    it("counts a failure, and sends nothing, when the minter is not configured and the mint is still owed", async () => {
      minterReady = false;

      const summary = await settleStaleClaims("eip155:84532");

      expect(mockMintEsmsClaim).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ retried: 0, failures: 1 });
    });
  });

  it("counts a refunded claim whose row could not be closed as a failure, to try again next run", async () => {
    ledger.refund = "recorded";
    refunded.mockResolvedValue("failed");

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
  });

  it.each(["conflict", "failed"] as const)(
    "counts a claim minted on-chain that could not be recorded as minted (%s) as a failure",
    async (outcome) => {
      claimedOnchain = true;
      minted.mockResolvedValue(outcome);

      const summary = await settleStaleClaims("eip155:84532");

      expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
    },
  );

  it("holds a claim whose refund cannot be read, and sends nothing", async () => {
    ledger.refund = "unreadable";

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(refunded).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(summary).toMatchObject({ retried: 0, failures: 1 });
  });

  it("leaves a claim alone while another worker holds the right to send it", async () => {
    slot.mockResolvedValue(false);

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ scanned: 1, retried: 0, failures: 0 });
  });

  it("holds the right to send before it sends", async () => {
    const summary = await settleStaleClaims("eip155:84532");

    expect(slot).toHaveBeenCalledWith("claim-row-9", CLAIM.walletAddress);
    expect(slot.mock.invocationCallOrder[0]).toBeLessThan(mockMintEsmsClaim.mock.invocationCallOrder[0] ?? -Infinity);
    expect(summary).toMatchObject({ retried: 1, failures: 0 });
  });

  it("still records a claim minted on-chain that was never refunded", async () => {
    claimedOnchain = true;

    const summary = await settleStaleClaims("eip155:84532");

    expect(minted).toHaveBeenCalledWith("claim-row-9");
    expect(slot).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ reconciled: 1, retried: 0 });
  });
});

describe("settleStaleClaims and the wallet a claim is minted to", () => {
  let noted: jest.SpyInstance;
  let slot: jest.SpyInstance;
  let unlinkedSlot: jest.SpyInstance;
  let refunded: jest.SpyInstance;
  let listStale: jest.SpyInstance;

  const recentCreatedAt = (): string => new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    jest.clearAllMocks();
    ledger.debit = "recorded";
    ledger.refund = "missing";
    claimedOnchain = false;
    minterReady = true;
    currentWallet = null;
    mockDispatchAlert.mockResolvedValue({});
    mockCreditDetailed.mockResolvedValue({ status: "credited", balances: null, written: 1, requested: 1 });
    mockMintEsmsClaim.mockResolvedValue("0xtx");
    mockPreflightEsmsClaimMint.mockResolvedValue({ ok: true, minterAddress: "0x1111111111111111111111111111111111111111", custody: "privy" });
    mockExecuteQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("amount < 0")) return rowsFor(ledger.debit);
      if (sql.includes("amount > 0")) return rowsFor(ledger.refund);
      if (sql.includes("FROM users")) {
        if (currentWallet instanceof Error) throw currentWallet;
        return { rows: currentWallet === null ? [] : [{ wallet_address: currentWallet }] };
      }
      return { rows: [] };
    });
    jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
    listStale = jest.spyOn(esmsOnchainClaimService, "listStalePending").mockResolvedValue([
      { ...CLAIM, createdAt: recentCreatedAt() },
    ]);
    jest.spyOn(esmsOnchainClaimService, "recordTxHash").mockResolvedValue();
    refunded = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
    noted = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
    slot = jest.spyOn(esmsOnchainClaimService, "acquireSendSlot").mockResolvedValue(true);
    unlinkedSlot = jest.spyOn(esmsOnchainClaimService, "acquireUnlinkedRefundSlot").mockResolvedValue(true);
  });
  afterEach(() => jest.restoreAllMocks());

  const sentTo = (): unknown => {
    const [input] = mockMintEsmsClaim.mock.calls[0] ?? [];
    return typeof input === "object" && input !== null && "to" in input ? input.to : undefined;
  };

  // The route mints to the user's current wallet, so the sweep must too: whichever transaction mines
  // first decides where the soulbound coins land.
  it("sends to the user's current wallet, as the route does, and has the claim record that wallet", async () => {
    currentWallet = "0x2222222222222222222222222222222222222222";

    await settleStaleClaims("eip155:84532");

    expect(sentTo()).toBe("0x2222222222222222222222222222222222222222");
    expect(slot).toHaveBeenCalledWith("claim-row-9", "0x2222222222222222222222222222222222222222");
  });

  // The route answers `no_wallet` and sends nothing for a user with no linked wallet. The soulbound
  // coins must not go to the wallet the user has just unlinked: they may no longer hold it, and the
  // wallet check no longer audits it. The claim waits within the 14-day grace period, then auto-refunds.
  it("holds the claim within grace, and sends nothing, when the user has no linked wallet now", async () => {
    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", expect.stringMatching(/wallet/i));
    expect(summary).toMatchObject({ scanned: 1, retried: 0, held: 1, expired: 0, failures: 0 });
  });

  it("holds the claim within grace when the user's stored wallet is not an address", async () => {
    currentWallet = "not-an-address";

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ retried: 0, held: 1, expired: 0, failures: 0 });
  });

  it("holds the claim within grace when the user's wallet is now on another network's format", async () => {
    currentWallet = "So11111111111111111111111111111111111111112";

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ retried: 0, held: 1, expired: 0, failures: 0 });
  });

  it("auto-refunds an unsent claim past 14 days with no linked wallet, even when minter is not configured", async () => {
    minterReady = false;
    listStale.mockResolvedValue([CLAIM]);

    const summary = await settleStaleClaims("eip155:84532");

    expect(unlinkedSlot).toHaveBeenCalledWith("claim-row-9", "user-9", 14);
    expect(mockCreditDetailed).toHaveBeenCalledWith(
      "user-9",
      expect.any(Array),
      "onchain_claim_refund",
      expect.objectContaining({ idempotencyKey: "onchain_claim_refund:claim-row-9" }),
    );
    expect(refunded).toHaveBeenCalledWith("claim-row-9", expect.stringContaining("14 days"));
    expect(summary).toMatchObject({ scanned: 1, reconciled: 1, retried: 0, held: 0, expired: 1, failures: 0 });
  });

  it("fails without auto-refunding an unlinked claim past 14 days that has a prior tx_hash", async () => {
    listStale.mockResolvedValue([{ ...CLAIM, txHash: "0xprior" }]);

    const summary = await settleStaleClaims("eip155:84532");

    expect(unlinkedSlot).not.toHaveBeenCalled();
    expect(mockCreditDetailed).not.toHaveBeenCalled();
    expect(refunded).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ scanned: 1, reconciled: 0, expired: 0, failures: 1 });
    expect(summary.firstError).toContain("0xprior");
  });

  it("sends nothing, and counts a failure, when the wallet lookup fails", async () => {
    currentWallet = new Error("users table unreadable");

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(summary).toMatchObject({ retried: 0, failures: 1 });
  });

  it("records preflight failure and firstError without acquiring send slot or minting", async () => {
    currentWallet = "0x2222222222222222222222222222222222222222";
    mockPreflightEsmsClaimMint.mockResolvedValue({
      ok: false,
      code: "missing_minter_role",
      reason: "Active privy minter 0xabc lacks MINTER_ROLE on 0x124E",
      minterAddress: "0x0000000000000000000000000000000000000abc",
      custody: "privy",
    });

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", "reconcile: Active privy minter 0xabc lacks MINTER_ROLE on 0x124E");
    expect(summary).toMatchObject({
      scanned: 1,
      retried: 0,
      failures: 1,
      firstError: "Active privy minter 0xabc lacks MINTER_ROLE on 0x124E",
    });
  });
});
