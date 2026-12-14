/**
 * @jest-environment node
 *
 * Verifies that PHI_THRESHOLDS in scripts/lib/monicaDriftThresholds.ts matches
 * the true deterministic equilibrium rates under canonical esms-v2.0 while
 * catching any pillar-level regression.
 */
import { MONICA_EQUILIBRIUM } from "@/data/unified/alchemicalCalculations";
import { agentMonica } from "@/utils/agentMonica";
import {
  PHASE_GEOMETRY,
  twoBodyMonica,
  type MoonPhaseKey,
} from "@/utils/agentMonicaTwoBody";
import {
  PLANETARY_SECTARIAN_ESMS,
  ZODIAC_ELEMENTS,
} from "@/utils/planetaryAlchemyMapping";
import {
  PHI_THRESHOLDS,
  evaluatePhiShares,
} from "../monicaDriftThresholds";

const SIGNS = Object.keys(ZODIAC_ELEMENTS);
const PLANETS = Object.keys(PLANETARY_SECTARIAN_ESMS).filter(
  (p) => p !== "Ascendant",
);
const PHASES = Object.keys(PHASE_GEOMETRY) as MoonPhaseKey[];

function isPhi(v: number): boolean {
  return Math.abs(v - MONICA_EQUILIBRIUM) < 1e-9;
}

describe("monicaDriftThresholds", () => {
  it("keeps single-body threshold above the true 10-planet grid phi rate (240/3600 = 6.67%)", () => {
    let total = 0;
    let phi = 0;
    for (const planet of PLANETS) {
      for (const sign of SIGNS) {
        for (let deg = 0; deg < 30; deg++) {
          total++;
          if (isPhi(agentMonica(planet, sign, deg).combined)) phi++;
        }
      }
    }
    expect(total).toBe(3600);
    expect(phi).toBe(240);
    expect(phi / total).toBeCloseTo(2 / 30, 10);
    expect(PHI_THRESHOLDS.single).toBeGreaterThan(phi / total);
    expect(PHI_THRESHOLDS.single).toBe(0.10);
  });

  it("keeps phase threshold strictly between the esms-v2.0 grid rate (5/30) and a +2/30 pillar regression (7/30)", () => {
    let total = 0;
    let phi = 0;
    for (const phase of PHASES) {
      for (const sign of SIGNS) {
        for (let deg = 0; deg < 30; deg++) {
          total++;
          if (isPhi(twoBodyMonica(phase, sign, deg).combined)) phi++;
        }
      }
    }
    expect(total).toBe(2880);
    expect(phi).toBe(480);
    const gridShare = phi / total;
    expect(gridShare).toBeCloseTo(5 / 30, 10);
    expect(PHI_THRESHOLDS.phase).toBeGreaterThan(gridShare);
    expect(PHI_THRESHOLDS.phase).toBeLessThan(7 / 30);
    expect(PHI_THRESHOLDS.phase).toBe(0.20);
  });

  it("passes on the observed production distribution and flags threshold exceedances", () => {
    const makeValues = (phiCount: number, total: number): number[] => [
      ...Array.from({ length: phiCount }, () => MONICA_EQUILIBRIUM),
      ...Array.from({ length: total - phiCount }, () => 0.42),
    ];

    const prod = evaluatePhiShares(
      {
        single: makeValues(242, 3605),
        phase: makeValues(342, 1991),
        fullChart: makeValues(0, 72),
      },
      MONICA_EQUILIBRIUM,
    );
    expect(prod.problems).toEqual([]);
    expect(prod.summaries).toHaveLength(3);
    expect(prod.summaries.every((s) => !s.exceeded)).toBe(true);

    const regressed = evaluatePhiShares(
      {
        single: makeValues(11, 100),
        phase: makeValues(21, 100),
        fullChart: makeValues(11, 100),
      },
      MONICA_EQUILIBRIUM,
    );
    expect(regressed.problems).toEqual([
      "single: φ share 11.0% exceeds 10%",
      "phase: φ share 21.0% exceeds 20%",
      "fullChart: φ share 11.0% exceeds 10%",
    ]);
  });
});
