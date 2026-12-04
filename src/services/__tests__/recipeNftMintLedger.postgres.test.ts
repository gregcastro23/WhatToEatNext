/**
 * @jest-environment node
 *
 * The recipe-mint ledger's SQL over real PostgreSQL, in a disposable schema: a mint is
 * recorded before it is sent, moves from `pending_chain` to `minting` to `minted` only
 * forwards, is discarded only while nothing was sent for it, and the hourly job picks up
 * exactly the rows no live request can still be working on.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { PENDING_MINT_MIN_AGE_MINUTES, backfillPendingNfts } from "@/services/chainReconcileService";
import {
  mintRefundKey,
  recipeNftMintService,
  type MintOutcomeFields,
  type RecordMintInput,
} from "@/services/recipeNftMintService";
import { tokenEconomy } from "@/services/TokenEconomyService";

const mockExecute = jest.fn();
const mockTransaction = jest.fn();
const mockMintOnChain = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecute(...args),
  withTransaction: (...args: unknown[]) => mockTransaction(...args),
}));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (...args: unknown[]) => mockExecute(...args),
  withTransaction: (...args: unknown[]) => mockTransaction(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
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

const databaseUrl = process.env.RECIPE_MINT_LEDGER_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("RECIPE_MINT_LEDGER_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/(?:phase45_test|cosmic_refund_test)(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("The recipe mint ledger proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

const hash = (byte: string): `0x${string}` => `0x${byte.repeat(32)}`;

/** A mint outcome with only the given fields set, as the service takes it. */
const fields = (given: Partial<MintOutcomeFields> = {}): MintOutcomeFields => ({
  chain: undefined,
  tokenId: undefined,
  txHash: undefined,
  ...given,
});

/** The content hash of the mint a recorded call to the chain was asked for. */
function contentHashOf(call: unknown[]): unknown {
  const [input] = call;
  if (typeof input !== "object" || input === null || !("commitments" in input)) return undefined;
  const { commitments } = input;
  return typeof commitments === "object" && commitments !== null && "contentHash" in commitments
    ? commitments.contentHash
    : undefined;
}

