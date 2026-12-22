/**
 * The origin every Auth.js URL is built from, resolved per request and never
 * written to `process.env`.
 *
 * The previous version wrote the request's origin into `process.env.AUTH_URL`
 * and `NEXTAUTH_URL` on every request. `process.env` is shared by every
 * request a warm Node / Fluid Compute instance serves at once, so a request
 * on another host (a `*.vercel.app` probe, a spoofed `X-Forwarded-Host`) could
 * swap the origin under another request's in-flight sign-in. Here everything
 * is a pure function of the request and an explicit, read-only env snapshot.
 *
 * How the installed Auth.js consumes this (next-auth 5.0.0-beta.31,
 * @auth/core 0.41.2):
 * - `handlers.GET/POST` run `Auth(reqWithEnvURL(req))`. `reqWithEnvURL`
 *   replaces the request's origin with `AUTH_URL ?? NEXTAUTH_URL` whenever
 *   that value is non-empty, read at call time (next-auth/lib/env.js). Else every
 *   callback URL, signin URL and redirect `baseUrl` derives from `req.url`
 *   (@auth/core/lib/utils/providers.js, lib/init.js). A canonical request
 *   therefore pins those URLs, unless a static `AUTH_URL` in the deployment's
 *   env overrides it: `authUrlEnvConflict` names that case.
 * - The URL's protocol decides `useSecureCookies`, and so every default cookie
 *   name, so the canonical protocol must be the one the browser really uses.
 */
import { NextRequest } from "next/server";

/** The production site. Every production Auth.js URL is pinned here. */
export const CANONICAL_PRODUCTION_ORIGIN = "https://alchm.kitchen";

const DEVELOPMENT_FALLBACK_ORIGIN = "http://localhost:3000";
const LOOPBACK_HOSTNAMES: ReadonlySet<string> = new Set(["localhost", "127.0.0.1"]);

const HOST_SYNTAX = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/;

type AuthOriginEnvKey =
  | "VERCEL_ENV"
  | "NODE_ENV"
  | "VERCEL_URL"
  | "VERCEL_BRANCH_URL"
  | "AUTH_URL"
  | "NEXTAUTH_URL";

/** A read-only snapshot of the variables this module consults. */
export type AuthOriginEnv = Readonly<Partial<Record<AuthOriginEnvKey, string | undefined>>>;

export type DeploymentTier = "production" | "preview" | "development";

/** The parts of a request the origin is resolved from. */
export interface OriginRequest {
  readonly url: string;
  readonly headers: Headers;
}

interface ParsedHost {
  readonly hostname: string;
  /** `hostname` plus `:port` when one was given. */
  readonly host: string;
}

/** Copies the consulted variables out of `process.env`. Reads only. */
export function readAuthOriginEnv(): AuthOriginEnv {
  const { VERCEL_ENV, NODE_ENV, VERCEL_URL, VERCEL_BRANCH_URL, AUTH_URL, NEXTAUTH_URL } =
    process.env;
  return { VERCEL_ENV, NODE_ENV, VERCEL_URL, VERCEL_BRANCH_URL, AUTH_URL, NEXTAUTH_URL };
}

/**
 * `VERCEL_ENV` decides on Vercel. Without it, `NODE_ENV=production` (a
 * `next start` anywhere) is production, so an unknown host can never shift a
 * production build's URLs; everything else is development.
 */
export function deploymentTier(env: AuthOriginEnv): DeploymentTier {
  const vercelEnv = env.VERCEL_ENV ?? "";
  if (vercelEnv === "production") return "production";
  if (vercelEnv === "development") return "development";
  if (vercelEnv !== "") return "preview";
  return env.NODE_ENV === "production" ? "production" : "development";
}

