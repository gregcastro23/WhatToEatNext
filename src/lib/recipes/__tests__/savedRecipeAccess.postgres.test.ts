/**
 * @jest-environment node
 *
 * Who may read a saved recipe, with the production statement over real
 * PostgreSQL and the production table definitions.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { findReadableSavedRecipe } from "@/lib/recipes/savedRecipeAccess";

const mockQuery = jest.fn<Promise<{ rows: unknown[] }>, [string, unknown[]?]>();
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[]): Promise<{ rows: unknown[] }> => mockQuery(sql, params),
}));

const databaseUrl = process.env.SAVED_ADAPTATION_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("SAVED_ADAPTATION_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/(?:phase45_test|cosmic_refund_test)(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("Recipe access proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

type Account = "person" | "agent" | "upperAgent" | "lookAlike" | "flagged" | "exempt";
const ACCOUNTS: Record<Account, string> = {
  person: "person@example.com",
  agent: "leonardo-da-vinci@agentic.alchm.kitchen",
  upperAgent: "Marie-Curie@AGENTIC.ALCHM.KITCHEN",
  lookAlike: "someone@agentic.alchm.kitchen.example",
  flagged: "flagged-person@example.com",
  exempt: "greg-castro-1991@agentic.alchm.kitchen",
};
const NAMES: readonly Account[] = ["person", "agent", "upperAgent", "lookAlike", "flagged", "exempt"];

suite("saved recipe access on disposable PostgreSQL", () => {
  let client: Client | undefined;
  let schema = "";
  const userIds = new Map<Account, string>();
  const recipeIds = new Map<Account, string>();

  function db(): Client {
    if (!client) throw new Error("Disposable database is not initialized");
    return client;
  }

  const id = (map: Map<Account, string>, account: Account): string => {
    const value = map.get(account);
    if (!value) throw new Error(`missing fixture ${account}`);
    return value;
  };

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    schema = `phase45_access_${randomUUID().replaceAll("-", "")}`;
    client = new Client({ connectionString, ssl: false });
    await db().connect();
    await db().query(`CREATE SCHEMA "${schema}"`);
    await db().query(`SET search_path TO "${schema}", public`);
    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await db().query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await db().query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    await db().query(
      requiredStatement(core, /CREATE OR REPLACE FUNCTION update_updated_at_column\(\)[\s\S]*?\$\$ language 'plpgsql';/),
    );
    for (const migration of ["21-user-custom-recipes-schema.sql", "23-agentic-users-schema.sql"]) {
      await db().query(await readFile(join(init, migration), "utf8"));
    }
    for (const account of NAMES) {
      const user = await db().query<{ id: string }>(
        "INSERT INTO users (email, password_hash, is_agent) VALUES ($1, 'test-only', $2) RETURNING id",
        [ACCOUNTS[account], account === "flagged"],
      );
      const userId = user.rows[0]?.id ?? "";
      const recipe = await db().query<{ id: string }>(
        `INSERT INTO user_custom_recipes (user_id, name, payload, notes)
         VALUES ($1, $2, '{"description":"Warm"}'::jsonb, 'private') RETURNING id`,
        [userId, `Recipe of ${account}`],
      );
      userIds.set(account, userId);
      recipeIds.set(account, recipe.rows[0]?.id ?? "");
    }
    mockQuery.mockImplementation((sql: string, params: unknown[] = []) => db().query(sql, params));
  });

  afterAll(async () => {
    if (!client) return;
    try {
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await client.end();
    }
  });

  const readable = async (account: Account, viewer: string | null) => {
    const row = await findReadableSavedRecipe(id(recipeIds, account), viewer);
    return row ? { owner: row.is_owner } : null;
  };

  it.each<Account>(["agent", "upperAgent"])("opens the %s account's recipe to anyone", async (account) => {
    expect(await readable(account, null)).toEqual({ owner: false });
    expect(await readable(account, id(userIds, "person"))).toEqual({ owner: false });
  });

  it.each<Account>(["person", "lookAlike", "flagged", "exempt"])(
    "opens the %s account's recipe to its owner only",
    async (account) => {
      expect(await readable(account, null)).toBeNull();
      expect(await readable(account, id(userIds, "agent"))).toBeNull();
      expect(await readable(account, id(userIds, account))).toEqual({ owner: true });
    },
  );

  it("answers nothing for an unknown id", async () => {
    expect(await findReadableSavedRecipe(randomUUID(), id(userIds, "person"))).toBeNull();
  });
});
