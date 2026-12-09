"use client";

import React, { type JSX } from "react";
import type { KineticMetrics } from "@/calculations/kinetics";
import type { AlchemicalPillar } from "@/constants/alchemicalPillars";
import type { AlchemicalProperties } from "@/types/alchemy";
import type { CookingMethodKineticProfile } from "@/types/cookingMethod";

const CHART_RING = "rgba(255,255,255,0.14)";
const CHART_SPOKE = "rgba(255,255,255,0.22)";

export function classifyMonica(
  monica: number | null,
): { label: string; color: string; bgColor: string; badgeColor: string } {
  if (monica === null || Number.isNaN(monica)) {
    return { label: "Undefined", color: "text-alchm-fg-mute", bgColor: "border-alchm-line-hi bg-white/[0.03]", badgeColor: "bg-alchm-fg-faint" };
  }
  if (monica > 10) return { label: "Highly Volatile", color: "text-red-300", bgColor: "border-red-400/35 bg-red-500/10", badgeColor: "bg-red-400" };
  if (monica > 5) return { label: "Volatile", color: "text-orange-300", bgColor: "border-orange-400/35 bg-orange-500/10", badgeColor: "bg-orange-400" };
  if (monica > 2) return { label: "Transformative", color: "text-amber-300", bgColor: "border-amber-400/35 bg-amber-500/10", badgeColor: "bg-amber-400" };
  if (monica > 1) return { label: "Balanced", color: "text-emerald-300", bgColor: "border-emerald-400/35 bg-emerald-500/10", badgeColor: "bg-emerald-400" };
  if (monica > 0.5) return { label: "Stable", color: "text-sky-300", bgColor: "border-sky-400/35 bg-sky-500/10", badgeColor: "bg-sky-400" };
  return { label: "Very Stable", color: "text-indigo-300", bgColor: "border-indigo-400/35 bg-indigo-500/10", badgeColor: "bg-indigo-400" };
}

