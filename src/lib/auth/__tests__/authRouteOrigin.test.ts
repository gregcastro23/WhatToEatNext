/**
 * @jest-environment node
 *
 * Both Auth.js route files hand next-auth a request addressed to the resolved
 * origin and never write `process.env`, so concurrent requests cannot shift
 * each other's URLs.
 *
 * The fake handler stands in for next-auth 5.0.0-beta.31: the origin is
 * `AUTH_URL ?? NEXTAUTH_URL` when that value is non-empty, else `req.url`'s
 * (`reqWithEnvURL`, next-auth/lib/env.js). It reads that only after every
 * request in the batch is in flight, so a process-wide write by any one of
 * them would show up in the others' redirects. The routes load only after the
 * recording env is in place, so a write through a reference to `process.env`
 * kept from load time is recorded as well.
 */
import { NextRequest } from "next/server";

const mockGate = { expected: 0, arrived: 0, open: Promise.resolve(), release: (): void => undefined };
const mockTouch = jest.fn();

async function mockAuthHandler(req: NextRequest): Promise<Response> {
  mockGate.arrived += 1;
  if (mockGate.arrived === mockGate.expected) mockGate.release();
  await mockGate.open;
  const envUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
  const origin = new URL(envUrl === undefined || envUrl === "" ? req.url : envUrl).origin;
  const redirectUri = `${origin}/api/auth/callback/google`;
  return new Response(null, {
    // Auth.js answers a session read with 200, signed in or not; only then
    // does the catch-all route schedule its session touch.
    status: new URL(req.url).pathname.endsWith("/session") ? 200 : 302,
    headers: {
      location: `https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=${encodeURIComponent(redirectUri)}`,
      "x-seen-url": req.url,
      "x-seen-forwarded-host": req.headers.get("x-forwarded-host") ?? "",
      "x-seen-forwarded-proto": req.headers.get("x-forwarded-proto") ?? "",
      "x-seen-body": req.method === "POST" ? await req.text() : "",
    },
  });
}

jest.mock("@/lib/auth/auth", () => ({
  handlers: {
    GET: (req: NextRequest) => mockAuthHandler(req),
    POST: (req: NextRequest) => mockAuthHandler(req),
  },
}));
jest.mock("@/lib/auth/sessionResponseTouch", () => ({
  scheduleTouchFromSessionResponse: (...args: unknown[]) => mockTouch(...args),
}));
jest.mock("next-auth/providers/google", () => ({ __esModule: true, default: jest.fn(() => ({ id: "google" })) }));

const DEPLOYMENT_HOST = "alchm-kitchen-ibcxpoe92-cookingwithcastro-llc.vercel.app";
const BRANCH_HOST = "alchm-kitchen-pro-git-fix-auth-cookingwithcastro-llc.vercel.app";
const originalEnv = process.env;
const writes: string[] = [];
let recorder: NodeJS.ProcessEnv | undefined;

function useEnv(overrides: NodeJS.ProcessEnv): void {
  recorder = new Proxy<NodeJS.ProcessEnv>(
    { ...originalEnv, AUTH_URL: undefined, NEXTAUTH_URL: undefined, ...overrides },
    {
      set(target, key, value): boolean {
        writes.push(`set ${String(key)}`);
        return Reflect.set(target, key, value);
      },
      deleteProperty(target, key): boolean {
        writes.push(`delete ${String(key)}`);
        return Reflect.deleteProperty(target, key);
      },
      defineProperty(target, key, descriptor): boolean {
        writes.push(`define ${String(key)}`);
        return Reflect.defineProperty(target, key, descriptor);
      },
    },
  );
  process.env = recorder;
}

interface AuthRoutes {
  readonly catchAll: typeof import("@/app/api/auth/[...nextauth]/route");
  readonly session: typeof import("@/app/api/auth/session/route");
}

async function loadRoutes(): Promise<AuthRoutes> {
  const box: { routes?: AuthRoutes } = {};
  await jest.isolateModulesAsync(async () => {
    box.routes = {
      catchAll: await import("@/app/api/auth/[...nextauth]/route"),
      session: await import("@/app/api/auth/session/route"),
    };
  });
  const { routes } = box;
  if (routes === undefined) throw new Error("auth routes did not load");
  return routes;
}

