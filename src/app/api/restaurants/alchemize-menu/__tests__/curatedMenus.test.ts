/**
 * @jest-environment node
 *
 * Curated menus (the seeded partners, and any stored row marked curated) are
 * replaced only by an admin's POST. A GET writes no menu at all, and a POST that
 * carries a cookie needs an allowed origin. Viewing stays public. The real auth
 * helpers run; only the session and token verification behind them are faked.
 */
import { NextRequest } from "next/server";
import { ADMIN_EMAILS } from "@/lib/auth/adminEmails";
import {
  __resetValidateRequestTestLoaders,
  __setValidateRequestTestLoaders,
} from "@/lib/auth/validateRequest";
import { GET, POST } from "../route";

const mockJwtVerify = jest.fn();
jest.mock("jose", () => ({ jwtVerify: (...args: unknown[]) => mockJwtVerify(...args), errors: {} }));
jest.mock("@/lib/auth/agentsBridge", () => ({ resolveAgentsBridgeUser: async () => null }));

const mockRows = new Map<string, Record<string, unknown>>();
const mockDatabase = { readsFail: false, refusesWrites: false };
const mockExecuteQuery = jest.fn(async (sql: string, params: unknown[] = []) => {
  if (sql.includes("INSERT INTO restaurant_alchemized_menus")) {
    if (mockDatabase.refusesWrites) return { rows: [], rowCount: 0 };
    // As the statement does: a curated row keeps its type.
    const kept = mockRows.get(String(params[0]))?.source_type === "curated" ? "curated" : params[3];
    return { rows: [{ source_type: kept }], rowCount: 1 };
  }
  if (mockDatabase.readsFail) throw new Error("database unavailable");
  const row = mockRows.get(String(params[0]));
  return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
});
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockExecuteQuery(sql, params),
}));

const mockFetchPublicText = jest.fn();
jest.mock("@/lib/security/publicHttpFetch", () => ({
  ...jest.requireActual("@/lib/security/publicHttpFetch"),
  fetchPublicText: (...args: unknown[]) => mockFetchPublicText(...args),
}));

const BASE = "http://localhost:3000/api/restaurants/alchemize-menu";
const REFUSAL = "This menu is curated. Only an admin can replace it.";
const OTHER_SITE =
  "This request did not come from an allowed site, so nothing was changed. Use the menu dialog on alchm.kitchen.";
const UNCHECKED = "Could not check whether this menu is curated, so nothing was changed. Try again.";

type HeaderMap = Record<string, string>;

const COOKIE = { cookie: "authjs.session-token=test-session" };
/** What a browser sends with a submission from the menu dialog. */
const DIALOG = { ...COOKIE, origin: "https://alchm.kitchen" };

/** The submissions an admin can replace a curated menu with. */
const ADMIN_SUBMISSIONS: Array<[string, HeaderMap]> = [
  ["the dialog on alchm.kitchen", DIALOG],
  ["the dialog on www.alchm.kitchen", { ...COOKIE, origin: "https://www.alchm.kitchen" }],
  ["the dialog in local development", { ...COOKIE, origin: "http://localhost:3000" }],
  ["a client that sends no cookie", {}],
];

/** Submissions with a cookie but no allowed origin. */
const REFUSED_ORIGINS: Array<[string, HeaderMap]> = [
  ["no origin", COOKIE],
  ["an opaque origin", { ...COOKIE, origin: "null" }],
  ["another site", { ...COOKIE, origin: "https://example.com" }],
  ["another subdomain", { ...COOKIE, origin: "https://agents.alchm.kitchen" }],
  ["an unencrypted origin", { ...COOKIE, origin: "http://alchm.kitchen" }],
];

interface Session {
  id: string;
  email: string | undefined;
  role: string;
}

const [ADMIN_EMAIL] = ADMIN_EMAILS;
const ADMIN: Session = { id: "u_admin", email: ADMIN_EMAIL, role: "admin" };
const MEMBER: Session = { id: "u_member", email: "member@example.com", role: "user" };
/** Signed in, but not an admin: that takes the role and a listed email. */
const NON_ADMINS: Array<[string, Session]> = [
  ["a signed-in member", MEMBER],
  ["the admin role without a listed email", { id: "u_role", email: "ops@example.com", role: "admin" }],
  ["a listed email without the admin role", { id: "u_listed", email: ADMIN_EMAIL, role: "user" }],
];

