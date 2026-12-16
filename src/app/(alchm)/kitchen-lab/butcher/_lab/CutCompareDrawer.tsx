"use client";

import dynamic from "next/dynamic";
import { getCutById } from "@/data/butcher/cutsCatalogue";
import { MAX_PINNED_CUTS } from "@/lib/butcher/science/comparePins";
import { buildCutContext } from "@/lib/butcher/science/cutAtlas";
import type { AnatomicalCut } from "@/lib/butcher/types";
import type { JSX } from "react";

/**
 * Quick-compare drawer: pin up to two cuts (or trigger 1-click contrast/twin
 * presets) and read marbling, collagen, usable yield, method, and modelled
 * gray band side by side with signed differences highlighted.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/CutCompareDrawer.tsx
 */

const ComparisonTable = dynamic(() => import("./CutComparisonTable").then((m) => m.ComparisonTable), {
  loading: () => <p className="text-xs text-white/55">Comparing…</p>,
});

function QuickComparePresets({
  cut,
  onComparePair,
}: {
  readonly cut: AnatomicalCut;
  readonly onComparePair: (firstCutId: string, secondCutId: string) => void;
}): JSX.Element {
  const ctx = buildCutContext(cut);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="bt-label mr-1">1-click presets:</span>
      {ctx.primalContrast ? (
        <button
          type="button"
          className="bt-btn text-[11px]"
          onClick={() => onComparePair(cut.id, ctx.primalContrast?.entry.cut.id ?? cut.id)}
        >
          vs {ctx.primalContrast.entry.cut.name} (contrast)
        </button>
      ) : null}
      {ctx.sameSpeciesTwin && ctx.sameSpeciesTwin.entry.cut.id !== ctx.primalContrast?.entry.cut.id ? (
        <button
          type="button"
          className="bt-btn text-[11px]"
          onClick={() => onComparePair(cut.id, ctx.sameSpeciesTwin?.entry.cut.id ?? cut.id)}
        >
          vs {ctx.sameSpeciesTwin.entry.cut.name} (closest alt)
        </button>
      ) : null}
      {ctx.crossSpeciesTwin ? (
        <button
          type="button"
          className="bt-btn text-[11px]"
          onClick={() => onComparePair(cut.id, ctx.crossSpeciesTwin?.entry.cut.id ?? cut.id)}
        >
          vs {ctx.crossSpeciesTwin.entry.cut.name} ({ctx.crossSpeciesTwin.entry.speciesName})
        </button>
      ) : null}
    </div>
  );
}

export function CutCompareDrawer({
  cut,
  comparePins,
  onTogglePin,
  onComparePair,
}: {
  readonly cut: AnatomicalCut;
  readonly comparePins: readonly string[];
  readonly onTogglePin: (cutId: string) => void;
  readonly onComparePair?: (firstCutId: string, secondCutId: string) => void;
}): JSX.Element {
  const pinned = comparePins.map((id) => getCutById(id)).filter((c): c is AnatomicalCut => c !== null);
  const isPinned = comparePins.includes(cut.id);
  const [first, second] = pinned;

  return (
    <section className="bt-card space-y-3" aria-label="Cut comparison">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-lg">Quick Compare &amp; Difference Highlighter</h3>
          <p className="mt-0.5 text-xs text-white/55">
            Contrast any two cuts across USDA fat, collagen, fabrication yield, thermal target, and gray-band depth.
          </p>
        </div>
        <button type="button" className="bt-btn" aria-pressed={isPinned} onClick={() => onTogglePin(cut.id)}>
          {isPinned ? `Unpin ${cut.name}` : `Pin ${cut.name} to compare`}
        </button>
      </div>
      {onComparePair ? <QuickComparePresets cut={cut} onComparePair={onComparePair} /> : null}
      {pinned.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Pinned cuts">
          {pinned.map((c) => (
            <li key={c.id}>
              <button type="button" className="bt-cut-pill" onClick={() => onTogglePin(c.id)} aria-label={`Unpin ${c.name}`}>
                {c.name} ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {first && second ? (
        <ComparisonTable a={first} b={second} />
      ) : (
        <p className="text-xs text-white/55">
          Pin {MAX_PINNED_CUTS - pinned.length} more cut{MAX_PINNED_CUTS - pinned.length === 1 ? "" : "s"} (e.g. Ribeye vs NY Strip, or Brisket Flat vs Point) to compare them side by side.
        </p>
      )}
    </section>
  );
}
