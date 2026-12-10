/**
 * Unified Alchm Physics Model v2 (`esms-v2.0`) Conformance & Parity Suite
 *
 * Sole cross-runtime conformance suite verifying all 27 golden charts in
 * `docs/physics/esms_conformance_v2.json` alongside quantizer, mass-scale,
 * Λ(r) epoch-mean, and `RealAlchemizeService.alchemize` invariants.
 */

import * as Astronomy from "astronomy-engine";
import v2Fixture from "../../../docs/physics/esms_conformance_v2.json";
import { PLANET_WEIGHTS } from "@/data/planets";
import {
  ESMS_K_MAX,
  formatMicroEsms,
  parseMicroEsms,
  quantizeEsms,
} from "@/lib/economy/esmsQuantization";
import {
  alchemize,
  type PlanetaryPosition as AlchemizePlanetaryPosition,
} from "@/services/RealAlchemizeService";
import type { NatalChart } from "@/types/natalChart";
import { buildAspectsWithStrength } from "@/utils/aspectCalculator";
import {
  calculateAlchemicalProfile,
  calculateAlchemicalState,
} from "@/utils/astrology/natalAlchemy";
import {
  aggregateZodiacElementalsV2,
  calculateAlchemicalFromPlanetsDetailedV2,
  calculatePositionalAscendantVesselV2,
  CANONICAL_V2_BODIES,
  computeDecanElementalWeights,
  computeGramCoupling,
  computeSusceptibilityShares,
  ESMS_AXIS_KEYS,
  ESMS_CHANNEL_FLOOR,
  getGravitationalInertiaV2,
  getSectElementsV2,
  GRAM_TOTAL,
  inertialMassWeightV2,
  isExcludedAspectBodyV2,
  PLANETARY_SECTARIAN_ESMS_V2,
  ZODIAC_SIGNS_LOWER,
} from "@/utils/physicsV2";
import {
  aggregateEnhancedZodiacElementals,
  ASCENDANT_VESSEL_WEIGHT,
  calculateAlchemicalFromPlanets,
  calculateAlchemicalFromPlanetsDetailed,
  calculatePositionalAscendantVessel,
  getGravitationalInertia,
  getSectElements,
  getTidalPull,
  inertialMassWeight,
  isExcludedAspectBody,
  PLANET_MEAN_GEOCENTRIC_AU,
} from "@/utils/planetaryAlchemyMapping";

