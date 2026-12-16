"use client";

import { useState, type JSX } from "react";
import { serializeYieldBatchesCsv } from "@/lib/butcher/science/yieldBatchCsv";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

export type BatchLogScope = "cut" | "all";

function downloadBatchCsv(records: readonly RecordedYieldBatch[], filename: string): void {
  const csv = serializeYieldBatchesCsv(records);
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // Give the browser time to start the download before freeing the URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function BatchLogControls(p: {
  readonly scope: BatchLogScope;
  readonly cutId: string;
  readonly records: readonly RecordedYieldBatch[];
  readonly onScopeChange: (scope: BatchLogScope) => void;
}): JSX.Element {
  const [failed, setFailed] = useState(false);
  const currentCutOnly = p.scope === "cut";

  const chooseScope = (scope: BatchLogScope): void => {
    setFailed(false);
    p.onScopeChange(scope);
  };

  const exportLog = (): void => {
    if (p.records.length === 0) return;
    try {
      const filename = currentCutOnly ? `butcher-batches-${p.cutId}.csv` : "butcher-batches-all-cuts.csv";
      downloadBatchCsv(p.records, filename);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="bt-yield-log__controls">
      <div className="bt-yield__switch bt-yield-log__scope" role="group" aria-label="Batch log scope">
        <button type="button" aria-pressed={currentCutOnly} onClick={() => chooseScope("cut")}>This cut</button>
        <button type="button" aria-pressed={!currentCutOnly} onClick={() => chooseScope("all")}>All cuts</button>
      </div>
      <button
        type="button"
        className="bt-btn bt-yield-log__export"
        aria-label={currentCutOnly ? "Export CSV for this cut" : "Export CSV for all cuts"}
        disabled={p.records.length === 0}
        onClick={exportLog}
      >
        Export CSV
      </button>
      {failed && p.records.length > 0 ? <p className="bt-yield-log__export-error" role="alert">The CSV download could not start. Try again.</p> : null}
    </div>
  );
}
