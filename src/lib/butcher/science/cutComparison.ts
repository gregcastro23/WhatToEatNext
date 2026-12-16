import { YIELD_TRIM_SPEC_SHORT, fabricationYieldForCut } from "@/data/butcher/fabricationYields";
import type { AnatomicalCut } from "@/lib/butcher/types";
import { defaultTrajectoryMethodForCut, simulateCoupledCutTrajectory, TRAJECTORY_METHODS } from "./coupledMeatTrajectory";
import { formatSigned } from "./cutAtlas";
import { FAT_CLASS_LABEL } from "./fatClass";
import { strategyLabel } from "./meatPhysics";

/**
 * Side-by-side comparison rows for the Cut Comparison drawer: fat class,
 * collagen, best method, the 1D trajectory's gray-band depth at each cut's own
 * ideal core temperature, plus extended fabrication yield and fiber-length rows with
 * signed deltas and normalized bar scales.
 *
 * @file src/lib/butcher/science/cutComparison.ts
 */

export { MAX_PINNED_CUTS, togglePinnedCut } from "./comparePins";

export type CoreCutComparisonRowId =
  | "fat"
  | "collagen"
  | "method"
  | "gray-band"
  | "core-temp"
  | "thickness";

export type ExtendedCutComparisonRowId =
  | CoreCutComparisonRowId
  | "yield"
  | "protein"
  | "fiber-length";

export interface CutComparisonRow<Id extends string = CoreCutComparisonRowId> {
  readonly id: Id;
  readonly label: string;
  readonly a: string;
  readonly b: string;
  /** Which side is numerically higher, for numeric rows (null when equal or non-numeric). */
  readonly higher: "a" | "b" | null;
  /** Signed difference `(B − A)` or qualitative contrast note. */
  readonly deltaText: string;
  readonly aVal: number | null;
  readonly bVal: number | null;
  readonly scaleMax: number | null;
}

function higherOf(a: number, b: number): "a" | "b" | null {
  if (Math.abs(a - b) < 1e-9) return null;
  return a > b ? "a" : "b";
}

function grayBandFor(cut: AnatomicalCut): { readonly mm: number; readonly methodLabel: string } {
  const method = defaultTrajectoryMethodForCut(cut);
  const res = simulateCoupledCutTrajectory(cut, { method, targetCoreTempC: cut.targetCoreTempC.ideal });
  return { mm: res.grayBandMm, methodLabel: TRAJECTORY_METHODS.find((m) => m.id === method)?.label ?? method };
}

function numericRow<Id extends string>(params: {
  readonly id: Id;
  readonly label: string;
  readonly aText: string;
  readonly bText: string;
  readonly aVal: number;
  readonly bVal: number;
  readonly digits: number;
  readonly unit: string;
  readonly floorMax: number;
}): CutComparisonRow<Id> {
  return {
    id: params.id,
    label: params.label,
    a: params.aText,
    b: params.bText,
    higher: higherOf(params.aVal, params.bVal),
    deltaText: formatSigned(params.bVal - params.aVal, params.digits, params.unit),
    aVal: params.aVal,
    bVal: params.bVal,
    scaleMax: Math.max(params.floorMax, params.aVal, params.bVal),
  };
}

export function buildCutComparison(
  a: AnatomicalCut,
  b: AnatomicalCut,
): ReadonlyArray<CutComparisonRow<CoreCutComparisonRowId>> {
  const grayA = grayBandFor(a);
  const grayB = grayBandFor(b);
  const methodA = strategyLabel(a.optimalMethods[0] ?? "high-heat-sear");
  const methodB = strategyLabel(b.optimalMethods[0] ?? "high-heat-sear");
  return [
    numericRow({ id: "fat", label: "Total fat (g/100 g, USDA)", aText: `${a.proximate.fatG.toFixed(1)} · ${FAT_CLASS_LABEL[a.fatClass]}`, bText: `${b.proximate.fatG.toFixed(1)} · ${FAT_CLASS_LABEL[b.fatClass]}`, aVal: a.proximate.fatG, bVal: b.proximate.fatG, digits: 1, unit: " g", floorMax: 30 }),
    numericRow({ id: "collagen", label: "Collagen (g/100 g)", aText: a.proximate.collagenG.toFixed(2), bText: b.proximate.collagenG.toFixed(2), aVal: a.proximate.collagenG, bVal: b.proximate.collagenG, digits: 2, unit: " g", floorMax: 3.2 }),
    { id: "method", label: "Optimal method", a: methodA, b: methodB, higher: null, deltaText: methodA === methodB ? "Same strategy" : "Strategy shift", aVal: null, bVal: null, scaleMax: null },
    numericRow({ id: "gray-band", label: "Gray band (mm, default method)", aText: `${grayA.mm.toFixed(1)} · ${grayA.methodLabel}`, bText: `${grayB.mm.toFixed(1)} · ${grayB.methodLabel}`, aVal: grayA.mm, bVal: grayB.mm, digits: 1, unit: " mm", floorMax: 10 }),
    numericRow({ id: "core-temp", label: "Ideal core (°C)", aText: String(a.targetCoreTempC.ideal), bText: String(b.targetCoreTempC.ideal), aVal: a.targetCoreTempC.ideal, bVal: b.targetCoreTempC.ideal, digits: 0, unit: " °C", floorMax: 96 }),
    numericRow({ id: "thickness", label: "Typical thickness (mm)", aText: String(a.typicalThicknessMm), bText: String(b.typicalThicknessMm), aVal: a.typicalThicknessMm, bVal: b.typicalThicknessMm, digits: 0, unit: " mm", floorMax: 60 }),
  ];
}

function yieldBasisTag(cut: AnatomicalCut): { readonly pct: number; readonly text: string } {
  const y = fabricationYieldForCut(cut);
  return { pct: y.usableYieldPct, text: `${y.usableYieldPct.toFixed(1)}% · ${YIELD_TRIM_SPEC_SHORT[y.trimSpec]}` };
}

export function buildExtendedCutComparison(
  a: AnatomicalCut,
  b: AnatomicalCut,
): ReadonlyArray<CutComparisonRow<ExtendedCutComparisonRowId>> {
  const core = buildCutComparison(a, b);
  const yA = yieldBasisTag(a);
  const yB = yieldBasisTag(b);
  return [
    ...core,
    numericRow({
      id: "yield",
      label: "Usable yield (% as-purchased)",
      aText: yA.text,
      bText: yB.text,
      aVal: yA.pct,
      bVal: yB.pct,
      digits: 1,
      unit: " pts",
      floorMax: 100,
    }),
    numericRow({
      id: "protein",
      label: "Protein (g/100 g, USDA)",
      aText: a.proximate.proteinG.toFixed(1),
      bText: b.proximate.proteinG.toFixed(1),
      aVal: a.proximate.proteinG,
      bVal: b.proximate.proteinG,
      digits: 1,
      unit: " g",
      floorMax: 30,
    }),
    numericRow({
      id: "fiber-length",
      label: "Modeled fiber length factor (×)",
      aText: `${a.fiberLengthFactor.toFixed(2)}×`,
      bText: `${b.fiberLengthFactor.toFixed(2)}×`,
      aVal: a.fiberLengthFactor,
      bVal: b.fiberLengthFactor,
      digits: 2,
      unit: "×",
      floorMax: 2,
    }),
  ];
}
