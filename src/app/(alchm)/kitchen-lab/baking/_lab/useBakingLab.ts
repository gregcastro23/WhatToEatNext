/**
 * Baking Lab state: one reducer for the editable inputs, and every reading
 * DERIVED from them on render — telemetry, the prepared batter, the bake,
 * the elemental projection. Nothing derived is stored, so nothing on screen
 * can disagree with the formula it describes.
 *
 * Every engine call goes through `reading()`: a RangeError (an input outside
 * a kernel's envelope) becomes a stated reason, never a fallback number.
 *
 * @file src/app/(alchm)/kitchen-lab/baking/_lab/useBakingLab.ts
 */
import { useDeferredValue, useMemo, useReducer, type Dispatch } from "react";
import { elementalReading, type ElementalReading } from "@/lib/baking/elemental";
import type { BakeProcess, BakingPreset, Formula, FormulaTelemetry, OvenSettings, ProductGeometry, Reading } from "@/lib/baking/formulaTypes";
import { CURATED_PRESETS } from "@/lib/baking/recipes/catalogue";
import { scaleToBatchWeight, scaleToLimit, setLineGrams } from "@/lib/baking/scaling";
import { prepareBatter, type PreparedBatter } from "@/lib/baking/sim/batter";
import { browningExtent } from "@/lib/baking/sim/browning";
import type { SimResult } from "@/lib/baking/sim/simTypes";
import { simulateBake } from "@/lib/baking/sim/simulate";
import { DEFAULT_GOOD_ID } from "../bakingTabs";
import type { TempUnit } from "./format";

export interface LabState {
  /** The catalogue id of the good on the bench (a curated formula or a served recipe). */
  goodId: string;
  /** The unloaded baseline preset of the current good, for diff and reset. */
  baseline: BakingPreset;
  formula: Formula;
  process: BakeProcess;
  geometry: ProductGeometry;
  oven: OvenSettings;
  doneCoreC: number;
  /** The line held fixed by the limiting-ingredient scaler. */
  limitLine: number | null;
  /** Incremented on preset reset so uncontrolled scaler drafts re-initialize. */
  resetCount: number;
  scrubMin: number;
  unit: TempUnit;
}

export type LabAction =
  | { type: "good"; good: BakingPreset }
  | { type: "reset" }
  | { type: "grams"; line: number; grams: number }
  | { type: "ingredient"; line: number; id: string }
  | { type: "add"; id: string }
  | { type: "remove"; line: number }
  | { type: "lock"; line: number | null }
  | { type: "scale-to"; line: number; grams: number }
  | { type: "scale-batch"; grams: number }
  | { type: "formula"; formula: Formula }
  | { type: "oven"; patch: Partial<OvenSettings> }
  | { type: "process"; patch: Partial<BakeProcess> }
  | { type: "geometry"; patch: Partial<ProductGeometry> }
  | { type: "done"; celsius: number }
  | { type: "scrub"; minutes: number }
  | { type: "unit"; unit: TempUnit };

function fromPreset(p: BakingPreset): LabState {
  return { goodId: p.id, baseline: p, formula: p.formula, process: p.process, geometry: p.geometry, oven: p.oven, doneCoreC: p.doneCoreC, limitLine: null, resetCount: 0, scrubMin: p.oven.bakeMinutes, unit: "C" };
}

/** True when formula lines, grams, or oven/process settings differ from the loaded good's baseline preset. */
export function isModifiedFromBaseline(state: LabState): boolean {
  const b = state.baseline;
  if (state.formula.lines.length !== b.formula.lines.length) return true;
  if (
    state.formula.lines.some((l, i) => {
      const baseLine = b.formula.lines[i];
      if (!baseLine) return true;
      return l.ingredientId !== baseLine.ingredientId || Math.abs(l.grams - baseLine.grams) > 1e-4;
    })
  ) {
    return true;
  }
  if (state.oven.ovenC !== b.oven.ovenC || state.oven.bakeMinutes !== b.oven.bakeMinutes || state.oven.mode !== b.oven.mode) return true;
  if ((state.oven.stage2OvenC ?? null) !== (b.oven.stage2OvenC ?? null) || (state.oven.stage1Minutes ?? null) !== (b.oven.stage1Minutes ?? null)) return true;
  if (state.oven.steamFraction !== b.oven.steamFraction || state.oven.steamMinutes !== b.oven.steamMinutes) return true;
  return state.doneCoreC !== b.doneCoreC || setupChanged(state, b);
}

function setupChanged(state: LabState, baseline: BakingPreset): boolean {
  const { geometry, oven, process } = state;
  return geometry.shape !== baseline.geometry.shape || geometry.dimensionM !== baseline.geometry.dimensionM ||
    geometry.spanM !== baseline.geometry.spanM || geometry.contactFraction !== baseline.geometry.contactFraction ||
    process.densityGPerMl !== baseline.process.densityGPerMl || process.startC !== baseline.process.startC ||
    oven.fanMs !== baseline.oven.fanMs || oven.elevationM !== baseline.oven.elevationM ||
    oven.plate?.materialId !== baseline.oven.plate?.materialId || oven.plate?.thicknessMm !== baseline.oven.plate?.thicknessMm;
}