/** The first `hostname[:port]` of a Host-style header, lower-cased, or null if malformed. */
export function parseHost(value: string | null | undefined): ParsedHost | null {
  const first = (value ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  const match = HOST_SYNTAX.exec(first);
  if (match === null) return null;
  const [, hostname = "", port] = match;
  if (port !== undefined && !(Number(port) >= 1 && Number(port) <= 65535)) return null;
  return { hostname, host: first };
}

/**
 * The host the client asked for. A present but malformed `X-Forwarded-Host`
 * is a refusal, not a cue to fall through to `Host`.
 */
function requestHost(request: OriginRequest): ParsedHost | null {
  const forwarded = request.headers.get("x-forwarded-host");
  if (forwarded !== null) return parseHost(forwarded);
  const host = request.headers.get("host");
  if (host !== null) return parseHost(host);
  return parseHost(new URL(request.url).host);
}

/**
 * Only this deployment's own hosts: its branch alias when the request came in
 * on it, otherwise its own deployment URL, which always serves this build. A
 * `*-<team>.vercel.app` pattern is not used: `<project-name>.vercel.app` is
 * first-come, so another team's project name could end in this team's slug.
 */
function previewOrigin(candidate: ParsedHost | null, env: AuthOriginEnv): string {
  const deploymentHost = parseHost(env.VERCEL_URL)?.host ?? null;
  const branchHost = parseHost(env.VERCEL_BRANCH_URL)?.host ?? null;
  if (branchHost !== null && candidate?.host === branchHost) return `https://${branchHost}`;
  const ownHost = deploymentHost ?? branchHost;
  return ownHost === null ? CANONICAL_PRODUCTION_ORIGIN : `https://${ownHost}`;
}

function developmentOrigin(request: OriginRequest, candidate: ParsedHost | null): string {
  if (candidate === null || !LOOPBACK_HOSTNAMES.has(candidate.hostname)) {
    return DEVELOPMENT_FALLBACK_ORIGIN;
  }
  const protocol = new URL(request.url).protocol === "https:" ? "https:" : "http:";
  return `${protocol}//${candidate.host}`;
}

/**
 * The origin Auth.js must use for this request. An untrusted host is never
 * reflected: it falls back to the tier's own safe origin.
 * - production: always {@link CANONICAL_PRODUCTION_ORIGIN}.
 * - preview: the request's host when it is this deployment's `VERCEL_URL` or
 *   `VERCEL_BRANCH_URL`, else the deployment host (it always serves this
 *   build), else the branch host, else {@link CANONICAL_PRODUCTION_ORIGIN}
 *   when neither variable is set (fails closed: no request host is used).
 * - development: `localhost` / `127.0.0.1` on any port, else localhost:3000.
 */
export function resolveAuthOrigin(request: OriginRequest, env: AuthOriginEnv): string {
  const tier = deploymentTier(env);
  if (tier === "production") return CANONICAL_PRODUCTION_ORIGIN;
  if (tier === "preview") return previewOrigin(requestHost(request), env);
  return developmentOrigin(request, requestHost(request));
}

type NextRequestInit = NonNullable<ConstructorParameters<typeof NextRequest>[1]>;

/**
 * A copy of `request` addressed to its resolved origin, with `Host`,
 * `X-Forwarded-Host` and `X-Forwarded-Proto` rewritten to match, for Auth.js
 * handlers. `body: "drop"` is for middleware, which must leave the body
 * stream to the route that runs after it.
 *
 * `NextRequest#url` reports a loopback host as `localhost` (Next's NextURL
 * normalization), so a `127.0.0.1:<port>` request reaches Auth.js as
 * `localhost:<port>`, as every Next route handler already sees it.
 */
export function canonicalAuthRequest(
  request: NextRequest,
  env: AuthOriginEnv,
  body: "forward" | "drop" = "forward",
): NextRequest {
  const source = new URL(request.url);
  // Setters, not `new URL(path, origin)`: a path starting with `//` would be
  // read as scheme-relative and replace the resolved host.
  const target = new URL(resolveAuthOrigin(request, env));
  target.pathname = source.pathname;
  target.search = source.search;
  const headers = new Headers(request.headers);
  headers.set("host", target.host);
  headers.set("x-forwarded-host", target.host);
  headers.set("x-forwarded-proto", target.protocol.slice(0, -1));
  const init: NextRequestInit =
    body === "forward"
      ? { method: request.method, headers, signal: request.signal, body: request.body, duplex: "half" }
      : { method: request.method, headers, signal: request.signal };
  return new NextRequest(target, init);
}

/** The origin next-auth would take from `value`, or null where it would throw. */
function originOf(value: string): string | null {
  try {
    const { origin } = new URL(value);
    return origin === "null" ? null : origin;
  } catch {
    return null;
  }
}

/**
 * `origin` as Auth.js receives it. next-auth re-addresses the request through
 * a NextRequest, and NextURL rewrites a loopback literal (`127.0.0.1`,
 * `[::1]`) to `localhost`, so this goes through one too rather than copying
 * Next's pattern.
 */
function appliedOrigin(origin: string): string {
  return new NextRequest(origin).nextUrl.origin;
}

/**
 * next-auth's handlers apply `AUTH_URL ?? NEXTAUTH_URL` over the request
 * (`reqWithEnvURL`) unless that value is empty, so a static value overrides
 * the canonical request whenever the two name different origins once Next has
 * normalized them (`127.0.0.1` and `localhost` are one). An empty `AUTH_URL`
 * still hides `NEXTAUTH_URL` there, as it does here. Returns why, naming the
 * variable's own origin, or null when no value applies or it names
 * `resolvedOrigin` itself. (next-auth splices the value in with
 * `String#replace`, so a host holding a `$` pattern, which no real host does,
 * is judged as written.)
 */
export function authUrlEnvConflict(env: AuthOriginEnv, resolvedOrigin: string): string | null {
  const name = env.AUTH_URL !== undefined ? "AUTH_URL" : "NEXTAUTH_URL";
  const value = env[name] ?? "";
  if (value === "") return null;
  const origin = originOf(value);
  if (origin === null) {
    return `${name} is not an http(s) URL, so every Auth.js route handler throws`;
  }
  if (appliedOrigin(origin) !== appliedOrigin(resolvedOrigin)) {
    return `${name}=${origin} overrides this request's Auth.js origin ${resolvedOrigin}`;
  }
  return null;
}
