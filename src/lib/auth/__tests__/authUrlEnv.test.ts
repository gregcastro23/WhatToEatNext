/**
 * @jest-environment node
 *
 * The AUTH_URL / NEXTAUTH_URL contract: which variables are read, when a
 * static value is reported, and that no auth path writes `process.env`.
 *
 * Each witness loads its module only after the recording env is in place, so
 * a module that keeps a reference to `process.env` from load time writes
 * through the recorder, not past it, and one that replaces `process.env`
 * fails the identity check. The route handlers and middleware have the same
 * witness in authRouteOrigin.test.ts and authHandlerRequest.test.ts.
 */
import { NextRequest } from "next/server";
import {
  CANONICAL_PRODUCTION_ORIGIN,
  authUrlEnvConflict,
  readAuthOriginEnv,
  type AuthOriginEnv,
} from "../runtimeOrigin";

jest.mock("jose", () => ({
  jwtVerify: jest.fn(),
  errors: {
    JWTExpired: class extends Error {},
    JWSInvalid: class extends Error {},
    JWTInvalid: class extends Error {},
  },
}));

const DEPLOYMENT_HOST = "alchm-kitchen-ibcxpoe92-cookingwithcastro-llc.vercel.app";
const BRANCH_HOST = "alchm-kitchen-pro-git-fix-auth-cookingwithcastro-llc.vercel.app";
// ProcessEnv, not AuthOriginEnv: these are also spread into `process.env`,
// whose NODE_ENV Next types as a required literal union.
const PRODUCTION: NodeJS.ProcessEnv = { VERCEL_ENV: "production", NODE_ENV: "production" };
const PREVIEW: NodeJS.ProcessEnv = {
  VERCEL_ENV: "preview",
  NODE_ENV: "production",
  VERCEL_URL: DEPLOYMENT_HOST,
  VERCEL_BRANCH_URL: BRANCH_HOST,
};
const DEVELOPMENT: NodeJS.ProcessEnv = { NODE_ENV: "development" };
const THROWS = "is not an http(s) URL, so every Auth.js route handler throws";
const OVERRIDES = "overrides this request's Auth.js origin";

const originalEnv = process.env;
const writes: string[] = [];

