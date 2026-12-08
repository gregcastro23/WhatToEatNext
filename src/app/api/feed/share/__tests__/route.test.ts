/**
 * @jest-environment node
 *
 * A share stores only the fields its type uses; the server alone sets card and
 * photo fields.
 */
import { NextRequest } from "next/server";
import { feedDatabase } from "@/services/feedDatabaseService";
import { POST } from "../route";

const mockPhoto = "https://assets.alchm.kitchen/cook-photos/user-1/a.jpg";

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: jest.fn(() => Promise.resolve({ id: "user-1", profile: {} })),
}));
jest.mock("@/lib/rateLimit", () => ({ rateLimit: jest.fn(() => Promise.resolve({ allowed: true })) }));
jest.mock("@/services/feedDatabaseService", () => ({
  feedDatabase: { createEvent: jest.fn(() => Promise.resolve(true)) },
}));
jest.mock("@/services/QuestService", () => ({ questService: { reportEvent: jest.fn(() => Promise.resolve([])) } }));
jest.mock("@/lib/feed/cookPhotoStorage", () => ({ storeCookPhoto: jest.fn(() => Promise.resolve(mockPhoto)) }));
jest.mock("@/lib/feed/cookCard", () => ({
  buildCookCardIdentity: jest.fn(() => Promise.resolve({ persona: "p", signature: null, transitLine: "t" })),
}));
jest.mock("@/lib/feed/lunarTables", () => ({ nextLunarTable: jest.fn(() => null) }));

const share = (body: unknown): Promise<Response> =>
  POST(new NextRequest("http://localhost/api/feed/share", { method: "POST", body: JSON.stringify(body) }));

const stored = (): unknown => jest.mocked(feedDatabase.createEvent).mock.calls[0]?.[2];

const HOSTILE = {
  card: "cooked",
  photoUrl: "/api/x",
  photoUrls: ["/api/x"],
  tableId: "x",
  versionPath: "/api/x",
  source: "catalog_review",
};

beforeEach(() => jest.clearAllMocks());

describe("POST /api/feed/share payloads", () => {
  it("stores only a recipe share's own fields", async () => {
    const res = await share({ shareType: "recipe", payload: { recipeName: "Soup", recipeId: "cosmic-1", ...HOSTILE } });

    expect(res.status).toBe(200);
    expect(stored()).toEqual({ recipeName: "Soup", recipeId: "cosmic-1" });
  });

  it("keeps a cooked share's own fields and the server's card and photo", async () => {
    const payload = { recipeName: "Soup", recipeId: "r-1", rating: 4, photoDataUrl: "data:image/png;base64,AA==", ...HOSTILE };
    const res = await share({ shareType: "cooked", payload });

    expect(res.status).toBe(200);
    expect(stored()).toEqual({
      recipeName: "Soup",
      recipeId: "r-1",
      rating: 4,
      card: "cooked",
      persona: "p",
      signature: null,
      transitLine: "t",
      photoUrl: mockPhoto,
      tableKey: null,
    });
  });

  it.each([
    ["menu", { menuTitle: "Week", weekStartDate: "2026-11-30", mealCount: 5 }],
    ["preferences", { dietaryRestrictions: ["vegan"], preferredCuisines: ["Thai"] }],
  ])("keeps every field a %s share sends", async (shareType, payload) => {
    await share({ shareType, payload: { ...payload, ...HOSTILE } });

    expect(stored()).toEqual(payload);
  });

  it.each(["../../api/x", "a/b", "..", 7])("refuses the recipe id %p", async (recipeId) => {
    const res = await share({ shareType: "recipe", payload: { recipeName: "Soup", recipeId } });

    expect(res.status).toBe(400);
    expect(feedDatabase.createEvent).not.toHaveBeenCalled();
  });

  it("refuses an oversized payload", async () => {
    const res = await share({ shareType: "menu", payload: { menuTitle: "x".repeat(501) } });

    expect(res.status).toBe(400);
    expect(feedDatabase.createEvent).not.toHaveBeenCalled();
  });
});
