/**
 * Persistence for recipe-NFT mints — the off-chain ledger that bridges the ESMS
 * debit to the on-chain token. Best-effort: returns null when the DB is
 * unavailable so the mint response can still surface the result.
 */

import { executeQuery } from "@/lib/database";
import { _logger } from "@/lib/logger";
import type { RecipeNftCommitments } from "@/lib/recipe-nft/content";
import type { RecipeProvenance } from "@/lib/recipe-nft/mintableRecipe";
import type { MintOnChainResult } from "@/lib/recipe-nft/minter";
import type { CoinAmounts } from "@/lib/recipe-nft/types";

export interface RecordMintInput {
  userId: string;
  recipeId: string;
  title: string;
  provenance: RecipeProvenance;
  commitments: RecipeNftCommitments;
  engineVersion: number;
  aggregationMode: string;
  aSharp: number;
  cost: CoinAmounts;
  transactionGroupId: string | null;
  chainResult: MintOnChainResult;
  metadataUri?: string;
  /** Validated recipe payload, so the metadata/content routes can rebuild the token JSON. */
  recipeJson?: unknown;
  /**
   * The EXACT content envelope `contentHash` commits to. The content route
   * serves this verbatim; recomputing from the live catalog made the served
   * bytes drift from the hash in the URL (migration 57).
   */
  contentJson?: unknown;
  imageUrl?: string | null;
}

/** What the chain said about a mint: every key present, a field written only when it is not undefined. */
export interface MintOutcomeFields {
  chain: string | undefined;
  tokenId: string | undefined;
  txHash: string | undefined;
}

const REFUND_COINS = ["Spirit", "Essence", "Matter", "Substance"] as const;

/** The ledger key prefix of a mint's refund; the credit service adds `:<Coin>`. */
export function mintRefundKey(transactionGroupId: string): string {
  return `mint_refund:${transactionGroupId}`;
}

export type MintRefund = "recorded" | "missing" | "unreadable";

/** The mint recorded for one debit: found, none, or the lookup failed (which is not "none"). */
export type MintForDebit = { found: "row"; id: string } | { found: "none" } | { found: "unreadable" };

