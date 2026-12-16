"use client";

import { getCutsForSpecies, getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import { colorHexForOverlay } from "@/lib/butcher/stage/overlayLegend";
import { projectLandmarksToSvg } from "@/lib/butcher/stage/skeletonLandmarks";
import { sliceAngleCue } from "@/lib/butcher/stage/sliceAngleCue";
import type { AnatomicalCut, ColorOverlayMode, PrimalSpec, SpeciesId, Vec3Tuple } from "@/lib/butcher/types";
import { StageLiveInspector, StageZoomControls } from "./StageContextOverlay";
import {
  computeZoomedViewBox,
  SVG_MAX_ZOOM,
  SVG_MIN_ZOOM,
  useSvgStageCamera,
  useSvgViewportHandlers,
} from "./svgStageCamera";
import type { ButcherStageProps } from "./stageTypes";
import type { JSX } from "react";

/**
 * Interactive 2D SVG anatomical carcass diagram with direct cut clicking,
 * primal-neighborhood highlighting, pan/zoom viewBox camera, and accessible
 * cut-selection buttons.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/ButcherSvgStage.tsx
 */

export { SVG_MAX_ZOOM, SVG_MIN_ZOOM } from "./svgStageCamera";

function strokeForCutState(isSelected: boolean, isTarget: boolean, isHovered: boolean, isPrimalSibling: boolean): string {
  if (isSelected) return "#fbbf24";
  if (isTarget) return "#34d399";
  if (isHovered) return "#38bdf8";
  if (isPrimalSibling) return "rgba(252, 211, 77, 0.62)";
  return "rgba(255,255,255,0.38)";
}

function explodeOffset2d(explodeVec: Vec3Tuple | null, explodeFactor: number): { readonly dx: number; readonly dy: number } {
  return {
    dx: explodeVec ? Number((explodeVec[0] * 34 * explodeFactor).toFixed(1)) : 0,
    dy: explodeVec ? Number((-explodeVec[1] * 26 * explodeFactor).toFixed(1)) : 0,
  };
}

interface SvgCutShapeProps {
  readonly cut: AnatomicalCut;
  readonly explodeVec: Vec3Tuple | null;
  readonly explodeFactor: number;
  readonly colorMode: ColorOverlayMode;
  readonly isSelected: boolean;
  readonly isHovered: boolean;
  readonly isTarget: boolean;
  readonly isPrimalSibling: boolean;
  readonly showSlicePlane: boolean;
  readonly sliceAngleDeg: number;
  readonly dimmed: boolean;
  readonly contextual: boolean;
}

function SvgCutShape(p: SvgCutShapeProps): JSX.Element {
  const { dx, dy } = explodeOffset2d(p.explodeVec, p.explodeFactor);
  const grainRad = (p.cut.svg2d.grainAngleDeg * Math.PI) / 180;
  const gx = Math.cos(grainRad) * 14;
  const gy = Math.sin(grainRad) * 14;
  const knifeRad = ((p.cut.svg2d.grainAngleDeg + p.sliceAngleDeg) * Math.PI) / 180;
  const kx = Math.cos(knifeRad) * 26;
  const ky = Math.sin(knifeRad) * 26;
  const lx = p.cut.svg2d.labelX;
  const ly = p.cut.svg2d.labelY;
  const baseOpacity = p.isSelected ? 0.94 : p.isHovered ? 0.82 : p.isPrimalSibling ? 0.68 : 0.48;

  return (
    <g
      className="bt-svg-primal"
      data-svg-cut={p.cut.id}
      data-primal-sibling={p.isPrimalSibling || undefined}
      transform={`translate(${dx}, ${dy})`}
      opacity={p.contextual ? 0.35 : undefined}
      pointerEvents={p.contextual ? "none" : undefined}
      style={p.contextual ? undefined : { cursor: "pointer" }}
    >
      <path
        d={p.cut.svg2d.path}
        fill={colorHexForOverlay(p.cut, p.colorMode)}
        fillOpacity={baseOpacity * (p.dimmed ? 0.45 : 1)}
        stroke={strokeForCutState(p.isSelected, p.isTarget, p.isHovered, p.isPrimalSibling)}
        strokeWidth={p.isSelected ? 2.6 : p.isTarget ? 2 : p.isHovered ? 1.9 : p.isPrimalSibling ? 1.4 : 1.05}
        strokeDasharray={p.isPrimalSibling && !p.isSelected && !p.isHovered ? "4 2" : undefined}
      >
        <title>{`${p.cut.name} (${p.cut.primalName}) · ${p.cut.proximate.fatG.toFixed(1)} g fat · ${p.cut.proximate.collagenG.toFixed(2)} g collagen`}</title>
      </path>
      <line x1={lx - gx} y1={ly - gy} x2={lx + gx} y2={ly + gy} stroke="rgba(254, 240, 138, 0.72)" strokeWidth={1.4} strokeDasharray="3 2" pointerEvents="none" />
      {p.showSlicePlane && p.isSelected ? (
        <line x1={lx - kx} y1={ly - ky} x2={lx + kx} y2={ly + ky} stroke={sliceAngleCue(p.sliceAngleDeg).colorHex} strokeWidth={2.8} strokeLinecap="round" pointerEvents="none" />
      ) : null}
    </g>
  );
}

function SvgCalloutTag(p: {
  readonly cut: AnatomicalCut;
  readonly explodeVec: Vec3Tuple | null;
  readonly explodeFactor: number;
  readonly accent: string;
}): JSX.Element {
  const { dx, dy } = explodeOffset2d(p.explodeVec, p.explodeFactor);
  const cx = p.cut.svg2d.labelX + dx;
  const cy = Math.max(18, p.cut.svg2d.labelY + dy - 18);
  const width = Math.max(66, Math.min(184, p.cut.name.length * 6.3 + 16));
  return (
    <g pointerEvents="none" transform={`translate(${cx}, ${cy})`}>
      <rect x={-width / 2} y={-11} width={width} height={18} rx={5} fill="rgba(14, 14, 18, 0.88)" stroke={p.accent} strokeWidth={1.1} />
      <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={9.5} fontWeight={600}>{p.cut.name}</text>
    </g>
  );
}

function SvgSliceAngleBar(p: {
  readonly cutName: string;
  readonly sliceAngleDeg: number;
  readonly onSliceAngleChange: (angleDeg: number) => void;
}): JSX.Element {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2">
      <label htmlFor="bt-svg-slice-angle" className="text-xs text-white/75">2D Knife Angle ({p.cutName}):</label>
      <input id="bt-svg-slice-angle" type="range" min={0} max={90} step={1} value={p.sliceAngleDeg} onChange={(e) => p.onSliceAngleChange(Number(e.target.value))} className="bt-range max-w-[180px]" />
      <span className="bt-num text-xs text-amber-200">{p.sliceAngleDeg}°</span>
    </div>
  );
}

