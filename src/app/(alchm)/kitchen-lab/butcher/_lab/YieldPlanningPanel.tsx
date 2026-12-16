"use client";

import { useRef, type JSX } from "react";
import { YIELD_REFERENCE_LABELS, YIELD_TRIM_SPEC_LABELS, fabricationYieldForCut } from "@/data/butcher/fabricationYields";
import { butcherRate, formatButcherPortion, formatButcherWeight, type ButcherUnit } from "@/lib/butcher/science/butcherUnits";
import { batchEconomics, planYieldBatch, weighYieldBatch, type YieldBatch } from "@/lib/butcher/science/yieldPlanning";
import type { AnatomicalCut, FabricationYieldReference, SpeciesId } from "@/lib/butcher/types";
import { useButcherUnit } from "./ButcherUnitControl";
import { SaveMeasuredBatch } from "./SaveMeasuredBatch";
import { useYieldBatchLog } from "./useYieldBatchLog";
import { useYieldDraft, type YieldDraft } from "./useYieldDraft";
import { BatchInputs, readDraftAmount, readMeasuredOutputs } from "./YieldBatchInputs";
import { YieldBatchLog } from "./YieldBatchLog";
import { YieldComparisonSection } from "./YieldComparisonSection";
import { YieldPlanningHeader } from "./YieldPlanningHeader";
import "./butcherYield.css";

const COUNT = new Intl.NumberFormat("en-US");
const PERCENT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const percent = (value: number): string => `${PERCENT.format(value)}%`;
const money = (value: number | null): string => (value === null ? "—" : USD.format(value));

const MASS_SEGMENTS = [
  { key: "usableG", label: "Usable cut", color: "usable" },
  { key: "trimG", label: "Fat trim", color: "trim" },
  { key: "boneG", label: "Bone / frame", color: "bone" },
  { key: "otherG", label: "Other loss", color: "other" },
  { key: "unaccountedG", label: "Unaccounted", color: "unaccounted" },
] as const;

