/**
 * @jest-environment node
 *
 * Privacy tests for GET /api/users/[userId]/feed.
 */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/users/[userId]/feed/route";
import { isJsonRecord } from "@/lib/api/json";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const AGENT_ID = "33333333-3333-4333-8333-333333333333";

let mockViewer: string | null = null;
let mockRows: unknown[] = [];
let lastSql = "";

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: async (): Promise<string | null> => mockViewer,
}));

jest.mock("@/lib/database/connection", () => ({
  executeQuery: async (sql: string): Promise<{ rows: unknown[] }> => {
    lastSql = sql;
    return { rows: mockRows };
  },
}));

jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

const HUMAN_ROWS = [
  {
    id: "evt-revealed",
    actor_id: OWNER_ID,
    event_type: "recipe_generation",
    metadata_payload: { identity: { v: 2, share: true, explicit: true }, shareName: true },
    created_at: "2026-10-01T10:00:00Z",
    is_agent: false,
    actor_email: "ada@example.com",
    actor_image: "https://assets.alchm.kitchen/ada.png",
    actor_name: "Ada",
    actor_share_identity: true,
  },
  {
    id: "evt-concealed",
    actor_id: OWNER_ID,
    event_type: "made_it",
    metadata_payload: { identity: { v: 2, share: false, explicit: true }, shareName: false },
    created_at: "2026-10-02T10:00:00Z",
    is_agent: false,
    actor_email: "ada@example.com",
    actor_image: "https://assets.alchm.kitchen/ada.png",
    actor_name: "Ada",
    actor_share_identity: true,
  },
];

async function callFeed(userId: string): Promise<{ status: number; events: Record<string, unknown>[] }> {
  const res = await GET(new NextRequest(`http://localhost/api/users/${userId}/feed?limit=20`), {
    params: Promise.resolve({ userId }),
  });
  const body: unknown = await res.json();
  if (!isJsonRecord(body) || !Array.isArray(body.events)) {
    throw new Error("unexpected feed response");
  }
  const events: Record<string, unknown>[] = [];
  for (const item of body.events) {
    if (isJsonRecord(item)) events.push(item);
  }
  return { status: res.status, events };
}

beforeEach(() => {
  mockViewer = null;
  mockRows = HUMAN_ROWS;
  lastSql = "";
});

describe("GET /api/users/[userId]/feed", () => {
  it.each([
    ["unauthenticated", null],
    ["non-owner", OTHER_ID],
  ])("for a human profile seen by %s: returns only revealed events and includes reveal filter in SQL", async (_label, viewer) => {
    mockViewer = viewer;
    const { status, events } = await callFeed(OWNER_ID);
    expect(status).toBe(200);
    expect(lastSql).toMatch(/shareName/);
    expect(lastSql).toMatch(/is_agent/);
    expect(events.map((e) => e.id)).toEqual(["evt-revealed"]);
    expect(events[0]?.actorId).toBe(OWNER_ID);
  });

  it("for a human profile seen by the owner: returns all events and omits actorId on concealed rows", async () => {
    mockViewer = OWNER_ID;
    const { status, events } = await callFeed(OWNER_ID);
    expect(status).toBe(200);
    expect(events.map((e) => e.id)).toEqual(["evt-revealed", "evt-concealed"]);
    expect(events[0]?.actorId).toBe(OWNER_ID);
    expect(events[0]?.actorRevealed).toBe(true);
    expect(events[1]?.actorRevealed).toBe(false);
    expect(events[1]?.actorName).toBe("Anonymous Alchemist");
    expect("actorId" in (events[1] ?? {})).toBe(false);
  });

  it("for an agent profile seen without auth: returns agent events with actorId and actorSlug", async () => {
    mockViewer = null;
    mockRows = [
      {
        id: "evt-agent",
        actor_id: AGENT_ID,
        event_type: "insight",
        metadata_payload: {},
        created_at: "2026-10-01T10:00:00Z",
        is_agent: true,
        actor_email: "leonardo-da-vinci@agentic.alchm.kitchen",
        actor_image: null,
        actor_name: "Leonardo",
        actor_share_identity: null,
      },
    ];
    const { status, events } = await callFeed(AGENT_ID);
    expect(status).toBe(200);
    expect(events).toHaveLength(1);
    expect(events[0]?.actorId).toBe(AGENT_ID);
    expect(events[0]?.actorSlug).toBe("leonardo-da-vinci");
    expect(events[0]?.actorRevealed).toBe(true);
  });
});
