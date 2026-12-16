"use client";

import { computeCutDelta, formatSigned, getAtlasEntry, type CutAtlasEntry } from "@/lib/butcher/science/cutAtlas";
import { strategyLabel } from "@/lib/butcher/science/meatPhysics";
import type { JSX } from "react";

/**
 * Shared zoom/focus control pill and live anatomical hover-delta readout for
 * both the 3D WebGL carcass stage and the 2D SVG anatomical map.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/StageContextOverlay.tsx
 */

export interface StageZoomControlsProps {
  readonly zoom: number;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly focusCut: boolean;
  readonly canReset: boolean;
  readonly cutName: string;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onToggleFocusCut: () => void;
  readonly onResetView: () => void;
}

export function StageZoomControls(p: StageZoomControlsProps): JSX.Element {
  return (
    <div className="bt-stage-zoom" role="group" aria-label="Stage zoom and focus controls">
      <button
        type="button"
        className="bt-btn"
        disabled={p.zoom <= p.minZoom + 0.01}
        aria-label="Zoom out stage"
        onClick={p.onZoomOut}
      >
        −
      </button>
      <span className="bt-num px-1.5 text-[11px] text-white/80" data-testid="bt-stage-zoom-readout">
        {p.zoom.toFixed(2).replace(/\.?0+$/, "")}×
      </span>
      <button
        type="button"
        className="bt-btn"
        disabled={p.zoom >= p.maxZoom - 0.01}
        aria-label="Zoom in stage"
        onClick={p.onZoomIn}
      >
        +
      </button>
      <button
        type="button"
        className="bt-btn"
        aria-pressed={p.focusCut}
        onClick={p.onToggleFocusCut}
        title={`Center and zoom onto ${p.cutName}`}
      >
        Focus Cut
      </button>
      {p.canReset ? (
        <button type="button" className="bt-btn" onClick={p.onResetView}>
          Reset View
        </button>
      ) : null}
    </div>
  );
}

function DeltaPill({ label, value, tone }: {
  readonly label: string;
  readonly value: string;
  readonly tone: "pos" | "neg" | "neutral";
}): JSX.Element {
  return (
    <span className="bt-delta-chip bt-num" data-tone={tone}>
      <span className="text-white/55">{label}</span> {value}
    </span>
  );
}

function toneForNumber(n: number): "pos" | "neg" | "neutral" {
  if (Math.abs(n) < 1e-6) return "neutral";
  return n > 0 ? "pos" : "neg";
}

function HoveredCutReadout({ hovered, active }: { readonly hovered: CutAtlasEntry; readonly active: CutAtlasEntry }): JSX.Element {
  const delta = computeCutDelta(hovered, active);
  return (
    <div className="bt-stage-inspector" data-mode="compare">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[11px] uppercase tracking-wider text-sky-300">Inspecting</span>
        <strong className="text-xs text-white">{hovered.cut.name}</strong>
        <span className="text-xs text-white/50">({hovered.cut.primalName}) vs {active.cut.name}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <DeltaPill label="Δ Total fat" value={formatSigned(delta.fatDeltaG, 1, " g")} tone={toneForNumber(delta.fatDeltaG)} />
        <DeltaPill label="Δ Col" value={formatSigned(delta.collagenDeltaG, 2, " g")} tone={toneForNumber(delta.collagenDeltaG)} />
        <DeltaPill label="Δ Yield" value={formatSigned(delta.yieldDeltaPct, 1, " pts")} tone={toneForNumber(delta.yieldDeltaPct)} />
        <DeltaPill label="Δ Core" value={formatSigned(delta.coreTempDeltaC, 0, " °C")} tone={toneForNumber(delta.coreTempDeltaC)} />
        <span className="text-[11px] text-amber-200/85">Click cut to select</span>
      </div>
    </div>
  );
}

function ActiveCutReadout({ active }: { readonly active: CutAtlasEntry }): JSX.Element {
  return (
    <div className="bt-stage-inspector" data-mode="active">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="text-[11px] uppercase tracking-wider text-amber-200/85">Focused Context</span>
        <strong className="text-white">{active.cut.name}</strong>
        <span className="text-white/55">· {active.cut.primalName}</span>
      </div>
      <div className="bt-num flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/75">
        <span>Yield {active.usableYieldPct.toFixed(1)}%</span>
        <span>Total fat #{active.fatRank}/52</span>
        <span>Col #{active.collagenRank}/52</span>
        <span className="text-emerald-200">{strategyLabel(active.primaryMethod)} · {active.idealCoreC} °C</span>
      </div>
    </div>
  );
}

/**
 * The active cut's readout always holds the slot's height and the hovered
 * cut's draws over it. A height that followed the hover would move the page
 * under the pointer: cuts flickered and button presses were lost.
 */
export function StageLiveInspector({
  selectedCutId,
  hoveredCutId,
}: {
  readonly selectedCutId: string;
  readonly hoveredCutId: string | null;
}): JSX.Element {
  const active = getAtlasEntry(selectedCutId);
  const hovered = hoveredCutId && hoveredCutId !== selectedCutId ? getAtlasEntry(hoveredCutId) : null;

  return (
    <div className="bt-stage-inspector-slot" data-mode={hovered ? "compare" : "active"} data-testid="bt-stage-inspector">
      <ActiveCutReadout active={active} />
      {hovered ? <HoveredCutReadout hovered={hovered} active={active} /> : null}
    </div>
  );
}
