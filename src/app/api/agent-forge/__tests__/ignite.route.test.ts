/**
 * Unit tests for POST /api/agent-forge/ignite
 *
 * Guards the onboarding dual-write fix. The /onboarding page posts here, and
 * this route must persist onboarding through userDatabase.updateUserProfile()
 * — which writes the normalized user_profiles columns (onboarding_completed,
 * birth_data, natal_chart) that rowToUserWithProfile reads back into the
 * session JWT and that the admin onboarding funnel + /lab stats panels read. A
 * raw jsonb_set on the users.profile JSONB alone is invisible to all of them,
 * which previously made the funnel report 0% completion and left /lab showing
 * "AWAITING BACKEND" for onboarded users. These tests pin the contract so it
 * can't silently regress.
 */

// next/server stub so NextResponse.json works without a web Response in jsdom.
jest.mock("next/server", () => ({
  NextResponse: {
    json: jest.fn((body, init) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

jest.mock("@/lib/auth/auth", () => ({ auth: jest.fn() }));
// The recipe step has its own tests (igniteRecipe.test.ts, revealRecipe.test.tsx).
jest.mock("@/app/api/agent-forge/ignite/igniteRecipe", () => ({ onboardingRecipe: jest.fn() }));
jest.mock("@/lib/database", () => ({ executeQuery: jest.fn() }));
jest.mock("@/lib/serviceUrls", () => ({
  getServiceUrl: jest.fn(() => "https://api.agents.example"),
}));
jest.mock("@/services/geocodingService", () => ({
  geocodeLocationSingle: jest.fn(),
}));
jest.mock("@/services/natalChartService", () => ({
  calculateNatalChart: jest.fn(),
}));
jest.mock("@/services/RealAlchemizeService", () => ({
  alchemize: jest.fn(() => ({ thermodynamicProperties: {} })),
}));
jest.mock("@/utils/astrology/positions", () => ({
  getAccuratePlanetaryPositions: jest.fn(() => ({})),
}));
jest.mock("@/utils/astrology/signElement", () => ({
  getDominantElementFromPositions: jest.fn(() => "Fire"),
}));
jest.mock("@/utils/planetaryAlchemyMapping", () => ({
  calculateAlchemicalFromPlanets: jest.fn(() => ({})),
  // Pinned so the archetype does not depend on the test runner's timezone.
  isSectDiurnalForBirth: jest.fn(() => true),
}));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { updateUserProfile: jest.fn() },
}));

import { onboardingRecipe } from "@/app/api/agent-forge/ignite/igniteRecipe";
import { auth } from "@/lib/auth/auth";
import { executeQuery } from "@/lib/database";
import { geocodeLocationSingle } from "@/services/geocodingService";
import { calculateNatalChart } from "@/services/natalChartService";
import { userDatabase } from "@/services/userDatabaseService";
import { maxDuration, POST } from "../ignite/route";

const mockAuth = jest.mocked(auth);
const mockGeocode = jest.mocked(geocodeLocationSingle);
const mockCalcChart = jest.mocked(calculateNatalChart);
const mockExecuteQuery = jest.mocked(executeQuery);
const mockUpdateProfile = jest.mocked(userDatabase.updateUserProfile);
const mockRecipe = jest.mocked(onboardingRecipe);

// The recipe-gen fetch wraps its request in AbortSignal.timeout(); guard it so
// the test is robust across the jsdom/Node global surface.
if (!("timeout" in AbortSignal) || typeof Reflect.get(AbortSignal, "timeout") !== "function") {
  Reflect.set(AbortSignal, "timeout", () => new AbortController().signal);
}

// The two readings are deliberately inconsistent so the reserves the route
// persists reveal which one it used:
//   alchemicalProperties (correct) -> shares of 13.0 total -> 35 / 49 / 8 / 8
//   elementalBalance     (the bug) -> Fire/Water/Earth/Air -> 40 / 30 / 20 / 10
const MOCK_CHART = {
  // Raw planetary ESMS sums, the shape calculateNatalChart actually returns.
  alchemicalProperties: { Spirit: 4.5, Essence: 6.4, Matter: 1.1, Substance: 1.0 },
  elementalBalance: { Fire: 0.4, Water: 0.3, Earth: 0.2, Air: 0.1 },
  dominantElement: "Fire",
  planets: [],
};

const EXPECTED_RESERVES = [35, 49, 8, 8];
const ELEMENTAL_RESERVES = [40, 30, 20, 10];

const VALID_BODY = { dob: "1990-05-15T10:30:00.000Z", city: "New York" };

const EXPECTED_BIRTH_DATA = {
  dateTime: "1990-05-15T10:30:00.000Z",
  utcInstant: "1990-05-15T14:30:00.000Z",
  latitude: 40.7,
  longitude: -74,
  timezone: "America/New_York",
  timezoneBasis: "DERIVED_FROM_COORDINATES",
};

function makeRequest(body: unknown): Request {
  return new Request("https://alchm.kitchen/api/agent-forge/ignite", {
    method: "POST",
    headers: {
      cookie: "session=abc",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/agent-forge/ignite", () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    // `timezone`, not the retired `estimatedTimezone`. Note this mock was always
    // fictional under the old name: production's `estimatedTimezone` held
    // `Math.round(lon / 15)` rendered as `UTC±N` and could never have produced
    // "America/New_York". The field now genuinely carries an IANA name.
    mockGeocode.mockResolvedValue({
      latitude: 40.7,
      longitude: -74,
      timezone: "America/New_York",
    });
    mockCalcChart.mockResolvedValue(MOCK_CHART);
    mockExecuteQuery.mockResolvedValue({ rows: [] });
    mockUpdateProfile.mockResolvedValue({ id: "user-123" });

    mockRecipe.mockResolvedValue({ status: "ready", recipe: { title: "Onboarding Meal" } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("persists onboarding through updateUserProfile (onboardingComplete + chart + birthData)", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });

    const res = await POST(makeRequest(VALID_BODY));

    expect(res.status).toBe(200);
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateProfile).toHaveBeenCalledWith(
      "user-123",
      {
        birthData: EXPECTED_BIRTH_DATA,
        natalChart: MOCK_CHART,
        onboardingComplete: true,
      },
      "test@example.com",
    );
  });

  it("derives the reserves from planetary quantities, never from elemental balance", async () => {
    // Regression guard: the route used to compute spirit = elementalBalance.Fire
    // * 100 for all four, which planetaryAlchemyMapping.ts forbids — quantities
    // come from the planets, elements from the signs those planets occupy.
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });

    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(200);

    const constitutionWrite = mockExecuteQuery.mock.calls.find(
      ([sql]: [string]) => typeof sql === "string" && sql.includes("alchemical_constitutions"),
    );
    expect(constitutionWrite).toBeDefined();

    const [, params] = constitutionWrite as [string, unknown[]];
    expect(params.slice(1, 5)).toEqual(EXPECTED_RESERVES);
    expect(params.slice(1, 5)).not.toEqual(ELEMENTAL_RESERVES);
  });

  it("answers inside its 60 s limit and says what became of the recipe", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-123", email: "test@example.com" } });
    mockRecipe.mockResolvedValue({ status: "complimentary_used", recipe: null, message: "Used today." });
    const before = Date.now();

    const res = await POST(makeRequest(VALID_BODY));

    await expect(res.json()).resolves.toMatchObject({
      success: true,
      cosmicRecipe: null,
      recipeStatus: "complimentary_used",
      recipeMessage: "Used today.",
    });
    expect(maxDuration).toBe(60);
    const [input] = mockRecipe.mock.calls[0] ?? [];
    expect(input?.userId).toBe("user-123");
    expect((input?.deadline ?? 0) - before).toBeGreaterThan(50_000);
    expect((input?.deadline ?? Infinity) - before).toBeLessThan(maxDuration * 1000);
  });

  it("measures the deadline from the request's start, with a bounded chart request", async () => {
    // A clock the chart request moves, without fake timers.
    let now = Date.parse("2026-11-28T15:00:00.000Z");
    const started = now;
    jest.spyOn(Date, "now").mockImplementation(() => now);
    const timeouts = jest.spyOn(AbortSignal, "timeout");
    mockAuth.mockResolvedValue({ user: { id: "user-123", email: "test@example.com" } });
    mockCalcChart.mockImplementation(async () => {
      now += 14_000;
      return MOCK_CHART;
    });

    await POST(makeRequest(VALID_BODY));

    const [input] = mockRecipe.mock.calls[0] ?? [];
    expect(input?.deadline).toBe(started + 55_000);
    expect(timeouts).toHaveBeenCalledWith(15_000);
  });

  it("returns 401 and never writes the profile when the session has no user id", async () => {
    mockAuth.mockResolvedValue(null);

    const res = await POST(makeRequest(VALID_BODY));

    expect(res.status).toBe(401);
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("returns 400 when dob or city is missing", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });

    const res = await POST(makeRequest({ city: "New York" }));

    expect(res.status).toBe(400);
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("refuses a failed geocode instead of stamping the Fallback NY pin", async () => {
    // Regression guard. This route used to do:
    //   const latitude  = geocoded?.latitude  ?? 40.7498; // Fallback NY
    //   const longitude = geocoded?.longitude ?? -73.7976;
    //   const timezone  = geocoded?.estimatedTimezone ?? "UTC";
    // MEASURED 2026-08-04, 2 of the 8 human birth records in prod carry that pin
    // bit-for-bit — their birthplace was never geocoded, and nothing downstream
    // could tell, because a fabricated pin passes every finiteness check there is.
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });
    mockGeocode.mockResolvedValue(null);

    const res = await POST(makeRequest({ dob: "1990-05-15T10:30", city: "Nowhere-at-all" }));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ error: "geocode_failed" });
    expect(mockCalcChart).not.toHaveBeenCalled();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("still returns 200 and logs at error level when the profile write throws (non-blocking contract)", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });
    mockUpdateProfile.mockRejectedValue(new Error("DB down"));

    const res = await POST(makeRequest(VALID_BODY));

    // The constitution is already stored, so a profile-write failure must not
    // 500 the ignition — but it must surface in logs, not fail silently.
    expect(res.status).toBe(200);
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("profile persistence failed"),
      expect.any(Error),
    );
  });

  it("normalizes naive datetime-local input and uses client-supplied coordinates without re-geocoding", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });

    const res = await POST(
      makeRequest({
        dob: "1990-05-15T10:30",
        city: "New York, NY",
        latitude: 40.7128,
        longitude: -74.006,
        timezone: "UTC",
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockGeocode).not.toHaveBeenCalled();
    expect(mockCalcChart).toHaveBeenCalledWith(
      {
        dateTime: "1990-05-15T10:30:00.000Z",
        utcInstant: "1990-05-15T14:30:00.000Z",
        latitude: 40.7128,
        longitude: -74.006,
        timezone: "America/New_York",
        timezoneBasis: "DERIVED_FROM_COORDINATES",
      },
      // Its own request is bounded inside the route's time limit.
      { signal: expect.any(AbortSignal) },
    );
    expect(json).toMatchObject({
      success: true,
      birthData: {
        dateTime: "1990-05-15T10:30:00.000Z",
        utcInstant: "1990-05-15T14:30:00.000Z",
        timezone: "America/New_York",
      },
      natalChart: MOCK_CHART,
    });
  });

  it("refuses fabricated Fallback NY or (0, 0) pins even when supplied by the client", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-123", email: "test@example.com" },
    });

    const fallbackRes = await POST(
      makeRequest({
        dob: "1990-05-15T10:30",
        city: "New York",
        latitude: 40.7498,
        longitude: -73.7976,
      }),
    );
    expect(fallbackRes.status).toBe(422);
    expect(mockCalcChart).not.toHaveBeenCalled();

    const originRes = await POST(
      makeRequest({
        dob: "1990-05-15T10:30",
        city: "Zero",
        latitude: 0,
        longitude: 0,
      }),
    );
    expect(originRes.status).toBe(422);
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });
});
