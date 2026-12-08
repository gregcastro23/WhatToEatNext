/** @jest-environment jsdom */

/**
 * After sign-in the handshake sends the visitor only to a page of this app.
 * Any other destination is replaced by the default one.
 */

import { act, render } from "@testing-library/react";
import { AuthHandshake } from "../AuthFollowups";

const mockRouter = { push: jest.fn(), replace: jest.fn() };
const mockUpdate = jest.fn();
let mockSessionData = { user: { onboardingComplete: true } };

jest.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: mockSessionData, status: "authenticated", update: mockUpdate }),
  signOut: jest.fn(),
}));
jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));

const ORIGIN = window.location.origin;

const UNSAFE: ReadonlyArray<[string, string]> = [
  ["a script URL", "javascript:void(0)"],
  ["a data URL", "data:text/html,x"],
  ["another site", "https://evil.example/profile"],
  ["a protocol-relative URL", "//evil.example"],
  ["a backslash path", "/\\evil.example"],
  ["a tab-split path", "/\t/evil.example"],
  ["an own-origin double slash", `${ORIGIN}//evil.example`],
  ["an API path", "/api/x"],
  ["an own-origin API URL", `${ORIGIN}/api/x`],
  ["a dot-segment path into the API", "/profile/%2e%2e/api/x"],
  ["a framework path", "/_next/x"],
];

/** Runs the checklist to its end and reports where the visitor was sent. */
async function destinationFor(redirectTo?: string): Promise<unknown> {
  render(<AuthHandshake {...(redirectTo === undefined ? {} : { redirectTo })} />);
  // Six checklist steps, each scheduled only after the one before it rendered.
  for (let step = 0; step < 10; step += 1) {
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
  }
  expect(mockRouter.push).toHaveBeenCalledTimes(1);
  return mockRouter.push.mock.calls[0]?.[0];
}

beforeEach(() => {
  jest.useFakeTimers();
  mockRouter.push.mockReset();
  mockRouter.replace.mockReset();
  mockUpdate.mockReset();
  mockUpdate.mockResolvedValue(undefined);
  mockSessionData = { user: { onboardingComplete: true } };
});

afterEach(() => {
  jest.useRealTimers();
});

describe("AuthHandshake for an onboarded visitor", () => {
  it.each(UNSAFE)("sends %s to /profile", async (_label, redirectTo) => {
    await expect(destinationFor(redirectTo)).resolves.toBe("/profile");
  });

  it.each([
    "/recipes/x?y=1#z",
    "/feed?tab=transmute",
    "/t/abc?join=1",
    "/apiary",
  ])("keeps the page %s", async (redirectTo) => {
    await expect(destinationFor(redirectTo)).resolves.toBe(redirectTo);
  });

  it("reduces an own-origin URL to its path", async () => {
    await expect(destinationFor(`${ORIGIN}/recipes/x?y=1`)).resolves.toBe("/recipes/x?y=1");
  });

  it("goes to /profile when no destination is given", async () => {
    await expect(destinationFor()).resolves.toBe("/profile");
  });
});

describe("AuthHandshake for a visitor who still has to onboard", () => {
  beforeEach(() => {
    mockSessionData = { user: { onboardingComplete: false } };
  });

  it.each(UNSAFE)("drops the return address for %s", async (_label, redirectTo) => {
    await expect(destinationFor(redirectTo)).resolves.toBe("/onboarding");
  });

  it("carries a page through onboarding as the return address", async () => {
    await expect(destinationFor("/recipes/x?y=1")).resolves.toBe(
      "/onboarding?return=%2Frecipes%2Fx%3Fy%3D1",
    );
  });

  it("carries only the path of an own-origin URL", async () => {
    await expect(destinationFor(`${ORIGIN}/recipes/x`)).resolves.toBe(
      "/onboarding?return=%2Frecipes%2Fx",
    );
  });

  it.each([undefined, "/onboarding"])("goes to plain /onboarding for %s", async (redirectTo) => {
    await expect(destinationFor(redirectTo)).resolves.toBe("/onboarding");
  });
});
