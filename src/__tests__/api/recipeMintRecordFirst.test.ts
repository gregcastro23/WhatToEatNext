/**
 * @jest-environment node
 *
 * POST /api/recipes/mint — the debit is recorded before anything slow happens.
 *
 * The mint takes ESMS, then talks to the chain. A request the platform ends part-way
 * must leave something behind that the reconcile job can finish, and a transaction that
 * was sent, or may have been, must never be refunded: the NFT may still mint, and the
 * user would hold both.
 */
import { NextRequest } from "next/server";
import { MintWireResponseSchema } from "@/lib/validation/recipeResponseSchemas";

const COST = { spirit: 5, essence: 5, matter: 5, substance: 5 };
const NOTHING = { spirit: 0, essence: 0, matter: 0, substance: 0 };

const mockCredit = jest.fn();
const mockPurchase = jest.fn();
const mockMintOnChain = jest.fn();
const mockRecordMint = jest.fn();
const mockMarkMinted = jest.fn();
const mockMarkMinting = jest.fn();
const mockDiscardUnsent = jest.fn();
const mockIsPublicBase = jest.fn();
const mockFindByContentHash = jest.fn();
const mockFindByDebit = jest.fn();
const mockGenerateImage = jest.fn();
const mockLogError = jest.fn();
const mockGetUserById = jest.fn();
const mockGetPrivyWallet = jest.fn();
const afterCallbacks: Array<() => unknown> = [];

jest.mock("@/lib/hooks/runAfterResponse", () => ({
  runAfterResponse: (_label: string, task: () => unknown) => {
    afterCallbacks.push(task);
  },
}));
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: jest.fn(async () => ({ mode: "auth", userId: "user-1" })),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/economy/swapRates", () => ({ tryGetCurrentSwapRates: () => null }));
jest.mock("@/lib/privy/server", () => ({ getPrivyWallet: (...args: unknown[]) => mockGetPrivyWallet(...args) }));
jest.mock("@/lib/recipe-nft/contract", () => ({ recipeNftEnabled: () => true }));
jest.mock("@/lib/recipe-nft/cost", () => ({ baseMintCost: () => COST }));
jest.mock("@/lib/recipe-nft/fingerprint", () => ({
  computeRecipeFingerprint: () => ({ aSharp: 20, engineVersion: "test", aggregationMode: "test", elemental: {} }),
}));
jest.mock("@/lib/recipe-nft/content", () => ({
  computeCommitments: () => ({ contentHash: "0xabc" }),
  buildMetadata: () => ({ attributes: [] }),
  buildRecipeNftContent: () => ({}),
}));
jest.mock("@/lib/recipe-nft/image", () => ({
  generateRecipeImage: (...args: unknown[]) => mockGenerateImage(...args),
}));
jest.mock("@/lib/recipe-nft/mintableRecipe", () => ({
  parseRecipeForMint: () => ({
    ok: true,
    complete: true,
    recipe: { id: "recipe-1", title: "Soup", short_description: "Warm", cuisine: "French" },
  }),
}));
jest.mock("@/lib/recipe-nft/minter", () => ({
  defaultRecipient: () => "0x0000000000000000000000000000000000000001",
  mintRecipeOnChain: (...args: unknown[]) => mockMintOnChain(...args),
}));
jest.mock("@/utils/urlUtils", () => ({
  getSelfBaseUrl: () => "https://alchm.kitchen",
  isPublicCommitmentBase: (...args: unknown[]) => mockIsPublicBase(...args),
}));
jest.mock("@/services/recipeNftMintService", () => ({
  mintRefundKey: (transactionGroupId: string) => `mint_refund:${transactionGroupId}`,
  recipeNftMintService: {
    findByContentHash: (...args: unknown[]) => mockFindByContentHash(...args),
    findByDebit: (...args: unknown[]) => mockFindByDebit(...args),
    recordMint: (...args: unknown[]) => mockRecordMint(...args),
    markMinted: (...args: unknown[]) => mockMarkMinted(...args),
    markMinting: (...args: unknown[]) => mockMarkMinting(...args),
    discardUnsent: (...args: unknown[]) => mockDiscardUnsent(...args),
  },
}));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { getUserById: (...args: unknown[]) => mockGetUserById(...args) },
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    purchaseShopItem: (...args: unknown[]) => mockPurchase(...args),
    creditMultipleTokens: (...args: unknown[]) => mockCredit(...args),
  },
}));

