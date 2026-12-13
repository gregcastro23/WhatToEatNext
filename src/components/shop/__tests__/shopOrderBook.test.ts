/**
 * @jest-environment node
 *
 * Client-side order bookkeeping: a repeatable order's nonce is minted once,
 * sent on both steps, kept while a retry is meaningful (so Retry reconciles
 * the same order and can never pay twice), and dropped once the order
 * resolves. Minted nonces must pass the purchase route's own check.
 */
import { describe, expect, it } from "@jest/globals";
import { normalizeRepeatableNonce } from "@/lib/economy/shopOrder";
import { createOrderBook, newPurchaseNonce } from "../shopOrderBook";
import type { ShopItem } from "../shopModel";
import type { PurchaseNotice } from "../shopPurchaseClient";

const COST = { spirit: 5, essence: 0, matter: 0, substance: 0 };
const REPEATABLE: ShopItem = {
  id: "i-1",
  slug: "streak-freeze",
  title: "Streak Freeze",
  description: null,
  category: "freeze",
  isOneTime: false,
  baseCost: COST,
  liveCost: COST,
  owned: false,
  fulfillable: true,
};
const ONE_TIME: ShopItem = { ...REPEATABLE, id: "i-2", slug: "unlock-restaurant-creator", category: "feature", isOneTime: true };

const RETRY: PurchaseNotice = { kind: "pending", text: "pending", txUrl: null, retrySlug: REPEATABLE.slug };
const DONE: PurchaseNotice = { kind: "ok", text: "done", txUrl: null, retrySlug: null };
const DECLINED: PurchaseNotice = { kind: "err", text: "declined", txUrl: null, retrySlug: null };

describe("newPurchaseNonce", () => {
  it("mints nonces the purchase route accepts, never the same one twice", () => {
    const first = newPurchaseNonce();
    expect(normalizeRepeatableNonce(first)).toBe(first);
    expect(newPurchaseNonce()).not.toBe(first);
  });

  it("falls back to 32 hex digits where crypto.randomUUID is missing", () => {
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true, writable: true });
    try {
      const nonce = newPurchaseNonce();
      expect(nonce).toMatch(/^[0-9a-f]{32}$/);
      expect(normalizeRepeatableNonce(nonce)).toBe(nonce);
    } finally {
      Reflect.deleteProperty(crypto, "randomUUID");
    }
    expect(typeof crypto.randomUUID).toBe("function");
  });
});

describe("createOrderBook", () => {
  it("sends no nonce for one-time items, whose order id is fixed per user and item", () => {
    const book = createOrderBook();
    expect(book.nonceFor(ONE_TIME)).toBeUndefined();
    expect(book.isResumable(ONE_TIME.slug)).toBe(false);
  });

  it("keeps a repeatable order's nonce through a retry, then starts a new order", () => {
    const book = createOrderBook();
    const first = book.nonceFor(REPEATABLE);
    expect(first).toBeDefined();
    expect(book.nonceFor(REPEATABLE)).toBe(first);
    book.settle(REPEATABLE.slug, RETRY);
    expect(book.isResumable(REPEATABLE.slug)).toBe(true);
    expect(book.nonceFor(REPEATABLE)).toBe(first);
    book.settle(REPEATABLE.slug, DONE);
    expect(book.isResumable(REPEATABLE.slug)).toBe(false);
    expect(book.nonceFor(REPEATABLE)).not.toBe(first);
  });

  it("drops the nonce after a failure that spent nothing", () => {
    const book = createOrderBook();
    const first = book.nonceFor(REPEATABLE);
    expect(book.settle(REPEATABLE.slug, DECLINED)).toBe(DECLINED);
    expect(book.nonceFor(REPEATABLE)).not.toBe(first);
  });

  it("keeps a resumed order open when a later attempt fails, and never says nothing was spent", () => {
    const book = createOrderBook();
    const first = book.nonceFor(REPEATABLE);
    expect(book.settle(REPEATABLE.slug, RETRY)).toBe(RETRY);
    const declined: PurchaseNotice = { kind: "err", text: "Signature declined. Nothing was spent.", txUrl: null, retrySlug: null };
    const shown = book.settle(REPEATABLE.slug, declined);
    expect(shown).toMatchObject({ kind: "pending", retrySlug: REPEATABLE.slug });
    expect(shown.text).toMatch(/^Signature declined\. An earlier burn for this order may still settle/);
    expect(shown.text).not.toContain("Nothing was spent");
    expect(book.isResumable(REPEATABLE.slug)).toBe(true);
    expect(book.nonceFor(REPEATABLE)).toBe(first);
    expect(book.settle(REPEATABLE.slug, DONE)).toBe(DONE);
    expect(book.nonceFor(REPEATABLE)).not.toBe(first);
  });

  it("keeps a one-time order resumable too, closing an unpunctuated cause with a period", () => {
    const book = createOrderBook();
    book.settle(ONE_TIME.slug, { ...RETRY, retrySlug: ONE_TIME.slug });
    const shown = book.settle(ONE_TIME.slug, DECLINED);
    expect(shown).toMatchObject({ kind: "pending", retrySlug: ONE_TIME.slug });
    expect(shown.text).toMatch(/^declined\. An earlier burn/);
    expect(book.nonceFor(ONE_TIME)).toBeUndefined();
  });
});
