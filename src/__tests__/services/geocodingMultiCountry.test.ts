/**
 * @jest-environment node
 */

jest.mock("@/lib/rateLimit", () => ({
  rateLimit: jest.fn(async () => ({ allowed: true })),
}));

import { NextRequest } from "next/server";
import { GET as geocodingHandler } from "@/app/api/geocoding/route";
import { geocodeLocation } from "@/services/geocodingService";

describe("Multi-country & multi-state geocoding timezones", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("attributes distinct canonical IANA timezones to multi-country Boston results", async () => {
    global.fetch = jest.fn(async () =>
      new Response(
        JSON.stringify([
          {
            display_name: "Boston, Suffolk County, Massachusetts, United States",
            lat: "42.3601",
            lon: "-71.0589",
            type: "city",
            address: {
              city: "Boston",
              state: "Massachusetts",
              country: "United States",
            },
          },
          {
            display_name: "Boston, Lincolnshire, England, United Kingdom",
            lat: "52.9789",
            lon: "-0.0266",
            type: "town",
            address: {
              town: "Boston",
              state: "England",
              country: "United Kingdom",
            },
          },
          {
            display_name: "New Boston, Bowie County, Texas, United States",
            lat: "33.4596",
            lon: "-94.4155",
            type: "city",
            address: {
              city: "New Boston",
              state: "Texas",
              country: "United States",
            },
          },
        ]),
        { status: 200 },
      ),
    );

    const results = await geocodeLocation("Boston");
    expect(results).toHaveLength(3);
    expect(results[0]).toMatchObject({
      country: "United States",
      state: "Massachusetts",
      timezone: "America/New_York",
    });
    expect(results[1]).toMatchObject({
      country: "United Kingdom",
      state: "England",
      timezone: "Europe/London",
    });
    expect(results[2]).toMatchObject({
      country: "United States",
      state: "Texas",
      timezone: "America/Chicago",
    });
  });

  it("does not collapse cities sharing a county name across different states", async () => {
    global.fetch = jest.fn(async () =>
      new Response(
        JSON.stringify([
          {
            display_name: "Springfield, Greene County, Missouri, United States",
            lat: "37.2090",
            lon: "-93.2923",
            type: "city",
            address: {
              city: "Springfield",
              state: "Missouri",
              country: "United States",
            },
          },
          {
            display_name: "Springfield, Greene County, Ohio, United States",
            lat: "39.9242",
            lon: "-83.8088",
            type: "city",
            address: {
              city: "Springfield",
              state: "Ohio",
              country: "United States",
            },
          },
        ]),
        { status: 200 },
      ),
    );

    const results = await geocodeLocation("Springfield");
    expect(results).toHaveLength(2);
    expect(results[0]?.timezone).toBe("America/Chicago");
    expect(results[1]?.timezone).toBe("America/New_York");
  });

  it("resolves canonical timezone via GET /api/geocoding?lat=...&lon=...", async () => {
    const req = new NextRequest("http://localhost:3000/api/geocoding?lat=41.8781&lon=-87.6298");
    const res = await geocodingHandler(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      timezone: "America/Chicago",
    });
  });

  it("returns 400 on GET /api/geocoding with out-of-range coordinates", async () => {
    const req = new NextRequest("http://localhost:3000/api/geocoding?lat=200&lon=0");
    const res = await geocodingHandler(req);
    expect(res.status).toBe(400);
  });
});
