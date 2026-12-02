/**
 * Proof that an on-chain claim's coins left the off-chain balance. The claim row
 * is created before its debit, so nothing is minted for a claim, and nothing is
 * credited back for it, until its debit rows are in the ledger.
 *
 * @file src/services/esmsClaimDebit.ts
 */

import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const AXES = ["Spirit", "Essence", "Matter", "Substance"] as const;

/** Longer than any request that could still be debiting a new claim. */
const UNDEBITED_GRACE_MS = 10 * 60_000;

/** The ledger key prefix of a claim's debit. */
export function claimDebitKey(claimRowId: string): string {
  return `onchain_claim:${claimRowId}`;
}

export type ClaimDebit = "recorded" | "missing" | "unreadable";

export async function readClaimDebit({ id, userId }: Pick<EsmsOnchainClaim, "id" | "userId">): Promise<ClaimDebit> {
  try {
    const result = await executeQuery(
      `SELECT 1 FROM token_transactions
        WHERE user_id = $1::uuid AND idempotency_key = ANY($2::text[]) AND amount < 0
        LIMIT 1`,
      [userId, AXES.map((axis) => `${claimDebitKey(id)}:${axis}`)],
    );
    return result.rows.length > 0 ? "recorded" : "missing";
  } catch (err) {
    _logger.error(`[esmsClaimDebit] Could not read the debit of claim ${id}:`, err);
    return "unreadable";
  }
}

/**
 * A claim whose debit is not in the ledger: closed, with nothing minted or
 * credited, once no request can still be debiting it; otherwise left pending to
 * be checked again.
 */
export async function holdUndebitedClaim(
  claim: EsmsOnchainClaim,
  debit: Exclude<ClaimDebit, "recorded">,
): Promise<"closed" | "waiting"> {
  if (debit === "missing" && Date.now() - new Date(claim.createdAt).getTime() > UNDEBITED_GRACE_MS) {
    await esmsOnchainClaimService.markRefunded(claim.id, "No debit was recorded; closed without minting or credit");
    return "closed";
  }
  await esmsOnchainClaimService.recordError(
    claim.id,
    debit === "missing" ? "Waiting for the claim's debit" : "The claim's debit could not be read",
  );
  return "waiting";
}
