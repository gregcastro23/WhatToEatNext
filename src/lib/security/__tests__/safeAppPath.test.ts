/** @jest-environment node */

/**
 * A post-sign-in destination must be a page of this app: a path on this origin
 * that is neither under /api nor under /_next, however it is spelled.
 */

import { safeAppPath } from "../safeAppPath";

const ORIGIN = "https://app.example";
const AT_LIMIT = `/${"a".repeat(2047)}`;

describe("safeAppPath accepts pages of the app", () => {
  it.each([
    "/",
    "/profile",
    "/recipes/x?y=1#z",
    "/feed?tab=transmute",
    "/t/abc?join=1",
    "/apiary",
    "/_nextdoor",
    "/docs/api",
    "/profile?next=%2Fapi%2Fx",
    "/profile#//section",
  ])("keeps %s", (path) => {
    expect(safeAppPath(path)).toBe(path);
    expect(safeAppPath(path, { origin: ORIGIN })).toBe(path);
  });

  it("keeps a path exactly at the length limit", () => {
    expect(AT_LIMIT).toHaveLength(2048);
    expect(safeAppPath(AT_LIMIT)).toBe(AT_LIMIT);
  });

  it.each([
    [`${ORIGIN}/recipes/x?y=1#z`, "/recipes/x?y=1#z"],
    [`${ORIGIN}/feed?tab=transmute`, "/feed?tab=transmute"],
    ["HTTPS://APP.EXAMPLE/profile", "/profile"],
    [ORIGIN, "/"],
  ])("reduces %s on the given origin to its path", (url, path) => {
    expect(safeAppPath(url, { origin: ORIGIN })).toBe(path);
  });

  it("returns the normalised path, which it accepts again unchanged", () => {
    expect(safeAppPath("/recipes/../profile")).toBe("/profile");
    expect(safeAppPath("/recipes/café")).toBe("/recipes/caf%C3%A9");
    expect(safeAppPath("/recipes/caf%C3%A9")).toBe("/recipes/caf%C3%A9");
  });
});

describe("safeAppPath refuses anything that is not a rooted path string", () => {
  it.each([
    ["undefined", undefined],
    ["null", null],
    ["a number", 42],
    ["an array", ["/profile"]],
    ["an object", { toString: () => "/profile" }],
    ["an empty string", ""],
    ["a bare word", "profile"],
    ["a dot-relative path", "./profile"],
    ["a query alone", "?tab=transmute"],
    ["a fragment alone", "#section"],
    ["a path over the length limit", `${AT_LIMIT}a`],
  ])("refuses %s", (_label, raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });
});

describe("safeAppPath refuses characters a URL parser rewrites or drops", () => {
  it.each([
    ["a leading backslash pair", "\\\\evil.example"],
    ["a backslash after the root", "/\\evil.example"],
    ["a backslash inside the path", "/profile\\x"],
    ["a backslash in the query", "/profile?q=a\\b"],
    ["a tab after the root", "/\t/evil.example"],
    ["a newline after the root", "/\n/evil.example"],
    ["a carriage return after the root", "/\r/evil.example"],
    ["a tab before a backslash", "/\t\\evil.example"],
    ["a leading space", " //evil.example"],
    ["a trailing space", "/profile "],
    ["an inner space", "/pro file"],
    ["a null character", "/\u0000profile"],
    ["a delete character", "/profile\u007f"],
    ["a tab inside an own-origin URL", `${ORIGIN}/\t/evil.example`],
  ])("refuses %s", (_label, raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });
});

describe("safeAppPath refuses double slashes", () => {
  it.each([
    "//evil.example",
    "//evil.example/profile",
    "///evil.example",
    "//app.example/profile",
    "/.//evil.example",
    "/..//evil.example",
    "/profile/..//evil.example",
    "/profile//x",
    `${ORIGIN}//evil.example`,
    `${ORIGIN}/.//evil.example`,
  ])("refuses %s", (raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });
});

describe("safeAppPath refuses the API and framework paths", () => {
  it.each([
    "/api",
    "/api/",
    "/api/x",
    "/api?x=1",
    "/api#x",
    "/API/x",
    "/Api/x",
    "/%61pi/x",
    "/%41PI/x",
    "/_next",
    "/_next/x",
    "/_NEXT/x",
    "/%5Fnext/x",
    "/./api/x",
    "/profile/../api/x",
    "/profile/%2e%2e/api/x",
    "/profile/%2E./api/x",
    "/profile/.%2E/api/x",
    `${ORIGIN}/api/x`,
    `${ORIGIN}/profile/%2e%2e/api/x`,
  ])("refuses %s", (raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });
});

describe("safeAppPath refuses encoded separators, dots and percent signs", () => {
  it.each([
    "/%2f%2fevil.example",
    "/%2Fapi/x",
    "/profile/..%2Fapi/x",
    "/profile%5c..%5capi",
    "/%5C%5Cevil.example",
    "/recipes/%2ehidden",
    "/%252e%252e/api/x",
    "/%2561pi/x",
    "/profile/%252Fx",
    "/%zz",
    "/%E0%A4%A",
  ])("refuses %s", (raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });
});

describe("safeAppPath refuses other schemes and other origins", () => {
  it.each([
    "javascript:void(0)",
    "JavaScript:void(0)",
    "java\tscript:void(0)",
    "javascript://app.example/x",
    "data:text/html,x",
    "vbscript:x",
    "file:///x",
    `blob:${ORIGIN}/x`,
    "https://evil.example/profile",
    "https://app.example@evil.example/profile",
    "https://app.example.evil.example/profile",
    "https://evilapp.example/profile",
    "https://sub.app.example/profile",
    "https://app.example:8443/profile",
    "http://app.example/profile",
    "https:evil.example",
    "https://",
  ])("refuses %s", (raw) => {
    expect(safeAppPath(raw, { origin: ORIGIN })).toBeNull();
  });

  it("refuses an absolute URL when the caller names no origin", () => {
    expect(safeAppPath(`${ORIGIN}/profile`)).toBeNull();
    expect(safeAppPath(`${ORIGIN}/profile`, {})).toBeNull();
  });
});
