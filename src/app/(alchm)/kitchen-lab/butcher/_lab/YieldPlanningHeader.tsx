"use client";

import { SPECIES_LIST, getCutsForSpecies, getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import type { AnatomicalCut, SpeciesId } from "@/lib/butcher/types";
import type { JSX, Ref } from "react";

interface CutSelectorProps {
  readonly cut: AnatomicalCut;
  readonly cutSelectRef: Ref<HTMLSelectElement>;
  readonly onSelectSpecies: (id: SpeciesId) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}

function CutSelector({ cut, cutSelectRef, onSelectSpecies, onSelectCut }: CutSelectorProps): JSX.Element {
  const species = getSpeciesSpec(cut.speciesId);
  const cuts = getCutsForSpecies(cut.speciesId);

  return (
    <div className="bt-yield__cut-picker">
      <label className="bt-yield__field">
        <span>Species</span>
        <select value={species.id} onChange={(event) => {
          const next = SPECIES_LIST.find((item) => item.id === event.target.value);
          if (next) onSelectSpecies(next.id);
        }}>
          {SPECIES_LIST.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="bt-yield__field">
        <span>Cut</span>
        <select ref={cutSelectRef} value={cut.id} onChange={(event) => onSelectCut(species.id, event.target.value)}>
          {species.primals.map((primal) => (
            <optgroup key={primal.id} label={primal.name}>
              {cuts.filter((item) => item.primalId === primal.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
    </div>
  );
}

export function YieldPlanningHeader(p: CutSelectorProps & {
  readonly showBatchLog: boolean;
  readonly onInspectBreakdown: (() => void) | undefined;
}): JSX.Element {
  return (
    <header className="bt-yield__header">
      <div>
        <h2>Yield &amp; Costing</h2>
        <p>Plan purchases, weigh batches, and keep a record of your yields.</p>
        {p.onInspectBreakdown || p.showBatchLog ? (
          <div className="bt-yield__header-actions">
            {p.onInspectBreakdown ? (
              <button type="button" className="bt-btn" onClick={p.onInspectBreakdown}>
                <span aria-hidden="true">←</span> Inspect {p.cut.name} on 3D Carcass
              </button>
            ) : null}
            {p.showBatchLog ? <a href="#bt-yield-batch-log" className="bt-btn">Batch log <span aria-hidden="true">↓</span></a> : null}
          </div>
        ) : null}
      </div>
      <CutSelector cut={p.cut} cutSelectRef={p.cutSelectRef} onSelectSpecies={p.onSelectSpecies} onSelectCut={p.onSelectCut} />
    </header>
  );
}
