import { parseAmazonSearchBatchResponse } from "../amazonSearchWireParser";

const LIVE_RESULT = {
  ingredient: "Basmati Rice",
  normalized: "basmati rice",
  amazonOptimizedSearchString: "organic basmati rice",
  amazonCategoryNode: "Pantry Staples",
  primaryBrandSelected: "365 by Whole Foods Market",
  chakraAlignment: "Root/Red",
  alternateBrands: ["Lundberg"],
  asin: "B000123456",
  searchUrl: "https://www.amazon.com/s?k=organic+basmati+rice",
  title: "365 Organic Basmati Rice",
  detailPageUrl: "https://www.amazon.com/dp/B000123456",
  imageUrl: "https://m.media-amazon.com/images/I/example.jpg",
  price: 6.49,
  inStock: true,
  source: "amazon_creators_api",
  matchConfidence: "medium",
};

const FALLBACK_RESULT = {
  ingredient: "Saffron",
  normalized: "saffron",
  amazonOptimizedSearchString: "spanish saffron threads",
  amazonCategoryNode: "Pantry Staples",
  primaryBrandSelected: "Whole Foods Market",
  chakraAlignment: "Crown/White",
  alternateBrands: ["Frontier Co-op"],
  asin: null,
  searchUrl: "https://www.amazon.com/s?k=spanish+saffron+threads",
  source: "no_live_catalog_credentials",
  matchConfidence: "low",
};

describe("amazonSearchWireParser guards", () => {
  it("rejects null, primitives, arrays, and missing results", () => {
    expect(() => parseAmazonSearchBatchResponse(JSON.parse("null"))).toThrow();
    expect(() => parseAmazonSearchBatchResponse([])).toThrow();
    expect(() => parseAmazonSearchBatchResponse("bad")).toThrow();
    expect(() => parseAmazonSearchBatchResponse({})).toThrow();
    expect(() => parseAmazonSearchBatchResponse({ results: null })).toThrow();
  });

  it("accepts an empty results array", () => {
    expect(parseAmazonSearchBatchResponse({ results: [] })).toEqual({ results: [] });
  });

  it("parses real live and unconfigured producer shapes and omits non-finite prices", () => {
    const parsed = parseAmazonSearchBatchResponse({
      results: [
        LIVE_RESULT,
        { ...FALLBACK_RESULT, price: Number.POSITIVE_INFINITY, rateLimited: false },
      ],
      configured: { paapi: false, creators: true },
    });

    expect(parsed.results).toHaveLength(2);
    expect(parsed.results[0]).toEqual(LIVE_RESULT);
    expect(parsed.results[1]).toEqual({
      ...FALLBACK_RESULT,
      rateLimited: false,
    });
    expect("price" in (parsed.results[1] ?? {})).toBe(false);
  });

  it("keeps valid rows in partial responses and throws when all rows are malformed", () => {
    const partial = parseAmazonSearchBatchResponse({
      results: [{ ingredient: 42 }, FALLBACK_RESULT],
    });
    expect(partial.results).toEqual([FALLBACK_RESULT]);

    expect(() =>
      parseAmazonSearchBatchResponse({
        results: [
          { ...FALLBACK_RESULT, source: "unknown_source" },
          { ...LIVE_RESULT, ingredient: "" },
        ],
      }),
    ).toThrow("All Amazon search rows were malformed");
  });
});
