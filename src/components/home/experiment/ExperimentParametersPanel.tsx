"use client";

/**
 * Act II — Physical Vessel Selector, Hermetic Boundary Mode, SI Range Sliders,
 * Live IAPWS-IF97 & Culinary Matrix Preview, and Primary Ignition CTA.
 */

import Link from "next/link";
import { VESSELS_DERIVED, type VesselDerived } from "@/data/cooking/vessels";
import { formatFixed, type VesselReading } from "@/lib/cooking/thermoVessel";
import { VESSEL_RANGES, type SealMode, type VesselState } from "@/lib/cooking/vesselState";
import type { TransformationState } from "@/utils/cauldronTransformation";
import type { ExperimentSessionStatus } from "./experimentTypes";
import type { JSX } from "react";

const SEAL_OPTIONS: ReadonlyArray<{ readonly id: SealMode; readonly label: string }> = [
  { id: "open", label: "Open Cauldron" },
  { id: "hermetic_sealed", label: "Hermetic Reflux" },
  { id: "pressure_regulated", label: "Pressure Autoclave" },
  { id: "vacuum_pumped", label: "Vacuum Still" },
];

export interface ExperimentParametersPanelProps {
  readonly vessel: VesselDerived;
  readonly state: VesselState;
  readonly reading: VesselReading | null;
  readonly transformation: TransformationState | null;
  readonly status: ExperimentSessionStatus;
  readonly onVesselChange: (vesselId: string) => void;
  readonly onStatePatch: (patch: Partial<VesselState>) => void;
  readonly onIgnite: () => void;
  readonly onReset: () => void;
}

function ParamSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string;
  readonly disabled: boolean;
  readonly onChange: (value: number) => void;
}): JSX.Element {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <label htmlFor={id} className="t-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
          {label}
        </label>
        <span className="t-mono text-[11px] font-semibold text-white">
          {value.toFixed(step < 1 ? 1 : 0)} {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={`${value} ${unit}`}
        onChange={(e): void => onChange(Number(e.target.value))}
        className="w-full accent-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 disabled:opacity-45"
      />
    </div>
  );
}

