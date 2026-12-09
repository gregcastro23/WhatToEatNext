import { parseRecommendedIngredientsResponse } from "../recommendedIngredientsWireParser";

const VALID_ITEM = {
  id: "saffron",
  name: "Saffron",
  category: "spice",
  elemental_affinity: "fire" as const,
  planet: "Sun",
  hue: 42,
  match_score: 0.9125,
  thermo: { spirit: 0.8, essence: 0.4, matter: 0.2, substance: 0.3 },
  image_url: "ingredients/saffron.webp",
};

describe("recommendedIngredientsWireParser", () => {
  it("rejects JSON null, primitives, empty arrays, non-finite 1e999, and all-malformed rows", () => {
    expect(() => parseRecommendedIngredientsResponse(JSON.parse("null"))).toThrow();
    expect(() => parseRecommendedIngredientsResponse("invalid")).toThrow();
    expect(() =>
      parseRecommendedIngredientsResponse({
        generated_at: "2026-12-09T12:00:00.000Z",
        hour_ruler: "Sun",
        ingredients: [],
      }),
    ).toThrow();
    expect(() =>
      parseRecommendedIngredientsResponse({
        generated_at: "2026-12-09T12:00:00.000Z",
        hour_ruler: "Sun",
        ingredients: [{ ...VALID_ITEM, match_score: 1e999 }],
      }),
    ).toThrow();
    expect(() =>
      parseRecommendedIngredientsResponse({
        generated_at: "2026-12-09T12:00:00.000Z",
        hour_ruler: "Sun",
        ingredients: [
          { ...VALID_ITEM, hue: 400 },
          { ...VALID_ITEM, elemental_affinity: "aether" },
          { ...VALID_ITEM, thermo: { ...VALID_ITEM.thermo, spirit: -0.1 } },
        ],
      }),
    ).toThrow("All recommended ingredient rows were malformed");
  });

  it("parses valid producer payloads and filters isolated malformed items", () => {
    const payload = {
      generated_at: "2026-12-09T12:00:00.000Z",
      hour_ruler: "Sun",
      ingredients: [
        VALID_ITEM,
        { id: "", name: "Broken" },
        {
          id: "basil",
          name: "Basil",
          category: "herb",
          elemental_affinity: "air",
          planet: "Mercury",
          hue: 120,
          match_score: 0.78,
          thermo: { spirit: 0.5, essence: 0.6, matter: 0.2, substance: 0.4 },
        },
      ],
    };
    const res = parseRecommendedIngredientsResponse(payload);
    expect(res.hour_ruler).toBe("Sun");
    expect(res.ingredients).toHaveLength(2);
    expect(res.ingredients[0]).toEqual(VALID_ITEM);
    expect(res.ingredients[1]?.id).toBe("basil");
    expect(res.ingredients[1]?.image_url).toBeUndefined();
  });
});
