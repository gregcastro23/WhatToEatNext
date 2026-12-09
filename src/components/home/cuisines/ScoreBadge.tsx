"use client";

import React, { type JSX } from "react";
import {
  formatOverallScore,
  type CuisineSubScoreBreakdown,
  type ScoreTier,
  type ScoreTierLabel,
} from "@/lib/cuisines/scoreScale";

const TIER_STYLES: Readonly<Record<ScoreTier, string>> = {
  S: "bg-emerald-500/15 text-emerald-200 border-emerald-400/50",
  A: "bg-purple-500/15 text-purple-200 border-purple-400/50",
  B: "bg-amber-500/15 text-amber-200 border-amber-400/50",
  C: "bg-slate-600/20 text-slate-300 border-slate-400/40",
};

const SUB_SCORE_AXES: ReadonlyArray<{
  key: keyof CuisineSubScoreBreakdown;
  label: string;
  color: string;
}> = [
  { key: "elemental", label: "Elemental", color: "#fb923c" },
  { key: "esms", label: "ESMS", color: "#c084fc" },
  { key: "planetaryTransit", label: "Transit", color: "#38bdf8" },
  { key: "seasonal", label: "Seasonal", color: "#34d399" },
  { key: "culturalCoherence", label: "Cultural", color: "#fbbf24" },
];

export function OverallScoreBadge({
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
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono tabular-nums ${tone} ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      }`}
      aria-label={`Overall Score ${formatOverallScore(score)}, ${tier} ${tierLabel}`}
    >
      <span className="font-black text-white">{formatOverallScore(score)}</span>
      <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">
        {tier} · {tierLabel}
      </span>
    </div>
  );
}

export function SubScoreBreakdownPanel({
  breakdown,
  compact = false,
}: {
  breakdown: CuisineSubScoreBreakdown;
  compact?: boolean;
}): JSX.Element {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-white/60 tabular-nums">
        <span>Elem {formatOverallScore(breakdown.elemental)}</span>
        <span>·</span>
        <span>ESMS {formatOverallScore(breakdown.esms)}</span>
        <span>·</span>
        <span>Transit {formatOverallScore(breakdown.planetaryTransit)}</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 pt-1">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-purple-300/70">
        Score Breakdown
      </p>
      {SUB_SCORE_AXES.map(({ key, label, color }) => {
        const value = Math.max(0, Math.min(100, breakdown[key]));
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-[10px] font-medium uppercase tracking-wider text-white/50">
              {label}
            </span>
            <svg
              viewBox="0 0 100 4"
              preserveAspectRatio="none"
              className="h-1.5 flex-1 rounded-full bg-white/5"
              aria-hidden
            >
              <rect x="0" y="0" width={value} height="4" rx="2" fill={color} />
            </svg>
            <span className="w-9 text-right font-mono text-[10px] tabular-nums text-white/75">
              {formatOverallScore(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
