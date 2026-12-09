import {
  dryCookingMethods,
  molecularCookingMethods,
  traditionalCookingMethods,
  transformationMethods,
  wetCookingMethods,
} from "@/data/cooking/methods";
import {
  matchesMethodFilterChips,
  scoreCookingMethodV2,
} from "@/lib/cookingMethods/methodScoringEngine";
import { extractMethodObserverContext } from "@/lib/cookingMethods/observerTime";
import { EMPTY_METHOD_FILTER_CHIPS } from "@/lib/cookingMethods/scoreTypes";
import { getRecommendedCookingMethods } from "@/utils/recommendation/methodRecommendation";

describe("Cooking Methods v2 Scoring Engine", () => {
  it("produces calibrated score spread across all 26 registered methods and 5 categories", () => {
    const categories = [
      ["dry", dryCookingMethods],
      ["wet", wetCookingMethods],
      ["molecular", molecularCookingMethods],
      ["traditional", traditionalCookingMethods],
      ["transformation", transformationMethods],
    ] as const;

    const scores: number[] = [];
    for (const [category, methods] of categories) {
      for (const [id, method] of Object.entries(methods)) {
        const result = scoreCookingMethodV2({
          methodId: id,
          methodName: method.name,
          category,
          elementalEffect: method.elementalEffect,
          thermodynamics: method.thermodynamicProperties,
          gregsEnergy: method.thermodynamicProperties.gregsEnergy,
          ...(method.duration ? { duration: method.duration } : {}),
          targetElemental: { Fire: 0.55, Water: 0.15, Earth: 0.15, Air: 0.15 },
          targetESMS: { Spirit: 3.1, Essence: 1.8, Matter: 1.2, Substance: 0.9 },
          observerNow: new Date("2026-07-15T16:00:00.000Z"),
        });
        expect(result.overallScore).toBeGreaterThanOrEqual(0);
        expect(result.overallScore).toBeLessThanOrEqual(100);
        expect(["S", "A", "B", "C"]).toContain(result.tier);
        expect(result.breakdown.elemental).toBeGreaterThan(0);
        expect(result.breakdown.esms).toBeGreaterThan(0);
        expect(result.breakdown.thermodynamicKinetic).toBeGreaterThan(0);
        expect(result.breakdown.planetaryTransit).toBeGreaterThan(0);
        expect(result.breakdown.seasonal).toBeGreaterThan(0);
        scores.push(result.overallScore);
      }
    }

    expect(scores.length).toBeGreaterThanOrEqual(26);
    const spread = Math.max(...scores) - Math.min(...scores);
    expect(spread).toBeGreaterThanOrEqual(15);
  });

  it("folds thermodynamic properties and kinetic resistance directly into Overall Score", () => {
    const baseInput = {
      methodId: "roasting",
      methodName: "Roasting",
      category: "dry" as const,
      elementalEffect: { Fire: 0.7, Air: 0.15, Earth: 0.1, Water: 0.05 },
      thermodynamics: { heat: 0.85, entropy: 0.45, reactivity: 0.75, gregsEnergy: 0.51 },
      gregsEnergy: 0.51,
      kineticResistance: 0.25,
      targetElemental: { Fire: 0.6, Air: 0.2, Earth: 0.1, Water: 0.1 },
      focusMode: "quickest" as const,
      observerNow: new Date("2026-07-15T16:00:00.000Z"),
    };

    const baseline = scoreCookingMethodV2(baseInput);
    const coolerHigherEntropy = scoreCookingMethodV2({
      ...baseInput,
      thermodynamics: { heat: 0.15, entropy: 0.92, reactivity: 0.2, gregsEnergy: -0.05 },
      gregsEnergy: -0.05,
      kineticResistance: 0.88,
    });

    expect(baseline.breakdown.thermodynamicKinetic).not.toBe(
      coolerHigherEntropy.breakdown.thermodynamicKinetic,
    );
    expect(baseline.overallScore).toBeGreaterThan(coolerHigherEntropy.overallScore);
  });

  it("keeps Classical Elemental and Alchemical ESMS axes orthogonal", () => {
    const fixedElemental = { Fire: 0.4, Water: 0.2, Earth: 0.2, Air: 0.2 };
    const lowSpiritSky = scoreCookingMethodV2({
      methodId: "smoking",
      methodName: "Smoking",
      elementalEffect: fixedElemental,
      thermodynamics: { heat: 0.5, entropy: 0.5, reactivity: 0.6, gregsEnergy: 0.2 },
      gregsEnergy: 0.2,
      targetElemental: { Fire: 0.5, Water: 0.2, Earth: 0.2, Air: 0.1 },
      targetESMS: { Spirit: 0.2, Essence: 0.2, Matter: 5.0, Substance: 5.0 },
      observerNow: new Date("2026-07-15T16:00:00.000Z"),
    });
    const highSpiritSky = scoreCookingMethodV2({
      methodId: "smoking",
      methodName: "Smoking",
      elementalEffect: fixedElemental,
      thermodynamics: { heat: 0.5, entropy: 0.5, reactivity: 0.6, gregsEnergy: 0.2 },
      gregsEnergy: 0.2,
      targetElemental: { Fire: 0.5, Water: 0.2, Earth: 0.2, Air: 0.1 },
      targetESMS: { Spirit: 5.5, Essence: 1.5, Matter: 0.4, Substance: 0.4 },
      observerNow: new Date("2026-07-15T16:00:00.000Z"),
    });

    expect(lowSpiritSky.breakdown.elemental).toBe(highSpiritSky.breakdown.elemental);
    expect(lowSpiritSky.breakdown.esms).not.toBe(highSpiritSky.breakdown.esms);
  });

  it("anchors observer time and culinary season to America/New_York even under TZ=UTC", () => {
    // 2026-03-01T02:30:00.000Z is already March 1 (spring) in UTC,
    // but 21:30 Sat Feb 28 (winter night) at NEW_YORK_OBSERVER.
    const ctx = extractMethodObserverContext(new Date("2026-03-01T02:30:00.000Z"));
    expect(ctx.season).toBe("winter");
    expect(ctx.legacySeason).toBe("winter");
    expect(ctx.hour).toBe(21);
    expect(ctx.weekday).toBe("Sat");
    expect(ctx.planetaryDay).toBe("Saturn");
    expect(ctx.isDiurnal).toBe(false);
  });

  it("evaluates all 5 physics filter chip predicates deterministically", () => {
    expect(
      matchesMethodFilterChips(
        {
          id: "roasting",
          categoryId: "dry",
          thermodynamics: { heat: 0.85, entropy: 0.4, reactivity: 0.7 },
          duration: { min: 20, max: 30 },
          kineticVelocityFactor: 0.75,
        },
        { ...EMPTY_METHOD_FILTER_CHIPS, highHeatMaillard: true, quick: true },
      ),
    ).toBe(true);

    expect(
      matchesMethodFilterChips(
        {
          id: "poaching",
          categoryId: "wet",
          thermodynamics: { heat: 0.35, entropy: 0.3, reactivity: 0.25 },
          duration: { min: 10, max: 20 },
        },
        { ...EMPTY_METHOD_FILTER_CHIPS, gentleLowEntropy: true, wetBraise: true },
      ),
    ).toBe(true);

    expect(
      matchesMethodFilterChips(
        {
          id: "fermenting",
          categoryId: "transformation",
          thermodynamics: { heat: 0.15, entropy: 0.75, reactivity: 0.8 },
          duration: { min: 2880, max: 10080 },
        },
        { ...EMPTY_METHOD_FILTER_CHIPS, transformation: true },
      ),
    ).toBe(true);
  });

  it("returns calibrated overallScore and breakdown from getRecommendedCookingMethods", () => {
    const recs = getRecommendedCookingMethods(
      { Fire: 0.6, Water: 0.1, Earth: 0.2, Air: 0.1 },
      "Scorpio",
      ["Sun", "Mars"],
      "summer",
    );
    expect(recs.length).toBeGreaterThan(0);
    const first = recs[0];
    expect(first).toBeDefined();
    expect(first?.overallScore).toBeGreaterThan(0);
    expect(first?.score).toBeCloseTo((first?.overallScore ?? 0) / 100, 3);
    expect(first?.thermodynamicBaseScore).toBeGreaterThan(0);
    expect(first?.kineticResistance).toBeGreaterThan(0);
  });
});
