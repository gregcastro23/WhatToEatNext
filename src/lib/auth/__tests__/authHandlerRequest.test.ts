/**
 * @jest-environment node
 *
 * Two wirings around the pure resolver: the Auth.js route helper's
 * once-per-instance AUTH_URL report, and middleware handing NextAuth a
 * canonical request without consuming the body the page still needs.
 *
 * Both modules load only after the recording env is in place, so a write to
 * `process.env`, direct or through a reference kept from load time, fails
 * afterEach, as does replacing `process.env` outright.
 */
import { NextRequest } from "next/server";

const mockLogError = jest.fn();
const mockMiddlewareAuth = jest.fn((_request: NextRequest): Response | undefined => undefined);

jest.mock("@/utils/logger", () => ({
  createLogger: () => ({
    error: (...args: unknown[]) => mockLogError(...args),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    log: jest.fn(),
  }),
}));
jest.mock("next-auth", () => ({
  __esModule: true,
  default: () => ({ auth: () => (request: NextRequest) => mockMiddlewareAuth(request) }),
}));
jest.mock("next-auth/providers/google", () => ({ __esModule: true, default: jest.fn(() => ({ id: "google" })) }));
jest.mock("@/lib/auth/sessionTouch", () => ({ scheduleSessionTouch: jest.fn() }));

const DEPLOYMENT_HOST = "alchm-kitchen-ibcxpoe92-cookingwithcastro-llc.vercel.app";
const BRANCH_HOST = "alchm-kitchen-pro-git-fix-auth-cookingwithcastro-llc.vercel.app";
const PRODUCTION: NodeJS.ProcessEnv = { VERCEL_ENV: "production", NODE_ENV: "production" };
const PREVIEW: NodeJS.ProcessEnv = {
  VERCEL_ENV: "preview",
  NODE_ENV: "production",
  VERCEL_URL: DEPLOYMENT_HOST,
  VERCEL_BRANCH_URL: BRANCH_HOST,
};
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

function hostRequest(url: string, init: { method?: string; body?: string } = {}): NextRequest {
  const host = new URL(url).host;
  return new NextRequest(url, { ...init, headers: { host, "x-forwarded-host": host } });
}

async function loadFresh<T>(load: () => Promise<T>): Promise<T> {
  const box: { value?: T } = {};
  await jest.isolateModulesAsync(async () => {
    box.value = await load();
  });
  const { value } = box;
  if (value === undefined) throw new Error("module did not load");
  return value;
}

async function freshAuthHandlerRequest(): Promise<(request: NextRequest) => NextRequest> {
  return (await loadFresh(() => import("../authHandlerRequest"))).authHandlerRequest;
}

beforeEach(() => {
  writes.length = 0;
  mockLogError.mockClear();
  mockMiddlewareAuth.mockClear();
});

afterEach(() => {
  const current = process.env;
  const installed = recorder ?? originalEnv;
  process.env = originalEnv;
  recorder = undefined;
  expect(current).toBe(installed);
  expect(writes).toEqual([]);
});

