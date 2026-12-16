"use client";

import { useMemo, useRef, useState, type Dispatch, type JSX, type MouseEvent, type PointerEvent, type SetStateAction } from "react";
import { SPECIES_LIST } from "@/data/butcher/cutsCatalogue";
import {
  computeCutDelta,
  CUT_ATLAS,
  CUT_QUADRANTS,
  formatSigned,
  getAtlasEntry,
  QUADRANT_COLLAGEN_THRESHOLD_G,
  QUADRANT_FAT_THRESHOLD_G,
  type CutAtlasEntry,
  type CutQuadrantId,
} from "@/lib/butcher/science/cutAtlas";
import { FAT_CLASS_COLOR } from "@/lib/butcher/science/fatClass";
import { strategyLabel } from "@/lib/butcher/science/meatPhysics";
import type { AnatomicalCut, SpeciesId } from "@/lib/butcher/types";
import {
  computeMatrixLabelBox,
  layoutMatrixNodes,
  MATRIX_INNER_H,
  MATRIX_INNER_W,
  MATRIX_MAX_X,
  MATRIX_MAX_Y,
  MATRIX_PLOT,
  matrixViewBox,
  projectMatrixAnchor,
  quadrantFocusCenter,
  SPECIES_STROKE,
  type PlottedMatrixNode,
} from "./matrixLayout";

/**
 * Biophysical Fat × Collagen × Usable Yield scatter landscape with species
 * ring legend, deterministic cluster de-collision, and edge-clamped callouts.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/CutBiophysicalMap.tsx
 */

const QUADRANT_IDS: readonly CutQuadrantId[] = [
  "low-fat-low-collagen", "high-fat-low-collagen", "low-fat-high-collagen", "high-fat-high-collagen",
];

function cutIdFromMatrixTarget(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest("[data-matrix-cut]")?.getAttribute("data-matrix-cut") ?? null;
}

function MatrixToolbar(p: {
  readonly scope: "species" | "all";
  readonly zoom: number;
  readonly activeQuadrant: CutQuadrantId | null;
  readonly onScope: (s: "species" | "all") => void;
  readonly onZoomQuadrant: (q: CutQuadrantId) => void;
  readonly onFocusActive: () => void;
  readonly onStepZoom: (delta: number) => void;
  readonly onReset: () => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="bt-seg" role="group" aria-label="Biophysical map scope">
        <button type="button" className="bt-btn" aria-pressed={p.scope === "species"} onClick={() => p.onScope("species")}>Current species</button>
        <button type="button" className="bt-btn" aria-pressed={p.scope === "all"} onClick={() => p.onScope("all")}>All 52 cuts (5 species)</button>
      </div>
      <div className="bt-seg" role="group" aria-label="Biophysical map zoom presets">
        <button type="button" className="bt-btn" aria-pressed={p.zoom <= 1.01 && p.activeQuadrant === null} onClick={p.onReset}>Full Map</button>
        {QUADRANT_IDS.map((qid) => (
          <button key={qid} type="button" className="bt-btn" aria-pressed={p.activeQuadrant === qid} onClick={() => p.onZoomQuadrant(qid)}>{CUT_QUADRANTS[qid].label}</button>
        ))}
        <button type="button" className="bt-btn" onClick={p.onFocusActive}>Focus Active</button>
        <button type="button" className="bt-btn" aria-label="Zoom out matrix" disabled={p.zoom <= 1.01} onClick={() => p.onStepZoom(-0.45)}>−</button>
        <button type="button" className="bt-btn" aria-label="Zoom in matrix" disabled={p.zoom >= 3.15} onClick={() => p.onStepZoom(0.45)}>+</button>
      </div>
    </div>
  );
}

