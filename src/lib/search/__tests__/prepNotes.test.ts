import { PREP_NOTE_LEADS, matchPrepNoteLead } from "../prepNotes";
import { keysForLine, type IngredientKeyResolver } from "../recipeIngredientIndex";

describe("prepNotes curated stoplist", () => {
  it("matches case-insensitively on whole lead words without catching 'fresh' or 'dried'", () => {
    expect(matchPrepNoteLead("minced")?.lead).toBe("minced");
    expect(matchPrepNoteLead("Freshly Ground")?.lead).toBe("freshly");
    expect(matchPrepNoteLead("  MARINATED in yogurt  ")?.lead).toBe("marinated");
    expect(matchPrepNoteLead("to taste")?.lead).toBe("to taste");

    expect(matchPrepNoteLead("fresh thyme")).toBeNull();
    expect(matchPrepNoteLead("dried oregano")).toBeNull();
    expect(matchPrepNoteLead("toasted sesame seeds")).toBeNull();
  });

  it("enforces unique lowercase leads and excludes 'fresh'/'dried' (Rulings 17 & 21)", () => {
    const leads = PREP_NOTE_LEADS.map((entry) => entry.lead);
    expect(new Set(leads).size).toBe(PREP_NOTE_LEADS.length);
    expect(leads).not.toContain("fresh");
    expect(leads).not.toContain("dried");
    for (const entry of PREP_NOTE_LEADS) {
      expect(entry.lead).toBe(entry.lead.trim().toLowerCase());
      expect(entry.basis.trim().length).toBeGreaterThan(10);
    }
  });

  it("blocks false ingredient leaks on all scope='ruling' trailing prep markers", () => {
    const stubMap: Record<string, string> = {
      chicken: "chicken",
      yogurt: "yogurt",
      tomatoes: "tomato",
      beef: "beef",
      garlic: "garlic",
      salt: "salt",
      lemon: "lemon",
      "sliced with garlic": "garlic",
      "crushed with salt": "salt",
      "to taste with lemon": "lemon",
      "marinated in yogurt": "yogurt",
    };
    const keyOf: IngredientKeyResolver = (text) => stubMap[text.toLowerCase()] ?? null;

    expect(keysForLine("chicken, marinated in yogurt", keyOf).keys).toEqual(["chicken"]);
    expect(keysForLine("tomatoes, peeled and seeded", keyOf).keys).toEqual(["tomato"]);
    expect(keysForLine("beef, sliced with garlic", keyOf).keys).toEqual(["beef"]);
    expect(keysForLine("garlic, crushed with salt", keyOf).keys).toEqual(["garlic"]);
    expect(keysForLine("salt, to taste with lemon", keyOf).keys).toEqual(["salt"]);
  });
});
