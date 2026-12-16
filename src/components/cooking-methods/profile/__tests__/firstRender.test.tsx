/**
 * Method pages are built ahead of time and kept, and their telemetry depends on
 * whether the sun is up. A page built by day is still served at night.
 */
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { AlchemicalProvider } from "@/contexts/AlchemicalContext/provider";
import { allCookingMethods } from "@/data/cooking/methods";
import { getAccuratePlanetaryPositions } from "@/utils/astrology/positions";
import { computeMethodSnapshot } from "@/utils/methodAlchemicalSnapshot";
import ReactionTelemetry from "../ReactionTelemetry";

/** New York, the sky these pages read: noon, and seven hours later, after sunset. */
const NOON = "2026-12-16T17:00:00Z";
const EVENING = "2026-12-17T00:00:00Z";

const { braising } = allCookingMethods;
let opened: OpenedPage | undefined;

async function open(openedAt: string): Promise<OpenedPage> {
  const page = (
    <AlchemicalProvider>
      <ReactionTelemetry methodId="braising" method={braising} />
    </AlchemicalProvider>
  );
  opened = await openPrebuilt(page, { builtAt: NOON, openedAt });
  return opened;
}

function harmonyAt(at: string): string {
  const { harmony } = computeMethodSnapshot("braising", braising, { date: new Date(at) });
  return `HARMONY_INDEX${Math.round(harmony.harmonyIndex)}%`;
}

afterEach(async () => {
  await opened?.close();
  opened = undefined;
});

it("has readings that depend on day and night", () => {
  const charge = (at: string) => computeMethodSnapshot("braising", braising, { date: new Date(at) }).kinetics?.charge;
  expect(charge(NOON)).not.toBe(charge(EVENING));
});

it("labels each method the same way under any sky, so a prebuilt page can show the labels", () => {
  const labels = (at?: string): unknown[] =>
    Object.entries(allCookingMethods).map(([id, method]) => {
      const date = new Date(at ?? NOON);
      const planetaryPositions = at ? getAccuratePlanetaryPositions(date) : {};
      const { kinetics } = computeMethodSnapshot(id, method, { date, planetaryPositions });
      return [id, kinetics?.forceClassification, kinetics?.thermalDirection];
    });
  for (const at of [NOON, EVENING, "2027-04-17T23:30:00Z", "2027-08-01T05:00:00Z"]) {
    expect(labels(at)).toEqual(labels());
  }
});

it.each([
  ["at the moment it was built", NOON],
  ["after sunset", EVENING],
])("repeats the prebuilt page %s", async (_when, at) => {
  const { errors } = await open(at);
  expect(errors).toEqual([]);
});

it("waits for the browser's clock, then shows the readings for that hour", async () => {
  const { html } = await open(EVENING);
  const prebuilt = document.createElement("div");
  prebuilt.innerHTML = html;
  expect(prebuilt.textContent).toBe(
    "LIVE_TELEMETRYbalancedstableCHARGE Q—POTENTIAL V—CURRENT I—POWER P—MONICA_CONSTANT—HARMONY_INDEX—",
  );
  expect(document.body.textContent).toContain("LIVE_TELEMETRYbalancedstableCHARGE Q");
  expect(document.body.textContent).not.toContain("—");
  expect(document.body.textContent).toContain(harmonyAt(EVENING));
});
