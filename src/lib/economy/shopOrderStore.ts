import { isAddress, isAddressEqual, isHex, type Address, type Hex } from "viem";
import { executeQuery } from "@/lib/database";
import { formatStoredLedgerEsms } from "@/lib/economy/esmsQuantization";
import { newShopOrderNonce, shopOrderId } from "@/lib/economy/shopOrder";
import type { EsmsAmounts } from "@/lib/esms-chain/esmsAmounts";
import { _logger } from "@/lib/logger";

export type ShopOrderStatus = "open" | "granted" | "mismatch" | "expired";

export interface StoredShopOrder {
  orderId: Hex;
  userId: string;
  itemId: string;
  itemSlug: string;
  isOneTime: boolean;
  nonce: string;
  wallet: Address;
  amounts: EsmsAmounts;
  status: ShopOrderStatus;
  txHash: Hex | null;
  redeemedBlock: bigint | null;
}

export const MAX_OPEN_UNATTEMPTED_ORDERS_PER_ITEM = 4;
export const UNATTEMPTED_ORDER_EXPIRY_HOURS = 24;

interface ShopOrderRow {
  order_id: string;
  user_id: string;
  shop_item_id: string;
  item_slug: string;
  is_one_time: boolean;
  nonce: string;
  wallet_address: string;
  cost_spirit: string | null;
  cost_essence: string | null;
  cost_matter: string | null;
  cost_substance: string | null;
  status: string;
  tx_hash: string | null;
  redeemed_block: string | null;
}

const ORDER_COLUMNS = `order_id, user_id::text AS user_id, shop_item_id::text AS shop_item_id,
  item_slug, is_one_time, nonce, wallet_address,
  cost_spirit::text AS cost_spirit, cost_essence::text AS cost_essence,
  cost_matter::text AS cost_matter, cost_substance::text AS cost_substance,
  status, tx_hash, redeemed_block::text AS redeemed_block`;

function isOrderStatus(value: string): value is ShopOrderStatus {
  return value === "open" || value === "granted" || value === "mismatch" || value === "expired";
}

function formatAxis(raw: string | null): string {
  return formatStoredLedgerEsms(parseFloat(raw ?? "") || 0);
}

/** True when Postgres reports undefined_table (42P01), before migration 113 runs. */
export function isShopOrdersTableMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}

export function sameEsmsAmounts(a: EsmsAmounts, b: EsmsAmounts): boolean {
  return (
    a.spirit === b.spirit &&
    a.essence === b.essence &&
    a.matter === b.matter &&
    a.substance === b.substance
  );
}

function parseStoredShopOrder(row: ShopOrderRow): StoredShopOrder | null {
  if (row.order_id.length !== 66 || !isHex(row.order_id)) return null;
  if (!isAddress(row.wallet_address, { strict: false })) return null;
  if (!isOrderStatus(row.status)) return null;
  const txHash = row.tx_hash !== null && row.tx_hash.length === 66 && isHex(row.tx_hash) ? row.tx_hash : null;
  const redeemedBlock =
    row.redeemed_block !== null && /^\d+$/.test(row.redeemed_block) ? BigInt(row.redeemed_block) : null;
  return {
    orderId: row.order_id,
    userId: row.user_id,
    itemId: row.shop_item_id,
    itemSlug: row.item_slug,
    isOneTime: row.is_one_time,
    nonce: row.nonce,
    wallet: row.wallet_address,
    amounts: {
      spirit: formatAxis(row.cost_spirit),
      essence: formatAxis(row.cost_essence),
      matter: formatAxis(row.cost_matter),
      substance: formatAxis(row.cost_substance),
    },
    status: row.status,
    txHash,
    redeemedBlock,
  };
}

export async function listOpenOneTimeShopOrders(userId: string, itemId: string): Promise<StoredShopOrder[]> {
  const res = await executeQuery<ShopOrderRow>(
    `SELECT ${ORDER_COLUMNS}
     FROM esms_shop_orders
     WHERE user_id = $1::uuid AND shop_item_id = $2::uuid
       AND is_one_time = true AND status = 'open'
     ORDER BY (tx_hash IS NOT NULL) DESC, created_at DESC`,
    [userId, itemId],
  );
  return res.rows.flatMap((row) => parseStoredShopOrder(row) ?? []);
}

export async function findRepeatableShopOrder(
  userId: string,
  itemId: string,
  nonce: string,
): Promise<StoredShopOrder | null> {
  const res = await executeQuery<ShopOrderRow>(
    `SELECT ${ORDER_COLUMNS}
     FROM esms_shop_orders
     WHERE user_id = $1::uuid AND shop_item_id = $2::uuid AND nonce = $3::varchar
     LIMIT 1`,
    [userId, itemId, nonce],
  );
  const [row] = res.rows;
  return row ? parseStoredShopOrder(row) : null;
}

async function countOpenUnattempted(userId: string, itemId: string): Promise<number> {
  const res = await executeQuery<{ count: string | number }>(
    `SELECT COUNT(*)::int AS count
     FROM esms_shop_orders
     WHERE user_id = $1::uuid AND shop_item_id = $2::uuid
       AND status = 'open' AND tx_hash IS NULL`,
    [userId, itemId],
  );
  return Number(res.rows[0]?.count ?? 0);
}

