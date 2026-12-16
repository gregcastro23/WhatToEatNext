"use client";

import { RefreshCw, Sparkles } from "lucide-react";
import React from "react";
import type { ClientNatalPreview } from "@/utils/astrology/clientNatalPreview";

const ELEMENT_BAR_STYLES = [
  { key: "Fire", label: "Fire", barClass: "bg-amber-400" },
  { key: "Earth", label: "Earth", barClass: "bg-emerald-400" },
  { key: "Air", label: "Air", barClass: "bg-purple-400" },
  { key: "Water", label: "Water", barClass: "bg-sky-400" },
] as const;

export function AgentsSyncBanner({
  busy,
  syncingAgents,
  onImport,
}: {
  busy: boolean;
  syncingAgents: boolean;
  onImport: () => void;
}): React.JSX.Element {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-purple-500/[0.06] px-4 py-3">
      <div className="text-xs text-white/70">
        Already configured your chart on{" "}
        <span className="font-semibold text-purple-300">agents.alchm.kitchen</span>?
      </div>
      <button
        type="button"
        onClick={onImport}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-500/15 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-purple-200 hover:bg-purple-500/25 transition-colors disabled:opacity-50"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${syncingAgents ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        {syncingAgents ? "Importing..." : "Import Chart from Planetary Agents"}
      </button>
    </div>
  );
}

function PreviewSignCard({
  label,
  labelClass,
  sign,
  degreeText,
}: {
  label: string;
  labelClass: string;
  sign: string;
  degreeText: string;
}): React.JSX.Element {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
      <div className={`font-mono text-[10px] uppercase ${labelClass}`}>{label}</div>
      <div className="mt-0.5 text-sm font-bold text-white capitalize">{sign}</div>
      <div className="font-mono text-[10px] text-white/45">{degreeText}</div>
    </div>
  );
}

export function ProfileChartEditorLivePreview({
  livePreview,
}: {
  livePreview: ClientNatalPreview;
}): React.JSX.Element {
  return (
    <div
      data-testid="live-chart-preview"
      className="rounded-2xl border border-purple-500/25 bg-white/[0.03] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-purple-300 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Live Blueprint Preview
        </span>
        <span className="font-mono text-[11px] text-white/60">
          {livePreview.dominantElement} · {livePreview.dominantModality} ·{" "}
          {livePreview.isDiurnal ? "Day Sect" : "Night Sect"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <PreviewSignCard
          label="Sun"
          labelClass="text-amber-400"
          sign={livePreview.sunSign}
          degreeText={`${livePreview.sunDegree.toFixed(1)}°`}
        />
        <PreviewSignCard
          label="Moon"
          labelClass="text-sky-300"
          sign={livePreview.moonSign}
          degreeText={`${livePreview.moonDegree.toFixed(1)}°`}
        />
        <PreviewSignCard
          label="Rising"
          labelClass="text-purple-300"
          sign={livePreview.risingSign}
          degreeText={`${livePreview.risingDegree.toFixed(1)}° ASC`}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {ELEMENT_BAR_STYLES.map((item) => {
          const pct = Math.round(livePreview.elementalBalance[item.key] * 100);
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-white/60">
                <span>{item.label}</span>
                <span>{pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.barClass}`}
                  style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
