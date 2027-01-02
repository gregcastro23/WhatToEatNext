/**
 * Zero-dependency runtime wire parsers for deployment manifests and the
 * local/server admin deployment-state bridge endpoint.
 *
 * Zero `zod`, zero type assertions, zero non-null assertions.
 *
 * @file src/lib/api/parsers/deploymentStateParser.ts
 */

import {
  isPlainObject,
  readFiniteNumber,
  readString,
  readStringArray,
} from "./wirePrimitives";

export type PriorityTier = "P0" | "P1" | "P2" | "P3";

export interface DeploymentRoadmapObjective {
  readonly id: string;
  readonly priority: PriorityTier;
  readonly title: string;
  readonly deliverables: readonly string[];
  readonly isOperatorAction: boolean;
}

export interface DeploymentRoadmapSummary {
  readonly handoffVersion: string;
  readonly activeObjective: DeploymentRoadmapObjective | null;
  readonly queuedObjectives: readonly DeploymentRoadmapObjective[];
  readonly invariants: readonly string[];
  readonly keyTouchpoints: readonly string[];
  readonly verificationCommands: readonly string[];
}

export interface DeploymentManifest {
  readonly schemaVersion: 1;
  readonly repoName: string;
  readonly environment: string;
  readonly commitSha: string;
  readonly branch: string;
  readonly builtAt: string;
  readonly crucibleVersion: string;
  readonly sealHash: string;
  readonly healthScore: number | null;
  readonly warningCount: number | null;
  readonly trackedLintDebt: number | null;
  readonly scrubbedSecretsCount: number;
  readonly roadmap: DeploymentRoadmapSummary;
}

export type CrucibleConsensusVerdict =
  | "PASS"
  | "FAIL"
  | "REQUEST_CHANGES"
  | "ESCALATE"
  | "UNKNOWN";

export interface CrucibleRunSummary {
  readonly runId: string;
  readonly createdAt: string;
  readonly consensusVerdict: CrucibleConsensusVerdict;
  readonly executionStatus: string;
  readonly gatesPassed: boolean;
  readonly blockingFindings: readonly string[];
  readonly nonBlockingNotes: readonly string[];
}

export interface DeploymentBridgeState {
  readonly available: boolean;
  readonly mode: "development" | "deployed";
  readonly generatedAt: string;
  readonly dirtyFilesCount: number;
  readonly dirtyFilesSample: readonly string[];
  readonly headSha: string | null;
  readonly branch: string | null;
  readonly sealDrift: boolean;
  readonly verifyReceiptPassed: boolean | null;
  readonly liveCheckSummary: string | null;
  readonly latestRun: CrucibleRunSummary | null;
  readonly manifest: DeploymentManifest | null;
}

export interface HealthProbeSnapshot {
  readonly status: string;
  readonly databaseLatencyMs: number | null;
  readonly databaseStatus: string;
  readonly cacheStatus: string;
}

export interface CodeHealthProbeSnapshot {
  readonly deploySha: string | null;
  readonly deployEnv: string | null;
  readonly latestCiConclusion: string | null;
  readonly latestCiSha: string | null;
}

function readPriorityTier(value: unknown): PriorityTier | null {
  if (value === "P0" || value === "P1" || value === "P2" || value === "P3") {
    return value;
  }
  return null;
}

function readConsensusVerdict(value: unknown): CrucibleConsensusVerdict {
  if (
    value === "PASS" ||
    value === "FAIL" ||
    value === "REQUEST_CHANGES" ||
    value === "ESCALATE"
  ) {
    return value;
  }
  return "UNKNOWN";
}

function readObjective(value: unknown): DeploymentRoadmapObjective | null {
  if (!isPlainObject(value)) return null;
  const id = readString(value.id);
  const priority = readPriorityTier(value.priority);
  const title = readString(value.title);
  if (!id || !priority || !title || typeof value.isOperatorAction !== "boolean") {
    return null;
  }
  return {
    id,
    priority,
    title,
    deliverables: readStringArray(value.deliverables),
    isOperatorAction: value.isOperatorAction,
  };
}

function readRoadmapSummary(value: unknown): DeploymentRoadmapSummary | null {
  if (!isPlainObject(value)) return null;
  const handoffVersion = readString(value.handoffVersion);
  if (!handoffVersion) return null;
  const activeObjective =
    value.activeObjective === null ? null : readObjective(value.activeObjective);
  const rawQueued = Array.isArray(value.queuedObjectives) ? value.queuedObjectives : [];
  const queuedObjectives: DeploymentRoadmapObjective[] = [];
  for (const item of rawQueued) {
    const parsed = readObjective(item);
    if (parsed) queuedObjectives.push(parsed);
  }
  return {
    handoffVersion,
    activeObjective,
    queuedObjectives,
    invariants: readStringArray(value.invariants),
    keyTouchpoints: readStringArray(value.keyTouchpoints),
    verificationCommands: readStringArray(value.verificationCommands),
  };
}

function readNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return readFiniteNumber(value) ?? null;
}

function readNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return readString(value) ?? null;
}

function readNullableBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/** Parses a build-time `/deployment-manifest.json` payload safely. */
export function parseDeploymentManifest(raw: unknown): DeploymentManifest | null {
  if (!isPlainObject(raw) || raw.schemaVersion !== 1) return null;
  const repoName = readString(raw.repoName);
  const environment = readString(raw.environment);
  const commitSha = readString(raw.commitSha);
  const branch = readString(raw.branch);
  const builtAt = readString(raw.builtAt);
  const crucibleVersion = readString(raw.crucibleVersion);
  const sealHash = readString(raw.sealHash);
  const scrubbedSecretsCount = readFiniteNumber(raw.scrubbedSecretsCount);
  const roadmap = readRoadmapSummary(raw.roadmap);
  if (
    !repoName || !environment || !commitSha || !branch ||
    !builtAt || !crucibleVersion || !sealHash ||
    scrubbedSecretsCount === undefined || !roadmap
  ) {
    return null;
  }
  return {
    schemaVersion: 1,
    repoName,
    environment,
    commitSha,
    branch,
    builtAt,
    crucibleVersion,
    sealHash,
    healthScore: readNullableNumber(raw.healthScore),
    warningCount: readNullableNumber(raw.warningCount),
    trackedLintDebt: readNullableNumber(raw.trackedLintDebt),
    scrubbedSecretsCount,
    roadmap,
  };
}

/** Parses a single `.alchm/runs/<id>/verdict.json` summary object. */
export function parseCrucibleRunSummary(raw: unknown): CrucibleRunSummary | null {
  if (!isPlainObject(raw)) return null;
  const runId = readString(raw.runId);
  const createdAt = readString(raw.createdAt);
  const executionStatus = readString(raw.executionStatus) ?? "unknown";
  if (!runId || !createdAt || typeof raw.gatesPassed !== "boolean") return null;
  return {
    runId,
    createdAt,
    consensusVerdict: readConsensusVerdict(raw.consensusVerdict),
    executionStatus,
    gatesPassed: raw.gatesPassed,
    blockingFindings: readStringArray(raw.blockingFindings),
    nonBlockingNotes: readStringArray(raw.nonBlockingNotes),
  };
}

/** Parses `GET /api/admin/deployment-state` response safely. */
export function parseDeploymentBridgeState(raw: unknown): DeploymentBridgeState | null {
  if (!isPlainObject(raw)) return null;
  const mode = raw.mode === "development" || raw.mode === "deployed" ? raw.mode : null;
  const generatedAt = readString(raw.generatedAt);
  const dirtyFilesCount = readFiniteNumber(raw.dirtyFilesCount);
  if (
    typeof raw.available !== "boolean" || !mode || !generatedAt ||
    dirtyFilesCount === undefined || typeof raw.sealDrift !== "boolean"
  ) {
    return null;
  }
  const latestRun = raw.latestRun === null ? null : parseCrucibleRunSummary(raw.latestRun);
  const manifest = raw.manifest === null ? null : parseDeploymentManifest(raw.manifest);
  return {
    available: raw.available,
    mode,
    generatedAt,
    dirtyFilesCount,
    dirtyFilesSample: readStringArray(raw.dirtyFilesSample),
    headSha: readNullableString(raw.headSha),
    branch: readNullableString(raw.branch),
    sealDrift: raw.sealDrift,
    verifyReceiptPassed: readNullableBoolean(raw.verifyReceiptPassed),
    liveCheckSummary: readNullableString(raw.liveCheckSummary),
    latestRun,
    manifest,
  };
}

/** Parses the subset of `GET /api/health` needed by deployment probes. */
export function parseHealthProbeSnapshot(raw: unknown): HealthProbeSnapshot | null {
  if (!isPlainObject(raw)) return null;
  const status = readString(raw.status);
  if (!status) return null;
  const services = isPlainObject(raw.services) ? raw.services : null;
  return {
    status,
    databaseLatencyMs: readNullableNumber(raw.databaseLatencyMs),
    databaseStatus: services ? (readString(services.database) ?? "unknown") : "unknown",
    cacheStatus: services ? (readString(services.cache) ?? "unknown") : "unknown",
  };
}

/** Parses the subset of `GET /api/admin/code-health` needed by deployment probes. */
export function parseCodeHealthProbeSnapshot(raw: unknown): CodeHealthProbeSnapshot | null {
  if (!isPlainObject(raw)) return null;
  const deploy = isPlainObject(raw.deploy) ? raw.deploy : null;
  const ci = isPlainObject(raw.ci) ? raw.ci : null;
  const runs = ci && Array.isArray(ci.runs) ? ci.runs : [];
  let latestCiConclusion: string | null = null;
  let latestCiSha: string | null = null;
  for (const run of runs) {
    if (isPlainObject(run) && run.status === "completed") {
      latestCiConclusion = readNullableString(run.conclusion);
      latestCiSha = readNullableString(run.sha);
      break;
    }
  }
  return {
    deploySha: deploy ? readNullableString(deploy.sha) : null,
    deployEnv: deploy ? readNullableString(deploy.env) : null,
    latestCiConclusion,
    latestCiSha,
  };
}
