/**
 * @jest-environment node
 *
 * The Nominatim parsers, alone and through `geocodeLocation`, which reads only
 * as many rows as it consumes.
 */
import { geocodeLocation } from "@/services/geocodingService";
import { parseNominatimSearchBody, parseNominatimSearchRow } from "../nominatimWireParser";

const brooklyn = {
  place_id: 1,
  display_name: "Brooklyn, Kings County, New York, United States",
  lat: "40.6526006",
  lon: "-73.9497211",
  type: "borough",
  address: { borough: "Brooklyn", country: "United States" },
};

function answerWith(body: unknown): void {
  global.fetch = jest.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));
}

describe("Nominatim search parsing", () => {
  it("reads a producer row", () => {
    expect(parseNominatimSearchRow(brooklyn)).toStrictEqual({
      displayName: brooklyn.display_name,
      latitude: 40.6526006,
      longitude: -73.9497211,
      type: "borough",
      country: "United States",
    });
  });

  it("leaves type and country out when the row has none", () => {
    expect(parseNominatimSearchRow({ display_name: "X", lat: "1", lon: "2" })).toStrictEqual({
      displayName: "X",
      latitude: 1,
      longitude: 2,
    });
  });

  it("keeps an unreadable coordinate non-finite for the caller to refuse", () => {
    expect(parseNominatimSearchRow({ display_name: "X", lat: "north", lon: "1e999" })).toMatchObject({
      latitude: Number.NaN,
      longitude: Number.POSITIVE_INFINITY,
    });
  });

  it("never turns a null or missing coordinate into the (0, 0) pin", () => {
    const nothing: unknown = JSON.parse("null");
    const row = parseNominatimSearchRow({ display_name: "X", lat: nothing, lon: undefined });
    expect(row.latitude).toBeNaN();
    expect(row.longitude).toBeNaN();
  });

  it("reads a numeric coordinate and the leading number of a padded one", () => {
    expect(parseNominatimSearchRow({ display_name: "X", lat: 40.5, lon: "-73.9 W" })).toMatchObject({
      latitude: 40.5,
      longitude: -73.9,
    });
  });

  it("throws on a body or row the service cannot use", () => {
    expect(() => parseNominatimSearchBody(JSON.parse("null"))).toThrow(TypeError);
    expect(() => parseNominatimSearchBody({ error: "limit" })).toThrow(TypeError);
    expect(() => parseNominatimSearchRow({ lat: "1", lon: "2" })).toThrow(TypeError);
  });

  it("geocodes, deduplicates and keeps a row with no address", async () => {
    answerWith([brooklyn, brooklyn, { display_name: "Nowhere", lat: "0.5", lon: "0.5" }]);
    const results = await geocodeLocation("Brooklyn");
    expect(results.map((row) => row.displayName)).toEqual([brooklyn.display_name, "Nowhere"]);
    expect(results[0]).toMatchObject({ country: "United States", timezone: "America/New_York" });
    expect(results[1]).not.toHaveProperty("country");
  });

  it("fails the search when the body is not a list", async () => {
    answerWith({ error: "rate limited" });
    await expect(geocodeLocation("Brooklyn")).rejects.toThrow("Failed to geocode location");
  });
});