function MatrixSpeciesLegend(p: {
  readonly showSpecies: boolean;
  readonly focusSpecies: SpeciesId | "all";
  readonly onToggleSpecies: (id: SpeciesId) => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65" aria-label="Biophysical matrix legend">
      {p.showSpecies ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Highlight species on matrix">
          <span className="bt-label mr-1">Ring = species:</span>
          {SPECIES_LIST.map((sp) => (
            <button key={sp.id} type="button" className="bt-btn inline-flex items-center gap-1.5 text-[11px]" aria-pressed={p.focusSpecies === sp.id} onClick={() => p.onToggleSpecies(sp.id)}>
              <span className="h-2.5 w-2.5 rounded-full border-2 bg-transparent" style={{ borderColor: SPECIES_STROKE[sp.id] }} aria-hidden="true" />
              {sp.name}
            </button>
          ))}
        </div>
      ) : (
        <span>Fill = USDA fat class · Ring = active/pinned state</span>
      )}
      <span className="text-white/55">Fill = fat class · Size = usable yield %</span>
    </div>
  );
}

function MatrixAxesAndQuadrants(): JSX.Element {
  const splitX = MATRIX_PLOT.padL + (QUADRANT_FAT_THRESHOLD_G / MATRIX_MAX_X) * MATRIX_INNER_W;
  const splitY = MATRIX_PLOT.padT + MATRIX_INNER_H - (QUADRANT_COLLAGEN_THRESHOLD_G / MATRIX_MAX_Y) * MATRIX_INNER_H;
  return (
    <g pointerEvents="none">
      <rect x={MATRIX_PLOT.padL} y={MATRIX_PLOT.padT} width={MATRIX_INNER_W} height={MATRIX_INNER_H} rx={6} fill="rgba(10, 10, 14, 0.55)" stroke="rgba(255,255,255,0.14)" />
      <line x1={splitX} y1={MATRIX_PLOT.padT} x2={splitX} y2={MATRIX_PLOT.h - MATRIX_PLOT.padB} stroke="rgba(251, 191, 36, 0.32)" strokeDasharray="4 4" />
      <line x1={MATRIX_PLOT.padL} y1={splitY} x2={MATRIX_PLOT.w - MATRIX_PLOT.padR} y2={splitY} stroke="rgba(192, 132, 252, 0.34)" strokeDasharray="4 4" />
      <text x={MATRIX_PLOT.padL + 8} y={MATRIX_PLOT.padT + 14} fill="rgba(255,255,255,0.62)" fontSize={9.5}>{CUT_QUADRANTS["low-fat-high-collagen"].label}</text>
      <text x={MATRIX_PLOT.w - MATRIX_PLOT.padR - 8} y={MATRIX_PLOT.padT + 14} textAnchor="end" fill="rgba(255,255,255,0.62)" fontSize={9.5}>{CUT_QUADRANTS["high-fat-high-collagen"].label}</text>
      <text x={MATRIX_PLOT.padL + 8} y={MATRIX_PLOT.h - MATRIX_PLOT.padB - 8} fill="rgba(255,255,255,0.62)" fontSize={9.5}>{CUT_QUADRANTS["low-fat-low-collagen"].label}</text>
      <text x={MATRIX_PLOT.w - MATRIX_PLOT.padR - 8} y={MATRIX_PLOT.h - MATRIX_PLOT.padB - 8} textAnchor="end" fill="rgba(255,255,255,0.62)" fontSize={9.5}>{CUT_QUADRANTS["high-fat-low-collagen"].label}</text>
      <text x={MATRIX_PLOT.padL + MATRIX_INNER_W / 2} y={MATRIX_PLOT.h - 10} textAnchor="middle" fill="rgba(255,255,255,0.62)" fontSize={10}>
        USDA total fat (0–{MATRIX_MAX_X} g per 100 g raw, split at {QUADRANT_FAT_THRESHOLD_G} g)
      </text>
      <text x={15} y={MATRIX_PLOT.padT + MATRIX_INNER_H / 2} textAnchor="middle" fill="rgba(255,255,255,0.62)" fontSize={10} transform={`rotate(-90 15 ${MATRIX_PLOT.padT + MATRIX_INNER_H / 2})`}>
        Collagen (0–{MATRIX_MAX_Y} g per 100 g raw, split at {QUADRANT_COLLAGEN_THRESHOLD_G} g)
      </text>
    </g>
  );
}

function MatrixCalloutTag({ node, label, accent }: { readonly node: PlottedMatrixNode; readonly label: string; readonly accent: string }): JSX.Element {
  const box = computeMatrixLabelBox(node, label);
  return (
    <g pointerEvents="none" transform={`translate(${box.cx}, ${box.cy})`}>
      <rect x={-box.width / 2} y={-8.5} width={box.width} height={17} rx={4.5} fill="rgba(12, 12, 16, 0.9)" stroke={accent} strokeWidth={1.1} />
      <text x={0} y={3} textAnchor="middle" fill="#f8fafc" fontSize={9.2} fontWeight={600}>{label}</text>
    </g>
  );
}