interface MintIdRow { id: unknown }
interface MintStatusRow { id: unknown; status: unknown }
interface MintPayloadRow {
  recipe_json: unknown;
  content_json: unknown;
  image_url: unknown;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export const recipeNftMintService = {
  /**
   * Insert a mint record; null on DB error or duplicate content_hash.
   *
   * `$13` (the status) is cast to text where it is used twice: the column is VARCHAR and
   * `$13 = 'minted'` is text, and PostgreSQL refuses a parameter whose two uses deduce
   * different types ("inconsistent types deduced for parameter $13"). Only a real database
   * says so: the mocked unit tests never ran this statement.
   */
  async recordMint(input: RecordMintInput): Promise<{ id: string } | null> {
    try {
      const res = await executeQuery<MintIdRow>(
        `INSERT INTO recipe_nft_mints
           (user_id, recipe_id, title, source, content_hash, computation_hash,
            ingredient_catalog_root, engine_version, aggregation_mode, a_sharp,
            cost, transaction_group_id, status, chain, token_id, tx_hash, metadata_uri,
            recipe_json, content_json, image_url, minted_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::text,$14,$15,$16,$17,$18,$19,$20,
                 CASE WHEN $13::text = 'minted' THEN now() ELSE NULL END)
         ON CONFLICT (content_hash) DO NOTHING
         RETURNING id`,
        [
          input.userId,
          input.recipeId,
          input.title,
          input.provenance.source,
          input.commitments.contentHash,
          input.commitments.computationHash,
          input.commitments.ingredientCatalogRoot,
          input.engineVersion,
          input.aggregationMode,
          input.aSharp,
          JSON.stringify(input.cost),
          input.transactionGroupId,
          input.chainResult.status,
          input.chainResult.chain ?? null,
          input.chainResult.tokenId ?? null,
          input.chainResult.txHash ?? null,
          input.metadataUri ?? null,
          input.recipeJson != null ? JSON.stringify(input.recipeJson) : null,
          input.contentJson != null ? JSON.stringify(input.contentJson) : null,
          // NOTE `|| null`, not `?? null`: an empty string here means "image
          // generation failed at mint time" — storing "" would permanently pin
          // a blank image, because the metadata route regenerates only when the
          // stored value is absent.
          input.imageUrl ?? null,
        ],
      );
      const id = readString(res.rows.at(0)?.id);
      return id ? { id } : null;
    } catch (err) {
      _logger.error("[recipeNftMintService] recordMint failed", err);
      return null;
    }
  },

  /**
   * Record that the mint transaction was sent and is not confirmed. Only a mint that is still
   * `pending_chain` or already `minting` moves: a minted mint never goes back. False when no
   * row moved.
   */
  async markMinting(id: string, sent: Pick<MintOutcomeFields, "chain" | "txHash">): Promise<boolean> {
    try {
      const res = await executeQuery<MintIdRow>(
        `UPDATE recipe_nft_mints
         SET status = 'minting', chain = COALESCE($2, chain), tx_hash = COALESCE($3, tx_hash)
         WHERE id = $1 AND status IN ('pending_chain', 'minting')
         RETURNING id`,
        [id, sent.chain ?? null, sent.txHash ?? null],
      );
      return res.rows.length > 0;
    } catch (err) {
      _logger.error("[recipeNftMintService] markMinting failed", err);
      return false;
    }
  },

  /** Record the confirmed token. False when no row moved (it was not open, or the write failed). */
  async markMinted(id: string, minted: MintOutcomeFields): Promise<boolean> {
    try {
      const res = await executeQuery<MintIdRow>(
        `UPDATE recipe_nft_mints
         SET status = 'minted', chain = COALESCE($2, chain), token_id = COALESCE($3, token_id),
             tx_hash = COALESCE($4, tx_hash), minted_at = now()
         WHERE id = $1 AND status IN ('pending_chain', 'minting')
         RETURNING id`,
        [id, minted.chain ?? null, minted.tokenId ?? null, minted.txHash ?? null],
      );
      return res.rows.length > 0;
    } catch (err) {
      _logger.error("[recipeNftMintService] markMinted failed", err);
      return false;
    }
  },

  /**
   * Remove a recorded mint that nothing can still complete, which frees its content hash for another
   * try: nothing was sent, or the one transaction that was sent reverted (the route logs its hash
   * before it removes the row, which never held it). Only a `pending_chain` row with no transaction
   * hash is removed: once the row holds a hash, it is the only record of a transaction that may
   * still mine. False when no row was removed.
   */
  async discardUnsent(id: string): Promise<boolean> {
    try {
      const res = await executeQuery<MintIdRow>(
        `DELETE FROM recipe_nft_mints
         WHERE id = $1 AND status = 'pending_chain' AND tx_hash IS NULL
         RETURNING id`,
        [id],
      );
      return res.rows.length > 0;
    } catch (err) {
      _logger.error("[recipeNftMintService] discardUnsent failed", err);
      return false;
    }
  },

  /**
   * Whether a mint's refund is in the ledger, found by the debit it returns. A row whose refund is
   * recorded must never be minted, whatever the row still says: the refund credit commits before
   * the row is removed, and a request can end between the two. Unreadable is not "missing".
   */
  async readRefund(userId: string, transactionGroupId: string): Promise<MintRefund> {
    try {
      const res = await executeQuery<MintIdRow>(
        `SELECT 1 FROM token_transactions
          WHERE user_id = $1::uuid AND idempotency_key = ANY($2::text[]) AND amount > 0
          LIMIT 1`,
        [userId, REFUND_COINS.map((coin) => `${mintRefundKey(transactionGroupId)}:${coin}`)],
      );
      return res.rows.length > 0 ? "recorded" : "missing";
    } catch (err) {
      _logger.error("[recipeNftMintService] readRefund failed", err);
      return "unreadable";
    }
  },

  /**
   * The mint recorded for one debit. A reply lost after `recordMint`'s INSERT committed leaves a
   * row that is this debit's own, not a duplicate of someone else's; refunding then would give
   * the user the token and their ESMS. An unreadable lookup is not "none".
   */
  async findByDebit(transactionGroupId: string): Promise<MintForDebit> {
    try {
      const res = await executeQuery<MintIdRow>(
        `SELECT id FROM recipe_nft_mints WHERE transaction_group_id = $1 LIMIT 1`,
        [transactionGroupId],
      );
      const id = readString(res.rows.at(0)?.id);
      return id ? { found: "row", id } : { found: "none" };
    } catch (error) {
      _logger.error("[recipeNftMintService] findByDebit failed", error);
      return { found: "unreadable" };
    }
  },

  /** Has this exact recipe content already been minted? */
  async findByContentHash(contentHash: string): Promise<{ id: string; status: string } | null> {
    try {
      const res = await executeQuery<MintStatusRow>(
        `SELECT id, status FROM recipe_nft_mints WHERE content_hash = $1 LIMIT 1`,
        [contentHash],
      );
      const row = res.rows.at(0);
      const id = readString(row?.id);
      const status = readString(row?.status);
      return id && status ? { id, status } : null;
    } catch (error) {
      _logger.error("[recipeNftMintService] findByContentHash failed", error);
      return null;
    }
  },

  /** Fetch a minted recipe's stored payload (for the metadata/content routes). */
  async getByContentHash(
    contentHash: string,
  ): Promise<{ recipeJson: unknown; contentJson: unknown; imageUrl: string | null } | null> {
    try {
      const res = await executeQuery<MintPayloadRow>(
        `SELECT recipe_json, content_json, image_url FROM recipe_nft_mints WHERE content_hash = $1 LIMIT 1`,
        [contentHash],
      );
      const row = res.rows.at(0);
      if (row?.recipe_json == null) return null;
      return {
        recipeJson: row.recipe_json,
        contentJson: row.content_json ?? null,
        // `|| null` deliberately: a legacy "" must read as absent so the
        // metadata route regenerates instead of serving a blank image forever.
        imageUrl: readString(row.image_url),
      };
    } catch (error) {
      _logger.error("[recipeNftMintService] getByContentHash failed", error);
      return null;
    }
  },
};
