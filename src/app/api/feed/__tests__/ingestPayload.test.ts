/**
 * @jest-environment node
 *
 * Agent feed ingest stores link, photo and audio fields only when they pass the
 * feed rules.
 */
import { POST } from "../route";

const mockExecuteQuery = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]): unknown => mockExecuteQuery(...args),
}));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (...args: unknown[]): unknown => mockExecuteQuery(...args),
}));
const mockCreateEvent = jest.fn();
jest.mock("@/services/feedDatabaseService", () => ({
  feedDatabase: { createEvent: (...args: unknown[]): unknown => mockCreateEvent(...args) },
}));
jest.mock("@/services/feedEmitTracker", () => ({ feedEmitTracker: { setLastEmit: jest.fn() } }));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    getUserByEmail: jest.fn(() =>
      Promise.resolve({ id: "agent-1", email: "sol@agentic.alchm.kitchen", isAgent: true, profile: {} }),
    ),
    ensurePlanetaryAgent: jest.fn(),
  },
}));
jest.mock("@/lib/redis", () => ({ redisCached: jest.fn() }));

const SECRET = "test-internal-feed-secret";
const STORED_PHOTO = "https://assets.alchm.kitchen/cook-photos/a/b.jpg";

async function ingest(metadataPayload: Record<string, unknown>): Promise<number> {
  const response = await POST(
    new Request("http://localhost/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SECRET}` },
      body: JSON.stringify({ agentEmail: "sol@agentic.alchm.kitchen", eventType: "insight", metadataPayload }),
    }),
  );
  return response.status;
}

describe("POST /api/feed payload links", () => {
  const original = process.env.INTERNAL_API_SECRET;

  beforeEach(() => {
    process.env.INTERNAL_API_SECRET = SECRET;
    mockExecuteQuery.mockReset().mockResolvedValue({ rows: [] }).mockResolvedValueOnce({ rows: [{ id: 1, attempts: 1 }] });
    mockCreateEvent.mockReset().mockResolvedValue(true);
  });

  afterAll(() => {
    process.env.INTERNAL_API_SECRET = original;
  });

  it("drops unsafe link, photo and audio fields and keeps the rest", async () => {
    const status = await ingest({
      title: "Note",
      recipeId: "ok-1",
      recipe_id: "../api/x",
      tableId: "../api",
      versionPath: "/api/x",
      originalPath: "/api/x",
      photoUrl: "/api/x",
      photoUrls: ["/api/x", STORED_PHOTO],
      audioUrl: "https://other.example/a.mp3",
      audio_url: "/api/x",
    });

    expect(status).toBe(200);
    expect(mockCreateEvent.mock.calls[0]?.[2]).toEqual({ title: "Note", recipeId: "ok-1", photoUrls: [STORED_PHOTO] });
  });

  it("keeps stored media and in-app version links", async () => {
    const payload = {
      photoUrl: STORED_PHOTO,
      audioUrl: "https://assets.alchm.kitchen/audio/a.mp3",
      versionPath: "/recipes/versions/ver-1",
    };
    await ingest(payload);

    expect(mockCreateEvent.mock.calls[0]?.[2]).toEqual(payload);
  });
});
