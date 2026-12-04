/**
 * Chain reconciliation — heals every seam between the Postgres ledgers and
 * the Base (Sepolia) contracts. Four independent jobs, each safe to re-run:
 *
 * 1. settleStaleClaims — pending esms_onchain_claims older than 30min: if the
 *    contract says claimed(claimId), mark minted; otherwise, if the claim's
 *    debit is in the ledger, re-send the mint (the contract's claimId
 *    uniqueness makes retries idempotent). A claim without a debit is closed,
 *    and so is one whose refund is already in the ledger: it is never minted.
 *    The mint goes to the user's current linked wallet, as in the route; a user
 *    with none leaves the claim waiting.
 * 2. healBurnedPurchases — one-time shop items burn against a DETERMINISTIC
 *    orderId (keccak of shop:<user>:<slug>:), so "burned on-chain but never
 *    granted" is directly discoverable: recompute ids for wallet-linked users'
 *    ungranted one-time items, read redeemedOrders(), grant what burned.
 * 3. checkWalletInvariants — per wallet: on-chain balance must never EXCEED
 *    the sum of ledger-minted claims (burns only decrease it). A violation
 *    means tokens were minted outside the ledger → loud alert, no auto-fix.
 * 4. backfillPendingNfts — recipe_nft_mints stuck in pending_chain (created
 *    before the registry deployed, or whose request died after the debit) or
 *    minting (a transaction was sent and never confirmed): settle each from the
 *    registry, and mint it from the stored commitments only when it holds none.
 *
 * Everything is capped per run and returns a summary the cron reports.
 */

import { keccak256, toHex, formatUnits, isAddress } from "viem";
import { executeQuery } from "@/lib/database";
import { formatStoredLedgerEsms } from "@/lib/economy/esmsQuantization";
import {
  esmsOnchainConfigured,
  probeEsmsContract,
  readEsmsBalancesMany,
  readEsmsClaimed,
  readEsmsRedeemed,
  type EsmsContractStatus,
  type OnchainEsms,
} from "@/lib/esms-chain/contract";
import { mintEsmsClaim, minterConfigured, preflightEsmsClaimMint } from "@/lib/esms-chain/minter";
import { _logger } from "@/lib/logger";
import { recipeNftEnabled } from "@/lib/recipe-nft/contract";
import { defaultRecipient, mintRecipeOnChain, type MintOnChainResult } from "@/lib/recipe-nft/minter";
import { holdUndebitedClaim, readClaimDebit } from "@/services/esmsClaimDebit";
import { closeClaimRefundedInLedger, recordClaimMinted } from "@/services/esmsClaimRefund";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";
import { recipeNftMintService } from "@/services/recipeNftMintService";
import {
  walletInvariantsSql,
  walletInvariantsTotalCountSql,
} from "@/services/tokenEconomyQueries";
import { getSelfBaseUrl } from "@/utils/urlUtils";
import type { Address, Hex } from "viem";

const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const HEX32 = /^0x[0-9a-fA-F]{64}$/;

export interface ClaimSettlerSummary {
  scanned: number;
  reconciled: number; // claimed() was already true (marked minted), or never debited or already refunded (closed)
  retried: number; // mint re-sent
  held: number; // waiting for the user to link a wallet: nothing an operator can fix, so not a failure
  failures: number;
  firstError?: string;
}

export interface BurnHealSummary {
  pairsChecked: number;
  healed: number; // burned on-chain, grant inserted
  failures: number;
  firstError?: string;
  preflight?: EsmsContractStatus;
}

export interface InvariantSummary {
  walletsChecked: number;
  walletsTotal: number;
  violations: Array<{ wallet: string; coin: string; onchain: number; ledger: number }>;
  failures: number;
  firstError?: string;
  notConfigured?: boolean;
}

