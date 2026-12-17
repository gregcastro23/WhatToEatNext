/**
 * Persistence for ESMS on-chain claims — the bridge ledger that moves a user's
 * off-chain earned balance onto the soulbound EsmsToken (Base) via claimMint.
 *
 * Lifecycle: pending (off-chain debit committed, mint in flight/retryable) →
 * minted (claimMint confirmed) | refunded (permanently failed, debit re-credited).
 * claim_id is the bytes32 the CONTRACT enforces uniqueness on, so any pending
 * row can always be reconciled against readEsmsClaimed(claim_id) — retries never
 * double-mint and an interrupted request never strands tokens.
 */

import { randomUUID } from "crypto";
import { keccak256, toHex } from "viem";
import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { CLAIM_SEND_LEASE_SECONDS, acquireSendSlot, acquireUnlinkedRefundSlot, closeClaim, pendingClaimState, type ClaimClose } from "@/services/esmsOnchainClaimClosing";
import type { Hex } from "viem";

export { CLAIM_SEND_LEASE_SECONDS, type ClaimClose };

export interface EsmsClaimAmounts {
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

export interface EsmsOnchainClaim {
  id: string;
  userId: string;
  /** The wallet its mint was last sent to: each re-send records the one it uses. */
  walletAddress: string;
  claimId: Hex;
  targetChain: string;
  amounts: EsmsClaimAmounts;
  status: "pending" | "minted" | "refunded";
  txHash: string | null;
  error: string | null;
  transactionGroupId: string | null;
  createdAt: string;
}

/** A claim as POST /api/economy/claim-onchain returns it. */
export interface EsmsClaimResponse {
  claimId: string;
  amounts: EsmsClaimAmounts;
  status: EsmsOnchainClaim["status"];
  txHash: string | null;
  explorerUrl: string | null;
}

/** GET /api/economy/claim-onchain (200). */
export interface EsmsClaimStatusResponse {
  success: true;
  configured: boolean;
  walletAddress: string | null;
  walletLinked: boolean;
  offchain: EsmsClaimAmounts;
  onchain: EsmsClaimAmounts | null;
  pendingClaim: EsmsOnchainClaim | null;
  recentClaims: EsmsOnchainClaim[];
  chain: {
    chainId: number;
    chainName: string;
    testnet: boolean;
    contractAddress: string | null;
    explorerBaseUrl: string | null;
  };
}

interface ClaimRow {
  id: string;
  user_id: string;
  wallet_address: string;
  claim_id: string;
  target_chain: string;
  spirit: string;
  essence: string;
  matter: string;
  substance: string;
  status: "pending" | "minted" | "refunded";
  tx_hash: string | null;
  error: string | null;
  transaction_group_id: string | null;
  created_at: string;
}

function rowToClaim(row: ClaimRow): EsmsOnchainClaim {
  return {
    id: row.id,
    userId: row.user_id,
    walletAddress: row.wallet_address,
    claimId: row.claim_id as Hex,
    targetChain: row.target_chain,
    amounts: {
      spirit: parseFloat(row.spirit) || 0,
      essence: parseFloat(row.essence) || 0,
      matter: parseFloat(row.matter) || 0,
      substance: parseFloat(row.substance) || 0,
    },
    status: row.status,
    txHash: row.tx_hash,
    error: row.error,
    transactionGroupId: row.transaction_group_id,
    createdAt: row.created_at,
  };
}

/** Deterministic bytes32 claim id for a claim row (the on-chain idempotency key). */
export function deriveClaimId(claimRowId: string): Hex {
  return keccak256(toHex(`esms-claim:${claimRowId}`));
}

export const esmsOnchainClaimService = {
  /**
   * Open a new pending claim. Returns null on DB error — including the partial
   * unique index rejecting a second in-flight claim for the same user and rail (the
   * caller should reconcile the existing pending claim instead).
   */
  async createPending(input: {
    userId: string;
    walletAddress: string;
    amounts: EsmsClaimAmounts;
    targetChain: string;
  }): Promise<EsmsOnchainClaim | null> {
    const id = randomUUID();
    const claimId = deriveClaimId(id);
    try {
      const res = await executeQuery<ClaimRow>(
        `INSERT INTO esms_onchain_claims
           (id, user_id, wallet_address, claim_id, target_chain, spirit, essence, matter, substance)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          id,
          input.userId,
          input.walletAddress,
          claimId,
          input.targetChain,
          input.amounts.spirit,
          input.amounts.essence,
          input.amounts.matter,
          input.amounts.substance,
        ],
      );
      return res.rows[0] ? rowToClaim(res.rows[0]) : null;
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] createPending failed:", err);
      return null;
    }
  },

  /**
   * In-flight claims for a target chain untouched for `minAgeMinutes`, the one touched least
   * recently first — the reconcile cron's worklist. Fresh claims are skipped so the cron never
   * races a request that is still confirming its own mint. The order is by last touch, not by
   * creation: a claim the sweep keeps holding (its user has no wallet) is touched on every run
   * and goes to the back, so enough of them cannot fill the worklist and starve the rest.
   * Throws when the claims cannot be read: that is not the same as having none to settle.
   */
  async listStalePending(minAgeMinutes: number, limit: number, targetChain: string): Promise<EsmsOnchainClaim[]> {
    const res = await executeQuery<ClaimRow>(
      `SELECT * FROM esms_onchain_claims
       WHERE status = 'pending'
         AND target_chain = $1
         AND updated_at < now() - ($2 || ' minutes')::interval
       ORDER BY updated_at ASC, created_at ASC LIMIT $3`,
      [targetChain, String(Math.max(1, minAgeMinutes)), Math.min(Math.max(limit, 1), 100)],
    );
    return res.rows.map(rowToClaim);
  },

  /**
   * In-flight claims whose mint was sent, last touched at least `minMinutes` ago but too recently for
   * {@link listStalePending} (`maxMinutes`), in the same order: the two lists never share a claim.
   * Throws when the claims cannot be read.
   */
  async listSentPending(age: { minMinutes: number; maxMinutes: number }, limit: number, targetChain: string): Promise<EsmsOnchainClaim[]> {
    const res = await executeQuery<ClaimRow>(
      `SELECT * FROM esms_onchain_claims
       WHERE status = 'pending' AND tx_hash IS NOT NULL
         AND target_chain = $1
         AND updated_at < now() - make_interval(mins => $2)
         AND updated_at >= now() - make_interval(mins => $3)
       ORDER BY updated_at ASC, created_at ASC LIMIT $4`,
      [targetChain, age.minMinutes, age.maxMinutes, Math.min(Math.max(limit, 1), 100)],
    );
    return res.rows.map(rowToClaim);
  },

  /** The user's in-flight claim for a specific target chain, if any. */
  async findPending(userId: string, targetChain: string): Promise<EsmsOnchainClaim | null> {
    try {
      const res = await executeQuery<ClaimRow>(
        `SELECT * FROM esms_onchain_claims
         WHERE user_id = $1 AND target_chain = $2 AND status = 'pending'
         ORDER BY created_at DESC LIMIT 1`,
        [userId, targetChain],
      );
      return res.rows[0] ? rowToClaim(res.rows[0]) : null;
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] findPending failed:", err);
      return null;
    }
  },

  /** Recent claim history for the wallet panel on a specific target chain. */
  async listRecent(userId: string, limit: number, targetChain: string): Promise<EsmsOnchainClaim[]> {
    try {
      const res = await executeQuery<ClaimRow>(
        `SELECT * FROM esms_onchain_claims
         WHERE user_id = $1 AND target_chain = $2
         ORDER BY created_at DESC LIMIT $3`,
        [userId, targetChain, Math.min(Math.max(limit, 1), 50)],
      );
      return res.rows.map(rowToClaim);
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] listRecent failed:", err);
      return [];
    }
  },

  /** Attach the off-chain debit's transaction group to the claim row. */
  async attachDebit(id: string, transactionGroupId: string): Promise<void> {
    try {
      await executeQuery(
        `UPDATE esms_onchain_claims
         SET transaction_group_id = $2, updated_at = now()
         WHERE id = $1`,
        [id, transactionGroupId],
      );
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] attachDebit failed:", err);
    }
  },

  /** Record a mint tx hash while it confirms (row stays pending until verified). */
  async recordTxHash(id: string, txHash: string): Promise<void> {
    try {
      await executeQuery(
        `UPDATE esms_onchain_claims
         SET tx_hash = $2, error = NULL, updated_at = now()
         WHERE id = $1 AND status = 'pending'`,
        [id, txHash],
      );
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] recordTxHash failed:", err);
    }
  },

  /**
   * Close a claim whose mint is confirmed on-chain. Only a pending claim is closed:
   * `conflict` means the claim was already refunded, and that the caller has found a
   * double payout, not a claim to record.
   */
  async markMinted(id: string, txHash?: string | null): Promise<ClaimClose> {
    return closeClaim(id, "minted", {
      // A hash sets the transaction; `null` clears it; no argument keeps the row's.
      sql: `UPDATE esms_onchain_claims
            SET status = 'minted', tx_hash = CASE WHEN $3::boolean THEN $2::text ELSE COALESCE($2::text, tx_hash) END,
                error = NULL, updated_at = now()
            WHERE id = $1 AND status = 'pending'
            RETURNING id`,
      values: [id, txHash ?? null, txHash === null],
    });
  },

  /** Keep the row pending (retryable) but remember why the last attempt failed. */
  async recordError(id: string, error: string): Promise<void> {
    try {
      await executeQuery(
        `UPDATE esms_onchain_claims
         SET error = $2, updated_at = now()
         WHERE id = $1 AND status = 'pending'`,
        [id, error.slice(0, 1000)],
      );
    } catch (err) {
      _logger.error("[esmsOnchainClaimService] recordError failed:", err);
    }
  },

  /** Close a claim whose debit was re-credited. Only a pending claim closes: `conflict` = already minted. */
  async markRefunded(id: string, error: string): Promise<ClaimClose> {
    return closeClaim(id, "refunded", {
      sql: `UPDATE esms_onchain_claims
            SET status = 'refunded', error = $2, updated_at = now()
            WHERE id = $1 AND status = 'pending'
            RETURNING id`,
      values: [id, error.slice(0, 1000)],
    });
  },

  acquireSendSlot,
  acquireUnlinkedRefundSlot,
  pendingClaimState,
};
