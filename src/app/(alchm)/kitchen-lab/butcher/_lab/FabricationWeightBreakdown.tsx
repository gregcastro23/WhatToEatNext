import { getCutById } from "@/data/butcher/cutsCatalogue";
import type { FabricationYieldProfile } from "@/data/butcher/fabricationWalkthroughs";
import { formatButcherWeight } from "@/lib/butcher/science/butcherUnits";
import type { FabricationEstimatedOutput, FabricationSequenceEstimate } from "@/lib/butcher/science/fabricationSequenceEstimate";
import { useButcherUnit } from "./ButcherUnitControl";
import type { JSX } from "react";

function outputName(output: FabricationEstimatedOutput): string {
  return output.kind === "finished" ? getCutById(output.cutId)?.name ?? output.cutId : output.label;
}

function WeightRows({ title, outputs }: { readonly title: string; readonly outputs: readonly FabricationEstimatedOutput[] }): JSX.Element {
  const unit = useButcherUnit();
  return (
    <div>
      <h4>{title}</h4>
      <dl>
        {outputs.map((output) => (
          <div key={outputName(output)}>
            <dt>{outputName(output)}</dt>
            <dd className="bt-num">{formatButcherWeight(output.weightG, unit, true)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function FabricationWeightBreakdown({ estimate, profile }: {
  readonly estimate: FabricationSequenceEstimate;
  readonly profile: FabricationYieldProfile;
}): JSX.Element {
  const unit = useButcherUnit();
  const isUsable = (output: FabricationEstimatedOutput): boolean => output.kind === "finished" || output.kind === "retained";
  return (
    <section className="bt-fab-weight" aria-label="Sequence weight estimate">
      <div className="bt-fab-weight__heading">
        <h3>Estimated weight breakdown</h3>
        <p><strong className="bt-num">{estimate.usablePct.toFixed(1)}%</strong> overall usable yield <span>· {formatButcherWeight(estimate.usableG, unit, true)}</span></p>
      </div>
      <div className="bt-fab-weight__bar" aria-hidden="true">
        {estimate.outputs.map((output) => (
          <span key={outputName(output)} data-kind={output.kind} style={{ width: `${output.basisPoints / 100}%` }} />
        ))}
      </div>
      <div className="bt-fab-weight__rows">
        <WeightRows title={profile.retainedCut ? "Finished & retained cuts" : "Finished cuts"} outputs={estimate.outputs.filter(isUsable)} />
        <WeightRows title="Trim & loss" outputs={estimate.outputs.filter((output) => !isUsable(output))} />
      </div>
      <details>
        <summary>Estimate basis</summary>
        <p>Usable yield counts the raw weight of finished and retained cuts. {profile.basis}</p>
        <a href={profile.referenceUrl} target="_blank" rel="noreferrer">{profile.referenceName}</a>
      </details>
    </section>
  );
}
