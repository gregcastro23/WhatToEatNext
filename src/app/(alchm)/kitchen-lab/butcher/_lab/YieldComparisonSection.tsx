"use client";

import { useId, useState, type JSX } from "react";
import {
  YIELD_TRIM_SPEC_LABELS,
  YIELD_TRIM_SPEC_SHORT,
  fabricationYieldForCut,
} from "@/data/butcher/fabricationYields";
import { butcherRate, formatButcherPortion, formatButcherWeight } from "@/lib/butcher/science/butcherUnits";
import { CUT_ATLAS, formatSigned, getAtlasEntry, type CutAtlasEntry } from "@/lib/butcher/science/cutAtlas";
import { type SortDirection } from "@/lib/butcher/science/cutAtlasSort";
import { batchEconomics, planYieldBatch } from "@/lib/butcher/science/yieldPlanning";
import type { AnatomicalCut, FabricationYieldReference, SpeciesId, YieldTrimSpec } from "@/lib/butcher/types";
import { useButcherUnit } from "./ButcherUnitControl";

/**
 * Catalogue-wide sortable yield & true-cost comparison board inside `Yield & Costing`,
 * with explicit trim-basis badging, apples-to-apples trim filtering, and a
 * zero-clip responsive mobile layout.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/YieldComparisonSection.tsx
 */

type YieldSortKey = "yield" | "bone" | "trim" | "minBuy" | "name";
type TrimBasisFilter = "all" | "same" | YieldTrimSpec;

interface YieldColumn {
  readonly key: YieldSortKey;
  readonly label: string;
  readonly defaultDir: SortDirection;
}

interface YieldSort {
  readonly key: YieldSortKey;
  readonly direction: SortDirection;
}

const COLUMNS: readonly YieldColumn[] = [
  { key: "name", label: "Cut", defaultDir: "ascending" },
  { key: "minBuy", label: "Min Buy (Target)", defaultDir: "ascending" },
  { key: "yield", label: "Usable Yield", defaultDir: "descending" },
  { key: "trim", label: "Fat Trim", defaultDir: "descending" },
  { key: "bone", label: "Bone / Frame", defaultDir: "descending" },
];

const TRIM_SPEC_OPTIONS: readonly YieldTrimSpec[] = [
  "usda-lean-only",
  "usda-lean-and-fat",
  "modeled-retail-trim",
  "dressed-fish",
];

const COLLATOR = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

interface ComputedYieldRow {
  readonly entry: CutAtlasEntry;
  readonly ref: FabricationYieldReference;
  readonly minBuyG: number | null;
  readonly costPerUsableKg: number | null;
}

function buildRow(entry: CutAtlasEntry, portions: number, portionG: number, purchasePricePerKg: number | null): ComputedYieldRow {
  const ref = fabricationYieldForCut(entry.cut);
  const planned = planYieldBatch(ref, portions, portionG);
  const econ = planned ? batchEconomics(planned, portionG, purchasePricePerKg, null) : null;
  return { entry, ref, minBuyG: planned ? planned.purchasedG : null, costPerUsableKg: econ ? econ.costPerUsableKg : null };
}

function compareYieldValues(a: ComputedYieldRow, b: ComputedYieldRow, key: YieldSortKey): number {
  switch (key) {
    case "name": return COLLATOR.compare(a.entry.cut.name, b.entry.cut.name);
    case "yield": return a.ref.usableYieldPct - b.ref.usableYieldPct;
    case "trim": return a.ref.trimFatPct - b.ref.trimFatPct;
    case "bone": return a.ref.boneWastePct - b.ref.boneWastePct;
    case "minBuy": return (a.minBuyG ?? 0) - (b.minBuyG ?? 0);
  }
}

