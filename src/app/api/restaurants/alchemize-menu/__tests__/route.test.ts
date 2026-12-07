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
const SITE_URL = "https://bistro.example.com/menu";
const SITE = encodeURIComponent(SITE_URL);
const COOKIE = { cookie: "authjs.session-token=test-session" };
const OTHER_SITE =
  "This request did not come from an allowed site, so nothing was changed. Use the menu dialog on alchm.kitchen.";

type HeaderMap = Record<string, string>;

function postRequest(body: Record<string, unknown>, headers: HeaderMap = {}): NextRequest {
  return new NextRequest(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

/** A view that names the restaurant's web page. */
function view(restaurantId: string, extra = "", headers: HeaderMap = {}, method = "GET"): Promise<Response> {
  return GET(new NextRequest(`${BASE}?restaurantId=${restaurantId}&url=${SITE}${extra}`, { method, headers }));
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

  describe("a GET writes nothing", () => {
    /** What a signed-in browser sends from our own pages. */
    const ON_SITE = { ...COOKIE, "sec-fetch-site": "same-origin" };

    it.each([
      ["a signed-out viewer", null, "same-origin"],
      ["a signed-in browser sent by another site", "user_menu_editor", "cross-site"],
      ["a signed-in browser sent by a related site", "user_menu_editor", "same-site"],
      ["a signed-in visit with no fetch metadata", "user_menu_editor", null],
      ["a signed-in viewer on this site", "user_menu_editor", "same-origin"],
      ["a signed-in viewer who typed the address", "user_menu_editor", "none"],
    ])("shows %s the menu read from the url without storing it", async (_label, userId, site) => {
      mockGetUserId.mockResolvedValue(userId);
      const res = await view("r_uncached", "", site ? { ...COOKIE, "sec-fetch-site": site } : COOKIE);
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({ success: true, menu: { dishes: [{ name: "House Soup" }] } });
      expect(mockFetchPublicText).toHaveBeenCalledTimes(1);
      expect(storedMenus()).toBe(0);
    });

    it.each(["empty", "document", "iframe", "image", "audio", "video", "script", "style", "object", "embed"])(
      "stores nothing for a same-origin GET with the fetch destination %s",
      async (destination) => {
        const res = await view("r_uncached", "", { ...ON_SITE, "sec-fetch-dest": destination });
        expect(res.status).toBe(200);
        expect(storedMenus()).toBe(0);
      },
    );

    it("stores nothing for a HEAD request", async () => {
      expect((await view("r_uncached", "", ON_SITE, "HEAD")).status).toBe(200);
      expect(storedMenus()).toBe(0);
    });

    it.each([
      ["a signed-out viewer", null],
      ["a signed-in viewer", "user_menu_editor"],
    ])("ignores refresh=true from %s when no menu is stored", async (_label, userId) => {
      mockGetUserId.mockResolvedValue(userId);
      const res = await view("r_uncached", "&refresh=true", ON_SITE);
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({ menu: { dishes: [{ name: "House Soup" }] } });
      expect(storedMenus()).toBe(0);
    });

    it("answers refresh=true with the stored menu, without reading the page again", async () => {
      const res = await view("partner_alchm_trattoria", "&refresh=true", ON_SITE);
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({ menu: { restaurantName: "Alchm Italian Trattoria" } });
      expect(mockFetchPublicText).not.toHaveBeenCalled();
      expect(storedMenus()).toBe(0);
    });

    it.each([
      ["a stored menu", "partner_alchm_trattoria", true],
      ["a menu read from the page", "r_uncached", false],
    ])("says whether the answer is stored: %s", async (_label, restaurantId, stored) => {
      await expect((await view(restaurantId)).json()).resolves.toMatchObject({ success: true, stored });
    });

    it("says a sample is not stored", async () => {
      mockFetchPublicText.mockResolvedValue({ status: 200, location: undefined, body: "<p>Welcome</p>" });
      await expect((await view("r_uncached")).json()).resolves.toMatchObject({
        stored: false,
        menu: { extractionFailed: true },
      });
      expect(storedMenus()).toBe(0);
    });
  });

  describe("where a submission may come from", () => {
    const SUBMISSION = { restaurantId: "r_uncached", restaurantName: "Bistro", url: SITE_URL };

    async function expectOtherSiteRefusal(res: Response): Promise<void> {
      expect(res.status).toBe(403);
      await expect(res.json()).resolves.toEqual({ success: false, error: OTHER_SITE });
      expect(mockExecuteQuery).not.toHaveBeenCalled();
      expect(mockFetchPublicText).not.toHaveBeenCalled();
    }

    async function expectStored(res: Response): Promise<void> {
      expect(res.status).toBe(200);
      expect(storedMenus()).toBe(1);
    }

    it.each([
      ["with no origin", {}],
      ["with an opaque origin", { origin: "null" }],
      ["from another site", { origin: "https://example.com" }],
      ["from a sibling subdomain", { origin: "https://agents.alchm.kitchen" }],
      ["from a nested sibling subdomain", { origin: "https://api.agents.alchm.kitchen" }],
      ["from a look-alike host", { origin: "https://alchm.kitchen.example.com" }],
      ["from an unencrypted origin", { origin: "http://alchm.kitchen" }],
    ])("refuses a POST with a cookie %s before anything is read", async (_from, headers) => {
      await expectOtherSiteRefusal(await POST(postRequest(SUBMISSION, { ...COOKIE, ...headers })));
    });

    it("gives a signed-out POST from another site the same refusal", async () => {
      mockGetUserId.mockResolvedValue(null);
      const headers = { ...COOKIE, origin: "https://example.com" };
      await expectOtherSiteRefusal(await POST(postRequest(SUBMISSION, headers)));
    });

    it.each(["https://alchm.kitchen", "https://www.alchm.kitchen", "http://localhost:3000"])(
      "stores a POST with a cookie from %s",
      async (origin) => {
        await expectStored(await POST(postRequest(SUBMISSION, { ...COOKIE, origin })));
      },
    );

    it.each([
      ["no origin", {}],
      ["another origin", { origin: "https://agents.alchm.kitchen" }],
    ])("stores a bearer POST that carries no cookie and has %s", async (_label, headers) => {
      const bearer = { authorization: "Bearer test-token", ...headers };
      await expectStored(await POST(postRequest(SUBMISSION, bearer)));
    });

    it("refuses a bearer POST that also carries a cookie from another origin", async () => {
      const headers = { ...COOKIE, authorization: "Bearer test-token", origin: "https://agents.alchm.kitchen" };
      await expectOtherSiteRefusal(await POST(postRequest(SUBMISSION, headers)));
    });

    describe("on a preview deployment", () => {
      const environment = process.env;

      beforeEach(() => {
        process.env = {
          ...environment,
          NODE_ENV: "production",
          VERCEL_ENV: "preview",
          VERCEL_URL: "wten-abc123-team.vercel.app",
          VERCEL_BRANCH_URL: "wten-git-menus-team.vercel.app",
        };
      });

      afterEach(() => {
        process.env = environment;
      });

      it.each(["https://wten-abc123-team.vercel.app", "https://wten-git-menus-team.vercel.app"])(
        "stores a POST with a cookie from this deployment's own address %s",
        async (origin) => {
          await expectStored(await POST(postRequest(SUBMISSION, { ...COOKIE, origin })));
        },
      );

      it.each(["https://another-app.vercel.app", "https://agents.alchm.kitchen", "http://localhost:3000"])(
        "refuses a POST with a cookie from %s",
        async (origin) => {
          await expectOtherSiteRefusal(await POST(postRequest(SUBMISSION, { ...COOKIE, origin })));
        },
      );
    });
  });
});
