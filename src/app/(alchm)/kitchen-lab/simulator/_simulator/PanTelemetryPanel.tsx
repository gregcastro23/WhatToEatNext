"use client";

import { SystemBadge } from "@/components/lab/SystemBadge";
import type { PanTelemetry } from "@/lib/cooking/simulator";
import type { JSX } from "react";

function AxisBar({ label, share, color }: { readonly label: string; readonly share: number; readonly color: string }): JSX.Element {
  const pct = Math.min(100, Math.max(0, Math.round(share * 100)));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-white/65">{label}</span>
        <span className="font-mono tabular-nums text-white/85">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function CalloutsList({ telemetry }: { readonly telemetry: PanTelemetry }): JSX.Element | null {
  if (telemetry.callouts.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">Culinary &amp; thermal notes</p>
      {telemetry.callouts.map((c) => {
        const toneClass = c.tone === "warn" ? "border-amber-400/40 bg-amber-500/15 text-amber-100" : c.tone === "tip" ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100" : "border-sky-400/25 bg-sky-500/10 text-sky-100";
        return (
          <div key={c.id} className={`rounded-lg border px-3 py-2 text-xs ${toneClass}`}>
            <p className="font-semibold">{c.title}</p>
            <p className="mt-0.5 text-white/75">{c.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

function RealPhysicsCard({ telemetry }: { readonly telemetry: PanTelemetry }): JSX.Element {
  const n = telemetry.nutritionPerServing;
  return (
    <section className="sim-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">Real Physics &amp; Nutrition Estimate</h2>
        <SystemBadge system="real" variant="chip" />
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-lg bg-black/25 p-2.5"><span className="block text-[10px] uppercase text-white/45">Medium Temp</span><span className="font-mono text-sm text-amber-200">{telemetry.effectiveMediumC} °C</span><span className="block font-mono text-[10px] text-white/45">{telemetry.effectiveMediumF} °F</span></div>
        <div className="rounded-lg bg-black/25 p-2.5"><span className="block text-[10px] uppercase text-white/45">Transfer h</span><span className="font-mono text-sm text-white/90">{telemetry.hTypical !== null ? `${telemetry.hTypical}` : "—"}</span><span className="block text-[10px] text-white/45">W·m⁻²·K⁻¹</span></div>
        <div className="rounded-lg bg-black/25 p-2.5"><span className="block text-[10px] uppercase text-white/45">Browning</span><span className="text-sm text-white/90">{telemetry.surfaceCanBrown ? "Maillard OK" : "Below 140 °C"}</span><span className="block text-[10px] text-white/45">{telemetry.moistureFlux}</span></div>
        <div className="rounded-lg bg-black/25 p-2.5"><span className="block text-[10px] uppercase text-white/45">Est. / Serving</span><span className="font-mono text-sm text-emerald-200">{n.calories} kcal</span><span className="block font-mono text-[10px] text-white/45">P {n.protein}g · C {n.carbs}g · F {n.fat}g</span></div>
      </div>
      <CalloutsList telemetry={telemetry} />
    </section>
  );
}

function AlchmProjectionCard({ telemetry }: { readonly telemetry: PanTelemetry }): JSX.Element {
  return (
    <section className="sim-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">Alchm Projection</h2>
        <SystemBadge system="alchm" variant="chip" />
      </div>
      <p className="text-xs italic text-white/55">{telemetry.hermeticOperationLabel} — {telemetry.hermeticPrinciple}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <AxisBar label="Fire" share={telemetry.elemental.Fire} color="bg-amber-400" />
        <AxisBar label="Water" share={telemetry.elemental.Water} color="bg-sky-400" />
        <AxisBar label="Earth" share={telemetry.elemental.Earth} color="bg-emerald-400" />
        <AxisBar label="Air" share={telemetry.elemental.Air} color="bg-violet-300" />
      </div>
      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 font-mono text-[11px] sm:grid-cols-5">
        <div><span className="block text-[10px] text-white/40">Heat</span>{telemetry.thermodynamics.heat}</div>
        <div><span className="block text-[10px] text-white/40">Entropy</span>{telemetry.thermodynamics.entropy}</div>
        <div><span className="block text-[10px] text-white/40">Reactivity</span>{telemetry.thermodynamics.reactivity}</div>
        <div><span className="block text-[10px] text-white/40">Kalchm</span>{telemetry.thermodynamics.kalchm}</div>
        <div><span className="block text-[10px] text-white/40">Monica</span>{telemetry.thermodynamics.monica}</div>
      </div>
    </section>
  );
}

export function PanTelemetryPanel({ telemetry }: { readonly telemetry: PanTelemetry }): JSX.Element {
  return (
    <aside className="grid gap-4 lg:grid-cols-2" aria-label="Live pan physics and alchemical readout">
      <RealPhysicsCard telemetry={telemetry} />
      <AlchmProjectionCard telemetry={telemetry} />
    </aside>
  );
}