function recordEnv(values: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const recorder = new Proxy<NodeJS.ProcessEnv>(
    { ...originalEnv, AUTH_URL: undefined, NEXTAUTH_URL: undefined, ...values },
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
  return recorder;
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

beforeEach(() => {
  writes.length = 0;
});

afterEach(() => {
  process.env = originalEnv;
});

describe("authUrlEnvConflict", () => {
  it.each<[AuthOriginEnv, string]>([
    [PRODUCTION, CANONICAL_PRODUCTION_ORIGIN],
    [{ ...PRODUCTION, AUTH_URL: "https://alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN],
    [{ ...PRODUCTION, AUTH_URL: "https://alchm.kitchen/api/auth" }, CANONICAL_PRODUCTION_ORIGIN],
    [PREVIEW, `https://${DEPLOYMENT_HOST}`],
    [{ ...DEVELOPMENT, AUTH_URL: "http://localhost:3000" }, "http://localhost:3000"],
    // NextURL reports 127.x.x.x and [::1] as localhost, on both sides.
    [{ ...DEVELOPMENT, NEXTAUTH_URL: "http://127.0.0.1:3471" }, "http://localhost:3471"],
    [{ ...DEVELOPMENT, AUTH_URL: "http://[::1]:3471" }, "http://localhost:3471"],
    [{ ...DEVELOPMENT, AUTH_URL: "http://localhost:3471" }, "http://127.0.0.1:3471"],
    // NextURL rewrites the first loopback literal anywhere in the host.
    [{ ...PREVIEW, AUTH_URL: "https://127.0.0.1-git-x-team.vercel.app" }, "https://localhost-git-x-team.vercel.app"],
    // next-auth treats an empty value as unset, and an empty AUTH_URL still
    // hides NEXTAUTH_URL (`"" ?? NEXTAUTH_URL` is ""), so neither applies.
    [{ ...PRODUCTION, AUTH_URL: "" }, CANONICAL_PRODUCTION_ORIGIN],
    [{ ...PRODUCTION, NEXTAUTH_URL: "" }, CANONICAL_PRODUCTION_ORIGIN],
    [{ ...PRODUCTION, AUTH_URL: "", NEXTAUTH_URL: "https://alchm-kitchen-pro.vercel.app" }, CANONICAL_PRODUCTION_ORIGIN],
  ])("accepts %j for %s", (env, resolved) => {
    expect(authUrlEnvConflict(env, resolved)).toBeNull();
  });

  it.each<[AuthOriginEnv, string, string]>([
    [{ ...PRODUCTION, AUTH_URL: "https://www.alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL=https://www.alchm.kitchen ${OVERRIDES} https://alchm.kitchen`],
    [{ ...PRODUCTION, NEXTAUTH_URL: "https://alchm-kitchen-pro.vercel.app" }, CANONICAL_PRODUCTION_ORIGIN, `NEXTAUTH_URL=https://alchm-kitchen-pro.vercel.app ${OVERRIDES} https://alchm.kitchen`],
    [{ ...PRODUCTION, AUTH_URL: "https://www.alchm.kitchen", NEXTAUTH_URL: "https://alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL=https://www.alchm.kitchen ${OVERRIDES} https://alchm.kitchen`],
    [{ ...PRODUCTION, AUTH_URL: "http://alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL=http://alchm.kitchen ${OVERRIDES} https://alchm.kitchen`],
    // The origin, never the raw value: a path (or userinfo) stays out of the log.
    [{ ...PRODUCTION, AUTH_URL: "https://WWW.alchm.kitchen/api/auth/" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL=https://www.alchm.kitchen ${OVERRIDES} https://alchm.kitchen`],
    [{ ...PRODUCTION, AUTH_URL: "https://ops:s3cret@www.alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL=https://www.alchm.kitchen ${OVERRIDES} https://alchm.kitchen`],
    [{ ...PREVIEW, AUTH_URL: `https://${DEPLOYMENT_HOST}` }, `https://${BRANCH_HOST}`, `AUTH_URL=https://${DEPLOYMENT_HOST} ${OVERRIDES} https://${BRANCH_HOST}`],
    [{ ...DEVELOPMENT, AUTH_URL: "http://localhost:3000" }, "http://localhost:3471", `AUTH_URL=http://localhost:3000 ${OVERRIDES} http://localhost:3471`],
    [{ ...DEVELOPMENT, AUTH_URL: "http://127.0.0.1:3000" }, "http://localhost:3471", `AUTH_URL=http://127.0.0.1:3000 ${OVERRIDES} http://localhost:3471`],
    [{ ...DEVELOPMENT, AUTH_URL: "http://127.0.0.1.evil.example:3471" }, "http://localhost:3471", `AUTH_URL=http://127.0.0.1.evil.example:3471 ${OVERRIDES} http://localhost:3471`],
    [{ ...PRODUCTION, AUTH_URL: "alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL ${THROWS}`],
    [{ ...DEVELOPMENT, AUTH_URL: "localhost:3000" }, "http://localhost:3000", `AUTH_URL ${THROWS}`],
    [{ ...PRODUCTION, NEXTAUTH_URL: "localhost:3000" }, CANONICAL_PRODUCTION_ORIGIN, `NEXTAUTH_URL ${THROWS}`],
    // Blank is not empty: next-auth's `!url` lets " " through to `new URL(" ")`.
    [{ ...PRODUCTION, AUTH_URL: " " }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL ${THROWS}`],
    [{ ...PRODUCTION, AUTH_URL: " ", NEXTAUTH_URL: "https://alchm.kitchen" }, CANONICAL_PRODUCTION_ORIGIN, `AUTH_URL ${THROWS}`],
  ])("reports %j against %s", (env, resolved, message) => {
    expect(authUrlEnvConflict(env, resolved)).toBe(message);
  });
});

describe("readAuthOriginEnv", () => {
  it("copies exactly the six variables it consults", () => {
    process.env = {
      ...originalEnv,
      ...PREVIEW,
      AUTH_URL: "https://auth.example",
      NEXTAUTH_URL: "https://nextauth.example",
      AUTH_SECRET: "not-copied",
    };
    expect(readAuthOriginEnv()).toStrictEqual({
      ...PREVIEW,
      AUTH_URL: "https://auth.example",
      NEXTAUTH_URL: "https://nextauth.example",
    });
  });
});

describe("process.env is never written", () => {
  it("by runtimeOrigin, in any tier and for any AUTH_URL", async () => {
    const recorder = recordEnv({ ...PREVIEW });
    const origin = await loadFresh(() => import("../runtimeOrigin"));
    expect(origin.readAuthOriginEnv()).toEqual({ ...PREVIEW, AUTH_URL: undefined, NEXTAUTH_URL: undefined });
    for (const tierEnv of [PRODUCTION, PREVIEW, DEVELOPMENT]) {
      for (const host of ["alchm.kitchen", "evil.vercel.app", "alchm.kitchen.evil.example", "localhost:3471"]) {
        const request = new NextRequest(`https://${host}/api/auth/signin`, {
          method: "POST",
          body: "x=1",
          headers: { "x-forwarded-host": host },
        });
        origin.resolveAuthOrigin(request, tierEnv);
        await origin.canonicalAuthRequest(request, tierEnv).text();
        for (const value of [`https://${host}`, "alchm.kitchen", " ", "", "http://127.0.0.1:3000"]) {
          origin.authUrlEnvConflict({ ...tierEnv, AUTH_URL: value }, CANONICAL_PRODUCTION_ORIGIN);
          origin.authUrlEnvConflict({ ...tierEnv, NEXTAUTH_URL: value }, "http://localhost:3471");
        }
      }
    }
    expect(process.env).toBe(recorder);
    expect(writes).toEqual([]);
  });

  async function freshValidation(session: unknown): Promise<typeof import("../validateRequest")> {
    const validation = await loadFresh(() => import("../validateRequest"));
    validation.__setValidateRequestTestLoaders({
      // undefined: Auth.js could not load at all.
      authLoader: async () => (session === undefined ? null : jest.fn().mockResolvedValue(session)),
      userDatabaseLoader: async () => ({ getUserById: async () => null, getUserByEmail: async () => null }),
    });
    return validation;
  }

  it.each([undefined, null])("by validateRequest's four entry points, signed out (session %p)", async (session) => {
    const recorder = recordEnv({ ...PRODUCTION });
    const validation = await freshValidation(session);
    const request = new NextRequest("https://alchm-kitchen-pro.vercel.app/api/profile");
    const result = await validation.validateRequest(request);
    expect("error" in result && result.error.status).toBe(401);
    const admin = await validation.validateAdminRequest(request);
    expect("error" in admin && admin.error.status).toBe(401);
    await expect(validation.getUserIdFromRequest(request)).resolves.toBeNull();
    await expect(validation.getDatabaseUserFromRequest(request)).resolves.toBeNull();
    expect(process.env).toBe(recorder);
    expect(writes).toEqual([]);
  });

  it("by validateRequest's four entry points, signed in", async () => {
    const recorder = recordEnv({ ...PRODUCTION });
    const validation = await freshValidation({ user: { id: "u1", email: "cook@example.com" }, expires: "2099-01-01T00:00:00.000Z" });
    const request = new NextRequest("https://alchm-kitchen-pro.vercel.app/api/profile");
    const result = await validation.validateRequest(request);
    expect("user" in result && result.user.userId).toBe("u1");
    const admin = await validation.validateAdminRequest(request);
    expect("error" in admin && admin.error.status).toBe(403);
    await expect(validation.getUserIdFromRequest(request)).resolves.toBe("u1");
    await expect(validation.getDatabaseUserFromRequest(request)).resolves.toBeNull();
    expect(process.env).toBe(recorder);
    expect(writes).toEqual([]);
  });
});
