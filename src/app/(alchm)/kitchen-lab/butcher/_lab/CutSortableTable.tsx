"use client";

import { useId, useState, type JSX } from "react";
import {
  computeCutDelta,
  CUT_ATLAS,
  formatSigned,
  getAtlasEntry,
  type CutAtlasEntry,
  type CutDelta,
} from "@/lib/butcher/science/cutAtlas";
import {
  filterCutAtlas,
  sortCutAtlas,
  type CutSortKey,
  type SortDirection,
} from "@/lib/butcher/science/cutAtlasSort";
import { FAT_CLASS_COLOR } from "@/lib/butcher/science/fatClass";
import { strategyLabel } from "@/lib/butcher/science/meatPhysics";
import type { AnatomicalCut, CookingStrategy, SpeciesId } from "@/lib/butcher/types";

/**
 * Accessible, responsive, sortable 52-cut atlas table with live signed
 * difference highlighting against the active cut.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/CutSortableTable.tsx
 */

const STRATEGIES: ReadonlyArray<{ readonly id: CookingStrategy | "all"; readonly label: string }> = [
  { id: "all", label: "All strategies" },
  { id: "high-heat-sear", label: "High-Heat Sear" },
  { id: "reverse-sear", label: "Reverse-Sear" },
  { id: "low-and-slow-smoke", label: "Low & Slow Smoke" },
  { id: "collagen-braise", label: "Collagen Braise" },
  { id: "sous-vide", label: "Sous-Vide" },
  { id: "poach-confit", label: "Poach / Confit" },
];

type TableColumnKey = Exclude<CutSortKey, "anatomy" | "portion">;

const COLUMNS: ReadonlyArray<{ readonly key: TableColumnKey; readonly label: string; readonly defaultDir: SortDirection }> = [
  { key: "name", label: "Cut", defaultDir: "ascending" },
  { key: "primal", label: "Primal", defaultDir: "ascending" },
  { key: "fat", label: "Total fat (g)", defaultDir: "descending" },
  { key: "collagen", label: "Collagen (g)", defaultDir: "descending" },
  { key: "protein", label: "Protein (g)", defaultDir: "descending" },
  { key: "yield", label: "Usable Yield", defaultDir: "descending" },
  { key: "coreTemp", label: "Core (°C)", defaultDir: "ascending" },
  { key: "fiber", label: "Fiber length factor (×)", defaultDir: "descending" },
  { key: "similarity", label: "Match distance", defaultDir: "ascending" },
];

function MetricWithDelta({
  text,
  deltaVal,
  digits,
  unit,
  showDelta,
}: {
  readonly text: string;
  readonly deltaVal: number;
  readonly digits: number;
  readonly unit: string;
  readonly showDelta: boolean;
}): JSX.Element {
  const tone = Math.abs(deltaVal) < 1e-6 ? "neutral" : deltaVal > 0 ? "pos" : "neg";
  return (
    <td className="bt-num whitespace-nowrap">
      {text}
      {showDelta ? (
        <span className="bt-delta-chip bt-num ml-1.5" data-tone={tone}>
          {formatSigned(deltaVal, digits, unit)}
        </span>
      ) : null}
    </td>
  );
}

