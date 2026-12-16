/**
 * @jest-environment node
 */

const mockGetUserByEmail = jest.fn();
const mockCreateUser = jest.fn();
const mockUpdateUserProfile = jest.fn();
const mockGetPlanetaryPositions = jest.fn();
const mockPushProfileChart = jest.fn();

jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    getUserByEmail: (...args: unknown[]): unknown => mockGetUserByEmail(...args),
    createUser: (...args: unknown[]): unknown => mockCreateUser(...args),
    updateUserProfile: (...args: unknown[]): unknown => mockUpdateUserProfile(...args),
  },
}));

jest.mock("@/services/astrologizeApi", () => ({
  getPlanetaryPositionsForDateTime: (...args: unknown[]): unknown =>
    mockGetPlanetaryPositions(...args),
}));

jest.mock("@/lib/agents/pushProfileChartToAgents", () => {
  const actual = jest.requireActual<typeof import("@/lib/agents/pushProfileChartToAgents")>(
    "@/lib/agents/pushProfileChartToAgents",
  );
  return {
    ...actual,
    pushProfileChartToAgents: (...args: unknown[]): unknown => mockPushProfileChart(...args),
  };
});

import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/internal/profile-sync/route";

const SYNC_SECRET = "test-profile-sync-secret-999";

function buildRawPositions(): Record<string, { sign: string; degree: number; exactLongitude: number }> {
  return {
    Sun: { sign: "cancer", degree: 23, exactLongitude: 113.1 },
    Moon: { sign: "aries", degree: 18, exactLongitude: 18.4 },
    Mercury: { sign: "leo", degree: 4, exactLongitude: 124.2 },
    Venus: { sign: "gemini", degree: 27, exactLongitude: 87.5 },
    Mars: { sign: "taurus", degree: 2, exactLongitude: 32.1 },
    Jupiter: { sign: "cancer", degree: 23, exactLongitude: 113.7 },
    Saturn: { sign: "capricorn", degree: 22, exactLongitude: 292.3 },
    Uranus: { sign: "capricorn", degree: 7, exactLongitude: 277.2 },
    Neptune: { sign: "capricorn", degree: 13, exactLongitude: 283.1 },
    Pluto: { sign: "scorpio", degree: 15, exactLongitude: 225.4 },
    Ascendant: { sign: "scorpio", degree: 10, exactLongitude: 220.0 },
  };
}

