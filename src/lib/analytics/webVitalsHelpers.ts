/**
 * Pure web-vitals and client error classification helpers for PageViewTracker.
 *
 * @file src/lib/analytics/webVitalsHelpers.ts
 */

const BENIGN_RUNTIME_PATTERNS: readonly RegExp[] = [
  /ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)/i,
];

export type SlowLcpBucket = "gt2500ms" | "gt4000ms";

/**
 * Ignore benign W3C ResizeObserver loop notifications (which browsers fire
 * as `ErrorEvent` with `error === null` whenever an observer callback settles
 * on the next animation frame).
 */
export function isBenignRuntimeErrorMessage(
  message: string | null | undefined,
): boolean {
  if (!message) return false;
  return BENIGN_RUNTIME_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Bucket a hard-load LCP entry (`entry.startTime` in ms) if it fired while the
 * page had never been backgrounded (`startTimeMs < firstHiddenAtMs`) and
 * exceeded the 2,500 ms CWV "good" ceiling.
 */
export function classifySlowLcpBucket(
  startTimeMs: number,
  firstHiddenAtMs: number,
): SlowLcpBucket | null {
  if (!Number.isFinite(startTimeMs) || startTimeMs >= firstHiddenAtMs || startTimeMs <= 2500) {
    return null;
  }
  return startTimeMs > 4000 ? "gt4000ms" : "gt2500ms";
}
