"use client";

/**
 * Client coordinator for `/celestial-lab/mechanics`: pairs the lazy-loaded
 * single-canvas 3D Planetary Force Observatory with a global deck toolbar and
 * a spacious 2-column grid of interactive 3D `PlanetFBDCard` diagrams.
 */

import dynamic from "next/dynamic";
import { useState, type JSX } from "react";
import type { PlanetFBD } from "@/calculations/planetaryFBD";
import { FBD_CAMERA_PRESETS, type FBDCameraPresetId, type FBDLayerFilter } from "./fbd3dProjection";
import PlanetFBDCard from "./PlanetFBDCard";

const DynamicObservatory = dynamic(
  () => import("./PlanetaryEcosystem3DStage"),
  {
    ssr: false,
    loading: (): JSX.Element => (
      <div className="alchm-panel flex items-center justify-center" style={{ height: 498 }}>
        <span className="t-mono text-xs tracking-[0.12em] text-white/55">INITIALIZING 3D PLANETARY OBSERVATORY…</span>
      </div>
    ),
  },
);

export interface PlanetaryEcosystemExplorerProps {
  readonly fbds: readonly PlanetFBD[];
  readonly unattributedTotal: number;
  readonly groundingVesselInjected: boolean | null;
}

function deckBtnClass(active: boolean): string {
  return [
    "t-mono rounded-md border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.08em] transition-colors",
    "focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2",
    active ? "border-amber-400/70 bg-amber-400/15 text-amber-200" : "border-white/15 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white",
  ].join(" ");
}

export function PlanetaryEcosystemExplorer({ fbds, unattributedTotal, groundingVesselInjected }: PlanetaryEcosystemExplorerProps): JSX.Element {
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);
  const [syncedPreset, setSyncedPreset] = useState<FBDCameraPresetId>("iso");
  const [syncedPresetSeq, setSyncedPresetSeq] = useState(0);
  const [syncedFilter, setSyncedFilter] = useState<FBDLayerFilter>("all");
  const [syncedFilterSeq, setSyncedFilterSeq] = useState(0);

  const handleJumpToCard = (planet: string): void => {
    setSelectedPlanet(planet);
    const el = document.getElementById(`fbd-card-${planet.toLowerCase()}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="space-y-8">
      <DynamicObservatory
        fbds={fbds}
        selectedPlanet={selectedPlanet}
        onSelectPlanet={setSelectedPlanet}
        onJumpToCard={handleJumpToCard}
      />

      <section aria-label="Planet free-body diagrams">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 10 }}>
            <span className="t-tag">3D FREE-BODY DIAGRAMS · {fbds.length} PLANETS</span>
            <span className="t-mono" style={{ fontSize: 9.5, color: "var(--fg-mute)", letterSpacing: "0.08em" }} title="The Ascendant is not a planet and gets no card, and aspects to it keep half their effect off-card — so the ten cards intentionally do not sum to the sky totals above.">
              + {unattributedTotal.toFixed(2)} ESMS OFF-CARD
              {groundingVesselInjected !== null
                ? ` (ASCENDANT GROUNDING VESSEL${groundingVesselInjected ? ", INJECTED" : ""})`
                : ""}
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(["iso", "ecliptic", "strata"] as const).map((id) => (
              <button key={id} type="button" onClick={(): void => { setSyncedPreset(id); setSyncedPresetSeq((n) => n + 1); }} className={deckBtnClass(syncedPresetSeq > 0 && syncedPreset === id)}>
                Sync: {FBD_CAMERA_PRESETS[id].label}
              </button>
            ))}
            {(
              [
                ["all", "All Forces"],
                ["majors", "Majors Only"],
                ["alchemy", "Alchemy Strata"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" onClick={(): void => { setSyncedFilter(id); setSyncedFilterSeq((n) => n + 1); }} className={deckBtnClass(syncedFilterSeq > 0 && syncedFilter === id)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {fbds.map((fbd) => (
            <PlanetFBDCard
              key={fbd.planet}
              fbd={fbd}
              cardId={`fbd-card-${fbd.planet.toLowerCase()}`}
              highlighted={selectedPlanet === fbd.planet}
              syncedPreset={syncedPreset}
              syncedPresetSeq={syncedPresetSeq}
              syncedFilter={syncedFilter}
              syncedFilterSeq={syncedFilterSeq}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default PlanetaryEcosystemExplorer;
