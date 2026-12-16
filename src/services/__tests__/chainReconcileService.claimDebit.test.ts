/**
 * @jest-environment node
 *
 * The claim sweep mints only for claims whose debit is in the ledger.
 */
import { settleStaleClaims } from "@/services/chainReconcileService";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const mockExecuteQuery = jest.fn();
const mockLogError = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsOnchainConfigured: () => true,
  esmsPublicClient: () => ({ waitForTransactionReceipt: () => Promise.reject(new Error("no receipt yet")) }),
  readEsmsClaimed: () => Promise.resolve(false),
}));
const mockMintEsmsClaim = jest.fn();
jest.mock("@/lib/esms-chain/minter", () => ({
  mintEsmsClaim: (opts: unknown) => mockMintEsmsClaim(opts),
  minterConfigured: () => true,
  preflightEsmsClaimMint: () => Promise.resolve({ ok: true, minterAddress: "0x1111111111111111111111111111111111111111", custody: "privy" }),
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

describe("settleStaleClaims", () => {
  let closed: jest.SpyInstance;
  let noted: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockMintEsmsClaim.mockResolvedValue("0xtx");
    jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
    jest.spyOn(esmsOnchainClaimService, "listStalePending").mockResolvedValue([CLAIM]);
    jest.spyOn(esmsOnchainClaimService, "recordTxHash").mockResolvedValue();
    closed = jest.spyOn(esmsOnchainClaimService, "markRefunded").mockResolvedValue("closed");
    noted = jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
  });

  afterEach(() => jest.restoreAllMocks());

  it("closes an undebited claim without minting", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(closed).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(summary).toMatchObject({ scanned: 1, reconciled: 1, retried: 0, failures: 0 });
  });

  it("counts a never-debited claim as a failure, not as closed, when its row could not be closed", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });
    closed.mockResolvedValue("failed");

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
  });

  it("counts a never-debited claim whose row is already closed as closed", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });
    closed.mockResolvedValue("already");

    await expect(settleStaleClaims("eip155:84532")).resolves.toMatchObject({ reconciled: 1, failures: 0 });
  });

  // A claim minted with no debit is a free mint: an operator has to look at it.
  it("raises an error, and counts a failure, for a never-debited claim whose row says minted", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [] });
    closed.mockResolvedValue("conflict");

    const summary = await settleStaleClaims("eip155:84532");

    expect(summary).toMatchObject({ reconciled: 0, failures: 1 });
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("no recorded debit"),
      expect.objectContaining({ claimRowId: "claim-row-9" }),
    );
  });

  it("holds a claim whose debit cannot be read", async () => {
    mockExecuteQuery.mockRejectedValue(new Error("ledger down"));

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(noted).toHaveBeenCalledWith("claim-row-9", expect.any(String));
    expect(summary).toMatchObject({ retried: 0, failures: 1 });
  });

  it("mints a claim whose debit is recorded, asking only for that claim's debit rows", async () => {
    // The claim's debit is in the ledger, its refund is not, and the user's linked wallet is the claim's.
    mockExecuteQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM users")) return { rows: [{ wallet_address: CLAIM.walletAddress }] };
      return { rows: sql.includes("amount < 0") ? [{}] : [] };
    });
    jest.spyOn(esmsOnchainClaimService, "acquireSendSlot").mockResolvedValue(true);

    const summary = await settleStaleClaims("eip155:84532");

    expect(mockMintEsmsClaim).toHaveBeenCalledTimes(1);
    expect(summary).toMatchObject({ retried: 1, failures: 0 });
    expect(mockExecuteQuery.mock.calls.find(([sql]) => String(sql).includes("amount < 0"))?.[1]).toEqual([
      "user-9",
      ["Spirit", "Essence", "Matter", "Substance"].map((axis) => `onchain_claim:claim-row-9:${axis}`),
    ]);
  });
});