describe("authHandlerRequest", () => {
  it("returns the request re-addressed to the canonical origin", async () => {
    useEnv(PRODUCTION);
    const authHandlerRequest = await freshAuthHandlerRequest();
    const canonical = authHandlerRequest(hostRequest("https://alchm-kitchen-pro.vercel.app/api/auth/csrf"));
    expect(canonical.url).toBe("https://alchm.kitchen/api/auth/csrf");
    expect(mockLogError).not.toHaveBeenCalled();
  });

  it("logs an AUTH_URL that overrides the canonical origin, once per instance", async () => {
    useEnv({ ...PRODUCTION, AUTH_URL: "https://www.alchm.kitchen" });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest("https://alchm.kitchen/api/auth/signin/google"));
    authHandlerRequest(hostRequest("https://alchm.kitchen/api/auth/session"));
    expect(mockLogError).toHaveBeenCalledTimes(1);
    expect(mockLogError).toHaveBeenCalledWith(
      "AUTH_URL=https://www.alchm.kitchen overrides this request's Auth.js origin https://alchm.kitchen",
    );
  });

  it("logs a static NEXTAUTH_URL too, which next-auth applies when AUTH_URL is unset", async () => {
    useEnv({ ...PRODUCTION, NEXTAUTH_URL: "https://alchm-kitchen-pro.vercel.app" });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest("https://alchm.kitchen/api/auth/signin/google"));
    expect(mockLogError).toHaveBeenCalledWith(
      "NEXTAUTH_URL=https://alchm-kitchen-pro.vercel.app overrides this request's Auth.js origin https://alchm.kitchen",
    );
  });

  it("logs an AUTH_URL next-auth cannot parse once per instance too, and leaves it in place", async () => {
    useEnv({ ...PRODUCTION, AUTH_URL: "alchm.kitchen", NEXTAUTH_URL: "https://alchm-kitchen-pro.vercel.app" });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest("https://alchm.kitchen/api/auth/session"));
    authHandlerRequest(hostRequest("https://alchm.kitchen/api/auth/csrf"));
    expect(mockLogError).toHaveBeenCalledTimes(1);
    expect(mockLogError).toHaveBeenCalledWith("AUTH_URL is not an http(s) URL, so every Auth.js route handler throws");
    expect(process.env.AUTH_URL).toBe("alchm.kitchen");
  });

  it("stays silent when AUTH_URL names the canonical origin", async () => {
    useEnv({ ...PRODUCTION, AUTH_URL: "https://alchm.kitchen" });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest("https://alchm-kitchen-pro.vercel.app/api/auth/session"));
    expect(mockLogError).not.toHaveBeenCalled();
  });

  it("keeps checking until a request actually disagrees", async () => {
    useEnv({ ...PREVIEW, AUTH_URL: `https://${DEPLOYMENT_HOST}` });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest(`https://${DEPLOYMENT_HOST}/api/auth/session`));
    expect(mockLogError).not.toHaveBeenCalled();
    authHandlerRequest(hostRequest(`https://${BRANCH_HOST}/api/auth/session`));
    authHandlerRequest(hostRequest(`https://${BRANCH_HOST}/api/auth/csrf`));
    expect(mockLogError).toHaveBeenCalledTimes(1);
    expect(mockLogError).toHaveBeenCalledWith(
      `AUTH_URL=https://${DEPLOYMENT_HOST} overrides this request's Auth.js origin https://${BRANCH_HOST}`,
    );
  });

  it("compares AUTH_URL with the canonical origin, not the one the request arrived on", async () => {
    useEnv({ ...PRODUCTION, AUTH_URL: "https://alchm-kitchen-pro.vercel.app" });
    const authHandlerRequest = await freshAuthHandlerRequest();
    authHandlerRequest(hostRequest("https://alchm-kitchen-pro.vercel.app/api/auth/session"));
    expect(mockLogError).toHaveBeenCalledWith(
      "AUTH_URL=https://alchm-kitchen-pro.vercel.app overrides this request's Auth.js origin https://alchm.kitchen",
    );
  });
});

describe("middleware", () => {
  function received(): NextRequest {
    const [call] = mockMiddlewareAuth.mock.calls;
    if (call === undefined) throw new Error("NextAuth middleware was not called");
    return call[0];
  }

  it("hands NextAuth the canonical origin and leaves the body to the page", async () => {
    useEnv(PRODUCTION);
    const middleware = (await loadFresh(() => import("@/middleware"))).default;
    const original = hostRequest("https://alchm-kitchen-pro.vercel.app/profile?tab=1", { method: "POST", body: "action=save" });
    await middleware(original);
    const seen = received();
    expect(seen.url).toBe("https://alchm.kitchen/profile?tab=1");
    expect(seen.nextUrl.origin).toBe("https://alchm.kitchen");
    expect(seen.headers.get("x-forwarded-host")).toBe("alchm.kitchen");
    expect(seen.method).toBe("POST");
    expect(seen.body).toBeNull();
    await expect(original.text()).resolves.toBe("action=save");
  });

  it("keeps a preview request on its own validated host", async () => {
    useEnv(PREVIEW);
    const middleware = (await loadFresh(() => import("@/middleware"))).default;
    await middleware(hostRequest(`https://${BRANCH_HOST}/admin`));
    expect(received().nextUrl.origin).toBe(`https://${BRANCH_HOST}`);
  });
});
