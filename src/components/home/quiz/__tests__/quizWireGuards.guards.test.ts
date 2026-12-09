import { parseSession, rulesFromLegacyDraft } from "../engine/persistence";
import { quizSkySchema } from "../quizContext";
import { quizCatalogSchema } from "@/lib/quiz/catalogContract";

describe("homepage quiz pure wire & storage guards", () => {
  it("guards quizSkySchema against JSON null, non-finite 1e999, and negative balances", () => {
    expect(quizSkySchema.safeParse(JSON.parse("null")).success).toBe(false);
    expect(
      quizSkySchema.safeParse({
        success: true,
        quantities: { Spirit: 1e999, Essence: 1, Matter: 1, Substance: 1 },
        circuit: { elementalBalance: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 } },
      }).success,
    ).toBe(false);
    expect(
      quizSkySchema.safeParse({
        success: true,
        quantities: { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 },
        circuit: { elementalBalance: { Fire: -0.1, Water: 0.25, Earth: 0.25, Air: 0.25 } },
      }).success,
    ).toBe(false);
    expect(
      quizSkySchema.safeParse({
        success: true,
        quantities: { Spirit: 1.2, Essence: 0.8, Matter: 0.5, Substance: 0.3 },
        circuit: { elementalBalance: { Fire: 0.4, Water: 0.2, Earth: 0.2, Air: 0.2 } },
        degraded: { reasons: ["fallback"] },
      }).success,
    ).toBe(true);
  });

  it("guards parseSession and rulesFromLegacyDraft against malformed JSON and non-finite fields", () => {
    expect(parseSession("null")).toBeNull();
    expect(parseSession("{not-json")).toBeNull();
    expect(
      parseSession(
        JSON.stringify({
          version: 3,
          phase: "asking",
          target: 8,
          seed: 1.5, // non-integer seed
          rules: { diet: null, allergens: [] },
          asked: [],
          answers: {},
          cursor: 0,
          summary: null,
        }),
      ),
    ).toBeNull();
    expect(rulesFromLegacyDraft("null")).toBeNull();
    expect(
      rulesFromLegacyDraft(
        JSON.stringify({ answers: { diet: ["vegan"], allergens: ["gluten", "unknown"] } }),
      ),
    ).toEqual({ diet: "vegan", allergens: ["gluten"] });
  });

  it("guards quizCatalogSchema against JSON null, wrong feature vector length, and 1e999", () => {
    expect(() => quizCatalogSchema.parse(JSON.parse("null"))).toThrow();
    expect(
      quizCatalogSchema.safeParse({
        success: true,
        version: 1,
        generatedFrom: "test",
        dishes: [
          {
            id: "d1",
            n: "Dish",
            c: "Italian",
            fam: "mediterranean",
            e: "🍝",
            b: "Blurb",
            co: ["dinner"],
            se: ["winter"],
            m: 30,
            sv: 4,
            d: [],
            a: [],
            g: [],
            f: new Array(16).fill(1e999),
            el: [0.25, 0.25, 0.25, 0.25],
          },
        ],
      }).success,
    ).toBe(false);
  });
});
