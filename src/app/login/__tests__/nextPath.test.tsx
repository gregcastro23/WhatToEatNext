/** @jest-environment jsdom */

/**
 * The login page follows `next`, `return` or `callbackUrl` only to a page of
 * this app, both when it redirects a signed-in visitor and when it hands the
 * destination to the sign-in handshake.
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import LoginPage from "../page";

const mockRouter = { push: jest.fn(), replace: jest.fn() };
const mockSignIn = jest.fn();
let mockQuery = new URLSearchParams();
let mockStatus = "authenticated";

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockQuery,
}));
jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: mockStatus }),
  signIn: (...args: unknown[]) => mockSignIn(...args),
  signOut: jest.fn(),
}));
jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));

const ORIGIN = window.location.origin;

const UNSAFE: ReadonlyArray<[string, string]> = [
  ["a script URL", "javascript:void(0)"],
  ["another site", "https://evil.example/profile"],
  ["a protocol-relative URL", "//evil.example"],
  ["a tab-split path", "/\t/evil.example"],
  ["a newline-split path", "/\n/evil.example"],
  ["an own-origin double slash", `${ORIGIN}//evil.example`],
  ["an API path", "/api/x"],
  ["an own-origin API URL", `${ORIGIN}/api/x`],
  ["a dot-segment path into the API", "/profile/%2e%2e/api/x"],
  ["a framework path", "/_next/x"],
];

const SAFE: ReadonlyArray<[string, string]> = [
  ["/recipes/x?y=1#z", "/recipes/x?y=1#z"],
  ["/t/abc?join=1", "/t/abc?join=1"],
  [`${ORIGIN}/feed?tab=transmute`, "/feed?tab=transmute"],
];

function query(name: string, value: string): URLSearchParams {
  return new URLSearchParams([[name, value]]);
}

/** Where the page sends a visitor who already has a session. */
function redirectFor(name: string, value: string): unknown {
  mockQuery = query(name, value);
  render(<LoginPage />);
  expect(mockRouter.push).toHaveBeenCalledTimes(1);
  return mockRouter.push.mock.calls[0]?.[0];
}

/** The destination the sign-in button passes to the handshake. */
async function callbackFor(name: string, value: string): Promise<unknown> {
  mockStatus = "unauthenticated";
  mockQuery = query(name, value);
  render(<LoginPage />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));
  });
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  return mockSignIn.mock.calls[0]?.[1];
}

beforeEach(() => {
  window.localStorage.clear();
  mockRouter.push.mockReset();
  mockRouter.replace.mockReset();
  mockSignIn.mockReset();
  mockQuery = new URLSearchParams();
  mockStatus = "authenticated";
});

describe.each(["next", "return", "callbackUrl"])("the login page reading ?%s=", (name) => {
  it.each(UNSAFE)("redirects %s to /profile", (_label, value) => {
    expect(redirectFor(name, value)).toBe("/profile");
  });

  it.each(SAFE)("redirects %s to that page", (value, path) => {
    expect(redirectFor(name, value)).toBe(path);
  });
});

describe("the login page sign-in button", () => {
  it.each(UNSAFE)("hands /profile to the handshake for %s", async (_label, value) => {
    await expect(callbackFor("next", value)).resolves.toEqual({
      callbackUrl: "/auth/establishing?next=%2Fprofile",
    });
  });

  it.each(SAFE)("hands %s to the handshake as its page", async (value, path) => {
    await expect(callbackFor("callbackUrl", value)).resolves.toEqual({
      callbackUrl: `/auth/establishing?next=${encodeURIComponent(path)}`,
    });
  });
});

describe("the login page initial paint (LCP)", () => {
  it("renders the sign-in heading and Google button immediately while session status is loading", () => {
    mockStatus = "loading";
    render(<LoginPage />);
    expect(screen.getByRole("heading", { name: "Alchm.kitchen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
  });
});