import * as route from "@/app/api/recipes/mint/route";

const mint = (): Promise<Response> =>
  route.POST(
    new NextRequest("https://alchm.kitchen/api/recipes/mint", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ recipe: { title: "Soup" } }),
    }),
  );

beforeEach(() => {
  jest.clearAllMocks();
  afterCallbacks.length = 0;
  mockPurchase.mockResolvedValue({ success: true, transactionGroupId: "debit-1", balances: NOTHING, autoSwap: null });
  mockFindByContentHash.mockResolvedValue(null);
  mockFindByDebit.mockResolvedValue({ found: "none" });
  mockGetUserById.mockResolvedValue(null);
  mockGetPrivyWallet.mockResolvedValue(null);
  mockRecordMint.mockResolvedValue({ id: "mint-1" });
  mockMarkMinted.mockResolvedValue(true);
  mockMarkMinting.mockResolvedValue(true);
  mockDiscardUnsent.mockResolvedValue(true);
  mockIsPublicBase.mockReturnValue(true);
  mockCredit.mockResolvedValue(NOTHING);
  mockGenerateImage.mockResolvedValue("https://assets.alchm.kitchen/recipes/nft/recipe-1.png");
  mockMintOnChain.mockResolvedValue({ status: "minted", chain: "Base Sepolia", txHash: "0xtx", tokenId: "7" });
});

describe("the time the request is given", () => {
  // vercel.json limits API functions to 15 s; a route's own export raises it.
  it("is 60 seconds, enough for a debit, a record and a chain confirmation", () => {
    expect(route.maxDuration).toBe(60);
  });
});

describe("the order of the work", () => {
  it("records the mint right after the debit, before anything slow", async () => {
    await mint();

    expect(mockRecordMint).toHaveBeenCalledTimes(1);
    expect(mockPurchase.mock.invocationCallOrder[0]).toBeLessThan(mockRecordMint.mock.invocationCallOrder[0] ?? -Infinity);
    expect(mockRecordMint.mock.invocationCallOrder[0]).toBeLessThan(mockMintOnChain.mock.invocationCallOrder[0] ?? -Infinity);
    expect(mockRecordMint).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        transactionGroupId: "debit-1",
        chainResult: expect.objectContaining({ status: "pending_chain" }),
        imageUrl: null,
      }),
    );
  });

  it("does not wait for the picture: it is made after the response", async () => {
    const res = await mint();

    expect(res.status).toBe(200);
    expect(mockGenerateImage).not.toHaveBeenCalled();
    expect(afterCallbacks).toHaveLength(1);

    await afterCallbacks[0]?.();

    expect(mockGenerateImage).toHaveBeenCalledWith(expect.objectContaining({ id: "recipe-1", title: "Soup" }));
  });
});