function SvgCutButtonStrip(p: {
  readonly speciesName: string;
  readonly cuts: readonly AnatomicalCut[];
  readonly selectedCutId: string;
  readonly onHoverCut: (cutId: string | null) => void;
  readonly onSelectCut: (cutId: string) => void;
}): JSX.Element {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={`${p.speciesName} anatomical cut buttons`}>
      {p.cuts.map((cut) => (
        <button key={cut.id} type="button" className="bt-cut-pill" aria-pressed={cut.id === p.selectedCutId} onMouseEnter={() => p.onHoverCut(cut.id)} onMouseLeave={() => p.onHoverCut(null)} onClick={() => p.onSelectCut(cut.id)}>
          {cut.name}
        </button>
      ))}
    </div>
  );
}

function SvgSkeletonOverlay({ speciesId }: { readonly speciesId: SpeciesId }): JSX.Element {
  return (
    <g aria-label="Bone landmarks (X-ray)" data-testid="bt-svg-skeleton" pointerEvents="none">
      {projectLandmarksToSvg(speciesId).map((lm) => (
        <line key={lm.id} x1={lm.x1} y1={lm.y1} x2={lm.x2} y2={lm.y2} stroke="#f5eedc" strokeOpacity={0.85} strokeWidth={4} strokeLinecap="round">
          <title>{lm.label}</title>
        </line>
      ))}
    </g>
  );
}

