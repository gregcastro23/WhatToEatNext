/** @jest-environment jsdom */

/**
 * Onboarding follows its `return` address only to a page of this app;
 * anything else ends at /profile.
 */

import { render, waitFor } from "@testing-library/react";
import OnboardingPage from "../page";

const mockRouter = { push: jest.fn(), replace: jest.fn() };
const mockSession = {
  data: { user: { onboardingComplete: true, name: "Test Cook", email: "cook@example.com" } },
  status: "authenticated",
  update: jest.fn(),
};
let mockQuery = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockQuery,
}));
jest.mock("next-auth/react", () => ({ useSession: () => mockSession }));
jest.mock("@/components/RecipeCard", () => ({ RecipeCard: () => null }));
jest.mock("@/components/onboarding/LocationSearch", () => ({ LocationSearch: () => null }));

/** Where an already-onboarded visitor is sent for a given `return` value. */
async function destinationFor(value: string | null): Promise<unknown> {
  mockQuery = new URLSearchParams(value === null ? [] : [["return", value]]);
  render(<OnboardingPage />);
  await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
  return mockRouter.replace.mock.calls[0]?.[0];
}

beforeEach(() => {
  mockRouter.push.mockReset();
  mockRouter.replace.mockReset();
});

describe("onboarding's return address", () => {
  it.each([
    ["a script URL", "javascript:void(0)"],
    ["another site", "https://evil.example/profile"],
    ["an absolute URL on this origin", `${window.location.origin}/recipes/x`],
    ["a protocol-relative URL", "//evil.example"],
    ["a backslash path", "/\\evil.example"],
    ["a tab-split path", "/\t/evil.example"],
    ["a newline-split path", "/\n/evil.example"],
    ["a dot-segment double slash", "/.//evil.example"],
    ["an API path", "/api/x"],
    ["a dot-segment path into the API", "/profile/%2e%2e/api/x"],
    ["a framework path", "/_next/x"],
  ])("sends %s to /profile", async (_label, value) => {
    await expect(destinationFor(value)).resolves.toBe("/profile");
  });

  it.each([
    "/recipes/x?y=1#z",
    "/feed?tab=transmute",
    "/t/abc?join=1",
    "/apiary",
  ])("keeps the page %s", async (value) => {
    await expect(destinationFor(value)).resolves.toBe(value);
  });

  it("goes to /profile without one", async () => {
    await expect(destinationFor(null)).resolves.toBe("/profile");
  });
});
