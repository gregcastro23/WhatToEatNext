/**
 * @jest-environment node
 *
 * POST /api/recipes/mint — a refund that did not land is not a refund.
 *
 * The mint debits ESMS first and credits it back when no token results.
 * `creditMultipleTokens` answers null when that credit failed, and neither the
 * response nor the page's message may then say the ESMS came back.
 */
import { NextRequest } from "next/server";
import { mintRecipe, mintResultMessage } from "@/lib/recipe-nft/mintClient";

const COST = { spirit: 5, essence: 5, matter: 5, substance: 5 };
const NOTHING = { spirit: 0, essence: 0, matter: 0, substance: 0 };

const mockCredit = jest.fn();
const mockMintOnChain = jest.fn();
const mockRecordMint = jest.fn();
const mockFindByContentHash = jest.fn();
const mockIsPublicBase = jest.fn();
const mockLogError = jest.fn();

jest.mock("@/lib/hooks/runAfterResponse", () => ({ runAfterResponse: jest.fn() }));
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: jest.fn(async () => ({ mode: "auth", userId: "user-1" })),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: mockLogError, warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/economy/swapRates", () => ({ tryGetCurrentSwapRates: () => null }));
jest.mock("@/lib/privy/server", () => ({ getPrivyWallet: jest.fn(async () => null) }));
jest.mock("@/lib/recipe-nft/contract", () => ({ recipeNftEnabled: () => true }));
jest.mock("@/lib/recipe-nft/cost", () => ({ baseMintCost: () => COST }));
jest.mock("@/lib/recipe-nft/fingerprint", () => ({
  computeRecipeFingerprint: () => ({ aSharp: 20, engineVersion: "test", aggregationMode: "test" }),
}));
jest.mock("@/lib/recipe-nft/content", () => ({
  computeCommitments: () => ({ contentHash: "0xabc" }),
  buildMetadata: () => ({ attributes: [] }),
  buildRecipeNftContent: () => ({}),
}));
jest.mock("@/lib/recipe-nft/image", () => ({ generateRecipeImage: jest.fn(async () => null) }));
jest.mock("@/lib/recipe-nft/mintableRecipe", () => ({
  parseRecipeForMint: () => ({ ok: true, complete: true, recipe: { id: "recipe-1", title: "Soup" } }),
}));
jest.mock("@/lib/recipe-nft/minter", () => ({
  defaultRecipient: () => "0x0000000000000000000000000000000000000001",
  mintRecipeOnChain: mockMintOnChain,
}));
jest.mock("@/utils/urlUtils", () => ({
  getSelfBaseUrl: () => "https://alchm.kitchen",
  isPublicCommitmentBase: mockIsPublicBase,
}));
jest.mock("@/services/recipeNftMintService", () => ({
  mintRefundKey: (transactionGroupId: string) => `mint_refund:${transactionGroupId}`,
  recipeNftMintService: {
    findByContentHash: mockFindByContentHash,
    findByDebit: jest.fn(async () => ({ found: "none" })),
    recordMint: mockRecordMint,
    discardUnsent: jest.fn(async () => true),
    markMinted: jest.fn(async () => true),
    markMinting: jest.fn(async () => true),
  },
}));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { getUserById: jest.fn(async () => null) },
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    purchaseShopItem: jest.fn(async () => ({
      success: true,
      transactionGroupId: "debit-1",
      balances: NOTHING,
      autoSwap: null,
    })),
    creditMultipleTokens: mockCredit,
  },
}));

let POST: (req: NextRequest) => Promise<Response>;

const mint = (): Promise<Response> =>
  POST(
    new NextRequest("https://alchm.kitchen/api/recipes/mint", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ recipe: { title: "Soup" } }),
    }),
  );

/**
 * Each way the route can debit and then have nothing to show for it, and nothing queued for the
 * reconcile job: no row exists. (A failed chain call leaves a row, which the job settles from the
 * ledger: see recipeMintRecordFirst.test.ts.)
 */
const FAILURES: Array<[string, number, () => void]> = [
  ["the mint cannot be recorded", 500, () => mockRecordMint.mockResolvedValue(null)],
  [
    "another mint of the same recipe wins the race",
    409,
    () => {
      mockRecordMint.mockResolvedValue(null);
      mockFindByContentHash
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: "mint-2", status: "minted" });
    },
  ],
];

