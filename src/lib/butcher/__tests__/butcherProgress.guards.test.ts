/**
 * @jest-environment jsdom
 */
import { parseButcherRecipeMatches } from "@/lib/api/parsers/butcherRecipeMatchWireParser";
import {
  BUTCHER_PROGRESS_INVALID_KEY,
  BUTCHER_PROGRESS_STORAGE_KEY,
  defaultButcherProgress,
  migrateProgressV1,
  readButcherProgress,
} from "@/lib/butcher/science/butcherProgress";

describe("butcherProgress & butcherRecipeMatchWireParser guards", () => {
  beforeEach(() => window.localStorage.clear());

  it("rejects JSON null, non-finite 1e999, fractional order counts, and missing species in v1/v2 progress", () => {
    expect(migrateProgressV1(JSON.parse("null"))).toBeNull();
    expect(
      migrateProgressV1({
        completedOrders: 2.5,
        currentStreak: 1,
        bestStreak: 2,
        bestScore: 80,
        tierCompleted: { apprentice: 1, journeyman: 1, master: 0 },
      }),
    ).toBeNull();
    expect(
      migrateProgressV1({
        completedOrders: 2,
        currentStreak: 1,
        bestStreak: 2,
        bestScore: 1e999,
        tierCompleted: { apprentice: 1, journeyman: 1, master: 0 },
      }),
    ).toBeNull();

    const invalidV2 = JSON.stringify({
      version: 2,
      ...defaultButcherProgress(),
      speciesMastery: {
        ...defaultButcherProgress().speciesMastery,
        beef: { passed: 1, masterPassed: 0, bestScore: -5 },
      },
    });
    window.localStorage.setItem(BUTCHER_PROGRESS_STORAGE_KEY, invalidV2);
    expect(readButcherProgress()).toEqual(defaultButcherProgress());
    expect(window.localStorage.getItem(BUTCHER_PROGRESS_INVALID_KEY)).toBe(invalidV2);
  });

  it("validates /api/recipes cut match wire payloads and rejects malformed envelopes or all-malformed rows", () => {
    expect(() => parseButcherRecipeMatches(JSON.parse("null"))).toThrow();
    expect(() => parseButcherRecipeMatches({ success: "yes", recipes: [] })).toThrow();
    expect(() =>
      parseButcherRecipeMatches({
        success: true,
        recipes: [{ id: "", name: "" }, { id: "r1", name: 42 }],
      }),
    ).toThrow("All /api/recipes summary rows were malformed");

    expect(parseButcherRecipeMatches({ success: true, recipes: [] })).toEqual([]);
    expect(
      parseButcherRecipeMatches({
        success: true,
        recipes: [
          { id: "braised-short-rib", name: "Braised Short Rib", cuisine: "French" },
          { id: "", name: "Bad Row" },
        ],
      }),
    ).toEqual([{ id: "braised-short-rib", name: "Braised Short Rib", cuisine: "French" }]);
  });
});