function sortYieldRows(rows: readonly ComputedYieldRow[], key: YieldSortKey, direction: SortDirection): readonly ComputedYieldRow[] {
  const factor = direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "minBuy" && (a.minBuyG === null) !== (b.minBuyG === null)) return a.minBuyG === null ? 1 : -1;
    const ordered = compareYieldValues(a, b, key) * factor;
    return ordered !== 0 ? ordered : a.entry.primalOrder - b.entry.primalOrder;
  });
}

function MiniYieldBar({ refRow }: { readonly refRow: FabricationYieldReference }): JSX.Element {
  return (
    <span className="bt-yield-mini-bar" aria-hidden="true">
      <span data-color="usable" style={{ width: `${refRow.usableYieldPct}%` }} />
      <span data-color="trim" style={{ width: `${refRow.trimFatPct}%` }} />
      <span data-color="bone" style={{ width: `${refRow.boneWastePct}%` }} />
      <span data-color="other" style={{ width: `${refRow.otherLossPct}%` }} />
    </span>
  );
}

function LabeledYieldCell({ label, value }: { readonly label: string; readonly value: string }): JSX.Element {
  return (
    <td className="bt-num whitespace-nowrap">
      <span className="bt-yield__cell-label" aria-hidden="true">{label}</span>
      <span>{value}</span>
    </td>
  );
}

function YieldTableRow(p: {
  readonly row: ComputedYieldRow;
  readonly activeEntry: CutAtlasEntry;
  readonly activeSpec: YieldTrimSpec;
  readonly showSpecies: boolean;
  readonly showPriceCol: boolean;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const unit = useButcherUnit();
  const { row, activeEntry } = p;
  const active = row.entry.cut.id === activeEntry.cut.id;
  const sameSpec = row.ref.trimSpec === p.activeSpec;
  const yieldDelta = Math.round((row.ref.usableYieldPct - activeEntry.usableYieldPct) * 10) / 10;
  const tone = Math.abs(yieldDelta) < 0.05 ? "neutral" : yieldDelta > 0 ? "pos" : "neg";

  return (
    <tr aria-current={active ? "true" : undefined} className={active ? "bt-atlas-row is-active" : "bt-atlas-row"}>
      <th scope="row" className="bt-atlas-sticky-col">
        <button type="button" className="bt-atlas-cut-btn" aria-pressed={active} onClick={() => p.onSelectCut(row.entry.cut.speciesId, row.entry.cut.id)}>
          <span className="font-medium text-white">{row.entry.cut.name}</span>
          <span className="bt-yield__cut-meta">{p.showSpecies ? row.entry.speciesName : row.entry.cut.primalName}</span>
        </button>
      </th>
      <LabeledYieldCell label="Min Buy (Target)" value={row.minBuyG === null ? "—" : formatButcherWeight(row.minBuyG, unit, true)} />
      <td className="bt-num">
        <span className="bt-yield__cell-label" aria-hidden="true">Usable Yield</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span>{row.ref.usableYieldPct.toFixed(1)}%</span>
          <span className="bt-yield__spec-badge" data-same-spec={sameSpec} title={YIELD_TRIM_SPEC_LABELS[row.ref.trimSpec]}>{YIELD_TRIM_SPEC_SHORT[row.ref.trimSpec]}</span>
          {!active ? <span className="bt-delta-chip" data-tone={tone}>{formatSigned(yieldDelta, 1, " pts")}</span> : null}
        </div>
        <MiniYieldBar refRow={row.ref} />
      </td>
      <LabeledYieldCell label="Fat Trim" value={`${row.ref.trimFatPct.toFixed(1)}%`} />
      <LabeledYieldCell label="Bone / Frame" value={`${row.ref.boneWastePct.toFixed(1)}%`} />
      {p.showPriceCol ? <LabeledYieldCell label={`Cost / Usable ${unit}`} value={row.costPerUsableKg === null ? "—" : USD.format(butcherRate(row.costPerUsableKg, unit) ?? 0)} /> : null}
    </tr>
  );
}

function YieldCompareHeader(p: {
  readonly cutName: string;
  readonly usableYieldPct: number;
  readonly activeSpec: YieldTrimSpec;
  readonly speciesName: string;
  readonly portions: number;
  readonly portionG: number;
  readonly hasPlan: boolean;
  readonly purchasePricePerKg: number | null;
  readonly scope: "species" | "all";
  readonly trimFilter: TrimBasisFilter;
  readonly onScope: (s: "species" | "all") => void;
  readonly onTrimFilter: (f: TrimBasisFilter) => void;
}): JSX.Element {
  const unit = useButcherUnit();
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3>Compare Yield &amp; Purchase Weight Across Cuts</h3>
          <p className="bt-yield__context">
            Baseline: {p.cutName} ({p.usableYieldPct.toFixed(1)}% · {YIELD_TRIM_SPEC_SHORT[p.activeSpec]}). USDA lean-only rows strip separable fat as refuse; lean + fat rows retain retail fat.
          </p>
          <p className="bt-yield__context">
            {p.hasPlan ? `Purchase forecast for ${p.portions} × ${formatButcherPortion(p.portionG, unit)} from Plan portions.` : "Enter a valid target in Plan portions to compare purchase weights."}
            {p.purchasePricePerKg === null || !p.hasPlan ? null : ` Applies ${USD.format(butcherRate(p.purchasePricePerKg, unit) ?? 0)}/${unit} to every cut.`}
          </p>
        </div>
        <div className="bt-seg" role="group" aria-label="Yield comparison scope">
          <button type="button" className="bt-btn" aria-pressed={p.scope === "species"} onClick={() => p.onScope("species")}>{p.speciesName} cuts</button>
          <button type="button" className="bt-btn" aria-pressed={p.scope === "all"} onClick={() => p.onScope("all")}>All 52 cuts</button>
        </div>
      </div>
      <div className="bt-seg" role="group" aria-label="Filter yield comparison by trim basis">
        <button type="button" className="bt-btn text-[11px]" aria-pressed={p.trimFilter === "all"} onClick={() => p.onTrimFilter("all")}>All trim bases</button>
        <button type="button" className="bt-btn text-[11px]" aria-pressed={p.trimFilter === "same"} onClick={() => p.onTrimFilter("same")}>
          Same basis ({YIELD_TRIM_SPEC_SHORT[p.activeSpec]})
        </button>
        {TRIM_SPEC_OPTIONS.map((spec) => (
          <button key={spec} type="button" className="bt-btn text-[11px]" aria-pressed={p.trimFilter === spec} onClick={() => p.onTrimFilter(spec)}>
            {YIELD_TRIM_SPEC_SHORT[spec]}
          </button>
        ))}
      </div>
    </div>
  );
}

