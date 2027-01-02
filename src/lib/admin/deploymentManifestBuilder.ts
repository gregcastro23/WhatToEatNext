/**
 * Pure deployment-manifest builder and XML handoff parser.
 * Zero Node built-in imports so both build scripts and unit tests can reuse it.
 *
 * @file src/lib/admin/deploymentManifestBuilder.ts
 */

import type {
  DeploymentManifest,
  DeploymentRoadmapObjective,
  DeploymentRoadmapSummary,
  PriorityTier,
} from "@/lib/api/parsers/deploymentStateParser";
import { isPlainObject, readFiniteNumber, readString } from "@/lib/api/parsers/wirePrimitives";
import { sanitizeSecretsText } from "@/lib/security/sanitizeSecretsText";

export interface BuildDeploymentManifestInput {
  readonly repoName?: string;
  readonly environment: string;
  readonly commitSha: string;
  readonly branch: string;
  readonly builtAt?: string;
  readonly agentsMdText: string;
  readonly crucibleBaselineJson: unknown;
  readonly lintDebtBaselineJson: unknown;
  readonly nextSessionPromptText: string;
}

const DEFAULT_VERIFICATION_COMMANDS: readonly string[] = [
  "alchm check --agent",
  "bun run verify:static",
  "bun run test --passWithNoTests",
  'NODE_OPTIONS="--max-old-space-size=6144" bun run build',
];

const TOUCHPOINT_RE =
  /\b(?:src|scripts|database\/init|\.alchm)\/[A-Za-z0-9_./[\]()-]+\.[A-Za-z0-9]+\b/g;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripTagsAndCollapse(raw: string): string {
  return decodeXmlEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePriority(raw: string | undefined): PriorityTier {
  if (raw === "P0" || raw === "P1" || raw === "P2" || raw === "P3") {
    return raw;
  }
  return "P2";
}

function scrubAccum(
  raw: string,
  maxLength: number,
  counter: { total: number },
): string {
  const result = sanitizeSecretsText(raw, maxLength);
  counter.total += result.scrubbedCount;
  return result.text;
}

function parseObjectives(
  backlogXml: string,
  counter: { total: number },
): DeploymentRoadmapObjective[] {
  const objectives: DeploymentRoadmapObjective[] = [];
  const objRe =
    /<objective\s+[^>]*?priority="([^"]+)"[^>]*?id="([^"]+)"[^>]*>([\s\S]*?)<\/objective>/gi;
  let match = objRe.exec(backlogXml);
  while (match !== null) {
    const priority = normalizePriority(match[1]);
    const id = scrubAccum(match[2] ?? "unknown", 80, counter);
    const body = match[3] ?? "";
    const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(body);
    const title = scrubAccum(stripTagsAndCollapse(titleMatch?.[1] ?? id), 180, counter);
    const deliverables = parseObjectiveItems(body, counter);
    const isOperatorAction =
      /\(Operator Action\)/i.test(title) || /Do Not Probe Unprompted/i.test(title);
    objectives.push({ id, priority, title, deliverables, isOperatorAction });
    match = objRe.exec(backlogXml);
  }
  return objectives;
}

function parseObjectiveItems(
  objectiveBody: string,
  counter: { total: number },
): string[] {
  const items: string[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let match = itemRe.exec(objectiveBody);
  while (match !== null && items.length < 4) {
    const cleaned = stripTagsAndCollapse(match[1] ?? "");
    if (cleaned.length > 0) {
      items.push(scrubAccum(cleaned, 240, counter));
    }
    match = itemRe.exec(objectiveBody);
  }
  return items;
}

function parseInvariants(
  rawText: string,
  counter: { total: number },
): string[] {
  const blockMatch = /<hard_invariants>([\s\S]*?)<\/hard_invariants>/i.exec(rawText);
  if (!blockMatch) return [];
  const out: string[] = [];
  const invRe = /<invariant\s+[^>]*?id="([^"]+)"[^>]*>([\s\S]*?)<\/invariant>/gi;
  let match = invRe.exec(blockMatch[1] ?? "");
  while (match !== null && out.length < 8) {
    const id = match[1] ?? "invariant";
    const summary = stripTagsAndCollapse(match[2] ?? "").slice(0, 180);
    if (summary.length > 0) {
      out.push(scrubAccum(`${id}: ${summary}`, 210, counter));
    }
    match = invRe.exec(blockMatch[1] ?? "");
  }
  return out;
}

function parseVerificationCommands(
  rawText: string,
  counter: { total: number },
): string[] {
  const blockMatch = /<verification_gates[^>]*>([\s\S]*?)<\/verification_gates>/i.exec(rawText);
  if (!blockMatch) return [...DEFAULT_VERIFICATION_COMMANDS];
  const commands: string[] = [];
  const gateRe = /<gate\s+[^>]*?command="([^"]+)"/gi;
  let match = gateRe.exec(blockMatch[1] ?? "");
  while (match !== null && commands.length < 6) {
    const cmd = decodeXmlEntities(match[1] ?? "").trim();
    if (cmd.length > 0) {
      commands.push(scrubAccum(cmd, 180, counter));
    }
    match = gateRe.exec(blockMatch[1] ?? "");
  }
  return commands.length > 0 ? commands : [...DEFAULT_VERIFICATION_COMMANDS];
}

