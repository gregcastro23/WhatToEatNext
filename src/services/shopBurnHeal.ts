/**
 * Job 2 of chainReconcileService: grant persisted shop orders whose burn is
 * on-chain but whose grant was lost (a request that ended between the burn and
 * its INSERT into user_purchases).
 *
 * Reads open rows from `esms_shop_orders` (migration 113) so every order is
 * checked against its own snapshotted wallet and ESMS cost — a later wallet
 * re-link or price change never turns a valid burn into a mismatch. Known
 * `mismatch` verdicts are persisted on the row and counted via SQL for
 * `summary.unpaid` alerting without wasting `MAX_BURN_SEARCHES_PER_RUN`
 * re-searching them every hour.
 */

import { isAddress, isHex, type Address, type Hex } from "viem";
import { executeQuery } from "@/lib/database";
import { shopBurnAmounts, shopRedeemExpectation, type ShopItemCost } from "@/lib/economy/shopBurnProof";
import { grantShopEntitlement } from "@/lib/economy/shopEntitlement";
import { FULFILLABLE_SHOP_SLUGS, isShopItemFulfillable } from "@/lib/economy/shopFulfillment";
import {
  isShopOrdersTableMissing,
  markShopOrderExpired,
  markShopOrderGranted,
  markShopOrderMismatch,
} from "@/lib/economy/shopOrderStore";
import { esmsOnchainConfigured, probeEsmsContract, type EsmsContractStatus } from "@/lib/esms-chain/contract";
import { esmsRedeemReader, isRedeemedAt, proveRedeemedOrder, type RedeemChainReader } from "@/lib/esms-chain/redeemProof";
import { _logger } from "@/lib/logger";

export interface BurnHealSummary {
  pairsChecked: number;
  healed: number;
  unpaid: number;
  deferred: number;
  failures: number;
  firstError?: string;
  preflight?: EsmsContractStatus;
}

export const MAX_BURN_SEARCHES_PER_RUN = 1;

interface OpenOrderRow {
  order_id: string;
  user_id: string;
  item_id: string;
  slug: string;
  is_one_time: boolean;
  wallet_address: string;
  cost_spirit: string | null;
  cost_essence: string | null;
  cost_matter: string | null;
  cost_substance: string | null;
  tx_hash: string | null;
  stale_unattempted: boolean;
}

interface HealOrder {
  orderId: Hex;
  userId: string;
  itemId: string;
  slug: string;
  isOneTime: boolean;
  wallet: Address;
  cost: ShopItemCost;
  staleUnattempted: boolean;
}

interface HealRun {
  reader: RedeemChainReader;
  head: bigint;
  searchesLeft: number;
}

const UNRESOLVED_MISMATCH_SQL = `SELECT COUNT(*)::int AS count
  FROM esms_shop_orders o
  WHERE o.status = 'mismatch'
    AND o.item_slug = ANY($1::text[])
    AND NOT (
      o.is_one_time = true
      AND EXISTS (
        SELECT 1 FROM user_purchases up
        WHERE up.user_id = o.user_id AND up.shop_item_id = o.shop_item_id
      )
    )`;

const OPEN_ORDERS_SQL = `SELECT o.order_id, o.user_id::text AS user_id, o.shop_item_id::text AS item_id,
    o.item_slug AS slug, o.is_one_time, o.wallet_address,
    o.cost_spirit::text AS cost_spirit, o.cost_essence::text AS cost_essence,
    o.cost_matter::text AS cost_matter, o.cost_substance::text AS cost_substance,
    o.tx_hash,
    (o.tx_hash IS NULL AND o.created_at < now() - interval '24 hours') AS stale_unattempted
  FROM esms_shop_orders o
  WHERE o.status = 'open'
    AND o.item_slug = ANY($2::text[])
    AND NOT (
      o.is_one_time = true
      AND EXISTS (
        SELECT 1 FROM user_purchases up
        WHERE up.user_id = o.user_id AND up.shop_item_id = o.shop_item_id
      )
    )
  ORDER BY (o.tx_hash IS NOT NULL) DESC,
           md5(o.order_id || to_char(now(), 'YYYY-MM-DD-HH24'))
  LIMIT $1::int`;

function costOf(column: string | null): number {
  return parseFloat(column ?? "") || 0;
}

