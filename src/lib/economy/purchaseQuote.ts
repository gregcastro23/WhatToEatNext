/**
 * The one price an off-chain shop purchase is shown at and charged at.
 *
 * `POST /api/economy/purchase` debits it; `GET /api/economy/purchase` (the
 * dashboard TokenGate) and `GET /api/economy/shop` (the token-shop modal) show
 * it. All three take it from here, so no display can drift from the charge
 * again. Basis: the item's stored cost × the per-token multipliers of
 * `getPersonalizedPricingContext` (the user's natal chart × the sky now; the
 * global multiplier for a viewer without a chart or not signed in).
 *
 * The price moves with the sky, so a shown price can go stale before the
 * click. `chargesMoreThan` lets the purchase refuse, and re-quote, any charge
 * above the price the buyer was shown.
 *
 * @file src/lib/economy/purchaseQuote.ts
 */

import {
  applyPersonalizedPricing,
  getPersonalizedPricingContext,
  type PersonalizedPricingContext,
} from "@/lib/economy/livePricing";
import type { UserWithProfile } from "@/services/userDatabaseService";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";

/** An amount on each ESMS axis. */
export interface Coins {
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

/** The stored-cost columns of a `shop_items` row. */
export interface StoredCost {
  costSpirit: number;
  costEssence: number;
  costMatter: number;
  costSubstance: number;
}

/** The stored cost as coins, before live pricing. */
export function storedCostOf(item: StoredCost): Coins {
  return {
    spirit: item.costSpirit,
    essence: item.costEssence,
    matter: item.costMatter,
    substance: item.costSubstance,
  };
}

/**
 * The pricing context a purchase by `viewer` is charged at right now. A null
 * viewer (signed out) gets the global multiplier on every axis.
 */
export async function pricingFor(
  viewer: Pick<UserWithProfile, "profile"> | null,
  now?: Date,
): Promise<PersonalizedPricingContext> {
  const natal = viewer ? getCapitalizedNatalPositions(viewer.profile.natalChart) : null;
  return getPersonalizedPricingContext(natal, now);
}

/** What a purchase of `item` debits under `pricing`: the price to show. */
export function liveCostOf(item: StoredCost, pricing: PersonalizedPricingContext): Coins {
  return applyPersonalizedPricing(storedCostOf(item), pricing);
}

/**
 * True when charging `live` would take more than `shown` on any axis: the
 * purchase must then be refused and re-quoted, never charged. The comparison
 * is exact on purpose: both sides are 2-decimal values from
 * `applyPersonalizedPricing`, and JSON round-trips a double exactly, so an
 * unchanged price compares equal and any rise, even 0.01, is refused.
 */
export function chargesMoreThan(live: Coins, shown: Coins): boolean {
  return (
    live.spirit > shown.spirit ||
    live.essence > shown.essence ||
    live.matter > shown.matter ||
    live.substance > shown.substance
  );
}
