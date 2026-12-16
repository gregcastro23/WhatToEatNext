import { amountForInput, amountUnit, parseButcherAmount, readButcherGrams, type ButcherAmount } from "@/lib/butcher/science/butcherUnits";
import { parseYieldAmount, type BatchWeights } from "@/lib/butcher/science/yieldPlanning";
import { useButcherUnit } from "./ButcherUnitControl";
import type { YieldDraft } from "./useYieldDraft";
import type { JSX } from "react";

const AMOUNTS = {
  portions: { label: "Target portions", kind: "count", positive: true },
  portionG: { label: "Portion weight", kind: "portion", positive: true },
  purchasedKg: { label: "Received weight", kind: "bulk", positive: true },
  usableKg: { label: "Usable cut weight", kind: "bulk", positive: false },
  trimKg: { label: "Fat trim", kind: "bulk", positive: false },
  boneKg: { label: "Bone / frame", kind: "bulk", positive: false },
  otherKg: { label: "Other loss", kind: "bulk", positive: false },
  purchasePrice: { label: "Purchase price", kind: "rate", positive: false },
  sellingPrice: { label: "Selling price", kind: "rate", positive: false },
} as const satisfies Record<string, { label: string; kind: ButcherAmount | "count"; positive: boolean }>;

type AmountKey = keyof typeof AMOUNTS;

export function readDraftAmount(draft: YieldDraft, field: AmountKey): number | null {
  const { kind } = AMOUNTS[field];
  return kind === "count" ? parseYieldAmount(draft[field]) : parseButcherAmount(draft[field], kind, draft.poundFields.includes(field) ? "lb" : "kg");
}

export function readMeasuredOutputs(draft: YieldDraft): BatchWeights {
  let cumulative = 0;
  const read = (field: "usableKg" | "trimKg" | "boneKg" | "otherKg"): number => {
    if (field !== "usableKg" && draft[field] === "") return 0;
    const grams = readButcherGrams(draft[field], "bulk", draft.poundFields.includes(field) ? "lb" : "kg");
    if (grams === null) return -1;
    // Round cumulative grams so an imperial batch that balances stays balanced.
    const roundedBefore = Math.round(cumulative);
    cumulative += grams;
    return Math.round(cumulative) - roundedBefore;
  };
  return { usableG: read("usableKg"), trimG: read("trimKg"), boneG: read("boneKg"), otherG: read("otherKg") };
}

function AmountInput({ field, draft, update }: { readonly field: AmountKey; readonly draft: YieldDraft; readonly update: (patch: Partial<YieldDraft>) => void }): JSX.Element {
  const unit = useButcherUnit();
  const { label, kind, positive } = AMOUNTS[field];
  const raw = draft[field];
  const amount = readDraftAmount(draft, field);
  const invalid = raw !== "" && (amount === null || (positive && amount < 1));
  const whole = kind === "count" || (kind === "portion" && unit === "kg");
  const step = whole ? 1 : kind === "rate" ? 0.01 : 0.001;
  const suffix = kind === "count" ? "" : amountUnit(kind, unit);
  const value = kind === "count" ? raw : amountForInput(raw, kind, draft.poundFields.includes(field) ? "lb" : "kg", unit);
  const id = `bt-yield-${field}`;
  const write = (entered: string): void => {
    const poundFields = draft.poundFields.filter((key) => key !== field);
    if (kind !== "count" && unit === "lb") poundFields.push(field);
    update({ [field]: entered, poundFields });
  };
  return (
    <div className="bt-yield__field">
      <label htmlFor={id}>{label}{suffix ? <span className="sr-only"> ({suffix})</span> : null}</label>
      <div className="bt-yield__input">
        <input id={id} type="number" inputMode={whole ? "numeric" : "decimal"} min={positive ? step : 0} step={step} value={value} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-error` : undefined} onChange={(event) => write(event.target.value)} />
        {suffix ? <span aria-hidden="true">{suffix}</span> : null}
      </div>
      {invalid ? <small id={`${id}-error`}>Enter {positive ? "a positive" : "a nonnegative"} amount in increments of {step}{suffix ? ` ${suffix}` : ""}.</small> : null}
    </div>
  );
}

export function BatchInputs({ draft, update }: { readonly draft: YieldDraft; readonly update: (patch: Partial<YieldDraft>) => void }): JSX.Element {
  const planning = draft.mode === "plan";
  const measuredFields = ["purchasedKg", "usableKg", "trimKg", "boneKg", "otherKg"] as const;
  const fields: readonly AmountKey[] = planning ? ["portions", "portionG"] : [...measuredFields, "portionG"];
  return (
    <div className="bt-yield__inputs">
      <div className="bt-yield__switch" role="group" aria-label="Yield workflow">
        <button type="button" aria-pressed={planning} onClick={() => update({ mode: "plan" })}>Plan portions</button>
        <button type="button" aria-pressed={!planning} onClick={() => update({ mode: "actual" })}>Weigh a batch</button>
      </div>
      <fieldset>
        <legend>{planning ? "Portion targets" : "Scale weights"}</legend>
        <div className="bt-yield__fields">{fields.map((field) => <AmountInput key={field} field={field} draft={draft} update={update} />)}</div>
        {planning ? null : (
          <button className="bt-yield__clear" type="button" disabled={measuredFields.every((field) => draft[field] === "")} onClick={() => update({ purchasedKg: "", usableKg: "", trimKg: "", boneKg: "", otherKg: "", recordedMeasurement: "", recordedBatchId: "" })}>
            Clear batch weights
          </button>
        )}
      </fieldset>
      <fieldset>
        <legend>Pricing <span>Optional · USD</span></legend>
        <div className="bt-yield__fields">
          <AmountInput field="purchasePrice" draft={draft} update={update} />
          <AmountInput field="sellingPrice" draft={draft} update={update} />
        </div>
      </fieldset>
    </div>
  );
}

