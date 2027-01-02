/**
 * Browser runtime telemetry ring buffer & fault collector.
 * Zero external SDKs, zero Node built-ins, zero type assertions.
 *
 * Captures deduplicated `window.onerror`, `unhandledrejection`, React
 * `ErrorBoundary` custom events, failed `fetch` responses (ignoring routine
 * Next.js RSC `AbortError`), and structured probe warnings.
 *
 * @file src/lib/deploymentTelemetry.ts
 */

import {
  sanitizeSecretsText,
  sanitizeUrlForTelemetry,
} from "@/lib/security/sanitizeSecretsText";

export type TelemetryEventKind =
  | "error_boundary"
  | "runtime_error"
  | "unhandled_rejection"
  | "fetch_failure"
  | "probe_warning";

export type ProbeSeverityHint = "P0" | "P1" | "P2";

export interface DeploymentTelemetryEvent {
  readonly id: string;
  readonly kind: TelemetryEventKind;
  readonly signature: string;
  readonly count: number;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
  readonly headline: string;
  readonly detail: string;
  readonly stack?: string;
  readonly componentStack?: string;
  readonly method?: string;
  readonly route?: string;
  readonly status?: number | "NETWORK_ERROR";
  readonly latencyMs?: number;
  readonly severityHint?: ProbeSeverityHint;
  readonly scrubbedCount: number;
}

export interface TelemetryRecordInput {
  readonly kind: TelemetryEventKind;
  readonly signature: string;
  readonly headline: string;
  readonly detail: string;
  readonly stack?: string;
  readonly componentStack?: string;
  readonly method?: string;
  readonly route?: string;
  readonly status?: number | "NETWORK_ERROR";
  readonly latencyMs?: number;
  readonly severityHint?: ProbeSeverityHint;
}

export const MAX_TELEMETRY_EVENTS = 20;
export const PROBE_HEADER_NAME = "x-alchm-probe";

type TelemetryListener = (events: readonly DeploymentTelemetryEvent[]) => void;

const listeners = new Set<TelemetryListener>();
let ringBuffer: DeploymentTelemetryEvent[] = [];
let eventSequence = 0;
let installed = false;
let originalFetch: typeof window.fetch | null = null;

function notifyListeners(): void {
  const snapshot = ringBuffer.slice();
  for (const listener of listeners) {
    listener(snapshot);
  }
}

function scrubOptional(
  value: string | undefined,
  maxLength: number,
  counter: { total: number },
): string | undefined {
  if (value === undefined || value.length === 0) return undefined;
  const res = sanitizeSecretsText(value, maxLength);
  counter.total += res.scrubbedCount;
  return res.text;
}

function buildSanitizedEvent(
  input: TelemetryRecordInput,
  nowIso: string,
): DeploymentTelemetryEvent {
  const counter = { total: 0 };
  const headlineRes = sanitizeSecretsText(input.headline, 240);
  const detailRes = sanitizeSecretsText(input.detail, 400);
  counter.total += headlineRes.scrubbedCount + detailRes.scrubbedCount;

  const routeRes = input.route ? sanitizeUrlForTelemetry(input.route) : null;
  if (routeRes) counter.total += routeRes.scrubbedCount;

  const stack = scrubOptional(input.stack, 1600, counter);
  const componentStack = scrubOptional(input.componentStack, 1200, counter);

  eventSequence += 1;
  return {
    id: `tel-${eventSequence}`,
    kind: input.kind,
    signature: input.signature,
    count: 1,
    firstSeenAt: nowIso,
    lastSeenAt: nowIso,
    headline: headlineRes.text,
    detail: detailRes.text,
    ...(stack !== undefined ? { stack } : {}),
    ...(componentStack !== undefined ? { componentStack } : {}),
    ...(input.method !== undefined ? { method: input.method.toUpperCase() } : {}),
    ...(routeRes !== null ? { route: routeRes.text } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.latencyMs !== undefined ? { latencyMs: input.latencyMs } : {}),
    ...(input.severityHint !== undefined ? { severityHint: input.severityHint } : {}),
    scrubbedCount: counter.total,
  };
}