function MatrixNodeLayer(p: {
  readonly entries: readonly CutAtlasEntry[];
  readonly layout: ReadonlyMap<string, PlottedMatrixNode>;
  readonly activeEntry: CutAtlasEntry;
  readonly hoveredEntry: CutAtlasEntry | null;
  readonly comparePins: readonly string[];
  readonly allSpecies: boolean;
  readonly focusSpecies: SpeciesId | "all";
}): JSX.Element {
  const activeNode = p.layout.get(p.activeEntry.cut.id) ?? { id: p.activeEntry.cut.id, ...projectMatrixAnchor(p.activeEntry), trueX: 0, trueY: 0, displaced: false };
  const hoverNode = p.hoveredEntry && p.hoveredEntry.cut.id !== p.activeEntry.cut.id ? p.layout.get(p.hoveredEntry.cut.id) ?? null : null;
  const rank = (e: CutAtlasEntry): number => (e.cut.id === p.activeEntry.cut.id ? 3 : e.cut.id === p.hoveredEntry?.cut.id ? 2 : p.comparePins.includes(e.cut.id) ? 1 : 0);
  const ordered = [...p.entries].sort((a, b) => rank(a) - rank(b));
  const labeled = ordered.filter((e) => rank(e) > 0);

  return (
    <g>
      <line x1={activeNode.trueX || activeNode.x} y1={MATRIX_PLOT.padT} x2={activeNode.trueX || activeNode.x} y2={MATRIX_PLOT.h - MATRIX_PLOT.padB} stroke="rgba(251, 191, 36, 0.2)" pointerEvents="none" />
      <line x1={MATRIX_PLOT.padL} y1={activeNode.trueY || activeNode.y} x2={MATRIX_PLOT.w - MATRIX_PLOT.padR} y2={activeNode.trueY || activeNode.y} stroke="rgba(251, 191, 36, 0.2)" pointerEvents="none" />
      {hoverNode ? <line x1={activeNode.x} y1={activeNode.y} x2={hoverNode.x} y2={hoverNode.y} stroke="#38bdf8" strokeWidth={1.6} strokeDasharray="4 3" pointerEvents="none" /> : null}
      {ordered.map((entry) => {
        const pt = p.layout.get(entry.cut.id);
        if (!pt) return null;
        const rLevel = rank(entry);
        const dimmed = p.allSpecies && p.focusSpecies !== "all" && entry.cut.speciesId !== p.focusSpecies && rLevel === 0;
        const stroke = rLevel === 3 ? "#fbbf24" : rLevel === 2 ? "#38bdf8" : rLevel === 1 ? "#34d399" : p.allSpecies ? SPECIES_STROKE[entry.cut.speciesId] : "rgba(255,255,255,0.45)";
        return (
          <g key={entry.cut.id} data-matrix-cut={entry.cut.id} style={{ cursor: "pointer" }}>
            {pt.displaced ? <line x1={pt.trueX} y1={pt.trueY} x2={pt.x} y2={pt.y} stroke="rgba(255,255,255,0.32)" strokeWidth={0.85} pointerEvents="none" /> : null}
            <circle cx={pt.x} cy={pt.y} r={rLevel === 3 ? pt.r + 2.4 : rLevel === 2 ? pt.r + 1.5 : pt.r} fill={FAT_CLASS_COLOR[entry.cut.fatClass]} fillOpacity={dimmed ? 0.18 : rLevel >= 2 ? 0.94 : 0.72} stroke={stroke} strokeOpacity={dimmed ? 0.28 : 1} strokeWidth={rLevel === 3 ? 2.5 : rLevel >= 1 ? 2 : 1.25}>
              <title>{`${entry.cut.name} (${entry.speciesName} · ${entry.cut.primalName}) — ${entry.fatG.toFixed(1)} g fat · ${entry.collagenG.toFixed(2)} g col · ${entry.usableYieldPct.toFixed(1)}% yield`}</title>
            </circle>
          </g>
        );
      })}
      {labeled.map((entry) => {
        const pt = p.layout.get(entry.cut.id);
        if (!pt) return null;
        const accent = entry.cut.id === p.activeEntry.cut.id ? "#fbbf24" : entry.cut.id === p.hoveredEntry?.cut.id ? "#38bdf8" : "#34d399";
        return <MatrixCalloutTag key={`lbl-${entry.cut.id}`} node={pt} label={entry.cut.name} accent={accent} />;
      })}
    </g>
  );
}

