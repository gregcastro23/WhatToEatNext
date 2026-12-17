/**
 * Closing an on-chain claim row, the right to send its mint, and whether a user has one open.
 * Kept apart from the claim service so that file stays under its 300-line cap; it re-exports
 * what callers import.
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

/**
 * Take the right to send this claim's mint, for {@link CLAIM_SEND_LEASE_SECONDS}: given to exactly
 * one of any callers asking at once, for a pending claim nobody touched within the lease. Every
 * send of an existing claim asks first, so one sender's refund is never decided while another's
 * transaction is in flight. `recipient` is the wallet the mint goes to. The user may have linked
 * another since the claim was opened, so the claim records it: the wallet check compares each
 * wallet's on-chain balance with the claims recorded for that wallet.
 */
export async function acquireSendSlot(id: string, recipient: string): Promise<boolean> {
  try {
    const taken = await executeQuery(
      `UPDATE esms_onchain_claims
       SET updated_at = now(), wallet_address = $3
       WHERE id = $1 AND status = 'pending'
         AND updated_at < now() - make_interval(secs => $2::double precision)
       RETURNING id`,
      [id, CLAIM_SEND_LEASE_SECONDS, recipient],
    );
    return taken.rows.length > 0;
  } catch (err) {
    _logger.error("[esmsOnchainClaimService] acquireSendSlot failed:", err);
    return false;
  }
}

/**
 * Take the exclusive lease to expire and auto-refund an unsent pending claim whose user still
 * has no linked EVM wallet after `graceDays`. Setting `updated_at = now()` locks out concurrent
 * `acquireSendSlot` calls for {@link CLAIM_SEND_LEASE_SECONDS} so linking a wallet mid-refund
 * cannot trigger a simultaneous mint.
 */
export async function acquireUnlinkedRefundSlot(
  id: string,
  userId: string,
  graceDays: number,
): Promise<boolean> {
  try {
    const taken = await executeQuery(
      `UPDATE esms_onchain_claims c
       SET updated_at = now()
       FROM users u
       WHERE c.id = $1
         AND c.user_id = $2
         AND u.id = c.user_id
         AND c.status = 'pending'
         AND c.tx_hash IS NULL
         AND c.updated_at < now() - make_interval(secs => $3::double precision)
         AND c.created_at <= now() - make_interval(days => $4::int)
         AND (u.wallet_address IS NULL OR u.wallet_address !~ '^0x[0-9a-fA-F]{40}$')
       RETURNING c.id`,
      [id, userId, CLAIM_SEND_LEASE_SECONDS, graceDays],
    );
    return taken.rows.length > 0;
  } catch (err) {
    _logger.error("[esmsOnchainClaimService] acquireUnlinkedRefundSlot failed:", err);
    return false;
  }
}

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

/** Whether the user has a claim in flight on any chain. `unreadable` is never read as none. */
export async function pendingClaimState(userId: string): Promise<"pending" | "none" | "unreadable"> {
  try {
    const open = await executeQuery(
      "SELECT 1 FROM esms_onchain_claims WHERE user_id = $1 AND status = 'pending' LIMIT 1",
      [userId],
    );
    return open.rows.length > 0 ? "pending" : "none";
  } catch (err) {
    _logger.error("[esmsOnchainClaimService] pendingClaimState failed:", err);
    return "unreadable";
  }
}
