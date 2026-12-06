/**
 * @jest-environment node
 *
 * Actual settlement, recipe operations and TokenEconomyService over real
 * session-local PostgreSQL fixtures. Only the DB connection boundary is
 * replaced: statements and the production transaction callbacks execute on one
 * real Client. No SQL is mocked.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { cosmicDebitKey, findCosmicDebitGroup } from "@/lib/cooking/cosmicDebit";
import { deliverRecipe } from "@/lib/cooking/cosmicDelivery";
import {
  claimCosmicGenerationOperation,
  markCosmicRefundPending,
  recordCosmicOperationDebit,
} from "@/lib/cooking/cosmicGenerationOperations";
import { getCosmicOperationsSummary, reconcileExpiredCosmicOperations } from "@/lib/cooking/cosmicOperationReconciler";
import { requireCosmicRefundTestDatabaseUrl } from "../../../../../scripts/lib/cosmicRefundTestDatabase";
import { settleCosmicRecipeRefund, type SpendRecord } from "../cosmicRefundSettlement";

let client: Client;
const mockExecuteQuery = jest.fn();
const mockWithTransaction = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
  withTransaction: (...args: unknown[]) => mockWithTransaction(...args),
}));

const url = process.env.COSMIC_REFUND_TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
const userId = "00000000-0000-0000-0000-000000000001";
const groupId = "11111111-1111-1111-1111-111111111111";
const basket = { spirit: 7.5, essence: 7.5, matter: 7.5, substance: 7.5 };
const spend: SpendRecord = { userId, groupId, costs: basket, refund: basket };

suite("cosmic refunds on PostgreSQL (requires COSMIC_REFUND_TEST_DATABASE_URL)", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  beforeAll(async () => {
    const connectionString = requireCosmicRefundTestDatabaseUrl(url);
    client = new Client({ connectionString, ssl: false });
    await client.connect();
    await client.query(`CREATE TEMP TABLE users (id uuid PRIMARY KEY);
      CREATE TEMP TABLE token_balances (
        user_id uuid PRIMARY KEY REFERENCES users(id),
        spirit decimal(12,4) NOT NULL DEFAULT 0, essence decimal(12,4) NOT NULL DEFAULT 0,
        matter decimal(12,4) NOT NULL DEFAULT 0, substance decimal(12,4) NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TEMP TABLE token_transactions (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        transaction_group_id uuid NOT NULL DEFAULT uuid_generate_v4(),
        user_id uuid NOT NULL REFERENCES users(id), token_type text NOT NULL,
        amount decimal(12,4) NOT NULL, source_type text NOT NULL,
        source_id text, description text, idempotency_key text UNIQUE,
        yield_day date, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TEMP TABLE user_daily_limits (
        user_id uuid NOT NULL REFERENCES users(id), date date NOT NULL DEFAULT CURRENT_DATE,
        recipes_generated integer NOT NULL DEFAULT 0, PRIMARY KEY (user_id, date)
      );
      CREATE TEMP TABLE synthetic_probe_results (
        probe_name text NOT NULL, started_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL,
        response_payload jsonb DEFAULT '{}'::jsonb
      )`);
    // The shipped migration, so these statements meet the real columns and checks.
    const operations = readFileSync(path.join(process.cwd(), "database/init/101-cosmic-generation-operations.sql"), "utf8");
    await client.query(operations.replace("CREATE TABLE IF NOT EXISTS", "CREATE TEMP TABLE"));
    const isolation = await client.query<{ count: number; isolated: boolean }>(`SELECT count(*)::int AS count,
      bool_and(relnamespace = pg_my_temp_schema()) AS isolated FROM pg_class
      WHERE oid IN (to_regclass('users'),to_regclass('token_balances'),to_regclass('token_transactions'),
        to_regclass('user_daily_limits'),to_regclass('cosmic_generation_operations'),
        to_regclass('synthetic_probe_results'))`);
    assert.deepEqual(isolation.rows, [{ count: 6, isolated: true }]);
    // The service's lazy DB branch must activate; its import resolves only to
    // the boundary above, after TEMP isolation has been established.
    process.env.DATABASE_URL = url;
    let transactionOpen = false;
    mockExecuteQuery.mockImplementation((sql: string, values: unknown[], options?: { client?: unknown }) => {
      // On a pool, a statement without the transaction's client would run outside it.
      assert.ok(!transactionOpen || options?.client === client, `statement left the open transaction: ${sql}`);
      return client.query(sql, values);
    });
    mockWithTransaction.mockImplementation(async (operation: (tx: Client) => Promise<unknown>) => {
      await client.query("BEGIN");
      transactionOpen = true;
      try {
        const result = await operation(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        transactionOpen = false;
      }
    });
  });

  beforeEach(async () => {
    await client.query(`TRUNCATE pg_temp.token_transactions,pg_temp.token_balances,pg_temp.user_daily_limits,
      pg_temp.cosmic_generation_operations,pg_temp.users RESTART IDENTITY CASCADE`);
    await client.query("INSERT INTO pg_temp.users VALUES ($1)", [userId]);
    await client.query("INSERT INTO pg_temp.token_balances(user_id,spirit,essence,matter,substance) VALUES ($1,42.5,42.5,42.5,42.5)", [userId]);
  });

  afterAll(async () => {
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDatabaseUrl;
    await client?.end();
  });

  async function balances() {
    return (await client.query("SELECT spirit::text,essence::text,matter::text,substance::text FROM pg_temp.token_balances")).rows;
  }

  it("restores all four axes and replays without another row or balance delta", async () => {
    expect(await settleCosmicRecipeRefund(spend)).toMatchObject({ refunded: true, refundStatus: "confirmed" });
    const ledger = await client.query(`SELECT token_type,amount::text,idempotency_key,source_id FROM pg_temp.token_transactions ORDER BY token_type`);
    expect(ledger.rows).toHaveLength(4);
    for (const row of ledger.rows) {
      expect(row.amount).toBe("7.5000");
      expect(row.source_id).toBe(groupId);
      expect(row.idempotency_key).toBe(`cosmic_recipe_refund:${groupId}:${row.token_type}`);
    }
    const restored = [{ spirit: "50.0000", essence: "50.0000", matter: "50.0000", substance: "50.0000" }];
    expect(await balances()).toEqual(restored);
    expect(await settleCosmicRecipeRefund(spend)).toMatchObject({ refunded: true, creditResult: { status: "replayed" } });
    expect(await balances()).toEqual(restored);
    expect((await client.query("SELECT count(*)::int AS count FROM pg_temp.token_transactions")).rows[0].count).toBe(4);
  });

  it("refunds the exact net basket and creates rows only for its three positive axes", async () => {
    await client.query("UPDATE pg_temp.token_balances SET spirit=43.175,essence=50,matter=49,substance=47.5");
    const refund = { spirit: 6.825, essence: 0, matter: 1, substance: 2.5 };
    expect(await settleCosmicRecipeRefund({ ...spend, refund })).toMatchObject({ refunded: true, creditResult: { written: 3, requested: 3 } });
    expect((await client.query("SELECT token_type,amount::text FROM pg_temp.token_transactions ORDER BY token_type")).rows).toEqual([
      { token_type: "Matter", amount: "1.0000" },
      { token_type: "Spirit", amount: "6.8250" },
      { token_type: "Substance", amount: "2.5000" },
    ]);
    expect(await balances()).toEqual([{ spirit: "50.0000", essence: "50.0000", matter: "50.0000", substance: "50.0000" }]);
  });

  it("rolls back earlier credits when the third axis fails, then safely retries", async () => {
    await client.query("ALTER TABLE pg_temp.token_transactions ADD CONSTRAINT injected_failure CHECK(token_type<>'Matter')");
    try {
      expect(await settleCosmicRecipeRefund(spend)).toMatchObject({ refunded: false, refundStatus: "failed", creditResult: { status: "failed", code: "23514" } });
      expect((await client.query("SELECT count(*)::int AS count FROM pg_temp.token_transactions")).rows[0].count).toBe(0);
      expect(await balances()).toEqual([{ spirit: "42.5000", essence: "42.5000", matter: "42.5000", substance: "42.5000" }]);
    } finally {
      await client.query("ALTER TABLE pg_temp.token_transactions DROP CONSTRAINT injected_failure");
    }
    expect(await settleCosmicRecipeRefund(spend)).toMatchObject({ refunded: true, refundStatus: "confirmed" });
  });

  const operationKey = "quiz-dal-retry-0001";
  const claim = () => claimCosmicGenerationOperation({ userId, operationKey, requestFingerprint: "fingerprint" });
  const operation = async () =>
    (await client.query("SELECT * FROM pg_temp.cosmic_generation_operations")).rows[0];
  const counted = async () =>
    (await client.query("SELECT coalesce(sum(recipes_generated),0)::int AS count FROM pg_temp.user_daily_limits")).rows[0].count;
  /** Lets the lease run out, with the row quiet for ten minutes. */
  const age = () =>
    client.query(`UPDATE pg_temp.cosmic_generation_operations
      SET expires_at = now() - interval '1 minute', updated_at = now() - interval '10 minutes'`);
  const ledgerRow = (key: string, type: string, source: string, at = "now()") =>
    client.query(
      `INSERT INTO pg_temp.token_transactions(transaction_group_id,user_id,token_type,amount,source_type,idempotency_key,created_at)
       VALUES ($1,$2,$3,-1,$4,$5,${at})`,
      [groupId, userId, type, source, key],
    );

  it("records and parks a debit, and leaves a completed operation alone", async () => {
    await expect(claim()).resolves.toMatchObject({ outcome: "claimed" });
    await expect(recordCosmicOperationDebit({ userId, operationKey, debitTxId: groupId })).resolves.toBe(true);
    await markCosmicRefundPending({ userId, operationKey, errorMessage: "unsettled", recheckNow: true });
    expect(await operation()).toMatchObject({ status: "refund_pending", debit_tx_id: groupId });
    await expect(claim()).resolves.toMatchObject({ outcome: "claimed", operation: { debitTxId: groupId } });

    await client.query("UPDATE pg_temp.cosmic_generation_operations SET status='completed'");
    await expect(recordCosmicOperationDebit({ userId, operationKey, debitTxId: "other" })).resolves.toBe(false);
    await markCosmicRefundPending({ userId, operationKey, errorMessage: "late" });
    expect(await operation()).toMatchObject({ status: "completed", debit_tx_id: groupId });
  });

  it("finds an unrecorded debit by its key and refunds it exactly once", async () => {
    const key = cosmicDebitKey(userId, operationKey);
    await client.query(
      `INSERT INTO pg_temp.token_transactions(transaction_group_id,user_id,token_type,amount,source_type,idempotency_key)
       VALUES ($1,$2,'Spirit',-2.5,'premium_purchase',$3), ($1,$2,'Matter',-1,'transmutation',$4)`,
      [groupId, userId, `${key}:Spirit`, `${key}:swap`],
    );
    await expect(findCosmicDebitGroup(userId, operationKey)).resolves.toBe(groupId);
    await expect(findCosmicDebitGroup(userId, "another-operation")).resolves.toBeNull();
    await claim();
    await age();

    const first = await reconcileExpiredCosmicOperations();
    expect(first.outcomes).toMatchObject([{ nextStatus: "refunded", refundTxId: `cosmic_recipe_refund:${groupId}` }]);
    expect(await balances()).toEqual([{ spirit: "45.0000", essence: "42.5000", matter: "42.5000", substance: "42.5000" }]);

    await client.query("UPDATE pg_temp.cosmic_generation_operations SET status='refund_pending'");
    await age();
    const again = await reconcileExpiredCosmicOperations();
    expect(again.outcomes).toMatchObject([{ nextStatus: "refunded" }]);
    expect(await balances()).toEqual([{ spirit: "45.0000", essence: "42.5000", matter: "42.5000", substance: "42.5000" }]);
  });

  it("counts a recipe and stores its replay together, or neither", async () => {
    await claim();
    const deliver = (recipeId: string) =>
      deliverRecipe({
        userId,
        operation: { operationKey, replay: true },
        recipeId,
        body: (recipesGeneratedToday) => ({ recipeId, recipesGeneratedToday }),
      });
    await client.query(
      "ALTER TABLE pg_temp.cosmic_generation_operations ADD CONSTRAINT injected_failure CHECK (recipe_id <> 'refused')",
    );
    try {
      await expect(deliver("refused")).resolves.toEqual({ recipeId: "refused", recipesGeneratedToday: 0 });
      expect(await counted()).toBe(0);
      expect(await operation()).toMatchObject({ status: "claimed", response_payload: null });
      await expect(deliver("kept")).resolves.toEqual({ recipeId: "kept", recipesGeneratedToday: 1 });
    } finally {
      await client.query("ALTER TABLE pg_temp.cosmic_generation_operations DROP CONSTRAINT injected_failure");
    }
    expect(await counted()).toBe(1);
    expect(await operation()).toMatchObject({ status: "completed", response_payload: { recipeId: "kept" } });
  });

  it("never sweeps a completed operation, and holds the rows it cannot settle", async () => {
    await claim();
    await recordCosmicOperationDebit({ userId, operationKey, debitTxId: groupId });
    await client.query("UPDATE pg_temp.cosmic_generation_operations SET status='completed'");
    await age();
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ scanned: 0 });

    // A recorded debit without ledger legs cannot be settled: it stays pending, leased.
    await client.query("UPDATE pg_temp.cosmic_generation_operations SET status='generating'");
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({
      outcomes: [{ nextStatus: "refund_pending" }],
    });
    const held = await client.query("SELECT expires_at > now() AS held FROM pg_temp.cosmic_generation_operations");
    expect(held.rows).toEqual([{ held: true }]);
    // Leased rows are never taken, yet a refund not yet made is still listed.
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ scanned: 0 });
    const summary = await getCosmicOperationsSummary();
    expect(summary).toMatchObject({ totals: { activeLocks: 0, expiredStranded: 1 } });
    expect(summary.degraded).toBeUndefined();
    expect(summary.strandedOperations).toHaveLength(1);
  });

  it("matches only payment rows, and old-format ones only from the operation on", async () => {
    await ledgerRow(`${cosmicDebitKey(userId, operationKey)}:Spirit`, "Spirit", "transmutation");
    await ledgerRow(`cosmic_recipe_debit:${operationKey}:Essence`, "Essence", "premium_purchase", "now() - interval '1 day'");
    await expect(findCosmicDebitGroup(userId, operationKey, new Date())).resolves.toBeNull();
    await expect(findCosmicDebitGroup(userId, operationKey)).resolves.toBeNull();
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    await expect(findCosmicDebitGroup(userId, operationKey, twoDaysAgo)).resolves.toBe(groupId);
  });

  it("waits for a late debit before closing a fresh undebited row", async () => {
    await claim();
    await markCosmicRefundPending({ userId, operationKey, errorMessage: "unknown outcome", recheckNow: true });
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ scanned: 0 });
    await age();
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ outcomes: [{ nextStatus: "failed" }] });
  });

  it("stores a recipe carrying characters PostgreSQL refuses", async () => {
    await claim();
    await deliverRecipe({
      userId,
      operation: { operationKey, replay: true },
      recipeId: "broth\u0000",
      body: () => ({ title: "Broth\u0000\ud800", "tag\u0000": ["\udc00"] }),
    });
    expect(await counted()).toBe(1);
    expect(await operation()).toMatchObject({
      status: "completed",
      recipe_id: "broth",
      response_payload: { title: "Broth\ufffd", tag: ["\ufffd"] },
    });
  });
});
