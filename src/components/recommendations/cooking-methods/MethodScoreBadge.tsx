"use client";

import React, { type JSX } from "react";
import {
  formatOverallScore,
  type CookingMethodScoreBreakdown,
  type ScoreTier,
  type ScoreTierLabel,
} from "@/lib/cookingMethods/scoreTypes";

const TIER_STYLES: Readonly<Record<ScoreTier, string>> = {
  S: "bg-emerald-500/15 text-emerald-200 border-emerald-400/50",
  A: "bg-purple-500/15 text-purple-200 border-purple-400/50",
  B: "bg-amber-500/15 text-amber-200 border-amber-400/50",
  C: "bg-slate-600/20 text-slate-300 border-slate-400/40",
};

const AXIS_DEFS: ReadonlyArray<{
  key: keyof CookingMethodScoreBreakdown;
  label: string;
  shortLabel: string;
  color: string;
}> = [
  { key: "elemental", label: "Elemental", shortLabel: "Elem", color: "#fb923c" },
  { key: "esms", label: "ESMS", shortLabel: "ESMS", color: "#c084fc" },
  { key: "thermodynamicKinetic", label: "Thermo · Kinetic", shortLabel: "Thermo", color: "#34d399" },
  { key: "planetaryTransit", label: "Transit", shortLabel: "Transit", color: "#38bdf8" },
  { key: "seasonal", label: "Seasonal", shortLabel: "Season", color: "#fbbf24" },
];

export function MethodOverallScoreBadge({
  score,
  tier,
  tierLabel,
  compact = false,
}: {
  score: number;
  tier: ScoreTier;
  tierLabel: ScoreTierLabel;
  compact?: boolean;
}): JSX.Element {
  const tone = TIER_STYLES[tier];
  const formatted = formatOverallScore(score);
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono tabular-nums ${tone} ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      }`}
      aria-label={`Overall Score ${formatted}, ${tier} ${tierLabel}`}
    >
      <span className="font-black text-white">{formatted}</span>
      <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">
        {tier} · {tierLabel}
      </span>
    </div>
  );
}

function CompactAxisStrip({
  breakdown,
}: {
  breakdown: CookingMethodScoreBreakdown;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums text-alchm-fg-mute">
      {AXIS_DEFS.map(({ key, shortLabel }, idx) => (
        <React.Fragment key={key}>
          {idx > 0 && <span aria-hidden>·</span>}
          <span>
            {shortLabel} {formatOverallScore(breakdown[key])}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

export function MethodAxisBreakdownPanel({
  breakdown,
  compact = false,
}: {
  breakdown: CookingMethodScoreBreakdown;
  compact?: boolean;
}): JSX.Element {
  if (compact) return <CompactAxisStrip breakdown={breakdown} />;

  return (
    <div className="space-y-1.5 pt-1">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-purple-300/75">
        5-Axis Score Breakdown
      </p>
      {AXIS_DEFS.map(({ key, label, color }) => {
        const value = Math.max(0, Math.min(100, breakdown[key]));
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="w-28 shrink-0 text-[10px] font-medium uppercase tracking-wider text-alchm-fg-mute">
              {label}
            </span>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 flex-1 rounded-full bg-white/10" aria-hidden>
              <rect x="0" y="0" width={value} height="4" rx="2" fill={color} />
            </svg>
            <span className="w-10 text-right font-mono text-[10px] tabular-nums text-alchm-fg-dim">
              {formatOverallScore(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
