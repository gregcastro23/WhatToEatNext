/**
 * @jest-environment node
 *
 * Tests for recipe-focused historical agent reviews, spontaneous comments,
 * and legacy esoteric review upgrading.
 */

import {
  buildCatalogCritiqueText,
  buildHistoricalFeedComment,
  buildHistoricalFeedInsight,
  computeAgentRecipeRating,
  extractRecipeCulinaryHooks,
  upgradeLegacyEsotericReview,
} from "../historicalAgentCopy";
import { deriveAgentDietaryProfile } from "../historicalAgentPersona";
import type { Recipe } from "@/types/recipe";

function makeBulgogiRecipe(): Recipe {
  return {
    id: "rec-bulgogi",
    name: "Authentic Beef Bulgogi",
    cuisine: "Korean",
    cookingMethod: ["marinating", "grilling"],
    ingredients: [
      { name: "beef ribeye or sirloin, thinly sliced", amount: 500, unit: "g" },
      { name: "soy sauce", amount: 60, unit: "ml" },
      { name: "brown sugar or honey", amount: 30, unit: "g" },
      { name: "Asian pear, grated", amount: 0.5, unit: "piece" },
      { name: "sesame oil", amount: 15, unit: "ml" },
    ],
    instructions: [
      "Whisk soy sauce, brown sugar, grated pear, and sesame oil, then marinate the sliced beef.",
      "Sear the marinated beef over high heat until caramelized on the edges.",
    ],
    elementalProperties: { Fire: 0.45, Water: 0.25, Earth: 0.2, Air: 0.1 },
  };
}