/** Inserts or deduplicates an event in the bounded 20-entry ring buffer. */
export function recordTelemetryEvent(
  input: TelemetryRecordInput,
): DeploymentTelemetryEvent {
  const nowIso = new Date().toISOString();
  const fresh = buildSanitizedEvent(input, nowIso);
  const existingIdx = ringBuffer.findIndex(
    (entry): boolean => entry.signature === input.signature,
  );
  if (existingIdx !== -1) {
    const existing = ringBuffer[existingIdx];
    if (existing) {
      const merged: DeploymentTelemetryEvent = {
        ...existing,
        count: existing.count + 1,
        lastSeenAt: nowIso,
        detail: fresh.detail,
        ...(fresh.latencyMs !== undefined ? { latencyMs: fresh.latencyMs } : {}),
        scrubbedCount: Math.max(existing.scrubbedCount, fresh.scrubbedCount),
      };
      ringBuffer = [
        merged,
        ...ringBuffer.slice(0, existingIdx),
        ...ringBuffer.slice(existingIdx + 1),
      ];
      notifyListeners();
      return merged;
    }
  }
  ringBuffer = [fresh, ...ringBuffer].slice(0, MAX_TELEMETRY_EVENTS);
  notifyListeners();
  return fresh;
}

export function getTelemetryEvents(): readonly DeploymentTelemetryEvent[] {
  return ringBuffer.slice();
}

export function clearTelemetryEvents(): void {
  ringBuffer = [];
  notifyListeners();
}

export function clearProbeTelemetryEvents(): void {
  ringBuffer = ringBuffer.filter((entry): boolean => entry.kind !== "probe_warning");
  notifyListeners();
}

export function subscribeTelemetry(listener: TelemetryListener): () => void {
  listeners.add(listener);
  listener(getTelemetryEvents());
  return (): void => {
    listeners.delete(listener);
  };
}

function readErrorFromUnknown(reason: unknown): { message: string; stack?: string } {
  if (reason instanceof Error) {
    return {
      message: reason.message.length > 0 ? reason.message : reason.name,
      ...(reason.stack !== undefined ? { stack: reason.stack } : {}),
    };
  }
  return { message: typeof reason === "string" ? reason : String(reason) };
}

function isAbortError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === "AbortError") return true;
  return err instanceof Error && err.name === "AbortError";
}

function readRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function readRequestMethod(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method) return init.method.toUpperCase();
  if (typeof Request !== "undefined" && input instanceof Request) {
    return input.method.toUpperCase();
  }
  return "GET";
}

function hasProbeHeader(input: RequestInfo | URL, init?: RequestInit): boolean {
  const fromInit = new Headers(init?.headers);
  if (fromInit.get(PROBE_HEADER_NAME) === "1") return true;
  if (typeof Request !== "undefined" && input instanceof Request) {
    return input.headers.get(PROBE_HEADER_NAME) === "1";
  }
  return false;
}

function recordFailedResponse(
  method: string,
  rawUrl: string,
  response: Response,
  latencyMs: number,
): void {
  const routePath = sanitizeUrlForTelemetry(rawUrl).text;
  const sigRoute = routePath.split("?")[0] ?? routePath;
  const clone = response.clone();
  clone
    .text()
    .then((snippet): void => {
      const compact = snippet.replace(/\s+/g, " ").trim().slice(0, 240);
      const detail =
        compact.length > 0
          ? compact
          : `${response.statusText || "HTTP error"} (${latencyMs}ms)`;
      recordTelemetryEvent({
        kind: "fetch_failure",
        signature: `fetch:${method}:${sigRoute}:${response.status}`,
        headline: `${method} ${routePath} -> HTTP ${response.status}`,
        detail,
        method,
        route: rawUrl,
        status: response.status,
        latencyMs,
      });
    })
    .catch((): void => {
      recordTelemetryEvent({
        kind: "fetch_failure",
        signature: `fetch:${method}:${sigRoute}:${response.status}`,
        headline: `${method} ${routePath} -> HTTP ${response.status}`,
        detail: `${response.statusText || "HTTP error"} (${latencyMs}ms)`,
        method,
        route: rawUrl,
        status: response.status,
        latencyMs,
      });
    });
}