const CALLERS: Array<[string, Session | null]> = [
  ["a signed-out viewer", null],
  ["a signed-in member", MEMBER],
  ["an admin", ADMIN],
];

/** Curated by id, by its stored row, or both. */
const CURATED: Array<[string, string, string]> = [
  ["a seeded partner", "partner_alchm_trattoria", "curated"],
  ["a partner overwritten earlier", "partner_sol_taqueria", "text_parsed"],
  ["another restaurant with a curated row", "r_house", "curated"],
];

const auth = jest.fn();
const userDb = { getUserById: jest.fn(), getUserByEmail: jest.fn() };

function signIn(session: Session | null): void {
  auth.mockResolvedValue(session ? { user: session } : null);
}

function store(restaurantId: string, sourceType: string): void {
  mockRows.set(restaurantId, {
    restaurant_id: restaurantId,
    restaurant_name: "Stored Kitchen",
    source_url: null,
    source_type: sourceType,
    elemental_signature: { Fire: 25, Water: 25, Earth: 25, Air: 25, dominant: "Fire" },
    top_ingredients: ["Garlic"],
    dishes: [{ id: "d1", name: "Stored Dish" }],
    summary: { archetype: "Kept", dishCount: 1, topTechnique: "Charred" },
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z",
  });
}

function submit(restaurantId: string, refresh = true, headers: HeaderMap = {}): Promise<Response> {
  return POST(
    new NextRequest(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ restaurantId, menuText: "Tomato Soup $6", refresh }),
    }),
  );
}

/** The menu dialog's save of a menu it showed that was not stored: no refresh. */
function save(restaurantId: string, headers: HeaderMap = DIALOG): Promise<Response> {
  return POST(
    new NextRequest(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ restaurantId, restaurantName: "Bistro", url: "https://bistro.example.com/menu" }),
    }),
  );
}

/** `site` is the browser's fetch metadata; null sends none. Next also runs GET for HEAD. */
function read(
  restaurantId: string,
  extra: Record<string, string> = {},
  site: string | null = "same-origin",
  method = "GET",
): Promise<Response> {
  const query = new URLSearchParams({ restaurantId, url: "https://bistro.example.com/menu", ...extra });
  const headers: HeaderMap = site === null ? {} : { "sec-fetch-site": site };
  return GET(new NextRequest(`${BASE}?${query.toString()}`, { method, headers }));
}

const view = (restaurantId: string) => read(restaurantId);
const refreshByGet = (restaurantId: string, site?: string | null, method?: string) =>
  read(restaurantId, { refresh: "true" }, site, method);

/** Every way an admin might ask to refresh a menu by its address. */
const ADDRESS_REFRESHES: Array<[string, string | null, string]> = [
  ["from this site", "same-origin", "GET"],
  ["from a related site", "same-site", "GET"],
  ["from another site", "cross-site", "GET"],
  ["without fetch metadata", null, "GET"],
  ["as a HEAD request", "same-origin", "HEAD"],
];

type Attempt = (restaurantId: string) => Promise<Response>;

/** Every way of asking to write a menu: only a POST can. */
const WRITE_ATTEMPTS: Array<[string, Attempt]> = [
  ["POST with refresh", (id) => submit(id)],
  ["POST without refresh", (id) => submit(id, false)],
  ["the dialog's save", (id) => save(id)],
];

/** The parameters of each menu write. */
function writes(): unknown[][] {
  return mockExecuteQuery.mock.calls
    .filter(([sql]) => sql.includes("INSERT INTO restaurant_alchemized_menus"))
    .map(([, params]) => params ?? []);
}

/** [stored source type, may replace a curated menu] of each write. */
function written(): unknown[][] {
  return writes().map((params) => [params[3], params[9]]);
}

/** The first menu write's SQL, on one line. */
function statement(): string {
  const [write] = mockExecuteQuery.mock.calls.filter(([sql]) => sql.includes("INSERT INTO"));
  return (write?.[0] ?? "").replace(/\s+/g, " ").trim();
}

