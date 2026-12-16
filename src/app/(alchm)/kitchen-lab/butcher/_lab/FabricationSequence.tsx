"use client";

import { useId, type JSX } from "react";
import { getCutById } from "@/data/butcher/cutsCatalogue";
import {
  FABRICATION_WALKTHROUGHS,
  type FabricationWalkthrough,
  type FabricationWalkthroughStep,
} from "@/data/butcher/fabricationWalkthroughs";
import { formatButcherPortion } from "@/lib/butcher/science/butcherUnits";
import type { AnatomicalCut } from "@/lib/butcher/types";
import { useButcherUnit } from "./ButcherUnitControl";
import "./fabricationSequence.css";

export interface FabricationPosition {
  readonly sequence: FabricationWalkthrough;
  readonly index: number;
}

export function FabricationSetup({ sequence, onChange, startingWeight, onWeightChange, invalidWeight }: {
  readonly sequence: FabricationWalkthrough;
  readonly onChange: (next: FabricationWalkthrough) => void;
  readonly startingWeight: string;
  readonly onWeightChange: (value: string) => void;
  readonly invalidWeight: boolean;
}): JSX.Element {
  const weightErrorId = useId();
  const unit = useButcherUnit();
  return (
    <div className="bt-fab-setup">
      <label className="bt-fab-setup__selection">
        <span>Starting sub-primal</span>
        <select className="bt-input" value={sequence.id} onChange={(event) => {
          const next = FABRICATION_WALKTHROUGHS.find((item) => item.id === event.target.value);
          if (next) onChange(next);
        }}>
          {FABRICATION_WALKTHROUGHS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="bt-fab-setup__weight">
        <span>Starting weight ({unit})</span>
        <input className="bt-input bt-num" type="number" inputMode="decimal" min={0.001} step={0.001} placeholder="0.000"
          value={startingWeight} aria-invalid={invalidWeight || undefined} aria-describedby={invalidWeight ? weightErrorId : undefined}
          onChange={(event) => onWeightChange(event.target.value)} />
      </label>
      <p>{sequence.startingPiece}</p>
      {invalidWeight ? <small id={weightErrorId}>Enter a positive weight in {unit} with up to three decimal places.</small> : null}
    </div>
  );
}

function FabricationProduct({ cut, step }: {
  readonly cut: AnatomicalCut;
  readonly step: FabricationWalkthroughStep;
}): JSX.Element {
  const unit = useButcherUnit();
  return (
    <div className="bt-fab__product">
      <h3>{cut.name}</h3>
      <p>{step.action}</p>
      <dl>
        <div><dt>Produces</dt><dd>{step.product}</dd></div>
        <div><dt>Trim &amp; remaining pieces</dt><dd>{step.trim}</dd></div>
        <div><dt>Example portion</dt><dd><span className="bt-num">{formatButcherPortion(cut.typicalPortionG, unit)}</span></dd></div>
      </dl>
    </div>
  );
}

interface FabricationStepListProps {
  readonly position: FabricationPosition;
  readonly onChooseCut: (cutId: string) => void;
  readonly inspectedCutId: string | null;
}

function FabricationStepList({ position, onChooseCut, inspectedCutId }: FabricationStepListProps): JSX.Element {
  return (
    <ol className="bt-fab__step-list" aria-label="Fabrication steps">
      {position.sequence.steps.map((step, index) => {
        const active = index === position.index;
        const done = index < position.index;
        const name = getCutById(step.cutId)?.name ?? step.cutId;
        return (
          <li key={step.cutId}>
            <button
              type="button"
              aria-current={active ? "step" : undefined}
              aria-pressed={done ? inspectedCutId === step.cutId : undefined}
              data-completed={done}
              onClick={() => onChooseCut(step.cutId)}
            >
              <span className="bt-fab__step-number bt-num" aria-hidden="true">{index + 1}</span>
              <span>{name}</span>
              <span className="bt-fab__step-status">{active ? "This step" : done ? "Produced" : "Upcoming"}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function FabricationControls({ position, cutName, onSelect }: {
  readonly position: FabricationPosition;
  readonly cutName: string;
  readonly onSelect: (index: number) => void;
}): JSX.Element {
  const total = position.sequence.steps.length;
  const { index } = position;
  const finished = index === total;
  const nextLabel = finished ? "Restart sequence" : index === total - 1 ? "Finish sequence" : "Next step";
  return (
    <div className="bt-fab__toolbar">
      <p aria-live="polite" aria-atomic="true">
        {finished ? "Sequence complete" : <>Step {index + 1} of {total}<span className="sr-only"> · {cutName}</span></>}
      </p>
      <div className="bt-seg">
        <button className="bt-btn" type="button" disabled={index === 0} onClick={() => onSelect(index - 1)}>Previous step</button>
        <button className="bt-btn is-primary" type="button" onClick={() => onSelect(finished ? 0 : index + 1)}>{nextLabel}</button>
      </div>
    </div>
  );
}

export function FabricationSequence({ position, cut, onSelect, onChooseCut, inspectedCutId }: FabricationStepListProps & {
  readonly cut: AnatomicalCut;
  readonly onSelect: (index: number) => void;
}): JSX.Element | null {
  const { sequence, index } = position;
  const step = sequence.steps[index];

  return (
    <section id="bt-fabrication-sequence" className="bt-fab" aria-label="Fabrication sequence">
      <FabricationControls position={position} cutName={cut.name} onSelect={onSelect} />
      <div className="bt-fab__content">
        {step ? <FabricationProduct cut={cut} step={step} /> : (
          <div className="bt-fab__product">
            <h3>Finished products</h3>
            <ul className="bt-fab__products">
              {sequence.steps.map((item) => <li key={item.cutId}>{item.product}</li>)}
            </ul>
          </div>
        )}
        <FabricationStepList position={position} onChooseCut={onChooseCut} inspectedCutId={inspectedCutId} />
      </div>
      <a className="bt-fab__source" href={sequence.sourceUrl} target="_blank" rel="noreferrer">
        USDA {sequence.speciesId} cut specifications
      </a>
    </section>
  );
}
