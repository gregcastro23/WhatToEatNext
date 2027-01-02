"use client";

/**
 * Presentation subcomponents for AdminSessionPromptPanel.
 * Keeps control rows compact, accessible, and styled for both light `/admin`
 * and dark `/admin/dashboard` surfaces.
 *
 * @file src/components/admin/AdminSessionPromptControls.tsx
 */

import React from "react";
import type {
  AdminSessionMode,
  PromptBudget,
  PromptModeOverride,
} from "@/lib/adminPromptComposer";
import type { PriorityTier } from "@/lib/api/parsers/deploymentStateParser";
import type { DeploymentTelemetryEvent } from "@/lib/deploymentTelemetry";

export type PanelTheme = "light" | "dark";

export interface ThemePalette {
  readonly surface: string;
  readonly headerBorder: string;
  readonly titleText: string;
  readonly mutedText: string;
  readonly subSurface: string;
  readonly inputClass: string;
  readonly btnGhost: string;
  readonly btnPrimary: string;
  readonly preClass: string;
  readonly accentColor: string;
}

export function getThemePalette(theme: PanelTheme): ThemePalette {
  if (theme === "dark") {
    return {
      surface: "rounded-xl border border-white/10 bg-[#0d0a16]/90 text-gray-100 shadow-lg",
      headerBorder: "border-white/10",
      titleText: "text-gray-100",
      mutedText: "text-gray-400",
      subSurface: "border-white/10 bg-white/[0.03]",
      inputClass:
        "w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-gray-100 placeholder:text-gray-500 focus:border-violet-400 focus:outline-none",
      btnGhost:
        "rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-gray-200 hover:bg-white/10 disabled:opacity-50",
      btnPrimary:
        "rounded-lg bg-violet-500 px-3 py-1 text-[11px] font-semibold text-white hover:bg-violet-400 disabled:opacity-50",
      preClass:
        "max-h-72 overflow-auto rounded-lg border border-white/10 bg-black/60 p-3 font-mono text-[11px] leading-relaxed text-violet-100",
      accentColor: "#a78bfa",
    };
  }
  return {
    surface: "rounded-xl border border-gray-200 bg-white text-gray-900 shadow-sm",
    headerBorder: "border-gray-100",
    titleText: "text-gray-900",
    mutedText: "text-gray-500",
    subSurface: "border-gray-200 bg-gray-50/70",
    inputClass:
      "w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:outline-none",
    btnGhost:
      "rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50",
    btnPrimary:
      "rounded-lg bg-purple-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-purple-800 disabled:opacity-50",
    preClass:
      "max-h-72 overflow-auto rounded-lg border border-gray-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100",
    accentColor: "#7c3aed",
  };
}

export function severityPillClass(tier: PriorityTier, theme: PanelTheme): string {
  const dark = theme === "dark";
  if (tier === "P0") {
    return dark
      ? "border-rose-500/40 bg-rose-500/20 text-rose-200"
      : "border-rose-200 bg-rose-50 text-rose-800";
  }
  if (tier === "P1") {
    return dark
      ? "border-amber-500/40 bg-amber-500/20 text-amber-200"
      : "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (tier === "P2") {
    return dark
      ? "border-sky-500/40 bg-sky-500/20 text-sky-200"
      : "border-sky-200 bg-sky-50 text-sky-800";
  }
  return dark
    ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-200"
    : "border-emerald-200 bg-emerald-50 text-emerald-800";
}

