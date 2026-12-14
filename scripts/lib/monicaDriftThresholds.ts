/**
 * Per-population φ (MONICA_EQUILIBRIUM) thresholds for scripts/checkAgentMonicaDrift.ts.
 *
 * Each population has a distinct structural equilibrium rate under canonical esms-v2.0:
 *   - single:    240 / 3600 = 2/30 = 6.67% (Sun 60 + Moon 120 + Mercury 60 across
 *                the 10-planet grid) -> 0.10 (3/30, +1/30 headroom).
 *   - phase:     480 / 2880 = 5/30 = 16.67% (dual-axis Moon {0,1,1,0} on the 5
 *                symmetric {0,2,2,0} Solution/Calcination vessel degrees 1, 7, 15,
 *                21, 29, where |ln(s^s)| <= 0.104841 < MONICA_LN_EPSILON) -> 0.20
 *                (6/30, exact midpoint to a minimum +2/30 = 7/30 = 23.33% pillar
 *                regression).
 *   - fullChart: 0 / 72 = 0.0% -> 0.10.
 */

export type DriftPopulation = "single" | "phase" | "fullChart";

export const DRIFT_POPULATIONS: readonly DriftPopulation[] = [
  "single",
  "phase",
  "fullChart",
];

export const PHI_THRESHOLDS: Readonly<Record<DriftPopulation, number>> = {
  single: 0.10,
  phase: 0.20,
  fullChart: 0.10,
};

export interface PhiShareSummary {
  population: DriftPopulation;
  phiCount: number;
  total: number;
  share: number;
  threshold: number;
  exceeded: boolean;
}

export function evaluatePhiShares(
  values: Readonly<Record<DriftPopulation, readonly number[]>>,
  equilibrium: number,
): { summaries: PhiShareSummary[]; problems: string[] } {
  const summaries: PhiShareSummary[] = [];
  const problems: string[] = [];

  for (const population of DRIFT_POPULATIONS) {
    const xs = values[population];
    if (xs.length === 0) continue;

    const phiCount = xs.filter((v) => Math.abs(v - equilibrium) < 1e-9).length;
    const share = phiCount / xs.length;
    const threshold = PHI_THRESHOLDS[population];
    const exceeded = share > threshold;

    summaries.push({
      population,
      phiCount,
      total: xs.length,
      share,
      threshold,
      exceeded,
    });

    if (exceeded) {
      problems.push(
        `${population}: φ share ${(share * 100).toFixed(1)}% exceeds ${(threshold * 100).toFixed(0)}%`,
      );
    }
  }

  return { summaries, problems };
}
