/**
 * `/cuisines` is built ahead of time with the sauce studio in it, and the studio
 * opens on the current season. Its HTML can be opened after sunset, or in winter
 * when it was built in autumn.
 */
import { act, fireEvent, within } from "@testing-library/react";
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { AlchemicalProvider } from "@/contexts/AlchemicalContext/provider";
import { UserProvider } from "@/contexts/UserContext";
import EnhancedSauceRecommender from "../EnhancedSauceRecommender";

jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
}));

/** New York, the sky the studio reads: an autumn noon, that evening, and a winter noon. */
const AUTUMN_NOON = "2026-12-16T17:00:00Z";
const AUTUMN_EVENING = "2026-12-17T00:00:00Z";
const WINTER_NOON = "2026-12-21T17:00:00Z";

let opened: OpenedPage;

async function open(openedAt: string): Promise<OpenedPage> {
  const page = (
    <UserProvider>
      <AlchemicalProvider>
        <EnhancedSauceRecommender />
      </AlchemicalProvider>
    </UserProvider>
  );
  opened = await openPrebuilt(page, { builtAt: AUTUMN_NOON, openedAt });
  return opened;
}

/** The line under "Cosmic Sync": what the studio takes the season and the time of day to be. */
const skyLabel = (page: HTMLElement): string => {
  const button = within(page).getByText("Cosmic Sync").closest("button");
  return button?.lastElementChild?.textContent ?? "";
};
const seasonField = (page: HTMLElement): HTMLElement => within(page).getByLabelText(/Season/);

beforeEach(() => localStorage.clear());
afterEach(() => opened.close());

it.each([
  ["at the moment it was built", AUTUMN_NOON],
  ["after sunset", AUTUMN_EVENING],
  ["in another season", WINTER_NOON],
])("repeats the prebuilt page %s", async (_when, at) => {
  const { errors } = await open(at);
  expect(errors).toEqual([]);
});

it("names no season or time of day until the browser's clock is known", async () => {
  const { html } = await open(WINTER_NOON);
  const prebuilt = document.createElement("div");
  prebuilt.innerHTML = html;
  expect(skyLabel(prebuilt)).toBe("Season · time of day");
  expect(seasonField(prebuilt)).toHaveValue("all");
});

it.each([
  [AUTUMN_NOON, "Fall · Daytime", "autumn"],
  [AUTUMN_EVENING, "Fall · Night", "autumn"],
  [WINTER_NOON, "Winter · Daytime", "winter"],
])("opens on the visitor's own season and time of day at %s", async (at, label, season) => {
  await open(at);
  expect(skyLabel(document.body)).toBe(label);
  expect(seasonField(document.body)).toHaveValue(season);
});

it("keeps the season a visitor picks", async () => {
  await open(WINTER_NOON);
  for (const season of ["summer", "all"]) {
    act(() => {
      fireEvent.change(seasonField(document.body), { target: { value: season } });
    });
    expect(seasonField(document.body)).toHaveValue(season);
  }
});
