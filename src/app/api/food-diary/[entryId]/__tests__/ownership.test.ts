/**
 * @jest-environment node
 *
 * A food diary entry is read and rated only by the account that owns it. To
 * anyone else it answers exactly as an entry that does not exist.
 *
 * The real route handlers and service run against a recorded database.
 */
import { NextRequest } from "next/server";

const mockExecuteQuery = jest.fn();
let mockViewer: string | null = null;
const mockRecordInteraction = jest.fn();
const mockReportQuestEvent = jest.fn();
let mockAfterResponse: Array<Promise<unknown>> = [];

jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params: unknown[]) => mockExecuteQuery(sql, params),
}));
jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: async (): Promise<string | null> => mockViewer,
}));
jest.mock("@/lib/rateLimit", () => ({ rateLimit: async () => ({ allowed: true }) }));
jest.mock("@/lib/hooks/runAfterResponse", () => ({
  runAfterResponse: (_name: string, task: () => Promise<unknown>): void => {
    mockAfterResponse.push(task());
  },
}));
jest.mock("@/services/userInteractionsService", () => ({
  recordInteraction: (input: unknown) => mockRecordInteraction(input),
}));
jest.mock("@/services/questEventReporter", () => ({
  reportQuestEventBestEffort: (userId: string, event: string) => mockReportQuestEvent(userId, event),
}));
jest.mock("@/services/TokenEconomyService", () => ({ tokenEconomy: { creditMultipleTokens: jest.fn() } }));

const OWNER = "7f3c1d2e-5a4b-4c3d-8e2f-1a2b3c4d5e6f";
const STRANGER = "0b1c2d3e-4f50-4617-8293-a4b5c6d7e8f9";
const STORED = "3e4f5a6b-7c8d-49ea-8b0c-1d2e3f4a5b6c";
const MISSING = "9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d";

const storedRow = {
  id: STORED, user_id: OWNER, food_name: "Banana", food_source: "quick", source_id: "banana",
  date: "2026-09-28", meal_type: "breakfast", time: "08:00:00", serving_amount: "1.000",
  serving_unit: "piece", serving_grams: "118.00", quantity: "1.000", calories: "105.00",
  nutrition_confidence: "high", tags: [], is_favorite: false,
  created_at: "2026-09-28T08:00:00Z", updated_at: "2026-09-28T08:00:00Z",
};

type Handlers = {
  GET: typeof import("../route").GET;
  rate: typeof import("../rate/route").POST;
};
let handlers: Handlers;

beforeAll(async () => {
  process.env.DATABASE_URL = "postgres://recorder.invalid/db";
  const [entry, rate] = await Promise.all([import("../route"), import("../rate/route")]);
  handlers = { GET: entry.GET, rate: rate.POST };
});

beforeEach(() => {
  mockViewer = null;
  mockAfterResponse = [];
  mockRecordInteraction.mockReset();
  mockReportQuestEvent.mockReset();
  mockExecuteQuery.mockReset();
  mockExecuteQuery.mockImplementation(async (sql: string, params: unknown[]) => {
    if (!sql.includes("SELECT * FROM food_diary_entries WHERE id = $1")) return { rows: [], rowCount: 1 };
    const [id, owner] = params;
    const ownerMatches = !sql.includes("user_id = $2") || owner === OWNER;
    return { rows: id === STORED && ownerMatches ? [{ ...storedRow }] : [], rowCount: 0 };
  });
});

const updates = () =>
  mockExecuteQuery.mock.calls.filter(([sql]) => String(sql).startsWith("UPDATE food_diary_entries"));

async function readEntry(entryId: string): Promise<{ status: number; body: unknown }> {
  const res = await handlers.GET(new NextRequest(`http://localhost/api/food-diary/${entryId}`), {
    params: Promise.resolve({ entryId }),
  });
  return { status: res.status, body: await res.json() };
}

async function rateEntry(
  entryId: string,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: unknown }> {
  const res = await handlers.rate(
    new NextRequest(`http://localhost/api/food-diary/${entryId}/rate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }),
    { params: Promise.resolve({ entryId }) },
  );
  await Promise.all(mockAfterResponse);
  return { status: res.status, body: await res.json() };
}

describe("GET /api/food-diary/[entryId]", () => {
  it("asks a signed-out caller to sign in, whether or not the entry exists", async () => {
    const stored = await readEntry(STORED);
    expect(stored.status).toBe(401);
    expect(stored).toEqual(await readEntry(MISSING));
    expect(mockExecuteQuery).not.toHaveBeenCalled();
  });

  it("gives the owner their entry", async () => {
    mockViewer = OWNER;
    const { status, body } = await readEntry(STORED);
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, entry: { id: STORED, userId: OWNER } });
  });

  it("answers another account exactly as for a missing entry", async () => {
    mockViewer = STRANGER;
    const stored = await readEntry(STORED);
    expect(stored.status).toBe(404);
    expect(stored).toEqual(await readEntry(MISSING));
    expect(JSON.stringify(stored.body)).not.toContain("Banana");
  });
});

describe("POST /api/food-diary/[entryId]/rate", () => {
  const expectNothingChanged = () => {
    expect(updates()).toHaveLength(0);
    expect(mockRecordInteraction).not.toHaveBeenCalled();
    expect(mockReportQuestEvent).not.toHaveBeenCalled();
  };

  it("asks a signed-out caller to sign in, even when the body names the owner", async () => {
    const { status } = await rateEntry(STORED, { userId: OWNER, rating: 1 });
    expect(status).toBe(401);
    expectNothingChanged();
  });

  it("changes nothing for another account that names the owner in the body", async () => {
    mockViewer = STRANGER;
    const stored = await rateEntry(STORED, { userId: OWNER, rating: 1, moodTags: ["energized"] });
    expect(stored.status).toBe(404);
    expect(stored).toEqual(await rateEntry(MISSING, { userId: OWNER, rating: 1 }));
    expectNothingChanged();
  });

  it("saves the owner's rating under the signed-in account, whatever the body says", async () => {
    mockViewer = OWNER;
    const { status, body } = await rateEntry(STORED, {
      userId: STRANGER, rating: 4, moodTags: ["energized"], wouldEatAgain: true,
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, entry: { id: STORED, userId: OWNER, rating: 4 } });
    expect(updates().length).toBeGreaterThan(0);
    for (const [, params] of updates()) expect(params).toEqual(expect.arrayContaining([STORED, OWNER]));
    expect(mockRecordInteraction).toHaveBeenCalledWith(expect.objectContaining({ userId: OWNER }));
    expect(mockReportQuestEvent.mock.calls).toEqual([[OWNER, "rate_food"], [OWNER, "log_mood_tag"]]);
  });

  it("needs no account id in the body", async () => {
    mockViewer = OWNER;
    const { status } = await rateEntry(STORED, { rating: 5 });
    expect(status).toBe(200);
  });
});
