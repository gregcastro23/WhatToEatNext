/**
 * Per-item order bookkeeping for the Bazaar's purchase flow.
 *
 * The server derives a repeatable item's order id from
 * ("shop:" + user + ":" + slug + ":" + nonce), so the client mints one nonce
 * per ATTEMPT and sends it unchanged on both steps. The nonce is kept until the
 * order resolves: "Retry" after a lost or pending burn then reconciles the SAME
 * order instead of paying for a new one. One-time items send no nonce; their
 * order id is fixed per (user, item).
 */

import type { ShopItem } from "./shopModel";
import type { PurchaseNotice } from "./shopPurchaseClient";

export interface PurchaseOrderBook {
  /** Whether the slug's order may already be paid: an attempt asked for a retry. */
  isResumable: (slug: string) => boolean;
  /** The order's nonce (undefined for one-time items), minted on first use. */
  nonceFor: (item: ShopItem) => string | undefined;
  /**
   * Record an outcome and return the notice to show. An order that may already
   * be paid stays open (same nonce, Retry offered) until it succeeds, and its
   * notice never says nothing was spent.
   */
  settle: (slug: string, notice: PurchaseNotice) => PurchaseNotice;
}

/** A later attempt on an order whose earlier burn may still settle failed. */
export function resumedNotice(notice: PurchaseNotice, slug: string): PurchaseNotice {
  const [first = notice.text] = notice.text.split(/(?<=[.!?])\s+/);
  const cause = /[.!?]$/.test(first) ? first : `${first}.`;
  const text = `${cause} An earlier burn for this order may still settle: Retry to reconcile; the same order can never be charged twice.`;
  return { kind: "pending", text, txUrl: notice.txUrl, retrySlug: slug };
}

/** crypto.randomUUID where available; 16 getRandomValues bytes as hex otherwise. */
export function newPurchaseNonce(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createOrderBook(): PurchaseOrderBook {
  const nonces = new Map<string, string>();
  const resumable = new Set<string>();
  return {
    isResumable: (slug: string): boolean => resumable.has(slug),
    nonceFor: (item: ShopItem): string | undefined => {
      if (item.isOneTime) return undefined;
      const kept = nonces.get(item.slug);
      if (kept !== undefined) return kept;
      const fresh = newPurchaseNonce();
      nonces.set(item.slug, fresh);
      return fresh;
    },
    settle: (slug: string, notice: PurchaseNotice): PurchaseNotice => {
      if (notice.kind === "ok") {
        nonces.delete(slug);
        resumable.delete(slug);
        return notice;
      }
      if (notice.retrySlug !== null) {
        resumable.add(slug);
        return notice;
      }
      if (!resumable.has(slug)) {
        nonces.delete(slug);
        return notice;
      }
      // An earlier attempt may have burned: keep the order and its nonce open.
      return resumedNotice(notice, slug);
    },
  };
}
