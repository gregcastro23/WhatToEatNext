/**
 * Where someone may be sent after sign-in or onboarding: only a page of this
 * app. Pure and import-free, so client pages, server code and the edge auth
 * config can all use it.
 *
 * @file src/lib/security/safeAppPath.ts
 */

export interface SafeAppPathOptions {
  /** This app's origin. An absolute http(s) URL on it is reduced to its path. */
  origin?: string;
}

const MAX_LENGTH = 2048;
const SPACE = 0x20;
const DELETE = 0x7f;
const BACKSLASH = 0x5c;
const ABSOLUTE_HTTP_URL = /^https?:/i;
/** Stands in for the app's origin while a path is parsed. */
const PARSE_ORIGIN = "https://app.invalid";
/** An encoded slash, backslash, dot or percent sign. */
const ENCODED_DELIMITER = /%(?:2f|5c|2e|25)/i;
/** First path segments that lead to something other than a page. */
const NON_PAGE_SEGMENTS: ReadonlySet<string> = new Set(["api", "_next"]);

/**
 * A non-empty string of bounded length with no character up to and including a
 * space, no DEL and no backslash.
 */
function isCandidate(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_LENGTH) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= SPACE || code === DELETE || code === BACKSLASH) return false;
  }
  return true;
}

function parseUrl(value: string, base?: string): URL | null {
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

/** The path of an absolute URL on `origin`; null for any other origin. */
function pathOnOrigin(value: string, origin: string | undefined): string | null {
  const url = parseUrl(value);
  if (url === null || url.origin !== origin) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Whether a normalised pathname names a page of the app. */
function isPagePathname(pathname: string): boolean {
  if (pathname.includes("//") || ENCODED_DELIMITER.test(pathname)) return false;
  const [, first = ""] = pathname.split("/");
  const name = decodeSegment(first);
  return name !== null && !NON_PAGE_SEGMENTS.has(name.toLowerCase());
}

/** `path` in normalised form, when it is a rooted path to a page of the app. */
function pagePath(path: string | null): string | null {
  if (!isCandidate(path) || !path.startsWith("/") || path.startsWith("//")) return null;
  const url = parseUrl(path, PARSE_ORIGIN);
  if (url?.origin !== PARSE_ORIGIN || !isPagePathname(url.pathname)) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * The in-app path (pathname, query and fragment) that `raw` names, or null when
 * it is anything else: another origin or scheme, an API or framework path, or a
 * spelling a browser or server could read differently from how it looks.
 */
export function safeAppPath(raw: unknown, options?: SafeAppPathOptions): string | null {
  if (!isCandidate(raw)) return null;
  return pagePath(ABSOLUTE_HTTP_URL.test(raw) ? pathOnOrigin(raw, options?.origin) : raw);
}