export interface NftBackfillSummary {
  scanned: number;
  minted: number;
  failures: number;
  firstError?: string;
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
  const recorded = await recordClaimMinted(claim);
  summary[recorded === "closed" || recorded === "already" ? "reconciled" : "failures"]++;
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

/** Settle one stale claim: record what the chain and the ledger already say, or re-send its mint. */
async function settleStaleClaim(claim: EsmsOnchainClaim, summary: ClaimSettlerSummary): Promise<void> {
  const mintedOnchain = await readEsmsClaimed(claim.claimId);
  if (!mintedOnchain && !(await mayMint(claim, summary))) return;
  if (await settledWithoutSending(claim, mintedOnchain, summary)) return;
  // The mint is still owed. Closing a claim needs neither the minter nor the user's wallet; sending does.
  if (!minterConfigured()) {
    summary.failures++;
    summary.firstError ??= "ESMS minter not configured";
    return;
  }
  const recipient = await recipientOf(claim);
  if (!recipient) {
    // Not a failure: no operator can link the user's wallet. The claim waits, as it does for the route,
    // and is counted so the heartbeat shows how many do.
    await esmsOnchainClaimService.recordError(claim.id, "The user has no linked wallet; the claim waits until one is linked");
    summary.held++;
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
    summary.failures++;
    summary.firstError ??= preflight.reason;
    return;
  }
  // Another sender may be settling this claim right now; it sends only with the slot.
  if (!(await esmsOnchainClaimService.acquireSendSlot(claim.id))) return;
  // Not on-chain → re-send with the SAME claimId (contract-idempotent).
  // Confirmation is next run's job: claimed() flips once it mines.
  const txHash = await mintEsmsClaim({
    to: recipient,
    claimId: claim.claimId,
    amounts,
  });
  await esmsOnchainClaimService.recordTxHash(claim.id, txHash);
  summary.retried++;
}

/** 1. Settle in-flight ESMS claims the request path lost track of on a specific rail. */
export async function settleStaleClaims(rail: string, limit = 25): Promise<ClaimSettlerSummary> {
  const summary: ClaimSettlerSummary = { scanned: 0, reconciled: 0, retried: 0, held: 0, failures: 0 };
  if (rail.startsWith("eip155:") && !esmsOnchainConfigured()) return summary;
  if (rail.startsWith("solana:")) {
    // Solana settlement is handled by ASOL worker; WTEN does not hold Solana signing keys.
    return summary;
  }

  const stale = await esmsOnchainClaimService.listStalePending(30, limit, rail);
  for (const claim of stale) {
    summary.scanned++;
    try {
      await settleStaleClaim(claim, summary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      summary.failures++;
      summary.firstError ??= msg;
      await esmsOnchainClaimService.recordError(claim.id, `reconcile: ${msg}`);
    }
  }
  return summary;
}

/** Deterministic one-time shop orderId — must mirror the purchase route. */
function oneTimeOrderId(userId: string, slug: string): Hex {
  return keccak256(toHex(`shop:${userId}:${slug}:`));
}

/** 2. Grant one-time purchases whose burn confirmed but whose grant was lost. */
export async function healBurnedPurchases(maxReads = 40): Promise<BurnHealSummary> {
  const summary: BurnHealSummary = { pairsChecked: 0, healed: 0, failures: 0 };
  if (!esmsOnchainConfigured()) return summary;

  // A broken deployment setting affects every pair. Diagnose it once before
  // enumerating users, instead of producing forty identical read failures.
  const check = await probeEsmsContract();
  summary.preflight = check.status;
  if (check.status !== "ready") {
    summary.failures = 1;
    summary.firstError = check.message;
    return summary;
  }

  let pairs: Array<{ user_id: string; slug: string; item_id: string }>;
  try {
    // Wallet-linked users × active one-time items they DON'T own. The hourly
    // hash shuffle rotates which slice of a large pair-space each run scans;
    // healed pairs drop out of the set, so the scan always makes progress.
    const res = await executeQuery<{ user_id: string; slug: string; item_id: string }>(
      `SELECT u.id AS user_id, si.slug, si.id AS item_id
       FROM users u
       CROSS JOIN shop_items si
       WHERE u.wallet_address IS NOT NULL
         AND si.is_active = true AND si.is_one_time = true
         AND NOT EXISTS (
           SELECT 1 FROM user_purchases up
           WHERE up.user_id = u.id AND up.shop_item_id = si.id
         )
       ORDER BY md5(u.id::text || si.slug || to_char(now(), 'YYYY-MM-DD-HH24'))
       LIMIT $1`,
      [Math.min(Math.max(maxReads, 1), 100)],
    );
    pairs = res.rows;
  } catch (err) {
    _logger.error("[chainReconcile] pair enumeration failed:", err);
    summary.failures++;
    summary.firstError = `Shop pair enumeration failed: ${err instanceof Error ? err.message : String(err)}`;
    return summary;
  }

  for (const pair of pairs) {
    summary.pairsChecked++;
    try {
      const burned = await readEsmsRedeemed(oneTimeOrderId(pair.user_id, pair.slug));
      if (!burned) continue;
      await executeQuery(
        `INSERT INTO user_purchases (user_id, shop_item_id, transaction_group_id)
         SELECT $1, $2, uuid_generate_v4()
         WHERE NOT EXISTS (
           SELECT 1 FROM user_purchases WHERE user_id = $1 AND shop_item_id = $2
         )`,
        [pair.user_id, pair.item_id],
      );
      summary.healed++;
    } catch (err) {
      summary.failures++;
      const errMessage = err instanceof Error ? err.message : String(err);
      if (!summary.firstError) {
        summary.firstError = errMessage;
        _logger.error(
          `[chainReconcile] healBurnedPurchases failed for pair (${pair.user_id}, ${pair.slug}):`,
          err,
        );
      }
    }
  }
  return summary;
}

interface InvariantRow {
  wallet_address: string;
  spirit: string;
  essence: string;
  matter: string;
  substance: string;
}

const INVARIANT_EPSILON = 0.0001;
const ESMS_COINS: ReadonlyArray<keyof OnchainEsms> = ["spirit", "essence", "matter", "substance"];

function walletViolations(row: InvariantRow, onchain: OnchainEsms): InvariantSummary["violations"] {
  return ESMS_COINS.flatMap((coin) => {
    const chain = Number(formatUnits(onchain[coin], 18));
    const ledger = parseFloat(row[coin]) || 0;
    return chain > ledger + INVARIANT_EPSILON ? [{ wallet: row.wallet_address, coin, onchain: chain, ledger }] : [];
  });
}

async function readInvariantRows(rail: string, maxWallets: number, summary: InvariantSummary): Promise<InvariantRow[] | null> {
  try {
    const totalCountRes = await executeQuery<{ total: number }>(walletInvariantsTotalCountSql().sql);
    summary.walletsTotal = Number(totalCountRes.rows[0]?.total ?? 0);
  } catch (err) {
    _logger.error("[chainReconcile] wallet total count failed:", err);
  }
  try {
    const { sql, values } = walletInvariantsSql({ rail, maxWallets });
    const res = await executeQuery<InvariantRow & Record<string, unknown>>(sql, values);
    return res.rows;
  } catch (err) {
    _logger.error("[chainReconcile] invariant enumeration failed:", err);
    summary.failures++;
    return null;
  }
}

/**
 * 3. On-chain balance must never exceed what the claim ledger minted.
 *
 * Scoped to EVM/Base contracts (`readEsmsBalancesMany` — one batched
 * balanceOfBatch for every wallet — with 18-dp `formatUnits` and
 * EPSILON = 0.0001 for sub-quantum dust tolerance).
 * Solana rails return `notConfigured: true` (on-chain reading is unconfigured /
 * managed by sibling authority and checked under K4 supply invariants).
 */
export async function checkWalletInvariants(rail: string, maxWallets = 20): Promise<InvariantSummary> {
  const summary: InvariantSummary = { walletsChecked: 0, walletsTotal: 0, violations: [], failures: 0 };
  if (rail.startsWith("solana:")) {
    // Solana on-chain reading is unconfigured / owned by sibling authority.
    return { ...summary, notConfigured: true };
  }
  if (rail.startsWith("eip155:") && !esmsOnchainConfigured()) {
    return { ...summary, notConfigured: true };
  }
  const rows = await readInvariantRows(rail, maxWallets, summary);
  if (!rows || rows.length === 0) return summary;

  const wallets = rows.map((row) => row.wallet_address).filter((w): w is Address => EVM_ADDRESS.test(w));
  summary.walletsChecked = rows.length;
  // Non-address rows can never be read; count them as failures, not passes.
  summary.failures += rows.length - wallets.length;
  try {
    const balances = await readEsmsBalancesMany(wallets);
    const byWallet = new Map<string, OnchainEsms | undefined>(wallets.map((w, i) => [w, balances[i]]));
    for (const row of rows) {
      const onchain = byWallet.get(row.wallet_address);
      if (onchain) summary.violations.push(...walletViolations(row, onchain));
    }
  } catch (err) {
    // One request for every wallet: if it fails, none of them were verified.
    summary.failures += wallets.length;
    summary.firstError = err instanceof Error ? err.message : String(err);
    _logger.error(`[chainReconcile] checkWalletInvariants batch read failed for ${wallets.length} wallet(s):`, err);
  }
  return summary;
}

/**
 * A recipe mint is left alone this long after it was recorded. A request can run for the mint
 * route's `maxDuration` (60 s), and a row it is still working on must not be minted by the job
 * as well; `chainReconcileService.nftBackfill.test.ts` pins this above that limit.
 */
export const PENDING_MINT_MIN_AGE_MINUTES = 5;

/**
 * How long the job waits for one mint's receipt. The cron route's `maxDuration` is 60 s and the job
 * takes up to 3 rows, each with its reads and its send: 12 s apiece fits, and a mint not confirmed
 * by then is `minting`, settled from the registry on the next run.
 */
export const BACKFILL_RECEIPT_WAIT_MS = 12_000;

/**
 * A mint still unconfirmed this long after a run last sent it has failed to settle on two runs of
 * an hourly job: it is counted as a failure, which raises the "Recipe NFT backfill" alert.
 */
export const UNCONFIRMED_MINT_ALERT_MINUTES = 60;

interface PendingMintRow {
  id: string;
  user_id: string;
  status: string;
  content_hash: string;
  computation_hash: string;
  ingredient_catalog_root: string;
  engine_version: number;
  metadata_uri: string | null;
  transaction_group_id: string | null;
  tx_hash: string | null;
  /** Unconfirmed for longer than UNCONFIRMED_MINT_ALERT_MINUTES. */
  stuck: boolean;
}

/**
 * A mint whose refund is already in the ledger is never minted, whatever its row still says: the
 * refund credit commits before the row is removed, and a request can end between the two. True
 * when the row is settled or has to wait (counted in the summary).
 */
async function settledByRefund(row: PendingMintRow, summary: NftBackfillSummary): Promise<boolean> {
  if (!row.transaction_group_id) return false;
  const refund = await recipeNftMintService.readRefund(row.user_id, row.transaction_group_id);
  if (refund === "missing") return false;
  if (refund === "unreadable") {
    summary.failures++;
    return true;
  }
  // Refunded. A row with no transaction is removed; one with a transaction may have minted AND been
  // refunded, which only an operator can untangle.
  if (row.tx_hash === null && (await recipeNftMintService.discardUnsent(row.id))) return true;
  _logger.error("[chainReconcile] a recipe mint has its refund in the ledger but its row remains; needs an operator", {
    mintId: row.id,
    userId: row.user_id,
    transactionGroupId: row.transaction_group_id,
    hasTransaction: row.tx_hash !== null,
  });
  summary.failures++;
  return true;
}

/** Write what the chain said about a row onto it, and into the summary. */
async function recordMintOutcome(row: PendingMintRow, result: MintOnChainResult, summary: NftBackfillSummary): Promise<void> {
  if (result.status === "minted") {
    // A token the registry already holds has no hash here: an earlier send confirmed late.
    const recorded = await recipeNftMintService.markMinted(row.id, {
      chain: result.chain,
      tokenId: result.tokenId,
      txHash: result.txHash,
    });
    if (recorded) summary.minted++;
    else summary.failures++;
  } else if (result.status === "minting") {
    // Sent and not yet confirmed: not a failure, until it has stayed so for a full cycle.
    await recipeNftMintService.markMinting(row.id, { chain: result.chain, txHash: result.txHash });
    if (row.status === "minting" && row.stuck) summary.failures++;
  } else {
    summary.failures++;
  }
}

/** 4. Mint recipe NFTs recorded before the registry was live (or whose request died or send went unconfirmed). */
export async function backfillPendingNfts(limit = 3): Promise<NftBackfillSummary> {
  const summary: NftBackfillSummary = { scanned: 0, minted: 0, failures: 0 };
  if (!recipeNftEnabled()) return summary;

  let rows: PendingMintRow[];
  try {
    // The hourly hash shuffle rotates which rows a run takes, so rows that keep failing cannot hold
    // the first slots every hour and starve the rest.
    const res = await executeQuery<PendingMintRow>(
      `SELECT id, user_id, status, content_hash, computation_hash, ingredient_catalog_root,
              engine_version, metadata_uri, transaction_group_id, tx_hash,
              created_at < now() - make_interval(mins => $3) AS stuck
       FROM recipe_nft_mints
       WHERE status IN ('pending_chain', 'minting')
         AND created_at < now() - make_interval(mins => $2)
       ORDER BY md5(id::text || to_char(now(), 'YYYY-MM-DD-HH24'))
       LIMIT $1`,
      [Math.min(Math.max(limit, 1), 10), PENDING_MINT_MIN_AGE_MINUTES, UNCONFIRMED_MINT_ALERT_MINUTES],
    );
    ({ rows } = res);
  } catch (err) {
    _logger.error("[chainReconcile] pending-NFT scan failed:", err);
    summary.failures++;
    return summary;
  }

  const base = getSelfBaseUrl();
  for (const row of rows) {
    summary.scanned++;
    if (
      !HEX32.test(row.content_hash) ||
      !HEX32.test(row.computation_hash) ||
      !HEX32.test(row.ingredient_catalog_root)
    ) {
      summary.failures++;
      continue;
    }
    try {
      if (await settledByRefund(row, summary)) continue;

      // Recipient wasn't stored at record time — resolve the user's CURRENT
      // wallet, falling back to rights-holder custody (the claim-mint model).
      let recipient: Address = defaultRecipient();
      const walletRes = await executeQuery<{ wallet_address: string | null }>(
        "SELECT wallet_address FROM users WHERE id = $1",
        [row.user_id],
      );
      const wallet = walletRes.rows[0]?.wallet_address;
      if (wallet && EVM_ADDRESS.test(wallet)) recipient = wallet as Address;

      const mintInput = {
        recipient,
        commitments: {
          contentHash: row.content_hash as Hex,
          computationHash: row.computation_hash as Hex,
          ingredientCatalogRoot: row.ingredient_catalog_root as Hex,
        },
        engineVersion: row.engine_version,
        contentURI: `${base}/api/recipes/nft/content/${row.content_hash}`,
        metadataURI: row.metadata_uri ?? `${base}/api/recipes/nft/metadata/${row.content_hash}`,
      };
      // This job finishes mints of its own: a token the registry already holds is such a mint.
      const result = await mintRecipeOnChain(mintInput, {
        adoptRegistered: true,
        receiptWaitMs: BACKFILL_RECEIPT_WAIT_MS,
      });
      await recordMintOutcome(row, result, summary);
    } catch (err) {
      summary.failures++;
      const errMessage = err instanceof Error ? err.message : String(err);
      if (!summary.firstError) {
        summary.firstError = errMessage;
        _logger.error(
          `[chainReconcile] backfillPendingNfts failed for row ${row.id}:`,
          err,
        );
      }
    }
  }
  return summary;
}