export function SeverityStrip({
  counts,
  mode,
  severity,
  estimatedTokens,
  scrubbedCount,
  theme,
}: {
  readonly counts: Readonly<Record<"P0" | "P1" | "P2", number>>;
  readonly mode: AdminSessionMode;
  readonly severity: PriorityTier;
  readonly estimatedTokens: number;
  readonly scrubbedCount: number;
  readonly theme: PanelTheme;
}): React.JSX.Element {
  const hasFaults = counts.P0 + counts.P1 + counts.P2 > 0;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {counts.P0 > 0 && (
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${severityPillClass("P0", theme)}`}>
          P0 · {counts.P0}
        </span>
      )}
      {counts.P1 > 0 && (
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${severityPillClass("P1", theme)}`}>
          P1 · {counts.P1}
        </span>
      )}
      {counts.P2 > 0 && (
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${severityPillClass("P2", theme)}`}>
          P2 · {counts.P2}
        </span>
      )}
      {!hasFaults && (
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${severityPillClass("P3", theme)}`}>
          Nominal · P3
        </span>
      )}
      <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${severityPillClass(severity, theme)}`}>
        {mode}
      </span>
      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
        Secrets scrubbed: {scrubbedCount}
      </span>
      <span className={`font-mono text-[10px] ${getThemePalette(theme).mutedText}`}>
        ~{estimatedTokens} tok
      </span>
    </div>
  );
}

function IssueRow({
  event,
  tier,
  checked,
  onToggle,
  theme,
}: {
  readonly event: DeploymentTelemetryEvent;
  readonly tier: PriorityTier;
  readonly checked: boolean;
  readonly onToggle: (id: string) => void;
  readonly theme: PanelTheme;
}): React.JSX.Element {
  const palette = getThemePalette(theme);
  return (
    <li className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs ${palette.subSurface}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(): void => onToggle(event.id)}
        aria-label={`Include issue ${event.headline}`}
        style={{ accentColor: palette.accentColor }}
        className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer rounded"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded border px-1.5 py-0 font-mono text-[9px] font-bold ${severityPillClass(tier, theme)}`}>{tier}</span>
          <span className={`font-mono text-[10px] ${palette.mutedText}`}>{event.kind}</span>
          {event.count > 1 && <span className={`font-mono text-[10px] ${palette.mutedText}`}>×{event.count}</span>}
          {event.latencyMs !== undefined && <span className={`font-mono text-[10px] ${palette.mutedText}`}>{event.latencyMs}ms</span>}
        </div>
        <p className={`mt-0.5 truncate font-mono text-[11px] font-semibold ${palette.titleText}`} title={event.headline}>{event.headline}</p>
        <p className={`truncate text-[11px] ${palette.mutedText}`} title={event.detail}>{event.detail}</p>
      </div>
    </li>
  );
}

export function IssueToggleList({
  items,
  excludedIds,
  onToggle,
  theme,
}: {
  readonly items: ReadonlyArray<{ readonly event: DeploymentTelemetryEvent; readonly tier: PriorityTier }>;
  readonly excludedIds: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  readonly theme: PanelTheme;
}): React.JSX.Element {
  const palette = getThemePalette(theme);
  if (items.length === 0) {
    return (
      <div className={`rounded-lg border border-dashed px-3 py-2.5 text-xs ${palette.subSurface} ${palette.mutedText}`}>
        No active runtime faults or failing probes captured — auto mode pivots to <span className="font-mono font-semibold">NEXT_TRACK_BUILD</span>.
      </div>
    );
  }
  return (
    <ul className="space-y-1.5" aria-label="Detected telemetry issues">
      {items.map(({ event, tier }): React.JSX.Element => (
        <IssueRow key={event.id} event={event} tier={tier} checked={!excludedIds.has(event.id)} onToggle={onToggle} theme={theme} />
      ))}
    </ul>
  );
}

const MODE_OPTIONS: ReadonlyArray<{ id: PromptModeOverride; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "urgent_fix", label: "Urgent Fix" },
  { id: "next_track", label: "Next Dev Track" },
];

const BUDGET_OPTIONS: ReadonlyArray<{ id: PromptBudget; label: string }> = [
  { id: "compact", label: "Compact (~1.2k)" },
  { id: "full", label: "Full (~3.5k)" },
];

export function ComposerToolbar({
  modeOverride,
  onModeChange,
  budget,
  onBudgetChange,
  operatorNote,
  onNoteChange,
  theme,
}: {
  readonly modeOverride: PromptModeOverride;
  readonly onModeChange: (next: PromptModeOverride) => void;
  readonly budget: PromptBudget;
  readonly onBudgetChange: (next: PromptBudget) => void;
  readonly operatorNote: string;
  readonly onNoteChange: (next: string) => void;
  readonly theme: PanelTheme;
}): React.JSX.Element {
  const palette = getThemePalette(theme);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Session mode override">
          {MODE_OPTIONS.map((opt): React.JSX.Element => (
            <button key={opt.id} type="button" aria-pressed={modeOverride === opt.id} onClick={(): void => onModeChange(opt.id)} className={modeOverride === opt.id ? palette.btnPrimary : palette.btnGhost}>{opt.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Token budget">
          {BUDGET_OPTIONS.map((opt): React.JSX.Element => (
            <button key={opt.id} type="button" aria-pressed={budget === opt.id} onClick={(): void => onBudgetChange(opt.id)} className={budget === opt.id ? palette.btnPrimary : palette.btnGhost}>{opt.label}</button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="sr-only">Operator context note</span>
        <input type="text" value={operatorNote} onChange={(e): void => onNoteChange(e.target.value)} placeholder="What were you doing when this happened, or what do you want built next?" className={palette.inputClass} />
      </label>
    </div>
  );
}