/** A refusal that wrote nothing and read no menu page. */
async function expectRefused(res: Response, error: string): Promise<void> {
  expect(res.status).toBe(403);
  await expect(res.json()).resolves.toEqual({ success: false, error });
  expect(writes()).toEqual([]);
  expect(mockFetchPublicText).not.toHaveBeenCalled();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRows.clear();
  mockDatabase.readsFail = false;
  mockDatabase.refusesWrites = false;
  signIn(null);
  userDb.getUserById.mockImplementation(async (id: string) => ({ id, isActive: true }));
  userDb.getUserByEmail.mockResolvedValue(null);
  __setValidateRequestTestLoaders({
    authLoader: async () => auth,
    userDatabaseLoader: async () => userDb,
  });
  mockFetchPublicText.mockResolvedValue({
    status: 200,
    location: undefined,
    body: "<li>Page Dish $9</li><li>Side Plate $4</li>",
  });
});

afterEach(() => {
  __resetValidateRequestTestLoaders();
});

describe.each(CURATED)("a curated menu: %s", (_label, restaurantId, sourceType) => {
  beforeEach(() => store(restaurantId, sourceType));

  it.each(WRITE_ATTEMPTS)("asks a signed-out caller to sign in for %s", async (_how, attempt) => {
    expect((await attempt(restaurantId)).status).toBe(401);
    expect(writes()).toEqual([]);
  });

  describe.each(NON_ADMINS)("to %s", (_caller, session) => {
    beforeEach(() => signIn(session));

    it.each(WRITE_ATTEMPTS)("refuses %s", async (_how, attempt) => {
      await expectRefused(await attempt(restaurantId), REFUSAL);
    });
  });

  it.each([
    ["a signed-out viewer", null],
    ["a signed-in member", MEMBER],
    ["an admin", ADMIN],
  ])("shows %s the stored menu and writes nothing", async (_caller, session) => {
    signIn(session);
    const res = await view(restaurantId);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      success: true,
      stored: true,
      menu: { restaurantName: "Stored Kitchen", sourceType, dishes: [{ name: "Stored Dish" }] },
    });
    expect(writes()).toEqual([]);
  });

  it("tells a member using the dialog that only an admin can replace it", async () => {
    signIn(MEMBER);
    await expectRefused(await submit(restaurantId, true, DIALOG), REFUSAL);
  });

  it.each(ADMIN_SUBMISSIONS)("lets an admin replace it from %s", async (_from, headers) => {
    signIn(ADMIN);
    expect((await submit(restaurantId, true, headers)).status).toBe(200);
    expect(writes()).toHaveLength(1);
    expect(writes()[0]?.[9]).toBe(true);
  });

  describe.each(CALLERS)("sent refresh=true by %s", (_caller, session) => {
    beforeEach(() => signIn(session));

    it.each(ADDRESS_REFRESHES)("shows the stored menu and writes nothing %s", async (_how, site, method) => {
      const res = await refreshByGet(restaurantId, site, method);
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({ stored: true, menu: { restaurantName: "Stored Kitchen" } });
      expect(writes()).toEqual([]);
      expect(mockFetchPublicText).not.toHaveBeenCalled();
    });
  });

  describe.each(REFUSED_ORIGINS)("to an admin's cookie with %s", (_origin, headers) => {
    beforeEach(() => signIn(ADMIN));

    it.each([
      ["with refresh", true],
      ["without refresh", false],
    ])("refuses a POST %s", async (_how, refresh) => {
      await expectRefused(await submit(restaurantId, refresh, headers), OTHER_SITE);
    });
  });
});