function armGate(expected: number): void {
  mockGate.expected = expected;
  mockGate.arrived = 0;
  mockGate.open = new Promise((resolve) => {
    mockGate.release = (): void => resolve();
  });
}

interface Seen {
  readonly redirectOrigin: string;
  readonly url: string;
  readonly forwardedHost: string;
  readonly forwardedProto: string;
  readonly body: string;
}

function seen(response: Response): Seen {
  const location = new URL(response.headers.get("location") ?? "");
  return {
    redirectOrigin: new URL(location.searchParams.get("redirect_uri") ?? "").origin,
    url: response.headers.get("x-seen-url") ?? "",
    forwardedHost: response.headers.get("x-seen-forwarded-host") ?? "",
    forwardedProto: response.headers.get("x-seen-forwarded-proto") ?? "",
    body: response.headers.get("x-seen-body") ?? "",
  };
}

function request(url: string, headers: Record<string, string> = {}, body?: string): NextRequest {
  const host = new URL(url).host;
  const allHeaders = { host, "x-forwarded-host": host, ...headers };
  return body === undefined
    ? new NextRequest(url, { headers: allHeaders })
    : new NextRequest(url, { method: "POST", body, headers: allHeaders });
}

beforeEach(() => {
  writes.length = 0;
  mockTouch.mockClear();
});

afterEach(() => {
  const current = process.env;
  const installed = recorder ?? originalEnv;
  process.env = originalEnv;
  recorder = undefined;
  // Replacing process.env, rather than writing to it, records nothing.
  expect(current).toBe(installed);
  expect(writes).toEqual([]);
});

describe("production: every concurrent request is pinned to https://alchm.kitchen", () => {
  beforeEach(() => {
    useEnv({ VERCEL_ENV: "production", NODE_ENV: "production" });
  });

  function pinned(path: string, body = ""): Seen {
    return {
      redirectOrigin: "https://alchm.kitchen",
      url: `https://alchm.kitchen${path}`,
      forwardedHost: "alchm.kitchen",
      forwardedProto: "https",
      body,
    };
  }

  it("apex sign-in, apex callback, an http vercel.app probe and a spoofed POST, all in flight at once", async () => {
    const { catchAll, session } = await loadRoutes();
    const body = "csrfToken=t0k&callbackUrl=%2Fshop";
    armGate(7);
    const responses = await Promise.all([
      catchAll.GET(request("https://alchm.kitchen/api/auth/signin/google")),
      catchAll.GET(request("https://alchm.kitchen/api/auth/callback/google?code=c&state=s")),
      catchAll.GET(request("http://alchm-kitchen-pro-abc.vercel.app/api/auth/providers", { "x-forwarded-proto": "http" })),
      catchAll.POST(request("https://alchm.kitchen/api/auth/signin/google", { "x-forwarded-host": "evil.example" }, body)),
      session.GET(request("https://www.alchm.kitchen/api/auth/session")),
      session.POST(request("https://alchm-kitchen-pro.vercel.app/api/auth/session", {}, '{"data":{}}')),
      catchAll.GET(request("https://alchm-kitchen-pro.vercel.app/api/auth/session")),
    ]);
    // The route handlers take Auth.js's __Secure-/__Host- cookie names from the
    // url's protocol, and auth()/middleware from forwardedProto, so the http
    // probe must reach Auth.js as https on both.
    expect(responses.map(seen)).toEqual([
      pinned("/api/auth/signin/google"),
      pinned("/api/auth/callback/google?code=c&state=s"),
      pinned("/api/auth/providers"),
      pinned("/api/auth/signin/google", body),
      pinned("/api/auth/session"),
      pinned("/api/auth/session", '{"data":{}}'),
      pinned("/api/auth/session"),
    ]);
    // Only the catch-all's 200 session read schedules a touch.
    expect(mockTouch).toHaveBeenCalledTimes(1);
    expect([process.env.AUTH_URL, process.env.NEXTAUTH_URL]).toEqual([undefined, undefined]);
  });
});

