/**
 * Wire parser for POST /api/admin/users/[userId]/grant, read by `GrantTokensModal`.
 *
 * Producer: `src/app/api/admin/users/[userId]/grant/route.ts`.
 *   - credited `{ success, result, balances, written, requested }` (:133-140) and
 *     replayed `{ success, result, balances }` (:145-151). `balances` is
 *     `TokenBalances | null` (`src/services/TokenEconomyService.ts:203-224`).
 *   - failed `{ success: false, result, code, constraint, message }` (:51-69).
 *   - 400 / 500 `{ success: false, message }` (:80-99, :156-164), as does the admin
 *     gate (`src/lib/auth/validateRequest.ts:337-345`).
 *
 * Never throws: by the time this runs the grant may already be written.
 *
 * @file src/lib/api/parsers/adminGrantWireParser.ts
 */

import {
  parseVaultBalancesResponse,
  type VaultTokenBalances,
} from "./userActionWireParsers";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export type AdminGrantOutcome = "credited" | "replayed" | "failed";

export interface AdminGrantResponse {
  success: boolean;
  /**
   * What the write actually did. `replayed` means this idempotency key was
   * already applied; `failed` means the transaction rolled back and nothing
   * was credited. The route used to report the latter as the former.
   */
  result?: AdminGrantOutcome;
  /** Null when the balance could not be read — render an absence, not zeros. */
  balances?: VaultTokenBalances | null;
  /** Credits that wrote a row, of those attempted. Present on `credited`. */
  written?: number;
  requested?: number;
  message?: string;
}

function readOutcome(value: unknown): AdminGrantOutcome | undefined {
  return value === "credited" || value === "replayed" || value === "failed"
    ? value
    : undefined;
}

export function parseAdminGrantResponse(raw: unknown): AdminGrantResponse {
  if (!isPlainObject(raw)) return { success: false };
  const out: AdminGrantResponse = { success: raw.success === true };
  const outcome = readOutcome(raw.result);
  // All four balances or none: a partial set reads as unreadable, never as zeros.
  const balances =
    raw.balances === null ? null : parseVaultBalancesResponse(raw).balances;
  const written = readFiniteNumber(raw.written);
  const requested = readFiniteNumber(raw.requested);
  const message = readString(raw.message);
  if (outcome !== undefined) out.result = outcome;
  if (balances !== undefined) out.balances = balances;
  if (written !== undefined) out.written = written;
  if (requested !== undefined) out.requested = requested;
  if (message !== undefined) out.message = message;
  return out;
}
