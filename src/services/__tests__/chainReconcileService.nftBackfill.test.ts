/**
 * @jest-environment node
 *
 * The hourly job finishes recipe mints the request path left open: rows still `pending_chain`, and
 * rows whose transaction was sent and never confirmed (`minting`), once a live request can no longer
 * be working on them. It never mints a row whose refund is in the ledger, and it raises the alert
 * for a mint that stays unconfirmed.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BACKFILL_RECEIPT_WAIT_MS,
  PENDING_MINT_MIN_AGE_MINUTES,
  UNCONFIRMED_MINT_ALERT_MINUTES,
  backfillPendingNfts,
} from "@/services/chainReconcileService";
import { recipeNftMintService } from "@/services/recipeNftMintService";

const mockExecuteQuery = jest.fn();
const mockMintOnChain = jest.fn();
const mockLogError = jest.fn();

jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsOnchainConfigured: () => false,
  probeEsmsContract: jest.fn(),
  readEsmsBalancesMany: jest.fn(),
  readEsmsClaimed: jest.fn(),
  readEsmsRedeemed: jest.fn(),
}));
jest.mock("@/lib/esms-chain/minter", () => ({ mintEsmsClaim: jest.fn(), minterConfigured: () => false, preflightEsmsClaimMint: jest.fn() }));
jest.mock("@/lib/recipe-nft/contract", () => ({ recipeNftEnabled: () => true }));
jest.mock("@/lib/recipe-nft/minter", () => ({
  defaultRecipient: () => "0x0000000000000000000000000000000000000001",
  mintRecipeOnChain: (...args: unknown[]) => mockMintOnChain(...args),
}));
jest.mock("@/utils/urlUtils", () => ({ getSelfBaseUrl: () => "https://alchm.kitchen" }));

const hash = (byte: string): string => `0x${byte.repeat(32)}`;
interface MintRow {
  id: string;
  user_id: string;
  status: string;
  content_hash: string;
  computation_hash: string;
  ingredient_catalog_root: string;
  engine_version: number;
  metadata_uri: string | null;
  transaction_group_id: string | null;
  tx_hash: string | null;
  stuck: boolean;
}

const ROW: MintRow = {
  id: "mint-9",
  user_id: "user-9",
  status: "pending_chain",
  content_hash: hash("aa"),
  computation_hash: hash("bb"),
  ingredient_catalog_root: hash("cc"),
  engine_version: 1,
  metadata_uri: null,
  transaction_group_id: "group-9",
  tx_hash: null,
  stuck: false,
};

/** The source of a route or job file the limits below are pinned against. */
const source = (path: string): string => readFileSync(join(process.cwd(), path), "utf8");
const exportedNumber = (text: string, name: string): number => Number(new RegExp(`export const ${name} = (\\d+)`).exec(text)?.[1]);