function SvgCarcassDiagram(p: {
  readonly props: ButcherStageProps;
  readonly viewBox: string;
  readonly outlinePath: string;
  readonly speciesName: string;
  readonly cuts: readonly AnatomicalCut[];
  readonly selectedCut: AnatomicalCut | undefined;
  readonly hoveredCut: AnatomicalCut | null;
  readonly primalById: ReadonlyMap<string, PrimalSpec>;
}): JSX.Element {
  return (
    <svg viewBox={p.viewBox} className="h-auto w-full select-none" role="img" aria-label={`${p.speciesName} anatomical primal and sub-primal cut map`}>
      <path d={p.outlinePath} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.22)" strokeWidth={2} />
      {p.cuts.map((cut) => (
        <SvgCutShape
          key={cut.id}
          cut={cut}
          explodeVec={p.primalById.get(cut.primalId)?.explodeVector ?? null}
          explodeFactor={p.props.explodeFactor}
          colorMode={p.props.colorMode}
          isSelected={cut.id === p.props.selectedCutId && p.props.fabrication?.activePlane !== null}
          isHovered={cut.id === p.props.hoveredCutId}
          isTarget={cut.id === p.props.targetCutId || p.props.fabrication?.completedCutIds.includes(cut.id) === true}
          isPrimalSibling={cut.primalId === p.selectedCut?.primalId && cut.id !== p.selectedCut.id}
          showSlicePlane={p.props.showSlicePlane}
          sliceAngleDeg={p.props.sliceAngleDeg}
          dimmed={p.props.showBoneLandmarks}
          contextual={p.props.fabrication !== undefined && !p.props.fabrication.cutIds.includes(cut.id)}
        />
      ))}
      {p.props.showBoneLandmarks ? <SvgSkeletonOverlay speciesId={p.props.speciesId} /> : null}
      {p.selectedCut ? <SvgCalloutTag cut={p.selectedCut} explodeVec={p.primalById.get(p.selectedCut.primalId)?.explodeVector ?? null} explodeFactor={p.props.explodeFactor} accent="#fbbf24" /> : null}
      {p.hoveredCut && p.hoveredCut.id !== p.selectedCut?.id ? <SvgCalloutTag cut={p.hoveredCut} explodeVec={p.primalById.get(p.hoveredCut.primalId)?.explodeVector ?? null} explodeFactor={p.props.explodeFactor} accent="#38bdf8" /> : null}
    </svg>
  );
}

export function ButcherSvgStage(props: ButcherStageProps): JSX.Element {
  const species = getSpeciesSpec(props.speciesId);
  const cuts = getCutsForSpecies(props.speciesId);
  const cutButtons = props.fabrication ? cuts.filter((cut) => props.fabrication?.cutIds.includes(cut.id)) : cuts;
  const finished = props.fabrication?.activePlane === null;
  const selectedCut = finished ? undefined : cuts.find((c) => c.id === props.selectedCutId) ?? cuts[0];
  const hoveredCut = props.hoveredCutId ? cuts.find((c) => c.id === props.hoveredCutId) ?? null : null;
  const primalById = new Map(species.primals.map((p) => [p.id, p]));
  const cam = useSvgStageCamera(props.speciesId);
  const handlers = useSvgViewportHandlers(props, species.svgViewBox, cam);

  const selOffset = selectedCut ? explodeOffset2d(primalById.get(selectedCut.primalId)?.explodeVector ?? null, props.explodeFactor) : { dx: 0, dy: 0 };
  const focusTarget = cam.focusCut && selectedCut ? { x: selectedCut.svg2d.labelX + selOffset.dx, y: selectedCut.svg2d.labelY + selOffset.dy } : null;
  const viewBox = computeZoomedViewBox({ baseViewBox: species.svgViewBox, zoom: cam.zoom, focusTarget, pan: cam.pan });

  return (
    <div className="bt-stage-frame" data-stage-mode="svg-2d" data-species={props.speciesId}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 text-xs text-white/60">
        <span><strong className="text-white/90">{species.name}</strong> <em className="text-white/50">({species.latinName})</em> · 2D Anatomical Map · Click cut · Double-click to zoom</span>
        <StageZoomControls zoom={cam.zoom} minZoom={SVG_MIN_ZOOM} maxZoom={SVG_MAX_ZOOM} focusCut={cam.focusCut} canReset={cam.canReset} cutName={selectedCut?.name ?? "active cut"} onZoomIn={cam.zoomIn} onZoomOut={cam.zoomOut} onToggleFocusCut={cam.toggleFocusCut} onResetView={cam.resetView} />
      </div>
      <div className="p-3 pb-7">
        <div className="relative mx-auto w-full max-w-[680px]" data-testid="bt-svg-viewport" {...handlers}>
          <SvgCarcassDiagram props={props} viewBox={viewBox} outlinePath={species.svgOutlinePath} speciesName={species.name} cuts={cuts} selectedCut={selectedCut} hoveredCut={hoveredCut} primalById={primalById} />
        </div>
        {props.showSlicePlane && selectedCut ? <SvgSliceAngleBar cutName={selectedCut.name} sliceAngleDeg={props.sliceAngleDeg} onSliceAngleChange={props.onSliceAngleChange} /> : null}
        <SvgCutButtonStrip speciesName={species.name} cuts={cutButtons} selectedCutId={props.inspectedCutId ?? (finished ? "" : props.selectedCutId)} onHoverCut={props.onHoverCut} onSelectCut={props.onSelectCut} />
      </div>
      {finished ? null : <StageLiveInspector selectedCutId={props.selectedCutId} hoveredCutId={props.hoveredCutId} />}
    </div>
  );
}
