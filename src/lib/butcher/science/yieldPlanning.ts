export type YieldBasis = "LITERATURE" | "MODEL ESTIMATE";

/**
 * Distinguishes what the usable portion keeps or strips so comparisons do not
 * silently equate lean-only USDA refuse rows with lean-and-fat rows.
 */
export type YieldTrimSpec =
  | "usda-lean-only"
  | "usda-lean-and-fat"
  | "dressed-fish"
  | "modeled-retail-trim";

export interface FabricationYieldReference {
  readonly cutId: string;
  readonly inputDescription: string;
  readonly inputType: "retail-cut" | "dressed-fish" | "modeled-cut";
  readonly trimSpec: YieldTrimSpec;
  readonly usableYieldPct: number;
  readonly trimFatPct: number;
  readonly boneWastePct: number;
  readonly otherLossPct: number;
  readonly basis: YieldBasis;
  readonly source: string;
}

export interface OrderYieldTelemetry extends FabricationYieldReference {
  /** As-purchased mass for the reference input needed to net the portion. */
  readonly asPurchasedG: number;
  readonly trimFatG: number;
  readonly boneG: number;
}

export interface BatchWeights {
  readonly usableG: number;
  readonly trimG: number;
  readonly boneG: number;
  readonly otherG: number;
}

export interface YieldBatch extends BatchWeights {
  readonly purchasedG: number;
  readonly unaccountedG: number;
}

export function parseYieldAmount(raw: string, scale = 1): number | null {
  if (raw === "") return null;
  const scaled = Number(raw) * scale;
  const rounded = Math.round(scaled);
  if (scaled < 0 || !Number.isSafeInteger(rounded) || Math.abs(scaled - rounded) > 1e-8) return null;
  return rounded;
}

export function parseYieldPrice(raw: string): number | null {
  const cents = parseYieldAmount(raw, 100);
  return cents === null ? null : cents / 100;
}

export function planYieldBatch(
  reference: FabricationYieldReference,
  portions: number,
  portionG: number,
): YieldBatch | null {
  if (!Number.isSafeInteger(portions) || portions < 1 || !Number.isSafeInteger(portionG) || portionG < 1) return null;
  const usableG = portions * portionG;
  const purchasedG = Math.ceil((usableG * 100) / reference.usableYieldPct);
  if (!Number.isSafeInteger(purchasedG) || purchasedG < usableG) return null;

  // Allocate the purchase allowance across the reference loss categories.
  // Cumulative rounding keeps gram totals exact and zero-share categories empty.
  const lossG = purchasedG - usableG;
  const lossPct = reference.trimFatPct + reference.boneWastePct + reference.otherLossPct;
  const trimG = lossPct > 0 ? Math.round(lossG * reference.trimFatPct / lossPct) : 0;
  const trimAndBoneG = lossPct > 0 ? Math.round(lossG * (reference.trimFatPct + reference.boneWastePct) / lossPct) : 0;
  return {
    purchasedG, usableG, trimG, boneG: trimAndBoneG - trimG,
    otherG: lossG - trimAndBoneG, unaccountedG: 0,
  };
}

export function weighYieldBatch(purchasedG: number, weights: BatchWeights):
  | { readonly status: "invalid" }
  | { readonly status: "over"; readonly overG: number }
  | { readonly status: "valid"; readonly batch: YieldBatch } {
  if (!Number.isSafeInteger(purchasedG) || purchasedG <= 0 ||
      !Object.values(weights).every((weight) => Number.isSafeInteger(weight) && weight >= 0)) {
    return { status: "invalid" };
  }
  const unaccountedG = purchasedG - weights.usableG - weights.trimG - weights.boneG - weights.otherG;
  if (unaccountedG < 0) return { status: "over", overG: -unaccountedG };
  return { status: "valid", batch: { ...weights, purchasedG, unaccountedG } };
}

export function batchEconomics(
  batch: YieldBatch,
  portionG: number,
  purchasePricePerKg: number | null,
  sellingPricePerKg: number | null,
): {
  readonly purchaseCost: number | null;
  readonly costPerUsableKg: number | null;
  readonly costPerPortion: number | null;
  readonly materialMarginPct: number | null;
} {
  const purchaseCost = purchasePricePerKg === null ? null : batch.purchasedG / 1000 * purchasePricePerKg;
  const costPerUsableKg = purchaseCost === null || batch.usableG === 0 ? null : purchaseCost / (batch.usableG / 1000);
  return {
    purchaseCost,
    costPerUsableKg,
    costPerPortion: costPerUsableKg === null ? null : costPerUsableKg * portionG / 1000,
    materialMarginPct: costPerUsableKg === null || sellingPricePerKg === null || sellingPricePerKg <= 0
      ? null
      : (1 - costPerUsableKg / sellingPricePerKg) * 100,
  };
}
