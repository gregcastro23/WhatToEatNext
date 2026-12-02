/**
 * The ledger's word on whether an on-chain claim was refunded. A refund is a credit under
 * `onchain_claim_refund:<claimRowId>:<Coin>`, so its rows are the proof: a claim whose rows
 * exist is closed as refunded and is never minted, whatever its own row still says. The
 * claim row can lag the ledger (the credit commits first, the row is closed after it), and a
 * lost answer from either write leaves exactly that gap.
 *
 * @file src/services/esmsClaimRefund.ts
 */

import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { withTimeout } from "@/lib/performance/withTimeout";
import { esmsOnchainClaimService, type ClaimClose, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const COINS = ["Spirit", "Essence", "Matter", "Substance"] as const;

/** The ledger key prefix of a claim's refund; the credit service adds `:<Coin>`. */
export function claimRefundKey(claimRowId: string): string {
  return `onchain_claim_refund:${claimRowId}`;
}

export type ClaimRefund = "recorded" | "missing" | "unreadable";

/** Whether the claim's refund rows are in the ledger. Unreadable is never read as missing. */
export async function readClaimRefund({ id, userId }: Pick<EsmsOnchainClaim, "id" | "userId">): Promise<ClaimRefund> {
  try {
    const result = await executeQuery(
      `SELECT 1 FROM token_transactions
        WHERE user_id = $1::uuid AND idempotency_key = ANY($2::text[]) AND amount > 0
        LIMIT 1`,
      [userId, COINS.map((coin) => `${claimRefundKey(id)}:${coin}`)],
    );
    return result.rows.length > 0 ? "recorded" : "missing";
  } catch (err) {
    _logger.error(`[esmsClaimRefund] Could not read the refund of claim ${id}:`, err);
    return "unreadable";
  }
}

/**
 * - `closed`: the refund is in the ledger and the claim is closed as refunded.
 * - `double`: the refund is in the ledger AND the claim is minted (on-chain, or its row says so):
 *   the user holds the coins twice. Logged for an operator; callers must count it as a failure so
 *   the sweep's alert fires, because the wallet invariant check only samples 20 wallets an hour.
 * - `unclosed`: the refund is in the ledger but the claim row could not be closed now; the coins
 *   are back and the next pass closes the row.
 * - `none`: no refund exists. `unreadable`: the ledger could not be read.
 */
export type RefundInLedger = "closed" | "double" | "unclosed" | "none" | "unreadable";

/**
 * How long a caller waits for the double-payout alert to be sent. Basis: the Slack sink's `fetch` has no
 * timeout of its own, and the callers are a request (a 60 s route) and the sweep's loop (one 60 s function
 * for every claim and every other job): a sink that hangs must not hold either. Slack and email answer in
 * under a second when healthy, so 5 s is generous. The alert may still finish after the caller moved on.
 */
export const ALERT_DEADLINE_MS = 5_000;

/**
 * Tell an operator about a claim whose coins the user holds twice: back in the off-chain balance AND
 * minted on-chain. Nothing here can undo it, and nothing else reliably sees it: a claim closed by
 * the request path has left `pending`, so the sweep never lists it, and the wallet check samples 20
 * wallets an hour. So it is an error log and an alert that names the claim. The alert is sent after
 * the caller has closed the row, and a failure to send it changes nothing the caller does.
 */
export async function reportDoublePayout(
  claim: Pick<EsmsOnchainClaim, "id" | "userId">,
  what: string,
  detail: Record<string, unknown> = {},
): Promise<void> {
  _logger.error(`[esmsClaimRefund] ${what}: the user holds the coins twice; needs an operator`, {
    claimRowId: claim.id,
    userId: claim.userId,
    ...detail,
  });
  try {
    // Loaded here: the alert service pulls in the email and Slack sinks, and this runs only when a claim
    // has gone wrong.
    const { dispatchAlert } = await import("@/services/alertService");
    const sent = await withTimeout(
      dispatchAlert({
        // The alert service sends to Slack and email once an hour per component, so each claim is its own
        // component: a second claim paid twice inside the hour is still sent.
        component: `chain-claim-double:${claim.id}`,
        componentLabel: "ESMS claim paid twice",
        previous: "OK",
        current: "INCIDENT",
        severity: "error",
        title: "An on-chain ESMS claim was refunded AND minted",
        message: `Claim ${claim.id} (user ${claim.userId}): ${what}. The user holds the coins twice. Compare the claim's onchain_claim_refund rows in token_transactions with its mint on-chain, then recover the surplus.`,
      }).then(() => true),
      ALERT_DEADLINE_MS,
      false,
    );
    if (!sent) _logger.error("[esmsClaimRefund] the alert for a claim the user holds twice was not confirmed in time:", { claimRowId: claim.id });
  } catch (err) {
    _logger.error("[esmsClaimRefund] could not raise the alert for a claim the user holds twice:", err);
  }
}

/** The row's error text, as an operator reads it in `esms_onchain_claims.error`. */
const REFUNDED_NOT_MINTED = "Its refund is already in the ledger; closed without minting";
const REFUNDED_AND_MINTED = "Its refund is already in the ledger AND it is minted on-chain; closed as refunded, needs an operator";

/**
 * Close a claim as refunded when its refund is already in the ledger. `mintedOnchain` is what the
 * caller read from the chain. A claim that is minted AND refunded is closed as refunded, not
 * minted, so the wallet invariant check (on-chain balance must not exceed the minted claims) can
 * see the surplus when it samples that wallet. It is a `double` whether or not the row could be
 * closed: the user holds the coins on-chain either way.
 */
export async function closeClaimRefundedInLedger(
  claim: EsmsOnchainClaim,
  mintedOnchain: boolean,
): Promise<RefundInLedger> {
  const refund = await readClaimRefund(claim);
  if (refund === "unreadable") return "unreadable";
  if (refund === "missing") return "none";
  const closed = await esmsOnchainClaimService.markRefunded(claim.id, mintedOnchain ? REFUNDED_AND_MINTED : REFUNDED_NOT_MINTED);
  if (mintedOnchain || closed === "conflict") {
    await reportDoublePayout(claim, "a claim has its refund in the ledger AND is minted", {
      mintedOnchain,
      rowAlreadyMinted: closed === "conflict",
    });
    return "double";
  }
  return closed === "failed" ? "unclosed" : "closed";
}

/**
 * Record a claim as minted. A claim that is already refunded is a double payout, so the conflict is
 * logged here, in one place, instead of being dropped by each caller. `txHash`: a string sets it,
 * `null` clears it (another sender minted the claim, so the hash on the row is not the mint's), and
 * no argument keeps the one on the row.
 */
export async function recordClaimMinted(
  claim: Pick<EsmsOnchainClaim, "id" | "userId">,
  txHash?: string | null,
): Promise<ClaimClose> {
  const closed = txHash === undefined
    ? await esmsOnchainClaimService.markMinted(claim.id)
    : await esmsOnchainClaimService.markMinted(claim.id, txHash);
  if (closed === "conflict") await reportDoublePayout(claim, "a claim that was refunded is minted on-chain");
  return closed;
}
