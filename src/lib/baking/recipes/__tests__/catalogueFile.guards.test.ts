import { parseCatalogueFile, type CatalogueFile } from "../catalogueFile";

const VALID_CATALOGUE: CatalogueFile = {
  source: "test-generator",
  servedRecipes: 3,
  notBaked: 1,
  sources: [
    {
      id: "focaccia-1",
      name: "Focaccia",
      cuisine: "Italian",
      category: "flatbread",
      servings: 6,
      cookMinutes: 25,
      lines: [
        { name: "Bread flour", amount: 500, unit: "g", notes: null, optional: false },
        { name: "Water", amount: 375, unit: "g", notes: "warm", optional: false },
      ],
      steps: ["Mix dough.", "Bake at 230C."],
    },
  ],
  skipped: [
    {
      id: "roasted-pears",
      name: "Roasted Pears",
      reason: "no-structure-line",
      structureShare: null,
    },
  ],
};

describe("baking catalogueFile pure parser guards", () => {
  it("parses a valid catalogue file round-trip", () => {
    expect(parseCatalogueFile(JSON.parse(JSON.stringify(VALID_CATALOGUE)))).toEqual(
      VALID_CATALOGUE,
    );
  });

  it("throws on JSON null, arrays, non-finite 1e999, unknown categories, and malformed nested fields", () => {
    expect(() => parseCatalogueFile(JSON.parse("null"))).toThrow();
    expect(() => parseCatalogueFile([])).toThrow();
    expect(() =>
      parseCatalogueFile({ ...VALID_CATALOGUE, servedRecipes: 1e999 }),
    ).toThrow();
    expect(() =>
      parseCatalogueFile({
        ...VALID_CATALOGUE,
        sources: [{ ...VALID_CATALOGUE.sources[0], cookMinutes: Number.NaN }],
      }),
    ).toThrow();
    expect(() =>
      parseCatalogueFile({
        ...VALID_CATALOGUE,
        sources: [{ ...VALID_CATALOGUE.sources[0], steps: [42] }],
      }),
    ).toThrow();
    expect(() =>
      parseCatalogueFile({
        ...VALID_CATALOGUE,
        sources: [
          {
            ...VALID_CATALOGUE.sources[0],
            lines: [{ name: "Flour", amount: 1e999, unit: "g", notes: null, optional: false }],
          },
        ],
      }),
    ).toThrow();
    expect(() =>
      parseCatalogueFile({
        ...VALID_CATALOGUE,
        skipped: [{ id: "x", name: "X", reason: "unknown", structureShare: null }],
      }),
    ).toThrow();
  });
});
