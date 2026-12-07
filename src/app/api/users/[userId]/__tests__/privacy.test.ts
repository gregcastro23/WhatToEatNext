/**
 * @jest-environment node
 *
 * Privacy regression tests for GET /api/users/[userId].
 */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/users/[userId]/route";
import type { CraftedAgentProfile } from "@/lib/agents/craftedAgentTypes";
import { isJsonRecord } from "@/lib/api/json";
import { resetRelationExistsCache } from "@/lib/database/relationExists";
import type { TasteGraph } from "@/services/userInteractionsService";

let mockProfileRows: unknown[] = [];
let mockFeedRows: unknown[] = [];
let mockBalanceRows: unknown[] = [];
let mockViewer: string | null = null;
let mockAsolProfile: unknown = null;
let lastProfileSql = "";
let profileQueryCount = 0;
let asolFetchCount = 0;
let balanceQueryCount = 0;

jest.mock("@/lib/database", () => ({
  executeQuery: async (sql: string): Promise<{ rows: unknown[] }> => {
    if (/FROM users u/.test(sql)) {
      lastProfileSql = sql;
      profileQueryCount += 1;
      return { rows: mockProfileRows };
    }
    if (/FROM feed_events/.test(sql)) {
      return { rows: mockFeedRows };
    }
    if (/FROM token_balances/.test(sql)) {
      balanceQueryCount += 1;
      return { rows: mockBalanceRows };
    }
    if (/COUNT\(\*\)::int AS n/.test(sql)) return { rows: [{ n: "3" }] };
    if (/to_regclass/.test(sql)) return { rows: [{ present: true }] };
    if (/FROM tables t/.test(sql)) return { rows: [{ hosted: "2", joined: "5" }] };
    return { rows: [] };
  },
}));

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: async (): Promise<string | null> => mockViewer,
}));

jest.mock("@/services/followDatabaseService", () => ({
  followDatabase: {
    getFollowCounts: async (): Promise<{ followers: number; following: number }> => ({
      followers: 5,
      following: 3,
    }),
    getFollowState: async (): Promise<{ follows: boolean; followedBy: boolean }> => ({
      follows: false,
      followedBy: false,
    }),
  },
}));

const TASTE: TasteGraph = {
  cuisines: [{ name: "Italian", score: 0.8 }],
  cookingMethods: [],
  favoriteIngredients: [],
  dislikedIngredients: [],
  elementalAffinities: { Fire: 0.3, Water: 0.3, Earth: 0.2, Air: 0.2 },
  planetaryPreferences: [],
  mealTimePatterns: [],
  complexityPreference: "moderate",
  confidence: 0.4,
  totalInteractions: 12,
  lastActivity: null,
  corrections: {},
};

jest.mock("@/services/userInteractionsService", () => ({
  computeTasteGraph: async (): Promise<TasteGraph> => TASTE,
}));

jest.mock("@/lib/agents/fetchAgentProfile", () => ({
  ...jest.requireActual("@/lib/agents/fetchAgentProfile"),
  fetchAgentProfile: async (): Promise<unknown> => {
    asolFetchCount += 1;
    return mockAsolProfile;
  },
  fetchAgentInteractions: async (): Promise<unknown[]> => [],
  fetchAgentActions: async (): Promise<unknown[]> => [],
  fetchAgentArtifacts: async (): Promise<unknown[]> => [],
}));

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const AGENT_ID = "33333333-3333-4333-8333-333333333333";

const ASOL: CraftedAgentProfile = {
  name: "Leonardo da Vinci",
  title: "Polymath",
  era: "Renaissance",
  consciousness: { dominantElement: "Air", level: "Master" },
  historicalDiet: { staples: ["bread"] },
};

function humanRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    user_id: OWNER_ID,
    email: "ada@example.com",
    is_agent: false,
    name: "Ada",
    bio: "Cooks by the Moon.",
    natal_chart: { planets: { Sun: { sign: "scorpio", degree: 21.4 } }, ascendant: "leo" },
    natal_positions: [{ planet: "Sun", sign: "scorpio", degree: 21.4, minutes: 24 }],
    dominant_element: "Water",
    birth_data: { date: "1990-11-14", time: "08:30", location: "Lisbon" },
    dietary_preferences: { restrictions: ["vegetarian"], allergies: ["peanut"] },
    profile_layout: ["natalChart", "tasteGraph"],
    avatar_url: "https://assets.alchm.kitchen/ada.png",
    share_identity: true,
    created_at: new Date("2025-03-01T12:00:00Z"),
    ...overrides,
  };
}

function agentRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    user_id: AGENT_ID,
    email: "leonardo-da-vinci@agentic.alchm.kitchen",
    is_agent: true,
    name: "Leonardo",
    bio: "Renaissance Master",
    natal_chart: { planets: { Sun: { sign: "taurus", degree: 2 } } },
    natal_positions: [{ planet: "Sun", sign: "taurus", degree: 2 }],
    dominant_element: "Air",
    birth_data: { date: "1452-04-15", location: "Vinci" },
    dietary_preferences: { staples: ["bread"] },
    profile_layout: ["natalChart", "tasteGraph"],
    avatar_url: null,
    share_identity: true,
    created_at: new Date("2025-01-01T00:00:00Z"),
    ...overrides,
  };
}

const MIXED_FEED_ROWS = [
  {
    id: "evt-revealed-v2",
    event_type: "recipe_review",
    metadata_payload: { identity: { v: 2, share: true, explicit: true }, shareName: true },
    created_at: new Date("2026-10-01T10:00:00Z"),
  },
  {
    id: "evt-default-v2",
    event_type: "made_it",
    metadata_payload: { identity: { v: 2, share: true, explicit: false }, shareName: true },
    created_at: new Date("2026-10-02T10:00:00Z"),
  },
  {
    id: "evt-concealed-v2",
    event_type: "made_it",
    metadata_payload: { identity: { v: 2, share: false, explicit: true }, shareName: false },
    created_at: new Date("2026-10-03T10:00:00Z"),
  },
  {
    id: "evt-legacy-anon",
    event_type: "recipe_generation",
    metadata_payload: { recipeName: "Secret Tart" },
    created_at: new Date("2026-10-04T10:00:00Z"),
  },
  {
    id: "evt-legacy-revealed",
    event_type: "recipe_generation",
    metadata_payload: { shareName: true, recipeName: "Public Broth" },
    created_at: new Date("2026-10-05T10:00:00Z"),
  },
];

async function callRoute(userId: string): Promise<{ status: number; profile: Record<string, unknown> | null }> {
  const res = await GET(new NextRequest(`http://localhost/api/users/${encodeURIComponent(userId)}`), {
    params: Promise.resolve({ userId }),
  });
  const body: unknown = await res.json();
  if (isJsonRecord(body) && isJsonRecord(body.profile)) {
    return { status: res.status, profile: body.profile };
  }
  return { status: res.status, profile: null };
}

beforeEach(() => {
  resetRelationExistsCache();
  mockProfileRows = [humanRow()];
  mockFeedRows = MIXED_FEED_ROWS;
  mockBalanceRows = [{ spirit: "12.5", essence: "3", matter: "1", substance: "7.25" }];
  mockViewer = null;
  mockAsolProfile = null;
  lastProfileSql = "";
  profileQueryCount = 0;
  asolFetchCount = 0;
  balanceQueryCount = 0;
});

