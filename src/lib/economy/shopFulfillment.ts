/**
 * Which shop items an on-chain ESMS burn on /shop can honestly sell.
 *
 * A burn records a `user_purchases` row (POST /api/economy/shop/purchase).
 * The row is only worth burning for when a live consumer READS it, so the
 * allowlist below names each slug together with its reader. Basis, as of
 * 2026-12-12 (`git grep user_purchases`, `git grep "<slug>"` over src/):
 *
 *   unlock-restaurant-creator: read by TokenGate (RecommendationsPanel) via
 *   GET /api/economy/purchase, which consults user_purchases ONLY for
 *   one-time items (`item.isOneTime ? hasActivePurchase(...) : false`). The
 *   seed (database/init/17-token-economy-schema.sql) makes it repeatable, so
 *   under the seed it is NOT fulfillable: the gate would never see the burn.
 *
 * No other seeded slug has a reader: the themes, reports, titles,
 * streak-freeze, and the remaining unlock-* features. unlock-cosmic-recipe and
 * unlock-basic-recipe are charged per use, off-chain, by their own routes and
 * never read a purchase. Add a slug here only together with the consumer that
 * reads its entitlement.
 */

interface EntitlementReader {
  /** Where the entitlement is read: the basis for listing the slug. */
  readonly readBy: string;
  /** The reader only honours one-time purchases. */
  readonly oneTimeOnly: boolean;
}

const ENTITLEMENT_READERS: ReadonlyMap<string, EntitlementReader> = new Map([
  [
    "unlock-restaurant-creator",
    { readBy: "TokenGate → GET /api/economy/purchase", oneTimeOnly: true },
  ],
]);

/** Slugs with a live entitlement reader. Necessary, not sufficient: see isShopItemFulfillable. */
export const FULFILLABLE_SHOP_SLUGS: ReadonlySet<string> = new Set(ENTITLEMENT_READERS.keys());

/**
 * Catalog rows that are never sold on the storefront grid.
 * recipe-nft-mint is priced per recipe by /api/recipes/mint (the recipe's own
 * ESMS fingerprint), so its shop_items row carries 0/0/0/0.
 */
const INTERNAL_SHOP_SLUGS: ReadonlySet<string> = new Set(["recipe-nft-mint"]);

export interface FulfillmentSubject {
  slug: string;
  isOneTime: boolean;
  cost: { spirit: number; essence: number; matter: number; substance: number };
}

/** Whether the storefront lists this slug at all (internal rows never). */
export function isStorefrontListed(slug: string): boolean {
  return !INTERNAL_SHOP_SLUGS.has(slug);
}

/** True when at least one axis of the basket is positive: a 0/0/0/0 row is unpriced. */
export function hasPositiveCost(cost: FulfillmentSubject["cost"]): boolean {
  return cost.spirit > 0 || cost.essence > 0 || cost.matter > 0 || cost.substance > 0;
}

/**
 * True only when a burn for this item would grant something a reader honours:
 * the slug has a reader, the reader accepts this item's one-time/repeatable
 * shape, the slug is a storefront item, and the item is priced.
 */
export function isShopItemFulfillable(item: FulfillmentSubject): boolean {
  const reader = ENTITLEMENT_READERS.get(item.slug);
  if (!reader || !isStorefrontListed(item.slug)) return false;
  if (reader.oneTimeOnly && !item.isOneTime) return false;
  return hasPositiveCost(item.cost);
}
