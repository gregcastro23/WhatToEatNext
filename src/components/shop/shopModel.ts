/**
 * Pure storefront model for /shop: category and availability filters, live
 * counts, on-chain affordability, and the one reason (if any) an item can't
 * be bought right now. No React, no fetch: everything here is unit-testable.
 */

import type {
  CoinAmountsWire,
  OnchainStatusWire,
  ShopItemWire,
} from "@/lib/validation/shopResponseSchemas";

export type CoinAmounts = CoinAmountsWire;
export type ShopItem = ShopItemWire;
export type OnchainStatus = OnchainStatusWire;

export type CategoryFilter = "all" | "feature" | "report" | "theme" | "cosmetic" | "consumable";
export type AvailabilityFilter = "all" | "available" | "owned";

export const CATEGORY_FILTERS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "feature", label: "Features" },
  { id: "report", label: "Reports" },
  { id: "theme", label: "Themes" },
  { id: "cosmetic", label: "Cosmetics" },
  { id: "consumable", label: "Consumables" },
];

export const AVAILABILITY_FILTERS: ReadonlyArray<{ id: AvailabilityFilter; label: string }> = [
  { id: "all", label: "Everything" },
  { id: "available", label: "Available" },
  { id: "owned", label: "Owned" },
];

/** Seeded shop_items categories → filter pills. `freeze` (streak-freeze) is the consumable. */
const CATEGORY_ALIASES: ReadonlyMap<string, Exclude<CategoryFilter, "all">> = new Map([
  ["feature", "feature"],
  ["report", "report"],
  ["theme", "theme"],
  ["cosmetic", "cosmetic"],
  ["freeze", "consumable"],
  ["consumable", "consumable"],
  ["consumables", "consumable"],
]);

export function categoryFilterOf(category: string): Exclude<CategoryFilter, "all"> | null {
  return CATEGORY_ALIASES.get(category.toLowerCase()) ?? null;
}

/** On sale right now: an on-chain burn can buy it, and it isn't an owned one-time item. */
export function isAvailable(item: ShopItem): boolean {
  return item.fulfillable === true && !(item.owned && item.isOneTime);
}

function matchesAvailability(item: ShopItem, availability: AvailabilityFilter): boolean {
  if (availability === "owned") return item.owned;
  if (availability === "available") return isAvailable(item);
  return true;
}

function matchesCategory(item: ShopItem, category: CategoryFilter): boolean {
  return category === "all" || categoryFilterOf(item.category) === category;
}

export function filterItems(
  items: readonly ShopItem[],
  category: CategoryFilter,
  availability: AvailabilityFilter,
): ShopItem[] {
  return items.filter(
    (item) => matchesCategory(item, category) && matchesAvailability(item, availability),
  );
}

/** Pill counts under the current availability filter. */
export function countByCategory(
  items: readonly ShopItem[],
  availability: AvailabilityFilter,
): Record<CategoryFilter, number> {
  const counts: Record<CategoryFilter, number> = {
    all: 0, feature: 0, report: 0, theme: 0, cosmetic: 0, consumable: 0,
  };
  for (const item of items) {
    if (!matchesAvailability(item, availability)) continue;
    counts.all += 1;
    const pill = categoryFilterOf(item.category);
    if (pill) counts[pill] += 1;
  }
  return counts;
}

/** Availability counts under the current category filter. */
export function countByAvailability(
  items: readonly ShopItem[],
  category: CategoryFilter,
): Record<AvailabilityFilter, number> {
  const inCategory = items.filter((item) => matchesCategory(item, category));
  return {
    all: inCategory.length,
    available: inCategory.filter(isAvailable).length,
    owned: inCategory.filter((item) => item.owned).length,
  };
}

export function isZeroCost(cost: CoinAmounts): boolean {
  return cost.spirit <= 0 && cost.essence <= 0 && cost.matter <= 0 && cost.substance <= 0;
}

export function canAffordOnchain(cost: CoinAmounts, onchain: CoinAmounts | null): boolean {
  if (!onchain) return false;
  return (
    onchain.spirit >= cost.spirit &&
    onchain.essence >= cost.essence &&
    onchain.matter >= cost.matter &&
    onchain.substance >= cost.substance
  );
}

/** Why the Burn button is off, shown inline on the card (never tooltip-only). */
export type BuyBlocker =
  | "coming-soon"
  | "owned"
  | "signed-out"
  | "status-unavailable"
  | "unconfigured"
  | "no-wallet"
  | "balance-unreadable"
  | "short"
  | "busy";

export interface BuyContext {
  authenticated: boolean;
  status: OnchainStatus | null;
  /** Slug of the purchase in flight, if any. */
  busySlug: string | null;
  /** Whether the slug's order may already be paid and only needs reconciling. */
  isResumable: (slug: string) => boolean;
}

export function buyBlocker(item: ShopItem, ctx: BuyContext): BuyBlocker | null {
  if (item.owned && item.isOneTime) return "owned";
  if (item.fulfillable !== true) return "coming-soon";
  if (!ctx.authenticated) return "signed-out";
  if (!ctx.status) return "status-unavailable";
  if (!ctx.status.configured) return "unconfigured";
  if (!ctx.status.walletLinked) return "no-wallet";
  // A resumable order may already be paid, and the server reconciles it before
  // reading any balance: a short or unreadable balance must not strand it.
  if (!ctx.isResumable(item.slug)) {
    // With a wallet linked, null means the chain read failed: unknown, not zero.
    if (ctx.status.onchain === null) return "balance-unreadable";
    if (!canAffordOnchain(item.baseCost, ctx.status.onchain)) return "short";
  }
  // The item being bought shows its own phase; every other card waits.
  if (ctx.busySlug !== null && ctx.busySlug !== item.slug) return "busy";
  return null;
}
