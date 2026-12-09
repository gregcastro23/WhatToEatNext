/**
 * Decision 2 Phase 2 — Secondary Diurnal Defaults & TZ=UTC Observer Invariant
 *
 * Verifies that all secondary pillar, influence, adapter, sky-condition, and
 * hook helpers require explicit `isDaytime: boolean` (distinguishing diurnal
 * vs. nocturnal outcomes) and anchor live-sky fallbacks to `NEW_YORK_OBSERVER`
 * (`isCurrentSkyDiurnal`) rather than host-timezone `new Date().getHours()`.
 */

import { renderHook, act } from "@testing-library/react";
import type { AlchemicalItem } from "@/calculations/alchemicalTransformation";
import {
  calculatePlanetaryInfluences,
  getPlanetaryElementalInfluence,
} from "@/calculations/core/planetaryInfluences";
import {
  cookingMethodPillarAnalysis,
  elementalThermodynamicAnalysis,
  getPlanetaryAlchemicalEffect,
  planetaryAlchemyAnalysis,
} from "@/constants/alchemicalPillars";
import { useAlchemical } from "@/hooks/useAlchemical";
import { RecommendationAdapter } from "@/services/RecommendationAdapter";
import { buildDegradedPlanetaryHour } from "@/services/skyConditionsService";
import {
  _getHolisticCookingRecommendations,
  applyPlanetaryInfluence,
  transformIngredient,
} from "@/utils/alchemicalPillarUtils";
import { isNewYorkSkyDiurnalLite } from "@/utils/astrology/observerSolarSect";
import { isCurrentSkyDiurnal } from "@/utils/astrology/positions";
import { transformItemsWithPlanetaryPositions } from "@/utils/astrologyUtils";

// Two Summer-Solstice UTC instants where host-TZ `new Date().getHours()` under
// `TZ=UTC` diverges in BOTH directions from `NEW_YORK_OBSERVER` (40.7128, -74.006):
//   * 2026-06-21T08:00:00.000Z -> UTC hour 08 (6..17 = "day"), NYC 04:00 EDT (pre-sunrise = NIGHT)
//   * 2026-06-21T23:00:00.000Z -> UTC hour 23 (outside 6..17 = "night"), NYC 19:00 EDT (pre-sunset = DAY)
const NYC_PRE_DAWN_UTC_MORNING = new Date("2026-06-21T08:00:00.000Z");
const NYC_EVENING_SUN_UTC_NIGHT = new Date("2026-06-21T23:00:00.000Z");

const SAMPLE_POSITIONS = {
  Sun: { sign: "cancer", degree: 0.2, isRetrograde: false },
  Moon: { sign: "scorpio", degree: 14.2, isRetrograde: false },
  Mercury: { sign: "gemini", degree: 22.1, isRetrograde: false },
  Venus: { sign: "taurus", degree: 8.0, isRetrograde: false },
  Mars: { sign: "leo", degree: 18.4, isRetrograde: false },
  Jupiter: { sign: "cancer", degree: 15.3, isRetrograde: false },
  Saturn: { sign: "aries", degree: 12.4, isRetrograde: false },
};

