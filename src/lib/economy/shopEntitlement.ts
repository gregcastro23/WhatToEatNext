import { isAddress, type Address, type Hex } from "viem";
import { executeQuery } from "@/lib/database";
import { orderTransactionGroupId } from "@/lib/economy/shopOrder";

/**
 * Server-only helpers for POST /api/economy/shop/purchase: whose wallet pays,
 * and how a verified burn becomes an entitlement row.
 */

/** The buyer's linked wallet: the session field first, then the users row. */
export async function resolveBuyerWallet(user: {
  id: string;
  walletAddress?: string;
}): Promise<Address | null> {
  const fromSession = user.walletAddress;
  if (fromSession !== undefined && isAddress(fromSession, { strict: false })) return fromSession;
  const res = await executeQuery<{ wallet_address: string | null }>(
    "SELECT wallet_address FROM users WHERE id = $1",
    [user.id],
  );
  const stored = res.rows[0]?.wallet_address;
  return typeof stored === "string" && isAddress(stored, { strict: false }) ? stored : null;
}

export interface EntitlementOrder {
  userId: string;
  /** shop_items.id (UUID), not the slug. */
  itemId: string;
  orderId: Hex;
  isOneTime: boolean;
}

/**
 * Record the entitlement for a VERIFIED burn. Idempotent per order:
 * - one-time items keep at most one row per (user, item); the hourly heal of
 *   burned-but-ungranted pairs (src/services/shopBurnHeal.ts) grants through
 *   this function too, with the same order and so the same row;
 * - repeatable items keep one row per order (transaction_group_id is derived
 *   from the order id), so each distinct burn grants its own row and a retry
 *   of the same order never inserts a second.
 *
 * Throws when the write fails: the caller must then report the purchase as
 * pending, never as complete.
 */
export async function grantShopEntitlement(order: EntitlementOrder): Promise<void> {
  const guard = order.isOneTime
    ? "SELECT 1 FROM user_purchases WHERE user_id = $1::uuid AND shop_item_id = $2::uuid"
    : "SELECT 1 FROM user_purchases WHERE transaction_group_id = $3::uuid";
  await executeQuery(
    `INSERT INTO user_purchases (user_id, shop_item_id, transaction_group_id)
     SELECT $1::uuid, $2::uuid, $3::uuid
     WHERE NOT EXISTS (${guard})
     ON CONFLICT (transaction_group_id) DO NOTHING`,
    [order.userId, order.itemId, orderTransactionGroupId(order.orderId)],
  );
}
