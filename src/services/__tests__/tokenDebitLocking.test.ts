/**
 * @jest-environment node
 *
 * Every ESMS debit in TokenEconomyService locks the payer's balance row in an
 * earlier statement of the same transaction, then decides. Parallel payments
 * therefore cannot spend the same coins, charge one key twice or sell a
 * one-time item twice, and a database error is not reported as a shortfall
 * where the result can say otherwise.
 *
 * The database is the locking ledger fake: READ COMMITTED snapshots, row locks
 * and unique ledger keys, matched against the exact statements the service
 * sends.
 */
import { tokenEconomy } from "@/services/TokenEconomyService";
import { LockingLedger, type FakeClient } from "./helpers/lockingLedger";
import type { Amounts } from "./helpers/lockingLedgerStore";

process.env.DATABASE_URL = "postgres://locking-ledger/test";

const mockLedger = new LockingLedger();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[], options?: { client?: unknown }) =>
    mockLedger.executeQuery(sql, params, options),
  withTransaction: <T>(operation: (client: FakeClient) => Promise<T>): Promise<T> =>
    mockLedger.withTransaction(operation),
}));

const mockQuote = jest.fn();
jest.mock("@/lib/economy/priceIndex", () => ({
  INDEX_ROUND_DIGITS: 4,
  getLiveOracleQuote: () => mockQuote(),
}));

const USER = "11111111-2222-4333-8444-555555555555";
const PRICES = { Spirit: 1.0, Essence: 1.25, Matter: 0.8, Substance: 1.6 };

const each = (value: number): Amounts => ({ spirit: value, essence: value, matter: value, substance: value });
const only = (amounts: Partial<Amounts>): Amounts => ({ ...each(0), ...amounts });

const REPEATABLE = { id: "99999999-0000-4000-8000-000000000001", slug: "unlock-test", oneTime: false, cost: each(2.5) };
const ONE_TIME = { id: "99999999-0000-4000-8000-000000000002", slug: "theme-test", oneTime: true, cost: each(2.5) };

/** Costs 4 Essence, which a holder of 5 Spirit alone pays by swapping all of it. */
const NEEDS_SWAP = { overrideCosts: only({ essence: 4 }) };

type Settled = { success: true } | { success: false; reason: string };
const outcomes = (results: Settled[]): string[] =>
  results.map((result) => (result.success ? "paid" : result.reason)).sort();

const spend = (amounts: Amounts, idempotencyKey?: string) =>
  tokenEconomy.debitAllTokens(USER, amounts, "purchase", idempotencyKey ? { idempotencyKey } : {});
const buy = (slug: string, opts: Parameters<typeof tokenEconomy.purchaseShopItem>[2] = {}) =>
  tokenEconomy.purchaseShopItem(USER, slug, opts);

let rowLocksAtQuote: number[] = [];

beforeEach(() => {
  mockLedger.reset();
  mockLedger.addItem(REPEATABLE);
  mockLedger.addItem(ONE_TIME);
  rowLocksAtQuote = [];
  mockQuote.mockImplementation(() => {
    rowLocksAtQuote.push(mockLedger.rowLocksHeld());
    return { bucketStartUtc: "2026-09-30T12:00:00.000Z", prices: PRICES, degraded: null };
  });
  for (const level of ["error", "warn", "info", "log", "debug"] as const) {
    jest.spyOn(console, level).mockImplementation(() => undefined);
  }
});

afterEach(() => {
  // Inside a transaction callback only the transaction client is used.
  expect(mockLedger.violations).toEqual([]);
});

