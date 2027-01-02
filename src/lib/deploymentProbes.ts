/**
 * On-demand browser deployment health probes and `src/` touchpoint inference.
 * Zero external SDKs, zero type assertions.
 *
 * Uses `safeReadJson` from `@/lib/api/json` with pure wire parsers and marks
 * probe fetches with `x-alchm-probe: 1` so the telemetry fetch wrapper never
 * double-records probe responses.
 *
 * @file src/lib/deploymentProbes.ts
 */

import { safeReadJson } from "@/lib/api/json";
import {
  parseCodeHealthProbeSnapshot,
  parseDeploymentBridgeState,
  parseDeploymentManifest,
  parseHealthProbeSnapshot,
  type CodeHealthProbeSnapshot,
  type DeploymentBridgeState,
  type DeploymentManifest,
  type HealthProbeSnapshot,
} from "@/lib/api/parsers/deploymentStateParser";
import {
  clearProbeTelemetryEvents,
  PROBE_HEADER_NAME,
  recordTelemetryEvent,
  type DeploymentTelemetryEvent,
} from "@/lib/deploymentTelemetry";

export interface BrowserReadiness {
  readonly origin: string;
  readonly online: boolean;
  readonly localStorageOk: boolean;
  readonly indexedDbOk: boolean;
}

export interface DeploymentProbeReport {
  readonly checkedAt: string;
  readonly browser: BrowserReadiness;
  readonly manifest: DeploymentManifest | null;
  readonly health: HealthProbeSnapshot | null;
  readonly codeHealth: CodeHealthProbeSnapshot | null;
  readonly bridge: DeploymentBridgeState | null;
  readonly probeErrorCount: number;
}

export interface TouchpointSuggestion {
  readonly path: string;
  readonly reason: string;
}

const SOURCE_PATH_RE =
  /\b(?:src|scripts|database\/init)\/[A-Za-z0-9_./[\]()-]+\.(?:ts|tsx|js|jsx|mjs|cjs|sql)\b/g;

function checkLocalStorageAvailable(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const probeKey = "__alchm_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function checkBrowserReadiness(): BrowserReadiness {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "unknown";
  const online =
    typeof navigator !== "undefined" && typeof navigator.onLine === "boolean"
      ? navigator.onLine
      : true;
  const indexedDbOk =
    typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
  return {
    origin,
    online,
    localStorageOk: checkLocalStorageAvailable(),
    indexedDbOk,
  };
}

function probeInit(): RequestInit {
  return {
    cache: "no-store",
    headers: { [PROBE_HEADER_NAME]: "1" },
  };
}

async function fetchManifestProbe(): Promise<DeploymentManifest | null> {
  try {
    const res = await fetch("/deployment-manifest.json", probeInit());
    if (!res.ok) return null;
    return await safeReadJson(res, null, parseDeploymentManifest);
  } catch {
    return null;
  }
}

async function fetchHealthProbe(): Promise<{
  snapshot: HealthProbeSnapshot | null;
  httpStatus: number | null;
  latencyMs: number;
}> {
  const start = Date.now();
  try {
    const res = await fetch("/api/health", probeInit());
    const latencyMs = Date.now() - start;
    const snapshot = await safeReadJson(res, null, parseHealthProbeSnapshot);
    return { snapshot, httpStatus: res.status, latencyMs };
  } catch {
    return { snapshot: null, httpStatus: null, latencyMs: Date.now() - start };
  }
}

async function fetchCodeHealthProbe(): Promise<CodeHealthProbeSnapshot | null> {
  try {
    const res = await fetch("/api/admin/code-health", probeInit());
    if (!res.ok) return null;
    return await safeReadJson(res, null, parseCodeHealthProbeSnapshot);
  } catch {
    return null;
  }
}

async function fetchBridgeProbe(
  includeLiveCheck: boolean,
): Promise<DeploymentBridgeState | null> {
  const url = includeLiveCheck
    ? "/api/admin/deployment-state?liveCheck=1"
    : "/api/admin/deployment-state";
  try {
    const res = await fetch(url, probeInit());
    if (!res.ok) return null;
    return await safeReadJson(res, null, parseDeploymentBridgeState);
  } catch {
    return null;
  }
}

function evaluateHealthProbe(
  result: Awaited<ReturnType<typeof fetchHealthProbe>>,
): number {
  if (result.httpStatus === null || result.httpStatus >= 500 || result.snapshot === null) {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:health:unreachable",
      headline: "/api/health unreachable or HTTP 5xx",
      detail: `status=${result.httpStatus ?? "NETWORK_ERROR"} (${result.latencyMs}ms)`,
      route: "/api/health",
      status: result.httpStatus ?? "NETWORK_ERROR",
      latencyMs: result.latencyMs,
      severityHint: "P0",
    });
    return 1;
  }
  if (result.snapshot.status !== "healthy" || result.snapshot.databaseStatus !== "healthy") {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:health:db-degraded",
      headline: `Database health degraded (${result.snapshot.databaseStatus})`,
      detail: `/api/health reported status=${result.snapshot.status}, database=${result.snapshot.databaseStatus}`,
      route: "/api/health",
      status: result.httpStatus,
      latencyMs: result.latencyMs,
      severityHint: "P0",
    });
    return 1;
  }
  if (result.snapshot.databaseLatencyMs !== null && result.snapshot.databaseLatencyMs > 2500) {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:health:db-latency",
      headline: `Elevated DB latency (${Math.round(result.snapshot.databaseLatencyMs)}ms)`,
      detail: `/api/health databaseLatencyMs exceeded 2500ms threshold`,
      route: "/api/health",
      status: result.httpStatus,
      latencyMs: Math.round(result.snapshot.databaseLatencyMs),
      severityHint: "P2",
    });
    return 1;
  }
  return 0;
}