describe("Unified Physics (`esms-v2.0`) Conformance Suite", () => {
  it("contains 27 golden charts (20 base + 7 targeted v2 edge cases)", () => {
    expect(v2Fixture.version).toBe("esms-v2.0");
    expect(v2Fixture.charts.length).toBe(27);
  });

  it("maintains exact primitive parity between planetaryPrimitives.ts and planetaryAlchemyMapping.ts", () => {
    for (const body of CANONICAL_V2_BODIES) {
      expect(inertialMassWeightV2(body)).toBe(inertialMassWeight(body));
      expect(getGravitationalInertiaV2(body)).toBe(getGravitationalInertia(body));
      expect(getGravitationalInertiaV2(body, 0.75)).toBe(getGravitationalInertia(body, 0.75));
      expect(getSectElementsV2(body)).toEqual(getSectElements(body));
      expect(isExcludedAspectBodyV2(body)).toBe(isExcludedAspectBody(body));
    }
    expect(isExcludedAspectBodyV2("North Node")).toBe(true);
    for (const sign of ZODIAC_SIGNS_LOWER) {
      for (const deg of [0, 5, 15, 25, 29.9]) {
        expect(calculatePositionalAscendantVesselV2(sign, deg)).toEqual(
          calculatePositionalAscendantVessel(sign, deg),
        );
      }
    }
  });

  it("enforces §1a dual-axis Moon and inverted Uranus sect assignments", () => {
    const dualMoon = { Spirit: 0, Essence: 1, Matter: 1, Substance: 0 };
    expect(PLANETARY_SECTARIAN_ESMS_V2.Moon.diurnal).toEqual(dualMoon);
    expect(PLANETARY_SECTARIAN_ESMS_V2.Moon.nocturnal).toEqual(dualMoon);
    expect(PLANETARY_SECTARIAN_ESMS_V2.Uranus.diurnal).toEqual({
      Spirit: 0, Essence: 0, Matter: 1, Substance: 0,
    });
    expect(PLANETARY_SECTARIAN_ESMS_V2.Uranus.nocturnal).toEqual({
      Spirit: 0, Essence: 1, Matter: 0, Substance: 0,
    });
    expect(inertialMassWeightV2("Uranus")).toBeCloseTo(0.525052, 6);
    expect(inertialMassWeightV2("Moon")).toBeCloseTo(0.190356, 6);
  });

  it("enforces non-degenerate decan modulation across all 24 sign x sect cells and sign-only fallback", () => {
    for (let signIdx = 0; signIdx < 12; signIdx++) {
      for (const isDiurnal of [true, false]) {
        const d1 = JSON.stringify(computeDecanElementalWeights(signIdx, 5, isDiurnal));
        const d2 = JSON.stringify(computeDecanElementalWeights(signIdx, 15, isDiurnal));
        const d3 = JSON.stringify(computeDecanElementalWeights(signIdx, 25, isDiurnal));
        expect(d1).not.toBe(d2);
        expect(d2).not.toBe(d3);
        expect(d1).not.toBe(d3);
      }
    }
    const signOnly = { Sun: "aries", Moon: "cancer", Saturn: "capricorn" };
    expect(aggregateEnhancedZodiacElementals(signOnly, true)).toEqual(
      aggregateZodiacElementalsV2(signOnly, true),
    );
  });

  it("enforces Decision 11 applying (8/7) vs separating (6/7) vs stationary (1.0) kinematics unconditionally", () => {
    const applying = buildAspectsWithStrength({
      Sun: { sign: "aries", exactLongitude: 0, longitudeSpeed: 1.0 },
      Mars: { sign: "leo", exactLongitude: 122, longitudeSpeed: 0.4 },
    });
    const separating = buildAspectsWithStrength({
      Sun: { sign: "aries", exactLongitude: 0, longitudeSpeed: 0.4 },
      Mars: { sign: "leo", exactLongitude: 122, longitudeSpeed: 1.0 },
    });
    const stationary = buildAspectsWithStrength({
      Sun: { sign: "aries", exactLongitude: 0, longitudeSpeed: 1.0 },
      Mars: { sign: "leo", exactLongitude: 122, longitudeSpeed: 1.0 },
    });
    expect(applying[0]?.kinematicState).toBe("applying");
    expect(applying[0]?.motionMultiplier).toBeCloseTo(8 / 7, 12);
    expect(separating[0]?.kinematicState).toBe("separating");
    expect(separating[0]?.motionMultiplier).toBeCloseTo(6 / 7, 12);
    expect(stationary[0]?.kinematicState).toBe("stationary");
    expect(stationary[0]?.motionMultiplier).toBe(1);
    expect((applying[0]?.strength ?? 0) / (separating[0]?.strength ?? 1)).toBeCloseTo(4 / 3, 12);
  });

  it("enforces Substance x Matter Gram null and OP1 exact normalization", () => {
    expect(GRAM_TOTAL[2][3]).toBe(0);
    expect(GRAM_TOTAL[3][2]).toBe(0);
    expect(computeGramCoupling([0, 0, 1, 0], [0, 0, 0, 1])).toBe(0);
    const { alphaA, alphaB } = computeSusceptibilityShares(1.14, 1.0, 0.9, 0.190356);
    expect(alphaA + alphaB).toBe(1.0);
    expect(alphaB).toBeGreaterThan(alphaA);
  });

  v2Fixture.charts.forEach((chart) => {
    it(`reproduces golden v2 fixture, Decision 16 reconciliation, and finite alchemize() for ${chart.id}`, () => {
      const detail = calculateAlchemicalFromPlanetsDetailedV2(
        chart.planetary_positions, chart.is_diurnal, { injectAscendant: true },
      );
      const routedTotals = calculateAlchemicalFromPlanets(
        chart.planetary_positions, chart.is_diurnal, { injectAscendant: true },
      );
      const routedDetail = calculateAlchemicalFromPlanetsDetailed(
        chart.planetary_positions, chart.is_diurnal, { injectAscendant: true },
      );
      expect(routedTotals).toEqual(detail.totals);
      expect(routedDetail.physicsVersion).toBe("esms-v2.0");

      const sumClamped = { Spirit: 0, Essence: 0, Matter: 0, Substance: 0 };
      const rawExpMap: Record<string, { Spirit: number; Essence: number; Matter: number; Substance: number } | undefined> =
        chart.expected_per_planet_esms;

      for (const [body, contrib] of Object.entries(detail.perPlanet)) {
        const expBody = rawExpMap[body];
        expect(expBody).toBeDefined();
        for (const axis of ESMS_AXIS_KEYS) {
          expect(contrib.esms[axis]).toBeGreaterThanOrEqual(ESMS_CHANNEL_FLOOR);
          if (expBody) expect(Math.abs(contrib.esms[axis] - expBody[axis])).toBeLessThanOrEqual(1e-12);
          sumClamped[axis] += contrib.esms[axis];
        }
      }

      const axisPairs = [["Spirit", "spirit"], ["Essence", "essence"], ["Matter", "matter"], ["Substance", "substance"]] as const;
      for (const [axis, lower] of axisPairs) {
        expect(detail.totals[axis]).toBeGreaterThanOrEqual(ESMS_CHANNEL_FLOOR);
        expect(Math.abs(detail.totals[axis] - chart.expected[lower])).toBeLessThanOrEqual(1e-12);
        expect(Math.abs(sumClamped[axis] + detail.residual[axis] - detail.totals[axis])).toBeLessThanOrEqual(1e-12);
        expect(quantizeEsms(detail.totals[axis])).toBe(chart.expected_micro[lower]);
      }

      const elemPositions = detail.ascendantInjected
        ? { ...chart.planetary_positions, Ascendant: { sign: "aries", degree: 0 } }
        : chart.planetary_positions;
      const elem = aggregateZodiacElementalsV2(elemPositions, chart.is_diurnal);
      for (const el of ["Fire", "Water", "Earth", "Air"] as const) {
        expect(Math.abs(elem[el] - chart.expected_elemental_balance[el])).toBeLessThanOrEqual(1e-12);
      }

      const alchemizePositions: Record<string, AlchemizePlanetaryPosition> = {};
      for (const [planet, pos] of Object.entries(chart.planetary_positions)) {
        alchemizePositions[planet] = {
          sign: pos.sign,
          degree: "degree" in pos && typeof pos.degree === "number" ? pos.degree : 0,
          minute: 0,
          ...("exactLongitude" in pos && typeof pos.exactLongitude === "number" ? { exactLongitude: pos.exactLongitude } : {}),
          ...("distance" in pos && typeof pos.distance === "number" ? { distance: pos.distance } : {}),
          ...("longitudeSpeed" in pos && typeof pos.longitudeSpeed === "number" ? { longitudeSpeed: pos.longitudeSpeed } : {}),
        };
      }
      const alch = alchemize(alchemizePositions, null, new Date("2025-01-01T12:00:00.000Z"), { diurnal: chart.is_diurnal });
      for (const v of [...Object.values(alch.esms), ...Object.values(alch.elementalProperties), alch.kalchm, alch.monica, alch.score, alch.confidence]) {
        expect(Number.isFinite(v)).toBe(true);
      }
    });
  });

  it("verifies v2_chart_26_hard_aspect_floor_reconciliation triggers 1e-6 floor and non-zero residual", () => {
    const floorChart = v2Fixture.charts.find((c) => c.id === "v2_chart_26_hard_aspect_floor_reconciliation");
    expect(floorChart).toBeDefined();
    if (!floorChart) return;
    expect(floorChart.expected_raw_totals.spirit).toBeLessThan(ESMS_CHANNEL_FLOOR);
    expect(floorChart.expected.spirit).toBe(ESMS_CHANNEL_FLOOR);
    expect(Math.abs(floorChart.expected_residual.spirit)).toBeGreaterThan(1e-5);
  });

  it("validates quantizer floor, bounds, and exact integer round-trip", () => {
    expect(quantizeEsms(1.9999999)).toBe(1_999_999);
    expect(quantizeEsms(0)).toBe(0);
    for (const bad of [NaN, Infinity, -Infinity, -0.001, ESMS_K_MAX + 1]) {
      expect(() => quantizeEsms(bad)).toThrow(TypeError);
    }
    expect(formatMicroEsms(249)).toBe("0.000249");
    for (const chart of v2Fixture.charts) {
      for (const q of Object.values(chart.expected_micro)) {
        expect(parseMicroEsms(formatMicroEsms(q))).toBe(q);
      }
    }
  });

  it("pins source tables, non-annihilating inertia, relative Λ, and epoch-mean distances", () => {
    expect(v2Fixture.epoch_mean_geocentric_au).toEqual(PLANET_MEAN_GEOCENTRIC_AU);
    expect(v2Fixture.mass_weights).toEqual(PLANET_WEIGHTS);
    expect(ASCENDANT_VESSEL_WEIGHT).toBe(1.0);
    expect(getGravitationalInertia("Ascendant")).toBe(1.0);
    expect(getTidalPull("Ascendant")).toBe(1.0);
    expect(inertialMassWeight("Ascendant")).toBe(ASCENDANT_VESSEL_WEIGHT);
    expect(inertialMassWeight("Sun")).toBe(1.0);
    for (const body of Object.keys(PLANET_MEAN_GEOCENTRIC_AU)) {
      expect(inertialMassWeight(body)).toBeGreaterThan(0);
    }
    const atPerigee = getGravitationalInertia("Moon", 0.002384073736896684);
    expect(atPerigee).toBeLessThan(0.25);
    expect(atPerigee).toBeGreaterThan(inertialMassWeight("Moon"));

    const bodies: Array<[string, Astronomy.Body]> = [
      ["Sun", Astronomy.Body.Sun], ["Moon", Astronomy.Body.Moon],
      ["Mercury", Astronomy.Body.Mercury], ["Venus", Astronomy.Body.Venus],
      ["Mars", Astronomy.Body.Mars], ["Jupiter", Astronomy.Body.Jupiter],
      ["Saturn", Astronomy.Body.Saturn], ["Uranus", Astronomy.Body.Uranus],
      ["Neptune", Astronomy.Body.Neptune], ["Pluto", Astronomy.Body.Pluto],
    ];
    const start = Date.parse(v2Fixture.epoch.startUtc);
    const stepMs = v2Fixture.epoch.stepHours * 3600 * 1000;
    const sums: Record<string, number> = {};
    for (let i = 0; i < v2Fixture.epoch.samples; i++) {
      const t = Astronomy.MakeTime(new Date(start + i * stepMs));
      for (const [name, body] of bodies) {
        const v = Astronomy.GeoVector(body, t, true);
        sums[name] = (sums[name] ?? 0) + Math.hypot(v.x, v.y, v.z) / v2Fixture.epoch.samples;
      }
    }
    for (const [name] of bodies) {
      expect(sums[name]).toBeCloseTo(PLANET_MEAN_GEOCENTRIC_AU[name] ?? 0, 10);
    }
  });

  it("routes natalAlchemy.ts unconditionally through esms-v2.0", () => {
    const baseChart: NatalChart = {
      birthData: {
        dateTime: "1991-06-23T10:24:00.000Z",
        utcInstant: "1991-06-23T14:24:00.000Z",
        latitude: 40.6526,
        longitude: -73.9497,
        timezone: "America/New_York",
      },
      planets: [
        { name: "Sun", sign: "cancer", position: 91.5, longitudeSpeed: 0.95 },
        { name: "Moon", sign: "scorpio", position: 224.2, longitudeSpeed: 12.8 },
        { name: "Uranus", sign: "capricorn", position: 282.4, longitudeSpeed: -0.03 },
      ],
      ascendant: "virgo",
      planetaryPositions: {
        Sun: "cancer", Moon: "scorpio", Mercury: "cancer", Venus: "leo",
        Mars: "leo", Jupiter: "leo", Saturn: "aquarius", Uranus: "capricorn",
        Neptune: "capricorn", Pluto: "scorpio", Ascendant: "virgo",
      },
      dominantElement: "Water",
      dominantModality: "Fixed",
      elementalBalance: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
      alchemicalProperties: { Spirit: 3.7, Essence: 3.3, Matter: 2.0, Substance: 1.0 },
      calculatedAt: "2026-12-09T00:00:00.000Z",
    };

    const stateDefault = calculateAlchemicalState(baseChart);
    const stateExplicit = calculateAlchemicalState({ ...baseChart, physicsVersion: "esms-v2.0" });
    expect(stateDefault).toEqual(stateExplicit);
    expect(stateDefault.spirit + stateDefault.essence + stateDefault.matter + stateDefault.substance).toBeCloseTo(1, 12);

    const profileV2 = calculateAlchemicalProfile(baseChart);
    expect(Number.isFinite(profileV2.kAlchm)).toBe(true);
    expect(Number.isFinite(profileV2.monicaConstant)).toBe(true);
  });
});