describe("a debit locks the balance row, then decides, inside one transaction", () => {
  it("debitTokens locks before it debits", async () => {
    mockLedger.fund(USER, each(10));
    const result = await tokenEconomy.debitTokens(USER, "Spirit", 4, "transmutation");
    expect(result?.spirit).toBe(6);
    expect(mockLedger.transcript()).toEqual([["lock", "debitTokens"]]);
    expect(mockLedger.autocommit()).toEqual([]);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("debitAllTokens probes for its key after the lock", async () => {
    mockLedger.fund(USER, each(10));
    await expect(spend(each(1), "key-spend")).resolves.toMatchObject({ success: true });
    expect(mockLedger.transcript()).toEqual([["lock", "probe", "debitAll"]]);
    expect(mockLedger.autocommit()).toEqual([]);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("a purchase paid as priced probes and re-checks ownership under the lock", async () => {
    mockLedger.fund(USER, each(10));
    const result = await buy(ONE_TIME.slug, { idempotencyKey: "key-buy" });
    expect(result).toMatchObject({ success: true, autoSwap: null, balances: { spirit: 7.5 } });
    expect(mockLedger.transcript()).toEqual([["lock", "probe", "owns", "debitAll"]]);
    expect(mockLedger.autocommit()).toEqual(["shopItem", "owns"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
  });

  it("an auto-swapped purchase decides under a second lock and reads prices without one", async () => {
    mockLedger.fund(USER, only({ spirit: 5 }));
    const result = await buy(REPEATABLE.slug, { ...NEEDS_SWAP, idempotencyKey: "key-swap" });
    expect(result).toMatchObject({ success: true, autoSwap: { legs: [{ fromAmount: 5, toAmount: 4 }] } });
    expect(mockLedger.transcript()).toEqual([
      ["lock", "probe", "debitAll"],
      ["lock", "probe", "transmute", "debitAll"],
    ]);
    expect(rowLocksAtQuote).toEqual([0]);
    expect(mockLedger.problems(USER)).toEqual([]);
  });
});

describe("parallel debits cannot spend the same coins", () => {
  it("two single-coin debits with funds for one", async () => {
    mockLedger.fund(USER, only({ spirit: 5 }));
    const debit = () => tokenEconomy.debitTokens(USER, "Spirit", 5, "transmutation");
    const results = await mockLedger.contend(USER, debit, debit);
    expect(results.filter((result) => result === null)).toHaveLength(1);
    expect(mockLedger.balances(USER)).toEqual(each(0));
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("two basket debits with funds for one", async () => {
    mockLedger.fund(USER, each(3));
    const results = await mockLedger.contend(USER, () => spend(each(3)), () => spend(each(3)));
    expect(outcomes(results)).toEqual(["insufficient_funds", "paid"]);
    expect(mockLedger.balances(USER)).toEqual(each(0));
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("two purchases paid as priced with funds for one", async () => {
    mockLedger.fund(USER, each(2.5));
    const purchase = () => buy(REPEATABLE.slug, { autoSwap: false });
    const results = await mockLedger.contend(USER, purchase, purchase);
    expect(outcomes(results)).toEqual(["insufficient_funds", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("two purchases that need a swap with funds for one", async () => {
    mockLedger.fund(USER, only({ spirit: 5 }));
    const purchase = () => buy(REPEATABLE.slug, NEEDS_SWAP);
    const results = await mockLedger.contend(USER, purchase, purchase);
    expect(outcomes(results)).toEqual(["insufficient_funds", "paid"]);
    expect(results.find((result) => !result.success)).toMatchObject({ autoSwap: { reason: "insufficient_value" } });
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("a purchase that needs a swap against one paid as priced", async () => {
    mockLedger.fund(USER, only({ spirit: 5 }));
    const results = await mockLedger.contend(
      USER,
      () => buy(REPEATABLE.slug, NEEDS_SWAP),
      () => buy(REPEATABLE.slug, { overrideCosts: only({ spirit: 5 }) }),
    );
    expect(outcomes(results)).toEqual(["insufficient_funds", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.problems(USER)).toEqual([]);
  });
});

describe("one charge per key", () => {
  it("the same key twice is recognised by the probe under the lock", async () => {
    mockLedger.fund(USER, each(3));
    const debit = () => spend(each(3), "same-spend");
    const results = await mockLedger.contend(USER, debit, debit);
    expect(outcomes(results)).toEqual(["already_applied", "paid"]);
    expect(mockLedger.transcript()).toEqual([
      ["lock", "probe", "debitAll"],
      ["lock", "probe"],
    ]);
    expect(mockLedger.written(USER)).toHaveLength(4);
  });

  it("the same key twice through a swap is already applied, not short", async () => {
    mockLedger.fund(USER, only({ spirit: 5 }));
    const purchase = () => buy(REPEATABLE.slug, { ...NEEDS_SWAP, idempotencyKey: "same-swap" });
    const results = await mockLedger.contend(USER, purchase, purchase);
    expect(outcomes(results)).toEqual(["already_applied", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("the same key priced once with a swap and once without pays once", async () => {
    mockLedger.fund(USER, only({ spirit: 10 }));
    const results = await mockLedger.contend(
      USER,
      () => buy(REPEATABLE.slug, { ...NEEDS_SWAP, idempotencyKey: "same-mixed" }),
      () => buy(REPEATABLE.slug, { overrideCosts: only({ spirit: 2 }), idempotencyKey: "same-mixed" }),
    );
    expect(outcomes(results)).toEqual(["already_applied", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.problems(USER)).toEqual([]);
  });
});

describe("one sale per one-time item", () => {
  it("two parallel purchases paid as priced", async () => {
    mockLedger.fund(USER, each(10));
    const purchase = () => buy(ONE_TIME.slug);
    const results = await mockLedger.contend(USER, purchase, purchase);
    expect(outcomes(results)).toEqual(["already_owned", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.balances(USER)).toEqual(each(7.5));
  });

  it("two parallel purchases that need a swap", async () => {
    mockLedger.fund(USER, only({ spirit: 40 }));
    const purchase = () => buy(ONE_TIME.slug, NEEDS_SWAP);
    const results = await mockLedger.contend(USER, purchase, purchase);
    expect(outcomes(results)).toEqual(["already_owned", "paid"]);
    expect(mockLedger.purchases(USER)).toHaveLength(1);
    expect(mockLedger.balances(USER)).toEqual(only({ spirit: 35 }));
    expect(mockLedger.problems(USER)).toEqual([]);
  });
});

describe("refusals and database errors", () => {
  it("a payer without a balance row is refused under the lock and nothing is written", async () => {
    await expect(tokenEconomy.debitTokens(USER, "Spirit", 1, "transmutation")).resolves.toBeNull();
    await expect(spend(each(1), "no-row")).resolves.toEqual({ success: false, reason: "insufficient_funds" });
    await expect(buy(REPEATABLE.slug, { autoSwap: false })).resolves.toEqual({
      success: false,
      reason: "insufficient_funds",
    });
    await expect(buy(REPEATABLE.slug)).resolves.toMatchObject({
      reason: "insufficient_funds",
      autoSwap: { reason: "no_balance" },
    });
    expect(mockLedger.transcript()).toEqual([["lock"], ["lock"], ["lock"], ["lock"], ["lock"]]);
    expect(mockLedger.balances(USER)).toBeUndefined();
    expect(mockLedger.written(USER)).toEqual([]);
  });

  it.each(["57014", "55P03", "40P01"])("a lock that fails with %s is an error, not a shortfall", async (code) => {
    mockLedger.fund(USER, each(10));
    mockLedger.failNext("lock", code);
    await expect(spend(each(1))).resolves.toEqual({ success: false, reason: "debit_failed" });
    mockLedger.failNext("lock", code);
    await expect(buy(REPEATABLE.slug)).resolves.toEqual({ success: false, reason: "purchase_failed" });
    mockLedger.failNext("lock", code);
    // debitTokens answers null for both: its result cannot tell them apart.
    await expect(tokenEconomy.debitTokens(USER, "Spirit", 1, "transmutation")).resolves.toBeNull();
    expect(mockLedger.balances(USER)).toEqual(each(10));
    expect(mockLedger.written(USER)).toEqual([]);
    expect(mockQuote).not.toHaveBeenCalled();
  });

  it("a probe that fails under the lock is an error, and nothing is written", async () => {
    mockLedger.fund(USER, each(10));
    mockLedger.failNext("probe", "57014");
    await expect(spend(each(1), "probe-down")).resolves.toEqual({ success: false, reason: "debit_failed" });
    mockLedger.failNext("probe", "57014");
    await expect(buy(REPEATABLE.slug, { idempotencyKey: "probe-down-2" })).resolves.toEqual({
      success: false,
      reason: "purchase_failed",
    });
    expect(mockLedger.transcript()).toEqual([
      ["lock", "probe"],
      ["lock", "probe"],
    ]);
    expect(mockLedger.written(USER)).toEqual([]);
  });
});
