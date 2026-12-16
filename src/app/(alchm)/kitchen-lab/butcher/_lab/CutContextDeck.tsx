"use client";

import {
  buildCutContext,
  CUT_QUADRANTS,
  type CutAtlasEntry,
  type CutContextNeighbor,
} from "@/lib/butcher/science/cutAtlas";
import { strategyLabel } from "@/lib/butcher/science/meatPhysics";
import type { AnatomicalCut, SpeciesId } from "@/lib/butcher/types";
import type { JSX } from "react";

/**
 * Anatomical and biophysical context deck for the active cut: catalogue rank
 * standing, same-primal sibling cuts with live stage hover + deltas, sharpest
 * nearby anatomical contrast, and closest cross-species culinary twin.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/CutContextDeck.tsx
 */

function SpotlightNeighborCard(p: {
  readonly eyebrow: string;
  readonly neighbor: CutContextNeighbor;
  readonly activeCutId: string;
  readonly hoverOnStage: boolean;
  readonly onHoverCut: (cutId: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onComparePair: (firstId: string, secondId: string) => void;
}): JSX.Element {
  const { entry, delta } = p.neighbor;
  const setHover = (active: boolean): void => {
    if (p.hoverOnStage) p.onHoverCut(active ? entry.cut.id : null);
  };
  return (
    <div className="bt-context-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="bt-label block text-amber-200/80">{p.eyebrow}</span>
          <strong className="text-sm text-white">{entry.cut.name}</strong>
          <span className="block text-[11px] text-white/55">{entry.speciesName} · {entry.cut.primalName}</span>
        </div>
        <span className="bt-delta-chip bt-num" data-tone={delta.fatDeltaG >= 0 ? "pos" : "neg"}>{delta.headline}</span>
      </div>
      <p className="bt-num mt-2 text-[11px] text-white/70">
        {entry.fatG.toFixed(1)} g fat · {entry.collagenG.toFixed(2)} g col · {entry.usableYieldPct.toFixed(0)}% yield · {strategyLabel(entry.primaryMethod)}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <button type="button" className="bt-btn" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)} onClick={() => p.onSelectCut(entry.cut.speciesId, entry.cut.id)}>
          Inspect cut
        </button>
        <button type="button" className="bt-btn" onClick={() => p.onComparePair(p.activeCutId, entry.cut.id)}>
          Compare Δ
        </button>
      </div>
    </div>
  );
}

function PrimalNeighborhoodList(p: {
  readonly primalName: string;
  readonly siblings: readonly CutContextNeighbor[];
  readonly onHoverCut: (cutId: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  const direct = p.siblings.every((s) => s.samePrimal);
  return (
    <div className="bt-context-card">
      <span className="bt-label block text-sky-300/85">
        {direct ? `Inside ${p.primalName} Primal` : "Other cuts from this species"}
      </span>
      <p className="mt-0.5 text-[11px] text-white/55">Hover to highlight on carcass · click to switch &amp; compare differences</p>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Anatomical neighbor cuts">
        {p.siblings.map(({ entry, delta }) => (
          <button key={entry.cut.id} type="button" className="bt-cut-pill flex items-center gap-2 text-xs" onMouseEnter={() => p.onHoverCut(entry.cut.id)} onMouseLeave={() => p.onHoverCut(null)} onFocus={() => p.onHoverCut(entry.cut.id)} onBlur={() => p.onHoverCut(null)} onClick={() => p.onSelectCut(entry.cut.speciesId, entry.cut.id)}>
            <span className="text-white/90">{entry.cut.name}</span>
            <span className="bt-num text-[11px] text-amber-200/85">{delta.headline}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ContextDeckHeader({ entry }: { readonly entry: CutAtlasEntry }): JSX.Element {
  const quadrant = CUT_QUADRANTS[entry.quadrant];
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-2.5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="m-0 text-base text-white">Cut Context &amp; Contrasts</h3>
          <span className="bt-chip text-amber-200">{quadrant.label}</span>
        </div>
        <p className="mt-1 text-xs text-white/60">{strategyLabel(entry.primaryMethod)} · {entry.idealCoreC} °C modeled target</p>
      </div>
      <div className="bt-num flex flex-wrap gap-1.5 text-[11px]">
        <span className="bt-chip" title="Rank from highest to lowest total fat across all 52 cuts">Total fat #{entry.fatRank}/52</span>
        <span className="bt-chip" title="Rank from highest to lowest collagen load across all 52 cuts">Collagen #{entry.collagenRank}/52</span>
        <span className="bt-chip" title="Rank from highest to lowest usable yield across all 52 cuts">Yield #{entry.yieldRank}/52 · {entry.usableYieldPct.toFixed(1)}%</span>
      </div>
    </div>
  );
}

export function CutContextDeck(p: {
  readonly cut: AnatomicalCut;
  readonly onHoverCut: (cutId: string | null) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onComparePair: (firstId: string, secondId: string) => void;
}): JSX.Element {
  const ctx = buildCutContext(p.cut);
  return (
    <section className="bt-card space-y-3" aria-label="Cut anatomical and culinary context">
      <ContextDeckHeader entry={ctx.entry} />
      <div className="grid gap-3 lg:grid-cols-3">
        <PrimalNeighborhoodList primalName={p.cut.primalName} siblings={ctx.primalSiblings} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} />
        {ctx.primalContrast ? (
          <SpotlightNeighborCard eyebrow={ctx.primalContrast.samePrimal ? `Sharpest ${p.cut.primalName} Contrast` : "Sharpest Species Contrast"} neighbor={ctx.primalContrast} activeCutId={p.cut.id} hoverOnStage={ctx.primalContrast.entry.cut.speciesId === p.cut.speciesId} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} onComparePair={p.onComparePair} />
        ) : null}
        {ctx.crossSpeciesTwin ? (
          <SpotlightNeighborCard eyebrow="Cross-Species Culinary Twin" neighbor={ctx.crossSpeciesTwin} activeCutId={p.cut.id} hoverOnStage={false} onHoverCut={p.onHoverCut} onSelectCut={p.onSelectCut} onComparePair={p.onComparePair} />
        ) : null}
      </div>
    </section>
  );
}
