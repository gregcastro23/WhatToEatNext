/**
 * Job 2 of chainReconcileService: grant a one-time shop purchase whose burn is
 * on-chain but whose grant was lost (a request that ended between the burn and
 * its INSERT).
 *
 * One-time items burn against a DETERMINISTIC order id (shopOrderId with an
 * empty nonce), so the job recomputes it for wallet-linked users' ungranted
 * one-time items. A redeemed order id proves nothing by itself:
 * EsmsToken.redeem lets any holder redeem any order id with any amounts. A pair
 * is granted only when the order's {Redeemed} event PAYS for it, burned from
 * the user's linked wallet with exactly the item's ids and amounts
 * (shopBurnProof, the check POST /api/economy/shop/purchase uses). A redemption
 * of the user's order id by another address, or for other amounts, is counted
 * as `unpaid` and never granted.
 *
 * Only slugs a live reader honours are healed (FULFILLABLE_SHOP_SLUGS). The
 * grant is the route's own, grantShopEntitlement with the order's deterministic
 * transaction_group_id, so this job and the route write the same row.
 */

import { isAddress } from "viem";
import { executeQuery } from "@/lib/database";
import { shopBurnAmounts, shopRedeemExpectation, type ShopItemCost } from "@/lib/economy/shopBurnProof";
import { grantShopEntitlement } from "@/lib/economy/shopEntitlement";
import { FULFILLABLE_SHOP_SLUGS, isShopItemFulfillable } from "@/lib/economy/shopFulfillment";
import { shopOrderId } from "@/lib/economy/shopOrder";
import { esmsOnchainConfigured, probeEsmsContract, type EsmsContractStatus } from "@/lib/esms-chain/contract";
import { esmsRedeemReader, isRedeemedAt, proveRedeemedOrder, type RedeemChainReader } from "@/lib/esms-chain/redeemProof";
import { _logger } from "@/lib/logger";
import type { Address, Hex } from "viem";

export interface BurnHealSummary {
  pairsChecked: number;
  healed: number; // the burn pays for the order; grant inserted
  unpaid: number; // redeemed on-chain, but not by a burn that pays for the order: never granted
  deferred: number; // redeemed, but this run's block searches were spent: checked again on a later run
  failures: number;
  firstError?: string;
  preflight?: EsmsContractStatus;
}

/**
 * Redeemed orders whose burn is located and checked per run; the rest wait for
 * a later run. Basis: a search costs about 2·log2(depth) reads of historical
 * state. Measured 2026-12-13 on sepolia.base.org (head 71,396,012): the ESMS
 * proxy's first Redeemed event, at block 42,981,701, took 51 reads (1 at the
 * head, 26 bracketing, 24 bisecting) and one log read, in 2.0–4.3 s. The cron's
 * maxDuration is 60 s and recipe NFT backfill alone may wait 3 × 12 s after
 * this job; the route's reconcile also heals an order when its buyer retries.
 */
export const MAX_BURN_SEARCHES_PER_RUN = 1;

interface HealPairRow {
  user_id: string;
  wallet_address: string;
  item_id: string;
  slug: string;
  cost_spirit: string | null;
  cost_essence: string | null;
  cost_matter: string | null;
  cost_substance: string | null;
}

interface HealPair {
  userId: string;
  itemId: string;
  slug: string;
  wallet: Address;
  orderId: Hex;
  cost: ShopItemCost;
}

/** The chain state one run reads every pair against. */
interface HealRun {
  reader: RedeemChainReader;
  head: bigint;
  searchesLeft: number;
}

/** A DECIMAL cost column as tokenEconomy.getShopItem maps it: NULL or unparsable is 0. */
function costOf(column: string | null): number {
  return parseFloat(column ?? "") || 0;
}

/** The pair to check, or null when no burn could pay for it: no valid wallet, or an item no reader honours. */
function healPairOf(row: HealPairRow): HealPair | null {
  const cost: ShopItemCost = {
    costSpirit: costOf(row.cost_spirit),
    costEssence: costOf(row.cost_essence),
    costMatter: costOf(row.cost_matter),
    costSubstance: costOf(row.cost_substance),
  };
  const subject = {
    slug: row.slug,
    isOneTime: true,
    cost: { spirit: cost.costSpirit, essence: cost.costEssence, matter: cost.costMatter, substance: cost.costSubstance },
  };
  if (!isAddress(row.wallet_address, { strict: false }) || !isShopItemFulfillable(subject)) return null;
  return {
    userId: row.user_id,
    itemId: row.item_id,
    slug: row.slug,
    wallet: row.wallet_address,
    orderId: shopOrderId(row.user_id, row.slug, ""),
    cost,
  };
}

