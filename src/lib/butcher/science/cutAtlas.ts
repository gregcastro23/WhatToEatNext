import { BUTCHER_CUTS, getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import { fabricationYieldForCut } from "@/data/butcher/fabricationYields";
import { recommendThermalStrategy } from "@/lib/butcher/science/meatPhysics";
import type {
  AnatomicalCut,
  CookingStrategy,
  FabricationYieldReference,
  YieldBasis,
} from "@/lib/butcher/types";

/**
 * Catalogue-wide cut context, biophysical similarity/contrast, quadrant
 * classification, and signed difference computation across all 52 cuts.
 *
 * @file src/lib/butcher/science/cutAtlas.ts
 */

export const QUADRANT_FAT_THRESHOLD_G = 12;
export const QUADRANT_COLLAGEN_THRESHOLD_G = 1.3;

export type CutQuadrantId =
  | "low-fat-low-collagen"
  | "high-fat-low-collagen"
  | "low-fat-high-collagen"
  | "high-fat-high-collagen";

export interface CutQuadrantSpec {
  readonly label: string;
}

export const CUT_QUADRANTS: Readonly<Record<CutQuadrantId, CutQuadrantSpec>> = {
  "low-fat-low-collagen": { label: "Lower fat and collagen" },
  "high-fat-low-collagen": { label: "Higher fat, lower collagen" },
  "low-fat-high-collagen": { label: "Lower fat, higher collagen" },
  "high-fat-high-collagen": { label: "Higher fat and collagen" },
};

export interface CutAtlasEntry {
  readonly cut: AnatomicalCut;
  readonly speciesName: string;
  readonly primalOrder: number;
  readonly fatG: number;
  readonly collagenG: number;
  readonly proteinG: number;
  readonly waterG: number;
  readonly usableYieldPct: number;
  readonly trimFatPct: number;
  readonly boneWastePct: number;
  readonly otherLossPct: number;
  readonly yieldBasis: YieldBasis;
  readonly yieldInputType: FabricationYieldReference["inputType"];
  readonly idealCoreC: number;
  readonly fiberLengthFactor: number;
  readonly portionG: number;
  readonly thicknessMm: number;
  readonly primaryMethod: CookingStrategy;
  readonly hasBone: boolean;
  readonly quadrant: CutQuadrantId;
  readonly fatRank: number;
  readonly collagenRank: number;
  readonly yieldRank: number;
}

export interface CutDelta {
  readonly isSelf: boolean;
  readonly fatDeltaG: number;
  readonly collagenDeltaG: number;
  readonly proteinDeltaG: number;
  readonly yieldDeltaPct: number;
  readonly coreTempDeltaC: number;
  readonly fiberLengthFactorDelta: number;
  readonly methodChanged: boolean;
  readonly distance: number;
  readonly headline: string;
}

export interface CutContextNeighbor {
  readonly entry: CutAtlasEntry;
  readonly delta: CutDelta;
  readonly samePrimal: boolean;
}

export interface CutContext {
  readonly entry: CutAtlasEntry;
  readonly primalSiblings: readonly CutContextNeighbor[];
  readonly primalContrast: CutContextNeighbor | null;
  readonly sameSpeciesTwin: CutContextNeighbor | null;
  readonly crossSpeciesTwin: CutContextNeighbor | null;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;

export function formatSigned(value: number, digits: number, unit = ""): string {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  if (Object.is(rounded, -0) || rounded === 0) return `0${unit}`;
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${Math.abs(rounded).toFixed(digits)}${unit}`;
}

export function classifyCutQuadrant(fatG: number, collagenG: number): CutQuadrantId {
  const highFat = fatG >= QUADRANT_FAT_THRESHOLD_G;
  const highCollagen = collagenG >= QUADRANT_COLLAGEN_THRESHOLD_G;
  if (highFat && highCollagen) return "high-fat-high-collagen";
  if (highFat) return "high-fat-low-collagen";
  if (highCollagen) return "low-fat-high-collagen";
  return "low-fat-low-collagen";
}

function computeDescRanks(values: readonly number[]): readonly number[] {
  const indexed = values.map((v, idx) => ({ v, idx })).sort((a, b) => b.v - a.v || a.idx - b.idx);
  const ranks = new Array<number>(values.length).fill(1);
  indexed.forEach((item, rankIdx) => {
    ranks[item.idx] = rankIdx + 1;
  });
  return ranks;
}

function toAtlasEntry(
  cut: AnatomicalCut,
  idx: number,
  y: FabricationYieldReference,
  ranks: { readonly fat: number; readonly col: number; readonly yld: number },
): CutAtlasEntry {
  return {
    cut,
    speciesName: getSpeciesSpec(cut.speciesId).name,
    primalOrder: idx,
    fatG: cut.proximate.fatG,
    collagenG: cut.proximate.collagenG,
    proteinG: cut.proximate.proteinG,
    waterG: cut.proximate.waterG,
    usableYieldPct: y.usableYieldPct,
    trimFatPct: y.trimFatPct,
    boneWastePct: y.boneWastePct,
    otherLossPct: y.otherLossPct,
    yieldBasis: y.basis,
    yieldInputType: y.inputType,
    idealCoreC: cut.targetCoreTempC.ideal,
    fiberLengthFactor: cut.fiberLengthFactor,
    portionG: cut.typicalPortionG,
    thicknessMm: cut.typicalThicknessMm,
    primaryMethod: recommendThermalStrategy(cut),
    hasBone: cut.geometry3d.hasBone,
    quadrant: classifyCutQuadrant(cut.proximate.fatG, cut.proximate.collagenG),
    fatRank: ranks.fat,
    collagenRank: ranks.col,
    yieldRank: ranks.yld,
  };
}

function buildCatalogueAtlas(): readonly CutAtlasEntry[] {
  const yields = BUTCHER_CUTS.map((cut) => fabricationYieldForCut(cut));
  const fatRanks = computeDescRanks(BUTCHER_CUTS.map((c) => c.proximate.fatG));
  const colRanks = computeDescRanks(BUTCHER_CUTS.map((c) => c.proximate.collagenG));
  const yieldRanks = computeDescRanks(yields.map((y) => y.usableYieldPct));

  return BUTCHER_CUTS.map((cut, idx) =>
    toAtlasEntry(cut, idx, yields[idx] ?? fabricationYieldForCut(cut), {
      fat: fatRanks[idx] ?? idx + 1,
      col: colRanks[idx] ?? idx + 1,
      yld: yieldRanks[idx] ?? idx + 1,
    }),
  );
}

export const CUT_ATLAS: readonly CutAtlasEntry[] = buildCatalogueAtlas();

const ENTRY_BY_ID = new Map<string, CutAtlasEntry>(CUT_ATLAS.map((e) => [e.cut.id, e]));

export const ATLAS_BOUNDS = {
  maxFat: Math.max(1, ...CUT_ATLAS.map((e) => e.fatG)),
  maxCol: Math.max(0.1, ...CUT_ATLAS.map((e) => e.collagenG)),
  minCore: Math.min(...CUT_ATLAS.map((e) => e.idealCoreC)),
  maxCore: Math.max(...CUT_ATLAS.map((e) => e.idealCoreC)),
  minFiber: Math.min(...CUT_ATLAS.map((e) => e.fiberLengthFactor)),
  maxFiber: Math.max(...CUT_ATLAS.map((e) => e.fiberLengthFactor)),
  maxYieldSpan: Math.max(
    1,
    Math.max(...CUT_ATLAS.map((e) => e.usableYieldPct)) -
      Math.min(...CUT_ATLAS.map((e) => e.usableYieldPct)),
  ),
};

export function getAtlasEntry(cutId: string): CutAtlasEntry {
  const found = ENTRY_BY_ID.get(cutId);
  if (found) return found;
  const [fallback] = CUT_ATLAS;
  if (!fallback) throw new Error("Cut atlas is empty");
  return fallback;
}

export function biophysicalDistance(a: CutAtlasEntry, b: CutAtlasEntry): number {
  const dFat = (a.fatG - b.fatG) / ATLAS_BOUNDS.maxFat;
  const dCol = (a.collagenG - b.collagenG) / ATLAS_BOUNDS.maxCol;
  const dCore = (a.idealCoreC - b.idealCoreC) / Math.max(1, ATLAS_BOUNDS.maxCore - ATLAS_BOUNDS.minCore);
  const dFiber = (a.fiberLengthFactor - b.fiberLengthFactor) / Math.max(0.1, ATLAS_BOUNDS.maxFiber - ATLAS_BOUNDS.minFiber);
  return Math.hypot(dFat, dCol, dCore, dFiber * 0.65);
}

function buildDeltaHeadline(candidate: CutAtlasEntry, ref: CutAtlasEntry): string {
  if (candidate.cut.id === ref.cut.id) return "Active cut";
  const scores: ReadonlyArray<{ readonly score: number; readonly text: string }> = [
    { score: Math.abs(candidate.fatG - ref.fatG) / ATLAS_BOUNDS.maxFat, text: `${formatSigned(candidate.fatG - ref.fatG, 1, " g")} fat` },
    { score: Math.abs(candidate.collagenG - ref.collagenG) / ATLAS_BOUNDS.maxCol, text: `${formatSigned(candidate.collagenG - ref.collagenG, 2, " g")} col` },
    { score: Math.abs(candidate.usableYieldPct - ref.usableYieldPct) / ATLAS_BOUNDS.maxYieldSpan, text: `${formatSigned(candidate.usableYieldPct - ref.usableYieldPct, 1, " pts")} yield` },
    { score: Math.abs(candidate.idealCoreC - ref.idealCoreC) / Math.max(1, ATLAS_BOUNDS.maxCore - ATLAS_BOUNDS.minCore), text: `${formatSigned(candidate.idealCoreC - ref.idealCoreC, 0, " °C")} core` },
  ];
  const [top] = [...scores].sort((a, b) => b.score - a.score);
  return top && top.score > 0.02 ? top.text : "Close match";
}

export function computeCutDelta(candidate: CutAtlasEntry, reference: CutAtlasEntry): CutDelta {
  return {
    isSelf: candidate.cut.id === reference.cut.id,
    fatDeltaG: round1(candidate.fatG - reference.fatG),
    collagenDeltaG: round2(candidate.collagenG - reference.collagenG),
    proteinDeltaG: round1(candidate.proteinG - reference.proteinG),
    yieldDeltaPct: round1(candidate.usableYieldPct - reference.usableYieldPct),
    coreTempDeltaC: Math.round(candidate.idealCoreC - reference.idealCoreC),
    fiberLengthFactorDelta: round2(candidate.fiberLengthFactor - reference.fiberLengthFactor),
    methodChanged: candidate.primaryMethod !== reference.primaryMethod,
    distance: round2(biophysicalDistance(candidate, reference)),
    headline: buildDeltaHeadline(candidate, reference),
  };
}

function toNeighbor(entry: CutAtlasEntry, ref: CutAtlasEntry): CutContextNeighbor {
  return {
    entry,
    delta: computeCutDelta(entry, ref),
    samePrimal: entry.cut.speciesId === ref.cut.speciesId && entry.cut.primalId === ref.cut.primalId,
  };
}

export function buildCutContext(activeCut: AnatomicalCut): CutContext {
  const ref = getAtlasEntry(activeCut.id);
  const sameSpecies = CUT_ATLAS.filter(
    (e) => e.cut.speciesId === activeCut.speciesId && e.cut.id !== activeCut.id,
  ).map((e) => toNeighbor(e, ref));

  const directPrimal = sameSpecies.filter((n) => n.samePrimal);
  const primalSiblings = directPrimal.length > 0 ? directPrimal : sameSpecies.slice(0, 3);
  const contrastPool = directPrimal.length > 0 ? directPrimal : sameSpecies;
  const primalContrast = [...contrastPool].sort((a, b) => b.delta.distance - a.delta.distance)[0] ?? null;
  const sameSpeciesTwin = [...sameSpecies].sort((a, b) => a.delta.distance - b.delta.distance)[0] ?? null;
  const otherSpecies = CUT_ATLAS.filter((e) => e.cut.speciesId !== activeCut.speciesId)
    .map((e) => toNeighbor(e, ref))
    .sort((a, b) => a.delta.distance - b.delta.distance);

  return { entry: ref, primalSiblings, primalContrast, sameSpeciesTwin, crossSpeciesTwin: otherSpecies[0] ?? null };
}
