/**
 * Job 1 of chainReconcileService: settle the on-chain ESMS claims the request path lost track of.
 * Two passes over `pending` claims, each safe to re-run:
 *
 * - Confirm: a claim whose mint was sent and whose sender is gone. When the contract says
 *   claimed(claimId) it is recorded as minted. This pass sends nothing, so it need not wait the
 *   30 minutes a re-send does.
 * - Re-send: a claim nobody has touched for 30 minutes. Already minted: recorded. Not debited, or
 *   already refunded: closed, never minted. Otherwise its mint is sent again (the contract's claimId
 *   uniqueness makes that idempotent), to the user's current linked wallet as in the route; a user
 *   with none leaves the claim waiting.
 *
 * @file src/services/esmsClaimSettler.ts
 */

import { isAddress } from "viem";
import { executeQuery } from "@/lib/database";
import { formatStoredLedgerEsms } from "@/lib/economy/esmsQuantization";
import { esmsOnchainConfigured, readEsmsClaimed } from "@/lib/esms-chain/contract";
import { mintEsmsClaim, minterConfigured, preflightEsmsClaimMint } from "@/lib/esms-chain/minter";
import { _logger } from "@/lib/logger";
import { confirmClaimMint } from "@/services/esmsClaimConfirm";
import { holdUndebitedClaim, readClaimDebit } from "@/services/esmsClaimDebit";
import { settleUnlinkedClaim, type UnlinkedClaimOutcome } from "@/services/esmsClaimExpire";
import { closeClaimRefundedInLedger, recordClaimMinted } from "@/services/esmsClaimRefund";
import { esmsOnchainClaimService, type ClaimClose, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";
import type { Address, Hex } from "viem";

/**
 * A sent claim is checked once nobody has touched it for this long. Basis: the claim route's
 * `maxDuration` is 60 s, so the request that sent it is over. `esmsClaimSettler.test.ts` pins this
 * at or above that limit.
 */
export const CONFIRM_AFTER_MINUTES = 1;

/** A claim is sent again only once nobody has touched it for this long. */
export const RESEND_AFTER_MINUTES = 30;

/**
 * How long one run waits, in total, for the mints it re-sends. Basis: the cron has 60 s for four
 * jobs, of which the NFT job may wait 36 s; Base makes a block every 2 s, so 10 s confirms several
 * claims. A mint not confirmed by then is confirmed by the next run.
 */
export const RESEND_CONFIRM_BUDGET_MS = 10_000;

/**
 * A re-send is waited for only while this much of the budget is left. Basis: two of Base's 2 s blocks.
 * In less, a healthy mint can look stuck.
 */
const MIN_CONFIRM_WAIT_MS = 4_000;

export interface ClaimSettlerSummary {
  scanned: number;
  reconciled: number; // minted on-chain and recorded (before this run or after its re-send), expired, or never debited/already refunded (closed)
  retried: number; // mint re-sent
  held: number; // waiting for the user to link a wallet within grace period: nothing an operator can fix, so not a failure
  expired: number; // unlinked-wallet claim past grace period that was auto-refunded
  failures: number;
  firstError?: string;
  /** Why the claims could not be listed. The run did not do its job, but no claim is known to be stuck. */
  listError?: string;
}

/** What is left of {@link RESEND_CONFIRM_BUDGET_MS}; every re-send of a run draws on the same one. */
interface ConfirmBudget {
  remainingMs: number;
}

function countFailure(summary: ClaimSettlerSummary, cause: string): void {
  summary.failures++;
  summary.firstError ??= cause;
}

function countMinted(summary: ClaimSettlerSummary, recorded: ClaimClose): void {
  summary[recorded === "closed" || recorded === "already" ? "reconciled" : "failures"]++;
}

/** Only a claim whose debit is in the ledger may be minted; others are closed or held. */
async function mayMint(claim: EsmsOnchainClaim, summary: ClaimSettlerSummary): Promise<boolean> {
  const recorded = await readClaimDebit(claim);
  if (recorded === "recorded") return true;
  const held = await holdUndebitedClaim(claim, recorded);
  summary[held === "closed" ? "reconciled" : "failures"]++;
  return false;
}

/**
 * A claim that is minted on-chain, or whose refund is in the ledger, is settled without a
 * send. True when the claim was settled or has to wait (counted in the summary). A claim that is
 * minted AND refunded (`double`), or whose row could not be closed, counts as a failure, which is
 * what raises the "ESMS claim settler" alert: nothing else samples every wallet.
 */
async function settledWithoutSending(
  claim: EsmsOnchainClaim,
  mintedOnchain: boolean,
  summary: ClaimSettlerSummary,
): Promise<boolean> {
  const refund = await closeClaimRefundedInLedger(claim, mintedOnchain);
  if (refund === "unreadable" || refund === "unclosed") {
    await esmsOnchainClaimService.recordError(
      claim.id,
      refund === "unreadable" ? "The claim's refund could not be read" : "The claim's refund is in the ledger but the claim could not be closed",
    );
    summary.failures++;
    return true;
  }
  if (refund === "double") {
    summary.failures++;
    return true;
  }
  if (refund === "closed") {
    summary.reconciled++;
    return true;
  }
  if (!mintedOnchain) return false;
  countMinted(summary, await recordClaimMinted(claim));
  return true;
}

/**
 * The wallet a re-sent claim is minted to: the user's CURRENT linked wallet, exactly as the route
 * resolves it (the claim id carries no recipient commitment). Null when they have none. Both senders
 * must agree, since the first transaction to mine decides where the soulbound coins land, and the
 * route sends nothing for a user with no wallet: the coins are not minted to a wallet the user has
 * unlinked, which they may no longer hold and the wallet check no longer audits.
 */
async function recipientOf(claim: EsmsOnchainClaim): Promise<Address | null> {
  const current = await executeQuery<{ wallet_address: string | null }>(
    "SELECT wallet_address FROM users WHERE id = $1",
    [claim.userId],
  );
  const wallet = current.rows[0]?.wallet_address;
  return wallet && isAddress(wallet, { strict: false }) ? wallet : null;
}

/**
 * What became of a mint this run re-sent. One that is not confirmed is left to the next run. If it was
 * given time to confirm and the claim had already been sent before, it also counts as a failure, which
 * raises the alert: two transactions in a row that never confirmed are a signer or gas problem that
 * sending again does not fix. Every re-send touches the row, so its own timestamps can never show that.
 */
async function settleResent(
  claim: EsmsOnchainClaim,
  txHash: Hex,
  budget: ConfirmBudget,
  summary: ClaimSettlerSummary,
): Promise<void> {
  const waitMs = budget.remainingMs < MIN_CONFIRM_WAIT_MS ? 0 : budget.remainingMs;
  const sentAt = Date.now();
  const confirmed = await confirmClaimMint(claim, txHash, waitMs);
  budget.remainingMs -= Date.now() - sentAt;
  if (confirmed.status === "minted") {
    countMinted(summary, confirmed.recorded);
    return;
  }
  if (confirmed.status === "reverted") {
    // An earlier transaction for this claim may have mined first: then this one reverted as a repeat,
    // and its hash is not the mint's.
    if (await readEsmsClaimed(claim.claimId, confirmed.blockNumber)) {
      countMinted(summary, await recordClaimMinted(claim, null));
      return;
    }
    await esmsOnchainClaimService.recordError(claim.id, "reconcile: the re-sent mint reverted");
    countFailure(summary, `Claim ${claim.id}: the re-sent mint ${txHash} reverted`);
    return;
  }
  if (claim.txHash && waitMs > 0) {
    countFailure(summary, `Claim ${claim.id}: neither ${claim.txHash} nor its re-send ${txHash} has confirmed`);
  }
}

function applyUnlinkedOutcome(outcome: UnlinkedClaimOutcome, summary: ClaimSettlerSummary): void {
  switch (outcome.status) {
    case "held":
      summary.held++;
      break;
    case "expired":
      summary.expired++;
      summary.reconciled++;
      break;
    case "minted":
      countMinted(summary, outcome.recorded);
      break;
    case "failed":
      countFailure(summary, outcome.reason);
      break;
    case "skipped":
      break;
  }
}

/** Settle one stale claim: record what the chain and the ledger already say, or re-send its mint. */
async function settleStaleClaim(claim: EsmsOnchainClaim, budget: ConfirmBudget, summary: ClaimSettlerSummary): Promise<void> {
  const mintedOnchain = await readEsmsClaimed(claim.claimId);
  if (!mintedOnchain && !(await mayMint(claim, summary))) return;
  if (await settledWithoutSending(claim, mintedOnchain, summary)) return;
  // Closing or expiring an unlinked claim needs neither the minter nor a linked wallet.
  const recipient = await recipientOf(claim);
  if (!recipient) {
    applyUnlinkedOutcome(await settleUnlinkedClaim(claim), summary);
    return;
  }
  if (!minterConfigured()) {
    countFailure(summary, "ESMS minter not configured");
    return;
  }
  const amounts = {
    spirit: formatStoredLedgerEsms(claim.amounts.spirit),
    essence: formatStoredLedgerEsms(claim.amounts.essence),
    matter: formatStoredLedgerEsms(claim.amounts.matter),
    substance: formatStoredLedgerEsms(claim.amounts.substance),
  };
  const preflight = await preflightEsmsClaimMint({
    to: recipient,
    claimId: claim.claimId,
    amounts,
  });
  if (!preflight.ok) {
    await esmsOnchainClaimService.recordError(claim.id, `reconcile: ${preflight.reason}`);
    countFailure(summary, preflight.reason);
    return;
  }
  // Another sender may be settling this claim right now; it sends only with the slot.
  if (!(await esmsOnchainClaimService.acquireSendSlot(claim.id, recipient))) return;
  // Not on-chain → re-send with the SAME claimId (contract-idempotent).
  const txHash = await mintEsmsClaim({
    to: recipient,
    claimId: claim.claimId,
    amounts,
  });
  summary.retried++;
  await settleResent(claim, txHash, budget, summary);
}

/** The claims a pass works on. A list that cannot be read fails the run ({@link ClaimSettlerSummary.listError}): it is not an empty one. */
async function worklist(
  list: () => Promise<EsmsOnchainClaim[]>,
  summary: ClaimSettlerSummary,
): Promise<EsmsOnchainClaim[]> {
  try {
    return await list();
  } catch (err) {
    _logger.error("[esmsClaimSettler] could not list the claims to settle:", err);
    summary.listError ??= err instanceof Error ? err.message : String(err);
    return [];
  }
}

/** Record the claims the chain has already minted, among those sent too recently to send again. */
async function confirmSentClaims(rail: string, limit: number, summary: ClaimSettlerSummary): Promise<void> {
  const age = { minMinutes: CONFIRM_AFTER_MINUTES, maxMinutes: RESEND_AFTER_MINUTES };
  const sent = await worklist(() => esmsOnchainClaimService.listSentPending(age, limit, rail), summary);
  for (const claim of sent) {
    try {
      if (!(await readEsmsClaimed(claim.claimId))) continue;
      summary.scanned++;
      await settledWithoutSending(claim, true, summary);
    } catch (err) {
      // Not a failure yet: the re-send pass reads the claim again next run, and counts it there.
      _logger.error(`[esmsClaimSettler] could not check the sent claim ${claim.id}:`, err);
    }
  }
}

/** 1. Settle in-flight ESMS claims the request path lost track of on a specific rail. */
export async function settleStaleClaims(rail: string, limit = 25): Promise<ClaimSettlerSummary> {
  const summary: ClaimSettlerSummary = { scanned: 0, reconciled: 0, retried: 0, held: 0, expired: 0, failures: 0 };
  if (rail.startsWith("eip155:") && !esmsOnchainConfigured()) return summary;
  if (rail.startsWith("solana:")) {
    // Solana settlement is handled by ASOL worker; WTEN does not hold Solana signing keys.
    return summary;
  }

  await confirmSentClaims(rail, limit, summary);
  const budget: ConfirmBudget = { remainingMs: RESEND_CONFIRM_BUDGET_MS };
  const stale = await worklist(() => esmsOnchainClaimService.listStalePending(RESEND_AFTER_MINUTES, limit, rail), summary);
  for (const claim of stale) {
    summary.scanned++;
    try {
      await settleStaleClaim(claim, budget, summary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      countFailure(summary, msg);
      await esmsOnchainClaimService.recordError(claim.id, `reconcile: ${msg}`);
    }
  }
  return summary;
}
