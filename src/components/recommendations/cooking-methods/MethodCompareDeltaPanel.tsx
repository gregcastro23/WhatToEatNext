"use client";

import React, { type JSX } from "react";
import {
  ELEMENT_ACCENT,
  elementAccent,
  InstrumentLabel,
} from "@/components/recommendations/instrument";
import type { MethodPhysicsMetrics } from "@/lib/cooking/methodMetrics";
import {
  formatOverallScore,
  type ScoredCookingMethodV2,
} from "@/lib/cookingMethods/scoreTypes";
import type { ElementalProperties } from "@/types/alchemy";
import { elementalSignature } from "@/utils/elemental/signature";

export interface ComparableMethodItem {
  id: string;
  name: string;
  elementalEffect: ElementalProperties;
  monica: number | null;
  gregsEnergy: number;
  kalchm: number;
  thermodynamicProperties?: {
    heat: number;
    entropy: number;
    reactivity: number;
  };
  kinetics?: {
    power: number;
    kineticResistance?: number;
  } | null;
  physicsMetrics: MethodPhysicsMetrics | null;
  v2Score: ScoredCookingMethodV2;
}

const CHART_RING = "rgba(255,255,255,0.14)";
const CHART_SPOKE = "rgba(255,255,255,0.22)";
const SPIDER_AXES: ReadonlyArray<keyof ElementalProperties> = ["Fire", "Air", "Water", "Earth"];

function SpiderGraticule({ cx, cy, r }: { cx: number; cy: number; r: number }): JSX.Element {
  const angleStep = (2 * Math.PI) / SPIDER_AXES.length;
  const angleAt = (i: number): number => -Math.PI / 2 + i * angleStep;

  return (
    <>
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon
          key={ring}
          points={SPIDER_AXES.map((_, i) => `${cx + r * ring * Math.cos(angleAt(i))},${cy + r * ring * Math.sin(angleAt(i))}`).join(" ")}
          fill="none"
          stroke={CHART_RING}
          strokeWidth="0.5"
        />
      ))}
      {SPIDER_AXES.map((key, i) => (
        <g key={key}>
          <line x1={cx} y1={cy} x2={cx + r * Math.cos(angleAt(i))} y2={cy + r * Math.sin(angleAt(i))} stroke={CHART_SPOKE} strokeWidth="0.5" />
          <text
            x={cx + (r + 16) * Math.cos(angleAt(i))}
            y={cy + (r + 16) * Math.sin(angleAt(i))}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={ELEMENT_ACCENT[key]}
            className="font-mono text-[9px] uppercase"
          >
            {key}
          </text>
        </g>
      ))}
    </>
  );
}

function ElementalSpiderCompare({
  a,
  b,
  accentA,
  accentB,
  size = 180,
}: {
  a: ElementalProperties;
  b: ElementalProperties;
  accentA: string;
  accentB: string;
  size?: number;
}): JSX.Element {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.36;
  const angleStep = (2 * Math.PI) / SPIDER_AXES.length;
  const trace = (effect: ElementalProperties): string =>
    SPIDER_AXES.map((key, i) => {
      const ang = -Math.PI / 2 + i * angleStep;
      const val = effect[key] ?? 0;
      return `${cx + r * val * Math.cos(ang)},${cy + r * val * Math.sin(ang)}`;
    }).join(" ");

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Elemental signatures compared">
      <SpiderGraticule cx={cx} cy={cy} r={r} />
      <polygon points={trace(a)} fill={`${accentA}22`} stroke={accentA} strokeWidth="1.5" />
      <polygon points={trace(b)} fill="none" stroke={accentB} strokeWidth="1.5" strokeDasharray="4 2" />
    </svg>
  );
}

