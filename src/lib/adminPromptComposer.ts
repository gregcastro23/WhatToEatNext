/**
 * Deterministic severity triage and token-budgeted XML session prompt composer.
 * Zero external dependencies, zero Node built-ins, zero type assertions.
 *
 * Guarantees:
 *   - Every dynamic string passes through `sanitizeSecretsText()` and XML escaping.
 *   - Budget truncation drops lowest-priority items BEFORE rendering XML so tags
 *     always close cleanly (never cuts mid-tag).
 *
 * @file src/lib/adminPromptComposer.ts
 */

import type {
  DeploymentManifest,
  PriorityTier,
} from "@/lib/api/parsers/deploymentStateParser";
import { inferSuspectedTouchpoints } from "@/lib/deploymentProbes";
import type { DeploymentTelemetryEvent } from "@/lib/deploymentTelemetry";
import { sanitizeSecretsText } from "@/lib/security/sanitizeSecretsText";

export type AdminSessionMode =
  | "INCIDENT_REPAIR"
  | "REGRESSION_FIX"
  | "STABILIZATION"
  | "NEXT_TRACK_BUILD";

export type PromptModeOverride = "auto" | "urgent_fix" | "next_track";
export type PromptBudget = "compact" | "full";

export interface ComposePromptInput {
  readonly events: readonly DeploymentTelemetryEvent[];
  readonly excludedIssueIds?: ReadonlySet<string>;
  readonly manifest: DeploymentManifest | null;
  readonly origin?: string;
  readonly operatorNote?: string;
  readonly modeOverride?: PromptModeOverride;
  readonly budget?: PromptBudget;
  readonly generatedAt?: string;
  readonly sealDrift?: boolean;
}

export interface ComposedAdminPrompt {
  readonly xmlPrompt: string;
  readonly mode: AdminSessionMode;
  readonly severity: PriorityTier;
  readonly estimatedTokens: number;
  readonly scrubbedSecretsCount: number;
  readonly includedIssuesCount: number;
  readonly cliBriefCommand: string;
  readonly suggestedFilename: string;
  readonly truncated: boolean;
}

interface BudgetLimits {
  readonly maxChars: number;
  readonly maxIssues: number;
  readonly maxStackLines: number;
  readonly maxTouchpoints: number;
  readonly maxInvariants: number;
  readonly includeQueued: boolean;
}

const COMPACT_LIMITS: BudgetLimits = {
  maxChars: 4_600,
  maxIssues: 4,
  maxStackLines: 2,
  maxTouchpoints: 5,
  maxInvariants: 3,
  includeQueued: false,
};

const FULL_LIMITS: BudgetLimits = {
  maxChars: 13_500,
  maxIssues: 12,
  maxStackLines: 6,
  maxTouchpoints: 10,
  maxInvariants: 6,
  includeQueued: true,
};

const TIER_RANK: Record<PriorityTier, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
};