function useMatrixPointerHandlers(p: {
  readonly activeCutId: string;
  readonly hoveredCutId: string | null;
  readonly zoom: number;
  readonly setZoom: Dispatch<SetStateAction<number>>;
  readonly setQuadrant: Dispatch<SetStateAction<CutQuadrantId | null>>;
  readonly setCenter: Dispatch<SetStateAction<{ readonly x: number; readonly y: number }>>;
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): {
  readonly onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerLeave: () => void;
  readonly onDoubleClick: (e: MouseEvent<HTMLDivElement>) => void;
} {
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, movedPx: 0 });
  return {
    onPointerDown: (e): void => { dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, movedPx: 0 }; },
    onPointerMove: (e): void => {
      if (!dragRef.current.active) { const id = cutIdFromMatrixTarget(e.target); if (id !== p.hoveredCutId) p.onHoverCut(id); return; }
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, movedPx: dragRef.current.movedPx + Math.hypot(dx, dy) };
      if (p.zoom > 1.01 && dragRef.current.movedPx >= 4) {
        const rect = e.currentTarget.getBoundingClientRect();
        p.setCenter((c) => ({ x: c.x - (dx * (MATRIX_PLOT.w / p.zoom)) / Math.max(1, rect.width), y: c.y - (dy * (MATRIX_PLOT.h / p.zoom)) / Math.max(1, rect.height) }));
      }
    },
    onPointerUp: (e): void => {
      const clicked = dragRef.current.active && dragRef.current.movedPx < 6 ? cutIdFromMatrixTarget(e.target) : null;
      dragRef.current.active = false;
      if (clicked) { const picked = getAtlasEntry(clicked); p.onSelectCut(picked.cut.speciesId, picked.cut.id); }
    },
    onPointerLeave: (): void => { dragRef.current.active = false; p.onHoverCut(null); },
    onDoubleClick: (e): void => {
      const picked = getAtlasEntry(cutIdFromMatrixTarget(e.target) ?? p.activeCutId);
      const pt = projectMatrixAnchor(picked);
      p.onSelectCut(picked.cut.speciesId, picked.cut.id);
      p.setQuadrant(null); p.setCenter({ x: pt.x, y: pt.y }); p.setZoom((z) => Math.min(3.2, Math.max(2, z)));
    },
  };
}

function MatrixCutPicker({ entries, active, onSelect }: {
  readonly entries: readonly CutAtlasEntry[];
  readonly active: CutAtlasEntry;
  readonly onSelect: (entry: CutAtlasEntry) => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
      <label className="flex w-full flex-col gap-1 text-xs text-white/75 sm:w-auto">
        Select a cut on the matrix
        <select className="bt-input min-h-11 max-w-full" value={active.cut.id} onChange={(event) => { const entry = entries.find(({ cut }) => cut.id === event.target.value); if (entry) onSelect(entry); }}>
          {entries.map(({ cut, speciesName }) => <option key={cut.id} value={cut.id}>{cut.name} · {speciesName}</option>)}
        </select>
      </label>
      <p className="bt-num pb-1 text-xs text-white/75" aria-live="polite">
        {active.fatG.toFixed(1)} g total fat · {active.collagenG.toFixed(2)} g collagen · {active.usableYieldPct.toFixed(1)}% usable yield
      </p>
    </div>
  );
}

