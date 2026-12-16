"use client";

import { getCutById, getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import type { CarcassFabricationView } from "@/data/butcher/fabricationWalkthroughs";
import type { SpeciesId } from "@/lib/butcher/types";
import { ButcherSvgStage } from "./ButcherSvgStage";
import { FinishedPieceDetails } from "./FinishedPieceDetails";
import { FinishedPieceLabels } from "./FinishedPieceLabels";
import { StageLiveInspector, StageZoomControls } from "./StageContextOverlay";
import { STAGE_3D_MAX_ZOOM, STAGE_3D_MIN_ZOOM, useButcherStageRuntime } from "./useStageRuntime";
import type { ButcherStageProps } from "./stageTypes";
import type { JSX } from "react";

/**
 * Coaxial 3D WebGL Butcher Stage adapted from Pentacles `seeker-vessel-stage.js`.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/ButcherStageCanvas.tsx
 */

function StageHeaderBar(p: {
  readonly speciesId: SpeciesId;
  readonly showSlicePlane: boolean;
  readonly motionPaused: boolean;
  readonly onToggleMotion: () => void;
  readonly onSwitchSvg: () => void;
}): JSX.Element {
  const species = getSpeciesSpec(p.speciesId);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 text-xs">
      <span className="text-white/75">
        <strong className="text-white">{species.name}</strong>{" "}
        <span className="text-white/45">({species.latinName})</span> · Drag to orbit · Click cut · Pinch or use +/− to zoom
        {p.showSlicePlane ? " · Shift+drag to tilt knife" : ""}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" className="bt-btn" onClick={p.onToggleMotion}>{p.motionPaused ? "Resume motion" : "Pause motion"}</button>
        <button type="button" className="bt-btn" onClick={p.onSwitchSvg}>2D Diagram</button>
      </div>
    </div>
  );
}

function SvgFallbackView(p: { readonly props: ButcherStageProps; readonly webglSupported: boolean; readonly onEnable3d: () => void }): JSX.Element {
  return (
    <div>
      <ButcherSvgStage {...p.props} />
      {p.props.fabrication ? <FinishedPieceDetails cutId={p.props.inspectedCutId} estimate={p.props.inspectedPieceEstimate} /> : null}
      {p.webglSupported ? (
        <div className="mt-2 flex justify-end">
          <button type="button" className="bt-btn" onClick={p.onEnable3d}>Switch to 3D WebGL Stage</button>
        </div>
      ) : null}
    </div>
  );
}

function FabricationStageLegend({ view }: { readonly view: CarcassFabricationView }): JSX.Element {
  return (
    <div className="bt-stage-inspector bt-fab-stage-key">
      {view.activePlane ? <span><i data-swatch="line" aria-hidden="true" />Cut line</span> : null}
      <span><i data-swatch="finished" aria-hidden="true" />{view.completedCutIds.length} of {view.cutIds.length} pieces on the block</span>
    </div>
  );
}

export function ButcherStageCanvas(props: ButcherStageProps): JSX.Element {
  const runtime = useButcherStageRuntime(props);
  if (!runtime.webglSupported || runtime.forceSvg) {
    return <SvgFallbackView props={props} webglSupported={runtime.webglSupported} onEnable3d={() => runtime.setForceSvg(false)} />;
  }

  const species = getSpeciesSpec(props.speciesId);
  const cutName = getCutById(props.selectedCutId)?.name ?? "active cut";

  return (
    <div className="bt-stage-frame" data-stage-mode="webgl-3d" data-species={props.speciesId}>
      <StageHeaderBar speciesId={props.speciesId} showSlicePlane={props.showSlicePlane} motionPaused={runtime.motionPaused} onToggleMotion={() => runtime.setMotionPaused((prev) => !prev)} onSwitchSvg={() => runtime.setForceSvg(true)} />
      <div ref={runtime.wrapRef} className="relative h-[280px] w-full sm:h-[360px]">
        <canvas ref={runtime.canvasRef} tabIndex={0} className="bt-stage-canvas" aria-label={`Interactive 3D ${species.name} ${props.fabrication ? "fabrication stage" : "carcass stage"}`} {...runtime.pointerHandlers} />
        {props.fabrication ? (
          <FinishedPieceLabels layerRef={runtime.boardLabelsRef} cutIds={props.fabrication.completedCutIds} inspectedCutId={props.inspectedCutId} onSelect={props.onSelectCut} />
        ) : null}
        <div className="bt-stage-hud-top">
          <StageZoomControls zoom={runtime.zoomScale} minZoom={STAGE_3D_MIN_ZOOM} maxZoom={STAGE_3D_MAX_ZOOM} focusCut={runtime.focusCut} canReset={runtime.canResetView} cutName={cutName} onZoomIn={runtime.zoomIn} onZoomOut={runtime.zoomOut} onToggleFocusCut={runtime.toggleFocusCut} onResetView={runtime.resetView} />
        </div>
      </div>
      {props.fabrication ? (
        <>
          <FabricationStageLegend view={props.fabrication} />
          <FinishedPieceDetails cutId={props.inspectedCutId} estimate={props.inspectedPieceEstimate} />
        </>
      ) : (
        <StageLiveInspector selectedCutId={props.selectedCutId} hoveredCutId={props.hoveredCutId} />
      )}
    </div>
  );
}