describe("/api/internal/profile-sync", () => {
  const origSyncSecret = process.env.ALCHM_KITCHEN_SYNC_SECRET;
  const origInternalSecret = process.env.INTERNAL_API_SECRET;
  const origFetch = global.fetch;

  beforeEach(() => {
    process.env.ALCHM_KITCHEN_SYNC_SECRET = SYNC_SECRET;
    delete process.env.INTERNAL_API_SECRET;
    mockGetUserByEmail.mockReset();
    mockCreateUser.mockReset();
    mockUpdateUserProfile.mockReset();
    mockGetPlanetaryPositions.mockReset();
    mockPushProfileChart.mockReset();
    global.fetch = jest.fn();
  });

  afterAll(() => {
    if (origSyncSecret === undefined) delete process.env.ALCHM_KITCHEN_SYNC_SECRET;
    else process.env.ALCHM_KITCHEN_SYNC_SECRET = origSyncSecret;
    if (origInternalSecret === undefined) delete process.env.INTERNAL_API_SECRET;
    else process.env.INTERNAL_API_SECRET = origInternalSecret;
    global.fetch = origFetch;
  });

  it("fails closed with 401 when secret is missing or invalid", async () => {
    delete process.env.ALCHM_KITCHEN_SYNC_SECRET;
    const reqNoConfig = new NextRequest(
      "http://localhost/api/internal/profile-sync?email=user@example.com",
      { headers: { "x-sync-secret": SYNC_SECRET } },
    );
    expect((await GET(reqNoConfig)).status).toBe(401);

    process.env.ALCHM_KITCHEN_SYNC_SECRET = SYNC_SECRET;
    const reqWrong = new NextRequest(
      "http://localhost/api/internal/profile-sync?email=user@example.com",
      { headers: { "x-sync-secret": "wrong-secret" } },
    );
    expect((await GET(reqWrong)).status).toBe(401);

    const postMissing = new NextRequest("http://localhost/api/internal/profile-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "user@example.com" }),
    });
    expect((await POST(postMissing)).status).toBe(401);
  });

  it("accepts X-Sync-Secret, X-Internal-Secret, and Authorization Bearer headers", async () => {
    mockGetUserByEmail.mockResolvedValue(null);

    const headersList: Array<Record<string, string>> = [
      { "x-sync-secret": SYNC_SECRET },
      { "x-internal-secret": SYNC_SECRET },
      { authorization: `Bearer ${SYNC_SECRET}` },
    ];

    for (const headers of headersList) {
      const req = new NextRequest(
        "http://localhost/api/internal/profile-sync?email=nobody@example.com",
        { headers },
      );
      const res = await GET(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json).toEqual({ ok: true, found: false, email: "nobody@example.com" });
    }
  });

  it("GET returns normalized birthData and birthInfo with location and utcInstant", async () => {
    mockGetUserByEmail.mockResolvedValueOnce({
      id: "usr-123",
      email: "chef@alchm.kitchen",
      profile: {
        name: "Chef Aria",
        birthData: {
          dateTime: "1990-07-15T14:30:00.000Z",
          latitude: 41.8781,
          longitude: -87.6298,
          timezone: "America/Chicago",
          location: "Chicago, IL, United States",
        },
      },
    });

    const req = new NextRequest(
      "http://localhost/api/internal/profile-sync?email=CHEF@ALCHM.KITCHEN",
      { headers: { "x-sync-secret": SYNC_SECRET } },
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body).toMatchObject({
      ok: true,
      found: true,
      email: "chef@alchm.kitchen",
      alchmKitchenUserId: "usr-123",
      name: "Chef Aria",
      birthInfo: {
        year: 1990,
        month: 6,
        day: 15,
        hour: 14,
        minute: 30,
        latitude: 41.8781,
        longitude: -87.6298,
        locationName: "Chicago, IL, United States",
        timezone: "America/Chicago",
      },
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        utcInstant: "1990-07-15T19:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        location: "Chicago, IL, United States",
        timezone: "America/Chicago",
      },
    });
  });

  it("POST computes natal chart, preserves location, updates DB, and never triggers outbound push", async () => {
    mockGetUserByEmail.mockResolvedValueOnce({
      id: "usr-123",
      email: "chef@alchm.kitchen",
      profile: {
        name: "Chef Aria",
        birthData: {
          dateTime: "1990-07-15T14:30:00.000Z",
          latitude: 41.8781,
          longitude: -87.6298,
          location: "Chicago, IL, United States",
        },
      },
    });
    mockGetPlanetaryPositions.mockResolvedValueOnce(buildRawPositions());
    mockUpdateUserProfile.mockResolvedValueOnce({
      id: "usr-123",
      email: "chef@alchm.kitchen",
      profile: { name: "Chef Aria" },
    });

    const req = new NextRequest("http://localhost/api/internal/profile-sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-sync-secret": SYNC_SECRET,
      },
      body: JSON.stringify({
        source: "planetary-agents",
        email: "chef@alchm.kitchen",
        birthData: {
          dateTime: "1990-07-15T14:30",
          latitude: 41.8781,
          longitude: -87.6298,
          location: "Unknown",
          timezone: "America/Chicago",
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.birthData).toMatchObject({
      dateTime: "1990-07-15T14:30:00.000Z",
      utcInstant: "1990-07-15T19:30:00.000Z",
      location: "Chicago, IL, United States",
      timezone: "America/Chicago",
    });

    expect(mockUpdateUserProfile).toHaveBeenCalledTimes(1);
    expect(mockPushProfileChart).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
