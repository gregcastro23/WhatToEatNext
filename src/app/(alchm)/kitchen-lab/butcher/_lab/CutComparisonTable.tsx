"use client";

import {
  buildExtendedCutComparison,
  type CutComparisonRow,
  type ExtendedCutComparisonRowId,
} from "@/lib/butcher/science/cutComparison";
import type { AnatomicalCut } from "@/lib/butcher/types";
import type { JSX } from "react";

/**
 * The two-cut comparison table with signed delta badges and proportional dual
 * bars, loaded on demand by `CutCompareDrawer`.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/CutComparisonTable.tsx
 */

function DualMetricBar({ row }: { readonly row: CutComparisonRow<ExtendedCutComparisonRowId> }): JSX.Element | null {
  if (row.aVal === null || row.bVal === null || row.scaleMax === null || row.scaleMax <= 0) {
    return null;
  }
  const pctA = Math.min(100, Math.max(2, (row.aVal / row.scaleMax) * 100));
  const pctB = Math.min(100, Math.max(2, (row.bVal / row.scaleMax) * 100));
  return (
    <div className="mt-1 grid gap-0.5" aria-hidden="true">
      <span className="block h-1 rounded-full bg-amber-300/75" style={{ width: `${pctA}%` }} />
      <span className="block h-1 rounded-full bg-sky-300/75" style={{ width: `${pctB}%` }} />
    </div>
  );
}

function deltaTone(row: CutComparisonRow<ExtendedCutComparisonRowId>): "pos" | "neg" | "neutral" {
  if (row.id === "method") return row.deltaText === "Strategy shift" ? "pos" : "neutral";
  if (row.higher === "b") return "pos";
  if (row.higher === "a") return "neg";
  return "neutral";
}

export function ComparisonTable({ a, b }: { readonly a: AnatomicalCut; readonly b: AnatomicalCut }): JSX.Element {
  const rows = buildExtendedCutComparison(a, b);
  const cellClass = (side: "a" | "b", higher: "a" | "b" | null): string =>
    `bt-num px-2 py-1.5 ${higher === side ? "font-semibold text-amber-200" : "text-white/80"}`;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-xs">
        <caption className="sr-only">Comparison of {a.name} and {b.name}</caption>
        <thead>
          <tr className="text-white/55">
            <th scope="col" className="px-2 py-1.5 font-medium">Property</th>
            <th scope="col" className="px-2 py-1.5 font-medium text-amber-200/90">{a.name}</th>
            <th scope="col" className="px-2 py-1.5 font-medium text-sky-200/90">{b.name}</th>
            <th scope="col" className="px-2 py-1.5 font-medium text-white/75">Δ ({b.name} vs {a.name})</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-white/10">
              <th scope="row" className="px-2 py-1.5 font-normal text-white/65">
                {row.label}
                <DualMetricBar row={row} />
              </th>
              <td className={cellClass("a", row.higher)}>{row.a}</td>
              <td className={cellClass("b", row.higher)}>{row.b}</td>
              <td className="px-2 py-1.5">
                <span className="bt-delta-chip bt-num" data-tone={deltaTone(row)}>
                  {row.deltaText}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
