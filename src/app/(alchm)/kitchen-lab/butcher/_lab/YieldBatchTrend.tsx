"use client";

import { useId, useMemo, useState, type JSX } from "react";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";
import { buildYieldTrendPlot, type YieldTrendPlot } from "./yieldTrendPlot";
import "./yieldBatchTrend.css";

const DATE = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const TIMESTAMP = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const YIELD = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const DIFFERENCE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, signDisplay: "exceptZero" });

function TrendGraph({ plot, selectedId }: { readonly plot: YieldTrendPlot; readonly selectedId: string }): JSX.Element {
  const [start, end] = plot.timeRange;
  const firstDate = DATE.format(start);
  const lastDate = DATE.format(end);

  return (
    <div className="bt-yield-trend__graph" aria-hidden="true">
      <div className="bt-yield-trend__ticks">
        {plot.ticks.map(({ value, y }) => <span key={value} style={{ top: `${y}%` }}>{value}%</span>)}
      </div>
      <div className="bt-yield-trend__plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
          {plot.ticks.map(({ value, y }) => (
            <line key={value} className="bt-yield-trend__gridline" x1="0" x2="100" y1={y} y2={y} vectorEffect="non-scaling-stroke" />
          ))}
          <path className="bt-yield-trend__reference-line" d={plot.referenceLine} vectorEffect="non-scaling-stroke" />
          <polyline className="bt-yield-trend__measured-line" points={plot.measuredLine} vectorEffect="non-scaling-stroke" />
        </svg>
        {plot.points.map(({ record, x, measuredY }) => (
          <span
            key={record.id}
            className="bt-yield-trend__point"
            data-selected={record.id === selectedId}
            style={{ left: `${x}%`, top: `${measuredY}%` }}
          />
        ))}
      </div>
      <div className="bt-yield-trend__dates">
        <span>{firstDate}</span>
        {firstDate === lastDate ? null : <span>{lastDate}</span>}
      </div>
    </div>
  );
}

function TrendReading({ point }: { readonly point: YieldTrendPlot["points"][number] }): JSX.Element {
  const { record, measuredPct } = point;
  const difference = Math.round((measuredPct - record.referenceYieldPct) * 10) / 10;

  return (
    <div className="bt-yield-trend__reading">
      <dl>
        <div><dt>Measured yield</dt><dd>{YIELD.format(measuredPct)}%</dd></div>
        <div><dt>Reference at save</dt><dd>{YIELD.format(record.referenceYieldPct)}%</dd></div>
        <div>
          <dt>Difference</dt>
          <dd data-tone={difference > 0 ? "above" : difference < 0 ? "below" : "even"}>
            {DIFFERENCE.format(difference)} pts
          </dd>
        </div>
      </dl>
      <p>
        <time dateTime={new Date(record.recordedAtMs).toISOString()}>{TIMESTAMP.format(record.recordedAtMs)}</time>
        {record.lotReference ? ` · Lot ${record.lotReference}` : null}
      </p>
      <p>{record.referenceInput}</p>
    </div>
  );
}

export function YieldBatchTrend({ records }: { readonly records: readonly RecordedYieldBatch[] }): JSX.Element | null {
  const headingId = useId();
  const pickerId = useId();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const plot = useMemo(() => buildYieldTrendPlot(records), [records]);
  const selected = plot?.points.find(({ record }) => record.id === selectedId) ?? plot?.points.at(-1);
  if (!plot || !selected) return null;

  return (
    <section className="bt-yield-trend" aria-labelledby={headingId}>
      <div className="bt-yield-trend__header">
        <h4 id={headingId}>Yield trend</h4>
        <ul className="bt-yield-trend__legend" aria-label="Chart legend">
          <li data-series="measured">Measured yield</li>
          <li data-series="reference">Reference at save</li>
        </ul>
      </div>
      <TrendGraph plot={plot} selectedId={selected.record.id} />
      {plot.points.length === 1 ? <p className="bt-yield-trend__hint">Record another batch to see the change over time.</p> : null}
      <div className="bt-yield-trend__inspection">
        <div className="bt-yield__field">
          <label htmlFor={pickerId}>Inspect batch</label>
          <select id={pickerId} value={selected.record.id} onChange={(event) => setSelectedId(event.target.value)}>
            {plot.points.map(({ record }, index) => (
              <option key={record.id} value={record.id}>
                {index + 1}. {record.lotReference ? `Lot ${record.lotReference} · ` : ""}{TIMESTAMP.format(record.recordedAtMs)}
              </option>
            ))}
          </select>
        </div>
        <TrendReading point={selected} />
      </div>
    </section>
  );
}