function healOrderOf(row: OpenOrderRow): HealOrder | null {
  if (row.order_id.length !== 66 || !isHex(row.order_id)) return null;
  if (!isAddress(row.wallet_address, { strict: false })) return null;
  const cost: ShopItemCost = {
    costSpirit: costOf(row.cost_spirit),
    costEssence: costOf(row.cost_essence),
    costMatter: costOf(row.cost_matter),
    costSubstance: costOf(row.cost_substance),
  };
  const subject = {
    slug: row.slug,
    isOneTime: row.is_one_time,
    cost: { spirit: cost.costSpirit, essence: cost.costEssence, matter: cost.costMatter, substance: cost.costSubstance },
  };
  if (!isShopItemFulfillable(subject)) return null;
  return {
    orderId: row.order_id,
    userId: row.user_id,
    itemId: row.item_id,
    slug: row.slug,
    isOneTime: row.is_one_time,
    wallet: row.wallet_address,
    cost,
    staleUnattempted: row.stale_unattempted,
  };
}

let missingTableLogged = false;

function logMissingTableOnce(): void {
  if (missingTableLogged) return;
  missingTableLogged = true;
  _logger.warn("[chainReconcile] esms_shop_orders missing (migration 113 pending); skipping shop burn heal");
}

async function countStoredMismatches(): Promise<number | "missing"> {
  try {
    const res = await executeQuery<{ count: string | number }>(UNRESOLVED_MISMATCH_SQL, [[...FULFILLABLE_SHOP_SLUGS]]);
    return Number(res.rows[0]?.count ?? 0);
  } catch (err) {
    if (isShopOrdersTableMissing(err)) {
      logMissingTableOnce();
      return "missing";
    }
    throw err;
  }
}

async function listOpenOrders(maxReads: number): Promise<HealOrder[] | "missing"> {
  try {
    const res = await executeQuery<OpenOrderRow>(OPEN_ORDERS_SQL, [
      Math.min(Math.max(maxReads, 1), 100),
      [...FULFILLABLE_SHOP_SLUGS],
    ]);
    return res.rows.flatMap((row) => healOrderOf(row) ?? []);
  } catch (err) {
    if (isShopOrdersTableMissing(err)) {
      logMissingTableOnce();
      return "missing";
    }
    throw err;
  }
}

async function healOrder(order: HealOrder, run: HealRun, summary: BurnHealSummary): Promise<void> {
  if (!(await isRedeemedAt(run.reader, order.orderId, run.head))) {
    if (order.staleUnattempted) await markShopOrderExpired(order.orderId);
    return;
  }
  if (run.searchesLeft === 0) {
    summary.deferred++;
    return;
  }
  run.searchesLeft--;
  const expected = shopRedeemExpectation({ orderId: order.orderId, wallet: order.wallet, amounts: shopBurnAmounts(order.cost) });
  const proof = await proveRedeemedOrder(run.reader, expected, run.head);
  if (proof.state === "unverified") throw new Error(`The order's burn could not be verified: ${proof.reason}`);
  if (proof.state === "mismatch") {
    await markShopOrderMismatch(order.orderId, proof.block);
    summary.unpaid++;
    _logger.error("[chainReconcile] a shop order is redeemed on-chain, but not by a burn that pays for it; nothing granted", {
      userId: order.userId,
      slug: order.slug,
      orderId: order.orderId,
      block: proof.block.toString(),
    });
    return;
  }
  await grantShopEntitlement({ userId: order.userId, itemId: order.itemId, orderId: order.orderId, isOneTime: order.isOneTime });
  await markShopOrderGranted(order.orderId);
  summary.healed++;
}

function recordFailure(summary: BurnHealSummary, order: HealOrder, err: unknown): void {
  summary.failures++;
  if (summary.firstError !== undefined) return;
  summary.firstError = err instanceof Error ? err.message : String(err);
  _logger.error(`[chainReconcile] healBurnedPurchases failed for order (${order.orderId}, ${order.slug}):`, err);
}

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

export async function healBurnedPurchases(maxReads = 40): Promise<BurnHealSummary> {
  const summary: BurnHealSummary = { pairsChecked: 0, healed: 0, unpaid: 0, deferred: 0, failures: 0 };
  if (!esmsOnchainConfigured()) return summary;

  const check = await probeEsmsContract();
  summary.preflight = check.status;
  if (check.status !== "ready") {
    summary.failures = 1;
    summary.firstError = check.message;
    return summary;
  }

  let orders: HealOrder[] | "missing";
  try {
    const storedMismatches = await countStoredMismatches();
    if (storedMismatches === "missing") return summary;
    summary.unpaid = storedMismatches;
    orders = await listOpenOrders(maxReads);
    if (orders === "missing") return summary;
  } catch (err) {
    _logger.error("[chainReconcile] open order enumeration failed:", err);
    summary.failures++;
    summary.firstError = `Shop order enumeration failed: ${err instanceof Error ? err.message : String(err)}`;
    return summary;
  }

  if (orders.length === 0) return summary;
  const run = await startRun(summary);
  if (!run) return summary;
  for (const order of orders) {
    summary.pairsChecked++;
    try {
      await healOrder(order, run, summary);
    } catch (err) {
      recordFailure(summary, order, err);
    }
  }
  return summary;
}