function createWrappedFetch(baseFetch: typeof window.fetch): typeof window.fetch {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (hasProbeHeader(input, init)) {
      return baseFetch(input, init);
    }
    const rawUrl = readRequestUrl(input);
    const method = readRequestMethod(input, init);
    const startMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const response = await baseFetch(input, init);
      const elapsed = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs,
      );
      if (!response.ok) {
        recordFailedResponse(method, rawUrl, response, elapsed);
      }
      return response;
    } catch (err) {
      if (!isAbortError(err)) {
        const elapsed = Math.round(
          (typeof performance !== "undefined" ? performance.now() : Date.now()) - startMs,
        );
        const routePath = sanitizeUrlForTelemetry(rawUrl).text;
        const info = readErrorFromUnknown(err);
        recordTelemetryEvent({
          kind: "fetch_failure",
          signature: `fetch:${method}:${routePath.split("?")[0] ?? routePath}:NETWORK_ERROR`,
          headline: `${method} ${routePath} -> NETWORK_ERROR`,
          detail: `${info.message} (${elapsed}ms)`,
          ...(info.stack !== undefined ? { stack: info.stack } : {}),
          method,
          route: rawUrl,
          status: "NETWORK_ERROR",
          latencyMs: elapsed,
        });
      }
      throw err;
    }
  };
}

function handleWindowError(event: ErrorEvent): void {
  const location =
    event.filename && event.filename.length > 0
      ? `${event.filename}:${event.lineno}:${event.colno}`
      : "window.onerror";
  const errInfo = event.error instanceof Error ? readErrorFromUnknown(event.error) : null;
  const message = event.message.length > 0 ? event.message : (errInfo?.message ?? "Runtime error");
  recordTelemetryEvent({
    kind: "runtime_error",
    signature: `runtime:${message.slice(0, 80)}:${location}`,
    headline: message,
    detail: `Uncaught error at ${location}`,
    ...(errInfo?.stack !== undefined ? { stack: errInfo.stack } : {}),
  });
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  const info = readErrorFromUnknown(event.reason);
  recordTelemetryEvent({
    kind: "unhandled_rejection",
    signature: `rejection:${info.message.slice(0, 100)}`,
    headline: info.message,
    detail: "Unhandled promise rejection",
    ...(info.stack !== undefined ? { stack: info.stack } : {}),
  });
}

function readEventDetail(event: CustomEvent<unknown>): unknown {
  return event.detail;
}

function readCustomErrorDetail(event: Event): TelemetryRecordInput | null {
  if (!(event instanceof CustomEvent)) return null;
  const detail: unknown = readEventDetail(event);
  if (typeof detail !== "object" || detail === null) return null;
  const message =
    "message" in detail && typeof detail.message === "string"
      ? detail.message
      : "React ErrorBoundary caught error";
  const stack =
    "stack" in detail && typeof detail.stack === "string" ? detail.stack : undefined;
  const componentStack =
    "componentStack" in detail && typeof detail.componentStack === "string"
      ? detail.componentStack
      : undefined;
  return {
    kind: "error_boundary",
    signature: `boundary:${message.slice(0, 100)}`,
    headline: message,
    detail: "React ErrorBoundary crash captured",
    ...(stack !== undefined ? { stack } : {}),
    ...(componentStack !== undefined ? { componentStack } : {}),
  };
}

function handleErrorBoundaryEvent(event: Event): void {
  const parsed = readCustomErrorDetail(event);
  if (parsed) recordTelemetryEvent(parsed);
}

/** Idempotently installs browser fault listeners and fetch failure observer. */
export function installDeploymentTelemetry(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  window.addEventListener("error", handleWindowError);
  window.addEventListener("unhandledrejection", handleUnhandledRejection);
  window.addEventListener("alchm:error-boundary", handleErrorBoundaryEvent);
  if (typeof window.fetch === "function") {
    originalFetch = window.fetch.bind(window);
    window.fetch = createWrappedFetch(originalFetch);
  }
}

/** Restores window listeners and original fetch (used in tests/teardown). */
export function uninstallDeploymentTelemetry(): void {
  if (typeof window === "undefined" || !installed) return;
  window.removeEventListener("error", handleWindowError);
  window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  window.removeEventListener("alchm:error-boundary", handleErrorBoundaryEvent);
  if (originalFetch) {
    window.fetch = originalFetch;
    originalFetch = null;
  }
  installed = false;
}
