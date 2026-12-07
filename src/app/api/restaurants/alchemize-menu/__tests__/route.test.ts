import { GET, POST } from "../route";
import { NextRequest } from "next/server";

const mockExecuteQuery = jest.fn(async (_query: string, params?: unknown[]) => {
  if (params && params[0] === "partner_alchm_trattoria") {
    return {
      rows: [
        {
          restaurant_id: "partner_alchm_trattoria",
          restaurant_name: "Alchm Italian Trattoria",
          source_url: "https://alchm-trattoria.example.com/menu",
          source_type: "partner_seeded",
          elemental_signature: { Fire: 15, Water: 25, Earth: 45, Air: 15, dominant: "Earth" },
          top_ingredients: [
            "Black Truffle",
            "Parmigiano-Reggiano",
            "Egg Tagliolini",
            "Mountain Butter",
            "San Marzano Tomatoes",
          ],
          dishes: [
            {
              id: "dish_tagliolini_truffle",
              name: "Tagliolini al Tartufo Nero",
              category: "Primi",
              description:
                "Handmade egg tagliolini with fresh black winter truffle, mountain butter, and 24-month Parmigiano-Reggiano.",
              price: "$28.00",
              ingredients: ["Black Truffle", "Parmigiano-Reggiano", "Egg Tagliolini", "Mountain Butter"],
              elementalProfile: { Fire: 0, Water: 15, Earth: 70, Air: 15 },
              dominantElement: "Earth",
              techniques: ["Hand-Rolled", "Emulsified"],
              textures: ["Velvety", "Al Dente"],
              dietaryTags: ["Vegetarian"],
            },
          ],
          summary: {
            archetype: "The Earth Sanctuary Hearth",
            dishCount: 1,
            dominantElement: "Earth",
            dominantPct: 45,
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
    };
  }
  return { rows: [] };
});

jest.mock("@/lib/database/connection", () => ({
  executeQuery: (query: string, params?: unknown[]) => mockExecuteQuery(query, params),
}));

const mockGetUserId = jest.fn();
jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: (...args: unknown[]) => mockGetUserId(...args),
  // No caller here is an admin; curatedMenus.test.ts covers who is.
  validateAdminRequest: async () => ({ error: new Response(null, { status: 403 }) }),
}));

const mockFetchPublicText = jest.fn();
jest.mock("@/lib/security/publicHttpFetch", () => ({
  ...jest.requireActual("@/lib/security/publicHttpFetch"),
  fetchPublicText: (...args: unknown[]) => mockFetchPublicText(...args),
}));

const BASE = "http://localhost:3000/api/restaurants/alchemize-menu";
const SITE = encodeURIComponent("https://bistro.example.com/menu");

