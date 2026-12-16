/**
 * `/recipe-builder` is built ahead of time and names the day's planet, so from
 * the day after a deploy its HTML comes from another planetary day.
 */
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { RecipeBuilderProvider } from "@/contexts/RecipeBuilderContext";
import { UserProvider } from "@/contexts/UserContext";
import RecipeBuilderPage from "../page";

jest.mock("next/dynamic", () => () => () => null);
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
  signIn: jest.fn(),
}));

const WEDNESDAY = "2026-12-16T17:00:00Z";
const THURSDAY = "2026-12-17T17:00:00Z";

let opened: OpenedPage;

async function open(openedAt: string): Promise<OpenedPage> {
  const page = (
    <UserProvider>
      <RecipeBuilderProvider>
        <RecipeBuilderPage />
      </RecipeBuilderProvider>
    </UserProvider>
  );
  opened = await openPrebuilt(page, { builtAt: WEDNESDAY, openedAt });
  return opened;
}

afterEach(() => opened.close());

it.each([
  ["at the moment it was built", WEDNESDAY],
  ["the next day", THURSDAY],
])("repeats the prebuilt page %s", async (_when, at) => {
  const { errors } = await open(at);
  expect(errors).toEqual([]);
});

it("names no planet until the browser's clock is known, then names the day's", async () => {
  const { html } = await open(THURSDAY);
  expect(html).not.toContain("Mercury");
  expect(html).not.toMatch(/(Fire|Water|Earth|Air) Element Energy/);

  expect(document.body.textContent).toContain("Jupiter Day");
  expect(document.body.textContent).toMatch(/(Fire|Water|Earth|Air) Element Energy/);
});