describe("backfillPendingNfts", () => {
  let row = ROW;
  let minted: jest.SpyInstance;
  let minting: jest.SpyInstance;
  let discarded: jest.SpyInstance;
  let refund: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    row = ROW;
    mockExecuteQuery.mockImplementation(async (sql: string) =>
      sql.includes("FROM recipe_nft_mints") ? { rows: [row] } : { rows: [{ wallet_address: null }] },
    );
    minted = jest.spyOn(recipeNftMintService, "markMinted").mockResolvedValue(true);
    minting = jest.spyOn(recipeNftMintService, "markMinting").mockResolvedValue(true);
    discarded = jest.spyOn(recipeNftMintService, "discardUnsent").mockResolvedValue(true);
    refund = jest.spyOn(recipeNftMintService, "readRefund").mockResolvedValue("missing");
  });
  afterEach(() => jest.restoreAllMocks());

  describe("which rows it takes", () => {
    it("looks at unconfirmed rows too, and only those that no live request can still be working on", async () => {
      mockMintOnChain.mockResolvedValue({ status: "pending_chain" });

      await backfillPendingNfts(3);

      const [sql, values] = mockExecuteQuery.mock.calls[0] ?? [];
      expect(sql).toContain("status IN ('pending_chain', 'minting')");
      expect(sql).toMatch(/created_at < now\(\) - make_interval\(mins => \$2\)/);
      expect(values).toEqual([3, PENDING_MINT_MIN_AGE_MINUTES, UNCONFIRMED_MINT_ALERT_MINUTES]);
    });

    // Rows that keep failing must not hold the first slots every hour and starve the rest.
    it("rotates which rows a run takes by the hour", async () => {
      mockMintOnChain.mockResolvedValue({ status: "pending_chain" });

      await backfillPendingNfts(3);

      expect(String(mockExecuteQuery.mock.calls[0]?.[0])).toContain("ORDER BY md5(id::text || to_char(now(), 'YYYY-MM-DD-HH24'))");
    });

    // A request can run for the mint route's `maxDuration`; the job leaves a row alone for longer.
    it("leaves a row alone for longer than the mint route can run", () => {
      const limit = exportedNumber(source("src/app/api/recipes/mint/route.ts"), "maxDuration");

      expect(limit).toBeGreaterThan(0);
      expect(PENDING_MINT_MIN_AGE_MINUTES * 60).toBeGreaterThan(limit);
    });

    // The cron route's `maxDuration` is shared by every row a run takes.
    it("waits for receipts for less time than the cron route can run, for every row it takes", () => {
      const cron = source("src/app/api/cron/chain-reconcile/route.ts");
      const rows = Number(/backfillPendingNfts\((\d+)\)/.exec(cron)?.[1]);

      expect(rows).toBeGreaterThan(0);
      expect(rows * BACKFILL_RECEIPT_WAIT_MS).toBeLessThan(exportedNumber(cron, "maxDuration") * 1000);
    });
  });

  describe("what it asks of the chain", () => {
    it("finishes mints of its own, within its time budget", async () => {
      mockMintOnChain.mockResolvedValue({ status: "pending_chain" });

      await backfillPendingNfts(3);

      expect(mockMintOnChain).toHaveBeenCalledWith(expect.objectContaining({ engineVersion: 1 }), {
        adoptRegistered: true,
        receiptWaitMs: BACKFILL_RECEIPT_WAIT_MS,
      });
    });
  });

  describe("what it records", () => {
    it("records a token the registry already holds, though no transaction hash is known", async () => {
      mockMintOnChain.mockResolvedValue({ status: "minted", chain: "Base Sepolia", tokenId: "7" });

      const summary = await backfillPendingNfts(3);

      expect(minted).toHaveBeenCalledWith("mint-9", { chain: "Base Sepolia", tokenId: "7", txHash: undefined });
      expect(summary).toMatchObject({ scanned: 1, minted: 1, failures: 0 });
    });

    it("records a confirmed mint with its transaction", async () => {
      mockMintOnChain.mockResolvedValue({ status: "minted", chain: "Base Sepolia", tokenId: "8", txHash: "0xtx" });

      await backfillPendingNfts(3);

      expect(minted).toHaveBeenCalledWith("mint-9", { chain: "Base Sepolia", tokenId: "8", txHash: "0xtx" });
    });

    it("counts a row it could not record as a failure, not a mint", async () => {
      mockMintOnChain.mockResolvedValue({ status: "minted", chain: "Base Sepolia", tokenId: "7" });
      minted.mockResolvedValue(false);

      await expect(backfillPendingNfts(3)).resolves.toMatchObject({ minted: 0, failures: 1 });
    });

    it("marks a sent but unconfirmed mint as minting, which is neither a mint nor a failure at first", async () => {
      mockMintOnChain.mockResolvedValue({ status: "minting", chain: "Base Sepolia", txHash: "0xtx" });

      const summary = await backfillPendingNfts(3);

      expect(minting).toHaveBeenCalledWith("mint-9", { chain: "Base Sepolia", txHash: "0xtx" });
      expect(summary).toMatchObject({ scanned: 1, minted: 0, failures: 0 });
    });

    // The job runs hourly, so a mint still unconfirmed a full cycle after it was last sent has
    // failed to settle twice: it is a failure, which raises the "Recipe NFT backfill" alert.
    it("counts a mint that stays unconfirmed for a full cycle as a failure", async () => {
      row = { ...ROW, status: "minting", tx_hash: "0xtx", stuck: true };
      mockMintOnChain.mockResolvedValue({ status: "minting", chain: "Base Sepolia", txHash: "0xtx" });

      await expect(backfillPendingNfts(3)).resolves.toMatchObject({ failures: 1 });
    });

    it("does not count a row first sent now as stuck, however old it is", async () => {
      row = { ...ROW, status: "pending_chain", stuck: true };
      mockMintOnChain.mockResolvedValue({ status: "minting", chain: "Base Sepolia", txHash: "0xtx" });

      await expect(backfillPendingNfts(3)).resolves.toMatchObject({ failures: 0 });
    });

    it.each([
      ["failed", { status: "failed", reason: "not-sent" }],
      ["pending_chain", { status: "pending_chain", reason: "addresses-missing" }],
    ])("leaves a row alone, and counts a failure, when the mint is %s", async (_status, result) => {
      mockMintOnChain.mockResolvedValue(result);

      const summary = await backfillPendingNfts(3);

      expect(minted).not.toHaveBeenCalled();
      expect(minting).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ minted: 0, failures: 1 });
    });
  });

  // The refund credit commits before the row is removed, and a request can end between the two.
  describe("a row whose refund is in the ledger", () => {
    beforeEach(() => refund.mockResolvedValue("recorded"));

    it("is removed, never minted", async () => {
      const summary = await backfillPendingNfts(3);

      expect(refund).toHaveBeenCalledWith("user-9", "group-9");
      expect(discarded).toHaveBeenCalledWith("mint-9");
      expect(mockMintOnChain).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ scanned: 1, minted: 0, failures: 0 });
    });

    it("stays, and counts a failure, when it cannot be removed", async () => {
      discarded.mockResolvedValue(false);

      const summary = await backfillPendingNfts(3);

      expect(mockMintOnChain).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ failures: 1 });
      expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("needs an operator"), expect.objectContaining({ mintId: "mint-9" }));
    });

    it("is left for an operator when a transaction was sent for it: it may have minted AND been refunded", async () => {
      row = { ...ROW, status: "minting", tx_hash: "0xtx" };

      const summary = await backfillPendingNfts(3);

      expect(discarded).not.toHaveBeenCalled();
      expect(mockMintOnChain).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ failures: 1 });
      expect(mockLogError).toHaveBeenCalledWith(expect.stringContaining("needs an operator"), expect.objectContaining({ hasTransaction: true }));
    });
  });

  describe("a row whose refund cannot be read", () => {
    it("is not minted, and counts a failure", async () => {
      refund.mockResolvedValue("unreadable");

      const summary = await backfillPendingNfts(3);

      expect(mockMintOnChain).not.toHaveBeenCalled();
      expect(discarded).not.toHaveBeenCalled();
      expect(summary).toMatchObject({ failures: 1 });
    });
  });

  it("mints a row that has no recorded debit without looking for a refund", async () => {
    row = { ...ROW, transaction_group_id: null };
    mockMintOnChain.mockResolvedValue({ status: "pending_chain" });

    await backfillPendingNfts(3);

    expect(refund).not.toHaveBeenCalled();
    expect(mockMintOnChain).toHaveBeenCalledTimes(1);
  });
});
