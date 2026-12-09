/**
 * @jest-environment node
 */

import {
  computeUpgradedAgentReviewText,
  parseRefreshReviewArgs,
} from "../../refreshHistoricalAgentReviews";
import type { Recipe } from "../../../src/types/recipe";

describe("refreshHistoricalAgentReviews", () => {
  it("parses --dry-run, --apply, and --limit flags safely", () => {
    expect(parseRefreshReviewArgs([])).toEqual({ apply: false, limit: null });
    expect(parseRefreshReviewArgs(["--dry-run"])).toEqual({ apply: false, limit: null });
    expect(parseRefreshReviewArgs(["--apply", "--limit=25"])).toEqual({
      apply: true,
      limit: 25,
    });
  });

  it("upgrades legacy esoteric reviews and skips clean reviews", () => {
    const recipe: Recipe = {
      id: "rec-1",
      name: "Authentic Beef Bulgogi",
      cuisine: "Korean",
      ingredients: [
        { name: "beef ribeye or sirloin", amount: 500, unit: "g" },
        { name: "soy sauce", amount: 60, unit: "ml" },
        { name: "brown sugar or honey", amount: 30, unit: "g" },
      ],
      instructions: ["Sear the beef over high heat until caramelized."],
      elementalProperties: { Fire: 0.5, Water: 0.2, Earth: 0.2, Air: 0.1 },
    };

    const legacy =
      'From the perspective of Victorian English tradition, "Authentic Beef Bulgogi" brings together beef ribeye or sirloin, soy sauce, brown sugar or honey with Water-aligned clarity. In keeping with Charles Dickens\'s culinary ethos — Dickens used food as social commentary. His n... — this preparation sustains focus and vitality without excess.';

    const upgraded = computeUpgradedAgentReviewText({
      existingReview: legacy,
      recipeId: recipe.id,
      recipeName: recipe.name,
      agentSlug: "charles-dickens",
      agentName: "Charles Dickens",
      dominantElement: "Water",
      recipe,
    });

    expect(upgraded).not.toBeNull();
    expect(upgraded).toContain("Authentic Beef Bulgogi");
    expect(upgraded).toContain("beef ribeye");
    expect(upgraded).not.toContain("From the perspective of");

    const alreadyClean =
      '"Authentic Beef Bulgogi" fills the kitchen with warmth—spoon the soy sauce glaze over the seared beef ribeye.';
    expect(
      computeUpgradedAgentReviewText({
        existingReview: alreadyClean,
        recipeId: recipe.id,
        recipeName: recipe.name,
        agentSlug: "charles-dickens",
        agentName: "Charles Dickens",
        dominantElement: "Water",
        recipe,
      }),
    ).toBeNull();
  });
});
