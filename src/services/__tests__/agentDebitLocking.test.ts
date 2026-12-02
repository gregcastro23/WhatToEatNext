/**
 * @jest-environment node
 *
 * An agent action debit holds the payer's balance row from its check to its
 * last write: in the caller's transaction when one is passed, otherwise in its
 * own. The idempotency probe runs after the lock, and a database error is
 * reported as an error, never read as an empty balance.
 *
 * The database is the locking ledger fake (READ COMMITTED snapshots, row locks
 * and unique ledger keys).
 */
import { Client, type PoolClient } from "pg";
import {
  agentEconomyActionService,
  type DebitActionResult,
} from "@/services/agentEconomyActionService";
import { RECIPE_BRANCH_COST } from "@/types/economy";
import { LockingLedger, type FakeClient } from "./helpers/lockingLedger";
import type { Amounts } from "./helpers/lockingLedgerStore";

const mockLedger = new LockingLedger();
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[], options?: { client?: unknown }) =>
    mockLedger.executeQuery(sql, params, options),
  withTransaction: <T>(operation: (client: FakeClient) => Promise<T>): Promise<T> =>
    mockLedger.withTransaction(operation),
}));

jest.mock("@/lib/economy/priceIndex", () => ({
  INDEX_ROUND_DIGITS: 4,
  getLiveOracleQuote: () => ({
    bucketStartUtc: "2026-09-30T12:00:00.000Z",
    prices: { Spirit: 1.0, Essence: 1.25, Matter: 0.8, Substance: 1.6 },
    degraded: null,
  }),
}));

const AGENT = "33333333-2222-4333-8444-555555555555";
const AXIS_ROWS = ["ledgerInsert", "ledgerInsert", "ledgerInsert", "ledgerInsert"];

const each = (value: number): Amounts => ({ spirit: value, essence: value, matter: value, substance: value });
/** Pays RECIPE_BRANCH_COST (0.5 on each axis) once by swapping, with 0.175 left. */
const SPIRIT_ONLY: Amounts = { spirit: 2.5, essence: 0, matter: 0, substance: 0 };

function charge(idempotencyKey: string, client?: PoolClient): Promise<DebitActionResult> {
  return agentEconomyActionService.debitActionInTx({
    userId: AGENT,
    costs: RECIPE_BRANCH_COST,
    sourceType: "recipe_branch",
    description: "Recipe branch",
    idempotencyKey,
    ...(client ? { client } : {}),
  });
}

function outcomeOf(result: DebitActionResult): string {
  if (!result.success) return result.reason;
  return result.receipt.deduplicated ? "deduplicated" : "charged";
}

const outcomes = (results: DebitActionResult[]): string[] => results.map(outcomeOf).sort();

beforeEach(() => {
  mockLedger.reset();
  agentEconomyActionService.resetInMemory();
  for (const level of ["error", "warn", "info", "log", "debug"] as const) {
    jest.spyOn(console, level).mockImplementation(() => undefined);
  }
});

afterEach(() => {
  // Inside a transaction callback only the transaction client is used.
  expect(mockLedger.violations).toEqual([]);
});

describe("the agent debit is one locked transaction", () => {
  it("opens its own transaction: lock, probe, debit and ledger rows", async () => {
    mockLedger.fund(AGENT, each(2));
    expect(outcomeOf(await charge("own-tx"))).toBe("charged");
    expect(mockLedger.transcript()).toEqual([["ensure", "lock", "probe", "guardedUpdate", ...AXIS_ROWS]]);
    expect(mockLedger.autocommit()).toEqual([]);
    expect(mockLedger.problems(AGENT)).toEqual([]);
  });

  it("joins a caller's transaction, and probes after the lock on it", async () => {
    mockLedger.fund(AGENT, each(2));
    const client: PoolClient = Object.assign(new Client(), { release: jest.fn() });
    const result = await mockLedger.transactionOn(client, () => charge("caller-tx", client));
    expect(outcomeOf(result)).toBe("charged");
    expect(mockLedger.transcript()).toEqual([["ensure", "lock", "probe", "guardedUpdate", ...AXIS_ROWS]]);
    expect(mockLedger.autocommit()).toEqual([]);
  });
});

describe("parallel agent debits", () => {
  it("with funds for exactly one, one is charged and one refused", async () => {
    mockLedger.fund(AGENT, SPIRIT_ONLY);
    const results = await mockLedger.contend(AGENT, () => charge("a"), () => charge("b"));
    expect(outcomes(results)).toEqual(["charged", "insufficient_funds"]);
    expect(mockLedger.balances(AGENT)).toEqual({ ...each(0), spirit: 0.175 });
    expect(mockLedger.problems(AGENT)).toEqual([]);
  });

  it("with one key and funds for one, one is charged and one deduplicated", async () => {
    mockLedger.fund(AGENT, each(0.5));
    const results = await mockLedger.contend(AGENT, () => charge("same"), () => charge("same"));
    expect(outcomes(results)).toEqual(["charged", "deduplicated"]);
    expect(mockLedger.written(AGENT)).toHaveLength(4);
    expect(mockLedger.problems(AGENT)).toEqual([]);
  });

  it("with one key through a swap, the replay is deduplicated, not short", async () => {
    mockLedger.fund(AGENT, SPIRIT_ONLY);
    const results = await mockLedger.contend(AGENT, () => charge("same-swap"), () => charge("same-swap"));
    expect(outcomes(results)).toEqual(["charged", "deduplicated"]);
    expect(mockLedger.balances(AGENT)).toEqual({ ...each(0), spirit: 0.175 });
    expect(mockLedger.problems(AGENT)).toEqual([]);
  });
});

describe("database errors surface and leave nothing behind", () => {
  it.each(["57014", "55P03", "40P01"])("a lock that fails with %s is an error, not a shortfall", async (code) => {
    mockLedger.fund(AGENT, each(2));
    mockLedger.failNext("lock", code);
    await expect(charge("lock-down")).resolves.toMatchObject({ success: false, reason: "error" });
    expect(mockLedger.balances(AGENT)).toEqual(each(2));
    expect(mockLedger.written(AGENT)).toEqual([]);
  });

  it("a probe that fails stops the debit", async () => {
    mockLedger.fund(AGENT, each(2));
    mockLedger.failNext("probe", "57014");
    await expect(charge("probe-down")).resolves.toMatchObject({ success: false, reason: "error" });
    expect(mockLedger.balances(AGENT)).toEqual(each(2));
    expect(mockLedger.written(AGENT)).toEqual([]);
  });

  it("a ledger write that fails rolls back the debit and the swaps that funded it", async () => {
    mockLedger.fund(AGENT, SPIRIT_ONLY);
    mockLedger.failNext("ledgerInsert", "23514");
    await expect(charge("ledger-down")).resolves.toMatchObject({ success: false, reason: "error" });
    expect(mockLedger.balances(AGENT)).toEqual(SPIRIT_ONLY);
    expect(mockLedger.written(AGENT)).toEqual([]);
    expect(mockLedger.problems(AGENT)).toEqual([]);
  });
});