function extractTouchpoints(objectives: readonly DeploymentRoadmapObjective[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const obj of objectives) {
    const corpus = `${obj.title} ${obj.deliverables.join(" ")}`;
    const matches = corpus.match(TOUCHPOINT_RE) ?? [];
    for (const filePath of matches) {
      if (!seen.has(filePath) && out.length < 12) {
        seen.add(filePath);
        out.push(filePath);
      }
    }
  }
  return out;
}

/** Parses `NEXT_SESSION_PROMPT.md` XML handoff into a sanitized roadmap summary. */
export function parseNextSessionPromptXml(rawText: string): {
  readonly roadmap: DeploymentRoadmapSummary;
  readonly scrubbedCount: number;
} {
  const counter = { total: 0 };
  const versionMatch = /<session_handoff[^>]*?version="([^"]+)"/i.exec(rawText);
  const handoffVersion = scrubAccum(versionMatch?.[1] ?? "unknown", 32, counter);

  const backlogMatch = /<next_horizon_backlog[^>]*>([\s\S]*?)<\/next_horizon_backlog>/i.exec(rawText);
  const allObjectives = backlogMatch ? parseObjectives(backlogMatch[1] ?? "", counter) : [];
  const firstActionable = allObjectives.find((o): boolean => !o.isOperatorAction);
  const activeObjective = firstActionable ?? allObjectives[0] ?? null;
  const queuedObjectives = allObjectives
    .filter((o): boolean => o.id !== activeObjective?.id)
    .slice(0, 6);

  const roadmap: DeploymentRoadmapSummary = {
    handoffVersion,
    activeObjective,
    queuedObjectives,
    invariants: parseInvariants(rawText, counter),
    keyTouchpoints: extractTouchpoints(
      activeObjective ? [activeObjective, ...queuedObjectives] : queuedObjectives,
    ),
    verificationCommands: parseVerificationCommands(rawText, counter),
  };
  return { roadmap, scrubbedCount: counter.total };
}

function extractBaselineStats(crucibleBaselineJson: unknown): {
  readonly sealHash: string;
  readonly healthScore: number | null;
  readonly warningCount: number | null;
} {
  if (!isPlainObject(crucibleBaselineJson)) {
    return { sealHash: "unknown", healthScore: null, warningCount: null };
  }
  const sealHash = readString(crucibleBaselineJson.sealSha256) ?? "unknown";
  const healthObj = isPlainObject(crucibleBaselineJson.health)
    ? crucibleBaselineJson.health
    : null;
  const metricsObj = isPlainObject(crucibleBaselineJson.metrics)
    ? crucibleBaselineJson.metrics
    : null;
  return {
    sealHash,
    healthScore: healthObj ? (readFiniteNumber(healthObj.overall) ?? null) : null,
    warningCount: metricsObj ? (readFiniteNumber(metricsObj.eslintWarnings) ?? null) : null,
  };
}

function extractLintDebtTotal(lintDebtBaselineJson: unknown): number | null {
  if (!isPlainObject(lintDebtBaselineJson)) return null;
  return readFiniteNumber(lintDebtBaselineJson.trackedTotal) ?? null;
}

function extractCrucibleVersion(agentsMdText: string): string {
  const match = /<agent_operating_protocol[^>]*?version="([^"]+)"/i.exec(agentsMdText);
  return match?.[1] ?? "unknown";
}

/** Builds a scrubbed, static-safe deployment manifest from repo baseline inputs. */
export function buildDeploymentManifest(
  input: BuildDeploymentManifestInput,
): DeploymentManifest {
  const counter = { total: 0 };
  const parsedRoadmap = parseNextSessionPromptXml(input.nextSessionPromptText);
  counter.total += parsedRoadmap.scrubbedCount;
  const baseline = extractBaselineStats(input.crucibleBaselineJson);
  const trackedLintDebt = extractLintDebtTotal(input.lintDebtBaselineJson);
  const crucibleVersion = scrubAccum(
    extractCrucibleVersion(input.agentsMdText),
    32,
    counter,
  );
  return {
    schemaVersion: 1,
    repoName: scrubAccum(input.repoName ?? "WhatToEatNext", 64, counter),
    environment: scrubAccum(input.environment, 32, counter),
    commitSha: scrubAccum(input.commitSha, 64, counter),
    branch: scrubAccum(input.branch, 120, counter),
    builtAt: input.builtAt ?? new Date().toISOString(),
    crucibleVersion,
    sealHash: scrubAccum(baseline.sealHash, 64, counter),
    healthScore: baseline.healthScore,
    warningCount: baseline.warningCount,
    trackedLintDebt,
    scrubbedSecretsCount: counter.total,
    roadmap: parsedRoadmap.roadmap,
  };
}
