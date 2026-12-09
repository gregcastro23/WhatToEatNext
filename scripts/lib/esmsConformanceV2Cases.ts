/**
 * Targeted `esms-v2.0` golden conformance cases (`v2_chart_21` through `v2_chart_27`).
 * Imported by `scripts/generateEsmsConformanceV2.ts`.
 */

import type { V2PlanetPosition } from "@/utils/physicsV2";

export interface BaseFixtureChart {
  id: string;
  name: string;
  is_diurnal?: boolean;
  planetary_positions: Record<string, V2PlanetPosition>;
}

export const TARGETED_V2_CHARTS: readonly BaseFixtureChart[] = [
  {
    id: "v2_chart_21_kinematics_applying",
    name: "Decision 11 Applying Trine (Motion Multiplier 8/7)",
    is_diurnal: true,
    planetary_positions: {
      Sun: {
        sign: "aries",
        degree: 0.0,
        exactLongitude: 0.0,
        longitudeSpeed: 1.0,
        distance: 1.0001517506922113,
      },
      Mars: {
        sign: "leo",
        degree: 2.0,
        exactLongitude: 122.0,
        longitudeSpeed: 0.4,
        distance: 1.9442585501420186,
      },
      Ascendant: { sign: "leo", degree: 0.0, exactLongitude: 120.0 },
    },
  },
  {
    id: "v2_chart_22_kinematics_separating",
    name: "Decision 11 Separating Trine (Motion Multiplier 6/7)",
    is_diurnal: true,
    planetary_positions: {
      Sun: {
        sign: "aries",
        degree: 0.0,
        exactLongitude: 0.0,
        longitudeSpeed: 0.4,
        distance: 1.0001517506922113,
      },
      Mars: {
        sign: "leo",
        degree: 2.0,
        exactLongitude: 122.0,
        longitudeSpeed: 1.0,
        distance: 1.9442585501420186,
      },
      Ascendant: { sign: "leo", degree: 0.0, exactLongitude: 120.0 },
    },
  },
  {
    id: "v2_chart_23_kinematics_stationary",
    name: "Decision 11 Stationary Trine (|orbVelocity| < 1e-4 -> Multiplier 1.0)",
    is_diurnal: true,
    planetary_positions: {
      Sun: {
        sign: "aries",
        degree: 0.0,
        exactLongitude: 0.0,
        longitudeSpeed: 0.50002,
        distance: 1.0001517506922113,
      },
      Mars: {
        sign: "leo",
        degree: 2.0,
        exactLongitude: 122.0,
        longitudeSpeed: 0.5,
        distance: 1.9442585501420186,
      },
      Ascendant: { sign: "leo", degree: 0.0, exactLongitude: 120.0 },
    },
  },
  {
    id: "v2_chart_24_nocturnal_uranus_and_substance_matter",
    name: "Track B.1 Nocturnal Inverted Uranus + Substance/Matter Aspect Field",
    is_diurnal: false,
    planetary_positions: {
      Mercury: { sign: "gemini", degree: 10.0, exactLongitude: 70.0, distance: 1.0527771261580632 },
      Venus: { sign: "libra", degree: 10.0, exactLongitude: 190.0, distance: 1.0162138470401183 },
      Saturn: { sign: "aquarius", degree: 10.0, exactLongitude: 310.0, distance: 9.484384119258557 },
      Uranus: { sign: "taurus", degree: 12.0, exactLongitude: 42.0, distance: 19.49876988921305 },
      Neptune: { sign: "pisces", degree: 12.0, exactLongitude: 342.0, distance: 29.88354939796314 },
      Ascendant: { sign: "taurus", degree: 15.0, exactLongitude: 45.0 },
    },
  },
  {
    id: "v2_chart_25_archetypal_overrides",
    name: "OP2 Archetypal Overrides (New Moon Depletion + Mars-Venus Conjunction)",
    is_diurnal: true,
    planetary_positions: {
      Sun: { sign: "aries", degree: 10.0, exactLongitude: 10.0, longitudeSpeed: 0.98, distance: 1.0001517506922113 },
      Moon: { sign: "aries", degree: 10.5, exactLongitude: 10.5, longitudeSpeed: 13.1, distance: 0.002571016680904456 },
      Venus: { sign: "cancer", degree: 11.0, exactLongitude: 101.0, longitudeSpeed: 1.2, distance: 1.0162138470401183 },
      Mars: { sign: "cancer", degree: 10.0, exactLongitude: 100.0, longitudeSpeed: 0.65, distance: 1.9442585501420186 },
      Ascendant: { sign: "capricorn", degree: 0.0, exactLongitude: 270.0 },
    },
  },
  {
    id: "v2_chart_26_hard_aspect_floor_reconciliation",
    name: "1e-6 Channel Floor Clamp & Decision 16 Residual R_fp Reconciliation",
    is_diurnal: false,
    planetary_positions: {
      Sun: { sign: "aquarius", degree: 15.0, exactLongitude: 315.0, longitudeSpeed: 1.0, distance: 2.0 },
      Moon: { sign: "aquarius", degree: 14.9, exactLongitude: 314.9, longitudeSpeed: 13.2, distance: 0.0027 },
      Saturn: { sign: "aquarius", degree: 15.1, exactLongitude: 315.1, longitudeSpeed: 0.03, distance: 10.5 },
      Pluto: { sign: "taurus", degree: 15.0, exactLongitude: 45.0, longitudeSpeed: -0.02, distance: 45.0 },
      Ascendant: { sign: "taurus", degree: 0.0, exactLongitude: 30.0 },
    },
  },
  {
    id: "v2_chart_27_decan_elemental_differentiation",
    name: "Decisions 8 & 15 Multi-Decan Elemental Modulation (5 deg / 15 deg / 25 deg)",
    is_diurnal: true,
    planetary_positions: {
      Sun: { sign: "aries", degree: 25.0, distance: 1.0001517506922113 },
      Moon: { sign: "taurus", degree: 15.0, distance: 0.002571016680904456 },
      Mercury: { sign: "gemini", degree: 5.0, distance: 1.0527771261580632 },
      Venus: { sign: "cancer", degree: 25.0, distance: 1.0162138470401183 },
      Mars: { sign: "leo", degree: 15.0, distance: 1.9442585501420186 },
      Jupiter: { sign: "sagittarius", degree: 5.0, distance: 5.429789190115696 },
      Saturn: { sign: "capricorn", degree: 25.0, distance: 9.484384119258557 },
      Ascendant: { sign: "virgo", degree: 15.0 },
    },
  },
];