describe("who the token is minted to", () => {
  const RIGHTS_HOLDER = "0x0000000000000000000000000000000000000001";
  // The EIP-55 sample address with one letter's case flipped: valid, but not its checksum casing.
  const STORED = "0x52908400098527886e0F7030069857D2E4169EE7";
  const LIVE = "0x00000000000000000000000000000000000000bb";

  const recipientOfTheMint = (): unknown => {
    const [input] = mockMintOnChain.mock.calls[0] ?? [];
    return typeof input === "object" && input !== null && "recipient" in input ? input.recipient : undefined;
  };

  it("is the rights holder when the user has no wallet", async () => {
    await mint();

    expect(recipientOfTheMint()).toBe(RIGHTS_HOLDER);
  });

  it("is the wallet stored for the user, whatever its letter case", async () => {
    mockGetUserById.mockResolvedValue({ walletAddress: STORED, privyDid: "did:privy:1" });

    await mint();

    expect(recipientOfTheMint()).toBe(STORED);
    expect(mockGetPrivyWallet).not.toHaveBeenCalled();
  });

  it("is the user's live Privy wallet when none is stored", async () => {
    mockGetUserById.mockResolvedValue({ walletAddress: null, privyDid: "did:privy:1" });
    mockGetPrivyWallet.mockResolvedValue(LIVE);

    await mint();

    expect(recipientOfTheMint()).toBe(LIVE);
  });

  it.each([["a stored", "0x1234"], ["a live", "not an address"]])(
    "ignores %s value that is not an address",
    async (which, bad) => {
      mockGetUserById.mockResolvedValue({ walletAddress: which === "a stored" ? bad : null, privyDid: "did:privy:1" });
      mockGetPrivyWallet.mockResolvedValue(bad);

      await mint();

      expect(recipientOfTheMint()).toBe(RIGHTS_HOLDER);
    },
  );
});

describe("when the chain answers", () => {
  it("marks the row minted, and refunds nothing, when the mint is confirmed", async () => {
    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, mintId: "mint-1", status: "minted", pending: false });
    expect(mockMarkMinted).toHaveBeenCalledWith("mint-1", { chain: "Base Sepolia", txHash: "0xtx", tokenId: "7" });
    expect(mockCredit).not.toHaveBeenCalled();
  });

  it("keeps a sent but unconfirmed mint, and never refunds it", async () => {
    mockMintOnChain.mockResolvedValue({ status: "minting", chain: "Base Sepolia", txHash: "0xtx", reason: "receipt-unconfirmed" });

    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, mintId: "mint-1", status: "minting", txHash: "0xtx" });
    expect(mockMarkMinting).toHaveBeenCalledWith("mint-1", { chain: "Base Sepolia", txHash: "0xtx" });
    expect(mockCredit).not.toHaveBeenCalled();
    expect(mockDiscardUnsent).not.toHaveBeenCalled();
  });

  it("treats a throw from the chain code as unconfirmed, never as a reason to refund", async () => {
    mockMintOnChain.mockRejectedValue(new Error("socket hang up"));

    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, status: "minting" });
    expect(mockCredit).not.toHaveBeenCalled();
    expect(mockDiscardUnsent).not.toHaveBeenCalled();
    expect(mockMarkMinting).toHaveBeenCalledWith("mint-1", {});
  });

  it("leaves the row for the job when the protocol is not wired", async () => {
    mockMintOnChain.mockResolvedValue({ status: "pending_chain", reason: "addresses-missing" });

    const res = await mint();

    expect(await res.json()).toMatchObject({ success: true, status: "pending_chain", pending: true });
    expect(mockMarkMinted).not.toHaveBeenCalled();
    expect(mockMarkMinting).not.toHaveBeenCalled();
    expect(mockCredit).not.toHaveBeenCalled();
  });

  it("still answers success when the confirmed mint cannot be written to its row", async () => {
    mockMarkMinted.mockResolvedValue(false);

    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, status: "minted" });
    // The job finds the token in the registry and settles the row.
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("needs reconciliation"),
      expect.objectContaining({ mintId: "mint-1", txHash: "0xtx" }),
    );
  });
});