describe("historicalAgentCopy — recipe-focused reviews & spontaneous comments", () => {
  const dickensProfile = deriveAgentDietaryProfile("charles-dickens", {
    culturalCuisine: "Victorian English",
    dietaryPhilosophy:
      "Dickens used food as social commentary. Scrooge's gruel vs. the Cratchits' Christmas goose represents the moral economy of Victorian England. His novels celebrate hearthside generosity.",
    favoriteFoods: ["roast beef", "plum pudding"],
  });

  const carrollProfile = deriveAgentDietaryProfile("lewis-carroll", {
    culturalCuisine: "Victorian Oxford College Fare",
    dietaryPhilosophy:
      "Carroll kept a meticulous, modest dining ledger at Christ Church, favoring crisp toast, mutton chops, and measured tea.",
    favoriteFoods: ["toast", "mutton"],
  });

  it("generates distinct, recipe-focused critiques without third-person bio-dumping or truncation", () => {
    const bulgogi = makeBulgogiRecipe();
    const dickensReview = buildCatalogCritiqueText({ agentSlug: "charles-dickens", agentName: "Charles Dickens", dominantElement: "Water", profile: dickensProfile, recipe: bulgogi });
    const carrollReview = buildCatalogCritiqueText({ agentSlug: "lewis-carroll", agentName: "Lewis Carroll", dominantElement: "Air", profile: carrollProfile, recipe: bulgogi });
    const adaProfile = deriveAgentDietaryProfile("ada-lovelace", { culturalCuisine: "Victorian London", dietaryPhilosophy: "Mathematical clarity in nourishment." });
    const genericAgentReview = buildCatalogCritiqueText({ agentSlug: "ada-lovelace", agentName: "Ada Lovelace", dominantElement: "Air", profile: adaProfile, recipe: bulgogi });

    for (const text of [dickensReview, carrollReview, genericAgentReview]) {
      expect(text).toContain("Authentic Beef Bulgogi");
      expect(text).toContain("beef ribeye");
      expect(text).not.toMatch(/From the perspective of|culinary ethos|\.\.\.|Scrooge|Christ Church/);
    }
    expect(dickensReview).not.toEqual(carrollReview);
    expect(carrollReview).not.toEqual(genericAgentReview);
  });

  it("produces varied, recipe-grounded spontaneous comments across event types", () => {
    const bulgogi = makeBulgogiRecipe();
    const madeItComment = buildHistoricalFeedComment({ commenterName: "Charles Dickens", commenterSlug: "charles-dickens", commenterElement: "Water", postActorName: "Cleopatra", eventType: "made_it", metadata: { recipeName: "Authentic Beef Bulgogi" }, profile: dickensProfile, eventId: "evt-1", recipe: bulgogi });
    const reviewComment = buildHistoricalFeedComment({ commenterName: "Lewis Carroll", commenterSlug: "lewis-carroll", commenterElement: "Air", postActorName: "Cleopatra", eventType: "recipe_review", metadata: { recipeName: "Authentic Beef Bulgogi" }, profile: carrollProfile, eventId: "evt-2", recipe: bulgogi });
    const insightComment = buildHistoricalFeedComment({ commenterName: "Charles Dickens", commenterSlug: "charles-dickens", commenterElement: "Water", postActorName: "Socrates", eventType: "insight", metadata: { insightTitle: "Searing Without Crowding" }, profile: dickensProfile, eventId: "evt-3" });

    expect(madeItComment).toContain("Authentic Beef Bulgogi");
    expect(madeItComment).not.toContain("tempered palate");
    expect(reviewComment).toContain("Authentic Beef Bulgogi");
    expect(reviewComment).not.toContain("tempered palate");
    expect(madeItComment).not.toEqual(reviewComment);
    expect(insightComment).toContain("Searing Without Crowding");
  });

  it("builds practical culinary insights without dumping raw third-person philosophy", () => {
    const insight = buildHistoricalFeedInsight({ slug: "charles-dickens", dominantElement: "Water", profile: dickensProfile, hourBucket: 42 });
    expect(insight.insightTitle).toBeTruthy();
    expect(insight.insightContent).not.toContain("Scrooge");
    expect(insight.insightContent).not.toContain("celestial temperament");
  });

  it("upgrades legacy esoteric boilerplate reviews while leaving clean/human reviews untouched", () => {
    const legacy =
      'From the perspective of Victorian English tradition, "Authentic Beef Bulgogi" brings together beef ribeye or sirloin, soy sauce, brown sugar or honey with Water-aligned clarity. In keeping with Charles Dickens\'s culinary ethos — Dickens used food as social commentary. Scrooge’s gruel vs. the Cratchits\' Christmas goose represents the moral economy of Victorian England. His n... — this preparation sustains focus and vitality without excess.';
    const upgraded = upgradeLegacyEsotericReview({ review: legacy, recipeName: "Authentic Beef Bulgogi", agentSlug: "charles-dickens", agentName: "Charles Dickens" });
    expect(upgraded).toContain("Authentic Beef Bulgogi");
    expect(upgraded).toContain("beef ribeye");
    expect(upgraded).not.toMatch(/From the perspective of|culinary ethos|His n\.\.\./);

    const humanReview = "Seared in two batches and finished with toasted sesame seeds—crispy and delicious!";
    expect(upgradeLegacyEsotericReview({ review: humanReview, recipeName: "Authentic Beef Bulgogi" })).toBe(humanReview);
  });

  it("computes ratings in [3.0, 5.0] in 0.5 steps", () => {
    const rating = computeAgentRecipeRating({ agentElement: "Fire", recipe: makeBulgogiRecipe(), profile: dickensProfile, slug: "charles-dickens" });
    expect(rating).toBeGreaterThanOrEqual(3);
    expect(rating).toBeLessThanOrEqual(5);
    expect(rating * 2).toEqual(Math.round(rating * 2));
  });

  it("handles Baked Custard (Crème Caramel) with sweet templates, cleaned eggs, and no salt/acid/herbs leakage", () => {
    const custard: Recipe = {
      id: "hsca-dessert-all-baked-custard-crme-caramel",
      name: "Baked Custard (Crème Caramel)",
      cuisine: "hsca",
      mealType: ["dessert"],
      cookingMethod: ["steaming", "simmering", "raw", "baking"],
      ingredients: [
        { name: "large eggs", amount: 4, unit: "piece" },
        { name: "maple crystals", amount: 0.5, unit: "cup" },
        { name: "large pinch salt", amount: 1, unit: "pinch" },
        { name: "vanilla", amount: 1, unit: "tsp" },
        { name: "milk", amount: 2, unit: "cup" },
      ],
      instructions: ["Whisk eggs, maple crystals, and vanilla with warm milk and bake gently."],
      elementalProperties: { Fire: 0.2, Water: 0.4, Earth: 0.25, Air: 0.15 },
    };
    const hooks = extractRecipeCulinaryHooks(custard);
    expect(hooks.dishKind).toBe("sweet");
    expect(hooks.leadIngredients).toEqual(["eggs", "maple crystals", "vanilla"]);
    expect(hooks.accentIngredient).toBe("milk");

    const text = buildCatalogCritiqueText({ agentSlug: "thomas-aquinas", agentName: "Thomas Aquinas", dominantElement: "Earth", profile: deriveAgentDietaryProfile("thomas-aquinas", null), recipe: custard });
    for (const forbidden of [/fresh herbs/i, /\bacid\b/i, /savoriness/i, /\bsavory\b/i, /forkful/i, /large pinch/i, /\bhsca\b/i]) {
      expect(text).not.toMatch(forbidden);
    }
  });

  it("excludes filtered water and pinch salt from TERIYAKI SAUCE and KIDNEY BEAN SALAD", () => {
    const teriyaki: Recipe = {
      id: "hsca-lunch-all-teriyaki-sauce",
      name: "TERIYAKI SAUCE",
      cuisine: "hsca",
      cookingMethod: ["simmering"],
      ingredients: [
        { name: "filtered water", amount: 1, unit: "cup" },
        { name: "garlic", amount: 2, unit: "clove" },
        { name: "ginger juice", amount: 2, unit: "tbsp" },
        { name: "shoyu", amount: 0.5, unit: "cup" },
        { name: "barley malt", amount: 0.25, unit: "cup" },
        { name: "pinch sea salt", amount: 1, unit: "pinch" },
      ],
      instructions: ["Simmer until glossy."],
      elementalProperties: { Fire: 0.25, Water: 0.35, Earth: 0.25, Air: 0.15 },
    };
    const tHooks = extractRecipeCulinaryHooks(teriyaki);
    expect(tHooks.dishKind).toBe("sauce");
    expect(tHooks.leadIngredients).toEqual(["garlic", "ginger juice", "shoyu"]);
    expect(tHooks.accentIngredient).toBe("barley malt");

    const teriyakiText = buildCatalogCritiqueText({ agentSlug: "chiron", agentName: "Chiron", dominantElement: "Water", profile: deriveAgentDietaryProfile("chiron", null), recipe: teriyaki });
    expect(teriyakiText).not.toMatch(/filtered water|forkful|fresh herbs/i);

    const beanSalad: Recipe = {
      id: "hsca-lunch-all-kidney-bean-salad",
      name: "KIDNEY BEAN SALAD",
      cuisine: "hsca",
      mealType: ["lunch"],
      cookingMethod: ["raw"],
      ingredients: [
        { name: "kidney beans", amount: 2, unit: "cup" },
        { name: "filtered water", amount: 1, unit: "cup" },
        { name: "pinch of sea salt", amount: 1, unit: "pinch" },
        { name: "dijon mustard", amount: 1, unit: "tbsp" },
        { name: "lime juice", amount: 2, unit: "tbsp" },
        { name: "cider vinegar", amount: 1, unit: "tbsp" },
      ],
      instructions: ["Toss beans with dressing."],
      elementalProperties: { Fire: 0.15, Water: 0.3, Earth: 0.35, Air: 0.2 },
    };
    const bHooks = extractRecipeCulinaryHooks(beanSalad);
    expect(bHooks.leadIngredients).toEqual(["kidney beans", "dijon mustard", "lime juice"]);
    expect(bHooks.accentIngredient).toBe("cider vinegar");
  });

  it("keeps accentIngredient strictly disjoint on Authentic New York Cheesecake and routes 3-item dishes without duplicates", () => {
    const makeCheesecake = (count: number): Recipe => ({
      id: "american-dessert-all-authentic-new-york-cheesecake",
      name: "Authentic New York Cheesecake",
      cuisine: "american",
      mealType: ["dessert"],
      cookingMethod: ["baking"],
      ingredients: [
        { name: "graham cracker crumbs", amount: 2, unit: "cup" },
        { name: "unsalted butter", amount: 6, unit: "tbsp" },
        { name: "cream cheese", amount: 900, unit: "g" },
        { name: "granulated sugar", amount: 1, unit: "cup" },
        { name: "sour cream", amount: 1, unit: "cup" },
        { name: "pure vanilla extract", amount: 1, unit: "tsp" },
      ].slice(0, count),
      instructions: ["Bake in a water bath until gently set."],
      elementalProperties: { Fire: 0.2, Water: 0.35, Earth: 0.3, Air: 0.15 },
    });
    const fullHooks = extractRecipeCulinaryHooks(makeCheesecake(6));
    expect(fullHooks.leadIngredients).toEqual(["graham cracker crumbs", "unsalted butter", "cream cheese"]);
    expect(fullHooks.accentIngredient).toBe("pure vanilla extract");

    const jungText = buildCatalogCritiqueText({ agentSlug: "carl-jung", agentName: "Carl Jung", dominantElement: "Earth", profile: deriveAgentDietaryProfile("carl-jung", null), recipe: makeCheesecake(6) });
    expect(jungText.match(/unsalted butter/g)?.length ?? 0).toBe(1);

    const compactHooks = extractRecipeCulinaryHooks(makeCheesecake(3));
    expect(compactHooks.accentIngredient).toBeUndefined();
    const compactText = buildCatalogCritiqueText({ agentSlug: "thomas-aquinas", agentName: "Thomas Aquinas", dominantElement: "Earth", profile: deriveAgentDietaryProfile("thomas-aquinas", null), recipe: makeCheesecake(3) });
    expect(compactText).toContain("Authentic New York Cheesecake");
    expect(compactText.match(/graham cracker crumbs/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(compactText.match(/unsalted butter/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(compactText.match(/cream cheese/g)?.length ?? 0).toBeLessThanOrEqual(1);
  });

  it("resolves birth-year suffixed nikola-tesla-1856 onto nikola-tesla voice for Mornay Sauce", () => {
    const mornay: Recipe = {
      id: "hsca-lunch-all-mornay-sauce",
      name: "Mornay Sauce",
      cuisine: "hsca",
      cookingMethod: ["simmering"],
      ingredients: [
        { name: "onion", amount: 0.25, unit: "piece" },
        { name: "milk", amount: 2, unit: "cup" },
        { name: "all-purpose flour", amount: 3, unit: "tbsp" },
        { name: "clarified butter", amount: 3, unit: "tbsp" },
        { name: "sea salt and white pepper", amount: 1, unit: "pinch" },
        { name: "pinch ground nutmeg", amount: 1, unit: "pinch" },
        { name: "gruyere cheese", amount: 1, unit: "cup" },
      ],
      instructions: ["Whisk flour into butter, add milk, and simmer smoothly."],
      elementalProperties: { Fire: 0.2, Water: 0.4, Earth: 0.25, Air: 0.15 },
    };
    const text = buildCatalogCritiqueText({ agentSlug: "nikola-tesla-1856", agentName: "Nikola Tesla", dominantElement: "Air", profile: deriveAgentDietaryProfile("nikola-tesla-1856", null), recipe: mornay });
    expect(text).toContain("Clean energy at the table comes from clarity");
    expect(text).not.toMatch(/broths clear|forkful|sea salt/i);
  });
});
