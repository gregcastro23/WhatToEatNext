import { getCutById } from "@/data/butcher/cutsCatalogue";
import { fabricationYieldForCut, YIELD_REFERENCE_LABELS, YIELD_TRIM_SPEC_LABELS } from "@/data/butcher/fabricationYields";
import { formatButcherPortion, formatButcherWeight } from "@/lib/butcher/science/butcherUnits";
import type { FabricationPieceEstimate } from "@/lib/butcher/science/fabricationSequenceEstimate";
import { planYieldBatch } from "@/lib/butcher/science/yieldPlanning";
import { useButcherUnit } from "./ButcherUnitControl";
import type { JSX } from "react";

export function FinishedPieceDetails({ cutId, estimate }: {
  readonly cutId: string | null | undefined;
  readonly estimate: FabricationPieceEstimate | undefined;
}): JSX.Element {
  const unit = useButcherUnit();
  const cut = cutId ? getCutById(cutId) : undefined;
  const reference = cut ? fabricationYieldForCut(cut) : undefined;
  const batch = cut && reference ? planYieldBatch(reference, 1, cut.typicalPortionG) : null;

  return (
    <div aria-live="polite" aria-atomic="true">
      {cut && estimate ? (
        <section className="bt-fab-inspection" aria-label="Finished piece details">
          <h3>{cut.name}</h3>
          <dl>
            <div><dt>Estimated finished weight</dt><dd className="bt-num">{formatButcherWeight(estimate.weightG, unit, true)}</dd></div>
            <div><dt>Share of starting weight</dt><dd className="bt-num">{(estimate.basisPoints / 100).toFixed(1)}%</dd></div>
          </dl>
        </section>
      ) : cut && reference ? (
        <section className="bt-fab-inspection" aria-label="Finished piece details">
          <h3>{cut.name}</h3>
          <dl>
            <div><dt>Example usable portion</dt><dd className="bt-num">{formatButcherPortion(cut.typicalPortionG, unit)}</dd></div>
            <div><dt>Reference usable yield</dt><dd className="bt-num">{reference.usableYieldPct.toFixed(1)}%</dd></div>
            {batch ? <div><dt>Input cut per portion</dt><dd className="bt-num">≈ {formatButcherPortion(batch.purchasedG, unit)}</dd></div> : null}
          </dl>
          <p>{YIELD_REFERENCE_LABELS[reference.inputType]} · {YIELD_TRIM_SPEC_LABELS[reference.trimSpec]}</p>
        </section>
      ) : null}
    </div>
  );
}
