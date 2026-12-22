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
 * Generate a 128-bit CSPRNG nonce (32 lowercase hex chars) for an on-chain shop
 * burn order. Used server-side for one-time items so order ids are unguessable
 * and cannot be pre-redeemed by a third party.
 */
export function newShopOrderNonce(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The bytes32 order id that guards BOTH the on-chain burn
 * (EsmsToken.redeemedOrders) and the entitlement grant. Every order (both
 * one-time and repeatable) must carry a valid 8–64 character nonce: empty or
 * malformed nonces are refused so predictable order ids can never be minted.
 */
export function shopOrderId(userId: string, slug: string, nonce: string): Hex {
  const valid = normalizeRepeatableNonce(nonce);
  if (valid === null) {
    throw new Error("shopOrderId requires an 8-64 character alphanumeric/hyphen nonce");
  }
  return keccak256(toHex(`shop:${userId}:${slug}:${valid}`));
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