export function CutBiophysicalMap(p: {
  readonly activeCut: AnatomicalCut;
  readonly hoveredCutId: string | null;
  readonly comparePins: readonly string[];
  readonly onHoverCut: (id: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const [scope, setScope] = useState<"species" | "all">("species");
  const [focusSpecies, setFocusSpecies] = useState<SpeciesId | "all">("all");
  const [zoom, setZoom] = useState<number>(1);
  const [quadrant, setQuadrant] = useState<CutQuadrantId | null>(null);
  const [center, setCenter] = useState<{ readonly x: number; readonly y: number }>({ x: MATRIX_PLOT.w / 2, y: MATRIX_PLOT.h / 2 });

  const activeEntry = getAtlasEntry(p.activeCut.id);
  const entries = useMemo(() => (scope === "all" ? CUT_ATLAS : CUT_ATLAS.filter((e) => e.cut.speciesId === p.activeCut.speciesId)), [scope, p.activeCut.speciesId]);
  const layout = useMemo(() => layoutMatrixNodes(entries, zoom), [entries, zoom]);
  const hoveredEntry = p.hoveredCutId ? entries.find((e) => e.cut.id === p.hoveredCutId) ?? null : null;
  const delta = hoveredEntry && hoveredEntry.cut.id !== p.activeCut.id ? computeCutDelta(hoveredEntry, activeEntry) : null;
  const handlers = useMatrixPointerHandlers({ activeCutId: p.activeCut.id, hoveredCutId: p.hoveredCutId, zoom, setZoom, setQuadrant, setCenter, onHoverCut: p.onHoverCut, onSelectCut: p.onSelectCut });
  const selectFromPicker = (entry: CutAtlasEntry): void => {
    p.onHoverCut(null);
    p.onSelectCut(entry.cut.speciesId, entry.cut.id);
    if (zoom > 1.01) { setQuadrant(null); setCenter(projectMatrixAnchor(entry)); }
  };

  return (
    <div className="space-y-3" data-testid="bt-biophysical-map">
      <MatrixToolbar scope={scope} zoom={zoom} activeQuadrant={quadrant} onScope={(s) => { setScope(s); setFocusSpecies("all"); }} onZoomQuadrant={(q) => { setQuadrant(q); setCenter(quadrantFocusCenter(q)); setZoom(1.9); }} onFocusActive={() => { const pt = projectMatrixAnchor(activeEntry); setQuadrant(null); setCenter({ x: pt.x, y: pt.y }); setZoom(2.1); }} onStepZoom={(d) => setZoom((z) => Math.round(Math.min(3.2, Math.max(1, z + d)) * 100) / 100)} onReset={() => { setQuadrant(null); setZoom(1); setCenter({ x: MATRIX_PLOT.w / 2, y: MATRIX_PLOT.h / 2 }); }} />
      <MatrixCutPicker entries={entries} active={activeEntry} onSelect={selectFromPicker} />
      <MatrixSpeciesLegend showSpecies={scope === "all"} focusSpecies={focusSpecies} onToggleSpecies={(id) => setFocusSpecies((curr) => (curr === id ? "all" : id))} />
      <div className="rounded-lg border border-white/10 bg-black/30 p-2" {...handlers}>
        <svg viewBox={matrixViewBox(zoom, center)} className="h-auto w-full select-none" role="img" aria-label="Total fat and collagen by cut">
          <MatrixAxesAndQuadrants />
          <MatrixNodeLayer entries={entries} layout={layout} activeEntry={activeEntry} hoveredEntry={hoveredEntry} comparePins={p.comparePins} allSpecies={scope === "all"} focusSpecies={focusSpecies} />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs">
        {hoveredEntry && delta ? (
          <span className="bt-num text-white/85"><strong className="text-sky-300">{hoveredEntry.cut.name}</strong> ({hoveredEntry.speciesName}) vs {p.activeCut.name} · {formatSigned(delta.fatDeltaG, 1, " g")} total fat · {formatSigned(delta.collagenDeltaG, 2, " g")} col · {formatSigned(delta.yieldDeltaPct, 1, " pts")} yield · {strategyLabel(hoveredEntry.primaryMethod)}</span>
        ) : (
          <span className="text-white/65">Circle size shows usable yield; hairlines link offset cluster markers to exact coordinates. Choose a quadrant to zoom, then drag to pan.</span>
        )}
        <span className="bt-num text-[11px] text-amber-200/80">{entries.length} cuts plotted · {zoom.toFixed(2).replace(/\.?0+$/, "")}×</span>
      </div>
    </div>
  );
}
