"use client";

import dynamic from "next/dynamic";
import { useId, useMemo, useState, type JSX } from "react";
import { SPECIES_LIST, getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import { estimateFabricationSequence, type FabricationPieceEstimate } from "@/lib/butcher/science/fabricationSequenceEstimate";
import { BUTCHER_CAMERA_FRAMINGS } from "@/lib/butcher/stage/cameraFramings";
import { OVERLAY_COLOR_LEGEND } from "@/lib/butcher/stage/overlayLegend";
import type { CameraFramingId, ColorOverlayMode, SpeciesId } from "@/lib/butcher/types";
import { useButcherUnit } from "./ButcherUnitControl";
import { CutCompareDrawer } from "./CutCompareDrawer";
import { CutContextDeck } from "./CutContextDeck";
import { CutSummaryStrip } from "./CutSummaryStrip";
import { FabricationSequence, FabricationSetup, type FabricationPosition } from "./FabricationSequence";
import { LazyButcherStage } from "./LazyButcherStage";
import { PrimalExplorerSection } from "./PrimalExplorerSection";
import { useBreakdownFabrication } from "./useBreakdownFabrication";
import { useFabricationWeight } from "./useFabricationWeight";
import type { ButcherLabState } from "./useButcherLab";

const FabricationWeightBreakdown = dynamic(() => import("./FabricationWeightBreakdown").then((m) => m.FabricationWeightBreakdown));

/**
 * Tab 1 — `Breakdown` (3D/2D Anatomical Explorer & Cut Context Atlas).
 *
 * Stage first: species & camera toolbar sits above the zoomable 3D/2D stage;
 * below sit the active cut's anatomical/culinary context deck, view controls,
 * difference highlighter, and three-lens cut explorer (Primals, Biophysical
 * Matrix, and Sortable 52-Cut Atlas).
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/BreakdownPanel.tsx
 */

const OVERLAY_MODES: ReadonlyArray<{ readonly id: ColorOverlayMode; readonly label: string }> = [
  { id: "anatomical", label: "Anatomical Cut" },
  { id: "marbling", label: "Fat class" },
  { id: "collagen", label: "Collagen Load" },
  { id: "thermal", label: "Cooking Strategy" },
];

const FRAMING_IDS: readonly CameraFramingId[] = [
  "whole-carcass",
  "exploded-primal",
  "butcher-block-slice",
];

function BreakdownToolbar({
  speciesId,
  framing,
  onSelectSpecies,
  onSetFraming,
}: {
  readonly speciesId: SpeciesId;
  readonly framing: CameraFramingId;
  readonly onSelectSpecies: (id: SpeciesId) => void;
  readonly onSetFraming: (fid: CameraFramingId) => void;
}): JSX.Element {
  return (
    <div className="bt-toolbar">
      <div className="bt-seg" role="group" aria-label="Species selector">
        {SPECIES_LIST.map((sp) => (
          <button key={sp.id} type="button" className="bt-btn" aria-pressed={speciesId === sp.id} onClick={() => onSelectSpecies(sp.id)}>
            {sp.name}
          </button>
        ))}
      </div>
      <div className="bt-seg" role="group" aria-label="Camera framing">
        {FRAMING_IDS.map((fid) => (
          <button key={fid} type="button" className="bt-btn" aria-pressed={framing === fid} onClick={() => onSetFraming(fid)}>
            {BUTCHER_CAMERA_FRAMINGS[fid].label}
          </button>
        ))}
      </div>
    </div>
  );
}

function OverlayControls({
  colorMode,
  onColorModeChange,
}: {
  readonly colorMode: ColorOverlayMode;
  readonly onColorModeChange: (mode: ColorOverlayMode) => void;
}): JSX.Element {
  return (
    <div>
      <span className="bt-label block">Color overlay</span>
      <div className="bt-seg mt-1" role="group" aria-label="Color overlay mode">
        {OVERLAY_MODES.map((m) => (
          <button key={m.id} type="button" className="bt-btn" aria-pressed={colorMode === m.id} onClick={() => onColorModeChange(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/65" aria-label="Color overlay legend">
        {OVERLAY_COLOR_LEGEND[colorMode].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-white/20" style={{ backgroundColor: item.colorHex }} aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const BoneLandmarkNotes = dynamic(() => import("./BoneLandmarkNotes").then((m) => m.BoneLandmarkNotes));

function ExplodeSlider({ value, onChange }: { readonly value: number; readonly onChange: (v: number) => void }): JSX.Element {
  return (
    <div className="min-w-[12rem] flex-1">
      <label htmlFor="bt-explode-range" className="bt-label block">
        Explode primals <span className="bt-num">{Math.round(value * 100)}%</span>
      </label>
      <input id="bt-explode-range" type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} className="bt-range mt-1.5" />
    </div>
  );
}

function ViewControls({ lab }: { readonly lab: ButcherLabState }): JSX.Element {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="bt-card bt-view-controls">
      <button type="button" className="bt-btn bt-narrow-only w-full" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        {open ? "Hide view controls" : "View controls: explode, overlay, bones"}
      </button>
      <div id={panelId} className="bt-collapsible space-y-3" data-open={open}>
        <div className="flex flex-wrap items-end gap-4">
          <ExplodeSlider value={lab.explodeFactor} onChange={lab.setExplodeFactor} />
          <button type="button" className="bt-btn" aria-pressed={lab.showBoneLandmarks} onClick={() => lab.setShowBoneLandmarks(!lab.showBoneLandmarks)}>
            Show Bone Landmarks
          </button>
        </div>
        <OverlayControls colorMode={lab.colorMode} onColorModeChange={lab.setColorMode} />
        {lab.showBoneLandmarks ? <BoneLandmarkNotes speciesId={lab.speciesId} /> : null}
      </div>
    </div>
  );
}

interface BreakdownPanelProps {
  readonly lab: ButcherLabState;
  readonly onSelectSpecies: (speciesId: SpeciesId) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onPlanYield: () => void;
}

function BreakdownHeading({ lab, onPlanYield, guiding, toggleGuide }: {
  readonly lab: ButcherLabState;
  readonly onPlanYield: () => void;
  readonly guiding: boolean;
  readonly toggleGuide: () => void;
}): JSX.Element {
  const species = getSpeciesSpec(lab.speciesId);
  return (
    <div className="bt-cut-heading">
      <div>
        <p>{species.name} · {lab.cut.primalName}</p>
        <h2>{lab.cut.name}</h2>
      </div>
      <div className="bt-fab-heading-actions">
        <button className="bt-btn" type="button" aria-expanded={guiding} aria-controls={guiding ? "bt-fabrication-sequence" : undefined} onClick={toggleGuide}>
          {guiding ? "Exit fabrication" : "Fabrication walkthrough"}
        </button>
        <button type="button" className="bt-btn is-primary" onClick={onPlanYield}>
          Plan yield &amp; cost <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

function BreakdownStage({ lab, onSelect, position, inspectedCutId, inspectedPieceEstimate }: {
  readonly lab: ButcherLabState;
  readonly onSelect: (cutId: string) => void;
  readonly position: FabricationPosition | null;
  readonly inspectedCutId: string | null;
  readonly inspectedPieceEstimate: FabricationPieceEstimate | undefined;
}): JSX.Element {
  const fabrication = useMemo(() => {
    if (!position) return undefined;
    const cutIds = position.sequence.steps.map((step) => step.cutId);
    return {
      cutIds,
      completedCutIds: cutIds.slice(0, position.index),
      activePlane: position.sequence.steps[position.index]?.cutPlane ?? null,
    };
  }, [position]);

  return (
    <LazyButcherStage
      speciesId={lab.speciesId}
      selectedCutId={lab.cut.id}
      hoveredCutId={lab.hoveredCutId}
      targetCutId={null}
      {...(fabrication ? { fabrication } : {})}
      inspectedCutId={inspectedCutId}
      {...(inspectedPieceEstimate ? { inspectedPieceEstimate } : {})}
      explodeFactor={position ? 0.14 : lab.explodeFactor}
      colorMode={position ? "anatomical" : lab.colorMode}
      framing={position ? "butcher-block-slice" : lab.framing}
      showSlicePlane={false}
      showBoneLandmarks={!position && lab.showBoneLandmarks}
      sliceAngleDeg={lab.sliceAngleDeg}
      onSelectCut={onSelect}
      onHoverCut={lab.setHoveredCutId}
      onSliceAngleChange={lab.setSliceAngleDeg}
    />
  );
}

function BreakdownExplorer({ lab, onSelectCut }: Pick<BreakdownPanelProps, "lab" | "onSelectCut">): JSX.Element {
  const species = getSpeciesSpec(lab.speciesId);
  return (
    <>
      <CutSummaryStrip cut={lab.cut} />
      <CutContextDeck cut={lab.cut} onHoverCut={lab.setHoveredCutId} onSelectCut={onSelectCut} onComparePair={lab.comparePair} />
      <ViewControls lab={lab} />
      <CutCompareDrawer cut={lab.cut} comparePins={lab.comparePins} onTogglePin={lab.togglePin} onComparePair={lab.comparePair} />
      <PrimalExplorerSection species={species} activeCut={lab.cut} hoveredCutId={lab.hoveredCutId} comparePins={lab.comparePins} onHoverCut={lab.setHoveredCutId} onSelectCut={onSelectCut} onTogglePin={lab.togglePin} />
    </>
  );
}

export function BreakdownPanel(p: BreakdownPanelProps): JSX.Element {
  const { lab, onSelectSpecies, onSelectCut, onPlanYield } = p;
  const { position, inspectedCutId, toggle, start, chooseStep, chooseCut } = useBreakdownFabrication(p);
  const sequence = position?.sequence;
  const { grams: startingG, text: startingWeight, update: updateWeight } = useFabricationWeight(sequence?.id, useButcherUnit());
  const estimate = useMemo(() => sequence && startingG !== null ? estimateFabricationSequence(sequence, startingG) : null, [sequence, startingG]);
  const inspectedPieceEstimate = estimate?.outputs.find((output): output is FabricationPieceEstimate =>
    output.kind === "finished" && output.cutId === inspectedCutId);

  return (
    <div className="space-y-3">
      <BreakdownHeading lab={lab} onPlanYield={onPlanYield} guiding={position !== null} toggleGuide={toggle} />
      {sequence ? (
        <FabricationSetup sequence={sequence} onChange={start} startingWeight={startingWeight}
          invalidWeight={startingWeight !== "" && !estimate} onWeightChange={updateWeight} />
      ) : (
        <BreakdownToolbar speciesId={lab.speciesId} framing={lab.framing} onSelectSpecies={onSelectSpecies} onSetFraming={lab.setFraming} />
      )}
      {estimate && sequence ? <FabricationWeightBreakdown estimate={estimate} profile={sequence.yieldProfile} /> : null}
      <BreakdownStage lab={lab} onSelect={chooseCut} position={position} inspectedCutId={inspectedCutId} inspectedPieceEstimate={inspectedPieceEstimate} />
      {position ? (
        <FabricationSequence position={position} cut={lab.cut} onSelect={chooseStep} onChooseCut={chooseCut} inspectedCutId={inspectedCutId} />
      ) : (
        <BreakdownExplorer lab={lab} onSelectCut={onSelectCut} />
      )}
    </div>
  );
}
