import { keccak256, toHex, type Hex } from "viem";

/**
 * Per-attempt nonce for repeatable items: crypto.randomUUID() output, or any
 * 8–64 character token of the same alphabet.
 */
const NONCE_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

/** The nonce a repeatable purchase may use, or null when it is missing or malformed. */
export function normalizeRepeatableNonce(raw: string | number | undefined): string | null {
  if (raw === undefined) return null;
  const nonce = String(raw).trim();
  return NONCE_PATTERN.test(nonce) ? nonce : null;
}

/**
 * The bytes32 order id that guards BOTH the on-chain burn
 * (EsmsToken.redeemedOrders) and the entitlement grant. One-time items pass an
 * empty nonce, so a re-purchase reconciles to the same order (the order the
 * hourly heal in src/services/shopBurnHeal.ts recomputes); repeatable items fold in
 * their per-attempt nonce, so two distinct purchases never share an order.
 */
export function shopOrderId(userId: string, slug: string, nonce: string): Hex {
  return keccak256(toHex(`shop:${userId}:${slug}:${nonce}`));
}

/**
 * A UUID derived from the order id, stored as
 * user_purchases.transaction_group_id (UUID NOT NULL). It is deterministic, so
 * a retry of the same order finds its own row instead of inserting another,
 * while distinct orders get distinct rows. Postgres accepts any 32 hex digits
 * in the 8-4-4-4-12 layout.
 */
export function orderTransactionGroupId(orderId: Hex): string {
  const hex = orderId.slice(2, 34);
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join("-");
}
