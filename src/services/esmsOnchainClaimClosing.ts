/**
 * Closing an on-chain claim row, and the right to send its mint. Kept apart from the claim
 * service so that file stays under its 300-line cap; it re-exports what callers import.
 *
 * @file src/services/esmsOnchainClaimClosing.ts
 */

import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";

/** What closing a claim row did. */
export type ClaimClose =
  /** This call moved the claim out of `pending`. */
  | "closed"
  /** The claim was already in the status asked for. */
  | "already"
  /** The claim is in the OTHER final status: minted when asked to refund, refunded when asked to mint. */
  | "conflict"
  /** The database could not say: an error, a claim that does not exist, or one that changed under the call. */
  | "failed";

/**
 * How long, in seconds, a caller that sends a claim's mint holds the claim to itself.
 *
 * Basis: a request can run for the claim route's `maxDuration` (60 s), so a sender that has
 * touched the claim within the last 90 s may still be waiting on its transaction and deciding
 * what to do with the result. A second sender in that window could mint a claim the first
 * has just refunded. `esmsClaimRefund.test.ts` pins this above the route's `maxDuration`.
 */
export const CLAIM_SEND_LEASE_SECONDS = 90;

/** The final status a claim row must not be moved to once it holds the other one. */
const OPPOSITE_FINAL: Readonly<Record<"minted" | "refunded", "minted" | "refunded">> = {
  minted: "refunded",
  refunded: "minted",
};

/**
 * Run a statement that moves a `pending` claim to `to`, and when it moves nothing, say why.
 * A claim is closed once: the statement is guarded on `pending`, so it cannot turn a
 * `refunded` claim into a `minted` one (which would hide a double payout from the wallet
 * invariant check) or the reverse.
 */
export async function closeClaim(
  id: string,
  to: "minted" | "refunded",
  update: { sql: string; values: unknown[] },
): Promise<ClaimClose> {
  try {
    const moved = await executeQuery(update.sql, update.values);
    if (moved.rows.length > 0) return "closed";
    const row = await executeQuery<{ status: string }>("SELECT status FROM esms_onchain_claims WHERE id = $1", [id]);
    const status = row.rows[0]?.status;
    if (status === to) return "already";
    return status === OPPOSITE_FINAL[to] ? "conflict" : "failed";
  } catch (err) {
    _logger.error(`[esmsOnchainClaimService] closing claim ${id} as ${to} failed:`, err);
    return "failed";
  }
}