/** A curated formula by id; unknown ids throw (a caller bug, not a fact). */
export function presetById(id: string): BakingPreset {
  const found = CURATED_PRESETS.find((p) => p.id === id);
  if (found === undefined) throw new RangeError(`unknown curated good "${id}"`);
  return found;
}

export function initialLabState(good: BakingPreset = presetById(DEFAULT_GOOD_ID)): LabState {
  return fromPreset(good);
}

function withLines(state: LabState, lines: Formula["lines"]): LabState {
  return { ...state, formula: { ...state.formula, lines } };
}

function editFormula(state: LabState, action: LabAction): LabState | null {
  switch (action.type) {
    case "grams":
      return { ...state, formula: setLineGrams(state.formula, action.line, action.grams) };
    case "ingredient":
      return withLines(state, state.formula.lines.map((l, i) => (i === action.line ? { ...l, ingredientId: action.id } : l)));
    case "add":
      return withLines(state, [...state.formula.lines, { ingredientId: action.id, grams: 0 }]);
    case "remove":
      return { ...withLines(state, state.formula.lines.filter((_, i) => i !== action.line)), limitLine: null };
    case "scale-to":
      return { ...state, formula: scaleToLimit(state.formula, action.line, action.grams).formula };
    case "scale-batch":
      return { ...state, formula: scaleToBatchWeight(state.formula, action.grams) };
    case "formula":
      return { ...state, formula: action.formula };
    default:
      return null;
  }
}

function editSetting(state: LabState, action: LabAction): LabState {
  switch (action.type) {
    case "good":
      return { ...fromPreset(action.good), unit: state.unit };
    case "reset":
      return { ...fromPreset(state.baseline), unit: state.unit, resetCount: state.resetCount + 1 };
    case "lock":
      return { ...state, limitLine: action.line };
    case "oven":
      return { ...state, oven: { ...state.oven, ...action.patch } };
    case "process":
      return { ...state, process: { ...state.process, ...action.patch } };
    case "geometry":
      return { ...state, geometry: { ...state.geometry, ...action.patch } };
    case "done":
      return { ...state, doneCoreC: action.celsius };
    case "scrub":
      return { ...state, scrubMin: action.minutes };
    case "unit":
      return { ...state, unit: action.unit };
    default:
      return state;
  }
}

export function labReducer(state: LabState, action: LabAction): LabState {
  try {
    return editFormula(state, action) ?? editSetting(state, action);
  } catch (error) {
    if (error instanceof RangeError) return state;
    throw error;
  }
}

export function reading<T>(compute: () => T): Reading<T> {
  try {
    return { available: true, value: compute() };
  } catch (error) {
    if (error instanceof RangeError) return { available: false, reason: error.message };
    throw error;
  }
}

export interface LabDerived {
  telemetry: Reading<FormulaTelemetry>;
  prepared: Reading<PreparedBatter>;
  sim: Reading<SimResult>;
  elements: ElementalReading | null;
}

function elementsOf(prepared: Reading<PreparedBatter>, sim: Reading<SimResult>, density: number): ElementalReading | null {
  if (!prepared.available) return null;
  const last = sim.available ? sim.value.frames[sim.value.frames.length - 1] : undefined;
  const outcome = last === undefined ? null : { browningExtent: browningExtent(last.browningDose), volumeRatio: last.volumeRatio };
  return elementalReading(prepared.value.telemetry, prepared.value.batter.gasFraction0, density, outcome);
}

/** Only these inputs change a bake — scrubbing and the unit toggle must not re-run it. */
export type BakeInputs = Pick<LabState, "formula" | "process" | "geometry" | "oven" | "doneCoreC">;

export function deriveLab(state: BakeInputs): LabDerived {
  const prepared = reading(() => prepareBatter(state.formula, state.process));
  const sim: Reading<SimResult> = prepared.available
    ? reading(() =>
        simulateBake(
          { batter: prepared.value.batter, geometry: state.geometry, oven: state.oven, ambient: { kitchenC: 20, kitchenRhPct: 50 }, doneCoreC: state.doneCoreC },
          { structureToTenderizer: prepared.value.telemetry.structure.ratio },
        ),
      )
    : { available: false, reason: prepared.reason };
  const telemetry: Reading<FormulaTelemetry> = prepared.available ? { available: true, value: prepared.value.telemetry } : { available: false, reason: prepared.reason };
  return { telemetry, prepared, sim, elements: elementsOf(prepared, sim, state.process.densityGPerMl) };
}

export interface BakingLab {
  state: LabState;
  dispatch: Dispatch<LabAction>;
  derived: LabDerived;
  /** True while a newer input is still being simulated. */
  stale: boolean;
}

/** The lab, opened on `initial` (the good the URL names, when it is already known). */
export function useBakingLab(initial: BakingPreset): BakingLab {
  const [state, dispatch] = useReducer(labReducer, initial, initialLabState);
  const deferred = useDeferredValue(state);
  const { formula, process, geometry, oven, doneCoreC } = deferred;
  const derived = useMemo(() => deriveLab({ formula, process, geometry, oven, doneCoreC }), [formula, process, geometry, oven, doneCoreC]);
  return { state, dispatch, derived, stale: deferred.formula !== state.formula || deferred.oven !== state.oven };
}
