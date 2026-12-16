/**
 * Confirming a claim mint that was sent, for both senders: the claim route, which a user is waiting
 * on, and the hourly sweep. They share it because the hard case is easy to get wrong twice: viem
 * answers with ANOTHER transaction's receipt when this one's nonce was reused, and that receipt
 * proves nothing about this claim by itself.
 *
 * @file src/services/esmsClaimConfirm.ts
 */

import { esmsPublicClient, readEsmsClaimed } from "@/lib/esms-chain/contract";
import { recordClaimMinted } from "@/services/esmsClaimRefund";
import { esmsOnchainClaimService, type ClaimClose, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";
import type { Hex } from "viem";

export type MintConfirmation =
  /**
   * `txHash` is the transaction that minted the claim when it was the one sent here, else null.
   * `recorded` is what closing the claim's row did.
   */
  | { status: "minted"; txHash: Hex | null; recorded: ClaimClose }
  | { status: "pending" }
  /** `blockNumber` is the block that reverted: the chain is read as of it before any refund. */
  | { status: "reverted"; blockNumber: bigint };

/**
 * Record a sent mint's hash, wait up to `timeoutMs` for its receipt, and fall back to claimed()
 * when none arrives. Closes the row when the claim is minted. A wait of 0 or less records the hash
 * and answers `pending`: viem reads a timeout of 0 as no timeout at all.
 */
export async function confirmClaimMint(claim: EsmsOnchainClaim, txHash: Hex, timeoutMs: number): Promise<MintConfirmation> {
  await esmsOnchainClaimService.recordTxHash(claim.id, txHash);
  if (timeoutMs <= 0) return { status: "pending" };
  // Set once a receipt for ANOTHER transaction arrived: this one never mined, whatever is read after.
  let replaced = false;
  try {
    const receipt = await esmsPublicClient().waitForTransactionReceipt({ hash: txHash, timeout: timeoutMs });
    // viem answers with the REPLACEMENT transaction's receipt when this one's nonce was reused. That
    // receipt, reverted or not, is about another transaction: this one never ran. A revert is this
    // claim's only when it is this transaction's; a success is when it is, or claimed() says minted as of it.
    const ours = receipt.transactionHash.toLowerCase() === txHash.toLowerCase();
    replaced = !ours;
    if (ours && receipt.status === "reverted") return { status: "reverted", blockNumber: receipt.blockNumber };
    if (receipt.status === "success" && (ours || (await readEsmsClaimed(claim.claimId, receipt.blockNumber)))) {
      // A replaced transaction never mined, so its hash is not the mint's: it is not recorded as it.
      const mintedBy = ours ? txHash : null;
      return { status: "minted", txHash: mintedBy, recorded: await recordClaimMinted(claim, mintedBy) };
    }
    await esmsOnchainClaimService.recordError(claim.id, "a receipt arrived for another transaction — reconciling on the next request or sweep");
    return { status: "pending" };
  } catch {
    // Timeout / RPC error — the tx may still mine. claimed() is the tiebreaker;
    // if it is not yet visible the claim stays pending and reconciles later.
    try {
      if (await readEsmsClaimed(claim.claimId)) {
        // Minted, but by this transaction only if no other one's receipt arrived in its place.
        const mintedBy = replaced ? null : txHash;
        return { status: "minted", txHash: mintedBy, recorded: await recordClaimMinted(claim, mintedBy) };
      }
    } catch {
      // chain unreadable — stay pending
    }
    await esmsOnchainClaimService.recordError(claim.id, "receipt timeout — reconciling on the next request or sweep");
    return { status: "pending" };
  }
}
