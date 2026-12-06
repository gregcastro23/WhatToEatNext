/**
 * @jest-environment node
 *
 * The free-recipe hold over real PostgreSQL: two connections contend for one
 * day's row, and migration 109 applies repeatably.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { Client } from "pg";
import { claimFreeRecipe, countRecipe, releaseFreeRecipeSlot } from "@/lib/cooking/freeRecipeSlot";

const mockExecute = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecute(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

const databaseUrl = process.env.COSMIC_REFUND_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;
const actorStore = new AsyncLocalStorage<Client>();

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("COSMIC_REFUND_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/cosmic_refund_test(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("Free-recipe proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

suite("today's free recipe on disposable PostgreSQL", () => {
  let clients: { control: Client; first: Client; second: Client } | undefined;
  let schema = "";

  function db() {
    if (!clients) throw new Error("Disposable database is not initialized");
    return clients;
  }

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    schema = `free_recipe_${randomUUID().replaceAll("-", "")}`;
    clients = {
      control: new Client({ connectionString, ssl: false }),
      first: new Client({ connectionString, ssl: false }),
      second: new Client({ connectionString, ssl: false }),
    };
    const { control, first, second } = db();
    await Promise.all([control.connect(), first.connect(), second.connect()]);
    await control.query(`CREATE SCHEMA "${schema}"`);
    for (const client of [control, first, second]) await client.query(`SET search_path TO "${schema}", public`);

    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await control.query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await control.query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    await control.query(
      requiredStatement(core, /CREATE OR REPLACE FUNCTION update_updated_at_column\(\)[\s\S]*?\$\$ language 'plpgsql';/),
    );
    await control.query(await readFile(join(init, "44-user-daily-limits.sql"), "utf8"));
    const reservation = await readFile(join(init, "109-free-recipe-reservation.sql"), "utf8");
    // Applied twice: a rerun must be harmless.
    await control.query(reservation);
    await control.query(reservation);
    mockExecute.mockImplementation(async (sql: string, params: unknown[] = []) => {
      const client = actorStore.getStore();
      if (!client) throw new Error("Production query escaped the disposable actor context");
      return client.query(sql, params);
    });
  });

  afterAll(async () => {
    if (!clients) return;
    const { control, first, second } = clients;
    await Promise.allSettled([first.end(), second.end()]);
    try {
      await control.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await control.end();
    }
  });

  async function newUser(): Promise<string> {
    const result = await db().control.query<{ id: string }>(
      "INSERT INTO users (email, password_hash) VALUES ($1, 'test-only') RETURNING id",
      [`${randomUUID()}@example.test`],
    );
    const id = result.rows[0]?.id;
    if (!id) throw new Error("User not created");
    return id;
  }

  const as = <T>(client: Client, work: () => Promise<T>) => actorStore.run(client, work);

  /** The first claim is left uncommitted until the second is waiting on its row. */
  async function contend(userId: string) {
    const { control, first, second } = db();
    const secondPid = (await second.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")).rows[0]?.pid;
    await first.query("BEGIN");
    const winner = await as(first, () => claimFreeRecipe(userId, "request-a"));
    const loser = as(second, () => claimFreeRecipe(userId, "request-b"));
    let waited = false;
    try {
      for (let attempt = 0; attempt < 200 && !waited; attempt += 1) {
        const blocked = await control.query<{ waiting: boolean }>(
          "SELECT cardinality(pg_blocking_pids($1::int)) > 0 AS waiting",
          [secondPid],
        );
        waited = blocked.rows[0]?.waiting === true;
        if (!waited) await setTimeout(20);
      }
    } finally {
      await first.query("COMMIT");
    }
    const results = [winner, await loser];
    expect(waited).toBe(true);
    return results.map((result) => result.kind);
  }

  it("gives the first claim of the day to exactly one request", async () => {
    expect(await contend(await newUser())).toEqual(["free", "busy"]);
  });

  it("gives an unheld existing day row to exactly one request", async () => {
    const userId = await newUser();
    await db().control.query("INSERT INTO user_daily_limits (user_id) VALUES ($1)", [userId]);

    expect(await contend(userId)).toEqual(["free", "busy"]);
  });

  it("holds, releases to the same holder only, counts and then reports the day used", async () => {
    const userId = await newUser();
    const { first } = db();
    await as(first, async () => {
      const claim = await claimFreeRecipe(userId, "request-a");
      if (claim.kind !== "free" || !claim.slot) throw new Error("expected a hold");
      expect((await claimFreeRecipe(userId, "request-a")).kind).toBe("free");
      await releaseFreeRecipeSlot({ ...claim.slot, holder: "someone-else" });
      expect((await claimFreeRecipe(userId, "request-b")).kind).toBe("busy");
      await releaseFreeRecipeSlot(claim.slot);
      const next = await claimFreeRecipe(userId, "request-b");
      if (next.kind !== "free" || !next.slot) throw new Error("expected a hold");
      expect(await countRecipe(userId, next.slot)).toBe(1);
      expect(await claimFreeRecipe(userId, "request-c")).toEqual({ kind: "used", count: 1 });
    });
    const row = await db().control.query(
      "SELECT recipes_generated, free_reserved_by FROM user_daily_limits WHERE user_id = $1",
      [userId],
    );
    expect(row.rows).toEqual([{ recipes_generated: 1, free_reserved_by: null }]);
  });

  it("lets an expired hold be taken", async () => {
    const userId = await newUser();
    await db().control.query(
      `INSERT INTO user_daily_limits (user_id, free_reserved_by, free_reserved_until)
       VALUES ($1, 'crashed', NOW() - INTERVAL '1 second')`,
      [userId],
    );

    expect((await as(db().first, () => claimFreeRecipe(userId, "request-b"))).kind).toBe("free");
  });
});
