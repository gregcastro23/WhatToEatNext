/**
 * @jest-environment node
 *
 * Privacy tests for GET /api/users/[userId]/transit-overlay.
 */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/users/[userId]/transit-overlay/route";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const AGENT_ID = "33333333-3333-4333-8333-333333333333";

let mockViewer: string | null = null;
let mockRows: unknown[] = [];
let dbQueryCount = 0;
let overlayCalls = 0;

jest.mock("@/lib/database", () => ({
  executeQuery: async (): Promise<{ rows: unknown[] }> => {
    dbQueryCount += 1;
    return { rows: mockRows };
  },
}));

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: async (): Promise<string | null> => mockViewer,
}));

jest.mock("@/lib/mcp/synastryTools", () => ({
  getTransitNatalOverlay: async () => {
    overlayCalls += 1;
    return { ok: true, data: { aspects: [], dominantElement: "Water" } };
  },
}));

jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

const HUMAN_ROW = {
  user_id: OWNER_ID,
  email: "ada@example.com",
  is_agent: false,
  natal_chart: { planets: { Sun: { sign: "scorpio", degree: 21.4 } } },
};

const AGENT_ROW = {
  user_id: AGENT_ID,
  email: "leonardo-da-vinci@agentic.alchm.kitchen",
  is_agent: true,
  natal_chart: { planets: { Sun: { sign: "taurus", degree: 2 } } },
};

async function callOverlay(userId: string): Promise<{ status: number; body: unknown }> {
  const res = await GET(new NextRequest(`http://localhost/api/users/${encodeURIComponent(userId)}/transit-overlay`), {
    params: Promise.resolve({ userId }),
  });
  return { status: res.status, body: await res.json() };
}

beforeEach(() => {
  mockViewer = null;
  mockRows = [HUMAN_ROW];
  dbQueryCount = 0;
  overlayCalls = 0;
});

describe("GET /api/users/[userId]/transit-overlay", () => {
  it("returns 401 for an unauthenticated viewer on a human UUID", async () => {
    mockViewer = null;
    const { status } = await callOverlay(OWNER_ID);
    expect(status).toBe(401);
    expect(overlayCalls).toBe(0);
  });

  it("returns 403 for a different authenticated user on a human UUID", async () => {
    mockViewer = OTHER_ID;
    const { status } = await callOverlay(OWNER_ID);
    expect(status).toBe(403);
    expect(overlayCalls).toBe(0);
  });

  it("returns 200 for the authenticated owner of a human UUID", async () => {
    mockViewer = OWNER_ID;
    const { status } = await callOverlay(OWNER_ID);
    expect(status).toBe(200);
    expect(overlayCalls).toBe(1);
  });

  it("returns 404 when a human email is passed as userId", async () => {
    mockViewer = OWNER_ID;
    const { status } = await callOverlay("ada@example.com");
    expect(status).toBe(404);
    expect(dbQueryCount).toBe(0);
    expect(overlayCalls).toBe(0);
  });

  it.each([
    ["UUID", AGENT_ID],
    ["exact agent email", "leonardo-da-vinci@agentic.alchm.kitchen"],
    ["agent slug", "leonardo-da-vinci"],
  ])("allows unauthenticated access to an agent account by %s", async (_kind, lookupId) => {
    mockViewer = null;
    mockRows = [AGENT_ROW];
    const { status } = await callOverlay(lookupId);
    expect(status).toBe(200);
    expect(overlayCalls).toBe(1);
  });
});

describe("GET /api/users/[userId]/transit-overlay for agent-like personal accounts", () => {
  it.each([
    ["a person flagged as an agent", "ada@example.com"],
    ["a legacy-domain account", "ada@agents.alchm.kitchen"],
    ["a real person's agent-domain account", "greg-castro-1991@agentic.alchm.kitchen"],
  ])("asks a stranger to sign in before reading %s", async (_label, email) => {
    mockRows = [{ ...HUMAN_ROW, email, is_agent: true }];
    const { status } = await callOverlay(OWNER_ID);
    expect(status).toBe(401);
    expect(overlayCalls).toBe(0);
  });
});