function MassBreakdown({ batch }: { readonly batch: YieldBatch }): JSX.Element {
  const unit = useButcherUnit();
  const segments = MASS_SEGMENTS.filter(({ key }) => key !== "unaccountedG" || batch.unaccountedG > 0);
  return (
    <div className="bt-yield__breakdown">
      <h4>Weight breakdown</h4>
      <div className="bt-yield__bar" aria-hidden="true">
        {segments.map(({ key, color }) => <span key={key} data-color={color} style={{ width: `${(batch[key] / batch.purchasedG) * 100}%` }} />)}
      </div>
      <dl>
        {segments.map(({ key, label, color }) => (
          <div key={key}>
            <dt><i data-color={color} aria-hidden="true" />{label}</dt>
            <dd>{formatButcherWeight(batch[key], unit, true)}</dd>
            <dd>{percent((batch[key] / batch.purchasedG) * 100)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function BatchResults({ batch, draft, reference, portionG }: { readonly batch: YieldBatch; readonly draft: YieldDraft; readonly reference: FabricationYieldReference; readonly portionG: number }): JSX.Element {
  const unit = useButcherUnit();
  const planning = draft.mode === "plan";
  const usablePct = (batch.usableG / batch.purchasedG) * 100;
  const variance = Math.round((usablePct - reference.usableYieldPct) * 10) / 10;
  const portions = Math.floor(batch.usableG / portionG);
  const costs = batchEconomics(batch, portionG, readDraftAmount(draft, "purchasePrice"), readDraftAmount(draft, "sellingPrice"));
  return (
    <>
      <dl className="bt-yield__metrics">
        <div><dt>{planning ? "Minimum to buy" : "Usable yield"}</dt><dd>{planning ? formatButcherWeight(batch.purchasedG, unit, true) : percent(usablePct)}</dd></div>
        <div><dt>{planning ? "Usable target" : "Full portions"}</dt><dd>{planning ? formatButcherWeight(batch.usableG, unit, true) : COUNT.format(portions)}</dd></div>
      </dl>
      <p className="bt-yield__context">
        {planning ? `${COUNT.format(portions)} portions × ${formatButcherPortion(portionG, unit)} at a reference yield of ${percent(reference.usableYieldPct)}.` : `${formatButcherWeight(batch.usableG % portionG, unit, true)} usable remainder · ${variance === 0 ? "Matches reference yield" : `${PERCENT.format(Math.abs(variance))} points ${variance > 0 ? "above" : "below"} reference`}.`}
      </p>
      <MassBreakdown batch={batch} />
      <div className="bt-yield__economics">
        <h4>Meat-only costing</h4>
        <dl>
          <div><dt>Purchase cost</dt><dd>{money(costs.purchaseCost)}</dd></div>
          <div><dt>Cost / usable {unit}</dt><dd>{money(butcherRate(costs.costPerUsableKg, unit))}</dd></div>
          <div><dt>Cost / portion</dt><dd>{money(costs.costPerPortion)}</dd></div>
          <div><dt>Meat-only margin</dt><dd>{costs.materialMarginPct === null ? "—" : percent(costs.materialMarginPct)}</dd></div>
        </dl>
        <p>Margin uses the selling price per usable {unit}. Labor, overhead and trim credits are excluded.</p>
      </div>
    </>
  );
}

function ReferenceBanner({ reference }: { readonly reference: FabricationYieldReference }): JSX.Element {
  return (
    <div className="bt-yield__reference" data-estimate={reference.basis === "MODEL ESTIMATE"}>
      <div>
        <strong>{YIELD_REFERENCE_LABELS[reference.inputType]} · {percent(reference.usableYieldPct)} usable</strong>
        <p>{reference.inputDescription} · {YIELD_TRIM_SPEC_LABELS[reference.trimSpec]}</p>
      </div>
      <details>
        <summary>Source details</summary>
        <p>{reference.source}</p>
        <p>Compare measured yield against this reference when the starting product and trim match.</p>
      </details>
    </div>
  );
}

function evaluateDraftBatch(draft: YieldDraft, reference: FabricationYieldReference, unit: ButcherUnit): {
  readonly batch: YieldBatch | null;
  readonly emptyMessage: string;
  readonly isOver: boolean;
} {
  const portionG = readDraftAmount(draft, "portionG") ?? 0;
  if (draft.mode === "plan") {
    return { batch: planYieldBatch(reference, readDraftAmount(draft, "portions") ?? 0, portionG), emptyMessage: "Enter a whole number of portions and a positive portion weight.", isOver: false };
  }
  const actual = weighYieldBatch(readDraftAmount(draft, "purchasedKg") ?? 0, readMeasuredOutputs(draft));
  return {
    batch: actual.status === "valid" && portionG > 0 ? actual.batch : null,
    emptyMessage: actual.status === "over" ? `Recorded output exceeds received weight by ${formatButcherWeight(actual.overG, unit, true)}.` : "Enter the received weight, usable cut weight and portion weight to see the measured yield.",
    isOver: actual.status === "over",
  };
}

function BatchWorkbench({ cut, draft, log, update }: {
  readonly cut: AnatomicalCut;
  readonly draft: YieldDraft;
  readonly log: ReturnType<typeof useYieldBatchLog>;
  readonly update: (patch: Partial<YieldDraft>) => void;
}): JSX.Element {
  const reference = fabricationYieldForCut(cut);
  const portionG = readDraftAmount(draft, "portionG") ?? 0;
  const unit = useButcherUnit();
  const { batch, emptyMessage, isOver } = evaluateDraftBatch(draft, reference, unit);
  const purchasePricePerKg = readDraftAmount(draft, "purchasePrice");
  const sellingPricePerKg = readDraftAmount(draft, "sellingPrice");
  const pricingInvalid = (draft.purchasePrice !== "" && purchasePricePerKg === null) ||
    (draft.sellingPrice !== "" && sellingPricePerKg === null);
  const measurement = batch !== null && draft.mode === "actual" ? {
    batch, portionG, purchasePricePerKg, sellingPricePerKg,
    cutId: cut.id,
    cutName: cut.name,
    lotReference: draft.lotReference.trim(),
    referenceYieldPct: reference.usableYieldPct,
    referenceInput: `${reference.inputDescription} · ${YIELD_TRIM_SPEC_LABELS[reference.trimSpec]}`,
  } : null;

  return (
    <>
      <ReferenceBanner reference={reference} />
      <div className="bt-yield__workspace">
        <BatchInputs draft={draft} update={update} />
        <section className="bt-yield__results" aria-labelledby="bt-yield-results-title">
          <h3 id="bt-yield-results-title">{draft.mode === "plan" ? "Purchase forecast" : "Measured batch"}</h3>
          {batch ? <BatchResults batch={batch} draft={draft} reference={reference} portionG={portionG} /> : null}
          <p role="status" className={batch ? "sr-only" : "bt-yield__empty"} data-over={isOver}>{batch === null ? emptyMessage : ""}</p>
          {draft.mode === "actual" ? (
            <SaveMeasuredBatch draft={draft} records={log.records} measurement={measurement} pricingInvalid={pricingInvalid} error={log.error} record={log.record} update={update} />
          ) : null}
        </section>
      </div>
    </>
  );
}

export function YieldPlanningPanel(p: {
  readonly cut: AnatomicalCut;
  readonly onSelectSpecies: (id: SpeciesId) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onInspectBreakdown?: () => void;
}): JSX.Element {
  const [draft, update] = useYieldDraft(p.cut);
  const log = useYieldBatchLog();
  const cutSelectRef = useRef<HTMLSelectElement>(null);
  const showBatchLog = draft.mode === "actual" || log.records.length > 0;
  const loadCutFromLog = (speciesId: SpeciesId, cutId: string): void => {
    p.onSelectCut(speciesId, cutId);
    cutSelectRef.current?.focus();
  };

  return (
    <div className="bt-yield">
      <YieldPlanningHeader
        cut={p.cut}
        cutSelectRef={cutSelectRef}
        showBatchLog={showBatchLog}
        onSelectSpecies={p.onSelectSpecies}
        onSelectCut={p.onSelectCut}
        onInspectBreakdown={p.onInspectBreakdown}
      />
      <BatchWorkbench key={p.cut.id} cut={p.cut} draft={draft} log={log} update={update} />
      {showBatchLog ? (
        <YieldBatchLog
          cutId={p.cut.id}
          records={log.records}
          referenceYieldPct={fabricationYieldForCut(p.cut).usableYieldPct}
          onDeleteRecord={log.remove}
          onRestoreRecord={log.restore}
          onSelectCut={loadCutFromLog}
        />
      ) : null}
      <YieldComparisonSection
        cut={p.cut}
        portions={readDraftAmount(draft, "portions") ?? 0}
        portionG={readDraftAmount(draft, "portionG") ?? 0}
        purchasePricePerKg={readDraftAmount(draft, "purchasePrice")}
        onSelectCut={p.onSelectCut}
      />
    </div>
  );
}