describe("preview: each concurrent request keeps its own validated host", () => {
  beforeEach(() => {
    useEnv({ VERCEL_ENV: "preview", NODE_ENV: "production", VERCEL_URL: DEPLOYMENT_HOST, VERCEL_BRANCH_URL: BRANCH_HOST });
  });

  it("deployment host, branch host, a spoofed host and a sibling preview never mix", async () => {
    const { catchAll, session } = await loadRoutes();
    armGate(4);
    const responses = await Promise.all([
      catchAll.GET(request(`https://${DEPLOYMENT_HOST}/api/auth/signin/google`)),
      session.GET(request(`https://${BRANCH_HOST}/api/auth/session`)),
      catchAll.POST(request(`https://${BRANCH_HOST}/api/auth/signin/google`, { "x-forwarded-host": "evil.example" }, "a=1")),
      catchAll.GET(request("https://alchm-kitchen-zzz999-cookingwithcastro-llc.vercel.app/api/auth/csrf")),
    ]);
    // The spoofed POST arrived with Host: the branch host; it falls back to the
    // deployment host instead of reflecting either header.
    expect(responses.map((response) => seen(response).redirectOrigin)).toEqual([
      `https://${DEPLOYMENT_HOST}`,
      `https://${BRANCH_HOST}`,
      `https://${DEPLOYMENT_HOST}`,
      `https://${DEPLOYMENT_HOST}`,
    ]);
    expect(responses.map((response) => seen(response).forwardedHost)).toEqual([
      DEPLOYMENT_HOST,
      BRANCH_HOST,
      DEPLOYMENT_HOST,
      DEPLOYMENT_HOST,
    ]);
  });
});

describe("development: loopback hosts keep their port, anything else gets localhost:3000", () => {
  beforeEach(() => {
    useEnv({ VERCEL_ENV: undefined, NODE_ENV: "development" });
  });

  it("keeps a loopback request's port and protocol and refuses a spoofed host", async () => {
    const { catchAll, session } = await loadRoutes();
    armGate(3);
    const responses = await Promise.all([
      catchAll.GET(request("http://localhost:3471/api/auth/signin/google")),
      session.GET(request("http://127.0.0.1:3472/api/auth/session")),
      catchAll.GET(request("http://localhost:3471/api/auth/csrf", { "x-forwarded-host": "evil.example" })),
    ]);
    // NextRequest reports 127.0.0.1 as localhost; the port is what was resolved.
    expect(responses.map((response) => seen(response).redirectOrigin)).toEqual([
      "http://localhost:3471",
      "http://localhost:3472",
      "http://localhost:3000",
    ]);
    expect(responses.map((response) => seen(response).forwardedHost)).toEqual([
      "localhost:3471",
      "127.0.0.1:3472",
      "localhost:3000",
    ]);
    expect(responses.map((response) => seen(response).forwardedProto)).toEqual(["http", "http", "http"]);
  });
});

describe("production session cookie in auth.config.ts", () => {
  // auth.config.ts builds this block from NODE_ENV at load and does not import
  // runtimeOrigin, so this guards the cookie invariant around this change
  // rather than any line of it. Auth.js picks its other cookie names from the
  // canonical url's protocol (forwardedProto in auth()/middleware), both
  // checked above.
  it("keeps its .alchm.kitchen domain, __Secure- name and secure flag", async () => {
    useEnv({ VERCEL_ENV: "production", NODE_ENV: "production" });
    const config: { cookies?: unknown } = {};
    await jest.isolateModulesAsync(async () => {
      config.cookies = (await import("../auth.config")).authConfig.cookies;
    });
    expect(config.cookies).toEqual({
      sessionToken: {
        name: "__Secure-authjs.session-token",
        options: { httpOnly: true, sameSite: "lax", path: "/", secure: true, domain: ".alchm.kitchen" },
      },
      pkceCodeVerifier: {
        name: "authjs.pkce.code_verifier",
        options: { httpOnly: true, sameSite: "lax", path: "/", secure: true, maxAge: 900 },
      },
    });
  });
});
