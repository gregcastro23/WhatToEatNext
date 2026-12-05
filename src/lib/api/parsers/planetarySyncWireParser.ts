/**
 * Never-throwing reader for a refused Planetary Agents
 * `POST /api/internal/agent-sync`.
 *
 * @file src/lib/api/parsers/planetarySyncWireParser.ts
 */

import { isPlainObject } from "./wirePrimitives";

function renderReason(reason: unknown): string | undefined {
  if (reason === undefined || reason === null) return undefined;
  try {
    return String(reason);
  } catch {
    // An object carrying a non-callable `toString` has no text form.
    return undefined;
  }
}

/**
 * Why PA refused a sync, as the text the admin failure line prints, or
 * `undefined` when the body gives no reason.
 *
 * The producer is PA's FastAPI backend, in another repository
 * (src/lib/serviceUrls.ts:33). Both keys are optional: `detail` wins over
 * `message`. `detail` need not be a string (FastAPI sends a list when it
 * rejects a request body), so any value is rendered with `String`. A body that
 * is not JSON is its own reason.
 */
export function parsePlanetarySyncRefusal(bodyText: string): string | undefined {
  if (!bodyText) return undefined;
  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return bodyText;
  }
  return isPlainObject(body)
    ? renderReason(body.detail ?? body.message)
    : undefined;
}
