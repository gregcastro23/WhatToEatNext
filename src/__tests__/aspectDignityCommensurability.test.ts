/**
 * `esms-v2.0` — Layer 3 (OP2 Gram-matrix + 10 archetypal overrides) vs Layer 2
 * (essential dignity) commensurability & Decision 16 additivity suite.
 */

import v2Fixture from "../../docs/physics/esms_conformance_v2.json";
import { DIGNITY_POINTS, DIGNITY_SCORE_DIVISOR } from "@/calculations/dignityManifest";
import {
  getAccuratePlanetaryPositions,
  isCurrentSkyDiurnal,
} from "@/utils/astrology/positions";
import {
  ARCHETYPAL_PAIR_OVERRIDES,
  getAspectESMSEffect,
} from "@/utils/aspectESMSEffects";
import {
  GRAM_TOTAL,
  OP2_ETA,
  computeGramCoupling,
} from "@/utils/physicsV2";
import { calculateAlchemicalFromPlanetsDetailed } from "@/utils/planetaryAlchemyMapping";

const AXES = ["Spirit", "Essence", "Matter", "Substance"] as const;
const FULL_STACK_POINTS = 11;

const SAMPLE_SKIES: Date[] = [];
for (let year = 1970; year <= 2025; year += 5) {
  for (const month of [0, 3, 6, 9]) {
    SAMPLE_SKIES.push(new Date(Date.UTC(year, month, 15, 12, 0, 0)));
  }
}

interface Measured {
  perAspectGross: number[];
  meanPlanetContribution: number;
  worstAdditivityResidual: number;
  worstRawAdditivityResidual: number;
}

function measure(): Measured {
  const perAspectGross: number[] = [];
  const planetContributions: number[] = [];
  let worstAdditivityResidual = 0;
  let worstRawAdditivityResidual = 0;

  for (const when of SAMPLE_SKIES) {
    const positions = getAccuratePlanetaryPositions(when);
    const detailed = calculateAlchemicalFromPlanetsDetailed(
      positions,
      isCurrentSkyDiurnal(when),
    );

    for (const axis of AXES) {
      const clampedWithResidual =
        Object.values(detailed.perPlanet).reduce(
          (acc, p) => acc + p.esms[axis],
          0,
        ) + detailed.residual[axis];
      worstAdditivityResidual = Math.max(
        worstAdditivityResidual,
        Math.abs(clampedWithResidual - detailed.totals[axis]),
      );

      const rawFromLayers =
        Object.values(detailed.perPlanet).reduce(
          (acc, p) => acc + (p.layer12Esms?.[axis] ?? p.esms[axis]),
          0,
        ) + detailed.aspectModifications[axis];
      worstRawAdditivityResidual = Math.max(
        worstRawAdditivityResidual,
        Math.abs(rawFromLayers - detailed.rawTotals[axis]),
      );
    }

    for (const p of Object.values(detailed.perPlanet)) {
      planetContributions.push(AXES.reduce((s, k) => s + p.esms[k], 0));
    }

    for (const a of detailed.aspects) {
      const gross = AXES.reduce((s, k) => s + Math.abs(a.delta[k]), 0);
      perAspectGross.push(gross);
    }
  }

  return {
    perAspectGross: perAspectGross.sort((x, y) => x - y),
    meanPlanetContribution:
      planetContributions.reduce((x, y) => x + y, 0) / planetContributions.length,
    worstAdditivityResidual,
    worstRawAdditivityResidual,
  };
}

const m = measure();
const percentile = (q: number): number =>
  m.perAspectGross[Math.floor(q * (m.perAspectGross.length - 1))] ?? 0;

const foldAnchor =
  m.meanPlanetContribution * (DIGNITY_POINTS.domicile / DIGNITY_SCORE_DIVISOR);
const stackAnchor =
  m.meanPlanetContribution * (FULL_STACK_POINTS / DIGNITY_SCORE_DIVISOR);

describe("esms-v2.0 Layer 3 ↔ Layer 2 commensurability & Decision 16 additivity", () => {
  it("satisfies Decision 16 reconciliation and raw layer additivity", () => {
    expect(m.worstAdditivityResidual).toBeLessThan(1e-9);
    expect(m.worstRawAdditivityResidual).toBeLessThan(1e-9);
  });

  it("samples 48 skies and > 400 major aspects", () => {
    expect(SAMPLE_SKIES.length).toBe(48);
    expect(m.perAspectGross.length).toBeGreaterThan(400);
    expect(m.meanPlanetContribution).toBeGreaterThan(0);
  });

  it("keeps p50, p90, mean, and total aspect share bounded relative to Layer 2 dignity", () => {
    const p50 = percentile(0.5);
    const p90 = percentile(0.9);
    const mean =
      m.perAspectGross.reduce((x, y) => x + y, 0) / m.perAspectGross.length;
    const grossPerChart =
      m.perAspectGross.reduce((x, y) => x + y, 0) / SAMPLE_SKIES.length;
    const chartTotal = m.meanPlanetContribution * 11;

    expect(p50).toBeGreaterThan(0);
    expect(p50).toBeLessThan(stackAnchor * 2);
    expect(p90).toBeGreaterThan(foldAnchor);
    expect(mean).toBeGreaterThan(0);
    expect(mean).toBeLessThan(stackAnchor * 2);
    expect(grossPerChart / chartTotal).toBeLessThan(0.5);
  });
});

describe("esms-v2.0 OP2 Gram matrix & 10 archetypal override parity (TS half)", () => {
  it("matches esms_conformance_v2.json invariants", () => {
    expect(OP2_ETA).toBe(v2Fixture.invariants.op2_eta);
    expect(GRAM_TOTAL[2][3]).toBe(0);
    expect(GRAM_TOTAL[3][2]).toBe(0);
    expect(computeGramCoupling([0, 0, 1, 0], [0, 0, 0, 1])).toBe(
      v2Fixture.invariants.substance_matter_gram_coupling,
    );
  });

  it("authors exactly 10 archetypal overrides across 4 canonical pairs", () => {
    const pairKeys = Object.keys(ARCHETYPAL_PAIR_OVERRIDES).sort();
    expect(pairKeys).toEqual([
      "Jupiter-Mercury",
      "Mars-Venus",
      "Moon-Sun",
      "Saturn-Sun",
    ]);
    const totalOverrides = Object.values(ARCHETYPAL_PAIR_OVERRIDES).reduce(
      (sum, entry) => sum + Object.keys(entry).length,
      0,
    );
    expect(totalOverrides).toBe(10);

    const majorTypes = ["conjunction", "opposition", "square"] as const;
    for (const [pair, byType] of Object.entries(ARCHETYPAL_PAIR_OVERRIDES)) {
      const [a, b] = pair.split("-");
      if (!a || !b) continue;
      for (const type of majorTypes) {
        const expected = byType[type];
        if (!expected) continue;
        const effect = getAspectESMSEffect(a, b, type);
        expect([effect.Spirit, effect.Essence, effect.Matter, effect.Substance]).toEqual([
          expected[0],
          expected[1],
          expected[2],
          expected[3],
        ]);
      }
    }
  });
});