const DEFAULT_VERIFY_CMD =
  'alchm check --agent && bun run verify:static && bun run test --passWithNoTests && NODE_OPTIONS="--max-old-space-size=6144" bun run build';

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeXmlAttr(value: string): string {
  return escapeXmlText(value).replace(/"/g, "&quot;");
}

function formatManifestAge(builtAtIso: string | undefined, nowIso: string): string {
  if (!builtAtIso) return "unknown";
  const builtMs = Date.parse(builtAtIso);
  const nowMs = Date.parse(nowIso);
  if (!Number.isFinite(builtMs) || !Number.isFinite(nowMs) || nowMs < builtMs) {
    return "just now";
  }
  const mins = Math.round((nowMs - builtMs) / 60_000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

/** Deterministically classifies a telemetry event into P0 / P1 / P2. */
export function classifyTelemetryEvent(
  event: DeploymentTelemetryEvent,
): PriorityTier {
  if (event.severityHint) return event.severityHint;
  if (event.kind === "error_boundary" || event.kind === "runtime_error") {
    return "P0";
  }
  if (event.kind === "fetch_failure") {
    if (event.status === "NETWORK_ERROR") return "P0";
    if (typeof event.status === "number" && event.status >= 500) return "P0";
    if (event.status === 401 || event.status === 403) return "P1";
    return "P2";
  }
  return "P2";
}

function autoModeForSeverity(severity: PriorityTier): AdminSessionMode {
  if (severity === "P0") return "INCIDENT_REPAIR";
  if (severity === "P1") return "REGRESSION_FIX";
  if (severity === "P2") return "STABILIZATION";
  return "NEXT_TRACK_BUILD";
}

function resolveMode(
  override: PromptModeOverride,
  severity: PriorityTier,
): AdminSessionMode {
  if (override === "next_track") return "NEXT_TRACK_BUILD";
  if (override === "urgent_fix") {
    return severity === "P0" ? "INCIDENT_REPAIR" : "REGRESSION_FIX";
  }
  return autoModeForSeverity(severity);
}

interface TriagedEvent {
  readonly event: DeploymentTelemetryEvent;
  readonly tier: PriorityTier;
}

function formatIssueXml(
  item: TriagedEvent,
  index: number,
  maxStackLines: number,
): string {
  const { event, tier } = item;
  const lines: string[] = [
    escapeXmlText(event.headline),
    `detail: ${escapeXmlText(event.detail)}`,
  ];
  if (event.stack && maxStackLines > 0) {
    const stackLines = event.stack
      .split("\n")
      .map((l): string => l.trim())
      .filter((l): boolean => l.length > 0)
      .slice(0, maxStackLines)
      .map((l): string => `stack: ${escapeXmlText(l)}`);
    lines.push(...stackLines);
  }
  const indented = lines.map((line): string => `      ${line}`).join("\n");
  return `    <issue id="${index + 1}" tier="${tier}" kind="${escapeXmlAttr(event.kind)}" count="${event.count}">\n${indented}\n    </issue>`;
}

function renderIdentitySection(
  manifest: DeploymentManifest | null,
  origin: string,
  nowIso: string,
  sealDrift: boolean,
): string {
  const env = manifest?.environment ?? "unknown";
  const sha = manifest?.commitSha ? manifest.commitSha.slice(0, 7) : "unknown";
  const branch = manifest?.branch ?? "unknown";
  const seal = manifest?.sealHash ? manifest.sealHash.slice(0, 8) : "unknown";
  const health = manifest?.healthScore ?? "n/a";
  const warn = manifest?.warningCount ?? "n/a";
  const debt = manifest?.trackedLintDebt ?? "n/a";
  const age = formatManifestAge(manifest?.builtAt, nowIso);
  const drift = sealDrift ? " | seal_drift: true" : "";
  return [
    "  <deployment_identity>",
    `    repo: ${escapeXmlText(manifest?.repoName ?? "WhatToEatNext")} | env: ${escapeXmlText(env)} | commit: ${escapeXmlText(sha)} | branch: ${escapeXmlText(branch)}${drift}`,
    `    seal: ${escapeXmlText(seal)} (health=${health}, warn=${warn}, debt=${debt}) | origin: ${escapeXmlText(origin)} | manifest_age: ${age}`,
    "  </deployment_identity>",
  ].join("\n");
}

function renderRoadmapFallback(
  manifest: DeploymentManifest | null,
  limits: BudgetLimits,
  includeQueued: boolean,
): string {
  const active = manifest?.roadmap.activeObjective;
  if (!active) return "";
  const lines: string[] = [
    `  <next_track_fallback priority="${active.priority}" id="${escapeXmlAttr(active.id)}">`,
    `    title: ${escapeXmlText(active.title)}`,
  ];
  for (const item of active.deliverables.slice(0, 3)) {
    lines.push(`    - ${escapeXmlText(item)}`);
  }
  if (includeQueued && limits.includeQueued) {
    for (const q of manifest.roadmap.queuedObjectives.slice(0, 2)) {
      lines.push(`    queued [${q.priority}] ${escapeXmlText(q.id)}: ${escapeXmlText(q.title)}`);
    }
  }
  lines.push("  </next_track_fallback>");
  return lines.join("\n");
}

function renderMissionSection(
  mode: AdminSessionMode,
  triaged: readonly TriagedEvent[],
  manifest: DeploymentManifest | null,
): string {
  const verify =
    manifest?.roadmap.verificationCommands && manifest.roadmap.verificationCommands.length > 0
      ? DEFAULT_VERIFY_CMD
      : DEFAULT_VERIFY_CMD;
  const activeTitle = manifest?.roadmap.activeObjective?.title;
  const steps: string[] = [];
  if (mode === "NEXT_TRACK_BUILD") {
    steps.push(
      `1. Advance next track: ${escapeXmlText(activeTitle ?? "Inspect NEXT_SESSION_PROMPT.md backlog")}.`,
    );
    steps.push("2. Isolate edits in a Crucible worktree outside ~/Desktop and preserve all hard invariants.");
  } else if (mode === "INCIDENT_REPAIR") {
    const first = triaged[0]?.event.headline ?? "the highest-severity runtime/probe outage";
    steps.push(`1. Reproduce and fix P0 incident: ${escapeXmlText(first)}.`);
    steps.push("2. Verify error handling, null-guards, and route response contracts across suspected touchpoints.");
  } else if (mode === "REGRESSION_FIX") {
    const first = triaged[0]?.event.headline ?? "the auth/CI/Crucible regression";
    steps.push(`1. Diagnose and resolve gate/auth fault: ${escapeXmlText(first)}.`);
    steps.push("2. Confirm auth boundaries, Crucible seal health, and CI checks return green.");
  } else {
    const first = triaged[0]?.event.headline ?? "the degraded subsystem warning";
    steps.push(`1. Stabilize degraded signal: ${escapeXmlText(first)}.`);
    steps.push("2. Review retry/fallback thresholds and verify clean telemetry after reload.");
  }
  steps.push(`3. Verify with: ${escapeXmlText(verify)}`);
  return [
    "  <session_mission>",
    ...steps.map((s): string => `    ${s}`),
    "  </session_mission>",
  ].join("\n");
}

function renderXmlDocument(params: {
  readonly mode: AdminSessionMode;
  readonly severity: PriorityTier;
  readonly budget: PromptBudget;
  readonly generatedAt: string;
  readonly manifest: DeploymentManifest | null;
  readonly origin: string;
  readonly sealDrift: boolean;
  readonly scrubbedNote: string;
  readonly issuesSlice: readonly TriagedEvent[];
  readonly maxStackLines: number;
  readonly touchpointsSlice: ReadonlyArray<{ path: string; reason: string }>;
  readonly includeFallback: boolean;
  readonly includeQueued: boolean;
  readonly limits: BudgetLimits;
  readonly includeInvariants: boolean;
}): string {
  const sections: string[] = [
    `<alchm_admin_session_prompt mode="${params.mode}" severity="${params.severity}" budget="${params.budget}" generated_at="${escapeXmlAttr(params.generatedAt)}">`,
    renderIdentitySection(params.manifest, params.origin, params.generatedAt, params.sealDrift),
  ];
  if (params.scrubbedNote.length > 0) {
    sections.push(`  <operator_note>\n    ${escapeXmlText(params.scrubbedNote)}\n  </operator_note>`);
  }
  if (params.issuesSlice.length === 0) {
    sections.push('  <urgent_issues count="0">\n    none (all runtime probes nominal)\n  </urgent_issues>');
  } else {
    const body = params.issuesSlice
      .map((item, idx): string => formatIssueXml(item, idx, params.maxStackLines))
      .join("\n");
    sections.push(`  <urgent_issues count="${params.issuesSlice.length}">\n${body}\n  </urgent_issues>`);
  }
  const tpBody =
    params.touchpointsSlice.length > 0
      ? params.touchpointsSlice
          .map((tp): string => `    - ${escapeXmlText(tp.path)} (${escapeXmlText(tp.reason)})`)
          .join("\n")
      : "    - (no specific touchpoints inferred)";
  sections.push(`  <suspected_touchpoints>\n${tpBody}\n  </suspected_touchpoints>`);
  if (params.includeInvariants && params.manifest && params.manifest.roadmap.invariants.length > 0) {
    const invBody = params.manifest.roadmap.invariants
      .slice(0, params.limits.maxInvariants)
      .map((inv): string => `    - ${escapeXmlText(inv)}`)
      .join("\n");
    sections.push(`  <hard_invariants>\n${invBody}\n  </hard_invariants>`);
  }
  if (params.includeFallback) {
    const fallback = renderRoadmapFallback(params.manifest, params.limits, params.includeQueued);
    if (fallback.length > 0) sections.push(fallback);
  }
  sections.push(renderMissionSection(params.mode, params.issuesSlice, params.manifest));
  sections.push("</alchm_admin_session_prompt>");
  return sections.join("\n\n");
}

function fitWithinBudget(params: {
  readonly mode: AdminSessionMode;
  readonly severity: PriorityTier;
  readonly budget: PromptBudget;
  readonly generatedAt: string;
  readonly manifest: DeploymentManifest | null;
  readonly origin: string;
  readonly sealDrift: boolean;
  readonly scrubbedNote: string;
  readonly triaged: readonly TriagedEvent[];
  readonly touchpoints: ReadonlyArray<{ path: string; reason: string }>;
  readonly limits: BudgetLimits;
}): { xml: string; truncated: boolean } {
  let issueCount = Math.min(params.triaged.length, params.limits.maxIssues);
  let { maxStackLines: stackLines, includeQueued } = params.limits;
  let tpCount = Math.min(params.touchpoints.length, params.limits.maxTouchpoints);
  let includeInvariants = params.budget === "full";
  let includeFallback = params.mode === "NEXT_TRACK_BUILD" || params.budget === "full";
  let truncated = issueCount < params.triaged.length || tpCount < params.touchpoints.length;

  const render = (): string =>
    renderXmlDocument({
      ...params,
      issuesSlice: params.triaged.slice(0, issueCount),
      maxStackLines: stackLines,
      touchpointsSlice: params.touchpoints.slice(0, tpCount),
      includeFallback,
      includeQueued,
      includeInvariants,
    });

  let xml = render();
  while (xml.length > params.limits.maxChars) {
    truncated = true;
    if (includeQueued) {
      includeQueued = false;
    } else if (includeInvariants) {
      includeInvariants = false;
    } else if (stackLines > 1) {
      stackLines -= 1;
    } else if (stackLines > 0) {
      stackLines = 0;
    } else if (issueCount > 1) {
      issueCount -= 1;
    } else if (tpCount > 2) {
      tpCount -= 1;
    } else if (includeFallback && params.mode !== "NEXT_TRACK_BUILD") {
      includeFallback = false;
    } else {
      break;
    }
    xml = render();
  }
  return { xml, truncated };
}

/** Composes a secret-scrubbed, token-budgeted `<alchm_admin_session_prompt>` XML block. */
export function composeAdminSessionPrompt(
  input: ComposePromptInput,
): ComposedAdminPrompt {
  const budget: PromptBudget = input.budget ?? "compact";
  const limits = budget === "full" ? FULL_LIMITS : COMPACT_LIMITS;
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const excluded = input.excludedIssueIds;

  const includedEvents = input.events.filter(
    (event): boolean => !(excluded?.has(event.id) ?? false),
  );
  const triaged: TriagedEvent[] = includedEvents
    .map((event): TriagedEvent => ({
      event,
      tier: classifyTelemetryEvent(event),
    }))
    .sort((a, b): number => TIER_RANK[a.tier] - TIER_RANK[b.tier]);

  const severity: PriorityTier = triaged[0]?.tier ?? "P3";
  const mode = resolveMode(input.modeOverride ?? "auto", severity);

  const noteRes = sanitizeSecretsText(input.operatorNote ?? "", 600);
  const originRes = sanitizeSecretsText(input.origin ?? "unknown", 160);
  const touchpoints = inferSuspectedTouchpoints(
    includedEvents,
    input.manifest,
    limits.maxTouchpoints,
  );

  const fitted = fitWithinBudget({
    mode,
    severity,
    budget,
    generatedAt,
    manifest: input.manifest,
    origin: originRes.text,
    sealDrift: input.sealDrift ?? false,
    scrubbedNote: noteRes.text,
    triaged,
    touchpoints,
    limits,
  });

  const eventScrubbed = includedEvents.reduce(
    (sum, item): number => sum + item.scrubbedCount,
    0,
  );
  const manifestScrubbed = input.manifest?.scrubbedSecretsCount ?? 0;
  const scrubbedSecretsCount =
    eventScrubbed + noteRes.scrubbedCount + originRes.scrubbedCount + manifestScrubbed;

  const taskId = input.manifest?.roadmap.activeObjective?.id;
  const cliBriefCommand =
    mode === "NEXT_TRACK_BUILD" && taskId
      ? `alchm brief --task ${taskId}`
      : "alchm brief && alchm check --agent";
  const dateStamp = generatedAt.slice(0, 10);
  const suggestedFilename = `alchm-admin-prompt-${mode.toLowerCase()}-${dateStamp}.md`;

  return {
    xmlPrompt: fitted.xml,
    mode,
    severity,
    estimatedTokens: Math.max(1, Math.ceil(fitted.xml.length / 4)),
    scrubbedSecretsCount,
    includedIssuesCount: triaged.length,
    cliBriefCommand,
    suggestedFilename,
    truncated: fitted.truncated,
  };
}
