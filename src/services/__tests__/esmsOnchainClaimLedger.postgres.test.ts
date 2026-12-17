/**
 * @jest-environment node
 *
 * The claim ledger's SQL over real PostgreSQL, in a disposable schema: closing a claim
 * moves it out of `pending` exactly once and never flips it between `minted` and
 * `refunded`; the right to send a claim goes to exactly one of several racing callers;
 * a refund written by the real credit service is the proof `readClaimRefund` finds; and the
 * wallet check compares each wallet with the claims minted to it, whoever holds it now.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { Client } from "pg";
import { claimRefundKey, readClaimRefund } from "@/services/esmsClaimRefund";
import {
  CLAIM_SEND_LEASE_SECONDS,
  esmsOnchainClaimService,
  type EsmsOnchainClaim,
} from "@/services/esmsOnchainClaimService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { walletInvariantsSql } from "@/services/tokenEconomyQueries";

const mockExecute = jest.fn();
const mockTransaction = jest.fn();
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

const databaseUrl = process.env.CLAIM_LEDGER_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;
const actorStore = new AsyncLocalStorage<Client>();
const WALLET = "0x1111111111111111111111111111111111111111";
const RAIL = "eip155:84532";

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("CLAIM_LEDGER_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/(?:phase45_test|cosmic_refund_test)(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("The claim ledger proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

suite("the claim ledger on disposable PostgreSQL", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  let control: Client | undefined;
  let racers: Client[] = [];
  let schema = "";

  function db(): Client {
    if (!control) throw new Error("Disposable database is not initialized");
    return control;
  }

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    // The credit service only uses a database when one is configured.
    process.env.DATABASE_URL = connectionString;
    schema = `claim_ledger_${randomUUID().replaceAll("-", "")}`;
    control = new Client({ connectionString, ssl: false });
    racers = [1, 2, 3, 4, 5].map(() => new Client({ connectionString, ssl: false }));
    await Promise.all([control, ...racers].map((client) => client.connect()));
    await control.query(`CREATE SCHEMA "${schema}"`);
    // public stays visible only for the uuid-ossp functions.
    for (const client of [control, ...racers]) await client.query(`SET search_path TO "${schema}", public`);

    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await control.query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await control.query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    for (const migration of [
      "53-add-wallet-address.sql",
      "17-token-economy-schema.sql",
      "73-daily-yield-once-per-day.sql",
      "56-esms-onchain-claims.sql",
      "81-esms-claims-target-chain.sql",
    ]) {
      await control.query(await readFile(join(init, migration), "utf8"));
    }
    const isolation = await control.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = $1 AND c.oid IN (to_regclass('users'), to_regclass('token_balances'),
          to_regclass('token_transactions'), to_regclass('esms_onchain_claims'))`,
      [schema],
    );
    expect(isolation.rows).toEqual([{ count: 4 }]);

    // Every production statement runs on the control connection, except a racing caller's own.
    mockExecute.mockImplementation(async (sql: string, params?: unknown[]) =>
      (actorStore.getStore() ?? db()).query(sql, params),
    );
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
    if (!control) return;
    await Promise.allSettled(racers.map((client) => client.end()));
    try {
      await control.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await control.end();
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

  interface NewClaim {
    ageSeconds?: number;
    /** The hash of a mint that was sent. */
    txHash?: string;
    userId?: string;
    walletAddress?: string;
    targetChain?: string;
  }

  async function newClaim(options: NewClaim = {}): Promise<EsmsOnchainClaim> {
    const claim = await esmsOnchainClaimService.createPending({
      userId: options.userId ?? (await newUser()),
      walletAddress: options.walletAddress ?? WALLET,
      amounts: { spirit: 1.5, essence: 0, matter: 2, substance: 0.25 },
      targetChain: options.targetChain ?? RAIL,
    });
    if (!claim) throw new Error("Claim not created");
    if (options.txHash !== undefined) await esmsOnchainClaimService.recordTxHash(claim.id, options.txHash);
    if (options.ageSeconds !== undefined) {
      await db().query(
        "UPDATE esms_onchain_claims SET updated_at = now() - make_interval(secs => $2::double precision) WHERE id = $1",
        [claim.id, options.ageSeconds],
      );
    }
    return claim;
  }

  async function statusOf(claim: EsmsOnchainClaim): Promise<string | undefined> {
    const row = await db().query<{ status: string }>("SELECT status FROM esms_onchain_claims WHERE id = $1", [claim.id]);
    return row.rows[0]?.status;
  }

  describe("closing a claim", () => {
    it("moves a pending claim to minted once, and treats a repeat as already done", async () => {
      const claim = await newClaim();

      await expect(esmsOnchainClaimService.markMinted(claim.id, "0xabc")).resolves.toBe("closed");
      await expect(esmsOnchainClaimService.markMinted(claim.id)).resolves.toBe("already");

      const row = await db().query<{ status: string; tx_hash: string }>(
        "SELECT status, tx_hash FROM esms_onchain_claims WHERE id = $1",
        [claim.id],
      );
      expect(row.rows[0]).toEqual({ status: "minted", tx_hash: "0xabc" });
    });

    it.each([
      ["keeps the hash on the row when none is given", undefined, "0xsent"],
      ["sets the hash it is given", "0xmint", "0xmint"],
      ["clears the hash when another sender minted the claim", null, null],
    ])("%s", async (_case, given, expected) => {
      const claim = await newClaim();
      await esmsOnchainClaimService.recordTxHash(claim.id, "0xsent");

      await expect(
        given === undefined
          ? esmsOnchainClaimService.markMinted(claim.id)
          : esmsOnchainClaimService.markMinted(claim.id, given),
      ).resolves.toBe("closed");

      const row = await db().query<{ tx_hash: string | null }>("SELECT tx_hash FROM esms_onchain_claims WHERE id = $1", [claim.id]);
      expect(row.rows[0]?.tx_hash).toBe(expected);
    });

    it("never turns a refunded claim into a minted one", async () => {
      const claim = await newClaim();
      await expect(esmsOnchainClaimService.markRefunded(claim.id, "reverted")).resolves.toBe("closed");

      await expect(esmsOnchainClaimService.markMinted(claim.id, "0xabc")).resolves.toBe("conflict");

      expect(await statusOf(claim)).toBe("refunded");
    });

    it("never turns a minted claim into a refunded one", async () => {
      const claim = await newClaim();
      await esmsOnchainClaimService.markMinted(claim.id, "0xabc");

      await expect(esmsOnchainClaimService.markRefunded(claim.id, "reverted")).resolves.toBe("conflict");

      expect(await statusOf(claim)).toBe("minted");
    });

    it("moves a pending claim to refunded once, and treats a repeat as already done", async () => {
      const claim = await newClaim();

      await expect(esmsOnchainClaimService.markRefunded(claim.id, "reverted")).resolves.toBe("closed");
      await expect(esmsOnchainClaimService.markRefunded(claim.id, "reverted")).resolves.toBe("already");
    });

    it("says it failed, not that it closed, for a claim that does not exist", async () => {
      await expect(esmsOnchainClaimService.markMinted(randomUUID())).resolves.toBe("failed");
      await expect(esmsOnchainClaimService.markRefunded(randomUUID(), "x")).resolves.toBe("failed");
    });

    it("leaves a closed claim as it was when a late sender records a hash or an error", async () => {
      const claim = await newClaim();
      await esmsOnchainClaimService.markRefunded(claim.id, "reverted");
      const closed = await db().query("SELECT status, tx_hash, error, updated_at FROM esms_onchain_claims WHERE id = $1", [claim.id]);

      await esmsOnchainClaimService.recordTxHash(claim.id, "0xlate");
      await esmsOnchainClaimService.recordError(claim.id, "late error");

      const after = await db().query("SELECT status, tx_hash, error, updated_at FROM esms_onchain_claims WHERE id = $1", [claim.id]);
      expect(after.rows).toEqual(closed.rows);
    });
  });

  describe("the sweep's worklist", () => {
    // A claim the sweep holds (its user has no wallet) is touched on every run, and stays pending: if
    // the worklist were oldest-CREATED first, 25 such claims would fill it forever.
    it("lists the claim touched least recently first, whatever its age", async () => {
      const first = await newClaim({ ageSeconds: 60 * 60 });
      const second = await newClaim({ ageSeconds: 3 * 60 * 60 });
      const third = await newClaim({ ageSeconds: 2 * 60 * 60 });
      const ours = new Set([first.id, second.id, third.id]);

      const listed = await esmsOnchainClaimService.listStalePending(30, 100, RAIL);

      expect(listed.filter((claim) => ours.has(claim.id)).map((claim) => claim.id)).toEqual([second.id, third.id, first.id]);
    });

    it("leaves out a claim touched within the minimum age", async () => {
      const fresh = await newClaim({ ageSeconds: 5 * 60 });

      const listed = await esmsOnchainClaimService.listStalePending(30, 100, RAIL);

      expect(listed.map((claim) => claim.id)).not.toContain(fresh.id);
    });

    it("lists a sent claim to confirm only between the two ages, and only when it was sent", async () => {
      const tooFresh = await newClaim({ txHash: "0xfresh", ageSeconds: 30 });
      const later = await newClaim({ txHash: "0xlater", ageSeconds: 5 * 60 });
      const earlier = await newClaim({ txHash: "0xearlier", ageSeconds: 20 * 60 });
      const resendable = await newClaim({ txHash: "0xold", ageSeconds: 40 * 60 });
      const neverSent = await newClaim({ ageSeconds: 5 * 60 });
      const otherRail = await newClaim({ txHash: "0xmainnet", ageSeconds: 5 * 60, targetChain: "eip155:8453" });
      const closed = await newClaim({ txHash: "0xclosed" });
      await esmsOnchainClaimService.markMinted(closed.id);
      await db().query("UPDATE esms_onchain_claims SET updated_at = now() - interval '5 minutes' WHERE id = $1", [closed.id]);
      const ours = new Set([tooFresh, later, earlier, resendable, neverSent, otherRail, closed].map((claim) => claim.id));

      const toConfirm = await esmsOnchainClaimService.listSentPending({ minMinutes: 1, maxMinutes: 30 }, 100, RAIL);
      const toResend = await esmsOnchainClaimService.listStalePending(30, 100, RAIL);

      expect(toConfirm.map((claim) => claim.id).filter((id) => ours.has(id))).toEqual([earlier.id, later.id]);
      expect(toResend.map((claim) => claim.id).filter((id) => ours.has(id))).toEqual([resendable.id]);
    });

    it.each([
      ["to send again", () => esmsOnchainClaimService.listStalePending(30, 25, RAIL)],
      ["to confirm", () => esmsOnchainClaimService.listSentPending({ minMinutes: 1, maxMinutes: 30 }, 25, RAIL)],
    ])("fails, and is not empty, when the claims %s cannot be read", async (_which, list) => {
      mockExecute.mockRejectedValueOnce(new Error("connection lost"));

      await expect(list()).rejects.toThrow("connection lost");
    });
  });

  describe("whether a user has a claim in flight", () => {
    it("is pending while one is, on any chain, and none once it is closed", async () => {
      const userId = await newUser();
      await expect(esmsOnchainClaimService.pendingClaimState(userId)).resolves.toBe("none");

      const claim = await newClaim({ userId, targetChain: "eip155:8453" });
      await newClaim();
      await expect(esmsOnchainClaimService.pendingClaimState(userId)).resolves.toBe("pending");

      await esmsOnchainClaimService.markMinted(claim.id, "0xabc");
      await expect(esmsOnchainClaimService.pendingClaimState(userId)).resolves.toBe("none");
    });

    it("is unreadable, not none, when the claims cannot be read", async () => {
      mockExecute.mockRejectedValueOnce(new Error("connection lost"));

      await expect(esmsOnchainClaimService.pendingClaimState(randomUUID())).resolves.toBe("unreadable");
    });
  });

  describe("the right to send a claim", () => {
    it("is not given for a claim that was touched within the lease", async () => {
      const claim = await newClaim();

      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(false);
    });

    it("is given once for a claim that has been idle past the lease, then held", async () => {
      const claim = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });

      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(true);
      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(false);
    });

    it("makes the claim record the wallet its mint goes to, and only when it is given", async () => {
      const linkedLater = "0x2222222222222222222222222222222222222222";
      const claim = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });
      const recorded = async (): Promise<string | undefined> =>
        (await db().query<{ wallet_address: string }>("SELECT wallet_address FROM esms_onchain_claims WHERE id = $1", [claim.id]))
          .rows[0]?.wallet_address;

      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, linkedLater)).resolves.toBe(true);
      expect(await recorded()).toBe(linkedLater);

      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(false);
      expect(await recorded()).toBe(linkedLater);
    });

    it("is given to exactly one of several callers asking at the same time", async () => {
      const claim = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });
      const pids = await Promise.all(
        racers.map(async (client) => (await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")).rows[0]?.pid ?? 0),
      );

      // Hold the claim row until every caller is waiting on it, so they all decide against
      // the same idle claim: only the statement's own guard can then pick one.
      await db().query("BEGIN");
      await db().query("SELECT 1 FROM esms_onchain_claims WHERE id = $1 FOR UPDATE", [claim.id]);
      const asking = Promise.all(
        racers.map((client) => actorStore.run(client, () => esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET))),
      );
      let allWaiting = false;
      try {
        for (let attempt = 0; attempt < 200 && !allWaiting; attempt += 1) {
          const blocked = await db().query<{ waiting: boolean }>(
            "SELECT bool_and(cardinality(pg_blocking_pids(pid)) > 0) AS waiting FROM unnest($1::int[]) AS pid",
            [pids],
          );
          allWaiting = blocked.rows[0]?.waiting === true;
          if (!allWaiting) await setTimeout(20);
        }
      } finally {
        await db().query("COMMIT");
      }
      const answers = await asking;

      expect(allWaiting).toBe(true);
      expect(answers.filter(Boolean)).toHaveLength(1);
    });

    it("is never given for a claim that is closed, however long ago it was touched", async () => {
      const claim = await newClaim();
      await esmsOnchainClaimService.markRefunded(claim.id, "reverted");
      // Closing touches the claim, so age it again: only its status can now refuse.
      await db().query(
        "UPDATE esms_onchain_claims SET updated_at = now() - make_interval(secs => $2::double precision) WHERE id = $1",
        [claim.id, CLAIM_SEND_LEASE_SECONDS + 5],
      );

      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(false);
    });
  });

  describe("the right to expire and refund an unlinked claim", () => {
    it("is granted once for an idle, unsent, unlinked claim >= 14 days old, and blocks send-slot races", async () => {
      const claim = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });
      await db().query(
        "UPDATE esms_onchain_claims SET created_at = now() - interval '15 days' WHERE id = $1",
        [claim.id],
      );

      await expect(esmsOnchainClaimService.acquireUnlinkedRefundSlot(claim.id, claim.userId, 14)).resolves.toBe(true);
      await expect(esmsOnchainClaimService.acquireUnlinkedRefundSlot(claim.id, claim.userId, 14)).resolves.toBe(false);
      await expect(esmsOnchainClaimService.acquireSendSlot(claim.id, WALLET)).resolves.toBe(false);
    });

    it("refuses claims within the 14-day grace period, with a linked EVM wallet, or with a broadcast tx_hash", async () => {
      const withinGrace = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });
      await expect(
        esmsOnchainClaimService.acquireUnlinkedRefundSlot(withinGrace.id, withinGrace.userId, 14),
      ).resolves.toBe(false);

      const linked = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5 });
      await db().query("UPDATE users SET wallet_address = $2 WHERE id = $1", [linked.userId, WALLET]);
      await db().query(
        "UPDATE esms_onchain_claims SET created_at = now() - interval '15 days' WHERE id = $1",
        [linked.id],
      );
      await expect(
        esmsOnchainClaimService.acquireUnlinkedRefundSlot(linked.id, linked.userId, 14),
      ).resolves.toBe(false);

      const sent = await newClaim({ ageSeconds: CLAIM_SEND_LEASE_SECONDS + 5, txHash: "0xsent" });
      await db().query(
        "UPDATE esms_onchain_claims SET created_at = now() - interval '15 days', updated_at = now() - interval '5 minutes' WHERE id = $1",
        [sent.id],
      );
      await expect(
        esmsOnchainClaimService.acquireUnlinkedRefundSlot(sent.id, sent.userId, 14),
      ).resolves.toBe(false);
    });
  });

  describe("the wallet check", () => {
    let serial = 0;
    /** A wallet no other case uses, with letters in both cases as a checksummed address has. */
    const newWallet = (): string => `0xAbCdEf${String(++serial).padStart(34, "0")}`;
    const link = async (userId: string, wallet: string | null): Promise<void> => {
      await db().query("UPDATE users SET wallet_address = $2 WHERE id = $1", [userId, wallet]);
    };
    /** The Spirit the ledger allows a wallet to hold; undefined when the wallet is not checked at all. */
    async function allowed(wallet: string): Promise<number | undefined> {
      const { sql, values } = walletInvariantsSql({ rail: RAIL, maxWallets: 100 });
      const rows = await db().query<{ wallet_address: string; spirit: string }>(sql, values);
      const row = rows.rows.find((candidate) => candidate.wallet_address === wallet);
      return row ? Number(row.spirit) : undefined;
    }
    async function mintedTo(userId: string, walletAddress: string, targetChain = RAIL): Promise<void> {
      const claim = await newClaim({ userId, walletAddress, targetChain });
      await esmsOnchainClaimService.markMinted(claim.id, "0xabc");
    }

    it("allows a wallet what was minted to it, for whoever held it then", async () => {
      const [before, now, wallet] = [await newUser(), await newUser(), newWallet()];
      await mintedTo(before, wallet);
      await mintedTo(now, wallet);
      await link(now, wallet);

      expect(await allowed(wallet)).toBe(3);
    });

    it("does not allow a wallet what was minted to its holder's earlier one", async () => {
      const [userId, earlier, current] = [await newUser(), newWallet(), newWallet()];
      await mintedTo(userId, earlier);
      await link(userId, current);

      expect(await allowed(current)).toBe(0);
      expect(await allowed(earlier)).toBeUndefined();
    });

    it("allows a claim in flight once its mint was sent, and not before", async () => {
      const [userId, wallet] = [await newUser(), newWallet()];
      const claim = await newClaim({ userId, walletAddress: wallet });
      await link(userId, wallet);
      expect(await allowed(wallet)).toBe(0);

      await esmsOnchainClaimService.recordTxHash(claim.id, "0xsent");
      expect(await allowed(wallet)).toBe(1.5);

      await esmsOnchainClaimService.markRefunded(claim.id, "reverted");
      expect(await allowed(wallet)).toBe(0);
    });

    it("matches a wallet whatever its letter case, and only on the rail it checks", async () => {
      const [userId, wallet] = [await newUser(), newWallet()];
      await mintedTo(userId, `0x${wallet.slice(2).toLowerCase()}`);
      await mintedTo(userId, wallet, "eip155:8453");
      await link(userId, wallet);

      expect(await allowed(wallet)).toBe(1.5);
    });

    it("checks a wallet once when two users hold it, without counting its claims twice", async () => {
      const [first, second, wallet] = [await newUser(), await newUser(), newWallet()];
      await mintedTo(first, wallet);
      await link(first, wallet);
      await link(second, wallet);

      expect(await allowed(wallet)).toBe(1.5);
    });

    it("does not check a user without a wallet, or with one that is not an EVM address", async () => {
      const solana = "So11111111111111111111111111111111111111112";
      await link(await newUser(), null);
      await link(await newUser(), solana);

      expect(await allowed(solana)).toBeUndefined();
    });
  });

  describe("a refund in the ledger", () => {
    const credit = (claim: EsmsOnchainClaim) =>
      tokenEconomy.creditMultipleTokensDetailed(
        claim.userId,
        [
          { tokenType: "Spirit", amount: claim.amounts.spirit },
          { tokenType: "Essence", amount: claim.amounts.essence },
          { tokenType: "Matter", amount: claim.amounts.matter },
          { tokenType: "Substance", amount: claim.amounts.substance },
        ],
        "onchain_claim_refund",
        { sourceId: claim.id, description: "test refund", idempotencyKey: claimRefundKey(claim.id) },
      );

    it("is found once the real credit service has written it, and not before", async () => {
      const claim = await newClaim();
      await expect(readClaimRefund(claim)).resolves.toBe("missing");

      const outcome = await credit(claim);

      expect(outcome.status).toBe("credited");
      await expect(readClaimRefund(claim)).resolves.toBe("recorded");
    });

    it("is not confused with another claim's refund", async () => {
      const refunded = await newClaim();
      const other = await newClaim();
      await credit(refunded);

      await expect(readClaimRefund(other)).resolves.toBe("missing");
    });

    it("is not confused with the same claim row id under another user", async () => {
      const claim = await newClaim();
      await credit(claim);

      await expect(readClaimRefund({ id: claim.id, userId: await newUser() })).resolves.toBe("missing");
    });

    it("is replayed, not written twice, when the same refund is credited again", async () => {
      const claim = await newClaim();
      await credit(claim);

      const again = await credit(claim);

      expect(again.status).toBe("replayed");
      const rows = await db().query<{ n: number }>(
        "SELECT count(*)::int AS n FROM token_transactions WHERE user_id = $1 AND idempotency_key LIKE $2",
        [claim.userId, `${claimRefundKey(claim.id)}:%`],
      );
      // Spirit, Matter and Substance are positive; Essence is zero and writes no row.
      expect(rows.rows[0]?.n).toBe(3);
    });

    it("is not found for the debit rows of the same claim", async () => {
      const claim = await newClaim();
      await db().query(
        `INSERT INTO token_transactions (user_id, token_type, amount, source_type, idempotency_key)
         VALUES ($1, 'Spirit', -1.5, 'onchain_claim', $2)`,
        [claim.userId, `onchain_claim:${claim.id}:Spirit`],
      );

      await expect(readClaimRefund(claim)).resolves.toBe("missing");
    });
  });
});