suite("the recipe mint ledger on disposable PostgreSQL", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  let client: Client | undefined;
  let schema = "";

  function db(): Client {
    if (!client) throw new Error("Disposable database is not initialized");
    return client;
  }

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    process.env.DATABASE_URL = connectionString;
    schema = `recipe_mint_${randomUUID().replaceAll("-", "")}`;
    client = new Client({ connectionString, ssl: false });
    await client.connect();
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}", public`);

    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await client.query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await client.query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    for (const migration of [
      "17-token-economy-schema.sql",
      "73-daily-yield-once-per-day.sql",
      "53-add-wallet-address.sql",
      "55-recipe-nft-mint-schema.sql",
      "57-recipe-nft-content-envelope.sql",
    ]) {
      await client.query(await readFile(join(init, migration), "utf8"));
    }
    const isolation = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = $1 AND c.oid IN (to_regclass('users'), to_regclass('recipe_nft_mints'))`,
      [schema],
    );
    expect(isolation.rows).toEqual([{ count: 2 }]);
    mockExecute.mockImplementation(async (sql: string, params?: unknown[]) => db().query(sql, params));
    mockTransaction.mockImplementation(async (work: (client: Client) => Promise<unknown>) => {
      await db().query("BEGIN");
      try {
        const result = await work(db());
        await db().query("COMMIT");
        return result;
      } catch (error) {
        await db().query("ROLLBACK");
        throw error;
      }
    });
  });

  afterAll(async () => {
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDatabaseUrl;
    if (!client) return;
    try {
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await client.end();
    }
  });

  async function newUser(): Promise<string> {
    const inserted = await db().query<{ id: string }>(
      "INSERT INTO users (email, password_hash) VALUES ($1, 'test-only') RETURNING id",
      [`${randomUUID()}@example.test`],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new Error("User not created");
    return id;
  }

  /** A mint recorded before it is sent, as the route records it. */
  async function recorded(
    options: { ageMinutes?: number; byte?: string; debit?: string } = {},
  ): Promise<{ id: string; contentHash: string; userId: string }> {
    // Unique per mint: a short random hash collided across the many mints one run records.
    const contentHash: `0x${string}` = options.byte ? hash(options.byte) : `0x${randomUUID().replaceAll("-", "")}${randomUUID().replaceAll("-", "")}`;
    const userId = await newUser();
    const input: RecordMintInput = {
      userId,
      recipeId: "recipe-1",
      title: "Soup",
      provenance: { creator: "user", source: "generated", parentRecipeId: null, createdAt: new Date().toISOString() },
      commitments: { contentHash, computationHash: hash("bb"), ingredientCatalogRoot: hash("cc") },
      engineVersion: 1,
      aggregationMode: "test",
      aSharp: 20,
      cost: { spirit: 5, essence: 5, matter: 5, substance: 5 },
      transactionGroupId: options.debit ?? null,
      chainResult: { status: "pending_chain", reason: "recorded-before-send" },
      imageUrl: null,
    };
    const record = await recipeNftMintService.recordMint(input);
    if (!record) throw new Error("Mint not recorded");
    if (options.ageMinutes !== undefined) {
      await db().query("UPDATE recipe_nft_mints SET created_at = now() - make_interval(mins => $2) WHERE id = $1", [
        record.id,
        options.ageMinutes,
      ]);
    }
    return { id: record.id, contentHash, userId };
  }

  async function rowOf(id: string): Promise<{ status: string; tx_hash: string | null; token_id: string | null; chain: string | null }> {
    const row = await db().query<{ status: string; tx_hash: string | null; token_id: string | null; chain: string | null }>(
      "SELECT status, tx_hash, token_id, chain FROM recipe_nft_mints WHERE id = $1",
      [id],
    );
    const found = row.rows[0];
    if (!found) throw new Error("Row not found");
    return found;
  }

  describe("finding the mint recorded for a debit", () => {
    it("finds the row, which is how a lost reply is recognised", async () => {
      const debit = randomUUID();
      const mint = await recorded({ debit });

      await expect(recipeNftMintService.findByDebit(debit)).resolves.toEqual({ found: "row", id: mint.id });
    });

    it("says none for a debit nothing was recorded for", async () => {
      await expect(recipeNftMintService.findByDebit(randomUUID())).resolves.toEqual({ found: "none" });
    });

    it("says unreadable, not none, when the lookup fails", async () => {
      await expect(recipeNftMintService.findByDebit("not-a-uuid")).resolves.toEqual({ found: "unreadable" });
    });
  });

  describe("marking a mint", () => {
    it("moves a pending mint to minting with its hash, then to minted with its token", async () => {
      const mint = await recorded();

      await expect(recipeNftMintService.markMinting(mint.id, fields({ chain: "Base Sepolia", txHash: "0xtx" }))).resolves.toBe(true);
      expect(await rowOf(mint.id)).toMatchObject({ status: "minting", tx_hash: "0xtx", chain: "Base Sepolia" });

      await expect(recipeNftMintService.markMinted(mint.id, fields({ tokenId: "7" }))).resolves.toBe(true);
      expect(await rowOf(mint.id)).toMatchObject({ status: "minted", tx_hash: "0xtx", token_id: "7", chain: "Base Sepolia" });
    });

    it("moves a pending mint straight to minted", async () => {
      const mint = await recorded();

      await expect(recipeNftMintService.markMinted(mint.id, fields({ chain: "Base Sepolia", tokenId: "8", txHash: "0xtx" }))).resolves.toBe(true);

      expect(await rowOf(mint.id)).toMatchObject({ status: "minted", token_id: "8" });
    });

    it("never moves a minted mint back to minting", async () => {
      const mint = await recorded();
      await recipeNftMintService.markMinted(mint.id, fields({ tokenId: "9" }));

      await expect(recipeNftMintService.markMinting(mint.id, fields({ txHash: "0xlate" }))).resolves.toBe(false);

      expect(await rowOf(mint.id)).toMatchObject({ status: "minted", tx_hash: null });
    });

    it("never rewrites the token of a mint that is already minted", async () => {
      const mint = await recorded();
      await recipeNftMintService.markMinted(mint.id, fields({ tokenId: "5", txHash: "0xfirst" }));

      await expect(recipeNftMintService.markMinted(mint.id, fields({ tokenId: "6", txHash: "0xsecond" }))).resolves.toBe(false);

      expect(await rowOf(mint.id)).toMatchObject({ status: "minted", token_id: "5", tx_hash: "0xfirst" });
    });

    it("says false for a mint that does not exist", async () => {
      await expect(recipeNftMintService.markMinted(randomUUID(), { chain: undefined, tokenId: undefined, txHash: undefined })).resolves.toBe(false);
      await expect(recipeNftMintService.markMinting(randomUUID(), { chain: undefined, txHash: undefined })).resolves.toBe(false);
    });
  });

  describe("discarding a mint nothing was sent for", () => {
    it("removes a pending mint nothing was sent for, which frees its content for another mint", async () => {
      const mint = await recorded({ byte: "d1" });

      await expect(recipeNftMintService.discardUnsent(mint.id)).resolves.toBe(true);

      await expect(recipeNftMintService.findByContentHash(mint.contentHash)).resolves.toBeNull();
      await expect(recorded({ byte: "d1" })).resolves.toMatchObject({ contentHash: mint.contentHash });
    });

    it.each([
      ["minting", async (id: string) => recipeNftMintService.markMinting(id, fields({ txHash: "0xtx" }))],
      ["minted", async (id: string) => recipeNftMintService.markMinted(id, fields({ tokenId: "1" }))],
    ])("keeps a mint that is already %s", async (_status, advance) => {
      const mint = await recorded();
      await advance(mint.id);

      await expect(recipeNftMintService.discardUnsent(mint.id)).resolves.toBe(false);

      await expect(recipeNftMintService.findByContentHash(mint.contentHash)).resolves.not.toBeNull();
    });

    it("keeps a pending mint that already has a transaction hash: once a transaction may exist, the row is its only record", async () => {
      const mint = await recorded();
      await db().query("UPDATE recipe_nft_mints SET tx_hash = '0xtx' WHERE id = $1", [mint.id]);

      await expect(recipeNftMintService.discardUnsent(mint.id)).resolves.toBe(false);

      await expect(recipeNftMintService.findByContentHash(mint.contentHash)).resolves.not.toBeNull();
    });
  });

  describe("a mint's refund in the ledger", () => {
    const credit = (userId: string, group: string) =>
      tokenEconomy.creditMultipleTokensDetailed(
        userId,
        [
          { tokenType: "Spirit", amount: 5 },
          { tokenType: "Essence", amount: 0 },
          { tokenType: "Matter", amount: 5 },
          { tokenType: "Substance", amount: 5 },
        ],
        "mint_refund",
        { sourceId: group, description: "test refund", idempotencyKey: mintRefundKey(group) },
      );

    it("is found once the real credit service has written it, and not before", async () => {
      const group = randomUUID();
      const mint = await recorded({ debit: group });
      await expect(recipeNftMintService.readRefund(mint.userId, group)).resolves.toBe("missing");

      await expect(credit(mint.userId, group)).resolves.toMatchObject({ status: "credited" });

      await expect(recipeNftMintService.readRefund(mint.userId, group)).resolves.toBe("recorded");
    });

    it("is not confused with another debit's refund", async () => {
      const refunded = await recorded({ debit: randomUUID() });
      await credit(refunded.userId, randomUUID());

      await expect(recipeNftMintService.readRefund(refunded.userId, randomUUID())).resolves.toBe("missing");
    });

    it("is not confused with the same debit under another user", async () => {
      const group = randomUUID();
      const mint = await recorded({ debit: group });
      await credit(mint.userId, group);

      await expect(recipeNftMintService.readRefund(await newUser(), group)).resolves.toBe("missing");
    });

    it("says unreadable, not missing, when the lookup fails", async () => {
      await expect(recipeNftMintService.readRefund("not-a-uuid", randomUUID())).resolves.toBe("unreadable");
    });
  });

  describe("the hourly job's worklist", () => {
    it("takes pending and minting rows older than the minimum age, and nothing else", async () => {
      await db().query("DELETE FROM recipe_nft_mints");
      const old = PENDING_MINT_MIN_AGE_MINUTES + 10;
      const oldPending = await recorded({ ageMinutes: old + 5 });
      const oldMinting = await recorded({ ageMinutes: old });
      await recipeNftMintService.markMinting(oldMinting.id, fields({ txHash: "0xtx" }));
      const oldMinted = await recorded({ ageMinutes: old });
      await recipeNftMintService.markMinted(oldMinted.id, fields({ tokenId: "3" }));
      await recorded({ ageMinutes: 1 });
      mockMintOnChain.mockResolvedValue({ status: "pending_chain", reason: "test" });

      const summary = await backfillPendingNfts(10);

      expect(summary.scanned).toBe(2);
      expect(mockMintOnChain.mock.calls.map(contentHashOf).sort()).toEqual([oldPending.contentHash, oldMinting.contentHash].sort());
    });

    it("takes no more rows than it is given", async () => {
      await db().query("DELETE FROM recipe_nft_mints");
      for (let n = 0; n < 4; n += 1) await recorded({ ageMinutes: PENDING_MINT_MIN_AGE_MINUTES + 10 });
      mockMintOnChain.mockResolvedValue({ status: "pending_chain", reason: "test" });

      await expect(backfillPendingNfts(2)).resolves.toMatchObject({ scanned: 2 });
    });

    it("settles a row from what the chain says", async () => {
      await db().query("DELETE FROM recipe_nft_mints");
      const mint = await recorded({ ageMinutes: PENDING_MINT_MIN_AGE_MINUTES + 10 });
      mockMintOnChain.mockResolvedValue({ status: "minted", chain: "Base Sepolia", tokenId: "12" });

      const summary = await backfillPendingNfts(10);

      expect(summary).toMatchObject({ scanned: 1, minted: 1, failures: 0 });
      expect(await rowOf(mint.id)).toMatchObject({ status: "minted", token_id: "12" });
    });

    // The refund credit commits before the row is removed, and a request can end between the two.
    it("removes a row whose refund is in the ledger instead of minting it", async () => {
      await db().query("DELETE FROM recipe_nft_mints");
      const group = randomUUID();
      const mint = await recorded({ ageMinutes: PENDING_MINT_MIN_AGE_MINUTES + 10, debit: group });
      await tokenEconomy.creditMultipleTokensDetailed(mint.userId, [{ tokenType: "Spirit", amount: 5 }], "mint_refund", {
        sourceId: group,
        idempotencyKey: mintRefundKey(group),
      });
      mockMintOnChain.mockClear();

      const summary = await backfillPendingNfts(10);

      expect(summary).toMatchObject({ scanned: 1, minted: 0, failures: 0 });
      expect(mockMintOnChain).not.toHaveBeenCalled();
      await expect(recipeNftMintService.findByContentHash(mint.contentHash)).resolves.toBeNull();
    });

    it("leaves a refunded row that has a transaction alone, and counts it as a failure", async () => {
      await db().query("DELETE FROM recipe_nft_mints");
      const group = randomUUID();
      const mint = await recorded({ ageMinutes: PENDING_MINT_MIN_AGE_MINUTES + 10, debit: group });
      await recipeNftMintService.markMinting(mint.id, fields({ txHash: "0xtx" }));
      await tokenEconomy.creditMultipleTokensDetailed(mint.userId, [{ tokenType: "Spirit", amount: 5 }], "mint_refund", {
        sourceId: group,
        idempotencyKey: mintRefundKey(group),
      });
      mockMintOnChain.mockClear();

      const summary = await backfillPendingNfts(10);

      expect(summary).toMatchObject({ scanned: 1, failures: 1 });
      expect(mockMintOnChain).not.toHaveBeenCalled();
      expect(await rowOf(mint.id)).toMatchObject({ status: "minting", tx_hash: "0xtx" });
    });

    it.each([
      ["a full cycle (a failure, which raises the alert)", 90, 1],
      ["less than a cycle (not a failure)", 30, 0],
    ])("a mint unconfirmed for %s", async (_label, ageMinutes, failures) => {
      await db().query("DELETE FROM recipe_nft_mints");
      const mint = await recorded({ ageMinutes });
      await recipeNftMintService.markMinting(mint.id, fields({ txHash: "0xtx" }));
      mockMintOnChain.mockResolvedValue({ status: "minting", chain: "Base Sepolia", txHash: "0xtx" });

      await expect(backfillPendingNfts(10)).resolves.toMatchObject({ scanned: 1, minted: 0, failures });
    });
  });
});
