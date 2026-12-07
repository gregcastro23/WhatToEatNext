/**
 * @jest-environment node
 *
 * The economy and agent-sync routes must not create an account for a retired
 * `moon-agent-<N>` address, and must keep serving one that still exists.
 */
const mockExecuteQuery = jest.fn();
const mockClientQuery = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
  withTransaction: async (work: (client: unknown) => Promise<unknown>) =>
    work({ query: (...args: unknown[]) => mockClientQuery(...args) }),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    creditMultipleTokensDetailed: jest.fn(async () => ({
      status: "credited",
      balances: { spirit: 1, essence: 0, matter: 0, substance: 0 },
    })),
    updateDailyClaimTimestamp: jest.fn(async () => undefined),
  },
}));
jest.mock("@/services/feedDatabaseService", () => ({
  feedDatabase: { createEvent: jest.fn(async () => null) },
}));
jest.mock("@/services/notificationDatabaseService", () => ({
  notificationDatabase: { createNotification: jest.fn(async () => null) },
}));
const mockGetUserByEmail = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({
  ...jest.requireActual("@/services/userDatabaseService"),
  userDatabase: { getUserByEmail: (...args: unknown[]) => mockGetUserByEmail(...args) },
}));
jest.mock("@/lib/auth/validateRequest", () => ({
  validateAdminRequest: jest.fn(async () => ({ user: { email: "operator@example.test" } })),
}));

import { NextRequest } from "next/server";

const RETIRED = "moon-agent-5@agentic.alchm.kitchen";
const SECRET = "test-retired-sync-secret";

const statements = () =>
  [...mockExecuteQuery.mock.calls, ...mockClientQuery.mock.calls].map(([sql]) => String(sql));
const accountWrites = () => statements().filter((sql) => /INSERT INTO users\b/.test(sql));

function request(path: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Sync-Secret": SECRET },
    body: JSON.stringify(body),
  });
}

beforeAll(() => {
  process.env.ALCHM_KITCHEN_SYNC_SECRET = SECRET;
  process.env.INTERNAL_API_SECRET = "test-retired-internal-secret";
});

beforeEach(() => {
  jest.clearAllMocks();
  mockExecuteQuery.mockResolvedValue({ rows: [] });
  mockClientQuery.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("POST /api/economy/sync-debit", () => {
  const body = { userEmail: RETIRED, amounts: { spirit: 1 }, idempotencyKey: "retired-debit" };

  it("refuses a retired address with no account, creating nothing", async () => {
    const { POST } = await import("@/app/api/economy/sync-debit/route");

    const res = await POST(request("/api/economy/sync-debit", body));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ ok: false, reason: "retired_agent_address" });
    expect(accountWrites()).toEqual([]);
    expect(statements().some((sql) => /token_balances/.test(sql))).toBe(false);
  });

  it("still charges a retired account that exists", async () => {
    mockExecuteQuery.mockImplementation(async (sql: string) => {
      if (/SELECT\s+u\.id/.test(sql)) return { rows: [{ id: "agent-uuid", profile_name: "Moon Agent 5" }] };
      if (/SELECT spirit::text/.test(sql)) {
        return { rows: [{ spirit: "9", essence: "9", matter: "9", substance: "9" }] };
      }
      if (/UPDATE token_balances/.test(sql)) {
        return { rows: [{ spirit: "8", essence: "9", matter: "9", substance: "9" }] };
      }
      return { rows: [] };
    });
    const { POST } = await import("@/app/api/economy/sync-debit/route");

    const res = await POST(request("/api/economy/sync-debit", { ...body, idempotencyKey: "existing" }));

    expect(res.status).toBe(200);
    expect(accountWrites()).toEqual([]);
  });
});