function DeltaMetricRow({
  label,
  aVal,
  bVal,
  fmt = (v: number): string => v.toFixed(3),
  absentNote = "not registered",
}: {
  label: string;
  aVal: number | null | undefined;
  bVal: number | null | undefined;
  fmt?: (v: number) => string;
  absentNote?: string;
}): JSX.Element {
  const aOk = typeof aVal === "number" && Number.isFinite(aVal);
  const bOk = typeof bVal === "number" && Number.isFinite(bVal);
  const diff = aOk && bOk ? bVal - aVal : null;

  return (
    <div className="grid grid-cols-[1fr_96px_1fr] items-center gap-3 border-b border-alchm-line py-2.5 last:border-0">
      <span className="flex items-baseline justify-between gap-2">
        <InstrumentLabel>{label}</InstrumentLabel>
        <span className={`font-mono text-[13px] font-bold tabular-nums ${aOk ? "text-alchm-fg" : "text-alchm-fg-faint"}`}>
          {aOk ? fmt(aVal) : "—"}
        </span>
      </span>
      <span className="text-center">
        {diff === null ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-alchm-fg-faint">{absentNote}</span>
        ) : (
          <span
            className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
              diff === 0
                ? "border-transparent text-alchm-fg-mute"
                : "border-alchm-violet/30 bg-alchm-violet/10 text-alchm-violet-bright"
            }`}
          >
            {diff > 0 ? "+" : ""}
            {fmt(diff)}
          </span>
        )}
      </span>
      <span className="flex items-baseline justify-between gap-2">
        <span className={`font-mono text-[13px] font-bold tabular-nums ${bOk ? "text-alchm-fg" : "text-alchm-fg-faint"}`}>
          {bOk ? fmt(bVal) : "—"}
        </span>
        <InstrumentLabel>{label}</InstrumentLabel>
      </span>
    </div>
  );
}

function MatchMetricRow({
  label,
  aText,
  bText,
}: {
  label: string;
  aText: string;
  bText: string;
}): JSX.Element {
  return (
    <div className="grid grid-cols-[1fr_96px_1fr] items-center gap-3 border-b border-alchm-line py-2.5 last:border-0">
      <span className="flex items-baseline justify-between gap-2">
        <InstrumentLabel>{label}</InstrumentLabel>
        <span className="font-mono text-[13px] font-bold capitalize text-alchm-fg">{aText}</span>
      </span>
      <span className="text-center font-mono text-[10px] uppercase tracking-[0.1em] text-alchm-fg-mute">
        {aText === bText ? "same" : "differs"}
      </span>
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-[13px] font-bold capitalize text-alchm-fg">{bText}</span>
        <InstrumentLabel>{label}</InstrumentLabel>
      </span>
    </div>
  );
}

function PhysicalCompareSection({ a, b }: { a: ComparableMethodItem; b: ComparableMethodItem }): JSX.Element {
  const pmA = a.physicsMetrics;
  const pmB = b.physicsMetrics;
  return (
    <div>
      <InstrumentLabel className="text-sky-300">Physical</InstrumentLabel>
      <div className="mt-2">
        <MatchMetricRow label="Paced by" aText={pmA?.rateLimiter.replace(/-/g, " ") ?? "—"} bText={pmB?.rateLimiter.replace(/-/g, " ") ?? "—"} />
        <DeltaMetricRow label="Medium °F" aVal={pmA?.medium.fahrenheit} bVal={pmB?.medium.fahrenheit} fmt={(v) => `${Math.round(v)}°F`} absentNote="no profile" />
        <DeltaMetricRow label="Transfer h" aVal={pmA?.transfer?.typical} bVal={pmB?.transfer?.typical} fmt={(v) => `${Math.round(v).toLocaleString()}`} absentNote="not heat-limited" />
        <DeltaMetricRow label="To core" aVal={pmA?.reference.result?.minutes} bVal={pmB?.reference.result?.minutes} fmt={(v) => `${v.toFixed(0)} min`} absentNote="no reference" />
        <MatchMetricRow label="Browning" aText={pmA?.browning.available ? "reachable" : "unreachable"} bText={pmB?.browning.available ? "reachable" : "unreachable"} />
      </div>
    </div>
  );
}

function AlchemicalCompareSection({ a, b }: { a: ComparableMethodItem; b: ComparableMethodItem }): JSX.Element {
  const fmtScore = (v: number): string => formatOverallScore(v);
  return (
    <div>
      <InstrumentLabel className="text-alchm-violet-bright">Overall Score &amp; Alchemical Breakdown</InstrumentLabel>
      <div className="mt-2">
        <DeltaMetricRow label="Overall Score" aVal={a.v2Score.overallScore} bVal={b.v2Score.overallScore} fmt={fmtScore} />
        <DeltaMetricRow label="Elemental" aVal={a.v2Score.breakdown.elemental} bVal={b.v2Score.breakdown.elemental} fmt={fmtScore} />
        <DeltaMetricRow label="ESMS" aVal={a.v2Score.breakdown.esms} bVal={b.v2Score.breakdown.esms} fmt={fmtScore} />
        <DeltaMetricRow label="Thermo · Kinetic" aVal={a.v2Score.breakdown.thermodynamicKinetic} bVal={b.v2Score.breakdown.thermodynamicKinetic} fmt={fmtScore} />
        <DeltaMetricRow label="Kinetic resistance" aVal={a.v2Score.kineticResistance} bVal={b.v2Score.kineticResistance} />
        <DeltaMetricRow label="Monica" aVal={a.monica} bVal={b.monica} />
        <DeltaMetricRow label="Greg's energy" aVal={a.gregsEnergy} bVal={b.gregsEnergy} />
        <DeltaMetricRow label="Circuit power" aVal={a.kinetics?.power} bVal={b.kinetics?.power} fmt={(v) => v.toFixed(4)} absentNote="no kinetic profile" />
      </div>
    </div>
  );
}

function CompareSpiderLegend({
  a,
  b,
  accentA,
  accentB,
}: {
  a: ComparableMethodItem;
  b: ComparableMethodItem;
  accentA: string;
  accentB: string;
}): JSX.Element {
  return (
    <div className="flex flex-col items-center gap-3 pt-2">
      <ElementalSpiderCompare a={a.elementalEffect} b={b.elementalEffect} accentA={accentA} accentB={accentB} size={180} />
      <div className="flex gap-5">
        <span className="flex items-center gap-2"><span className="h-0.5 w-4" style={{ backgroundColor: accentA }} /><InstrumentLabel>{a.name.replace(/_/g, " ")}</InstrumentLabel></span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-4 border-t-2 border-dashed" style={{ borderColor: accentB }} /><InstrumentLabel>{b.name.replace(/_/g, " ")}</InstrumentLabel></span>
      </div>
    </div>
  );
}

export function MethodCompareDeltaPanel({
  a, b, selectedCount, onClose,
}: {
  a: ComparableMethodItem | null;
  b: ComparableMethodItem | null;
  selectedCount: number;
  onClose: () => void;
}): JSX.Element {
  if (!a || !b) {
    return (
      <div className="rounded-alchm border border-dashed border-alchm-line-hi bg-white/[0.02] p-8 text-center">
        <p className="text-sm text-alchm-fg-dim">Select exactly two methods to compare by clicking their rows.</p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-alchm-fg-mute">Selected {selectedCount}/2</p>
      </div>
    );
  }
  const accentA = elementAccent(elementalSignature(a.elementalEffect).dominant);
  const accentB = elementAccent(elementalSignature(b.elementalEffect).dominant);
  return (
    <div className="space-y-5 rounded-alchm border border-alchm-line bg-white/[0.02] p-5 backdrop-blur-xl md:p-6">
      <div className="flex items-center justify-between">
        <InstrumentLabel>Delta view</InstrumentLabel>
        <button type="button" onClick={onClose} className="font-mono text-[10px] uppercase tracking-[0.1em] text-alchm-fg-mute transition-colors hover:text-alchm-fg-dim">Close compare</button>
      </div>
      <div className="grid grid-cols-[1fr_96px_1fr] gap-3">
        <div className="border-b-2 pb-2 text-center" style={{ borderColor: accentA }}><h3 className="font-display text-2xl capitalize leading-none text-alchm-fg">{a.name.replace(/_/g, " ")}</h3></div>
        <div className="flex items-end justify-center border-b border-alchm-line pb-2"><InstrumentLabel>Δ</InstrumentLabel></div>
        <div className="border-b-2 pb-2 text-center" style={{ borderColor: accentB }}><h3 className="font-display text-2xl capitalize leading-none text-alchm-fg">{b.name.replace(/_/g, " ")}</h3></div>
      </div>
      <PhysicalCompareSection a={a} b={b} />
      <AlchemicalCompareSection a={a} b={b} />
      <CompareSpiderLegend a={a} b={b} accentA={accentA} accentB={accentB} />
    </div>
  );
}