describe("GET /api/users/[userId] privacy boundaries", () => {
  it.each([
    ["unauthenticated viewer", null],
    ["another authenticated user", OTHER_USER_ID],
  ])("for a human UUID seen by %s: omits private fields and filters concealed activity", async (_label, viewer) => {
    mockViewer = viewer;
    const { status, profile } = await callRoute(OWNER_ID);
    expect(status).toBe(200);
    expect(profile).not.toBeNull();
    if (!profile) return;

    // Public fields remain present
    expect(profile.userId).toBe(OWNER_ID);
    expect(profile.handle).toBeNull();
    expect(profile.name).toBe("Ada");
    expect(profile.isAgent).toBe(false);
    expect(profile.avatarUrl).toBe("https://assets.alchm.kitchen/ada.png");
    expect(profile.bio).toBe("Cooks by the Moon.");
    expect(profile.dominantElement).toBe("Water");
    expect(profile.tasteGraph).toEqual(TASTE);
    expect(profile.social).toBeDefined();
    expect(profile.createdAt).toBe("2025-03-01T12:00:00.000Z");
    expect(profile.profile_layout).toEqual(["natalChart", "tasteGraph"]);

    // Private fields must not be present on the wire
    expect("birthData" in profile).toBe(false);
    expect("natalChart" in profile).toBe(false);
    expect("natalPositions" in profile).toBe(false);
    expect("dietary_preferences" in profile).toBe(false);
    expect("balances" in profile).toBe(false);
    expect("shareIdentity" in profile).toBe(false);
    expect(balanceQueryCount).toBe(0);

    // Concealed posts excluded; revealed posts included
    const activity = Array.isArray(profile.recentActivity) ? profile.recentActivity : [];
    const ids = activity.map((row) => (isJsonRecord(row) ? row.id : null));
    expect(ids).toEqual(["evt-revealed-v2", "evt-default-v2", "evt-legacy-revealed"]);
  });

  it("for a human UUID when share_identity is false: non-owner also hides default-named v2 posts", async () => {
    mockViewer = OTHER_USER_ID;
    mockProfileRows = [humanRow({ share_identity: false })];
    const { status, profile } = await callRoute(OWNER_ID);
    expect(status).toBe(200);
    if (!profile) throw new Error("expected profile");
    const activity = Array.isArray(profile.recentActivity) ? profile.recentActivity : [];
    const ids = activity.map((row) => (isJsonRecord(row) ? row.id : null));
    expect(ids).toEqual(["evt-revealed-v2", "evt-legacy-revealed"]);
  });

  it("for a human UUID seen by the owner: returns all private fields and all activity", async () => {
    mockViewer = OWNER_ID;
    const { status, profile } = await callRoute(OWNER_ID);
    expect(status).toBe(200);
    if (!profile) throw new Error("expected profile");

    expect(profile.birthData).toEqual({ date: "1990-11-14", time: "08:30", location: "Lisbon" });
    expect(profile.natalChart).toEqual({
      planets: { Sun: { sign: "scorpio", degree: 21.4 } },
      ascendant: "leo",
    });
    expect(profile.natalPositions).toEqual([{ planet: "Sun", sign: "scorpio", degree: 21.4, minutes: 24 }]);
    expect(profile.dietary_preferences).toEqual({ restrictions: ["vegetarian"], allergies: ["peanut"] });
    expect(profile.balances).toEqual({ spirit: 12.5, essence: 3, matter: 1, substance: 7.25 });
    expect(profile.shareIdentity).toBe(true);

    const activity = Array.isArray(profile.recentActivity) ? profile.recentActivity : [];
    expect(activity).toHaveLength(MIXED_FEED_ROWS.length);
  });

  it("returns 404 when looking up a human account by exact email", async () => {
    mockViewer = OWNER_ID; // even if authenticated, non-agent email lookup is disabled
    const { status, profile } = await callRoute("ada@example.com");
    expect(status).toBe(404);
    expect(profile).toBeNull();
    expect(profileQueryCount).toBe(0);
    expect(asolFetchCount).toBe(0);
  });

  it("looks a slug up on the agent domain only, whatever the stored flag says", async () => {
    mockProfileRows = [agentRow()];
    await callRoute("leonardo-da-vinci");
    expect(lastProfileSql).toContain("LOWER(u.email) LIKE '%@agentic.alchm.kitchen'");
    expect(lastProfileSql).not.toContain("@agents.alchm.kitchen");
    expect(lastProfileSql).not.toMatch(/is_agent[^,]*= true/);
  });

  it("returns 404 when a non-UUID slug resolves only to a human row in DB", async () => {
    // Defense-in-depth: even if DB returns a human row, non-UUID lookup rejects non-agents
    mockProfileRows = [humanRow()];
    const { status, profile } = await callRoute("ada");
    expect(status).toBe(404);
    expect(profile).toBeNull();
  });

  it.each([
    ["UUID", AGENT_ID],
    ["exact agent email", "leonardo-da-vinci@agentic.alchm.kitchen"],
    ["agent slug", "leonardo-da-vinci"],
  ])("for an agent account looked up by %s without auth: returns full public agent profile", async (_kind, lookupId) => {
    mockViewer = null;
    mockProfileRows = [agentRow()];
    mockAsolProfile = ASOL;
    const { status, profile } = await callRoute(lookupId);
    expect(status).toBe(200);
    if (!profile) throw new Error("expected agent profile");
    expect(profile.isAgent).toBe(true);
    expect(profile.handle).toBe("leonardo-da-vinci@agentic.alchm.kitchen");
    expect(profile.birthData).toEqual({ date: "1452-04-15", location: "Vinci" });
    expect(profile.natalChart).toEqual({ planets: { Sun: { sign: "taurus", degree: 2 } } });
    expect(profile.natalPositions).toEqual([{ planet: "Sun", sign: "taurus", degree: 2 }]);
    expect(profile.dietary_preferences).toEqual({ staples: ["bread"] });
    expect(profile.balances).toEqual({ spirit: 12.5, essence: 3, matter: 1, substance: 7.25 });
    expect(Array.isArray(profile.recentActivity) ? profile.recentActivity : []).toHaveLength(MIXED_FEED_ROWS.length);
  });
});