function MatrixPreviewBar({
  label,
  pct,
  display,
  colorClass,
}: {
  readonly label: string;
  readonly pct: number;
  readonly display: string;
  readonly colorClass: string;
}): JSX.Element {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="text-white/60">{label}</span>
        <span className="t-mono font-semibold text-white/90">{display}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${colorClass}`}
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );
}

function LivePhysicsReadout({ reading, transformation }: { readonly reading: VesselReading | null; readonly transformation: TransformationState | null }): JSX.Element {
  if (!reading || !transformation) {
    return <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-4 text-xs text-amber-200/85">Adjust vessel parameters within IAPWS-IF97 bounds to calculate live phase readings.</div>;
  }
  const m = transformation.matrix;
  return (
    <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <span className="t-mono text-[9.5px] uppercase tracking-[0.14em] text-purple-300">Active Hermetic Operation</span>
          <div className="text-base font-bold text-white mt-0.5">{transformation.operation.latinName}</div>
          <p className="text-[11px] text-white/55 mt-0.5">{transformation.operation.principle}</p>
        </div>
        <span className="t-mono rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[9.5px] text-purple-200">{transformation.operation.elementalBoost}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2"><div className="t-mono text-[9px] text-white/45">T_SAT CEILING</div><div className="t-mono text-sm font-bold text-amber-200 mt-0.5">{reading.saturation.tsatC.toFixed(1)}°C</div></div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2"><div className="t-mono text-[9px] text-white/45">Δp_v DRIVE</div><div className="t-mono text-sm font-bold text-sky-200 mt-0.5">{formatFixed(reading.vaporDeficitKpa, 2)} kPa</div></div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2"><div className="t-mono text-[9px] text-white/45">REFLUX</div><div className="t-mono text-sm font-bold text-emerald-200 mt-0.5">{(reading.refluxRatio * 100).toFixed(0)}%</div></div>
      </div>
      <div className="space-y-2.5">
        <MatrixPreviewBar label="Collagen Hydrolysis" pct={m.collagenHydrolysisPct} display={`${m.collagenHydrolysisPct.toFixed(0)}%`} colorClass="bg-emerald-400" />
        <MatrixPreviewBar label="Volatile Aromatic Retention" pct={m.volatileAromaticRetentionPct} display={`${m.volatileAromaticRetentionPct.toFixed(0)}%`} colorClass="bg-amber-400" />
        <MatrixPreviewBar label="Maillard Fond Index" pct={m.maillardFondIndex} display={`${m.maillardFondIndex.toFixed(0)}`} colorClass="bg-orange-400" />
        <MatrixPreviewBar label="Starch & Pectin Softening" pct={m.starchPectinSofteningPct} display={`${m.starchPectinSofteningPct.toFixed(0)}%`} colorClass="bg-sky-400" />
        <div className="t-mono flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-white/55">
          <span>Reduction Factor: <strong className="text-white">{m.reductionConcentrationFactor.toFixed(2)}×</strong></span>
          <span>State: {reading.boilingState} · {reading.transfer}</span>
        </div>
      </div>
    </div>
  );
}

function ParameterControls({ vessel, state, locked, onVesselChange, onStatePatch }: { readonly vessel: VesselDerived; readonly state: VesselState; readonly locked: boolean; readonly onVesselChange: (id: string) => void; readonly onStatePatch: (p: Partial<VesselState>) => void }): JSX.Element {
  const activeSeal: SealMode = state.sealMode ?? "open";
  return (
    <div className="lg:col-span-7 space-y-4">
      <div>
        <label htmlFor="exp-vessel-select" className="t-mono block text-[10px] uppercase tracking-[0.12em] text-white/55 mb-1">Physical Cookware Vessel</label>
        <select id="exp-vessel-select" disabled={locked} value={vessel.id} onChange={(e): void => onVesselChange(e.target.value)} className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 disabled:opacity-55">
          {VESSELS_DERIVED.map((v) => <option key={v.id} value={v.id}>{v.name} — {v.capacityLitres.toFixed(1)} L · {v.material.name}</option>)}
        </select>
        <p className="t-mono mt-1.5 text-[10px] text-white/50">Ø {vessel.internalDiameterMm} mm · Mass {(vessel.thermalMassJperK / 1000).toFixed(2)} kJ/K · Condensate return {(vessel.condensateReturnFraction * 100).toFixed(0)}%</p>
      </div>
      <div role="group" aria-label="Hermetic seal boundary" className="flex flex-wrap gap-2">
        {SEAL_OPTIONS.map((opt) => <button key={opt.id} type="button" disabled={locked} aria-pressed={activeSeal === opt.id} onClick={(): void => onStatePatch({ sealMode: opt.id })} className={`t-mono rounded-lg border px-2.5 py-1.5 text-[10px] uppercase tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${activeSeal === opt.id ? "border-amber-400/70 bg-amber-400/20 text-amber-100" : "border-white/15 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white disabled:opacity-45"}`}>{opt.label}</button>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ParamSlider id="exp-temp" label="Temperature" value={state.temperatureC} min={VESSEL_RANGES.temperatureC.min} max={VESSEL_RANGES.temperatureC.max} step={1} unit="°C" disabled={locked} onChange={(v): void => onStatePatch({ temperatureC: v })} />
        <ParamSlider id="exp-pressure" label="Vessel Pressure" value={state.pressureKpa} min={VESSEL_RANGES.pressureKpa.min} max={VESSEL_RANGES.pressureKpa.max} step={0.5} unit="kPa" disabled={locked} onChange={(v): void => onStatePatch({ pressureKpa: v })} />
        <ParamSlider id="exp-humidity" label="Headspace Humidity" value={state.humidityPct} min={VESSEL_RANGES.humidityPct.min} max={VESSEL_RANGES.humidityPct.max} step={1} unit="% RH" disabled={locked} onChange={(v): void => onStatePatch({ humidityPct: v })} />
        <ParamSlider id="exp-duration" label="Total Hold Duration" value={state.durationMinutes ?? 20} min={4} max={180} step={1} unit="min" disabled={locked} onChange={(v): void => onStatePatch({ durationMinutes: v })} />
      </div>
    </div>
  );
}

export function ExperimentParametersPanel(props: ExperimentParametersPanelProps): JSX.Element {
  const locked = props.status !== "configuring";
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Act II · Vessel Apparatus &amp; Thermodynamic Parameters</div>
          <p className="text-xs text-white/55 mt-0.5">Backed by real cookware geometry and IAPWS-IF97 steam physics — synced directly with the Kitchen Lab.</p>
        </div>
        <Link href="/kitchen-lab/alchm" className="t-mono text-[10px] uppercase tracking-[0.12em] text-purple-300 hover:text-purple-200 underline decoration-purple-400/40">Open Full Cauldron Lab →</Link>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ParameterControls vessel={props.vessel} state={props.state} locked={locked} onVesselChange={props.onVesselChange} onStatePatch={props.onStatePatch} />
        <div className="lg:col-span-5"><LivePhysicsReadout reading={props.reading} transformation={props.transformation} /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        {locked ? (
          <>
            <span className="t-mono text-xs text-emerald-300">Parameters locked to the sealed Inception Chart of ignition.</span>
            <button type="button" onClick={props.onReset} className="t-mono rounded-lg border border-white/20 bg-white/[0.05] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">Configure New Experiment</button>
          </>
        ) : (
          <>
            <p className="text-xs text-white/60">Starting the experiment stamps the exact live planetary chart &amp; ESMS vector onto this dossier.</p>
            <button type="button" onClick={props.onIgnite} className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-black shadow-lg shadow-amber-900/35 hover:brightness-110 transition-all focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2">Ignite Vessel &amp; Seal Chart of the Moment</button>
          </>
        )}
      </div>
    </div>
  );
}
