/** @jest-environment node */

/**
 * The sign-in redirect callback allows two kinds of destination: a page of this
 * app, and an https URL on another alchm.kitchen host. Everything else goes to
 * the app's own origin.
 */

import { authConfig } from "../auth.config";

jest.mock("next-auth/providers/google", () => ({
  __esModule: true,
  default: jest.fn(() => ({ id: "google", name: "Google", type: "oauth" })),
}));

const BASE = "https://alchm.kitchen";

function redirectTo(url: string, baseUrl: string = BASE): string {
  return authConfig.callbacks.redirect({ url, baseUrl });
}

describe("the redirect callback keeps pages of this app", () => {
  it.each([
    ["/profile", `${BASE}/profile`],
    ["/recipes/x?y=1#z", `${BASE}/recipes/x?y=1#z`],
    ["/auth/establishing?next=%2Fprofile", `${BASE}/auth/establishing?next=%2Fprofile`],
    ["/login", `${BASE}/login`],
    ["/", `${BASE}/`],
    [`${BASE}/feed?tab=transmute`, `${BASE}/feed?tab=transmute`],
    [BASE, `${BASE}/`],
  ])("allows %s", (url, expected) => {
    expect(redirectTo(url)).toBe(expected);
  });

  it.each([
    ["/t/abc?join=1", "http://localhost:3000/t/abc?join=1"],
    ["http://localhost:3000/profile", "http://localhost:3000/profile"],
  ])("allows %s on a local development origin", (url, expected) => {
    expect(redirectTo(url, "http://localhost:3000")).toBe(expected);
  });
});

describe("the redirect callback on this origin", () => {
  it.each([
    "/api/x",
    "/API/x",
    "/_next/x",
    "/profile/%2e%2e/api/x",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    `${BASE}/api/x`,
    `${BASE}/_next/x`,
    `${BASE}//evil.example`,
    `${BASE}/profile/%2e%2e/api/x`,
  ])("answers %s with the origin", (url) => {
    expect(redirectTo(url)).toBe(BASE);
  });
});

describe("the redirect callback for other alchm.kitchen hosts", () => {
  it.each([
    "https://agents.alchm.kitchen/x",
    "https://agents.alchm.kitchen/x?y=1#z",
    "https://api.agents.alchm.kitchen/x",
  ])("allows %s", (url) => {
    expect(redirectTo(url)).toBe(url);
  });

  it("allows the apex host from another host of the site", () => {
    expect(redirectTo("https://alchm.kitchen/x", "https://www.alchm.kitchen")).toBe(
      "https://alchm.kitchen/x",
    );
  });

  it("answers with the absolute form it checked", () => {
    expect(redirectTo("https:agents.alchm.kitchen")).toBe("https://agents.alchm.kitchen/");
  });

  it.each([
    "http://agents.alchm.kitchen/x",
    "http://alchm.kitchen/x",
    "javascript://alchm.kitchen/x",
    "javascript://agents.alchm.kitchen/x",
    "ftp://agents.alchm.kitchen/x",
    "data:text/html,x",
  ])("requires https: %s goes to the origin", (url) => {
    expect(redirectTo(url)).toBe(BASE);
  });
});

describe("the redirect callback for anything else", () => {
  it.each([
    "https://evil.example/x",
    "https://alchm.kitchen.evil.example/x",
    "https://evilalchm.kitchen/x",
    "https://alchm.kitchen@evil.example/x",
    "javascript:void(0)",
    "profile",
    "",
  ])("answers %s with the origin", (url) => {
    expect(redirectTo(url)).toBe(BASE);
  });
});
