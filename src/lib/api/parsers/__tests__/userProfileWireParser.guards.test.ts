import { _logger } from "@/lib/logger";
import {
  parseUserProfileData,
  parseUserProfileResponse,
} from "../userProfileWireParser";

const FULL_PROFILE_PAYLOAD = {
  success: true,
  extraEnvelopeKey: "preserved",
  profile: {
    userId: "usr_celestial_01",
    name: "Greg Castro",
    email: "greg@alchm.kitchen",
    onboardingComplete: true,
    customPassThrough: "intact",
    preferences: { theme: "dark" },
    dietaryPreferences: { allergies: ["peanuts"] },
    birthData: {
      dateTime: "1991-06-23T14:24:00.000Z",
      utcInstant: "1991-06-23T18:24:00.000Z",
      latitude: 40.7128,
      longitude: -74.006,
      timezone: "America/New_York",
      timezoneBasis: "DERIVED_FROM_COORDINATES",
    },
    natalChart: {
      ascendant: "Scorpio",
      dominantElement: "water",
      dominantModality: "Fixed",
      planets: [
        { name: "Sun", sign: "Cancer", position: 91.5 },
        { name: "Moon", sign: "Scorpio", position: null },
      ],
      planetaryPositions: { Sun: "Cancer", Moon: "Scorpio" },
    },
    groupMembers: [
      {
        id: "gm-1",
        name: "Partner",
        relationship: "partner",
        natalChart: { ascendant: "Leo", dominantElement: "Fire" },
      },
      { id: "gm-broken", name: 42 },
    ],
    diningGroups: [
      { id: "dg-1", name: "Solstice Table", memberIds: ["gm-1"] },
    ],
    savedCharts: [
      { id: "sc-1", label: "Hermetic Solstice", chartType: "manual", isPrimary: false },
    ],
    tokenEconomy: {
      balances: { spirit: 120, essence: 45, matter: 80, substance: 15 },
      isPremium: true,
      streakCount: 14,
      lastDailyClaimAt: "2026-09-21T12:00:00.000Z",
    },
    stats: { heat: 42, entropy: 33 },
  },
};

describe("userProfileWireParser guards", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("rejects JSON null, arrays, primitives, and malformed envelope scalars", () => {
    expect(() => parseUserProfileResponse(JSON.parse("null"))).toThrow();
    expect(() => parseUserProfileResponse([])).toThrow();
    expect(() => parseUserProfileResponse({ success: "yes" })).toThrow();
    expect(() => parseUserProfileResponse({ success: true, profile: "bad" })).toThrow();
    expect(() => parseUserProfileData({ userId: 123 })).toThrow();
    expect(() => parseUserProfileData({ preferences: ["not-record"] })).toThrow();
  });

  it("parses real Hono/DB producer shapes, normalizes element case, preserves pass-through keys, and logs partial drift", () => {
    const errSpy = jest.spyOn(_logger, "error").mockImplementation(() => {});
    const res = parseUserProfileResponse(FULL_PROFILE_PAYLOAD);

    expect(res.success).toBe(true);
    expect(res.extraEnvelopeKey).toBe("preserved");
    expect(res.profile?.customPassThrough).toBe("intact");
    expect(res.profile?.natalChart?.dominantElement).toBe("Water");
    expect(res.profile?.natalChart?.planets?.[1]?.position).toBe(0);
    expect(res.profile?.groupMembers).toHaveLength(1);
    expect(res.profile?.tokenEconomy?.balances.spirit).toBe(120);
    expect(errSpy).toHaveBeenCalledWith(
      expect.stringContaining("groupMember"),
    );
  });

  it("degrades non-finite 1e999 birthData and tokenEconomy sub-objects cleanly without crashing profile hydration", () => {
    const errSpy = jest.spyOn(_logger, "error").mockImplementation(() => {});
    const degraded = parseUserProfileData({
      userId: "usr-1",
      birthData: { dateTime: "1991-06-23T14:24:00Z", latitude: 1e999, longitude: -74 },
      natalChart: { dominantElement: "Aether" },
      tokenEconomy: {
        balances: { spirit: 1e999, essence: 1, matter: 1, substance: 1 },
        streakCount: 1,
      },
      stats: "corrupt",
    });

    expect(degraded.userId).toBe("usr-1");
    expect(degraded.birthData).toBeUndefined();
    expect(degraded.natalChart).toBeUndefined();
    expect(degraded.tokenEconomy).toBeUndefined();
    expect(degraded.stats).toBeUndefined();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining("birthData"));
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining("natalChart"));
  });

  it("preserves valid natalChart.physicsVersion ('esms-v2.0') and degrades retired/malformed versions", () => {
    const errSpy = jest.spyOn(_logger, "error").mockImplementation(() => {});
    const validV2 = parseUserProfileData({
      userId: "usr-v2",
      natalChart: { ascendant: "Leo", physicsVersion: "esms-v2.0" },
    });
    expect(validV2.natalChart?.physicsVersion).toBe("esms-v2.0");

    const retiredV1 = parseUserProfileData({
      userId: "usr-v1-retired",
      natalChart: { ascendant: "Leo", physicsVersion: "v1" },
    });
    expect(retiredV1.natalChart).toBeUndefined();

    const invalidVer = parseUserProfileData({
      userId: "usr-bad-ver",
      natalChart: { ascendant: "Leo", physicsVersion: "esms-v99" },
    });
    expect(invalidVer.natalChart).toBeUndefined();
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining("natalChart"));
  });

  it("preserves string birthData.location and legacy object birthData.location", () => {
    const withStringLocation = parseUserProfileData({
      userId: "usr-loc-str",
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        timezone: "America/Chicago",
        location: "  Chicago, IL, United States  ",
      },
    });
    expect(withStringLocation.birthData?.location).toBe("Chicago, IL, United States");

    const withCoordLocation = parseUserProfileData({
      userId: "usr-loc-obj",
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        location: { latitude: 41.8781, longitude: -87.6298 },
      },
    });
    expect(withCoordLocation.birthData?.location).toEqual({
      latitude: 41.8781,
      longitude: -87.6298,
    });
  });
});