describe("when nothing was sent", () => {
  beforeEach(() => mockMintOnChain.mockResolvedValue({ status: "failed", reason: "not-sent" }));

  it("refunds, then frees the recipe for another try", async () => {
    const res = await mint();

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: "mint_failed", reason: "not-sent", refunded: true });
    expect(mockCredit).toHaveBeenCalledTimes(1);
    expect(mockDiscardUnsent).toHaveBeenCalledWith("mint-1");
    expect(mockDiscardUnsent.mock.invocationCallOrder[0]).toBeGreaterThan(mockCredit.mock.invocationCallOrder[0] ?? Infinity);
  });

  it("still answers that it was refunded when the row cannot be removed: the job removes it", async () => {
    mockDiscardUnsent.mockResolvedValue(false);

    const res = await mint();

    expect(await res.json()).toMatchObject({ error: "mint_failed", refunded: true });
    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("the job removes it"), expect.anything());
  });

  // Answering "failed, contact support" would invite a manual refund of a mint the job then completes.
  it("queues the mint for the job, and answers so, when the refund is not confirmed", async () => {
    mockCredit.mockResolvedValue(null);

    const res = await mint();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ success: true, mintId: "mint-1", status: "minting", pending: false, reason: "queued-for-retry" });
    expect(body.refunded).toBeUndefined();
    expect(mockDiscardUnsent).not.toHaveBeenCalled();
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("the row stays queued"),
      expect.objectContaining({ mintId: "mint-1", transactionGroupId: "debit-1" }),
    );
  });
});

// The token is not this request's: the content was registered before it. The job finishes queued
// rows with `adoptRegistered`, which would take that token as the user's mint.
describe("when the content is registered to someone else", () => {
  beforeEach(() => mockMintOnChain.mockResolvedValue({ status: "failed", reason: "already-registered" }));

  it("refunds, then removes the row", async () => {
    const res = await mint();

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: "mint_failed", reason: "already-registered", refunded: true });
    expect(mockDiscardUnsent).toHaveBeenCalledWith("mint-1");
  });

  // Both writes fail together on a database fault. The row then survives, the refund is not in the ledger,
  // and the job would settle the row with the other token: an operator has to be told so, and how.
  it("tells an operator to remove the row and refund by hand when neither the refund nor the removal landed", async () => {
    mockCredit.mockResolvedValue(null);
    mockDiscardUnsent.mockResolvedValue(false);

    const res = await mint();

    expect(await res.json()).toMatchObject({ error: "mint_failed", reason: "already-registered", refunded: false });
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("remove the row"),
      expect.objectContaining({ userId: "user-1", mintId: "mint-1", transactionGroupId: "debit-1" }),
    );
    expect(mockLogError).not.toHaveBeenCalledWith(expect.stringContaining("the job removes it"), expect.anything());
  });

  it("still says the job removes the row when the refund landed and only the removal failed", async () => {
    mockDiscardUnsent.mockResolvedValue(false);

    await mint();

    expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("the job removes it"), expect.anything());
    expect(mockLogError).not.toHaveBeenCalledWith(expect.stringContaining("remove the row"), expect.anything());
  });

  it("removes the row even when the refund is not confirmed, and says the refund is owed", async () => {
    mockCredit.mockResolvedValue(null);

    const res = await mint();
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toMatchObject({
      error: "mint_failed",
      reason: "already-registered",
      refunded: false,
      netRefund: 0,
      refundReference: { debitTransactionGroupId: "debit-1" },
    });
    // Nothing queued: the job would settle this row with a token that is not the user's.
    expect(mockDiscardUnsent).toHaveBeenCalledWith("mint-1");
    expect(body.status).toBeUndefined();
  });
});

// Only content registered to someone else is removed past an unconfirmed refund: for any other reason
// the job mints the row, unless it finds the refund in the ledger.
describe("when the chain refused the mint for a reason the job can retry", () => {
  it.each(["not-sent", "node-refused", "tx-reverted"])("queues a mint that failed as %s when the refund is not confirmed", async (reason) => {
    mockMintOnChain.mockResolvedValue({ status: "failed", reason });
    mockCredit.mockResolvedValue(null);

    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, status: "minting", reason: "queued-for-retry" });
    expect(mockDiscardUnsent).not.toHaveBeenCalled();
  });
});

