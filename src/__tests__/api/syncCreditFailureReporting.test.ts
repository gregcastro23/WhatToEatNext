/**
 * @jest-environment node
 *
 * POST /api/economy/sync-credit — a credit that failed is not a duplicate.
 *
 * `already_applied` tells the producer its credit is in the ledger and need not
 * be sent again. A transaction that rolled back wrote nothing, so it must get a
 * retryable answer instead. Only the database is faked here: the real credit
 * service decides which outcome each transaction was.
 */
import { NextRequest } from "next/server";

const SECRET = "test-sync-secret";
const USER_ID = "44444444-4444-4444-8444-444444444444";
const BALANCE_ROW = {
  spirit: "5.0000",
  essence: "5.0000",
  matter: "5.0000",
  substance: "5.0000",
  updated_at: new Date("2026-12-01T00:00:00Z"),
};

/** What the next credit transaction does. */
let mockTransaction: "commits" | "connection_lost" | "same_day_index" | "key_taken";
let mockBalanceReadFails = false;
let mockTransactionsRun = 0;
let mockExecutedSql: string[] = [];

// Request logging writes through the connection module directly.
jest.mock("@/lib/database/connection", () => ({
  executeQuery: jest.fn(async () => ({ rows: [] })),
}));
jest.mock("@/lib/database", () => ({
  executeQuery: jest.fn(async (sql: string) => {
    mockExecutedSql.push(sql);
    if (/SELECT id FROM users/.test(sql)) return { rows: [{ id: USER_ID }] };
    if (/natal_positions/.test(sql)) return { rows: [{ ok: true }] };
    if (/INTO token_balances/.test(sql)) {
      if (mockBalanceReadFails) throw new Error("Connection terminated unexpectedly");
      return { rows: [BALANCE_ROW] };
    }
    return { rows: [] };
  }),
  withTransaction: jest.fn(
    async (work: (client: { query: () => Promise<{ rows: unknown[] }> }) => Promise<unknown>) => {
      mockTransactionsRun += 1;
      if (mockTransaction === "connection_lost") {
        throw Object.assign(new Error("Connection terminated unexpectedly"), { code: "57P01" });
      }
      if (mockTransaction === "same_day_index") {
        throw Object.assign(new Error("duplicate key value violates unique constraint"), {
          code: "23505",
          constraint: "uniq_daily_yield_per_user_day",
        });
      }
      // A key that is already taken makes every insert return no row.
      const rows = mockTransaction === "key_taken" ? [] : [BALANCE_ROW];
      return work({ query: async () => ({ rows }) });
    },
  ),
}));

const mockCreateEvent = jest.fn(async () => null);
jest.mock("@/services/feedDatabaseService", () => ({
  feedDatabase: { createEvent: mockCreateEvent },
}));
const mockCreateNotification = jest.fn(async () => null);
jest.mock("@/services/notificationDatabaseService", () => ({
  notificationDatabase: { createNotification: mockCreateNotification },
}));

const YIELD_BODY = {
  userEmail: "aristotle@agentic.alchm.kitchen",
  amounts: { spirit: 2, essence: 2, matter: 2, substance: 2 },
  source: "agents_yield",
  idempotencyKey: "agentic:yield:aristotle@agentic.alchm.kitchen:2026-12-01",
};
const SKY_DROP_BODY = {
  ...YIELD_BODY,
  source: "transit_attunement",
  idempotencyKey: "transit:aristotle:mars:2026-12-01T13",
};

let POST: (req: NextRequest) => Promise<Response>;

function send(body: Record<string, unknown>): Promise<Response> {
  return POST(
    new NextRequest("https://alchm.kitchen/api/economy/sync-credit", {
      method: "POST",
      headers: { "X-Sync-Secret": SECRET, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

const stampedDailyClaim = (): boolean =>
  mockExecutedSql.some((sql) => sql.includes("last_daily_claim_agents_at = now()"));

const realDatabaseUrl = process.env.DATABASE_URL;

beforeAll(async () => {
  process.env.ALCHM_KITCHEN_SYNC_SECRET = SECRET;
  // The service uses the database only when a URL is set. Both database modules
  // are faked above, so nothing connects to it.
  process.env.DATABASE_URL = "postgres://unused.invalid/wten";
  ({ POST } = await import("@/app/api/economy/sync-credit/route"));
});

afterAll(() => {
  if (realDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = realDatabaseUrl;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockTransaction = "commits";
  mockBalanceReadFails = false;
  mockTransactionsRun = 0;
  mockExecutedSql = [];
});

describe("sync-credit — a rolled-back credit", () => {
  it("answers a retryable 503, not already_applied", async () => {
    mockTransaction = "connection_lost";

    const res = await send(YIELD_BODY);
    const text = await res.text();

    expect(mockTransactionsRun).toBe(1);
    expect(res.status).toBe(503);
    expect(JSON.parse(text)).toMatchObject({ ok: false, reason: "credit_failed", retryable: true });
    expect(text).not.toMatch(/already_applied|Connection terminated|57P01/);
  });

  it("does not record the day's yield as claimed", async () => {
    mockTransaction = "connection_lost";

    await send(YIELD_BODY);

    expect(stampedDailyClaim()).toBe(false);
  });

  it("announces no Sky Drop", async () => {
    mockTransaction = "connection_lost";

    await send(SKY_DROP_BODY);

    expect(mockCreateEvent).not.toHaveBeenCalled();
    expect(mockCreateNotification).not.toHaveBeenCalled();
  });

  it("accepts the same key once the database recovers", async () => {
    mockTransaction = "connection_lost";
    await send(YIELD_BODY);
    mockTransaction = "commits";

    const res = await send(YIELD_BODY);

    expect(res.status).toBe(200);
    expect(stampedDailyClaim()).toBe(true);
  });
});

describe("sync-credit — outcomes that are not failures", () => {
  it("answers 200 and records the claim for a committed credit", async () => {
    const res = await send(YIELD_BODY);

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      balances: { spirit: 5, essence: 5, matter: 5, substance: 5 },
    });
    expect(stampedDailyClaim()).toBe(true);
  });

  it("keeps 409 when the once-per-day index rejects a racing credit", async () => {
    mockTransaction = "same_day_index";

    const res = await send(YIELD_BODY);

    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({ ok: false, reason: "already_applied" });
    expect(stampedDailyClaim()).toBe(false);
  });

  it("keeps 200 with balances when the key was taken between the check and the write", async () => {
    mockTransaction = "key_taken";

    const res = await send(SKY_DROP_BODY);

    expect(mockTransactionsRun).toBe(1);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      balances: { spirit: 5, essence: 5, matter: 5, substance: 5 },
    });
  });

  it("still answers 200 for such a replay when the balances cannot be read", async () => {
    mockTransaction = "key_taken";
    mockBalanceReadFails = true;

    const res = await send(SKY_DROP_BODY);

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ ok: true });
  });

  it("announces a Sky Drop that committed", async () => {
    await send(SKY_DROP_BODY);

    expect(mockCreateEvent).toHaveBeenCalledTimes(1);
    expect(mockCreateNotification).toHaveBeenCalledTimes(1);
  });
});
