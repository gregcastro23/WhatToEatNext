/**
 * The onboarding page when the recipe is not in the first answer: asking again
 * sends the same ignition, stays on the reveal, and a double click starts one.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import OnboardingPage from "../page";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
const mockSession = { data: { user: { email: "new@example.com", name: "New" } }, status: "authenticated" };
jest.mock("next-auth/react", () => ({
  useSession: () => ({ ...mockSession, update: jest.fn() }),
}));
// Plain elements instead of animations; one component per tag, so inputs keep their values.
jest.mock("framer-motion", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  const animation = new Set(["animate", "initial", "exit", "transition", "whileHover", "whileTap"]);
  const elements = new Map<string, (props: Record<string, unknown>) => React.ReactElement>();
  const element = (tag: string): ((props: Record<string, unknown>) => React.ReactElement) => {
    const known = elements.get(tag);
    if (known) return known;
    const plain = (props: Record<string, unknown>): React.ReactElement =>
      createElement(tag, Object.fromEntries(Object.entries(props).filter(([name]) => !animation.has(name))));
    elements.set(tag, plain);
    return plain;
  };
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
    motion: new Proxy({}, { get: (_target, tag) => element(String(tag)) }),
  };
});
jest.mock("@/components/onboarding/LocationSearch", () => ({
  LocationSearch: ({ onLocationSelect }: { onLocationSelect: (location: unknown) => void }) => (
    <button
      type="button"
      onClick={() => onLocationSelect({ displayName: "New York", latitude: 40.7, longitude: -74 })}
    >
      Pick New York
    </button>
  ),
}));
jest.mock("@/components/food-diary/AddToDiaryModal", () => ({ AddToDiaryModal: () => null }));

const constitution = {
  userId: "user-1",
  spiritBalance: 25,
  essenceBalance: 25,
  matterBalance: 25,
  substanceBalance: 25,
  baseArchetype: "Root Alchemist",
  lastTransitSync: "2026-11-28T00:00:00.000Z",
};

function ignition(recipe: Record<string, unknown>): { ok: boolean; json: () => Promise<unknown> } {
  return { ok: true, json: async () => ({ success: true, alchemical_constitution: constitution, ...recipe }) };
}

/** Fills the form and submits it `times` times before the page can re-render. */
async function ignite(times = 1): Promise<void> {
  const { container } = render(<OnboardingPage />);
  fireEvent.click(await screen.findByText("Pick New York"));
  const when = container.querySelector('input[type="datetime-local"]');
  const form = container.querySelector("form");
  if (!when || !form) throw new Error("the onboarding form is missing");
  fireEvent.change(when, { target: { value: "1990-05-15T10:30" } });
  await act(async () => {
    for (let i = 0; i < times; i += 1) fireEvent.submit(form);
  });
}

describe("the onboarding reveal without a recipe yet", () => {
  it("asks again with the same ignition and shows the recipe on the reveal", async () => {
    const fetch = installFetchMock(
      jest
        .fn()
        .mockResolvedValueOnce(ignition({ cosmicRecipe: null, recipeStatus: "pending" }))
        .mockResolvedValueOnce(ignition({ cosmicRecipe: VALID_RECIPE, recipeStatus: "ready" })),
    );
    await ignite();

    expect(await screen.findByText(/still brewing\. Check again before you leave/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    });

    expect(await screen.findByText(VALID_RECIPE.title)).toBeTruthy();
    expect(screen.getByText("Your First Transmuted Recipe")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
    const bodies = fetch.mock.calls.map(([, init]) => String(init?.body));
    expect(bodies[1]).toBe(bodies[0]);
  });

  it.each([
    ["the request fails", () => Promise.reject(new Error("offline"))],
    ["the server could not check", async () => ignition({ cosmicRecipe: null, recipeStatus: "unchecked" })],
  ])("keeps a pending recipe pending when %s", async (_label, second) => {
    installFetchMock(
      jest
        .fn()
        .mockResolvedValueOnce(ignition({ cosmicRecipe: null, recipeStatus: "pending" }))
        .mockImplementationOnce(second),
    );
    await ignite();
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Check again" }));
    });
    expect(await screen.findByText(/may still be brewing: check again before you leave/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Check again" })).toBeTruthy();
  });

  it("says so when asking again made no recipe", async () => {
    installFetchMock(
      jest
        .fn()
        .mockResolvedValueOnce(ignition({ cosmicRecipe: null, recipeStatus: "pending" }))
        .mockResolvedValueOnce(ignition({ cosmicRecipe: null, recipeStatus: "retry" })),
    );
    await ignite();
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Check again" }));
    });
    expect(await screen.findByText("We couldn't brew your recipe this time.")).toBeTruthy();
  });

  it("says the complimentary recipe is used, with nothing to retry", async () => {
    installFetchMock(
      jest.fn().mockResolvedValue(
        ignition({
          cosmicRecipe: null,
          recipeStatus: "complimentary_used",
          recipeMessage: "Today's complimentary recipe has already been used.",
        }),
      ),
    );
    await ignite();

    expect(await screen.findByText("Today's complimentary recipe has already been used.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /again/i })).toBeNull();
  });

  it("sends one ignition for a double submit", async () => {
    const fetch = installFetchMock(jest.fn().mockResolvedValue(ignition({ cosmicRecipe: null })));
    await ignite(2);

    await waitFor(() => expect(screen.getByText("We couldn't brew your recipe this time.")).toBeTruthy());
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