const PERSONAL_EMAIL = "greg-castro-1991@agentic.alchm.kitchen";

/** Accounts that look agent-like but belong, or may belong, to a person. */
const PRIVATE_ACCOUNTS: Array<[string, Record<string, unknown>]> = [
  ["a person flagged as an agent", { email: "ada@example.com", is_agent: true }],
  ["a legacy-domain account", { email: "ada@agents.alchm.kitchen", is_agent: true }],
  ["a real person's agent-domain account", { email: PERSONAL_EMAIL, is_agent: true }],
];

describe("GET /api/users/[userId] for agent-like personal accounts", () => {
  it.each(PRIVATE_ACCOUNTS)("keeps %s private from another user", async (_label, overrides) => {
    mockProfileRows = [humanRow(overrides)];
    mockViewer = OTHER_USER_ID;
    mockAsolProfile = ASOL;
    const { status, profile } = await callRoute(OWNER_ID);
    expect(status).toBe(200);
    if (!profile) throw new Error("expected profile");
    expect(profile.isAgent).toBe(false);
    expect(profile.handle).toBeNull();
    expect(profile.agentSlug).toBeNull();
    expect(profile.agentProfile).toBeNull();
    for (const field of ["birthData", "natalChart", "natalPositions", "dietary_preferences", "balances"]) {
      expect(field in profile).toBe(false);
    }
    expect(balanceQueryCount).toBe(0);
    expect(asolFetchCount).toBe(0);
  });

  it.each(PRIVATE_ACCOUNTS)("shows %s its own private fields", async (_label, overrides) => {
    mockProfileRows = [humanRow(overrides)];
    mockViewer = OWNER_ID;
    const { status, profile } = await callRoute(OWNER_ID);
    expect(status).toBe(200);
    expect(profile?.birthData).toEqual({ date: "1990-11-14", time: "08:30", location: "Lisbon" });
    expect(profile?.balances).toEqual({ spirit: 12.5, essence: 3, matter: 1, substance: 7.25 });
  });

  it.each([
    ["slug", "greg-castro-1991"],
    ["slug in another case", "Greg-Castro-1991"],
    ["email", PERSONAL_EMAIL],
  ])("returns 404 for the personal account looked up by %s", async (_label, lookupId) => {
    mockProfileRows = [humanRow({ email: PERSONAL_EMAIL, is_agent: true })];
    mockAsolProfile = ASOL;
    const { status, profile } = await callRoute(lookupId);
    expect(status).toBe(404);
    expect(profile).toBeNull();
    expect(asolFetchCount).toBe(0);
  });

  it.each([
    "greg-castro-1991",
    " Greg-Castro-1991 ",
    "x/../greg-castro-1991",
    "leonardo-da-vinci?include=all",
  ])("never asks the agents app about %j when no account matches", async (lookupId) => {
    mockProfileRows = [];
    mockAsolProfile = ASOL;
    const { status } = await callRoute(lookupId);
    expect(status).toBe(404);
    expect(asolFetchCount).toBe(0);
  });

  it("still serves an agents-app profile for a well-formed agent slug with no account", async () => {
    mockProfileRows = [];
    mockAsolProfile = ASOL;
    const { status, profile } = await callRoute("leonardo-da-vinci");
    expect(status).toBe(200);
    expect(profile?.name).toBe("Leonardo da Vinci");
    expect(asolFetchCount).toBe(1);
  });
});
