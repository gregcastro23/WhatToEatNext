/**
 * @jest-environment node
 */

const mockGetDatabaseUserFromRequest = jest.fn();
const mockUpdateUserProfile = jest.fn();
const mockGetPlanetaryPositions = jest.fn();

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (...args: unknown[]): unknown =>
    mockGetDatabaseUserFromRequest(...args),
}));

jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    updateUserProfile: (...args: unknown[]): unknown => mockUpdateUserProfile(...args),
  },
}));

jest.mock("@/services/astrologizeApi", () => ({
  getPlanetaryPositionsForDateTime: (...args: unknown[]): unknown =>
    mockGetPlanetaryPositions(...args),
}));

import { NextRequest } from "next/server";
import { POST } from "@/app/api/user/profile/sync-agents/route";
import { pushProfileChartToAgents } from "@/lib/agents/pushProfileChartToAgents";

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

describe("POST /api/user/profile/sync-agents & pushProfileChartToAgents", () => {
  const origSyncSecret = process.env.ALCHM_KITCHEN_SYNC_SECRET;
  const origAgentsUrl = process.env.PLANETARY_AGENTS_URL;
  const origFetch = global.fetch;

  beforeEach(() => {
    process.env.ALCHM_KITCHEN_SYNC_SECRET = "sync-secret-abc";
    process.env.PLANETARY_AGENTS_URL = "https://agents.alchm.kitchen";
    mockGetDatabaseUserFromRequest.mockReset();
    mockUpdateUserProfile.mockReset();
    mockGetPlanetaryPositions.mockReset();
    global.fetch = jest.fn();
  });

  afterAll(() => {
    if (origSyncSecret === undefined) delete process.env.ALCHM_KITCHEN_SYNC_SECRET;
    else process.env.ALCHM_KITCHEN_SYNC_SECRET = origSyncSecret;
    if (origAgentsUrl === undefined) delete process.env.PLANETARY_AGENTS_URL;
    else process.env.PLANETARY_AGENTS_URL = origAgentsUrl;
    global.fetch = origFetch;
  });

  it("returns 401 when user is not authenticated", async () => {
    mockGetDatabaseUserFromRequest.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost/api/user/profile/sync-agents", {
      method: "POST",
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 404 when Planetary Agents reports no chart found", async () => {
    mockGetDatabaseUserFromRequest.mockResolvedValueOnce({
      id: "usr-1",
      email: "user@alchm.kitchen",
      profile: { name: "Alex" },
    });
    global.fetch = jest.fn(async () =>
      new Response(JSON.stringify({ ok: true, found: false }), { status: 200 }),
    );

    const req = new NextRequest("http://localhost/api/user/profile/sync-agents", {
      method: "POST",
    });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it("pulls chart from Planetary Agents, computes natal chart, and persists without echo push", async () => {
    mockGetDatabaseUserFromRequest.mockResolvedValueOnce({
      id: "usr-1",
      email: "user@alchm.kitchen",
      profile: { name: "Alex" },
    });
    global.fetch = jest.fn(async () =>
      new Response(
        JSON.stringify({
          ok: true,
          found: true,
          email: "user@alchm.kitchen",
          name: "Alex Updated",
          birthData: {
            dateTime: "1990-07-15T14:30",
            utcInstant: "1990-07-15T19:30:00.000Z",
            latitude: 41.8781,
            longitude: -87.6298,
            location: "Chicago, IL, United States",
            timezone: "America/Chicago",
          },
        }),
        { status: 200 },
      ),
    );
    mockGetPlanetaryPositions.mockResolvedValueOnce(buildRawPositions());
    mockUpdateUserProfile.mockResolvedValueOnce({
      id: "usr-1",
      email: "user@alchm.kitchen",
      profile: { name: "Alex Updated" },
    });

    const req = new NextRequest("http://localhost/api/user/profile/sync-agents", {
      method: "POST",
    });
    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.birthData).toMatchObject({
      dateTime: "1990-07-15T14:30:00.000Z",
      utcInstant: "1990-07-15T19:30:00.000Z",
      location: "Chicago, IL, United States",
      timezone: "America/Chicago",
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      "https://agents.alchm.kitchen/api/internal/profile-sync?email=user%40alchm.kitchen",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("pushProfileChartToAgents sends 0-based birthInfo.month and fails safely when secret is absent", async () => {
    const fetchMock = jest.fn(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    global.fetch = fetchMock;

    const result = await pushProfileChartToAgents({
      userId: "usr-1",
      email: "user@alchm.kitchen",
      name: "Alex",
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        location: "Chicago, IL, United States",
        timezone: "America/Chicago",
      },
    });
    expect(result).toEqual({ synced: true, status: 200 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const call = fetchMock.mock.calls[0];
    const requestInit = call?.[1];
    const rawBody = typeof requestInit?.body === "string" ? requestInit.body : "";
    const parsedBody = JSON.parse(rawBody);
    expect(parsedBody).toMatchObject({
      email: "user@alchm.kitchen",
      name: "Alex",
      birthInfo: {
        year: 1990,
        month: 6,
        day: 15,
        hour: 14,
        minute: 30,
        locationName: "Chicago, IL, United States",
        timezone: "America/Chicago",
      },
      birthData: {
        dateTime: "1990-07-15T14:30",
        utcInstant: "1990-07-15T19:30:00.000Z",
        location: "Chicago, IL, United States",
        timezone: "America/Chicago",
      },
    });

    delete process.env.ALCHM_KITCHEN_SYNC_SECRET;
    delete process.env.INTERNAL_API_SECRET;
    const unconfigured = await pushProfileChartToAgents({
      userId: "usr-1",
      email: "user@alchm.kitchen",
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
      },
    });
    expect(unconfigured).toEqual({ synced: false });
  });
});
