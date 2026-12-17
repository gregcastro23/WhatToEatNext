/**
 * `/menu-planner` (also what `/meal-plan` and `/meal-plan/groceries` open) is
 * built ahead of time and always opens on the current week, so from the Sunday
 * after a deploy its HTML comes from another week.
 */
import { act, fireEvent, screen } from "@testing-library/react";
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { UserProvider } from "@/contexts/UserContext";
import MenuPlannerPage from "../page";

jest.mock("next/dynamic", () => () => () => null);
jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
  signIn: jest.fn(),
}));
jest.mock("@/contexts/SpacetimeContext", () => ({
  useSpacetime: () => ({ connection: null, status: "disconnected" }),
}));

const SATURDAY = "2026-12-19T17:00:00Z";
const SUNDAY = "2026-12-20T17:00:00Z";

let opened: OpenedPage;

beforeEach(() => {
  window.localStorage.clear();
});

async function open(openedAt: string, beforeHydrate?: () => void): Promise<OpenedPage> {
  const page = (
    <UserProvider>
      <MenuPlannerPage />
    </UserProvider>
  );
  opened = await openPrebuilt(page, { builtAt: SATURDAY, openedAt, beforeHydrate });
  return opened;
}

function weekSwitcher(page: ParentNode): string {
  return page.querySelector('nav[aria-label="Week"]')?.textContent ?? "";
}

afterEach(async () => {
  await opened.close();
  window.localStorage.clear();
});

it.each([
  ["at the moment it was built", SATURDAY],
  ["the next day, in another week", SUNDAY],
])("repeats the prebuilt page %s", async (_when, at) => {
  const { errors } = await open(at);
  expect(errors).toEqual([]);
});

it("opens on this week, and names its dates once the browser's clock is known", async () => {
  const { html } = await open(SUNDAY);
  const prebuilt = document.createElement("div");
  prebuilt.innerHTML = html;
  expect(weekSwitcher(prebuilt)).toBe("This week");
  expect(weekSwitcher(document)).toBe("Dec 20 – 26, 2026");
});

it("still offers the way back from another week", async () => {
  await open(SUNDAY);
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
  });
  expect(weekSwitcher(document)).toBe("Dec 27 – Jan 2, 2027This week");
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "This week" }));
  });
  expect(weekSwitcher(document)).toBe("Dec 20 – 26, 2026");
});

it("hydrates returning-visitor localStorage preferences and meal plan after mount without #418 errors", async () => {
  const { html, errors } = await open(SUNDAY, () => {
    window.localStorage.setItem(
      "alchm-generation-preferences",
      JSON.stringify({
        preferredCuisines: ["Italian", "Japanese"],
        dietaryRestrictions: ["vegetarian"],
        maxPrepTimeMinutes: 30,
      }),
    );
    window.localStorage.setItem(
      "alchm:meal-plan:v1",
      JSON.stringify([
        {
          id: "entry-1",
          date: "2026-12-21",
          recipeId: "recipe-1",
          recipeName: "Risotto",
          mealType: "dinner",
          servings: 2,
          addedAt: 1700000000000,
        },
      ]),
    );
  });

  const prebuilt = document.createElement("div");
  prebuilt.innerHTML = html;
  const prebuiltChips = prebuilt.querySelector('[aria-label="Active plan settings"]')?.textContent ?? "";
  expect(prebuiltChips).toContain("Set preferences");
  expect(prebuiltChips).not.toContain("Italian, Japanese");

  expect(errors).toEqual([]);
  const hydratedChips = document.querySelector('[aria-label="Active plan settings"]')?.textContent ?? "";
  expect(hydratedChips).toContain("Italian, Japanese");
  expect(hydratedChips).toContain("vegetarian");
  expect(hydratedChips).toContain("≤ 30 min");
  expect(hydratedChips).toContain("Plan settings");
});
