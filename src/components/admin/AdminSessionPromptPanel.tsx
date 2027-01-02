"use client";

/**
 * Built-in Admin Deployment State & Session Prompt Generator panel.
 *
 * @file src/components/admin/AdminSessionPromptPanel.tsx
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { classifyTelemetryEvent, composeAdminSessionPrompt, type PromptBudget, type PromptModeOverride } from "@/lib/adminPromptComposer";
import type { PriorityTier } from "@/lib/api/parsers/deploymentStateParser";
import { runDeploymentProbes, type DeploymentProbeReport } from "@/lib/deploymentProbes";
import { clearTelemetryEvents, installDeploymentTelemetry, subscribeTelemetry, type DeploymentTelemetryEvent } from "@/lib/deploymentTelemetry";
import { ComposerToolbar, getThemePalette, IssueToggleList, SeverityStrip, type PanelTheme } from "./AdminSessionPromptControls";

export interface AdminSessionPromptPanelProps {
  readonly theme?: PanelTheme;
  readonly defaultExpanded?: boolean;
}

function downloadMarkdown(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function copyText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !("clipboard" in navigator)) return Promise.resolve(false);
  return navigator.clipboard.writeText(text).then((): boolean => true).catch((): boolean => false);
}

function countBySeverity(
  triaged: ReadonlyArray<{ readonly event: DeploymentTelemetryEvent; readonly tier: PriorityTier }>,
  excludedIds: ReadonlySet<string>,
): Record<"P0" | "P1" | "P2", number> {
  const out: Record<"P0" | "P1" | "P2", number> = { P0: 0, P1: 0, P2: 0 };
  for (const item of triaged) {
    if (excludedIds.has(item.event.id)) continue;
    if (item.tier === "P0" || item.tier === "P1" || item.tier === "P2") out[item.tier] += 1;
  }
  return out;
}

function usePromptGeneratorState(): {
  readonly events: readonly DeploymentTelemetryEvent[];
  readonly probeReport: DeploymentProbeReport | null;
  readonly probing: boolean;
  readonly runProbes: (liveCheck: boolean) => Promise<void>;
} {
  const [events, setEvents] = useState<readonly DeploymentTelemetryEvent[]>([]);
  const [probeReport, setProbeReport] = useState<DeploymentProbeReport | null>(null);
  const [probing, setProbing] = useState(false);

  const runProbes = useCallback(async (liveCheck: boolean): Promise<void> => {
    setProbing(true);
    try {
      setProbeReport(await runDeploymentProbes({ includeLiveCrucibleCheck: liveCheck }));
    } finally {
      setProbing(false);
    }
  }, []);

  useEffect((): (() => void) => {
    installDeploymentTelemetry();
    const unsub = subscribeTelemetry((snapshot): void => setEvents(snapshot));
    runProbes(false).catch((): void => undefined);
    return unsub;
  }, [runProbes]);

  return { events, probeReport, probing, runProbes };
}

function PanelActions(p: {
  readonly probing: boolean;
  readonly copiedTag: "prompt" | "cli" | null;
  readonly onRunProbes: () => void;
  readonly onClear: () => void;
  readonly onCopyPrompt: () => void;
  readonly onCopyCli: () => void;
  readonly onDownload: () => void;
  readonly theme: PanelTheme;
}): React.JSX.Element {
  const pal = getThemePalette(p.theme);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={p.onRunProbes} disabled={p.probing} className={pal.btnGhost}>{p.probing ? "Probing…" : "Run Probes"}</button>
      <button type="button" onClick={p.onClear} className={pal.btnGhost}>Clear Faults</button>
      <button type="button" onClick={p.onCopyPrompt} className={pal.btnPrimary}>{p.copiedTag === "prompt" ? "Copied Prompt ✓" : "Copy Prompt"}</button>
      <button type="button" onClick={p.onCopyCli} className={pal.btnGhost}>{p.copiedTag === "cli" ? "Copied CLI ✓" : "Copy CLI Brief"}</button>
      <button type="button" onClick={p.onDownload} className={pal.btnGhost}>Download .md</button>
    </div>
  );
}

function PanelHeaderBar(p: {
  readonly theme: PanelTheme;
  readonly expanded: boolean;
  readonly bridgeLabel: string;
  readonly commitShort: string;
  readonly counts: Record<"P0" | "P1" | "P2", number>;
  readonly mode: ReturnType<typeof composeAdminSessionPrompt>["mode"];
  readonly severity: PriorityTier;
  readonly estimatedTokens: number;
  readonly scrubbedCount: number;
  readonly copiedTag: "prompt" | "cli" | null;
  readonly onCopyPrompt: () => void;
  readonly onToggleExpand: () => void;
}): React.JSX.Element {
  const pal = getThemePalette(p.theme);
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${p.expanded ? `border-b ${pal.headerBorder}` : ""}`}>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`text-sm font-bold ${pal.titleText}`}>Session Prompt Generator</h2>
          <span className={`font-mono text-[10px] ${pal.mutedText}`}>{p.bridgeLabel} · {p.commitShort}</span>
        </div>
        <SeverityStrip counts={p.counts} mode={p.mode} severity={p.severity} estimatedTokens={p.estimatedTokens} scrubbedCount={p.scrubbedCount} theme={p.theme} />
      </div>
      <div className="flex items-center gap-1.5">
        {!p.expanded && <button type="button" onClick={p.onCopyPrompt} className={pal.btnPrimary}>{p.copiedTag === "prompt" ? "Copied ✓" : "Copy Prompt"}</button>}
        <button type="button" onClick={p.onToggleExpand} aria-expanded={p.expanded} className={pal.btnGhost}>{p.expanded ? "Collapse ▲" : "Configure ▼"}</button>
      </div>
    </div>
  );
}

export function AdminSessionPromptPanel({ theme = "light", defaultExpanded = false }: AdminSessionPromptPanelProps): React.JSX.Element {
  const pal = getThemePalette(theme);
  const { events, probeReport, probing, runProbes } = usePromptGeneratorState();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [excludedIds, setExcludedIds] = useState<ReadonlySet<string>>(new Set());
  const [modeOverride, setModeOverride] = useState<PromptModeOverride>("auto");
  const [budget, setBudget] = useState<PromptBudget>("compact");
  const [operatorNote, setOperatorNote] = useState("");
  const [copiedTag, setCopiedTag] = useState<"prompt" | "cli" | null>(null);

  const triaged = useMemo((): ReadonlyArray<{ event: DeploymentTelemetryEvent; tier: PriorityTier }> => events.map((event) => ({ event, tier: classifyTelemetryEvent(event) })), [events]);
  const counts = useMemo((): Record<"P0" | "P1" | "P2", number> => countBySeverity(triaged, excludedIds), [triaged, excludedIds]);
  const composed = useMemo(() => composeAdminSessionPrompt({ events, excludedIssueIds: excludedIds, manifest: probeReport?.manifest ?? null, origin: probeReport?.browser.origin ?? "unknown", operatorNote, modeOverride, budget, sealDrift: probeReport?.bridge?.sealDrift ?? false }), [events, excludedIds, probeReport, operatorNote, modeOverride, budget]);
  const toggleIssue = useCallback((id: string): void => setExcludedIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const handleCopy = useCallback((tag: "prompt" | "cli", value: string): void => {
    copyText(value).then((ok): void => {
      if (!ok) return;
      setCopiedTag(tag);
      setTimeout((): void => setCopiedTag((c) => (c === tag ? null : c)), 1800);
    }).catch((): void => undefined);
  }, []);

  return (
    <section className={pal.surface} aria-label="Deployment State and Session Prompt Generator" style={{ marginBottom: theme === "dark" ? 12 : undefined }}>
      <PanelHeaderBar theme={theme} expanded={expanded} bridgeLabel={probeReport?.bridge?.mode === "development" ? "Local Dev Bridge" : "Manifest + Live Probes"} commitShort={probeReport?.manifest?.commitSha.slice(0, 7) ?? "—"} counts={counts} mode={composed.mode} severity={composed.severity} estimatedTokens={composed.estimatedTokens} scrubbedCount={composed.scrubbedSecretsCount} copiedTag={copiedTag} onCopyPrompt={(): void => handleCopy("prompt", composed.xmlPrompt)} onToggleExpand={(): void => setExpanded((prev) => !prev)} />
      {expanded && (
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-[11px] ${pal.mutedText}`}>{composed.truncated ? "Prompt trimmed cleanly to stay within token budget (all XML tags closed)." : "Combines build manifest, live fault buffer, and optional dev Crucible state."}</p>
            <PanelActions probing={probing} copiedTag={copiedTag} onRunProbes={(): void => { runProbes(true).catch((): void => undefined); }} onClear={(): void => { clearTelemetryEvents(); setExcludedIds(new Set()); }} onCopyPrompt={(): void => handleCopy("prompt", composed.xmlPrompt)} onCopyCli={(): void => handleCopy("cli", composed.cliBriefCommand)} onDownload={(): void => downloadMarkdown(composed.suggestedFilename, composed.xmlPrompt)} theme={theme} />
          </div>
          <ComposerToolbar modeOverride={modeOverride} onModeChange={setModeOverride} budget={budget} onBudgetChange={setBudget} operatorNote={operatorNote} onNoteChange={setOperatorNote} theme={theme} />
          <IssueToggleList items={triaged} excludedIds={excludedIds} onToggle={toggleIssue} theme={theme} />
          <pre className={pal.preClass} aria-label="Generated XML session prompt"><code>{composed.xmlPrompt}</code></pre>
        </div>
      )}
    </section>
  );
}

export default AdminSessionPromptPanel;
