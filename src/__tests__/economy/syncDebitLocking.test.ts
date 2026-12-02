/**
 * @jest-environment node
 *
 * /api/economy/sync-debit looks for its idempotency key only after it holds the
 * balance row, so a replay that waited for the original is answered 409, not
 * 402. Its debits and the ledger service's debits contend for the same row.
 *
 * The database is the locking ledger fake (READ COMMITTED snapshots, row locks
 * and unique ledger keys).
 */
import { NextRequest } from "next/server";
import { LockingLedger, type FakeClient } from "@/services/__tests__/helpers/lockingLedger";
import type { Amounts } from "@/services/__tests__/helpers/lockingLedgerStore";

process.env.DATABASE_URL = "postgres://locking-ledger/test";

const mockLedger = new LockingLedger();
const mockDatabase = {
  executeQuery: (sql: string, params?: unknown[], options?: { client?: unknown }) =>
    mockLedger.executeQuery(sql, params, options),
  withTransaction: <T>(operation: (client: FakeClient) => Promise<T>): Promise<T> =>
    mockLedger.withTransaction(operation),
};
jest.mock("@/lib/database", () => mockDatabase);
jest.mock("@/lib/database/connection", () => mockDatabase);
jest.mock("@/lib/economy/priceIndex", () => ({
  INDEX_ROUND_DIGITS: 4,
  getLiveOracleQuote: () => ({
    bucketStartUtc: "2026-09-30T12:00:00.000Z",
    prices: { Spirit: 1.0, Essence: 1.25, Matter: 0.8, Substance: 1.6 },
    degraded: null,
  }),
}));
jest.mock("@/utils/agentMonicaResolver", () => ({ agentMonicaWithMethod: () => null }));
jest.mock("@/utils/fullChartMonica", () => ({
  normaliseNatalPositions: (value: unknown) => (Array.isArray(value) ? value : []),
}));

const USER = "11111111-2222-4333-8444-555555555555";
const EMAIL = "ada@agentic.alchm.kitchen";
const SECRET = "test-sync-secret";
const AXIS_ROWS = ["ledgerInsert", "ledgerInsert", "ledgerInsert", "ledgerInsert"];

const each = (value: number): Amounts => ({ spirit: value, essence: value, matter: value, substance: value });

async function sync(idempotencyKey: string, amounts: Amounts = each(2.5)): Promise<number> {
  const { POST } = await import("@/app/api/economy/sync-debit/route");
  const response = await POST(
    new NextRequest("http://localhost/api/economy/sync-debit", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Sync-Secret": SECRET },
      body: JSON.stringify({ userEmail: EMAIL, amounts, idempotencyKey }),
    }),
  );
  return response.status;
}

const originalSecret = process.env.ALCHM_KITCHEN_SYNC_SECRET;

beforeEach(() => {
  process.env.ALCHM_KITCHEN_SYNC_SECRET = SECRET;
  mockLedger.reset();
  mockLedger.addUser(EMAIL, USER);
  for (const level of ["error", "warn", "info", "log", "debug"] as const) {
    jest.spyOn(console, level).mockImplementation(() => undefined);
  }
});

afterEach(() => {
  // Inside a transaction callback only the transaction client is used.
  expect(mockLedger.violations).toEqual([]);
});

afterAll(() => {
  if (originalSecret === undefined) delete process.env.ALCHM_KITCHEN_SYNC_SECRET;
  else process.env.ALCHM_KITCHEN_SYNC_SECRET = originalSecret;
});

describe("sync-debit decides under the balance lock", () => {
  it("probes for the key only after locking the row", async () => {
    mockLedger.fund(USER, each(10));
    await expect(sync("op-order")).resolves.toBe(200);
    expect(mockLedger.transcript()).toEqual([["ensure", "lock", "probe", "guardedUpdate", ...AXIS_ROWS]]);
    expect(mockLedger.autocommit()).toEqual(["userLookup"]);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("answers a parallel replay with funds for one 409, not 402", async () => {
    mockLedger.fund(USER, each(2.5));
    const statuses = await mockLedger.contend(USER, () => sync("op-same"), () => sync("op-same"));
    expect(statuses.sort()).toEqual([200, 409]);
    expect(mockLedger.written(USER)).toHaveLength(4);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("answers a parallel replay of a swap-funded debit 409, not 402", async () => {
    mockLedger.fund(USER, { ...each(0), spirit: 5 });
    const essenceOnly = { ...each(0), essence: 4 };
    const replay = () => sync("op-same-swap", essenceOnly);
    const statuses = await mockLedger.contend(USER, replay, replay);
    expect(statuses.sort()).toEqual([200, 409]);
    expect(mockLedger.balances(USER)).toEqual(each(0));
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("charges one of two different parallel debits when funds cover one", async () => {
    mockLedger.fund(USER, each(2.5));
    const statuses = await mockLedger.contend(USER, () => sync("op-a"), () => sync("op-b"));
    expect(statuses.sort()).toEqual([200, 402]);
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("cannot spend the same coins as a ledger service debit", async () => {
    mockLedger.fund(USER, each(2.5));
    const { tokenEconomy } = await import("@/services/TokenEconomyService");
    const [status, spent] = await mockLedger.contend(
      USER,
      () => sync("op-cross"),
      () => tokenEconomy.debitAllTokens(USER, each(2.5), "purchase"),
    );
    expect([status === 200, spent.success].filter(Boolean)).toHaveLength(1);
    expect(mockLedger.balances(USER)).toEqual(each(0));
    expect(mockLedger.problems(USER)).toEqual([]);
  });

  it("answers a failed lock 500, not 402, and decides nothing without it", async () => {
    mockLedger.fund(USER, each(2.5));
    mockLedger.failNext("lock", "57014");
    await expect(sync("op-lock-down")).resolves.toBe(500);
    expect(mockLedger.transcript()).toEqual([["ensure", "lock"]]);
    expect(mockLedger.balances(USER)).toEqual(each(2.5));
    expect(mockLedger.written(USER)).toEqual([]);
  });
});
