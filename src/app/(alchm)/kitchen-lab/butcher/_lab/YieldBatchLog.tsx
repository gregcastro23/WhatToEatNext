"use client";

import { useId, useState, type JSX } from "react";
import { getCutById } from "@/data/butcher/cutsCatalogue";
import { butcherRate, formatButcherPortion, formatButcherWeight } from "@/lib/butcher/science/butcherUnits";
import { summarizeYieldBatches, type RecordedYieldBatch, type YieldBatchRollup } from "@/lib/butcher/science/yieldBatchLog";
import { batchEconomics } from "@/lib/butcher/science/yieldPlanning";
import type { SpeciesId } from "@/lib/butcher/types";
import { BatchDeleteControl } from "./BatchDeleteControl";
import { BatchLogControls, type BatchLogScope } from "./BatchLogControls";
import { useButcherUnit } from "./ButcherUnitControl";
import { useBatchLogDeletion } from "./useBatchLogDeletion";
import { YieldBatchTrend } from "./YieldBatchTrend";
import "./yieldBatchLog.css";

const TIMESTAMP = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const COUNT = new Intl.NumberFormat("en-US");
const PERCENT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const ROLLUP_PCT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const DIFFERENCE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, signDisplay: "exceptZero" });
const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function money(amount: number | null): string | null {
  return amount === null ? null : USD.format(amount);
}

function LogMetrics({ items }: {
  readonly items: ReadonlyArray<{ readonly label: string; readonly value: string | null }>;
}): JSX.Element {
  return (
    <dl className="bt-yield-log__metrics">
      {items.map(({ label, value }) => (value === null ? null : (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      )))}
    </dl>
  );
}

