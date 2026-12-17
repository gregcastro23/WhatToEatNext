/**
 * Unlinked-wallet ESMS claim expiration & auto-refund.
 *
 * Claims opened without a linked EVM wallet (or whose user unlinked their wallet) wait in
 * `pending` during the grace period. Once past {@link UNLINKED_WALLET_EXPIRE_DAYS} days with no
 * broadcast transaction (`tx_hash IS NULL`), the reconciler takes an exclusive lease, re-checks
 * the chain, credits the user's off-chain ESMS under `onchain_claim_refund:<claimRowId>`, and
 * closes the row as `refunded` with a clean audit trail.
 *
 * @file src/services/esmsClaimExpire.ts
 */

import { readEsmsClaimed } from "@/lib/esms-chain/contract";
import { _logger } from "@/lib/logger";
import { claimRefundKey, recordClaimMinted, reportDoublePayout } from "@/services/esmsClaimRefund";
import { esmsOnchainClaimService, type ClaimClose, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";
import { tokenEconomy } from "@/services/TokenEconomyService";

/** Days an unlinked-wallet claim stays open before automatic expiration and off-chain refund. */
export const UNLINKED_WALLET_EXPIRE_DAYS = 14;

const UNLINKED_WALLET_EXPIRE_MS = UNLINKED_WALLET_EXPIRE_DAYS * 24 * 60 * 60 * 1000;

export const EXPIRED_UNLINKED_WALLET_NOTE =
  `Expired after ${UNLINKED_WALLET_EXPIRE_DAYS} days without a linked wallet; off-chain ESMS auto-refunded`;

export const EXPIRED_UNLINKED_WALLET_DESCRIPTION =
  `Refund — unlinked-wallet on-chain ESMS claim expired after ${UNLINKED_WALLET_EXPIRE_DAYS} days`;

export type UnlinkedClaimOutcome =
  | { status: "held" }
  | { status: "expired" }
  | { status: "minted"; recorded: ClaimClose }
  | { status: "skipped" }
  | { status: "failed"; reason: string };

/** True once the claim has reached or passed the unlinked-wallet grace window. */
export function isPastUnlinkedGracePeriod(createdAt: string, nowMs = Date.now()): boolean {
  const createdMs = Date.parse(createdAt);
  return Number.isFinite(createdMs) && nowMs - createdMs >= UNLINKED_WALLET_EXPIRE_MS;
}

async function closeExpiredClaim(claim: EsmsOnchainClaim): Promise<UnlinkedClaimOutcome> {
  const closed = await esmsOnchainClaimService.markRefunded(claim.id, EXPIRED_UNLINKED_WALLET_NOTE);
  if (closed === "conflict") {
    await reportDoublePayout(claim, "expired unlinked-wallet claim was refunded while minted");
    return { status: "failed", reason: `Claim ${claim.id}: expired refund conflicted with minted status` };
  }
  if (closed === "failed") {
    await esmsOnchainClaimService.recordError(
      claim.id,
      "Expired unlinked-wallet claim refund is in the ledger but the claim could not be closed",
    );
    return { status: "failed", reason: `Claim ${claim.id}: expired refund is in the ledger but row could not be closed` };
  }
  _logger.info("[esmsClaimExpire] Expired unlinked-wallet claim auto-refunded", {
    claimRowId: claim.id,
    userId: claim.userId,
    targetChain: claim.targetChain,
    graceDays: UNLINKED_WALLET_EXPIRE_DAYS,
    amounts: claim.amounts,
  });
  return { status: "expired" };
}

async function refundExpiredClaim(claim: EsmsOnchainClaim): Promise<UnlinkedClaimOutcome> {
  const { amounts } = claim;
  const credit = await tokenEconomy.creditMultipleTokensDetailed(
    claim.userId,
    [
      { tokenType: "Spirit", amount: amounts.spirit },
      { tokenType: "Essence", amount: amounts.essence },
      { tokenType: "Matter", amount: amounts.matter },
      { tokenType: "Substance", amount: amounts.substance },
    ],
    "onchain_claim_refund",
    {
      sourceId: claim.id,
      description: EXPIRED_UNLINKED_WALLET_DESCRIPTION,
      idempotencyKey: claimRefundKey(claim.id),
    },
  );
  if (credit.status !== "credited" && credit.status !== "replayed") {
    await esmsOnchainClaimService.recordError(
      claim.id,
      "Expired unlinked-wallet claim refund could not be confirmed; kept open to retry",
    );
    return { status: "failed", reason: `Claim ${claim.id}: expired unlinked-wallet refund could not be confirmed` };
  }
  return closeExpiredClaim(claim);
}

/**
 * Hold an unlinked-wallet claim within its grace period, or expire and auto-refund it once past
 * {@link UNLINKED_WALLET_EXPIRE_DAYS} days without a linked wallet.
 */
export async function settleUnlinkedClaim(claim: EsmsOnchainClaim): Promise<UnlinkedClaimOutcome> {
  if (!isPastUnlinkedGracePeriod(claim.createdAt)) {
    await esmsOnchainClaimService.recordError(claim.id, "The user has no linked wallet; the claim waits until one is linked");
    return { status: "held" };
  }
  if (claim.txHash !== null) {
    await esmsOnchainClaimService.recordError(
      claim.id,
      "Expired unlinked-wallet claim has a prior mint tx_hash; operator review required before refund",
    );
    return {
      status: "failed",
      reason: `Claim ${claim.id}: unlinked wallet past ${UNLINKED_WALLET_EXPIRE_DAYS}d grace period with prior tx ${claim.txHash}`,
    };
  }
  const taken = await esmsOnchainClaimService.acquireUnlinkedRefundSlot(
    claim.id,
    claim.userId,
    UNLINKED_WALLET_EXPIRE_DAYS,
  );
  if (!taken) return { status: "skipped" };

  if (await readEsmsClaimed(claim.claimId)) {
    return { status: "minted", recorded: await recordClaimMinted(claim, null) };
  }
  return refundExpiredClaim(claim);
}
