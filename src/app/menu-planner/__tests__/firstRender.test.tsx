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

async function open(openedAt: string): Promise<OpenedPage> {
  const page = (
    <UserProvider>
      <MenuPlannerPage />
    </UserProvider>
  );
  opened = await openPrebuilt(page, { builtAt: SATURDAY, openedAt });
  return opened;
}

function weekSwitcher(page: ParentNode): string {
  return page.querySelector('nav[aria-label="Week"]')?.textContent ?? "";
}

afterEach(() => opened.close());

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
