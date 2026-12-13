/**
 * @jest-environment node
 *
 * Which items an on-chain burn on /shop may sell. Only a slug with a live
 * entitlement reader qualifies, and only in the shape that reader honours,
 * priced. Under the seed (unlock-restaurant-creator is repeatable there),
 * nothing qualifies, which is the point: the storefront must not charge for
 * an unlock nothing reads.
 */
import { describe, expect, it } from "@jest/globals";
import {
  FULFILLABLE_SHOP_SLUGS,
  hasPositiveCost,
  isShopItemFulfillable,
  isStorefrontListed,
  type FulfillmentSubject,
} from "../shopFulfillment";

const PRICED = { spirit: 0, essence: 25, matter: 0, substance: 0 };
const UNPRICED = { spirit: 0, essence: 0, matter: 0, substance: 0 };

function subject(overrides: Partial<FulfillmentSubject> = {}): FulfillmentSubject {
  return { slug: "unlock-restaurant-creator", isOneTime: true, cost: PRICED, ...overrides };
}

describe("FULFILLABLE_SHOP_SLUGS", () => {
  it("lists exactly the slugs that have a live entitlement reader", () => {
    expect([...FULFILLABLE_SHOP_SLUGS]).toEqual(["unlock-restaurant-creator"]);
  });
});

describe("isShopItemFulfillable", () => {
  it("sells a priced one-time item whose reader honours one-time purchases", () => {
    expect(isShopItemFulfillable(subject())).toBe(true);
  });

  it("refuses the seeded repeatable shape, which TokenGate never reads", () => {
    expect(isShopItemFulfillable(subject({ isOneTime: false }))).toBe(false);
  });

  it("refuses an unpriced 0/0/0/0 row and a basket with no positive axis", () => {
    expect(isShopItemFulfillable(subject({ cost: UNPRICED }))).toBe(false);
    expect(isShopItemFulfillable(subject({ cost: { ...UNPRICED, spirit: -5, essence: Number.NaN } }))).toBe(false);
  });

  it.each(["theme-fire", "streak-freeze", "unlock-cosmic-recipe", "recipe-nft-mint"])(
    "refuses %s, which no consumer reads",
    (slug) => {
      expect(isShopItemFulfillable(subject({ slug }))).toBe(false);
    },
  );
});

describe("storefront listing and pricing helpers", () => {
  it("never lists the internal recipe-nft-mint row", () => {
    expect(isStorefrontListed("recipe-nft-mint")).toBe(false);
    expect(isStorefrontListed("theme-fire")).toBe(true);
  });

  it("counts a basket as priced when any axis is positive", () => {
    expect(hasPositiveCost({ ...UNPRICED, substance: 0.0001 })).toBe(true);
    expect(hasPositiveCost(UNPRICED)).toBe(false);
  });
});
