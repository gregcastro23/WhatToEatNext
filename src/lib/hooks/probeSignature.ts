/**
 * How the scheduled recipe probe proves it is the probe job: its send time and
 * an HMAC of that time with `CRON_SECRET`. The secret itself is never sent.
 *
 * @file src/lib/hooks/probeSignature.ts
 */

import { createHmac } from "node:crypto";
import { safeEqual } from "./secureCompare";

export const PROBE_SIGNATURE_HEADER = "x-synthetic-probe-signature";
/** How far the signing time may sit from the receiver's clock. */
const MAX_SKEW_MS = 5 * 60 * 1000;

export function signProbe(secret: string, now: number): string {
  const mac = createHmac("sha256", secret).update(`synthetic-probe:${now}`).digest("hex");
  return `${now}.${mac}`;
}

/** False without a configured secret (fail closed). */
export function isSignedProbe(signature: string | null, secret: string | undefined, now: number): boolean {
  if (!secret || !signature) return false;
  const [time = ""] = signature.split(".", 1);
  const sentAt = Number(time);
  if (!Number.isSafeInteger(sentAt) || Math.abs(now - sentAt) > MAX_SKEW_MS) return false;
  return safeEqual(signature, signProbe(secret, sentAt));
}