describe("an admin signed in by bearer token", () => {
  const TOKEN = { authorization: "Bearer test-token" };
  const configured = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "unit-test-only";
    mockJwtVerify.mockResolvedValue({ payload: { userId: ADMIN.id, email: ADMIN_EMAIL, roles: ["admin"] } });
    store("r_house", "curated");
  });

  afterEach(() => {
    if (configured === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = configured;
  });

  it("replaces a curated menu when no cookie is sent", async () => {
    expect((await submit("r_house", true, TOKEN)).status).toBe(200);
    expect(written()).toEqual([["text_parsed", true]]);
  });

  it("needs an allowed origin once a cookie is sent too", async () => {
    await expectRefused(await submit("r_house", true, { ...TOKEN, ...COOKIE }), OTHER_SITE);
  });

  it("stores a member's ordinary menu when no cookie is sent", async () => {
    mockJwtVerify.mockResolvedValue({ payload: { userId: MEMBER.id, email: MEMBER.email, roles: ["user"] } });
    expect((await submit("r_new", false, TOKEN)).status).toBe(200);
    expect(written()).toEqual([["text_parsed", false]]);
  });
});

describe("keeping a replaced menu curated", () => {
  beforeEach(() => signIn(ADMIN));

  it.each(CURATED.slice(0, 2))(
    "stores %s as curated again",
    async (_label, restaurantId, sourceType) => {
      store(restaurantId, sourceType);
      const res = await submit(restaurantId);
      expect(written()).toEqual([["curated", true]]);
      await expect(res.json()).resolves.toMatchObject({ menu: { sourceType: "curated" } });
    },
  );

  it("has the database keep a curated row curated", async () => {
    store("r_house", "curated");
    await submit("r_house");
    expect(statement()).toContain(
      "source_type = CASE restaurant_alchemized_menus.source_type WHEN 'curated' THEN 'curated' ELSE EXCLUDED.source_type END",
    );
  });

  it("answers with the type the database kept", async () => {
    store("r_house", "curated");
    const res = await submit("r_house");
    expect(written()).toEqual([["text_parsed", true]]);
    await expect(res.json()).resolves.toMatchObject({ menu: { sourceType: "curated" } });
  });
});

// The check above can race, or be skipped by a later caller: the write guards itself.
it("has the database refuse a curated row to anyone but an admin", async () => {
  signIn(MEMBER);
  await submit("r_new");
  expect(statement()).toContain(
    "AND ($10::boolean OR restaurant_alchemized_menus.source_type IS DISTINCT FROM 'curated') RETURNING source_type",
  );
});

describe("a seeded partner with no stored menu", () => {
  const PARTNER = "partner_celestial_ramen";

  it.each([
    ["a signed-out viewer", null],
    ["a signed-in member", MEMBER],
    ["an admin", ADMIN],
  ])("shows %s what was read without storing it on a first view", async (_caller, session) => {
    signIn(session);
    const res = await view(PARTNER);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      stored: false,
      menu: { dishes: [{ name: "Page Dish" }, { name: "Side Plate" }] },
    });
    expect(writes()).toEqual([]);
  });

  it.each(WRITE_ATTEMPTS)("refuses a member's %s", async (_how, attempt) => {
    signIn(MEMBER);
    const res = await attempt(PARTNER);
    expect(res.status).toBe(403);
    expect(writes()).toEqual([]);
  });

  it.each(ADMIN_SUBMISSIONS)("lets an admin store it as curated from %s", async (_from, headers) => {
    signIn(ADMIN);
    expect((await submit(PARTNER, true, headers)).status).toBe(200);
    expect(written()).toEqual([["curated", true]]);
  });

  it("does not store it for an admin's GET with refresh=true", async () => {
    signIn(ADMIN);
    expect((await refreshByGet(PARTNER)).status).toBe(200);
    expect(writes()).toEqual([]);
  });

  it("refuses a member's save from the dialog before reading the page", async () => {
    signIn(MEMBER);
    await expectRefused(await save(PARTNER), REFUSAL);
  });

  it("stores an admin's save from the dialog as curated", async () => {
    signIn(ADMIN);
    expect((await save(PARTNER)).status).toBe(200);
    expect(written()).toEqual([["curated", true]]);
  });

  it("refuses to store it for an admin's cookie without an allowed origin", async () => {
    signIn(ADMIN);
    await expectRefused(await submit(PARTNER, true, COOKIE), OTHER_SITE);
  });
});

