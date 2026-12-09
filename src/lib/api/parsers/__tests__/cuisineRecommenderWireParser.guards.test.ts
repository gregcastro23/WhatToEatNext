/**
 * @jest-environment node
 *
 * Mutation-tested wire-parser guard suite for `parseCuisineOverhaulResponse`
 * and `parseQueueableRecipeResponse`.
 */

import { getCuisineOverhaulRecommendations } from "@/lib/cuisines/cuisineRecommendationService";
import type { CuisineOverhaulWireResponse } from "@/lib/cuisines/types";
import { parseCuisineOverhaulResponse } from "../cuisineRecommenderWireParser";
import {
  parseQueueableRecipeResponse,
  synthesizeFallbackQueueRecipe,
} from "../queueableRecipeWireParser";

function overTheWire(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

async function validProducer(): Promise<CuisineOverhaulWireResponse> {
  return getCuisineOverhaulRecommendations(new URLSearchParams("v=2"));
}

describe("parseCuisineOverhaulResponse wire guards", () => {
  it("parses real server producer payload cleanly", async () => {
    const real = await validProducer();
    const parsed = parseCuisineOverhaulResponse(overTheWire(real));
    expect(parsed.version).toBe(2);
    expect(parsed.scoredCuisines.length).toBe(15);
    expect(parsed.topRecipesCrossCuisine.length).toBeGreaterThan(0);
  });

  it.each([
    ["null", JSON.parse("null")],
    ["array", []],
    ["string", "hello"],
    ["number", 42],
    ["missing success", { version: 2 }],
    ["wrong version", { success: true, version: 1 }],
  ])("throws on malformed root payload (%s)", (_label, bad) => {
    expect(() => parseCuisineOverhaulResponse(bad)).toThrow(TypeError);
  });

  it("rejects non-finite 1e999 (serialized as null) and out-of-range scores", async () => {
    const real = await validProducer();
    const first = real.scoredCuisines[0];
    expect(first).toBeDefined();
    if (!first) return;

    const partial = parseCuisineOverhaulResponse(
      overTheWire({
        ...real,
        scoredCuisines: [{ ...first, overallScore: 105 }, ...real.scoredCuisines.slice(1)],
      }),
    );
    expect(partial.scoredCuisines.length).toBe(real.scoredCuisines.length - 1);

    // Non-finite 1e999 -> JSON null -> throws when sole row fails
    expect(() =>
      parseCuisineOverhaulResponse(
        overTheWire({
          ...real,
          scoredCuisines: [{ ...first, overallScore: 1e999 }],
        }),
      ),
    ).toThrow(TypeError);
  });

  it("throws if scoredCuisines arrived non-empty and 0 rows matched, with valid-row control", async () => {
    const real = await validProducer();
    expect(() =>
      parseCuisineOverhaulResponse(
        overTheWire({
          ...real,
          scoredCuisines: [{ id: "bad", tier: "Z" }],
        }),
      ),
    ).toThrow(TypeError);

    const control = parseCuisineOverhaulResponse(
      overTheWire({
        ...real,
        scoredCuisines: [{ id: "bad", tier: "Z" }, real.scoredCuisines[0]],
      }),
    );
    expect(control.scoredCuisines).toHaveLength(1);
  });

  it("forces sodiumMg to null whenever hasVerifiedSodium is false (mutant guard)", async () => {
    const real = await validProducer();
    const firstDish = real.topRecipesCrossCuisine[0];
    expect(firstDish).toBeDefined();
    if (!firstDish) return;

    const parsed = parseCuisineOverhaulResponse(
      overTheWire({
        ...real,
        topRecipesCrossCuisine: [
          {
            ...firstDish,
            nutrition: {
              ...firstDish.nutrition,
              hasVerifiedSodium: false,
              sodiumMg: 0,
            },
          },
        ],
      }),
    );
    expect(parsed.topRecipesCrossCuisine[0]?.nutrition.hasVerifiedSodium).toBe(false);
    expect(parsed.topRecipesCrossCuisine[0]?.nutrition.sodiumMg).toBeNull();
  });

  it("retains safe imageUrl paths and silently strips unsafe or non-string schemes", async () => {
    const real = await validProducer();
    const firstDish = real.topRecipesCrossCuisine[0];
    expect(firstDish).toBeDefined();
    if (!firstDish) return;

    const safe = parseCuisineOverhaulResponse(
      overTheWire({
        ...real,
        topRecipesCrossCuisine: [
          { ...firstDish, imageUrl: "/api/assets/recipes/abc.webp" },
          { ...firstDish, id: "dish-2", imageUrl: "javascript:alert(1)" },
          { ...firstDish, id: "dish-3", imageUrl: "//evil.example/x.webp" },
          { ...firstDish, id: "dish-4", imageUrl: "/api/assets/../secret.webp" },
        ],
      }),
    );
    expect(safe.topRecipesCrossCuisine[0]?.imageUrl).toBe("/api/assets/recipes/abc.webp");
    expect(safe.topRecipesCrossCuisine[1]?.imageUrl).toBeUndefined();
    expect(safe.topRecipesCrossCuisine[2]?.imageUrl).toBeUndefined();
    expect(safe.topRecipesCrossCuisine[3]?.imageUrl).toBeUndefined();
  });
});

describe("parseQueueableRecipeResponse wire guards", () => {
  it("returns null on malformed payloads and parses valid recipe objects", () => {
    expect(parseQueueableRecipeResponse(JSON.parse("null"))).toBeNull();
    expect(parseQueueableRecipeResponse({ success: false })).toBeNull();
    expect(
      parseQueueableRecipeResponse({
        success: true,
        recipe: { id: "r1", name: "Soup", ingredients: [], instructions: [] },
      }),
    ).toBeNull();

    const valid = parseQueueableRecipeResponse(
      overTheWire({
        success: true,
        recipe: {
          id: "r1",
          name: "Miso Soup",
          cuisine: "Japanese",
          ingredients: [{ name: "tofu", amount: 100, unit: "g" }],
          instructions: ["Simmer dashi and stir in miso."],
          elementalProperties: { Fire: 0.2, Water: 0.5, Earth: 0.2, Air: 0.1 },
        },
      }),
    );
    expect(valid?.name).toBe("Miso Soup");
    expect(valid?.ingredients).toHaveLength(1);
  });

  it("synthesizes a schema-valid fallback Recipe from ScoredCuisineRecipeWire", async () => {
    const real = await validProducer();
    const first = real.topRecipesCrossCuisine[0];
    expect(first).toBeDefined();
    if (!first) return;
    const synth = synthesizeFallbackQueueRecipe(first);
    expect(synth.id).toBe(first.id);
    expect(synth.name).toBe(first.name);
    expect(synth.ingredients.length).toBeGreaterThan(0);
  });
});
