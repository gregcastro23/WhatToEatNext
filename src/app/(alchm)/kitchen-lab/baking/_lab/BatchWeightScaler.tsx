import { useId, useState, type JSX } from "react";
import { formulaWeight } from "@/lib/baking/scaling";
import type { BakingLab } from "./useBakingLab";

export function BatchWeightScaler({ lab }: { readonly lab: BakingLab }): JSX.Element {
  const [draft, setDraft] = useState("");
  const inputId = useId();
  const current = formulaWeight(lab.state.formula);
  const trimmed = draft.trim();
  const target = trimmed === "" ? Number.NaN : Number(trimmed);
  const canScale = Number.isFinite(current) && current > 0;
  const factor = target / current;
  const valid = Number.isFinite(factor) && factor > 0;
  const unchanged = valid && Math.abs(target - current) <= 1e-4;

  return (
    <form className="bl-batch-scaler mb-4" aria-label="Scale by batch weight" onSubmit={(event) => {
      event.preventDefault();
      if (canScale && valid && !unchanged) {
        lab.dispatch({ type: "scale-batch", grams: target });
        setDraft("");
      }
    }}>
      <div>
        <p className="bl-label">Current batch weight</p>
        <output className="bl-num mt-1 block text-base" aria-label="Current batch weight">{current.toLocaleString("en-US", { maximumFractionDigits: 2 })} g</output>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={inputId} className="grid min-w-0 gap-1 text-xs text-white/70">
          Target batch weight (g)
          <input
            id={inputId}
            className="bl-input bl-num w-full min-w-0"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder={canScale ? String(Math.round(current)) : undefined}
            value={draft}
            aria-invalid={trimmed !== "" && canScale && !valid ? true : undefined}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <button type="submit" className="bl-btn is-primary" disabled={!canScale || !valid || unchanged}>Scale formula</button>
        {canScale && valid && !unchanged ? (
          <span className="bl-num self-center text-xs text-white/60" aria-hidden="true">×{factor.toFixed(2)}</span>
        ) : null}
      </div>
      {canScale ? null : <p className="text-xs text-white/60">Enter a positive ingredient weight to start scaling.</p>}
    </form>
  );
}