function AtlasFilterToolbar(p: {
  readonly scope: "species" | "all";
  readonly method: CookingStrategy | "all";
  readonly bone: "all" | "bone-in" | "boneless";
  readonly query: string;
  readonly showDeltas: boolean;
  readonly activeCutName: string;
  readonly onScope: (next: "species" | "all") => void;
  readonly onMethod: (next: CookingStrategy | "all") => void;
  readonly onBone: (next: "all" | "bone-in" | "boneless") => void;
  readonly onQuery: (next: string) => void;
  readonly onToggleDeltas: () => void;
}): JSX.Element {
  const searchId = useId();
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bt-seg" role="group" aria-label="Cut atlas scope">
          <button type="button" className="bt-btn" aria-pressed={p.scope === "species"} onClick={() => p.onScope("species")}>Current species</button>
          <button type="button" className="bt-btn" aria-pressed={p.scope === "all"} onClick={() => p.onScope("all")}>All 5 species (52 cuts)</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="bt-btn" aria-pressed={p.showDeltas} onClick={p.onToggleDeltas}>
            Highlight Δ vs {p.activeCutName}
          </button>
          <label htmlFor={searchId} className="sr-only">Search cuts by name, primal, or anatomy</label>
          <input id={searchId} type="search" value={p.query} onChange={(e) => p.onQuery(e.target.value)} placeholder="Filter cuts, primals, muscles…" className="bt-input min-w-[200px] text-xs" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bt-seg" role="group" aria-label="Filter cuts by cooking strategy">
          {STRATEGIES.map((s) => (
            <button key={s.id} type="button" className="bt-btn text-[11px]" aria-pressed={p.method === s.id} onClick={() => p.onMethod(s.id)}>{s.label}</button>
          ))}
        </div>
        <div className="bt-seg" role="group" aria-label="Filter cuts by bone structure">
          {(["all", "bone-in", "boneless"] as const).map((b) => (
            <button key={b} type="button" className="bt-btn text-[11px]" aria-pressed={p.bone === b} onClick={() => p.onBone(b)}>
              {b === "all" ? "Any bone" : b === "bone-in" ? "Bone-in" : "Boneless"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function AtlasMetricCells({
  entry,
  delta,
  showDelta,
}: {
  readonly entry: CutAtlasEntry;
  readonly delta: CutDelta;
  readonly showDelta: boolean;
}): JSX.Element {
  return (
    <>
      <MetricWithDelta text={entry.fatG.toFixed(1)} deltaVal={delta.fatDeltaG} digits={1} unit="" showDelta={showDelta} />
      <MetricWithDelta text={entry.collagenG.toFixed(2)} deltaVal={delta.collagenDeltaG} digits={2} unit="" showDelta={showDelta} />
      <MetricWithDelta text={entry.proteinG.toFixed(1)} deltaVal={delta.proteinDeltaG} digits={1} unit="" showDelta={showDelta} />
      <MetricWithDelta text={`${entry.usableYieldPct.toFixed(1)}%`} deltaVal={delta.yieldDeltaPct} digits={1} unit=" pts" showDelta={showDelta} />
      <MetricWithDelta text={String(entry.idealCoreC)} deltaVal={delta.coreTempDeltaC} digits={0} unit="°" showDelta={showDelta} />
      <MetricWithDelta text={`${entry.fiberLengthFactor.toFixed(2)}×`} deltaVal={delta.fiberLengthFactorDelta} digits={2} unit="×" showDelta={showDelta} />
      <td className="bt-num whitespace-nowrap">{delta.distance.toFixed(2)}</td>
    </>
  );
}

function AtlasDataRow(p: {
  readonly entry: CutAtlasEntry;
  readonly reference: CutAtlasEntry;
  readonly showDeltas: boolean;
  readonly showSpecies: boolean;
  readonly isPinned: boolean;
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onTogglePin: (cutId: string) => void;
}): JSX.Element {
  const delta = computeCutDelta(p.entry, p.reference);
  const active = delta.isSelf;
  const sameSpecies = p.entry.cut.speciesId === p.reference.cut.speciesId;
  return (
    <tr
      aria-current={active ? "true" : undefined}
      className={active ? "bt-atlas-row is-active" : "bt-atlas-row"}
      onMouseEnter={() => { if (sameSpecies) p.onHoverCut(p.entry.cut.id); }}
      onMouseLeave={() => p.onHoverCut(null)}
    >
      <th scope="row" className="bt-atlas-sticky-col">
        <button type="button" className="bt-atlas-cut-btn" aria-pressed={active} onClick={() => p.onSelectCut(p.entry.cut.speciesId, p.entry.cut.id)}>
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: FAT_CLASS_COLOR[p.entry.cut.fatClass] }} aria-hidden="true" />
          <span className="font-medium text-white">{p.entry.cut.name}</span>
          {p.entry.hasBone ? <span className="text-[10px] text-amber-200/75" title="Bone-in">bone</span> : null}
        </button>
      </th>
      <td className="text-xs text-white/65">{p.showSpecies ? `${p.entry.speciesName} · ${p.entry.cut.primalName}` : p.entry.cut.primalName}</td>
      <AtlasMetricCells entry={p.entry} delta={delta} showDelta={p.showDeltas && !active} />
      <td className="whitespace-nowrap text-xs text-emerald-200/90">{strategyLabel(p.entry.primaryMethod)}</td>
      <td>
        <button type="button" className="bt-btn text-[11px]" aria-pressed={p.isPinned} onClick={() => p.onTogglePin(p.entry.cut.id)}>
          {p.isPinned ? "Pinned" : "Pin"}
        </button>
      </td>
    </tr>
  );
}

function AtlasTableHead(p: {
  readonly sortKey: TableColumnKey;
  readonly direction: SortDirection;
  readonly sortHintId: string;
  readonly onSort: (col: (typeof COLUMNS)[number]) => void;
}): JSX.Element {
  return (
    <thead>
      <tr>
        {COLUMNS.map((col, idx) => (
          <th key={col.key} scope="col" aria-sort={p.sortKey === col.key ? p.direction : undefined} className={idx === 0 ? "bt-atlas-sticky-col bt-th-sortable" : "bt-th-sortable"}>
            <button type="button" aria-describedby={p.sortHintId} onClick={() => p.onSort(col)}>
              <span>{col.label}</span>
              <span className="bt-sort-icon" aria-hidden="true" />
            </button>
          </th>
        ))}
        <th scope="col">Method</th>
        <th scope="col">Compare</th>
      </tr>
    </thead>
  );
}

export function CutSortableTable(p: {
  readonly activeCut: AnatomicalCut;
  readonly comparePins: readonly string[];
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onTogglePin: (cutId: string) => void;
}): JSX.Element {
  const captionId = useId();
  const sortHintId = useId();
  const [scope, setScope] = useState<"species" | "all">("all");
  const [method, setMethod] = useState<CookingStrategy | "all">("all");
  const [bone, setBone] = useState<"all" | "bone-in" | "boneless">("all");
  const [query, setQuery] = useState<string>("");
  const [showDeltas, setShowDeltas] = useState<boolean>(true);
  const [sortKey, setSortKey] = useState<TableColumnKey>("similarity");
  const [direction, setDirection] = useState<SortDirection>("ascending");
  const [announcement, setAnnouncement] = useState<string>("");

  const reference = getAtlasEntry(p.activeCut.id);
  const filtered = filterCutAtlas(CUT_ATLAS, { scope, speciesId: p.activeCut.speciesId, method, bone, query });
  const sorted = sortCutAtlas(filtered, sortKey, direction, p.activeCut.id);

  const handleSort = (col: (typeof COLUMNS)[number]): void => {
    const nextDir: SortDirection = sortKey === col.key ? (direction === "ascending" ? "descending" : "ascending") : col.defaultDir;
    setSortKey(col.key); setDirection(nextDir);
    setAnnouncement(`Sorted by ${col.label}, ${nextDir}, ${filtered.length} cuts`);
  };

  return (
    <div className="space-y-3" data-testid="bt-sortable-atlas">
      <AtlasFilterToolbar scope={scope} method={method} bone={bone} query={query} showDeltas={showDeltas} activeCutName={p.activeCut.name} onScope={setScope} onMethod={setMethod} onBone={setBone} onQuery={setQuery} onToggleDeltas={() => setShowDeltas((v) => !v)} />
      <p role="status" className="sr-only">{announcement}</p>
      <span id={sortHintId} className="sr-only">Sortable</span>
      <div tabIndex={0} role="region" aria-labelledby={captionId} className="bt-atlas-scroll">
        <table className="bt-table bt-atlas-table">
          <caption id={captionId} className="sr-only">Sortable butcher cut atlas comparing {sorted.length} cuts against {p.activeCut.name}</caption>
          <AtlasTableHead sortKey={sortKey} direction={direction} sortHintId={sortHintId} onSort={handleSort} />
          <tbody>
            {sorted.map((entry) => (
              <AtlasDataRow key={entry.cut.id} entry={entry} reference={reference} showDeltas={showDeltas} showSpecies={scope === "all"} isPinned={p.comparePins.includes(entry.cut.id)} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} onTogglePin={p.onTogglePin} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-white/65">
        Showing {sorted.length} of {CUT_ATLAS.length} cuts · Composition per 100 g raw · Lower distance means a closer match.
      </p>
    </div>
  );
}
