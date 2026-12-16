"use client";

import dynamic from "next/dynamic";
import { useState, type JSX, type KeyboardEvent } from "react";
import { getCutsForPrimal } from "@/data/butcher/cutsCatalogue";
import { computeCutDelta, formatSigned, getAtlasEntry } from "@/lib/butcher/science/cutAtlas";
import { sortCutAtlas, type CutSortKey, type SortDirection } from "@/lib/butcher/science/cutAtlasSort";
import { FAT_CLASS_COLOR, FAT_CLASS_LABEL } from "@/lib/butcher/science/fatClass";
import type { AnatomicalCut, SpeciesId, SpeciesSpec } from "@/lib/butcher/types";

/**
 * Three-lens cut explorer below the Breakdown stage:
 *  1. `Anatomical Primals` (with per-primal sorting and live Δ vs active cut)
 *  2. `Biophysical Matrix` (zoomable Fat × Collagen × Yield scatter landscape)
 *  3. `Sortable Cut Atlas` (52-cut multi-column sortable comparison table)
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/PrimalExplorerSection.tsx
 */

const CutBiophysicalMap = dynamic(() => import("./CutBiophysicalMap").then((m) => m.CutBiophysicalMap), {
  loading: () => <p className="text-xs text-white/55">Loading biophysical matrix…</p>,
});
const CutSortableTable = dynamic(() => import("./CutSortableTable").then((m) => m.CutSortableTable), {
  loading: () => <p className="text-xs text-white/55">Loading sortable cut atlas…</p>,
});

type ExplorerLens = "primals" | "matrix" | "atlas";

interface PrimalSortPreset {
  readonly id: string;
  readonly label: string;
  readonly key: CutSortKey;
  readonly dir: SortDirection;
}

const PRIMAL_SORTS: readonly PrimalSortPreset[] = [
  { id: "anatomy", label: "Anatomical", key: "anatomy", dir: "ascending" },
  { id: "fat-desc", label: "Fat ↓", key: "fat", dir: "descending" },
  { id: "col-desc", label: "Collagen ↓", key: "collagen", dir: "descending" },
  { id: "yield-desc", label: "Yield ↓", key: "yield", dir: "descending" },
  { id: "closest", label: "Closest Match", key: "similarity", dir: "ascending" },
];

const NEXT_KEYS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

function moveCutFocus(e: KeyboardEvent<HTMLButtonElement>): void {
  const grid = e.currentTarget.closest("[data-cut-grid]");
  if (!grid) return;
  const pills = Array.from(grid.querySelectorAll<HTMLButtonElement>("button[data-cut-pill]"));
  const here = pills.indexOf(e.currentTarget);
  let next: number | null = null;
  if (e.key === "Home") next = 0;
  else if (e.key === "End") next = pills.length - 1;
  else if (e.key in NEXT_KEYS) next = (here + (NEXT_KEYS[e.key] ?? 0) + pills.length) % pills.length;
  const target = next === null ? undefined : pills[next];
  if (!target) return;
  e.preventDefault();
  target.focus();
}

function CutPillReadout({
  cut,
  activeCutId,
  showDeltas,
}: {
  readonly cut: AnatomicalCut;
  readonly activeCutId: string;
  readonly showDeltas: boolean;
}): JSX.Element {
  const entry = getAtlasEntry(cut.id);
  if (!showDeltas) {
    return (
      <span className="bt-num inline-flex shrink-0 items-center gap-1.5 text-[11px] text-white/55" title={`${FAT_CLASS_LABEL[cut.fatClass]} (USDA fat)`}>
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: FAT_CLASS_COLOR[cut.fatClass] }} aria-hidden="true" />
        {cut.proximate.fatG.toFixed(1)} fat · {cut.proximate.collagenG.toFixed(1)} col · {entry.usableYieldPct.toFixed(0)}%
      </span>
    );
  }
  const delta = computeCutDelta(entry, getAtlasEntry(activeCutId));
  if (delta.isSelf) {
    return <span className="bt-delta-chip bt-num" data-tone="neutral">Baseline</span>;
  }
  return (
    <span className="bt-num inline-flex shrink-0 items-center gap-1 text-[11px]">
      <span className="bt-delta-chip" data-tone={delta.fatDeltaG >= 0 ? "pos" : "neg"}>{formatSigned(delta.fatDeltaG, 1)}f</span>
      <span className="bt-delta-chip" data-tone={delta.collagenDeltaG >= 0 ? "pos" : "neg"}>{formatSigned(delta.collagenDeltaG, 1)}c</span>
      <span className="bt-delta-chip" data-tone={delta.yieldDeltaPct >= 0 ? "pos" : "neg"}>{formatSigned(delta.yieldDeltaPct, 0)}%y</span>
    </span>
  );
}

