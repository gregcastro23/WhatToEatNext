/**
 * @jest-environment node
 *
 * The order id is the settlement key for both the burn
 * (EsmsToken.redeemedOrders) and the entitlement row, so its derivation is
 * pinned here: one-time items hash an empty nonce (the string
 * chainReconcileService's oneTimeOrderId hashes), and every repeatable
 * attempt hashes its own nonce.
 */
import { describe, expect, it } from "@jest/globals";
import { keccak256, toHex } from "viem";
import { normalizeRepeatableNonce, orderTransactionGroupId, shopOrderId } from "../shopOrder";

const UUID_LAYOUT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("normalizeRepeatableNonce", () => {
  it("accepts crypto.randomUUID output and the 32-hex fallback unchanged", () => {
    const uuid = "3f2b8c1e-9a4d-4e6f-b2c3-1d2e3f4a5b6c";
    const hex = "0123456789abcdef0123456789abcdef";
    expect(normalizeRepeatableNonce(uuid)).toBe(uuid);
    expect(normalizeRepeatableNonce(hex)).toBe(hex);
  });

  it("trims whitespace and reads a number as its decimal string", () => {
    expect(normalizeRepeatableNonce("  valid-nonce-42 ")).toBe("valid-nonce-42");
    expect(normalizeRepeatableNonce(12345678)).toBe("12345678");
  });

  it.each([undefined, "", "short7", "a".repeat(65), "has space 123", "semi;colon1", "dots.and.more"])(
    "rejects %p",
    (bad) => {
      expect(normalizeRepeatableNonce(bad)).toBeNull();
    },
  );
});

describe("shopOrderId", () => {
  it("hashes shop:<user>:<slug>:<nonce>, with an empty nonce for one-time items", () => {
    expect(shopOrderId("u-1", "unlock-x", "")).toBe(keccak256(toHex("shop:u-1:unlock-x:")));
    expect(shopOrderId("u-1", "boost", "nonce-0001")).toBe(keccak256(toHex("shop:u-1:boost:nonce-0001")));
  });

  it("gives the same order the same id and distinct orders distinct ids", () => {
    const first = shopOrderId("u-1", "boost", "nonce-aaaa1");
    expect(shopOrderId("u-1", "boost", "nonce-aaaa1")).toBe(first);
    expect(shopOrderId("u-1", "boost", "nonce-bbbb2")).not.toBe(first);
    expect(shopOrderId("u-2", "boost", "nonce-aaaa1")).not.toBe(first);
  });
});

describe("orderTransactionGroupId", () => {
  it("lays the order id's first 32 hex digits out as a UUID", () => {
    const orderId = shopOrderId("u-1", "boost", "nonce-aaaa1");
    const group = orderTransactionGroupId(orderId);
    expect(group).toMatch(UUID_LAYOUT);
    expect(group.replaceAll("-", "")).toBe(orderId.slice(2, 34));
  });

  it("is stable per order and distinct across orders", () => {
    const first = orderTransactionGroupId(shopOrderId("u-1", "boost", "nonce-aaaa1"));
    expect(orderTransactionGroupId(shopOrderId("u-1", "boost", "nonce-aaaa1"))).toBe(first);
    expect(orderTransactionGroupId(shopOrderId("u-1", "boost", "nonce-bbbb2"))).not.toBe(first);
  });
});