describe("POST /api/economy/sync-credit", () => {
  const body = {
    userEmail: RETIRED,
    amounts: { spirit: 1 },
    source: "practice_reward",
    idempotencyKey: "retired-credit",
  };

  it("refuses a retired address with no account, creating nothing", async () => {
    const { POST } = await import("@/app/api/economy/sync-credit/route");

    const res = await POST(request("/api/economy/sync-credit", body));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({
      ok: false,
      reason: "retired_agent_address",
      error: "retired_agent_address",
    });
    expect(accountWrites()).toEqual([]);
  });

  it("still creates other agent accounts", async () => {
    mockExecuteQuery.mockImplementation(async (sql: string) =>
      /INSERT INTO users/.test(sql) ? { rows: [{ id: "agent-uuid" }] } : { rows: [] },
    );
    const { POST } = await import("@/app/api/economy/sync-credit/route");

    const res = await POST(
      request("/api/economy/sync-credit", {
        ...body,
        userEmail: "planetary-moon-aries-5@agentic.alchm.kitchen",
        idempotencyKey: "other-credit",
      }),
    );

    expect(res.status).toBe(200);
    expect(accountWrites()).toHaveLength(1);
  });
});

describe("POST /api/internal/agent-sync", () => {
  it("refuses to create a retired account", async () => {
    const { POST } = await import("@/app/api/internal/agent-sync/route");

    const res = await POST(request("/api/internal/agent-sync", { email: "moon-agent-5@agents.alchm.kitchen" }));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ success: false });
    expect(statements().filter((sql) => /INSERT/.test(sql))).toEqual([]);
  });

  it("still syncs a retired account that exists", async () => {
    mockClientQuery.mockImplementation(async (sql: string) =>
      /SELECT (id|1)\s+FROM users/.test(sql) ? { rows: [{ id: "agent-uuid" }] } : { rows: [], rowCount: 1 },
    );
    const { POST } = await import("@/app/api/internal/agent-sync/route");

    const res = await POST(request("/api/internal/agent-sync", { email: RETIRED }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ ok: true, created: false });
  });
});

describe("POST /api/admin/agent-sync", () => {
  const fetchMock = jest.fn(async () => new Response("{}", { status: 200 }));
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    globalThis.fetch = fetchMock;
  });
  afterAll(() => {
    globalThis.fetch = realFetch;
  });

  it("does not ask the agents service to create a retired account", async () => {
    mockGetUserByEmail.mockResolvedValue(null);
    const { POST } = await import("@/app/api/admin/agent-sync/route");

    const res = await POST(request("/api/admin/agent-sync", { agentId: "moon-agent-5" }));

    expect(res.status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("still re-syncs a retired account that exists", async () => {
    mockGetUserByEmail.mockResolvedValue({ id: "agent-uuid", profile: { name: "Moon Agent 5" } });
    const { POST } = await import("@/app/api/admin/agent-sync/route");

    const res = await POST(request("/api/admin/agent-sync", { agentId: "moon-agent-5" }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ synced: 1, failed: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("syncs nothing, and does not claim the account is gone, when the lookup fails", async () => {
    mockGetUserByEmail.mockRejectedValue(new Error("Database lookup failed"));
    const { POST } = await import("@/app/api/admin/agent-sync/route");

    const res = await POST(request("/api/admin/agent-sync", { agentId: "moon-agent-5" }));

    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toMatchObject({
      success: false,
      error: expect.stringContaining("Could not check"),
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // `localPart` cuts at the first "@", so a pasted address would reach the
  // agents service as the bare retired id.
  it.each([
    "moon-agent-5@agentic.alchm.kitchen",
    "moon-agent-5@agents.alchm.kitchen",
    "moon-agent-5@",
  ])("refuses an address sent as an agentId (%s)", async (agentId) => {
    mockGetUserByEmail.mockResolvedValue(null);
    const { POST } = await import("@/app/api/admin/agent-sync/route");

    const res = await POST(request("/api/admin/agent-sync", { agentId }));

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["is unknown", () => mockGetUserByEmail.mockResolvedValue(null)],
    ["cannot be looked up", () => mockGetUserByEmail.mockRejectedValue(new Error("down"))],
  ])("still syncs another agent that %s", async (_case, lookup) => {
    lookup();
    const { POST } = await import("@/app/api/admin/agent-sync/route");

    const res = await POST(
      request("/api/admin/agent-sync", { agentId: "planetary-moon-aries-5" }),
    );

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
