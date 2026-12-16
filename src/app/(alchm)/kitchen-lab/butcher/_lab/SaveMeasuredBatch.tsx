"use client";

import { MAX_BATCH_LOT_REFERENCE_LENGTH, type NewYieldBatch, type RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";
import type { YieldDraft } from "./useYieldDraft";
import type { JSX } from "react";

interface SaveMeasuredBatchProps {
  readonly draft: YieldDraft;
  readonly records: readonly RecordedYieldBatch[];
  readonly measurement: NewYieldBatch | null;
  readonly pricingInvalid: boolean;
  readonly error: string | null;
  readonly record: (measurement: NewYieldBatch) => RecordedYieldBatch | null;
  readonly update: (patch: Partial<YieldDraft>) => void;
}

export function SaveMeasuredBatch(p: SaveMeasuredBatchProps): JSX.Element {
  const { draft, measurement } = p;
  const measurementKey = measurement === null ? null : JSON.stringify(measurement);
  const stillInLog = draft.recordedBatchId === "" || p.records.some((r) => r.id === draft.recordedBatchId);
  const saved = measurementKey !== null && measurementKey === draft.recordedMeasurement && stillInLog;
  const feedback = p.error ?? (saved ? "Batch saved in this browser." : "");

  const save = (): void => {
    if (measurement === null || measurementKey === null || p.pricingInvalid || saved) return;
    const created = p.record(measurement);
    if (created) p.update({ recordedMeasurement: measurementKey, recordedBatchId: created.id });
  };

  return (
    <div className="bt-yield__recording">
      <h4>Record this batch</h4>
      <div className="bt-yield__recording-fields">
        <label className="bt-yield__field">
          <span>Lot or batch reference <small>Optional</small></span>
          <input
            type="text"
            value={draft.lotReference}
            maxLength={MAX_BATCH_LOT_REFERENCE_LENGTH}
            onChange={(event) => p.update({ lotReference: event.target.value })}
          />
        </label>
        <button type="button" disabled={measurement === null || p.pricingInvalid || saved} onClick={save}>
          {saved ? "Batch saved" : "Save batch"}
        </button>
      </div>
      {p.pricingInvalid ? <p>Correct the prices or leave them blank to save the batch.</p> : null}
      <p className="bt-yield__recording-status" aria-live="polite" data-error={p.error !== null}>{feedback}</p>
      {saved ? <a href="#bt-yield-batch-log">View batch log</a> : null}
    </div>
  );
}