function MobileYieldSort({ sort, onSort }: { readonly sort: YieldSort; readonly onSort: (col: YieldColumn) => void }): JSX.Element {
  const activeCol = COLUMNS.find((col) => col.key === sort.key);
  return (
    <div className="bt-yield__mobile-sort">
      <label className="bt-yield__field">
        <span>Sort by</span>
        <select value={sort.key} onChange={(event) => { const next = COLUMNS.find((col) => col.key === event.target.value); if (next) onSort(next); }}>
          {COLUMNS.map((col) => <option key={col.key} value={col.key}>{col.label}</option>)}
        </select>
      </label>
      {activeCol ? (
        <button type="button" className="bt-btn" onClick={() => onSort(activeCol)}>
          {sort.direction === "ascending" ? "Ascending ↑" : "Descending ↓"}
        </button>
      ) : null}
    </div>
  );
}

function YieldComparisonTable(p: {
  readonly rows: readonly ComputedYieldRow[];
  readonly sort: YieldSort;
  readonly activeEntry: CutAtlasEntry;
  readonly activeSpec: YieldTrimSpec;
  readonly showSpecies: boolean;
  readonly showPriceCol: boolean;
  readonly onSort: (col: YieldColumn) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const unit = useButcherUnit();
  const captionId = useId();
  const sortHintId = useId();
  return (
    <>
      <MobileYieldSort sort={p.sort} onSort={p.onSort} />
      <span id={sortHintId} className="sr-only">Sortable</span>
      <div tabIndex={0} role="region" aria-labelledby={captionId} className="bt-atlas-scroll bt-yield__table-wrap mt-3">
        <table className="bt-table bt-atlas-table bt-yield__table">
          <caption id={captionId} className="sr-only">Sortable fabrication yield comparison across {p.rows.length} cuts</caption>
          <thead>
            <tr>
              {COLUMNS.map((col, idx) => (
                <th key={col.key} scope="col" aria-sort={p.sort.key === col.key ? p.sort.direction : undefined} className={idx === 0 ? "bt-atlas-sticky-col bt-th-sortable" : "bt-th-sortable"}>
                  <button type="button" aria-describedby={sortHintId} onClick={() => p.onSort(col)}>
                    <span>{col.label}</span><span className="bt-sort-icon" aria-hidden="true" />
                  </button>
                </th>
              ))}
              {p.showPriceCol ? <th scope="col">Cost / Usable {unit}</th> : null}
            </tr>
          </thead>
          <tbody>
            {p.rows.length === 0 ? (
              <tr><td colSpan={p.showPriceCol ? 6 : 5} className="py-4 text-xs text-white/60">No cuts in this scope match the selected trim basis. Switch to All 52 cuts or All trim bases.</td></tr>
            ) : p.rows.map((row) => (
              <YieldTableRow key={row.entry.cut.id} row={row} activeEntry={p.activeEntry} activeSpec={p.activeSpec} showSpecies={p.showSpecies} showPriceCol={p.showPriceCol} onSelectCut={p.onSelectCut} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function YieldComparisonSection(p: {
  readonly cut: AnatomicalCut;
  readonly portions: number;
  readonly portionG: number;
  readonly purchasePricePerKg: number | null;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const [scope, setScope] = useState<"species" | "all">("species");
  const [trimFilter, setTrimFilter] = useState<TrimBasisFilter>("all");
  const [sort, setSort] = useState<YieldSort>({ key: "yield", direction: "descending" });

  const activeEntry = getAtlasEntry(p.cut.id);
  const activeRef = fabricationYieldForCut(p.cut);
  const targetSpec = trimFilter === "all" ? null : trimFilter === "same" ? activeRef.trimSpec : trimFilter;
  const pool = scope === "all" ? CUT_ATLAS : CUT_ATLAS.filter((e) => e.cut.speciesId === p.cut.speciesId);
  const built = pool.map((e) => buildRow(e, p.portions, p.portionG, p.purchasePricePerKg));
  const filtered = targetSpec === null ? built : built.filter((r) => r.ref.trimSpec === targetSpec);
  const rows = sortYieldRows(filtered, sort.key, sort.direction);

  const sortColumn = (col: YieldColumn): void => {
    setSort((curr) => ({ key: col.key, direction: curr.key === col.key ? (curr.direction === "ascending" ? "descending" : "ascending") : col.defaultDir }));
  };

  return (
    <section className="bt-yield__compare" aria-label="Yield comparison across cuts">
      <YieldCompareHeader cutName={p.cut.name} usableYieldPct={activeEntry.usableYieldPct} activeSpec={activeRef.trimSpec} speciesName={activeEntry.speciesName} portions={p.portions} portionG={p.portionG} hasPlan={built.some((row) => row.minBuyG !== null)} purchasePricePerKg={p.purchasePricePerKg} scope={scope} trimFilter={trimFilter} onScope={setScope} onTrimFilter={setTrimFilter} />
      <YieldComparisonTable rows={rows} sort={sort} activeEntry={activeEntry} activeSpec={activeRef.trimSpec} showSpecies={scope === "all"} showPriceCol={p.purchasePricePerKg !== null} onSort={sortColumn} onSelectCut={p.onSelectCut} />
    </section>
  );
}