describe.each([
  ["with a stored menu", "r_stored", "html_semantic"],
  ["with no stored menu", "r_new", null],
])("an ordinary restaurant %s", (_label, restaurantId, sourceType) => {
  beforeEach(() => {
    if (sourceType) store(restaurantId, sourceType);
  });

  it.each(WRITE_ATTEMPTS)("asks a signed-out caller to sign in for %s", async (_how, attempt) => {
    expect((await attempt(restaurantId)).status).toBe(401);
    expect(writes()).toEqual([]);
  });

  it("shows a signed-out viewer the menu and writes nothing", async () => {
    const res = await view(restaurantId);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ stored: sourceType !== null });
    expect(writes()).toEqual([]);
  });

  it.each([
    ["a signed-in member", MEMBER, false],
    ["an admin", ADMIN, true],
  ])("stays open to %s", async (_caller, session, mayReplaceCurated) => {
    signIn(session);
    expect((await submit(restaurantId, true, DIALOG)).status).toBe(200);
    expect((await refreshByGet(restaurantId)).status).toBe(200);
    // Only the POST wrote.
    expect(written()).toEqual([["text_parsed", mayReplaceCurated]]);
  });

  describe.each(REFUSED_ORIGINS)("for a cookie with %s", (_origin, headers) => {
    it.each([
      ["a signed-in member", MEMBER],
      ["an admin", ADMIN],
    ])("refuses %s", async (_caller, session) => {
      signIn(session);
      await expectRefused(await submit(restaurantId, true, headers), OTHER_SITE);
      await expectRefused(await save(restaurantId, headers), OTHER_SITE);
    });
  });

  it.each([
    ["a signed-in member", MEMBER],
    ["an admin", ADMIN],
  ])("writes nothing when %s views it, with or without refresh=true", async (_caller, session) => {
    signIn(session);
    expect((await view(restaurantId)).status).toBe(200);
    expect((await refreshByGet(restaurantId)).status).toBe(200);
    expect(writes()).toEqual([]);
  });

  it.each([
    ["a signed-in member", MEMBER, false],
    ["an admin", ADMIN, true],
  ])("stores the dialog's save by %s only when there is no menu yet", async (_caller, session, mayReplaceCurated) => {
    signIn(session);
    expect((await save(restaurantId)).status).toBe(200);
    expect(written()).toEqual(sourceType ? [] : [["html_semantic", mayReplaceCurated]]);
    // A save never asks the database to replace a stored menu.
    expect(writes().map((params) => params[8])).toEqual(sourceType ? [] : [false]);
  });
});

describe("when the database cannot vouch for a menu", () => {
  it.each(WRITE_ATTEMPTS)("refuses a member's %s if the menu cannot be checked", async (_how, attempt) => {
    signIn(MEMBER);
    mockDatabase.readsFail = true;
    const res = await attempt("r_stored");
    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({ success: false, error: UNCHECKED });
    expect(writes()).toEqual([]);
    expect(mockFetchPublicText).not.toHaveBeenCalled();
  });

  it("still knows a partner is curated without reading anything", async () => {
    signIn(MEMBER);
    mockDatabase.readsFail = true;
    expect((await submit("partner_alchm_trattoria")).status).toBe(403);
    expect(mockExecuteQuery).not.toHaveBeenCalled();
  });

  it("does not need the check for an admin", async () => {
    signIn(ADMIN);
    mockDatabase.readsFail = true;
    expect((await submit("r_stored", true, DIALOG)).status).toBe(200);
    expect(written()).toEqual([["text_parsed", true]]);
  });

  it.each(CALLERS)("still shows %s a menu and writes nothing, even with refresh=true", async (_caller, session) => {
    signIn(session);
    mockDatabase.readsFail = true;
    const res = await refreshByGet("r_stored");
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ stored: false, menu: { dishes: [{ name: "Page Dish" }, {}] } });
    expect(writes()).toEqual([]);
  });

  it("answers 403 when the write itself refuses a member's POST", async () => {
    // The row became curated after it was checked.
    signIn(MEMBER);
    mockDatabase.refusesWrites = true;
    const res = await submit("r_stored");
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ success: false, error: REFUSAL });
    expect(written()).toHaveLength(1);
  });
});