function evaluateCiAndBridgeProbes(
  codeHealth: CodeHealthProbeSnapshot | null,
  bridge: DeploymentBridgeState | null,
): number {
  let count = 0;
  if (codeHealth?.latestCiConclusion === "failure") {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:ci:master-failure",
      headline: `Master CI failed (${codeHealth.latestCiSha?.slice(0, 7) ?? "latest"})`,
      detail: "Latest completed CI run on master concluded with failure.",
      route: "/api/admin/code-health",
      severityHint: "P1",
    });
    count += 1;
  }
  if (bridge?.verifyReceiptPassed === false) {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:crucible:check-failed",
      headline: "Local Crucible check failed",
      detail: bridge.liveCheckSummary ?? "verify-receipt.json reports failure.",
      severityHint: "P1",
    });
    count += 1;
  }
  const verdict = bridge?.latestRun?.consensusVerdict;
  if (verdict === "FAIL" || verdict === "REQUEST_CHANGES") {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: `probe:crucible:verdict:${verdict}`,
      headline: `Crucible review verdict: ${verdict}`,
      detail: bridge?.latestRun?.blockingFindings[0] ?? "Blocking findings recorded in latest run.",
      severityHint: "P1",
    });
    count += 1;
  } else if (verdict === "ESCALATE") {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:crucible:verdict:ESCALATE",
      headline: "Crucible review escalated for human/fallback check",
      detail: bridge?.latestRun?.nonBlockingNotes[0] ?? "Latest run returned ESCALATE.",
      severityHint: "P2",
    });
    count += 1;
  }
  return count;
}

/** Runs on-demand readiness and endpoint probes without double-recording fetches. */
export async function runDeploymentProbes(options?: {
  readonly includeLiveCrucibleCheck?: boolean;
}): Promise<DeploymentProbeReport> {
  clearProbeTelemetryEvents();
  const browser = checkBrowserReadiness();
  const [manifestProbe, healthRes, codeHealth, bridge] = await Promise.all([
    fetchManifestProbe(),
    fetchHealthProbe(),
    fetchCodeHealthProbe(),
    fetchBridgeProbe(options?.includeLiveCrucibleCheck ?? false),
  ]);
  const manifest = bridge?.manifest ?? manifestProbe;
  let probeErrorCount = evaluateHealthProbe(healthRes);
  probeErrorCount += evaluateCiAndBridgeProbes(codeHealth, bridge);
  if (!browser.online) {
    recordTelemetryEvent({
      kind: "probe_warning",
      signature: "probe:browser:offline",
      headline: "Browser reports offline state",
      detail: "navigator.onLine is false.",
      severityHint: "P0",
    });
    probeErrorCount += 1;
  }
  return {
    checkedAt: new Date().toISOString(),
    browser,
    manifest,
    health: healthRes.snapshot,
    codeHealth,
    bridge,
    probeErrorCount,
  };
}

function addTouchpoint(
  map: Map<string, string>,
  filePath: string,
  reason: string,
): void {
  if (!map.has(filePath)) {
    map.set(filePath, reason);
  }
}

function inferFromRoute(map: Map<string, string>, event: DeploymentTelemetryEvent): void {
  const cleanRoute = event.route?.split("?")[0] ?? "";
  if (cleanRoute.startsWith("/api/")) {
    const trimmed = cleanRoute.replace(/^\/+|\/+$/g, "");
    addTouchpoint(map, `src/${trimmed.replace(/^api\//, "app/api/")}/route.ts`, `API route for ${event.status ?? "failure"}`);
  }
  if (event.status === 401 || event.status === 403) {
    addTouchpoint(map, "src/lib/auth/validateRequest.ts", "Auth/role guard for 401/403 response");
  }
  if (cleanRoute.startsWith("/api/health")) {
    addTouchpoint(map, "src/lib/database/index.ts", "Database health probe dependency");
  }
  if (cleanRoute.startsWith("/api/economy")) {
    addTouchpoint(map, "src/lib/economy/practices.ts", "Token economy domain contract");
  }
  if (cleanRoute.startsWith("/api/experiments")) {
    addTouchpoint(map, "src/services/vesselExperimentStore.ts", "Vessel experiment persistence store");
  }
  if (event.signature.startsWith("probe:crucible") || event.signature.startsWith("probe:ci")) {
    addTouchpoint(map, ".alchm/baselines/crucible-baseline.json", "Crucible seal & ratchet baseline");
    addTouchpoint(map, "src/services/admin/codeHealthService.ts", "Admin code-health telemetry service");
  }
}

/** Infers likely `src/` touchpoints from runtime stacks, routes, and manifest roadmap. */
export function inferSuspectedTouchpoints(
  events: readonly DeploymentTelemetryEvent[],
  manifest: DeploymentManifest | null,
  maxItems = 8,
): TouchpointSuggestion[] {
  const map = new Map<string, string>();
  for (const event of events) {
    const stackBlob = `${event.stack ?? ""} ${event.componentStack ?? ""}`;
    const matches = stackBlob.match(SOURCE_PATH_RE) ?? [];
    for (const filePath of matches) {
      addTouchpoint(map, filePath, `Referenced in ${event.kind} stack`);
    }
    inferFromRoute(map, event);
  }
  if (map.size === 0 && manifest) {
    for (const filePath of manifest.roadmap.keyTouchpoints) {
      addTouchpoint(map, filePath, "Active roadmap touchpoint");
    }
  }
  return Array.from(map.entries())
    .slice(0, maxItems)
    .map(([filePath, reason]): TouchpointSuggestion => ({ path: filePath, reason }));
}