/**
 * Wallet-linked users × active one-time fulfillable items they DON'T own. The
 * hourly hash shuffle rotates which slice of a large pair-space each run
 * scans; healed pairs drop out of the set, so the scan always makes progress.
 */
async function listHealPairs(maxReads: number, summary: BurnHealSummary): Promise<HealPair[] | null> {
  try {
    const res = await executeQuery<HealPairRow>(
      `SELECT u.id AS user_id, u.wallet_address, si.id AS item_id, si.slug,
              si.cost_spirit, si.cost_essence, si.cost_matter, si.cost_substance
       FROM users u
       CROSS JOIN shop_items si
       WHERE u.wallet_address IS NOT NULL
         AND si.slug = ANY($2::text[])
         AND si.is_active = true AND si.is_one_time = true
         AND NOT EXISTS (
           SELECT 1 FROM user_purchases up
           WHERE up.user_id = u.id AND up.shop_item_id = si.id
         )
       ORDER BY md5(u.id::text || si.slug || to_char(now(), 'YYYY-MM-DD-HH24'))
       LIMIT $1`,
      [Math.min(Math.max(maxReads, 1), 100), [...FULFILLABLE_SHOP_SLUGS]],
    );
    return res.rows.flatMap((row) => healPairOf(row) ?? []);
  } catch (err) {
    _logger.error("[chainReconcile] pair enumeration failed:", err);
    summary.failures++;
    summary.firstError = `Shop pair enumeration failed: ${err instanceof Error ? err.message : String(err)}`;
    return null;
  }
}

/** Grant the pair when its order's burn pays for it; count what the chain says. Throws on a failed read or grant. */
async function healPair(pair: HealPair, run: HealRun, summary: BurnHealSummary): Promise<void> {
  if (!(await isRedeemedAt(run.reader, pair.orderId, run.head))) return;
  if (run.searchesLeft === 0) {
    summary.deferred++;
    return;
  }
  run.searchesLeft--;
  const expected = shopRedeemExpectation({ orderId: pair.orderId, wallet: pair.wallet, amounts: shopBurnAmounts(pair.cost) });
  const proof = await proveRedeemedOrder(run.reader, expected, run.head);
  if (proof.state === "unverified") throw new Error(`The order's burn could not be verified: ${proof.reason}`);
  if (proof.state === "mismatch") {
    summary.unpaid++;
    _logger.error("[chainReconcile] a one-time shop order is redeemed on-chain, but not by a burn that pays for it; nothing granted", {
      userId: pair.userId,
      slug: pair.slug,
      orderId: pair.orderId,
      block: proof.block.toString(),
    });
    return;
  }
  await grantShopEntitlement({ userId: pair.userId, itemId: pair.itemId, orderId: pair.orderId, isOneTime: true });
  summary.healed++;
}

function recordFailure(summary: BurnHealSummary, pair: HealPair, err: unknown): void {
  summary.failures++;
  if (summary.firstError !== undefined) return;
  summary.firstError = err instanceof Error ? err.message : String(err);
  _logger.error(`[chainReconcile] healBurnedPurchases failed for pair (${pair.userId}, ${pair.slug}):`, err);
}

/** One chain head for the whole run, so each pair costs a single read until its order is redeemed. */
async function startRun(summary: BurnHealSummary): Promise<HealRun | null> {
  try {
    const reader = esmsRedeemReader();
    return { reader, head: await reader.headBlock(), searchesLeft: MAX_BURN_SEARCHES_PER_RUN };
  } catch (err) {
    summary.failures++;
    summary.firstError = `The chain head could not be read: ${err instanceof Error ? err.message : String(err)}`;
    return null;
  }
}

/** 2. Grant one-time purchases whose burn confirmed and pays for the order but whose grant was lost. */
export async function healBurnedPurchases(maxReads = 40): Promise<BurnHealSummary> {
  const summary: BurnHealSummary = { pairsChecked: 0, healed: 0, unpaid: 0, deferred: 0, failures: 0 };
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

  const pairs = await listHealPairs(maxReads, summary);
  if (!pairs || pairs.length === 0) return summary;
  const run = await startRun(summary);
  if (!run) return summary;
  for (const pair of pairs) {
    summary.pairsChecked++;
    try {
      await healPair(pair, run, summary);
    } catch (err) {
      recordFailure(summary, pair, err);
    }
  }
  return summary;
}