function postRequest(body: Record<string, unknown>): NextRequest {
  return new NextRequest(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function storedMenus(): number {
  return mockExecuteQuery.mock.calls.filter(([query]) =>
    query.includes("INSERT INTO restaurant_alchemized_menus"),
  ).length;
}

describe("Restaurant Menu Alchemy API (/api/restaurants/alchemize-menu)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUserId.mockResolvedValue("user_menu_editor");
    // A page with a dish: only a menu that was read can be stored.
    mockFetchPublicText.mockResolvedValue({ status: 200, location: undefined, body: "<li>House Soup $6</li>" });
  });

  it("GET /api/restaurants/alchemize-menu returns 400 when restaurantId is missing", async () => {
    const req = new NextRequest("http://localhost:3000/api/restaurants/alchemize-menu");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.error).toContain("restaurantId");
  });

  it("GET /api/restaurants/alchemize-menu returns seeded alchemized menu for partner", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/restaurants/alchemize-menu?restaurantId=partner_alchm_trattoria",
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.menu.restaurantName).toBe("Alchm Italian Trattoria");
    expect(data.menu.topIngredients).toContain("Black Truffle");
    expect(data.menu.dishes.length).toBeGreaterThan(0);
    expect(data.menu.elementalSignature.dominant).toBe("Earth");
  });

  it("POST /api/restaurants/alchemize-menu returns 400 on missing restaurantId", async () => {
    const req = new NextRequest("http://localhost:3000/api/restaurants/alchemize-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.success).toBe(false);
  });

  it("POST /api/restaurants/alchemize-menu alchemizes dishes from menu text and returns deconstructed ingredients", async () => {
    const menuText = `
Starters:
Charred Octopus: Spanish octopus with smoked paprika, meyer lemon, and crispy fingerling potatoes. $18
Mains:
Wild Truffle Tagliatelle: Handmade pasta with black winter truffle, mountain butter, and parmigiano-reggiano. $26
    `;

    const req = new NextRequest("http://localhost:3000/api/restaurants/alchemize-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: "test_bistro_alchemy",
        restaurantName: "Bistro Alchemy",
        menuText,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.menu.restaurantId).toBe("test_bistro_alchemy");
    expect(data.menu.dishes.length).toBe(2);
    expect(data.menu.topIngredients).toContain("Black Truffle");
    expect(data.menu.dishes[1].techniques).toContain("Hand-Rolled");
  });

  describe("who may write a restaurant's menu", () => {
    it("refuses a signed-out submission before reading or fetching anything", async () => {
      mockGetUserId.mockResolvedValue(null);
      const res = await POST(postRequest({ restaurantId: "r_1", menuText: "Soup: broth. $5" }));
      expect(res.status).toBe(401);
      expect(mockExecuteQuery).not.toHaveBeenCalled();
    });

    it("refuses a signed-out refresh", async () => {
      mockGetUserId.mockResolvedValue(null);
      const res = await GET(new NextRequest(`${BASE}?restaurantId=r_1&url=${SITE}&refresh=true`));
      expect(res.status).toBe(401);
      expect(mockExecuteQuery).not.toHaveBeenCalled();
      expect(mockFetchPublicText).not.toHaveBeenCalled();
    });

    it.each([
      ["a signed-out viewer", null, "same-origin", 0],
      ["a signed-in browser sent by another site", "user_menu_editor", "cross-site", 0],
      ["a signed-in visit with no fetch metadata", "user_menu_editor", null, 0],
      ["a signed-in viewer on this site", "user_menu_editor", "same-origin", 1],
    ])("shows %s the menu, storing it only from our own page", async (_label, userId, site, writes) => {
      mockGetUserId.mockResolvedValue(userId);
      const res = await GET(
        new NextRequest(`${BASE}?restaurantId=r_uncached&url=${SITE}`, {
          headers: site ? { "sec-fetch-site": site } : {},
        }),
      );
      expect(res.status).toBe(200);
      expect(mockFetchPublicText).toHaveBeenCalledTimes(1);
      expect(storedMenus()).toBe(writes);
    });

    it.each(["file:///etc/passwd", "http://169.254.169.254/latest/meta-data/"])(
      "ignores %s on a view and stores nothing",
      async (url) => {
        const res = await GET(
          new NextRequest(`${BASE}?restaurantId=r_uncached&refresh=true&url=${encodeURIComponent(url)}`, {
            headers: { "sec-fetch-site": "same-origin" },
          }),
        );
        expect(res.status).toBe(200);
        await expect(res.json()).resolves.toMatchObject({ menu: { sourceUrl: null } });
        expect(mockFetchPublicText).not.toHaveBeenCalled();
        expect(storedMenus()).toBe(0);
      },
    );

    it("refuses an address longer than any menu page's", async () => {
      const res = await POST(postRequest({ restaurantId: "r_1", url: `https://example.com/${"a".repeat(3000)}` }));
      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toMatchObject({ error: "Validation error" });
      expect(mockFetchPublicText).not.toHaveBeenCalled();
    });

    it.each([
      "http://169.254.169.254/latest/meta-data/",
      "http://localhost:3000/admin",
      "file:///etc/passwd",
    ])("refuses the internal address %s", async (url) => {
      const res = await POST(postRequest({ restaurantId: "r_1", url }));
      expect(res.status).toBe(400);
      expect(mockFetchPublicText).not.toHaveBeenCalled();
      expect(storedMenus()).toBe(0);
    });
  });
});
