jest.mock("server-only", () => ({}));

import { enrichIngredientCulinaryProfile } from "@/data/ingredients/culinaryEnrichment";
import { resolveDossierTarget } from "@/lib/ingredients/dossier";
import { getIngredientCatalog, catalogRecord } from "@/lib/ingredients/ingredientCatalog";
import { buildTemplateIndex, TEMPLATE_FIELDS, ownValue } from "@/lib/ingredients/cardFiller";
import { cardSections } from "@/lib/ingredients/cardSections";
import {
  formatIngredientDisplayName,
  isBoilerplateCoverageIngredient,
} from "@/lib/ingredients/coverageQuality";
import {
  buildMatchRationale,
  evaluateSeasonality,
  findCategoryDefinition,
  INGREDIENT_CATEGORIES,
  matchesCategoryFilter,
  rankRecommendableIngredients,
} from "@/lib/ingredients/recommendationScoring";
import { getSlimIngredients } from "@/lib/ingredients/slimIngredients";
import { IngredientService } from "@/services/IngredientService";
import { UnifiedIngredientService } from "@/services/UnifiedIngredientService";
import { inferCategory } from "@/utils/ingredientNormalization";

describe("Canonical ingredient catalogue taxonomy & culinary richness", () => {
  const service = IngredientService.getInstance();
  const allFlat = service.getAllIngredientsFlat();
  const recommendable = allFlat.filter((i) => !isBoilerplateCoverageIngredient(i));
  const byKeyOrName = (needle: string) =>
    allFlat.find(
      (i) =>
        i.name.toLowerCase() === needle.toLowerCase() ||
        i.name.toLowerCase().replace(/_/g, " ") === needle.toLowerCase(),
    );

  it("maps 100% of recommendable ingredients into the 14 canonical categories with zero orphans", () => {
    expect(recommendable.length).toBeGreaterThan(900);
    for (const ing of recommendable) {
      const matched = INGREDIENT_CATEGORIES.some((cat) =>
        matchesCategoryFilter(ing.category, cat.id),
      );
      expect(matched).toBe(true);
    }
  });

  it("keeps plant milks and coconut out of dairy, and non-beverages out of beverage", () => {
    const dairyNames = recommendable
      .filter((i) => matchesCategoryFilter(i.category, "dairy"))
      .map((i) => i.name.toLowerCase());
    for (const plantItem of ["oat milk", "almond milk", "cashew milk", "soy milk", "coconut milk", "coconut cream"]) {
      expect(dairyNames).not.toContain(plantItem);
    }

    const bevNames = recommendable
      .filter((i) => matchesCategoryFilter(i.category, "beverages"))
      .map((i) => i.name.toLowerCase());
    for (const misfit of ["white wine vinegar", "red wine vinaigrette", "baking soda", "water chestnuts", "turkey stock", "clam juice", "brown stock"]) {
      expect(bevNames).not.toContain(misfit);
    }
  });

  it("places culinary staples in their authentic categories", () => {
    expect(byKeyOrName("Onion")?.category).toBe("vegetable");
    expect(byKeyOrName("Garlic")?.category).toBe("vegetable");
    expect(byKeyOrName("Shallot")?.category).toBe("vegetable");
    expect(byKeyOrName("Scallion")?.category).toBe("vegetable");
    expect(byKeyOrName("water chestnuts")?.category).toBe("vegetable");
    expect(byKeyOrName("Lemongrass")?.category).toBe("culinary_herb");
    expect(byKeyOrName("Saffron")?.category).toBe("spice");
    expect(byKeyOrName("Anise")?.category).toBe("spice");
    expect(byKeyOrName("Elderberry")?.category).toBe("fruit");
    expect(byKeyOrName("pork sausage")?.category).toBe("protein");
    expect(byKeyOrName("Chickpeas (Garbanzo Beans)")?.category).toBe("protein");
    expect(byKeyOrName("dried chickpeas")?.category).toBe("protein");
    expect(byKeyOrName("Chia Seeds")?.category).toBe("nut_seed");
    expect(byKeyOrName("kuzu")?.category).toBe("grain");
    expect(byKeyOrName("arrowroot powder")?.category).toBe("grain");
    expect(byKeyOrName("peanuts")?.category).toBe("nut_seed");
    expect(byKeyOrName("tahini")?.category).toBe("nut_seed");
    expect(byKeyOrName("almond butter")?.category).toBe("nut_seed");
    expect(byKeyOrName("Kosher Salt")?.category).toBe("seasoning");
    expect(byKeyOrName("Himalayan Salt")?.category).toBe("seasoning");
    expect(byKeyOrName("chicken stock")?.category).toBe("seasoning");
    expect(byKeyOrName("maple syrup")?.category).toBe("sweetener");
    expect(byKeyOrName("cocoa powder")?.category).toBe("sweetener");
    expect(byKeyOrName("matcha")?.category).toBe("beverage");
  });

  it("excludes generic recipe tokens, equipment, and prepared dishes from recommendable pool", () => {
    const recNames = new Set(recommendable.map((i) => i.name.toLowerCase()));
    for (const excluded of [
      "oil",
      "neutral oil",
      "ice",
      "shaved ice",
      "crushed ice",
      "cedar plank",
      "red food coloring",
      "char siu bao",
      "spring rolls",
      "stale crusty bread ideally saltless tuscan bread",
    ]) {
      expect(recNames.has(excluded)).toBe(false);
    }
  });

  it("replaces copy-pasted wrong descriptions and achieves 100% rich culinary sections across all 1,002 catalog cards", () => {
    const slim = getSlimIngredients();
    const slimByName = (needle: string) =>
      slim.find((i) => i.name.toLowerCase() === needle.toLowerCase());
    expect(slimByName("oat milk")?.description).not.toMatch(/lactating dairy cattle/i);
    expect(slimByName("coconut milk")?.description).not.toMatch(/lactating dairy cattle/i);
    expect(slimByName("rice flour")?.description).not.toMatch(/Triticum aestivum/i);
    expect(slimByName("clam juice")?.description).not.toMatch(/snap shut when tapped/i);

    const catalog = getIngredientCatalog();
    const records = catalog.entries.map((entry) =>
      enrichIngredientCulinaryProfile(entry.key, catalogRecord(entry)),
    );
    const templates = buildTemplateIndex(records);

    for (const field of [
      "culinaryProfile.cookingMethods",
      "culinaryProfile.preparationTips",
      "culinaryProfile.flavorProfile",
      "pairingRecommendations",
    ] as const) {
      expect(TEMPLATE_FIELDS).toContain(field);
      const nonFillerCount = records.filter((r) => ownValue(r, field, templates) !== undefined).length;
      expect(nonFillerCount).toBe(records.length);
    }

    const sparseCards = records.filter((r) => cardSections(r, templates).length <= 2);
    expect(sparseCards).toHaveLength(0);

    // Every enriched catalog card must carry a distinct description
    const descriptions = records
      .map((r) => (typeof r.description === "string" ? r.description.trim() : ""))
      .filter(Boolean);
    expect(descriptions.length).toBe(records.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("includes unified-only staples in getSlimIngredients() and keeps inferCategory parity", () => {
    const slimNames = new Set(getSlimIngredients().map((i) => i.name.toLowerCase()));
    expect(slimNames.size).toBeGreaterThan(940);
    for (const staple of ["chicken egg", "black beans", "lentils", "greek yogurt", "blue cheese"]) {
      expect(slimNames.has(staple)).toBe(true);
    }

    expect(inferCategory("Mustard Oil")).toBe("oil");
    expect(inferCategory("Tea Seed Oil")).toBe("oil");
    expect(inferCategory("Mustard Seeds")).toBe("spice");
    expect(inferCategory("Fennel Seeds")).toBe("spice");
    expect(inferCategory("Lemon Verbena")).toBe("culinary_herb");
    expect(inferCategory("Cherry Tomatoes")).toBe("vegetable");
    expect(inferCategory("Sweet Potato Noodles")).toBe("grain");
    expect(inferCategory("Red Bean Paste")).toBe("sweetener");
    expect(inferCategory("Red Wine Vinaigrette")).toBe("seasoning");
    expect(inferCategory("Vanilla Extract")).toBe("misc");
    expect(inferCategory("Butter")).toBe("dairy");
  });

  it("formats display names cleanly across snake_case, unicode escapes, and split apostrophes", () => {
    expect(formatIngredientDisplayName("rice_vinegar")).toBe("Rice Vinegar");
    expect(formatIngredientDisplayName("ni u00e7oise olives")).toBe("Niçoise Olives");
    expect(formatIngredientDisplayName("b u00e9chamel sauce")).toBe("Béchamel Sauce");
    expect(formatIngredientDisplayName("bird s eye chilies")).toBe("Bird's Eye Chilies");
    expect(formatIngredientDisplayName("tvorog farmer s cheese")).toBe("Tvorog (Farmer's Cheese)");
  });
});

describe("Recommender calibration, seasonal honesty & MMR diversity", () => {
  const service = IngredientService.getInstance();
  const unifiedSvc = UnifiedIngredientService.getInstance();
  const allFlat = service.getAllIngredientsFlat();

  it("marks only genuine 1–3 season harvest items as Peak In Season, never year-round pantry staples", () => {
    expect(evaluateSeasonality(["spring", "summer"], "summer").isPeakInSeason).toBe(true);
    expect(evaluateSeasonality(["spring", "summer"], "winter").isPeakInSeason).toBe(false);
    expect(evaluateSeasonality(["all"], "summer").isPeakInSeason).toBe(false);
    expect(evaluateSeasonality(["spring", "summer", "fall", "winter"], "autumn").isPeakInSeason).toBe(false);
  });

  it("enforces strict cross-category diversity in top-6 recommendations and high variety across moments", () => {
    const skyMoments = [
      { el: { Fire: 0.48, Water: 0.14, Earth: 0.2, Air: 0.18 }, sign: "aries", hour: "Mars", day: true, month: 3 },
      { el: { Fire: 0.12, Water: 0.5, Earth: 0.22, Air: 0.16 }, sign: "cancer", hour: "Moon", day: false, month: 6 },
      { el: { Fire: 0.16, Water: 0.18, Earth: 0.48, Air: 0.18 }, sign: "taurus", hour: "Venus", day: false, month: 9 },
      { el: { Fire: 0.2, Water: 0.15, Earth: 0.17, Air: 0.48 }, sign: "gemini", hour: "Mercury", day: true, month: 5 },
      { el: { Fire: 0.38, Water: 0.28, Earth: 0.16, Air: 0.18 }, sign: "leo", hour: "Sun", day: true, month: 7 },
      { el: { Fire: 0.14, Water: 0.36, Earth: 0.36, Air: 0.14 }, sign: "capricorn", hour: "Saturn", day: false, month: 0 },
    ];

    const distinctNames = new Set<string>();
    for (const m of skyMoments) {
      const top6 = rankRecommendableIngredients(
        allFlat,
        {
          currentElementals: m.el,
          zodiacSign: m.sign,
          hourRuler: m.hour,
          isDaytime: m.day,
          date: new Date(Date.UTC(2026, m.month, 15, m.day ? 13 : 2, 0, 0)),
        },
        { limit: 6 },
      );
      expect(top6).toHaveLength(6);
      const catIds = new Set(top6.map((i) => findCategoryDefinition(i.category).id));
      expect(catIds.size).toBe(6);
      top6.forEach((i) => distinctNames.add(i.name));
    }

    // Across 6 distinct moments (36 slots), at least 22 distinct ingredients surface
    expect(distinctNames.size).toBeGreaterThanOrEqual(22);
  });

  it("prevents near-duplicate ingredient families from crowding single-category top slots", () => {
    const oilCandidates = allFlat.filter((i) => matchesCategoryFilter(i.category, "oils"));
    const topOils = rankRecommendableIngredients(
      oilCandidates,
      {
        currentElementals: { Fire: 0.45, Water: 0.15, Earth: 0.2, Air: 0.2 },
        zodiacSign: "leo",
        hourRuler: "Sun",
        isDaytime: true,
      },
      { selectedCategory: "oils", limit: 5 },
    );
    const mustardCount = topOils.filter((o) => o.name.toLowerCase().includes("mustard")).length;
    expect(mustardCount).toBeLessThanOrEqual(1);
  });

  it("returns diverse, non-empty results from both IngredientService and UnifiedIngredientService", () => {
    const state = { Fire: 0.42, Water: 0.18, Earth: 0.22, Air: 0.18 };
    const svcRecs = service.getRecommendedIngredients(state, { limit: 8 });
    const uisRecs = unifiedSvc.getRecommendedIngredients(state, { limit: 8 });
    expect(svcRecs).toHaveLength(8);
    expect(uisRecs).toHaveLength(8);

    // Substring false-positive regression guard ("allspice" must never match "ice")
    expect(service.getIngredientByName("allspice")?.name.toLowerCase()).toBe("allspice");
    expect(service.getIngredientByName("boiled eggs")?.name.toLowerCase()).toContain("egg");
    expect(service.getIngredientsByCategory("vegetables").length).toBeGreaterThan(80);
  });

  it("builds concise match rationale strings for transit alignment and seasonal harvest", () => {
    const rationale = buildMatchRationale(
      {
        dominantElement: "Fire",
        isInSeason: true,
        breakdown: {
          elemental: 0.9,
          thermodynamic: 0.8,
          kinetic: 0.75,
          seasonal: 1.0,
          astrological: 0.72,
          lunar: 0.65,
          diurnal: 0.88,
        },
      },
      {
        currentElementals: { Fire: 0.5, Water: 0.15, Earth: 0.2, Air: 0.15 },
        hourRuler: "Mars",
        zodiacSign: "aries",
        isDaytime: true,
        date: new Date(Date.UTC(2026, 9, 15)),
      },
    );
    expect(rationale).toBe("Fire transit · Mars hour · Peak autumn");

    const balancedYearRound = buildMatchRationale(
      {
        dominantElement: "Water",
        isInSeason: false,
        breakdown: {
          elemental: 0.7,
          thermodynamic: 0.68,
          kinetic: 0.6,
          seasonal: 0.7,
          astrological: 0.45,
          lunar: 0.55,
          diurnal: 0.85,
        },
      },
      {
        currentElementals: { Fire: 0.5, Water: 0.15, Earth: 0.2, Air: 0.15 },
        isDaytime: false,
      },
    );
    expect(balancedYearRound).toBe("Water balance · Evening warmth");
  });

  it("attaches valid dossier slugs to every slim ingredient returned by getSlimIngredients()", () => {
    const slim = getSlimIngredients();
    expect(slim.length).toBeGreaterThan(800);
    for (const item of slim) {
      expect(typeof item.slug).toBe("string");
      expect(item.slug!.length).toBeGreaterThan(0);
      expect(resolveDossierTarget(item.slug!).kind).not.toBe("missing");
    }
  });
});
