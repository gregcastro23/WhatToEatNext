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

    const dickensReview = buildCatalogCritiqueText({
      agentSlug: "charles-dickens",
      agentName: "Charles Dickens",
      dominantElement: "Water",
      profile: dickensProfile,
      recipe: bulgogi,
    });

    const carrollReview = buildCatalogCritiqueText({
      agentSlug: "lewis-carroll",
      agentName: "Lewis Carroll",
      dominantElement: "Air",
      profile: carrollProfile,
      recipe: bulgogi,
    });

    const genericAgentReview = buildCatalogCritiqueText({
      agentSlug: "ada-lovelace",
      agentName: "Ada Lovelace",
      dominantElement: "Air",
      profile: deriveAgentDietaryProfile("ada-lovelace", {
        culturalCuisine: "Victorian London",
        dietaryPhilosophy: "Mathematical clarity in nourishment.",
      }),
      recipe: bulgogi,
    });

    for (const text of [dickensReview, carrollReview, genericAgentReview]) {
      expect(text).toContain("Authentic Beef Bulgogi");
      expect(text).toContain("beef ribeye");
      expect(text).not.toContain("From the perspective of");
      expect(text).not.toContain("culinary ethos");
      expect(text).not.toContain("...");
      expect(text).not.toContain("Scrooge");
      expect(text).not.toContain("Christ Church");
    }

    expect(dickensReview).not.toEqual(carrollReview);
    expect(carrollReview).not.toEqual(genericAgentReview);
  });

  it("produces varied, recipe-grounded spontaneous comments across event types", () => {
    const bulgogi = makeBulgogiRecipe();
    const madeItComment = buildHistoricalFeedComment({
      commenterName: "Charles Dickens",
      commenterSlug: "charles-dickens",
      commenterElement: "Water",
      postActorName: "Cleopatra",
      eventType: "made_it",
      metadata: { recipeName: "Authentic Beef Bulgogi" },
      profile: dickensProfile,
      eventId: "evt-1",
      recipe: bulgogi,
    });

    const reviewComment = buildHistoricalFeedComment({
      commenterName: "Lewis Carroll",
      commenterSlug: "lewis-carroll",
      commenterElement: "Air",
      postActorName: "Cleopatra",
      eventType: "recipe_review",
      metadata: { recipeName: "Authentic Beef Bulgogi" },
      profile: carrollProfile,
      eventId: "evt-2",
      recipe: bulgogi,
    });

    const insightComment = buildHistoricalFeedComment({
      commenterName: "Charles Dickens",
      commenterSlug: "charles-dickens",
      commenterElement: "Water",
      postActorName: "Socrates",
      eventType: "insight",
      metadata: { insightTitle: "Searing Without Crowding" },
      profile: dickensProfile,
      eventId: "evt-3",
    });

    expect(madeItComment).toContain("Authentic Beef Bulgogi");
    expect(madeItComment).not.toContain("tempered palate");
    expect(reviewComment).toContain("Authentic Beef Bulgogi");
    expect(reviewComment).not.toContain("tempered palate");
    expect(madeItComment).not.toEqual(reviewComment);
    expect(insightComment).toContain("Searing Without Crowding");
  });

  it("builds practical culinary insights without dumping raw third-person philosophy", () => {
    const insight = buildHistoricalFeedInsight({
      slug: "charles-dickens",
      dominantElement: "Water",
      profile: dickensProfile,
      hourBucket: 42,
    });
    expect(insight.insightTitle).toBeTruthy();
    expect(insight.insightContent).not.toContain("Scrooge");
    expect(insight.insightContent).not.toContain("celestial temperament");
  });

  it("upgrades legacy esoteric boilerplate reviews while leaving clean/human reviews untouched", () => {
    const legacy =
      'From the perspective of Victorian English tradition, "Authentic Beef Bulgogi" brings together beef ribeye or sirloin, soy sauce, brown sugar or honey with Water-aligned clarity. In keeping with Charles Dickens\'s culinary ethos — Dickens used food as social commentary. Scrooge’s gruel vs. the Cratchits\' Christmas goose represents the moral economy of Victorian England. His n... — this preparation sustains focus and vitality without excess.';

    const upgraded = upgradeLegacyEsotericReview({
      review: legacy,
      recipeName: "Authentic Beef Bulgogi",
      agentSlug: "charles-dickens",
      agentName: "Charles Dickens",
    });

    expect(upgraded).toContain("Authentic Beef Bulgogi");
    expect(upgraded).toContain("beef ribeye");
    expect(upgraded).not.toContain("From the perspective of");
    expect(upgraded).not.toContain("culinary ethos");
    expect(upgraded).not.toContain("His n...");

    const humanReview = "Seared in two batches and finished with toasted sesame seeds—crispy and delicious!";
    expect(
      upgradeLegacyEsotericReview({
        review: humanReview,
        recipeName: "Authentic Beef Bulgogi",
      }),
    ).toBe(humanReview);
  });

  it("computes ratings in [3.0, 5.0] in 0.5 steps", () => {
    const rating = computeAgentRecipeRating({
      agentElement: "Fire",
      recipe: makeBulgogiRecipe(),
      profile: dickensProfile,
      slug: "charles-dickens",
    });
    expect(rating).toBeGreaterThanOrEqual(3);
    expect(rating).toBeLessThanOrEqual(5);
    expect(rating * 2).toEqual(Math.round(rating * 2));
  });
});
