import { STEAK_FOOTPRINT_ASPECT, boneAnatomyForCut } from "@/lib/butcher/science/boneAnatomy";
import { ITIS_TISSUE } from "@/lib/butcher/science/slabColumn";
import { thermophysicalForProximate } from "@/lib/butcher/science/slabDiffusion";
import type { AnatomicalCut, FabricationYieldReference, FatClass, OrderYieldTelemetry, SpeciesId, YieldTrimSpec } from "@/lib/butcher/types";
import { getCutById } from "./cutsCatalogue";
import { LITERATURE_YIELDS } from "./literatureYields";

/**
 * As-purchased yield references for the scorecard and batch planner.
 *
 * Two bases, never mixed inside one row:
 *  - `LITERATURE` — published retail-cut refuse or dressed-fish processing data.
 *  - `MODEL ESTIMATE` — every other cut, generated here from the catalogue:
 *    bone share COMPUTED from the anatomical bone model (`boneAnatomy.ts`) and
 *    IT'IS tissue densities; trim fat by USDA fat class and other losses by
 *    species are stated assumptions. The UI badges these as estimates.
 *
 * @file src/data/butcher/fabricationYields.ts
 */

export const YIELD_REFERENCE_LABELS: Readonly<Record<FabricationYieldReference["inputType"], string>> = {
  "retail-cut": "USDA retail-cut reference",
  "dressed-fish": "Published dressed-fish yield",
  "modeled-cut": "Modeled prep yield",
};

export const YIELD_TRIM_SPEC_LABELS: Readonly<Record<YieldTrimSpec, string>> = {
  "usda-lean-only": "USDA lean-only (separable fat removed)",
  "usda-lean-and-fat": "USDA lean + fat (retail fat retained)",
  "dressed-fish": "Dressed fish → trimmed fillet",
  "modeled-retail-trim": "Modeled ~3 mm retail trim",
};

export const YIELD_TRIM_SPEC_SHORT: Readonly<Record<YieldTrimSpec, string>> = {
  "usda-lean-only": "USDA · lean only",
  "usda-lean-and-fat": "USDA · lean + fat",
  "dressed-fish": "Dressed fish",
  "modeled-retail-trim": "Model · ~3 mm trim",
};

/**
 * ASSUMPTION: external fat trimmed to a ~3 mm retail spec, by fat class. The
 * class is derived from the cut's USDA fat (fatClassFor); the percentages are
 * the assumption.
 */
const TRIM_FAT_PCT_BY_FAT_CLASS: Readonly<Record<FatClass, number>> = {
  lean: 3, moderate: 6, high: 9, "very-high": 12,
};

/** ASSUMPTION: silverskin, connective tissue, purge and saw loss by species (finfish adds skin and pin bones). */
const OTHER_LOSS_PCT_BY_SPECIES: Readonly<Record<SpeciesId, number>> = {
  beef: 4, pork: 3, lamb: 4, poultry: 3, finfish: 8,
};

const STEAK_ASPECT = STEAK_FOOTPRINT_ASPECT;

/** Bone share of the as-purchased mass, % — COMPUTED from the anatomical estimate. */
export function estimatedBoneSharePct(cut: AnatomicalCut): number {
  const anatomy = boneAnatomyForCut(cut);
  if (!anatomy) return 0;
  const t = cut.typicalThicknessMm;
  // COMPUTED: the cut's own Choi-Okos lean density (the same value the 3D voxel model uses).
  const leanDensityKgM3 = thermophysicalForProximate(cut.proximate).densityKgM3;
  const meatAreaMm2 = (cut.typicalPortionG / 1000 / leanDensityKgM3) * 1e9 / t;
  let bone: number;
  let meat: number;
  if (anatomy.placement === "face" || (anatomy.placement === "core" && anatomy.marrowMm === 0)) {
    // A plate (rib, or a scapula blade inside a shoulder roast) under the full meat thickness.
    const plateMm = anatomy.placement === "face" ? anatomy.corticalMm : anatomy.corticalMm * 2;
    bone = ITIS_TISSUE.bone.densityKgM3 * plateMm;
    meat = leanDensityKgM3 * t;
  } else if (anatomy.placement === "core") {
    const rBone = anatomy.corticalMm + anatomy.marrowMm / 2;
    const rMarrow = anatomy.marrowMm / 2;
    const rOuter = rBone + t / 2;
    bone = ITIS_TISSUE.bone.densityKgM3 * (rBone ** 2 - rMarrow ** 2) + ITIS_TISSUE.marrow.densityKgM3 * rMarrow ** 2;
    meat = leanDensityKgM3 * (rOuter ** 2 - rBone ** 2);
  } else if (anatomy.through?.kind === "cylinder") {
    const rBone = anatomy.corticalMm + anatomy.marrowMm / 2;
    const rMarrow = anatomy.marrowMm / 2;
    bone = (ITIS_TISSUE.bone.densityKgM3 * (rBone ** 2 - rMarrow ** 2) + ITIS_TISSUE.marrow.densityKgM3 * rMarrow ** 2) * Math.PI * t;
    meat = leanDensityKgM3 * meatAreaMm2 * t;
  } else {
    // Plate through the full thickness t, running the steak's length L = √(A·aspect).
    const lengthMm = Math.sqrt(meatAreaMm2 * STEAK_ASPECT);
    bone = ITIS_TISSUE.bone.densityKgM3 * anatomy.corticalMm * t * lengthMm;
    meat = leanDensityKgM3 * meatAreaMm2 * t;
  }
  return Number(((bone / (bone + meat)) * 100).toFixed(1));
}

export function estimatedYieldForCut(cut: AnatomicalCut): FabricationYieldReference {
  const boneWastePct = estimatedBoneSharePct(cut);
  const trimFatPct = TRIM_FAT_PCT_BY_FAT_CLASS[cut.fatClass];
  const otherLossPct = OTHER_LOSS_PCT_BY_SPECIES[cut.speciesId];
  return {
    cutId: cut.id,
    inputDescription: `${cut.name} before trimming (assumed starting form)`,
    inputType: "modeled-cut",
    trimSpec: "modeled-retail-trim",
    usableYieldPct: Number((100 - boneWastePct - trimFatPct - otherLossPct).toFixed(1)),
    trimFatPct,
    boneWastePct,
    otherLossPct,
    basis: "MODEL ESTIMATE",
    source: "Bone share computed from the anatomical bone model and IT'IS v4.1 densities; trim fat by USDA fat class and other losses by species are assumptions.",
  };
}

export function fabricationYieldForCut(cut: AnatomicalCut): FabricationYieldReference {
  return LITERATURE_YIELDS[cut.id] ?? estimatedYieldForCut(cut);
}

/** Scorecard telemetry: how much of the reference input is needed to net `portionG`. */
export function orderYieldTelemetry(cutId: string, portionG: number): OrderYieldTelemetry | null {
  const cut = getCutById(cutId);
  if (!cut) return null;
  const row = fabricationYieldForCut(cut);
  const usable = Math.max(1, row.usableYieldPct) / 100;
  const asPurchasedG = Math.max(0, portionG) / usable;
  return {
    ...row,
    asPurchasedG: Math.round(asPurchasedG),
    trimFatG: Math.round((asPurchasedG * row.trimFatPct) / 100),
    boneG: Math.round((asPurchasedG * row.boneWastePct) / 100),
  };
}