async function insertOrder(order: StoredShopOrder): Promise<{ inserted: StoredShopOrder | null; stubbed: boolean }> {
  const res = await executeQuery<ShopOrderRow>(
    `INSERT INTO esms_shop_orders (
       order_id, user_id, shop_item_id, item_slug, is_one_time, nonce,
       wallet_address, cost_spirit, cost_essence, cost_matter, cost_substance, status
     ) VALUES (
       $1::varchar, $2::uuid, $3::uuid, $4::varchar, $5::boolean, $6::varchar,
       $7::varchar, $8::numeric, $9::numeric, $10::numeric, $11::numeric, 'open'
     )
     ON CONFLICT DO NOTHING
     RETURNING ${ORDER_COLUMNS}`,
    [
      order.orderId,
      order.userId,
      order.itemId,
      order.itemSlug,
      order.isOneTime,
      order.nonce,
      order.wallet,
      order.amounts.spirit,
      order.amounts.essence,
      order.amounts.matter,
      order.amounts.substance,
    ],
  );
  const [row] = res.rows;
  const meta: { rowCount?: number | null } = res;
  return { inserted: row ? parseStoredShopOrder(row) : null, stubbed: meta.rowCount === undefined };
}

function buildOpenOrder(params: {
  userId: string;
  itemId: string;
  itemSlug: string;
  isOneTime: boolean;
  nonce: string;
  wallet: Address;
  amounts: EsmsAmounts;
}): StoredShopOrder {
  return {
    orderId: shopOrderId(params.userId, params.itemSlug, params.nonce),
    userId: params.userId,
    itemId: params.itemId,
    itemSlug: params.itemSlug,
    isOneTime: params.isOneTime,
    nonce: params.nonce,
    wallet: params.wallet,
    amounts: params.amounts,
    status: "open",
    txHash: null,
    redeemedBlock: null,
  };
}

export async function ensureOneTimeShopOrder(params: {
  userId: string;
  itemId: string;
  itemSlug: string;
  wallet: Address;
  amounts: EsmsAmounts;
}): Promise<StoredShopOrder | "too_many_open"> {
  const existing = await listOpenOneTimeShopOrders(params.userId, params.itemId);
  const matching = existing.find(
    (ord) => isAddressEqual(ord.wallet, params.wallet) && sameEsmsAmounts(ord.amounts, params.amounts),
  );
  if (matching) return matching;
  if (existing.filter((ord) => ord.txHash === null).length >= MAX_OPEN_UNATTEMPTED_ORDERS_PER_ITEM) {
    return "too_many_open";
  }
  const candidate = buildOpenOrder({ ...params, isOneTime: true, nonce: newShopOrderNonce() });
  const { inserted, stubbed } = await insertOrder(candidate);
  if (inserted) return inserted;
  const refreshed = await listOpenOneTimeShopOrders(params.userId, params.itemId);
  const raced = refreshed.find(
    (ord) => isAddressEqual(ord.wallet, params.wallet) && sameEsmsAmounts(ord.amounts, params.amounts),
  );
  if (raced) return raced;
  if (stubbed) return candidate;
  throw new Error("Could not create or reload one-time shop order");
}

export async function ensureRepeatableShopOrder(params: {
  userId: string;
  itemId: string;
  itemSlug: string;
  nonce: string;
  wallet: Address;
  amounts: EsmsAmounts;
}): Promise<StoredShopOrder | "too_many_open"> {
  const existing = await findRepeatableShopOrder(params.userId, params.itemId, params.nonce);
  if (existing) return existing;
  if ((await countOpenUnattempted(params.userId, params.itemId)) >= MAX_OPEN_UNATTEMPTED_ORDERS_PER_ITEM) {
    return "too_many_open";
  }
  const candidate = buildOpenOrder({ ...params, isOneTime: false });
  const { inserted, stubbed } = await insertOrder(candidate);
  if (inserted) return inserted;
  const raced = await findRepeatableShopOrder(params.userId, params.itemId, params.nonce);
  if (raced) return raced;
  if (stubbed) return candidate;
  throw new Error("Could not create or reload repeatable shop order");
}

export async function recordShopOrderBurnTx(orderId: Hex, txHash: Hex): Promise<void> {
  try {
    await executeQuery(
      `UPDATE esms_shop_orders SET tx_hash = $2::varchar, updated_at = now()
       WHERE order_id = $1::varchar`,
      [orderId, txHash],
    );
  } catch (err) {
    _logger.warn("[shopOrders] failed to record burn tx hash:", err);
  }
}

export async function markShopOrderGranted(orderId: Hex, txHash?: Hex): Promise<void> {
  try {
    await executeQuery(
      `UPDATE esms_shop_orders
       SET status = 'granted', tx_hash = COALESCE($2::varchar, tx_hash), updated_at = now()
       WHERE order_id = $1::varchar`,
      [orderId, txHash ?? null],
    );
  } catch (err) {
    _logger.warn("[shopOrders] failed to mark order granted:", err);
  }
}

export async function markShopOrderMismatch(orderId: Hex, block: bigint): Promise<void> {
  await executeQuery(
    `UPDATE esms_shop_orders
     SET status = 'mismatch', redeemed_block = $2::bigint, updated_at = now()
     WHERE order_id = $1::varchar AND status = 'open'`,
    [orderId, block.toString()],
  );
}

export async function markShopOrderExpired(orderId: Hex): Promise<void> {
  await executeQuery(
    `UPDATE esms_shop_orders
     SET status = 'expired', updated_at = now()
     WHERE order_id = $1::varchar AND status = 'open' AND tx_hash IS NULL`,
    [orderId],
  );
}
