/**
 * What to do with a claim whose mint transaction reverted.
 *
 * A revert does not mean the claim was never minted: the contract rejects a repeated claim
 * id, so a transaction can revert because another sender's transaction already minted it.
 * The coins go back only when the chain, read as of the block that reverted, says the claim
 * was never minted, and the claim row is closed only when the credit that returns them is
 * confirmed. Anything short of that leaves the claim open, so the next request, or the sweep,
 * settles it from the ledger and the chain instead of from what this request guessed.
 *
 * @file src/services/esmsClaimRevert.ts
 */

import { readEsmsClaimed } from "@/lib/esms-chain/contract";
import { claimRefundKey, recordClaimMinted, reportDoublePayout } from "@/services/esmsClaimRefund";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";
import { tokenEconomy } from "@/services/TokenEconomyService";

/**
 * - `minted`: another sender minted it; nothing to refund.
 * - `pending`: the chain could not be read; the claim stays open.
 * - `refunded`: the refund is confirmed in the ledger.
 * - `refund_unconfirmed`: the credit was not confirmed; the claim stays open.
 */
export type RevertedClaim = "minted" | "pending" | "refunded" | "refund_unconfirmed";

/** `revertedAt` is the block number of the reverted receipt. */
export async function settleRevertedClaim(claim: EsmsOnchainClaim, revertedAt: bigint): Promise<RevertedClaim> {
  let mintedOnchain: boolean;
  try {
    mintedOnchain = await readEsmsClaimed(claim.claimId, revertedAt);
  } catch {
    await esmsOnchainClaimService.recordError(claim.id, "The mint reverted and the chain could not be read; kept open");
    return "pending";
  }
  if (mintedOnchain) {
    // Another sender minted it, so the hash on the row (our reverted transaction's) is not the mint's.
    await recordClaimMinted(claim, null);
    return "minted";
  }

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
      description: "Refund — on-chain ESMS claim reverted",
      idempotencyKey: claimRefundKey(claim.id),
    },
  );
  // `replayed` is a credit already written under this key: confirmed. Anything else wrote nothing.
  if (credit.status !== "credited" && credit.status !== "replayed") {
    await esmsOnchainClaimService.recordError(claim.id, "The mint reverted and its refund could not be confirmed; kept open to retry");
    return "refund_unconfirmed";
  }

  // The credit is in the ledger, so the coins are back even if the row cannot be closed now:
  // the next request finds the refund rows and closes it.
  const closed = await esmsOnchainClaimService.markRefunded(claim.id, "claimMint reverted");
  if (closed === "conflict") await reportDoublePayout(claim, "refunded a claim that is minted");
  return "refunded";
}