function CutPill(p: {
  readonly cut: AnatomicalCut;
  readonly activeCutId: string;
  readonly showDeltas: boolean;
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const active = p.activeCutId === p.cut.id;
  return (
    <button
      type="button"
      data-cut-pill
      className="bt-cut-pill flex items-center justify-between gap-2"
      aria-pressed={active}
      onMouseEnter={() => p.onHoverCut(p.cut.id)}
      onMouseLeave={() => p.onHoverCut(null)}
      onFocus={() => p.onHoverCut(p.cut.id)}
      onBlur={() => p.onHoverCut(null)}
      onKeyDown={moveCutFocus}
      onClick={() => p.onSelectCut(p.cut.speciesId, p.cut.id)}
    >
      <span>{p.cut.name}</span>
      <CutPillReadout cut={p.cut} activeCutId={p.activeCutId} showDeltas={p.showDeltas} />
    </button>
  );
}

function PrimalCardsView(p: {
  readonly species: SpeciesSpec;
  readonly activeCut: AnatomicalCut;
  readonly sortPreset: PrimalSortPreset;
  readonly showDeltas: boolean;
  readonly onSortPreset: (next: PrimalSortPreset) => void;
  readonly onToggleDeltas: () => void;
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  return (
    <div className="space-y-3" data-cut-grid>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bt-seg" role="group" aria-label="Sort cuts within primals">
          {PRIMAL_SORTS.map((preset) => (
            <button key={preset.id} type="button" className="bt-btn text-[11px]" aria-pressed={p.sortPreset.id === preset.id} onClick={() => p.onSortPreset(preset)}>
              {preset.label}
            </button>
          ))}
        </div>
        <button type="button" className="bt-btn text-[11px]" aria-pressed={p.showDeltas} onClick={p.onToggleDeltas}>
          Highlight Δ vs {p.activeCut.name}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {p.species.primals.map((primal) => {
          const entries = getCutsForPrimal(p.species.id, primal.id).map((c) => getAtlasEntry(c.id));
          const ordered = sortCutAtlas(entries, p.sortPreset.key, p.sortPreset.dir, p.activeCut.id);
          return (
            <div key={primal.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: primal.colorHex }} aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-white/85">{primal.name}</span>
                </div>
                <span className="bt-num text-[10px] text-white/45">{ordered.length}</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {ordered.map(({ cut }) => (
                  <CutPill key={cut.id} cut={cut} activeCutId={p.activeCut.id} showDeltas={p.showDeltas} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExplorerHeader(p: {
  readonly species: SpeciesSpec;
  readonly lens: ExplorerLens;
  readonly onLens: (next: ExplorerLens) => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="m-0 text-lg">{p.species.name} Primals &amp; Cut Atlas</h2>
        <p className="mt-0.5 text-xs text-white/55">
          {p.species.summary} Switch lenses to sort every cut, highlight differences, or zoom into the biophysical matrix.
        </p>
      </div>
      <div className="bt-seg" role="group" aria-label="Cut explorer view mode">
        <button type="button" className="bt-btn" aria-pressed={p.lens === "primals"} onClick={() => p.onLens("primals")}>Anatomical Primals</button>
        <button type="button" className="bt-btn" aria-pressed={p.lens === "matrix"} onClick={() => p.onLens("matrix")}>Biophysical Matrix</button>
        <button type="button" className="bt-btn" aria-pressed={p.lens === "atlas"} onClick={() => p.onLens("atlas")}>Sortable Cut Atlas</button>
      </div>
    </div>
  );
}

export function PrimalExplorerSection(p: {
  readonly species: SpeciesSpec;
  readonly activeCut: AnatomicalCut;
  readonly hoveredCutId: string | null;
  readonly comparePins: readonly string[];
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onTogglePin: (cutId: string) => void;
}): JSX.Element {
  const [lens, setLens] = useState<ExplorerLens>("primals");
  const [sortPreset, setSortPreset] = useState<PrimalSortPreset>(PRIMAL_SORTS[0] ?? { id: "anatomy", label: "Anatomical", key: "anatomy", dir: "ascending" });
  const [showDeltas, setShowDeltas] = useState<boolean>(false);

  return (
    <section className="bt-card space-y-3" aria-label="Cut explorer and comparison atlas">
      <ExplorerHeader species={p.species} lens={lens} onLens={setLens} />
      {lens === "primals" ? (
        <PrimalCardsView species={p.species} activeCut={p.activeCut} sortPreset={sortPreset} showDeltas={showDeltas} onSortPreset={setSortPreset} onToggleDeltas={() => setShowDeltas((v) => !v)} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} />
      ) : null}
      {lens === "matrix" ? (
        <CutBiophysicalMap activeCut={p.activeCut} hoveredCutId={p.hoveredCutId} comparePins={p.comparePins} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} />
      ) : null}
      {lens === "atlas" ? (
        <CutSortableTable activeCut={p.activeCut} comparePins={p.comparePins} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} onTogglePin={p.onTogglePin} />
      ) : null}
    </section>
  );
}
