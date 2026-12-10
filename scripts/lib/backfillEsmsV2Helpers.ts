/**
 * Canonical `esms-v2.0` state recomputation, JSON builders, and reporting helpers.
 */

import {
  calculateKalchm,
  calculateMonica,
  calculateThermodynamics,
} from "@/data/unified/alchemicalCalculations";
import type { PlanetaryPosition } from "@/services/RealAlchemizeService";
import { selectArchetype, toEsmsShares, type EsmsShares } from "@/utils/alchemicalConstitution";
import { fullChartMonicaForSect } from "@/utils/fullChartMonica";
import {
  aggregateEnhancedZodiacElementals,
  calculateAlchemicalFromPlanets,
  getDominantElement,
} from "@/utils/planetaryAlchemyMapping";
import { isRecord, readNum } from "./backfillEsmsV2Positions";

export const TARGET_PHYSICS_VERSION = "esms-v2.0" as const;

export interface EsmsVector {
  Spirit: number;
  Essence: number;
  Matter: number;
  Substance: number;
}

export interface EsmsAggregate {
  count: number;
  before: EsmsVector;
  after: EsmsVector;
}

export interface RecomputedChartResult {
  esms: EsmsVector;
  elements: { Fire: number; Water: number; Earth: number; Air: number };
  dominantElement: string;
  thermo: { heat: number; entropy: number; reactivity: number; gregsEnergy: number };
  kalchm: number;
  monica: number;
  fcMonica: { diurnal: number; nocturnal: number; combined: number } | null;
  shares: EsmsShares;
  archetype: string;
  dominantToken: string;
}

export function emptyEsms(): EsmsVector {
  return { Spirit: 0, Essence: 0, Matter: 0, Substance: 0 };
}

export function addEsms(a: EsmsVector, b: EsmsVector): EsmsVector {
  return {
    Spirit: a.Spirit + b.Spirit,
    Essence: a.Essence + b.Essence,
    Matter: a.Matter + b.Matter,
    Substance: a.Substance + b.Substance,
  };
}

export function extractEsms(raw: unknown): EsmsVector | null {
  if (!isRecord(raw)) return null;
  const spirit = readNum(raw, "Spirit") ?? readNum(raw, "spirit");
  const essence = readNum(raw, "Essence") ?? readNum(raw, "essence");
  const matter = readNum(raw, "Matter") ?? readNum(raw, "matter");
  const substance = readNum(raw, "Substance") ?? readNum(raw, "substance");
  if (spirit === null || essence === null || matter === null || substance === null) return null;
  return { Spirit: spirit, Essence: essence, Matter: matter, Substance: substance };
}

export function recomputeChartState(
  positions: Record<string, PlanetaryPosition>,
  diurnal: boolean,
  instant: Date | null,
): RecomputedChartResult {
  const esms = calculateAlchemicalFromPlanets(positions, diurnal);
  const elements = aggregateEnhancedZodiacElementals(positions, diurnal);
  const dominantElement = getDominantElement(elements);
  const thermo = calculateThermodynamics(esms, elements);
  const kalchm = calculateKalchm(esms);
  const monica = calculateMonica(thermo.gregsEnergy, thermo.reactivity, kalchm);
  const instantUsed = instant ?? new Date("2000-01-01T12:00:00Z");
  const diurnalMonica = fullChartMonicaForSect(positions, true, instantUsed);
  const nocturnalMonica = fullChartMonicaForSect(positions, false, instantUsed);
  const fcMonica =
    Number.isFinite(diurnalMonica) && Number.isFinite(nocturnalMonica)
      ? { diurnal: diurnalMonica, nocturnal: nocturnalMonica, combined: (diurnalMonica + nocturnalMonica) / 2 }
      : null;
  const shares = toEsmsShares(esms);
  const { dominantToken, baseArchetype } = selectArchetype(shares, diurnal);
  return { esms, elements, dominantElement, thermo, kalchm, monica, fcMonica, shares, archetype: baseArchetype, dominantToken };
}

export function buildUpdatedChart(
  existingChart: unknown,
  state: RecomputedChartResult,
): Record<string, unknown> {
  const base = isRecord(existingChart) ? existingChart : {};
  return {
    ...base,
    alchemicalProperties: state.esms,
    elementalBalance: state.elements,
    physicsVersion: TARGET_PHYSICS_VERSION,
  };
}

export function buildUpdatedUserProfile(
  usersProfile: unknown,
  chart: Record<string, unknown>,
  state: RecomputedChartResult,
): Record<string, unknown> | null {
  if (!isRecord(usersProfile)) return null;
  const alchRaw = Reflect.get(usersProfile, "alchemicalState");
  const rawMeta = isRecord(alchRaw) ? Reflect.get(alchRaw, "metadata") : null;
  const metaObj = isRecord(rawMeta) ? rawMeta : {};
  const nextAlch = isRecord(alchRaw)
    ? {
        ...alchRaw,
        esms: state.esms,
        kalchm: state.kalchm,
        monica: state.monica,
        elementalProperties: state.elements,
        thermodynamicProperties: state.thermo,
        metadata: { ...metaObj, dominantElement: state.dominantElement },
      }
    : undefined;
  return { ...usersProfile, natalChart: chart, ...(nextAlch ? { alchemicalState: nextAlch } : {}) };
}

export function recordEsmsPair(agg: EsmsAggregate, before: EsmsVector | null, after: EsmsVector): void {
  if (!before) return;
  agg.count += 1;
  agg.before = addEsms(agg.before, before);
  agg.after = addEsms(agg.after, after);
}

export function parseCliArgs(argv: string[]): { apply: boolean; limit: number | null } {
  const apply = argv.includes("--apply");
  const limitArg = argv.find((a) => a.startsWith("--limit="));
  const parsed = limitArg ? Number(limitArg.split("=")[1]) : NaN;
  return { apply, limit: Number.isInteger(parsed) && parsed > 0 ? parsed : null };
}

export function formatEconomyTable(title: string, agg: EsmsAggregate): string[] {
  if (agg.count === 0) return [`${title}: (0 comparable rows)`];
  const axes: Array<keyof EsmsVector> = ["Spirit", "Essence", "Matter", "Substance"];
  const lines = [
    `\n=== ${title} (n=${agg.count}) ===`,
    "Axis       | v1 Mean   | v2 Mean   | v1 Total    | v2 Total    | Shift (%)",
    "-----------|-----------|-----------|-------------|-------------|----------",
  ];
  for (const ax of axes) {
    const v1T = agg.before[ax];
    const v2T = agg.after[ax];
    const pct = v1T !== 0 ? ((v2T - v1T) / Math.abs(v1T)) * 100 : 0;
    const sign = pct >= 0 ? "+" : "";
    lines.push(
      `${ax.padEnd(10)} | ${(v1T / agg.count).toFixed(4).padStart(9)} | ${(v2T / agg.count).toFixed(4).padStart(9)} | ` +
        `${v1T.toFixed(2).padStart(11)} | ${v2T.toFixed(2).padStart(11)} | ${sign}${pct.toFixed(2)}%`,
    );
  }
  return lines;
}
