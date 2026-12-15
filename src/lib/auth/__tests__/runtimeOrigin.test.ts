/**
 * @jest-environment node
 *
 * The pure resolver: tiers, host parsing, the per-tier host policy and the
 * canonical request copy. The AUTH_URL check and the no-write witnesses are
 * in authUrlEnv.test.ts.
 */
import { NextRequest } from "next/server";
import {
  CANONICAL_PRODUCTION_ORIGIN,
  canonicalAuthRequest,
  deploymentTier,
  parseHost,
  resolveAuthOrigin,
  type AuthOriginEnv,
  type OriginRequest,
} from "../runtimeOrigin";

const DEPLOYMENT_HOST = "alchm-kitchen-ibcxpoe92-cookingwithcastro-llc.vercel.app";
const BRANCH_HOST = "alchm-kitchen-pro-git-fix-auth-cookingwithcastro-llc.vercel.app";
const PRODUCTION: AuthOriginEnv = { VERCEL_ENV: "production", NODE_ENV: "production" };
const PREVIEW: AuthOriginEnv = {
  VERCEL_ENV: "preview",
  NODE_ENV: "production",
  VERCEL_URL: DEPLOYMENT_HOST,
  VERCEL_BRANCH_URL: BRANCH_HOST,
};
const DEVELOPMENT: AuthOriginEnv = { NODE_ENV: "development" };

function originRequest(url: string, headers: Record<string, string> = {}): OriginRequest {
  return { url, headers: new Headers(headers) };
}

describe("deploymentTier", () => {
  it.each<[AuthOriginEnv, string]>([
    [{ VERCEL_ENV: "production" }, "production"],
    [{ VERCEL_ENV: "preview", NODE_ENV: "production" }, "preview"],
    [{ VERCEL_ENV: "staging", NODE_ENV: "production" }, "preview"],
    [{ VERCEL_ENV: "development", NODE_ENV: "production" }, "development"],
    [{ VERCEL_ENV: "", NODE_ENV: "production" }, "production"],
    [{ NODE_ENV: "production" }, "production"],
    [{ NODE_ENV: "test" }, "development"],
    [{}, "development"],
  ])("%j is %s", (env, tier) => {
    expect(deploymentTier(env)).toBe(tier);
  });
});

describe("parseHost", () => {
  it("lower-cases and keeps the trimmed first entry of a list", () => {
    expect(parseHost("Alchm.Kitchen, evil.example")).toEqual({ hostname: "alchm.kitchen", host: "alchm.kitchen" });
    expect(parseHost("localhost:3471 , evil.example")).toEqual({ hostname: "localhost", host: "localhost:3471" });
    expect(parseHost("localhost:3471")).toEqual({ hostname: "localhost", host: "localhost:3471" });
  });

  it.each([
    null,
    undefined,
    "",
    "evil.example/path",
    "user@evil.example",
    "evil.example:0",
    "evil.example:65536",
    "localhost:000003471",
    "[::1]:3000",
  ])("rejects %p", (value) => {
    expect(parseHost(value)).toBeNull();
  });
});

describe("resolveAuthOrigin: production", () => {
  it.each<[string, Record<string, string>]>([
    ["https://alchm.kitchen/api/auth/providers", {}],
    ["https://www.alchm.kitchen/api/auth/providers", { host: "www.alchm.kitchen" }],
    ["https://alchm-kitchen-pro.vercel.app/api/auth/csrf", { host: "alchm-kitchen-pro.vercel.app" }],
    ["https://alchm.kitchen/api/auth/signin", { "x-forwarded-host": "alchm.kitchen.evil.example" }],
    ["https://alchm.kitchen/api/auth/signin", { "x-forwarded-host": "evil.example" }],
  ])("pins %s %j to the canonical origin", (url, headers) => {
    expect(resolveAuthOrigin(originRequest(url, headers), PRODUCTION)).toBe(CANONICAL_PRODUCTION_ORIGIN);
    expect(resolveAuthOrigin(originRequest(url, headers), { NODE_ENV: "production" })).toBe(
      CANONICAL_PRODUCTION_ORIGIN,
    );
  });
});