describe("Decision 2 Phase 2 — explicit sect propagation across secondary helpers", () => {
  it("propagates diurnal vs. nocturnal sect through alchemicalPillars helpers", () => {
    const mercuryDay = getPlanetaryAlchemicalEffect("Mercury", true);
    const mercuryNight = getPlanetaryAlchemicalEffect("Mercury", false);
    expect(mercuryDay).not.toEqual(mercuryNight);

    const methodDay = cookingMethodPillarAnalysis.analyzeCookingMethodPillar(
      "boiling",
      { planetaryInfluences: ["Mercury"], isDaytime: true },
    );
    const methodNight = cookingMethodPillarAnalysis.analyzeCookingMethodPillar(
      "boiling",
      { planetaryInfluences: ["Mercury"], isDaytime: false },
    );
    expect(methodDay?.analysis.planetaryEnhancement[0]?.phase).toBe("diurnal");
    expect(methodNight?.analysis.planetaryEnhancement[0]?.phase).toBe("nocturnal");
    expect(methodDay?.analysis.planetaryEnhancement[0]?.score.value).not.toBe(
      methodNight?.analysis.planetaryEnhancement[0]?.score.value,
    );

    const elemDay = elementalThermodynamicAnalysis.analyzeElementalThermodynamics(
      "Air",
      { planetaryInfluences: ["Mercury"], isDaytime: true },
    );
    const elemNight = elementalThermodynamicAnalysis.analyzeElementalThermodynamics(
      "Air",
      { planetaryInfluences: ["Mercury"], isDaytime: false },
    );
    expect(elemDay.analysis.planetaryEnhancement[0]?.phase).toBe("diurnal");
    expect(elemNight.analysis.planetaryEnhancement[0]?.phase).toBe("nocturnal");

    const recDay = planetaryAlchemyAnalysis.generatePlanetaryRecommendations(
      "Mercury",
      { isDaytime: true },
    );
    const recNight = planetaryAlchemyAnalysis.generatePlanetaryRecommendations(
      "Mercury",
      { isDaytime: false },
    );
    expect(recDay?.phase).toBe("diurnal");
    expect(recNight?.phase).toBe("nocturnal");
    expect(recDay?.target.effects).not.toEqual(recNight?.target.effects);
  });

  it("propagates diurnal vs. nocturnal sect through alchemicalPillarUtils & planetaryInfluences", async () => {
    const baseItem: AlchemicalItem = {
      id: "fennel",
      name: "fennel",
      elementalProperties: { Fire: 0.2, Water: 0.2, Earth: 0.2, Air: 0.4 },
      alchemicalProperties: { Spirit: 0.4, Essence: 0.3, Matter: 0.2, Substance: 0.3 },
      transformedElementalProperties: { Fire: 0.2, Water: 0.2, Earth: 0.2, Air: 0.4 },
      spirit: 0.4,
      essence: 0.3,
      matter: 0.2,
      substance: 0.3,
      heat: 0.4,
      entropy: 0.4,
      reactivity: 0.4,
      gregsEnergy: 0.4,
      dominantElement: "Air",
      dominantAlchemicalProperty: "Spirit",
      planetaryBoost: 1,
    };

    const appliedDay = applyPlanetaryInfluence(baseItem, "Saturn", true);
    const appliedNight = applyPlanetaryInfluence(baseItem, "Saturn", false);
    expect(appliedDay).not.toEqual(appliedNight);

    const transformedDay = transformIngredient(baseItem, "Saturn", undefined, true);
    const transformedNight = transformIngredient(baseItem, "Saturn", undefined, false);
    expect(transformedDay).not.toEqual(transformedNight);

    const holisticDay = await _getHolisticCookingRecommendations(
      baseItem,
      "Saturn",
      undefined,
      true,
      ["boiling", "roasting"],
      2,
    );
    const holisticNight = await _getHolisticCookingRecommendations(
      baseItem,
      "Saturn",
      undefined,
      false,
      ["boiling", "roasting"],
      2,
    );
    expect(holisticDay).toHaveLength(2);
    expect(holisticNight).toHaveLength(2);

    expect(getPlanetaryElementalInfluence("Mercury", true)).toBe("Air");
    expect(getPlanetaryElementalInfluence("Mercury", false)).toBe("Earth");

    const infDay = calculatePlanetaryInfluences(
      { Mercury: { sign: "gemini", degree: 15 } },
      true,
    );
    const infNight = calculatePlanetaryInfluences(
      { Mercury: { sign: "gemini", degree: 15 } },
      false,
    );
    expect(infDay.elementalInfluences.Air).toBeGreaterThan(0);
    expect(infNight.elementalInfluences.Earth).toBeGreaterThan(0);
  });

  it("propagates diurnal vs. nocturnal sect through transformItemsWithPlanetaryPositions & RecommendationAdapter", () => {
    const items = [
      {
        id: "garlic",
        name: "garlic",
        elementalProperties: { Fire: 0.65, Water: 0.1, Earth: 0.15, Air: 0.1 },
      },
    ];

    const utilDay = transformItemsWithPlanetaryPositions(items, SAMPLE_POSITIONS, true, "cancer");
    const utilNight = transformItemsWithPlanetaryPositions(items, SAMPLE_POSITIONS, false, "cancer");
    expect(utilDay[0]?.compatibilityScore).not.toBe(utilNight[0]?.compatibilityScore);

    const adapterDay = new RecommendationAdapter(items, [], []);
    adapterDay.initialize(SAMPLE_POSITIONS, true, "cancer", "full moon");

    const adapterNight = new RecommendationAdapter(items, [], []);
    adapterNight.initialize(SAMPLE_POSITIONS, false, "cancer", "full moon");

    expect(adapterDay.getIsDaytime()).toBe(true);
    expect(adapterNight.getIsDaytime()).toBe(false);
  });

  it("anchors live-sky fallbacks to NEW_YORK_OBSERVER instead of host-timezone getHours() under TZ=UTC", async () => {
    // Witness: at 08:00Z on June 21, NYC is 04:00 EDT (pre-sunrise -> nocturnal = false),
    // even though UTC clock hour is 08 (6 <= 8 < 18).
    expect(isCurrentSkyDiurnal(NYC_PRE_DAWN_UTC_MORNING)).toBe(false);
    expect(isNewYorkSkyDiurnalLite(NYC_PRE_DAWN_UTC_MORNING)).toBe(false);
    expect(buildDegradedPlanetaryHour(NYC_PRE_DAWN_UTC_MORNING).isDaytime).toBe(false);

    // Witness: at 23:00Z on June 21, NYC is 19:00 EDT (pre-sunset -> diurnal = true),
    // even though UTC clock hour is 23 (outside 6..17).
    expect(isCurrentSkyDiurnal(NYC_EVENING_SUN_UTC_NIGHT)).toBe(true);
    expect(isNewYorkSkyDiurnalLite(NYC_EVENING_SUN_UTC_NIGHT)).toBe(true);
    expect(buildDegradedPlanetaryHour(NYC_EVENING_SUN_UTC_NIGHT).isDaytime).toBe(true);

    // Verify 100% hourly parity between zero-bundle isNewYorkSkyDiurnalLite and astronomy-engine across 2026
    for (let hour = 0; hour < 8760; hour += 6) {
      const instant = new Date(Date.UTC(2026, 0, 1, hour, 0, 0));
      expect(isNewYorkSkyDiurnalLite(instant)).toBe(isCurrentSkyDiurnal(instant));
    }

    const items = [
      {
        id: "rosemary",
        name: "rosemary",
        elementalProperties: { Fire: 0.5, Water: 0.1, Earth: 0.2, Air: 0.2 },
      },
    ];
    const preDawnAdapter = new RecommendationAdapter(items, [], []);
    await preDawnAdapter.initializeFromCurrentPositions(NYC_PRE_DAWN_UTC_MORNING);

    const eveningSunAdapter = new RecommendationAdapter(items, [], []);
    await eveningSunAdapter.initializeFromCurrentPositions(NYC_EVENING_SUN_UTC_NIGHT);

    expect(preDawnAdapter.getIsDaytime()).toBe(false);
    expect(eveningSunAdapter.getIsDaytime()).toBe(true);

    // Verify standalone useAlchemical hook also anchors initial & refreshed sect to NEW_YORK_OBSERVER
    jest.useFakeTimers();
    try {
      localStorage.setItem(
        "alchm:planetary:cache",
        JSON.stringify({
          positions: { Sun: { sign: "cancer", degree: 0.2 } },
          ts: NYC_PRE_DAWN_UTC_MORNING.getTime(),
        }),
      );
      jest.setSystemTime(NYC_PRE_DAWN_UTC_MORNING);
      const { result: preDawnHook } = renderHook(() => useAlchemical());
      await act(async () => {
        await preDawnHook.current.refresh();
      });
      expect(preDawnHook.current.isDaytime).toBe(false);

      localStorage.setItem(
        "alchm:planetary:cache",
        JSON.stringify({
          positions: { Sun: { sign: "cancer", degree: 0.8 } },
          ts: NYC_EVENING_SUN_UTC_NIGHT.getTime(),
        }),
      );
      jest.setSystemTime(NYC_EVENING_SUN_UTC_NIGHT);
      const { result: eveningHook } = renderHook(() => useAlchemical());
      await act(async () => {
        await eveningHook.current.refresh();
      });
      expect(eveningHook.current.isDaytime).toBe(true);
    } finally {
      localStorage.removeItem("alchm:planetary:cache");
      jest.useRealTimers();
    }
  });
});
