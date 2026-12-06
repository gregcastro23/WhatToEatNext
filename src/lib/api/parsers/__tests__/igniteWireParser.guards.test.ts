/**
 * @jest-environment node
 *
 * `parseIgniteResponse` against what POST /api/agent-forge/ignite really sends:
 * birth data and natal chart come from the same functions the route calls, with
 * only the astrologize fetch replaced.
 */
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { calculateNatalChart } from "@/services/natalChartService";
import { enrichBirthDataWithInstant } from "@/utils/astrology/birthTimezone";
import { parseIgniteResponse } from "../igniteWireParser";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

function celestialBody(key: string, index: number): Record<string, unknown> {
  const label = SIGNS[index % SIGNS.length] ?? "Aries";
  return {
    key,
    label: key,
    Sign: { key: label.toLowerCase(), zodiac: label.toLowerCase(), label },
    ChartPosition: { Ecliptic: { DecimalDegrees: index * 31.5, ArcDegrees: { degrees: index * 31, minutes: 30, seconds: 0 } } },
    isRetrograde: false,
  };
}

const BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

function astrologizeBody(): Record<string, unknown> {
  const rows = BODIES.map(celestialBody);
  return {
    _celestialBodies: { all: rows, ...Object.fromEntries(BODIES.map((key, index) => [key, rows[index]])) },
    ascendant: { sign: "Virgo", degree: 0, minute: 59, exactLongitude: 150.98 },
  };
}

const constitution = {
  userId: "user-1",
  spiritBalance: 37,
  essenceBalance: 33,
  matterBalance: 20,
  substanceBalance: 10,
  baseArchetype: "Root Alchemist",
  lastTransitSync: "2026-11-27T00:00:00.000Z",
};

let wire: Record<string, unknown> = {};

beforeAll(async () => {
  global.fetch = jest.fn(() => Promise.resolve(new Response(JSON.stringify(astrologizeBody()), { status: 200 })));
  const birthData = enrichBirthDataWithInstant({ dateTime: "1991-06-23T10:24:00.000Z", latitude: 40.6526, longitude: -73.9497 });
  const natalChart = await calculateNatalChart(birthData);
  wire = {
    success: true,
    alchemical_constitution: constitution,
    cosmicRecipe: null,
    recipeStatus: "retry",
    birthData,
    natalChart,
  };
});

/** The route's body as the client receives it, free to edit. */
function received(edit: Record<string, unknown> = {}): unknown {
  const body: unknown = JSON.parse(JSON.stringify({ ...wire, ...edit }));
  return body;
}

describe("parseIgniteResponse", () => {
  it("keeps the route's constitution, birth data and natal chart whole", () => {
    const expected: unknown = JSON.parse(JSON.stringify(wire));
    const parsed = parseIgniteResponse(received());
    expect(parsed.success).toBe(true);
    expect({ ...parsed, cosmicRecipe: null }).toStrictEqual(expected);
    expect(parsed.birthData?.utcInstant).toBe("1991-06-23T14:24:00.000Z");
    expect(parsed.natalChart?.planets).toHaveLength(11);
  });

  // The generator's shape has no elementalProperties, which RecipeCard reads
  // unguarded: it must be mapped, never passed through.
  it("maps the generator's own recipe shape to the card's", () => {
    expect(parseIgniteResponse(received({ cosmicRecipe: VALID_RECIPE })).cosmicRecipe).toMatchObject({
      name: "Test",
      elementalProperties: { Fire: 0.25, Water: 0.15, Earth: 0.4, Air: 0.2 },
    });
  });

  it.each([
    ["an accepted background job", { success: true, status: "accepted", jobId: "job-1" }],
    ["a generator recipe missing its steps", { ...VALID_RECIPE, steps: undefined }],
    ["a bare title", { title: "Broth" }],
  ])("reads %s as no recipe", (_label, cosmicRecipe) => {
    expect(parseIgniteResponse(received({ cosmicRecipe })).cosmicRecipe).toBeUndefined();
  });

  it.each([
    ["a recipe", { cosmicRecipe: VALID_RECIPE, recipeStatus: "ready" }, "ready"],
    ["a pending recipe", { recipeStatus: "pending" }, "pending"],
    ["a used complimentary recipe", { recipeStatus: "complimentary_used" }, "complimentary_used"],
    ["an unavailable recipe", { recipeStatus: "unavailable" }, "unavailable"],
    ["an unchecked recipe", { recipeStatus: "unchecked" }, "unchecked"],
    ["a status it does not know", { recipeStatus: "soon" }, "retry"],
    ["a ready recipe it cannot show", { cosmicRecipe: { title: "Broth" }, recipeStatus: "ready" }, "retry"],
  ])("reports %s", (_label, edit, status) => {
    expect(parseIgniteResponse(received(edit)).recipeStatus).toBe(status);
  });

  it("keeps the server's recipe message", () => {
    expect(parseIgniteResponse(received({ recipeMessage: "Used today." })).recipeMessage).toBe("Used today.");
  });

  it("passes a renderable recipe through with every key", () => {
    const recipe = { name: "Broth", elementalProperties: { Fire: 0.2 }, ingredients: [{ name: "leek", amount: "2" }], extra: 1 };
    expect(parseIgniteResponse(received({ cosmicRecipe: recipe })).cosmicRecipe).toStrictEqual(recipe);
  });

  it("keeps the message a refused ignition shows", () => {
    expect(parseIgniteResponse({ success: false, message: "Could not resolve the birthplace." })).toStrictEqual({
      success: false,
      message: "Could not resolve the birthplace.",
    });
  });

  it.each(["userId", "baseArchetype", "lastTransitSync"])("drops a constitution without its %s", (key) => {
    const entries = Object.entries(constitution).filter(([name]) => name !== key);
    const body = received({ alchemical_constitution: Object.fromEntries(entries) });
    expect(parseIgniteResponse(body).alchemical_constitution).toBeUndefined();
  });

  it("reads a null body, or a success that is not true, as a failure", () => {
    expect(parseIgniteResponse(JSON.parse("null"))).toStrictEqual({ success: false });
    expect(parseIgniteResponse(received({ success: "true" })).success).toBe(false);
  });

  it("drops a constitution holding the Infinity JSON.parse makes of 1e999", () => {
    const text = JSON.stringify(wire).replace('"spiritBalance":37', '"spiritBalance":1e999');
    expect(text).toContain("1e999");
    expect(parseIgniteResponse(JSON.parse(text)).alchemical_constitution).toBeUndefined();
  });

  it("drops a natal chart that lost its planets, keeping the birth data", () => {
    const chart: unknown = JSON.parse(JSON.stringify(wire.natalChart));
    const mutated = typeof chart === "object" && chart !== null ? { ...chart, planets: undefined } : chart;
    const parsed = parseIgniteResponse(received({ natalChart: mutated }));
    expect(parsed.natalChart).toBeUndefined();
    expect(parsed.birthData).toBeDefined();
  });
});
