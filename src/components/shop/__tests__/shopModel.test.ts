/**
 * @jest-environment node
 *
 * The pure /shop model: category pills (with the seed's `freeze` folded into
 * Consumables), availability, live counts, and the single reason a card's
 * Burn button is off, in priority order.
 */
import { describe, expect, it } from "@jest/globals";
import {
  buyBlocker,
  canAffordOnchain,
  categoryFilterOf,
  countByAvailability,
  countByCategory,
  filterItems,
  isAvailable,
  isZeroCost,
  type BuyContext,
  type CoinAmounts,
  type OnchainStatus,
  type ShopItem,
} from "../shopModel";

const COST: CoinAmounts = { spirit: 0, essence: 25, matter: 0, substance: 0 };

function item(slug: string, category: string, extra: Partial<ShopItem> = {}): ShopItem {
  return {
    id: `id-${slug}`,
    slug,
    title: slug,
    description: null,
    category,
    isOneTime: true,
    baseCost: COST,
    liveCost: COST,
    owned: false,
    fulfillable: false,
    ...extra,
  };
}

function status(extra: Partial<OnchainStatus> = {}): OnchainStatus {
  return {
    configured: true,
    walletAddress: "0x1234567890123456789012345678901234567890",
    walletLinked: true,
    offchain: COST,
    onchain: { spirit: 0, essence: 100, matter: 0, substance: 0 },
    chain: { chainName: "Base Sepolia", testnet: true, explorerBaseUrl: "https://sepolia.basescan.org" },
    ...extra,
  };
}

const CREATOR = item("unlock-restaurant-creator", "feature", { fulfillable: true });
const THEME = item("theme-fire", "theme");
const FREEZE = item("streak-freeze", "freeze", { isOneTime: false, fulfillable: true, owned: true });
const REPORT = item("report-natal-deep", "report", { owned: true });
const ITEMS = [CREATOR, THEME, FREEZE, REPORT];

describe("categoryFilterOf", () => {
  it("maps every seeded category onto a pill, freeze onto Consumables", () => {
    expect(["feature", "report", "theme", "cosmetic", "freeze"].map((c) => categoryFilterOf(c))).toEqual([
      "feature",
      "report",
      "theme",
      "cosmetic",
      "consumable",
    ]);
  });

  it("ignores case and has no pill for unknown categories", () => {
    expect(categoryFilterOf("THEME")).toBe("theme");
    expect(categoryFilterOf("daily")).toBeNull();
  });
});

describe("isAvailable", () => {
  it("needs fulfillable === true and rules out only owned one-time items", () => {
    expect([CREATOR, THEME, FREEZE].map((i) => isAvailable(i))).toEqual([true, false, true]);
    expect(isAvailable({ ...CREATOR, owned: true })).toBe(false);
  });

  it("fails closed when an older producer omits fulfillable", () => {
    const legacy: ShopItem = {
      id: "x", slug: "x", title: "x", description: null, category: "feature",
      isOneTime: true, baseCost: COST, liveCost: COST, owned: false,
    };
    expect(isAvailable(legacy)).toBe(false);
  });
});

describe("filters and live counts", () => {
  it("filters by category and availability together", () => {
    expect(filterItems(ITEMS, "consumable", "all")).toEqual([FREEZE]);
    expect(filterItems(ITEMS, "all", "available")).toEqual([CREATOR, FREEZE]);
    expect(filterItems(ITEMS, "all", "owned")).toEqual([FREEZE, REPORT]);
    expect(filterItems(ITEMS, "theme", "available")).toEqual([]);
  });

  it("counts each pill under the other filter", () => {
    expect(countByCategory(ITEMS, "all")).toEqual({ all: 4, feature: 1, report: 1, theme: 1, cosmetic: 0, consumable: 1 });
    expect(countByCategory(ITEMS, "available")).toEqual({ all: 2, feature: 1, report: 0, theme: 0, cosmetic: 0, consumable: 1 });
    expect(countByAvailability(ITEMS, "all")).toEqual({ all: 4, available: 2, owned: 2 });
    expect(countByAvailability(ITEMS, "feature")).toEqual({ all: 1, available: 1, owned: 0 });
  });
});

describe("cost helpers", () => {
  it("treats a 0/0/0/0 basket as unpriced", () => {
    expect(isZeroCost({ spirit: 0, essence: 0, matter: 0, substance: 0 })).toBe(true);
    expect(isZeroCost(COST)).toBe(false);
  });

  it("affords only when every axis is covered on-chain", () => {
    expect(canAffordOnchain(COST, { spirit: 0, essence: 25, matter: 0, substance: 0 })).toBe(true);
    expect(canAffordOnchain(COST, { spirit: 9, essence: 24.99, matter: 9, substance: 9 })).toBe(false);
    expect(canAffordOnchain(COST, null)).toBe(false);
  });
});

describe("buyBlocker", () => {
  const ready: BuyContext = { authenticated: true, status: status(), busySlug: null, isResumable: (): boolean => false };

  it("names the first reason, in priority order", () => {
    expect(buyBlocker({ ...CREATOR, owned: true }, { ...ready, authenticated: false })).toBe("owned");
    expect(buyBlocker(THEME, { ...ready, authenticated: false })).toBe("coming-soon");
    expect(buyBlocker(CREATOR, { ...ready, authenticated: false })).toBe("signed-out");
    expect(buyBlocker(CREATOR, { ...ready, status: null })).toBe("status-unavailable");
    expect(buyBlocker(CREATOR, { ...ready, status: status({ configured: false }) })).toBe("unconfigured");
    expect(buyBlocker(CREATOR, { ...ready, status: status({ walletLinked: false }) })).toBe("no-wallet");
    expect(buyBlocker(CREATOR, { ...ready, status: status({ onchain: { ...COST, essence: 1 } }) })).toBe("short");
  });

  it("reports an unreadable on-chain balance as unknown, never as short", () => {
    expect(buyBlocker(CREATOR, { ...ready, status: status({ onchain: null }) })).toBe("balance-unreadable");
  });

  it("marks other cards busy and leaves the item being bought to show its phase", () => {
    expect(buyBlocker(CREATOR, { ...ready, busySlug: "streak-freeze" })).toBe("busy");
    expect(buyBlocker(CREATOR, { ...ready, busySlug: CREATOR.slug })).toBeNull();
    expect(buyBlocker(CREATOR, ready)).toBeNull();
  });

  it("lets a resumable order past a short or unreadable balance: the server reconciles before reading one", () => {
    const resuming: BuyContext = { ...ready, isResumable: (slug: string): boolean => slug === CREATOR.slug };
    const short = status({ onchain: { ...COST, essence: 1 } });
    expect(buyBlocker(CREATOR, { ...ready, status: short })).toBe("short");
    expect(buyBlocker(CREATOR, { ...resuming, status: short })).toBeNull();
    expect(buyBlocker(CREATOR, { ...resuming, status: status({ onchain: null }) })).toBeNull();
    expect(buyBlocker(CREATOR, { ...resuming, authenticated: false })).toBe("signed-out");
    expect(buyBlocker(CREATOR, { ...resuming, status: status({ walletLinked: false }) })).toBe("no-wallet");
    expect(buyBlocker(CREATOR, { ...resuming, busySlug: "streak-freeze" })).toBe("busy");
  });
});