function BatchLogRollupBar({ rollup }: { readonly rollup: YieldBatchRollup }): JSX.Element {
  const unit = useButcherUnit();
  const varianceText = rollup.varianceVsReferencePct === null
    ? null
    : `${DIFFERENCE.format(rollup.varianceVsReferencePct)} pts vs ref`;
  return (
    <dl className="bt-yield-log__rollup" aria-label="Logged batch summary">
      <div>
        <dt>Weighted yield</dt>
        <dd>
          {ROLLUP_PCT.format(rollup.weightedYieldPct)}%
          {varianceText ? <span className="bt-yield-log__rollup-note">{varianceText}</span> : null}
        </dd>
      </div>
      <div>
        <dt>Usable / received</dt>
        <dd>{formatButcherWeight(rollup.totalUsableG, unit)} / {formatButcherWeight(rollup.totalPurchasedG, unit)}</dd>
      </div>
      <div>
        <dt>Unaccounted</dt>
        <dd>{formatButcherWeight(rollup.totalUnaccountedG, unit)}</dd>
      </div>
      <div>
        <dt>Avg cost / usable {unit}</dt>
        <dd>
          {money(butcherRate(rollup.weightedCostPerUsableKg, unit)) ?? "—"}
          {rollup.pricedBatchCount < rollup.batchCount ? (
            <span className="bt-yield-log__rollup-note">
              {COUNT.format(rollup.pricedBatchCount)} of {COUNT.format(rollup.batchCount)} with purchase prices
            </span>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

function BatchLogCostingSection({ record }: { readonly record: RecordedYieldBatch }): JSX.Element {
  const unit = useButcherUnit();
  const { batch, portionG, purchasePricePerKg, sellingPricePerKg } = record;
  const costs = batchEconomics(batch, portionG, purchasePricePerKg, sellingPricePerKg);
  const hasPricing = purchasePricePerKg !== null || sellingPricePerKg !== null;
  return (
    <div>
      <h4>Meat-only costing</h4>
      {hasPricing ? (
        <LogMetrics
          items={[
            { label: `Purchase rate / ${unit}`, value: money(butcherRate(purchasePricePerKg, unit)) },
            { label: `Selling rate / usable ${unit}`, value: money(butcherRate(sellingPricePerKg, unit)) },
            { label: "Purchase cost", value: money(costs.purchaseCost) },
            { label: `Cost / usable ${unit}`, value: money(butcherRate(costs.costPerUsableKg, unit)) },
            { label: "Cost / portion", value: money(costs.costPerPortion) },
            { label: "Meat-only margin", value: costs.materialMarginPct === null ? null : `${PERCENT.format(costs.materialMarginPct)}%` },
          ]}
        />
      ) : (
        <p>No prices were recorded for this batch.</p>
      )}
    </div>
  );
}

function BatchLogDetails(p: {
  readonly record: RecordedYieldBatch;
  readonly activeCutId: string;
  readonly onDeleteRecord: (id: string) => boolean;
  readonly onSelectCut?: ((speciesId: SpeciesId, cutId: string) => void) | undefined;
}): JSX.Element {
  const { record } = p;
  const unit = useButcherUnit();
  const { batch, portionG } = record;
  const portions = COUNT.format(Math.floor(batch.usableG / portionG));
  const targetCut = p.onSelectCut && record.cutId !== p.activeCutId ? getCutById(record.cutId) : null;

  return (
    <div className="bt-yield-log__details">
      <div>
        <h4>Recorded weights</h4>
        <LogMetrics
          items={[
            { label: "Received", value: formatButcherWeight(batch.purchasedG, unit) },
            { label: "Usable cut", value: formatButcherWeight(batch.usableG, unit) },
            { label: "Fat trim", value: formatButcherWeight(batch.trimG, unit) },
            { label: "Bone / frame", value: formatButcherWeight(batch.boneG, unit) },
            { label: "Other loss", value: formatButcherWeight(batch.otherG, unit) },
            { label: "Unaccounted", value: formatButcherWeight(batch.unaccountedG, unit) },
            { label: "Full portions", value: `${portions} × ${formatButcherPortion(portionG, unit)}` },
            { label: "Usable remainder", value: formatButcherWeight(batch.usableG % portionG, unit) },
          ]}
        />
      </div>
      <BatchLogCostingSection record={record} />
      <p className="bt-yield-log__basis">
        <strong>{PERCENT.format(record.referenceYieldPct)}% reference yield</strong>
        <span>{record.referenceInput}</span>
        <span>Compare yields when the starting product and trim match.</span>
      </p>
      <div className="bt-yield-log__actions">
        {targetCut && p.onSelectCut ? (
          <button type="button" className="bt-btn" onClick={() => p.onSelectCut?.(targetCut.speciesId, targetCut.id)}>
            Load {record.cutName}
          </button>
        ) : null}
        <BatchDeleteControl record={record} onDeleteRecord={p.onDeleteRecord} />
      </div>
    </div>
  );
}

function BatchLogEntry(p: {
  readonly record: RecordedYieldBatch;
  readonly activeCutId: string;
  readonly onDeleteRecord: (id: string) => boolean;
  readonly onSelectCut?: ((speciesId: SpeciesId, cutId: string) => void) | undefined;
}): JSX.Element {
  const { record } = p;
  const measured = (record.batch.usableG / record.batch.purchasedG) * 100;
  const difference = Math.round((measured - record.referenceYieldPct) * 10) / 10;
  const tone = difference > 0 ? "above" : difference < 0 ? "below" : "even";
  const recordedAt = new Date(record.recordedAtMs);
  return (
    <li>
      <details className="bt-yield-log__entry">
        <summary>
          <span className="bt-yield-log__identity">
            <strong>{record.cutName}</strong>
            {record.lotReference ? <span className="bt-yield-log__lot">Lot {record.lotReference}</span> : null}
            <time dateTime={recordedAt.toISOString()}>{TIMESTAMP.format(recordedAt)}</time>
          </span>
          <span className="bt-yield-log__reading">
            <strong>{PERCENT.format(measured)}% yield</strong>
            <span data-tone={tone}>{DIFFERENCE.format(difference)} pts vs reference</span>
          </span>
          <span className="bt-yield-log__chevron" aria-hidden="true" />
        </summary>
        <BatchLogDetails record={record} activeCutId={p.activeCutId} onDeleteRecord={p.onDeleteRecord} onSelectCut={p.onSelectCut} />
      </details>
    </li>
  );
}

export function YieldBatchLog(p: {
  readonly cutId: string;
  readonly records: readonly RecordedYieldBatch[];
  readonly referenceYieldPct: number | null;
  readonly onDeleteRecord: (id: string) => boolean;
  readonly onRestoreRecord: (record: RecordedYieldBatch) => boolean;
  readonly onSelectCut?: ((speciesId: SpeciesId, cutId: string) => void) | undefined;
}): JSX.Element {
  const headingId = useId();
  const [scope, setScope] = useState<BatchLogScope>("cut");
  const { headingRef, notice, deleteRecord, undoDelete, canUndo } = useBatchLogDeletion(p.records, p.onDeleteRecord, p.onRestoreRecord);
  const currentCutOnly = scope === "cut";
  const rows = currentCutOnly ? p.records.filter((record) => record.cutId === p.cutId) : p.records;
  const rollup = summarizeYieldBatches(rows, currentCutOnly ? p.referenceYieldPct : null);
  const emptyMessage = p.records.length === 0
    ? "Record a measured batch to start the log."
    : "No batches have been saved for this cut. Choose All cuts to see the rest of the log.";

  return (
    <section id="bt-yield-batch-log" className="bt-yield-log" aria-labelledby={headingId} tabIndex={-1}>
      <header className="bt-yield-log__header">
        <div>
          <h3 id={headingId} ref={headingRef} tabIndex={-1}>Batch log</h3>
          <p aria-live="polite">
            {notice ? <span className="bt-yield-log__notice">{notice} </span> : null}
            {COUNT.format(rows.length)} {rows.length === 1 ? "batch" : "batches"} saved in this browser
          </p>
          {canUndo ? <button type="button" className="bt-btn" onClick={undoDelete}>Undo delete</button> : null}
        </div>
        <BatchLogControls scope={scope} cutId={p.cutId} records={rows} onScopeChange={setScope} />
      </header>
      {rollup ? <BatchLogRollupBar rollup={rollup} /> : null}
      {currentCutOnly && rows.length > 0 ? <YieldBatchTrend key={p.cutId} records={rows} /> : null}
      {rows.length === 0 ? <p className="bt-yield-log__empty">{emptyMessage}</p> : (
        // Safari drops list semantics from `list-style: none` lists unless the role is explicit.
        // eslint-disable-next-line jsx-a11y/no-redundant-roles
        <ol className="bt-yield-log__list" role="list">
          {rows.map((record) => (
            <BatchLogEntry key={record.id} record={record} activeCutId={p.cutId} onDeleteRecord={deleteRecord} onSelectCut={p.onSelectCut} />
          ))}
        </ol>
      )}
    </section>
  );
}