beforeAll(async () => {
  ({ POST } = await import("@/app/api/recipes/mint/route"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockIsPublicBase.mockReturnValue(true);
  mockMintOnChain.mockResolvedValue({ status: "pending_chain" });
  mockRecordMint.mockResolvedValue({ id: "mint-1" });
  mockFindByContentHash.mockReset().mockResolvedValue(null);
});

describe.each(FAILURES)("recipe mint refund when %s", (_case, status, fail) => {
  it("reports no refund, and logs it for repair, when the credit fails", async () => {
    fail();
    mockCredit.mockResolvedValue(null);

    const res = await mint();

    expect(res.status).toBe(status);
    await expect(res.json()).resolves.toMatchObject({
      refunded: false,
      netRefund: 0,
      refundAmounts: NOTHING,
      refundReference: { idempotencyKey: "mint_refund:debit-1" },
    });
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("refund not confirmed"),
      expect.objectContaining({ userId: "user-1", transactionGroupId: "debit-1", owed: COST }),
    );
  });

  it("reports the refund when the credit lands", async () => {
    fail();
    mockCredit.mockResolvedValue(NOTHING);

    const res = await mint();

    expect(res.status).toBe(status);
    await expect(res.json()).resolves.toMatchObject({
      refunded: true,
      netRefund: 20,
      refundAmounts: COST,
    });
    expect(mockCredit).toHaveBeenCalledWith(
      "user-1",
      [
        { tokenType: "Spirit", amount: 5 },
        { tokenType: "Essence", amount: 5 },
        { tokenType: "Matter", amount: 5 },
        { tokenType: "Substance", amount: 5 },
      ],
      "mint_refund",
      expect.objectContaining({ sourceId: "debit-1", idempotencyKey: "mint_refund:debit-1" }),
    );
  });
});

describe("recipe mint message", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it.each([409, 500, 503])("does not say the ESMS came back after a failed refund (%i)", (httpStatus) => {
    const message = mintResultMessage({ ok: false, httpStatus, refunded: false });

    expect(message).toMatch(/couldn't confirm your ESMS were returned/);
    expect(message).not.toMatch(/weren't spent/);
  });

  // A request the platform ends after the debit leaves a queued mint, and the browser sees only a 502 or 504.
  it.each([502, 504])("does not say the ESMS were not spent when the platform ended the request (%i)", (httpStatus) => {
    const message = mintResultMessage({ ok: false, httpStatus });

    expect(message).not.toMatch(/weren't spent/);
    expect(message).toMatch(/couldn't confirm/);
  });

  it("says a recipe registered to someone else cannot be minted, rather than inviting a retry", () => {
    const message = mintResultMessage({ ok: false, httpStatus: 500, refunded: true, reason: "already-registered" });

    expect(message).toMatch(/already registered/);
    expect(message).toMatch(/returned/);
    expect(message).not.toMatch(/try again/i);
  });

  it("does not say the ESMS were returned for that recipe when the refund is not confirmed", () => {
    const message = mintResultMessage({ ok: false, httpStatus: 500, refunded: false, reason: "already-registered" });

    expect(message).toMatch(/couldn't confirm your ESMS were returned/);
  });

  it("reads the reason from the response", async () => {
    globalThis.fetch = jest.fn(
      async () =>
        new Response(JSON.stringify({ error: "mint_failed", reason: "already-registered", refunded: true }), { status: 500 }),
    );

    await expect(mintRecipe({})).resolves.toMatchObject({ ok: false, refunded: true, reason: "already-registered" });
  });

  it("tells a user whose recipe is queued that it can take up to an hour", () => {
    expect(mintResultMessage({ ok: false, httpStatus: 409, status: "minting" })).toMatch(/up to an hour/);
  });

  // The 409 answers for a row of ANY status. A mint that is queued or on its way is not "already minted".
  it("says a recipe whose mint is minted has been minted", () => {
    expect(mintResultMessage({ ok: false, httpStatus: 409, status: "minted" })).toMatch(/already been minted/);
  });

  it.each(["pending_chain", "minting"] as const)("does not say a recipe has been minted when its mint is %s", (status) => {
    const message = mintResultMessage({ ok: false, httpStatus: 409, status });

    expect(message).not.toMatch(/already been minted/);
    expect(message).toMatch(/already in progress/);
  });

  it("does not call a mint that did not finish in progress, or minted", () => {
    const message = mintResultMessage({ ok: false, httpStatus: 409, status: "failed" });

    expect(message).not.toMatch(/already been minted|already in progress/);
    expect(message).toMatch(/contact support/i);
  });

  it("keeps the usual 409 message when the answer carries no status", () => {
    expect(mintResultMessage({ ok: false, httpStatus: 409 })).toMatch(/already been minted/);
  });

  it("says a sent mint is on its way, not that it was merely recorded", () => {
    expect(mintResultMessage({ ok: true, httpStatus: 200, status: "minting" })).toMatch(/on its way/);
  });

  it("keeps the usual message when the refund landed", () => {
    expect(mintResultMessage({ ok: false, httpStatus: 500, refunded: true })).toMatch(
      /weren't spent/,
    );
  });

  // Only an explicit `refunded: false` says the refund is unconfirmed.
  it.each([0, 401, 402, 503])("does not mention a refund without the flag (%i)", (httpStatus) => {
    expect(mintResultMessage({ ok: false, httpStatus })).not.toMatch(/refund|returned/);
  });

  it("reads the refund flag from the response", async () => {
    globalThis.fetch = jest.fn(
      async () =>
        new Response(JSON.stringify({ error: "mint_failed", refunded: false }), { status: 500 }),
    );

    await expect(mintRecipe({})).resolves.toMatchObject({ ok: false, refunded: false });
  });
});