export function VolatilityBadge({ monica }: { monica: number | null }): JSX.Element {
  const cls = classifyMonica(monica);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase leading-none tracking-[0.08em] ${cls.bgColor} ${cls.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cls.badgeColor}`} />
      {cls.label}
    </span>
  );
}

function formatKalchm(kalchm: number | null): { display: string; lnK: string | null } {
  if (kalchm === null || !Number.isFinite(kalchm) || kalchm <= 0) {
    return { display: "N/A", lnK: null };
  }
  const lnK = Math.log(kalchm);
  if (kalchm >= 10000 || kalchm < 0.01) {
    return { display: kalchm.toExponential(2), lnK: lnK.toFixed(2) };
  }
  return { display: kalchm.toFixed(3), lnK: lnK.toFixed(2) };
}

function computeRadarGeometry(
  profile: CookingMethodKineticProfile,
  size: number,
): Array<{ x: number; y: number; lx: number; ly: number; label: string }> {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.38;
  const axes = [
    { label: "V", value: profile.voltage },
    { label: "I", value: profile.current },
    { label: "Vel", value: profile.velocityFactor },
    { label: "F", value: profile.forceImpact },
    { label: "Mom", value: profile.momentumRetention },
    { label: "R", value: profile.resistance },
  ];
  const step = (2 * Math.PI) / axes.length;
  return axes.map((a, i) => {
    const angle = -Math.PI / 2 + i * step;
    return {
      x: cx + r * a.value * Math.cos(angle),
      y: cy + r * a.value * Math.sin(angle),
      lx: cx + (r + 12) * Math.cos(angle),
      ly: cy + (r + 12) * Math.sin(angle),
      label: a.label,
    };
  });
}

function KineticRadar({ profile, size = 180 }: { profile: CookingMethodKineticProfile; size?: number }): JSX.Element {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.38;
  const points = computeRadarGeometry(profile, size);
  const angleStep = (2 * Math.PI) / points.length;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-sm">
      {[0.25, 0.5, 0.75, 1.0].map((ring) => (
        <polygon
          key={ring}
          points={points.map((_, i) => `${cx + r * ring * Math.cos(-Math.PI / 2 + i * angleStep)},${cy + r * ring * Math.sin(-Math.PI / 2 + i * angleStep)}`).join(" ")}
          fill="none"
          stroke={CHART_RING}
          strokeWidth="0.5"
        />
      ))}
      {points.map((_, i) => (
        <line key={i} x1={cx} y1={cy} x2={cx + r * Math.cos(-Math.PI / 2 + i * angleStep)} y2={cy + r * Math.sin(-Math.PI / 2 + i * angleStep)} stroke={CHART_SPOKE} strokeWidth="0.5" />
      ))}
      <polygon points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="rgba(192, 140, 255, 0.2)" stroke="#C08CFF" strokeWidth="1.5" />
      {points.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="2.5" fill="#C08CFF" />
          <text x={p.lx} y={p.ly} textAnchor="middle" dominantBaseline="middle" className="fill-alchm-fg-mute text-[8px] font-bold">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

export interface MethodAlchemyTabData {
  gregsEnergy: number;
  kalchm: number;
  monica: number | null;
  monicaClass: { label: string; color: string; bgColor: string; badgeColor: string };
  kinetics: KineticMetrics | null;
  kProfile: CookingMethodKineticProfile | null;
  optimalConditions: { planetaryHours: string[]; lunarPhases: string[] } | null;
  thermodynamicProperties: { heat: number; entropy: number; reactivity: number } | undefined;
  alchemicalProperties: AlchemicalProperties;
  pillar: AlchemicalPillar | undefined;
}

function ThermoScalarsCard({ thermo }: { thermo: { heat: number; entropy: number; reactivity: number } }): JSX.Element {
  const metrics = [
    { name: "Heat", value: thermo.heat, icon: "🔥", color: "bg-red-500", desc: "Active energy" },
    { name: "Entropy", value: thermo.entropy, icon: "🌀", color: "bg-orange-500", desc: "System disorder" },
    { name: "Reactivity", value: thermo.reactivity, icon: "⚡", color: "bg-pink-500", desc: "Change potential" },
  ];
  return (
    <div className="rounded-xl border border-white/10 bg-transparent p-5 shadow-sm">
      <h4 className="mb-1 text-sm font-bold text-gray-300">Heat · Entropy · Reactivity</h4>
      <p className="mb-4 text-[11px] text-gray-500">Dimensionless 0–1 correspondence scalars.</p>
      <div className="space-y-3">
        {metrics.map(({ name, value, icon, color, desc }) => (
          <div key={name} className="flex items-center gap-3">
            <span className="w-8 text-center text-xl">{icon}</span>
            <div className="w-20"><div className="text-sm font-bold text-gray-300">{name}</div><div className="text-[10px] text-gray-400">{desc}</div></div>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
            </div>
            <div className="w-16 text-right font-mono text-sm font-semibold tabular-nums text-gray-400">{value.toFixed(3)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EsmsMatrixCard({ esms }: { esms: AlchemicalProperties }): JSX.Element {
  const cells = [
    { name: "Spirit", value: esms.Spirit, color: "bg-yellow-400", icon: "✨" },
    { name: "Essence", value: esms.Essence, color: "bg-blue-400", icon: "💫" },
    { name: "Matter", value: esms.Matter, color: "bg-green-500", icon: "🌿" },
    { name: "Substance", value: esms.Substance, color: "bg-purple-400", icon: "🔮" },
  ];
  return (
    <div className="rounded-xl border border-purple-400/25 p-5">
      <h4 className="mb-3 text-sm font-bold text-gray-300">Alchemical Matrix (ESMS)</h4>
      <div className="grid grid-cols-4 gap-3">
        {cells.map(({ name, value, color, icon }) => (
          <div key={name} className="text-center">
            <div className="text-lg">{icon}</div>
            <div className="mt-1 text-xs font-semibold text-gray-400">{name}</div>
            <div className="text-lg font-black tabular-nums text-gray-200">{value.toFixed(2)}</div>
            <div className="mx-auto mt-1 h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, ((value + 5) / 10) * 100))}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CircuitAnalogueRow({ method }: { method: MethodAlchemyTabData }): JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {method.kProfile && (
        <div className="rounded-xl border border-white/10 p-5">
          <h4 className="mb-2 text-sm font-bold text-gray-300">Circuit analogue — method profile</h4>
          <div className="flex justify-center"><KineticRadar profile={method.kProfile} size={180} /></div>
        </div>
      )}
      {method.kinetics && (
        <div className="rounded-xl border border-white/10 p-5">
          <h4 className="mb-3 text-sm font-bold text-gray-300">Circuit analogue — sky-modulated</h4>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Power I·V·(1−R)", value: method.kinetics.power, color: "text-indigo-400" },
              { label: "Force magnitude", value: method.kinetics.forceMagnitude, color: "text-pink-400" },
              { label: "Charge", value: method.kinetics.charge, color: "text-green-400" },
              { label: "Kinetic resistance", value: method.kinetics.kineticResistance ?? method.kinetics.inertia, color: "text-gray-300" },
            ].map(({ label, value, color }) => (
              <div key={label}><div className="text-[10px] text-gray-500">{label}</div><div className={`text-lg font-black tabular-nums ${color}`}>{value.toFixed(3)}</div></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function MethodAlchemyTabPanel({ method }: { method: MethodAlchemyTabData }): JSX.Element {
  const kalchmFmt = formatKalchm(method.kalchm);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-400/25 bg-violet-500/[0.06] p-4">
        <h4 className="text-sm font-bold text-violet-200">Alchemical layer</h4>
        <p className="mt-1 text-[11px] leading-relaxed text-gray-400">
          Dimensionless correspondence quantities derived from live planetary positions and the method&apos;s alchemical pillar. They feed recommendation ranking without altering physical temperatures or cooking times.
        </p>
      </div>

      {method.thermodynamicProperties && <ThermoScalarsCard thermo={method.thermodynamicProperties} />}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 p-4 text-center">
          <div className="mb-1 text-xs text-gray-500">Greg&apos;s Energy</div>
          <div className={`text-2xl font-black tabular-nums ${method.gregsEnergy >= 0 ? "text-green-500" : "text-red-500"}`}>
            {method.gregsEnergy >= 0 ? "+" : ""}{method.gregsEnergy.toFixed(3)}
          </div>
          <div className="mt-1 text-[10px] text-gray-400">H − (S × R)</div>
        </div>
        <div className="overflow-hidden rounded-xl border border-white/10 p-4 text-center">
          <div className="mb-1 text-xs text-gray-500">Kalchm</div>
          <div className="break-all text-2xl font-black tabular-nums text-purple-400">{kalchmFmt.display}</div>
          <div className="mt-1 text-[10px] text-gray-400">Equilibrium K{kalchmFmt.lnK !== null && <> · ln K = {kalchmFmt.lnK}</>}</div>
        </div>
        <div className="rounded-xl border border-white/10 p-4 text-center">
          <div className="mb-1 text-xs text-gray-500">Monica</div>
          <div className={`text-xl font-black tabular-nums ${method.monicaClass.color}`}>
            {method.monica !== null && !Number.isNaN(method.monica) ? method.monica.toFixed(3) : "N/A"}
          </div>
          <div className="mt-1"><VolatilityBadge monica={method.monica} /></div>
        </div>
      </div>

      <EsmsMatrixCard esms={method.alchemicalProperties} />
      {(method.kProfile ?? method.kinetics) && <CircuitAnalogueRow method={method} />}
    </div>
  );
}
