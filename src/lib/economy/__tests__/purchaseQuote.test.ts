/**
 * The shared purchase quote: the price every off-chain shop display shows is
 * the price the purchase debits, and a charge above a shown price is caught.
 */
import { describe, expect, it, jest } from "@jest/globals";
import { z } from "zod";
import { validNatalChart } from "@/__tests__/helpers/companionFixtures";
import type { PersonalizedPricingContext } from "@/lib/economy/livePricing";
import { chargesMoreThan, liveCostOf, pricingFor, storedCostOf, type Coins } from "@/lib/economy/purchaseQuote";
import type { UserWithProfile } from "@/services/userDatabaseService";

const mockContext = jest.fn<(natal: Record<string, string> | null | undefined, now?: Date) => Promise<PersonalizedPricingContext>>();
const mockNatal = jest.fn<(chart: unknown) => Record<string, string> | null>();

jest.mock("@/lib/economy/livePricing", () => ({
  ...jest.requireActual<typeof import("@/lib/economy/livePricing")>("@/lib/economy/livePricing"),
  getPersonalizedPricingContext: (natal: Record<string, string> | null | undefined, now?: Date): Promise<PersonalizedPricingContext> =>
    mockContext(natal, now),
}));
jest.mock("@/utils/astrology/chartDataUtils", () => ({
  getCapitalizedNatalPositions: (chart: unknown): Record<string, string> | null => mockNatal(chart),
}));

/** A personalized context: the charge on Restaurant Creator's stored 10/10 is 11.54 per axis. */
const CONTEXT: PersonalizedPricingContext = {
  multiplier: 1.12,
  aNumber: 6.2,
  dominantElement: "Fire",
  timestamp: "2026-12-14T12:00:00.000Z",
  perToken: { spirit: 0.9, essence: 1.154, matter: 1.1537, substance: 1.3 },
  natalWeights: { spirit: 0.25, essence: 0.3, matter: 0.25, substance: 0.2 },
  transitWeights: { spirit: 0.2, essence: 0.3, matter: 0.3, substance: 0.2 },
  personalized: true,
};

const RESTAURANT_CREATOR = { costSpirit: 0, costEssence: 10, costMatter: 10, costSubstance: 0 };
const LIVE: Coins = { spirit: 0, essence: 11.54, matter: 11.54, substance: 0 };
const AXES: ReadonlyArray<keyof Coins> = ["spirit", "essence", "matter", "substance"];
const CoinsSchema = z.object({ spirit: z.number(), essence: z.number(), matter: z.number(), substance: z.number() });

describe("storedCostOf / liveCostOf", () => {
  it("maps the stored columns onto the four axes", () => {
    expect(storedCostOf({ costSpirit: 1, costEssence: 2, costMatter: 3, costSubstance: 4 })).toEqual({
      spirit: 1, essence: 2, matter: 3, substance: 4,
    });
  });

  it("prices each axis at its own per-token multiplier, to 2 decimals", () => {
    expect(liveCostOf(RESTAURANT_CREATOR, CONTEXT)).toEqual(LIVE);
    expect(liveCostOf({ costSpirit: 10, costEssence: 0, costMatter: 0, costSubstance: 10 }, CONTEXT)).toEqual({
      spirit: 9, essence: 0, matter: 0, substance: 13,
    });
  });
});

describe("pricingFor", () => {
  it("prices a signed-in viewer by their natal chart", async () => {
    const chart = validNatalChart({
      dateTime: "1991-06-23T14:24:00.000Z", latitude: 40.69, longitude: -73.99, timezone: "America/New_York",
    });
    const natal = { Sun: "Cancer", Moon: "Leo" };
    mockNatal.mockReturnValue(natal);
    mockContext.mockResolvedValue(CONTEXT);
    const viewer: Pick<UserWithProfile, "profile"> = { profile: { userId: "u-1", natalChart: chart } };

    await expect(pricingFor(viewer)).resolves.toBe(CONTEXT);
    expect(mockNatal).toHaveBeenCalledWith(chart);
    expect(mockContext).toHaveBeenCalledWith(natal, undefined);
  });

  it("prices a signed-out viewer at the global rate, reading no chart", async () => {
    mockNatal.mockClear();
    mockContext.mockResolvedValue(CONTEXT);
    const now = new Date("2026-12-14T12:00:00.000Z");
    await pricingFor(null, now);
    expect(mockNatal).not.toHaveBeenCalled();
    expect(mockContext).toHaveBeenLastCalledWith(null, now);
  });
});

describe("chargesMoreThan", () => {
  it("lets an unchanged price through, including after the JSON round trip to the client and back", () => {
    const live = liveCostOf(RESTAURANT_CREATOR, CONTEXT);
    const shown = CoinsSchema.parse(JSON.parse(JSON.stringify(live)));
    expect(chargesMoreThan(live, shown)).toBe(false);
    expect(chargesMoreThan(LIVE, { ...LIVE })).toBe(false);
  });

  it("lets a lower live price through: the buyer pays less than shown", () => {
    expect(chargesMoreThan(LIVE, { ...LIVE, essence: 12, matter: 12 })).toBe(false);
  });

  it.each(AXES)("refuses a rise of 0.01 on %s alone", (axis) => {
    const shown: Coins = { spirit: 1, essence: 1, matter: 1, substance: 1 };
    const live: Coins = { ...shown, [axis]: 1.01 };
    expect(chargesMoreThan(live, shown)).toBe(true);
  });

  it("refuses the old hard-coded display: shown 10/10, charged 11.54/11.54", () => {
    expect(chargesMoreThan(LIVE, { spirit: 0, essence: 10, matter: 10, substance: 0 })).toBe(true);
  });
});
