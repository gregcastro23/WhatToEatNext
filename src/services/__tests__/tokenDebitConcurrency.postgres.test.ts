/**
 * @jest-environment node
 *
 * Parallel debits over real PostgreSQL. The real services run; only the database
 * connection boundary is replaced, so each actor has its own connection in a
 * disposable schema. A control transaction holds the payer's balance row until
 * both actors are waiting on it, so they decide against the same balance.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { Client } from "pg";
import { agentEconomyActionService } from "@/services/agentEconomyActionService";
import { claimDebitKey, readClaimDebit } from "@/services/esmsClaimDebit";
import { tokenEconomy } from "@/services/TokenEconomyService";

interface Actor {
  client: Client;
  inTransaction: boolean;
}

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
// Fixed parity prices, so the swap does not depend on today's sky.
jest.mock("@/lib/economy/swappingBridge", () => ({
  ...jest.requireActual("@/lib/economy/swappingBridge"),
  getLiveSwapQuote: () => ({
    bucketStartUtc: "2026-01-01T00:00:00.000Z",
    prices: { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 },
    degraded: null,
  }),
  assertUsablePrices: () => {},
}));

const databaseUrl = process.env.TOKEN_DEBIT_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;
const actorStore = new AsyncLocalStorage<Actor>();
const AXES = ["spirit", "essence", "matter", "substance"] as const;
type Axis = (typeof AXES)[number];
type Basket = Record<Axis, number>;

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("TOKEN_DEBIT_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/(?:phase45_test|cosmic_refund_test)(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("Token debit proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

function currentActor(): Actor {
  const actor = actorStore.getStore();
  if (!actor) throw new Error("Production query escaped the disposable actor context");
  return actor;
}

function runStatement(sql: string, params: unknown[] = [], options: { client?: unknown } = {}) {
  const actor = currentActor();
  // Inside a transaction every statement must use its client, or the lock would not cover it.
  if (actor.inTransaction && options.client === undefined) {
    throw new Error("A statement escaped its open transaction");
  }
  return actor.client.query(sql, params);
}

async function runTransaction(work: (client: Client) => Promise<unknown>): Promise<unknown> {
  const actor = currentActor();
  await actor.client.query("BEGIN");
  actor.inTransaction = true;
  try {
    const result = await work(actor.client);
    await actor.client.query("COMMIT");
    return result;
  } catch (error) {
    await actor.client.query("ROLLBACK");
    throw error;
  } finally {
    actor.inTransaction = false;
  }
}

suite("parallel token debits on disposable PostgreSQL", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  let clients: { control: Client; first: Client; second: Client } | undefined;
  let schema = "";

  function db() {
    if (!clients) throw new Error("Disposable database is not initialized");
    return clients;
  }

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    // The service only uses a database when one is configured.
    process.env.DATABASE_URL = connectionString;
    schema = `token_debit_${randomUUID().replaceAll("-", "")}`;
    clients = {
      control: new Client({ connectionString, ssl: false }),
      first: new Client({ connectionString, ssl: false }),
      second: new Client({ connectionString, ssl: false }),
    };
    const { control, first, second } = db();
    await Promise.all([control.connect(), first.connect(), second.connect()]);
    await control.query(`CREATE SCHEMA "${schema}"`);
    // public stays visible only for the uuid-ossp functions.
    for (const client of [control, first, second]) await client.query(`SET search_path TO "${schema}", public`);

    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await control.query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await control.query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    for (const migration of ["17-token-economy-schema.sql", "73-daily-yield-once-per-day.sql"]) {
      await control.query(await readFile(join(init, migration), "utf8"));
    }
    const isolation = await control.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = $1 AND c.oid IN (to_regclass('users'), to_regclass('token_balances'),
          to_regclass('token_transactions'), to_regclass('shop_items'), to_regclass('user_purchases'))`,
      [schema],
    );
    expect(isolation.rows).toEqual([{ count: 5 }]);
    await control.query(
      `INSERT INTO shop_items (slug, title, category, cost_spirit, is_one_time)
       VALUES ('proof-repeatable', 'Repeatable', 'feature', 10, false), ('proof-once', 'Once', 'feature', 10, true)`,
    );
    mockExecute.mockImplementation(async (sql: string, params?: unknown[], options?: { client?: unknown }) =>
      runStatement(sql, params, options),
    );
    mockTransaction.mockImplementation(runTransaction);
  });

  afterAll(async () => {
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDatabaseUrl;
    if (!clients) return;
    const { control, first, second } = clients;
    await Promise.allSettled([first.end(), second.end()]);
    try {
      await control.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await control.end();
    }
  });

  /** A new user holding `basket`, with the ledger rows that explain it. */
  async function payer(basket: Partial<Basket>): Promise<string> {
    const { control } = db();
    const inserted = await control.query<{ id: string }>(
      "INSERT INTO users (email, password_hash) VALUES ($1, 'test-only') RETURNING id",
      [`${randomUUID()}@example.test`],
    );
    const id = inserted.rows[0]?.id;
    if (!id) throw new Error("User not created");
    await control.query(
      "INSERT INTO token_balances (user_id, spirit, essence, matter, substance) VALUES ($1, $2, $3, $4, $5)",
      [id, basket.spirit ?? 0, basket.essence ?? 0, basket.matter ?? 0, basket.substance ?? 0],
    );
    for (const axis of AXES) {
      const amount = basket[axis] ?? 0;
      if (amount <= 0) continue;
      await control.query(
        `INSERT INTO token_transactions (user_id, token_type, amount, source_type)
         VALUES ($1, $2, $3, 'admin')`,
        [id, `${axis.charAt(0).toUpperCase()}${axis.slice(1)}`, amount],
      );
    }
    return id;
  }

  /** Both actors start while the balance row is held, and run once it is released. */
  async function race<A, B>(userId: string, first: () => Promise<A>, second: () => Promise<B>): Promise<[A, B]> {
    const { control } = db();
    const actors: [Actor, Actor] = [
      { client: db().first, inTransaction: false },
      { client: db().second, inTransaction: false },
    ];
    const pids: number[] = [];
    for (const actor of actors) {
      const result = await actor.client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
      pids.push(result.rows[0]?.pid ?? 0);
    }
    await control.query("BEGIN");
    await control.query("SELECT 1 FROM token_balances WHERE user_id = $1 FOR UPDATE", [userId]);
    const running = Promise.all([actorStore.run(actors[0], first), actorStore.run(actors[1], second)]);
    let bothWaiting = false;
    try {
      for (let attempt = 0; attempt < 200 && !bothWaiting; attempt += 1) {
        const blocked = await control.query<{ waiting: boolean }>(
          "SELECT bool_and(cardinality(pg_blocking_pids(pid)) > 0) AS waiting FROM unnest($1::int[]) AS pid",
          [pids],
        );
        bothWaiting = blocked.rows[0]?.waiting === true;
        if (!bothWaiting) await setTimeout(20);
      }
    } finally {
      await control.query("COMMIT");
    }
    const results = await running;
    expect(bothWaiting).toBe(true);
    return results;
  }

  /** No axis below zero, and every balance explained by the ledger. */
  async function expectSoundBooks(userId: string): Promise<Basket> {
    const { control } = db();
    const balance = await control.query<Record<Axis, string>>(
      "SELECT spirit, essence, matter, substance FROM token_balances WHERE user_id = $1",
      [userId],
    );
    const ledger = await control.query<{ token_type: string; total: string }>(
      "SELECT token_type, SUM(amount) AS total FROM token_transactions WHERE user_id = $1 GROUP BY token_type",
      [userId],
    );
    const held: Basket = { spirit: 0, essence: 0, matter: 0, substance: 0 };
    for (const axis of AXES) {
      held[axis] = Number(balance.rows[0]?.[axis]);
      const summed = ledger.rows.find((row) => row.token_type.toLowerCase() === axis)?.total ?? "0";
      expect(held[axis]).toBeGreaterThanOrEqual(0);
      expect(held[axis]).toBeCloseTo(Number(summed), 4);
    }
    return held;
  }

  const tenSpirit = { spirit: 10, essence: 0, matter: 0, substance: 0 };

  it("lets only one of two multi-axis debits spend the same coins", async () => {
    const userId = await payer({ spirit: 10 });
    const spend = (key: string) => () =>
      tokenEconomy.debitAllTokens(userId, tenSpirit, "purchase", { idempotencyKey: key });

    const results = await race(userId, spend(randomUUID()), spend(randomUUID()));

    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "insufficient_funds",
      "paid",
    ]);
    expect(await expectSoundBooks(userId)).toMatchObject({ spirit: 0 });
  });

  it("lets only one of two single-axis debits spend the same coins", async () => {
    const userId = await payer({ spirit: 10 });
    const spend = () => tokenEconomy.debitTokens(userId, "Spirit", 10, "purchase");

    const results = await race(userId, spend, spend);

    expect(results.filter((result) => result !== null)).toHaveLength(1);
    expect(await expectSoundBooks(userId)).toMatchObject({ spirit: 0 });
  });

  it.each([false, true])("sells one repeatable item to a payer who can afford one (auto-swap %s)", async (autoSwap) => {
    const userId = await payer({ spirit: 10 });
    const buy = () => tokenEconomy.purchaseShopItem(userId, "proof-repeatable", { autoSwap });

    const results = await race(userId, buy, buy);

    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "insufficient_funds",
      "paid",
    ]);
    await expectSoundBooks(userId);
  });

  it("answers one success and one already-applied for the same key", async () => {
    const userId = await payer({ spirit: 20 });
    const key = `proof:${randomUUID()}`;
    const buy = () => tokenEconomy.purchaseShopItem(userId, "proof-repeatable", { idempotencyKey: key });

    const results = await race(userId, buy, buy);

    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "already_applied",
      "paid",
    ]);
    expect(await expectSoundBooks(userId)).toMatchObject({ spirit: 10 });
  });

  it("reports a replay as already applied even when the balance is now spent", async () => {
    const userId = await payer({ spirit: 10 });
    const key = `proof:${randomUUID()}`;
    const buy = () => tokenEconomy.purchaseShopItem(userId, "proof-repeatable", { idempotencyKey: key });

    const results = await race(userId, buy, buy);

    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "already_applied",
      "paid",
    ]);
    await expectSoundBooks(userId);
  });

  it("sells a one-time item once", async () => {
    const userId = await payer({ spirit: 20 });
    const buy = () => tokenEconomy.purchaseShopItem(userId, "proof-once");

    const results = await race(userId, buy, buy);

    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "already_owned",
      "paid",
    ]);
    expect(await expectSoundBooks(userId)).toMatchObject({ spirit: 10 });
  });

  it("covers a short axis by swapping for only one of two payments", async () => {
    const userId = await payer({ essence: 12 });
    const spend = () => tokenEconomy.purchaseShopItem(userId, "proof-repeatable");

    const results = await race(userId, spend, spend);

    expect(results.filter((result) => result.success)).toHaveLength(1);
    await expectSoundBooks(userId);
  });

  it("finds a claim's debit only once it is written", async () => {
    const userId = await payer({ spirit: 10 });
    const claim = { id: randomUUID(), userId };
    const actor: Actor = { client: db().first, inTransaction: false };

    await actorStore.run(actor, async () => {
      expect(await readClaimDebit(claim)).toBe("missing");
      await tokenEconomy.debitAllTokens(userId, tenSpirit, "onchain_claim", {
        idempotencyKey: claimDebitKey(claim.id),
      });
      expect(await readClaimDebit(claim)).toBe("recorded");
      expect(await readClaimDebit({ ...claim, id: randomUUID() })).toBe("missing");
    });
  });

  it("charges one of two agent actions, and dedupes a repeated key", async () => {
    const userId = await payer({ spirit: 10 });
    const act = (key: string) => () =>
      agentEconomyActionService.debitActionInTx({
        userId,
        costs: tenSpirit,
        sourceType: "recipe_branch",
        sourceId: null,
        description: "proof",
        idempotencyKey: key,
        autoSwap: false,
      });

    const results = await race(userId, act("action-a"), act("action-b"));
    expect(results.map((result) => (result.success ? "paid" : result.reason)).sort()).toEqual([
      "insufficient_funds",
      "paid",
    ]);

    const replayPayer = await payer({ spirit: 10 });
    const replay = () =>
      agentEconomyActionService.debitActionInTx({
        userId: replayPayer,
        costs: tenSpirit,
        sourceType: "recipe_branch",
        sourceId: null,
        description: "proof",
        idempotencyKey: "action-replay",
        autoSwap: false,
      });
    const replayed = await race(replayPayer, replay, replay);
    expect(replayed.map((result) => (result.success ? result.receipt.deduplicated === true : result.reason)).sort()).toEqual([
      false,
      true,
    ]);
    await expectSoundBooks(userId);
    await expectSoundBooks(replayPayer);
  });
});