describe("when a transaction was sent and reverted", () => {
  beforeEach(() => mockMintOnChain.mockResolvedValue({ status: "failed", reason: "tx-reverted", txHash: "0xdead", chain: "Base Sepolia" }));

  // The row never held the hash, and it is removed: this is the only trace of the gas that was spent.
  it("logs the reverted transaction's hash with the mint, before the row is removed", async () => {
    const res = await mint();

    expect(await res.json()).toMatchObject({ error: "mint_failed", reason: "tx-reverted", refunded: true });
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("reverted"),
      expect.objectContaining({ userId: "user-1", mintId: "mint-1", txHash: "0xdead" }),
    );
  });

  it("does not log a hash for a failure that sent nothing", async () => {
    mockMintOnChain.mockResolvedValue({ status: "failed", reason: "not-sent" });

    await mint();

    expect(mockLogError).not.toHaveBeenCalledWith(expect.stringContaining("reverted"), expect.anything());
  });
});

describe("when the site has no public URL", () => {
  it("refuses before taking any ESMS, so there is nothing to refund", async () => {
    mockIsPublicBase.mockReturnValue(false);

    const res = await mint();

    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: "mint_unavailable" });
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(mockRecordMint).not.toHaveBeenCalled();
    expect(mockCredit).not.toHaveBeenCalled();
  });
});

describe("the answer the browser reads", () => {
  // The browser parses the body with MintWireResponseSchema; a body it rejects reads as a network error.
  it.each([
    ["minted", { status: "minted", chain: "Base Sepolia", txHash: "0xtx", tokenId: "7" }],
    ["minting", { status: "minting", chain: "Base Sepolia", txHash: "0xtx", reason: "receipt-unconfirmed" }],
    ["pending_chain", { status: "pending_chain", reason: "addresses-missing" }],
  ])("is accepted by the response check when the mint is %s", async (_status, result) => {
    mockMintOnChain.mockResolvedValue(result);

    const body: unknown = await (await mint()).json();

    expect(MintWireResponseSchema.safeParse(body).success).toBe(true);
    expect(body).not.toHaveProperty("imageUrl");
  });

  it("is accepted when the mint was queued after an unconfirmed refund", async () => {
    mockMintOnChain.mockResolvedValue({ status: "failed", reason: "not-sent" });
    mockCredit.mockResolvedValue(null);

    const body: unknown = await (await mint()).json();

    expect(MintWireResponseSchema.safeParse(body).success).toBe(true);
  });
});

describe("when the record's reply is lost", () => {
  beforeEach(() => mockRecordMint.mockResolvedValue(null));

  it("carries on with the row the lost reply left for this debit, instead of refunding it", async () => {
    mockFindByDebit.mockResolvedValue({ found: "row", id: "mint-7" });

    const res = await mint();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, mintId: "mint-7", status: "minted" });
    expect(mockFindByDebit).toHaveBeenCalledWith("debit-1");
    expect(mockCredit).not.toHaveBeenCalled();
    expect(mockMarkMinted).toHaveBeenCalledWith("mint-7", expect.anything());
  });

  it("does not refund when it cannot tell whether the mint was recorded", async () => {
    mockFindByDebit.mockResolvedValue({ found: "unreadable" });

    const res = await mint();

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: "mint_record_failed", refunded: false, netRefund: 0 });
    expect(mockCredit).not.toHaveBeenCalled();
    expect(mockMintOnChain).not.toHaveBeenCalled();
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("needs reconciliation"),
      expect.objectContaining({ transactionGroupId: "debit-1" }),
    );
  });
});

describe("when the mint cannot be recorded", () => {
  it("refunds without sending anything", async () => {
    mockRecordMint.mockResolvedValue(null);

    const res = await mint();

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: "mint_record_failed", refunded: true });
    expect(mockMintOnChain).not.toHaveBeenCalled();
  });

  it("answers already minted when a concurrent mint of the same recipe won", async () => {
    mockRecordMint.mockResolvedValue(null);
    mockFindByContentHash.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "mint-2", status: "minted" });

    const res = await mint();

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: "already_minted", mintId: "mint-2", refunded: true });
    expect(mockMintOnChain).not.toHaveBeenCalled();
  });
});