describe("resolveAuthOrigin: preview", () => {
  it.each([DEPLOYMENT_HOST, BRANCH_HOST])("keeps its own host %s", (host) => {
    const request = originRequest(`https://${host}/api/auth/providers`, { "x-forwarded-host": host });
    expect(resolveAuthOrigin(request, PREVIEW)).toBe(`https://${host}`);
  });

  it.each([
    "evil.vercel.app",
    "alchm-kitchen-pro.vercel.app",
    "alchm-kitchen-zzz999-cookingwithcastro-llc.vercel.app",
    "alchm-kitchen-abc-otherteam.vercel.app",
    "alchm-kitchen-abc-cookingwithcastro-llc.vercel.app.evil.example",
    `x${BRANCH_HOST}`,
    `evil.${BRANCH_HOST}`,
    `${BRANCH_HOST}:8443`,
    `${DEPLOYMENT_HOST}:8443`,
    "not a host",
    "",
  ])("never reflects X-Forwarded-Host %p, nor falls through to Host", (spoofed) => {
    const request = originRequest(`https://${BRANCH_HOST}/api/auth/signin`, {
      host: BRANCH_HOST,
      "x-forwarded-host": spoofed,
    });
    expect(resolveAuthOrigin(request, PREVIEW)).toBe(`https://${DEPLOYMENT_HOST}`);
  });

  it("reads the Host header when no X-Forwarded-Host is sent", () => {
    const request = originRequest("http://localhost:3000/api/auth/signin", { host: BRANCH_HOST });
    expect(resolveAuthOrigin(request, PREVIEW)).toBe(`https://${BRANCH_HOST}`);
  });

  it("falls back to the deployment, then the branch, then production", () => {
    const spoofed = originRequest("https://evil.example/api/auth/signin");
    expect(resolveAuthOrigin(spoofed, PREVIEW)).toBe(`https://${DEPLOYMENT_HOST}`);
    expect(resolveAuthOrigin(spoofed, { ...PREVIEW, VERCEL_URL: undefined })).toBe(`https://${BRANCH_HOST}`);
    expect(resolveAuthOrigin(spoofed, { VERCEL_ENV: "preview" })).toBe(CANONICAL_PRODUCTION_ORIGIN);
  });

  it.each(["not a host", ""])("falls back to the deployment host for %p when no branch host is set", (spoofed) => {
    const request = originRequest(`https://${DEPLOYMENT_HOST}/api/auth/signin`, { "x-forwarded-host": spoofed });
    expect(resolveAuthOrigin(request, { ...PREVIEW, VERCEL_BRANCH_URL: undefined })).toBe(`https://${DEPLOYMENT_HOST}`);
  });
});

describe("resolveAuthOrigin: development", () => {
  it.each<[string, Record<string, string>, string]>([
    ["http://localhost:3000/api/auth/signin", {}, "http://localhost:3000"],
    ["http://localhost:3471/api/auth/signin", { host: "localhost:3471" }, "http://localhost:3471"],
    ["http://127.0.0.1:3000/api/auth/signin", { host: "127.0.0.1:3000" }, "http://127.0.0.1:3000"],
    ["https://localhost:3000/api/auth/signin", {}, "https://localhost:3000"],
    ["http://evil.example/api/auth/signin", {}, "http://localhost:3000"],
    ["https://evil.example/api/auth/signin", {}, "http://localhost:3000"],
    ["http://localhost:3000/api/auth/signin", { "x-forwarded-host": "evil.example" }, "http://localhost:3000"],
    ["http://localhost:4000/api/auth/signin", { "x-forwarded-host": "localhost.evil.example" }, "http://localhost:3000"],
    ["http://localhost:4000/api/auth/signin", { host: "localhost:3471", "x-forwarded-host": "" }, "http://localhost:3000"],
  ])("resolves %s %j to %s", (url, headers, origin) => {
    expect(resolveAuthOrigin(originRequest(url, headers), DEVELOPMENT)).toBe(origin);
  });
});

