/**
 * `/ingredients` is built ahead of time, so the first browser render must repeat
 * HTML made hours or days earlier. If it reads the clock it draws another list,
 * and React throws the page away and starts again (hydration error #418).
 */
import { act } from "react";
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { calculatePlanetaryHoursInfluence } from "@/calculations/core/planetaryInfluences";
import { UserProvider } from "@/contexts/UserContext";
import { formatIngredientDisplayName } from "@/lib/ingredients/coverageQuality";
import {
  diversifyScoredIngredients,
  getPlanetaryDayRuler,
  scoreIngredientForMoment,
} from "@/lib/ingredients/recommendationScoring";
import { getSlimIngredients } from "@/lib/ingredients/slimIngredients";
import { IngredientsExplorer, type ExplorerIngredient } from "../IngredientsExplorer";

jest.mock("server-only", () => ({}));
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
  signIn: jest.fn(),
}));

const FOODS: ExplorerIngredient[] = getSlimIngredients();

/** A winter night in New York, 13 minutes before the sun comes up. */
const BUILT = "2026-12-16T12:00:00Z";

/** Two parts fire to one of water and one of earth, by the page's planet and sign weights. */
const PLANETS = {
  Sun: { sign: "sagittarius", degree: 24 },
  Moon: { sign: "pisces", degree: 15 },
  Mars: { sign: "virgo", degree: 6 },
  Saturn: { sign: "aries", degree: 7 },
};

const originalFetch = global.fetch;
let planetsArrive: () => void = () => undefined;
let opened: OpenedPage | undefined;

function cards(page: ParentNode = document): string[] {
  return [...page.querySelectorAll("article h3")].map((heading) => heading.textContent ?? "");
}

/** The text of every badge on the cards that ends this way. */
function badges(ending: string): string[] {
  return [...document.querySelectorAll("article span")]
    .map((span) => span.textContent ?? "")
    .filter((text) => text.endsWith(ending));
}

/** What the scoring engine itself puts first at that daylight hour, with `PLANETS` in the sky. */
function rankedAt(at: string): string[] {
  const date = new Date(at);
  const sky = {
    currentElementals: { Fire: 0.5, Water: 0.25, Earth: 0.25, Air: 0 },
    zodiacSign: PLANETS.Sun.sign,
    planetaryPositions: PLANETS,
    isDaytime: true,
    hourRuler: calculatePlanetaryHoursInfluence(date).hourRuler,
    dayRuler: getPlanetaryDayRuler(date),
    date,
  };
  const scored = FOODS.map(({ name, category, subcategory, elementalProperties, qualities, seasonality, season }) => {
    const food = { name, category, elementalProperties, ...(subcategory ? { subcategory } : {}) };
    const { score, dominantElement } = scoreIngredientForMoment({ ...food, qualities, seasonality, season }, sky);
    return { ...food, compatibilityScore: score, dominantElement };
  });
  scored.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
  return diversifyScoredIngredients(scored, { topWindow: 48 })
    .slice(0, 24)
    .map(({ name }) => formatIngredientDisplayName(name));
}

/** Open the page built at `BUILT` in a browser whose clock says `openedAt`. */
async function visit(openedAt: string): Promise<{ prebuilt: string[]; errors: string[] }> {
  const page = (
    <UserProvider>
      <IngredientsExplorer ingredients={FOODS} />
    </UserProvider>
  );
  opened = await openPrebuilt(page, { builtAt: BUILT, openedAt });
  const html = document.createElement("div");
  html.innerHTML = opened.html;
  return { prebuilt: cards(html), errors: opened.errors };
}

/** The list as it stands once the planet positions have arrived. */
async function settled(): Promise<string[]> {
  await act(async () => {
    planetsArrive();
    await new Promise((done) => setTimeout(done, 0));
  });
  return cards();
}

const ELEVEN = "2026-12-16T16:00:00Z";
const ONE = "2026-12-16T18:00:00Z";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/ingredients");
  const planets = new Promise<void>((resolve) => {
    planetsArrive = resolve;
  });
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    if (String(input) !== "/api/planetary-positions") return new Response("{}", { status: 503 });
    await planets;
    return new Response(JSON.stringify({ positions: PLANETS }));
  });
});

afterEach(async () => {
  await opened?.close();
  opened = undefined;
  global.fetch = originalFetch;
});

describe("the first browser render of /ingredients", () => {
  it.each([
    ["at the moment it was built", BUILT],
    ["half an hour later, with the sun up but every hour-based value unchanged", "2026-12-16T12:30:00Z"],
    ["two hours later", "2026-12-16T14:00:00Z"],
    ["the next day", "2026-12-17T12:00:00Z"],
    ["in another season", "2027-04-15T12:00:00Z"],
  ])("repeats the prebuilt page %s", async (_when, at) => {
    const { prebuilt, errors } = await visit(at);
    expect(prebuilt).toHaveLength(24);
    expect(errors).toEqual([]);
  });

  it("repeats it for a returning visitor too, then shows the live ranking at once", async () => {
    localStorage.setItem(
      "alchm:planetary:cache",
      JSON.stringify({ positions: PLANETS, ts: new Date(ELEVEN).getTime() }),
    );
    const { errors } = await visit(ELEVEN);
    expect(errors).toEqual([]);
    expect(cards()).toEqual(rankedAt(ELEVEN));
  });
});

describe("the live ranking on /ingredients", () => {
  it.each([ELEVEN, ONE])("replaces the prebuilt order once, with the ranking for %s", async (at) => {
    const { prebuilt } = await visit(at);
    // The clock is known by now but the planets are not: nothing has moved.
    expect(cards()).toEqual(prebuilt);
    expect(badges("% match")).toEqual(Array(24).fill("…% match"));

    const live = await settled();
    expect(live).toEqual(rankedAt(at));
    expect(badges("% match").filter((label) => /^\d\d% match$/.test(label))).toHaveLength(24);
  });

  it("depends on the hour", () => {
    expect(rankedAt(ELEVEN)).not.toEqual(rankedAt(ONE));
  });

  it("knows what is in season before the planets arrive", async () => {
    window.history.replaceState(null, "", "/ingredients?peak=1");
    await visit(ELEVEN);
    expect(cards()).toHaveLength(24);
    expect(badges("Peak Season")).toHaveLength(24);
    expect(badges("% match")).toEqual(Array(24).fill("…% match"));
  });
});