describe("canonicalAuthRequest", () => {
  it("re-addresses the request and its forwarding headers, keeping path, query, method and cookies", () => {
    const original = new NextRequest("http://alchm-kitchen-pro.vercel.app/api/auth/signin/google?callbackUrl=%2Fshop", {
      headers: { "x-forwarded-host": "alchm.kitchen.evil.example", "x-forwarded-proto": "http", cookie: "a=1" },
    });
    const canonical = canonicalAuthRequest(original, PRODUCTION);
    // https whatever the arrival protocol: Auth.js picks its __Secure-/__Host-
    // cookie names from the protocol of the request it is handed.
    expect(canonical.url).toBe("https://alchm.kitchen/api/auth/signin/google?callbackUrl=%2Fshop");
    expect(canonical.nextUrl.origin).toBe(CANONICAL_PRODUCTION_ORIGIN);
    expect(canonical.method).toBe("GET");
    expect(canonical.headers.get("host")).toBe("alchm.kitchen");
    expect(canonical.headers.get("x-forwarded-host")).toBe("alchm.kitchen");
    expect(canonical.headers.get("x-forwarded-proto")).toBe("https");
    expect(canonical.cookies.get("a")?.value).toBe("1");
    expect(original.headers.get("x-forwarded-host")).toBe("alchm.kitchen.evil.example");
  });

  it("gives a local http request http forwarding headers", () => {
    const original = new NextRequest("http://localhost:3471/api/auth/csrf", {
      headers: { host: "localhost:3471", "x-forwarded-proto": "https" },
    });
    const canonical = canonicalAuthRequest(original, DEVELOPMENT);
    expect(canonical.url).toBe("http://localhost:3471/api/auth/csrf");
    expect(canonical.headers.get("host")).toBe("localhost:3471");
    expect(canonical.headers.get("x-forwarded-proto")).toBe("http");
  });

  it.each([
    "https://alchm.kitchen//evil.example/profile?x=1",
    "https://alchm.kitchen/profile/../\\evil.example/profile?x=1",
  ])("keeps the resolved host when the path of %s starts with //", (url) => {
    const canonical = canonicalAuthRequest(new NextRequest(url), PRODUCTION);
    expect(canonical.nextUrl.host).toBe("alchm.kitchen");
    expect(canonical.nextUrl.pathname).toBe("//evil.example/profile");
    expect(canonical.nextUrl.search).toBe("?x=1");
    expect(canonical.headers.get("host")).toBe("alchm.kitchen");
    expect(canonical.headers.get("x-forwarded-host")).toBe("alchm.kitchen");
  });

  it("forwards a POST body and the headers Auth.js reads it with", async () => {
    const body = "csrfToken=abc&callbackUrl=%2Fshop";
    const original = new NextRequest("https://alchm.kitchen/api/auth/signin/google", {
      method: "POST",
      body,
      // Without content-type Auth.js never parses the CSRF token; without
      // X-Auth-Return-Redirect it answers next-auth/react with a redirect.
      headers: { "content-type": "application/x-www-form-urlencoded", "x-auth-return-redirect": "1" },
    });
    const canonical = canonicalAuthRequest(original, PRODUCTION);
    expect(canonical.method).toBe("POST");
    expect(canonical.headers.get("content-type")).toBe("application/x-www-form-urlencoded");
    expect(canonical.headers.get("x-auth-return-redirect")).toBe("1");
    await expect(canonical.text()).resolves.toBe(body);
  });

  it("drops the body for middleware and leaves the original stream unread", async () => {
    const original = new NextRequest("https://alchm.kitchen/profile", { method: "POST", body: "action=save" });
    const canonical = canonicalAuthRequest(original, PRODUCTION, "drop");
    expect(canonical.method).toBe("POST");
    expect(canonical.body).toBeNull();
    expect(original.bodyUsed).toBe(false);
    await expect(original.text()).resolves.toBe("action=save");
  });

  it.each<["forward" | "drop"]>([["forward"], ["drop"]])("follows the original's abort signal (%s)", (body) => {
    const controller = new AbortController();
    const original = new NextRequest("https://alchm.kitchen/api/auth/session", { signal: controller.signal });
    const canonical = canonicalAuthRequest(original, PRODUCTION, body);
    expect(canonical.signal.aborted).toBe(false);
    controller.abort();
    expect(canonical.signal.aborted).toBe(true);
  });
});
