/**
 * What the ingredient explorer knows about the current moment.
 *
 * `/ingredients` is built ahead of time, so its HTML comes from another hour, and
 * often from another day and timezone. If the first browser render reads the clock
 * it draws a different list, and React throws the page away and starts again
 * (hydration error #418). So the moment starts out unknown, on the server and in
 * the browser alike, and both draw the same prebuilt order.
 */

import { useEffect, useMemo, useState } from "react";
import { calculatePlanetaryHoursInfluence } from "@/calculations/core/planetaryInfluences";
import type { AlchemicalState } from "@/hooks/useAlchemical";
import {
  buildMatchRationale,
  evaluateSeasonality,
  getCurrentCulinarySeason,
  getPlanetaryDayRuler,
  scoreIngredientForMoment,
  type MomentScoringContext,
  type ScoreableIngredient,
  type ScoredIngredientResult,
  type SeasonalEvaluation,
} from "@/lib/ingredients/recommendationScoring";

export interface ExplorerMoment {
  /** Null until the browser has read its own clock. */
  season: string | null;
  /** Null until the planets have arrived as well, so the list is re-ranked once, not twice. */
  sky: MomentScoringContext | null;
}

export interface MomentMatch {
  /** Sorts the list. It is a match with the live sky only once `matchLabel` shows a number. */
  score: number;
  matchLabel: string;
  dominant: ScoredIngredientResult["dominantElement"];
  rationale: string;
  seasonalEval: SeasonalEvaluation;
}

const UNKNOWN_MOMENT: ExplorerMoment = { season: null, sky: null };

/** An even sky on a fixed date. The date only seeds the small shuffle between close scores, so every machine agrees. */
const PREBUILT_ORDER: MomentScoringContext = {
  currentElementals: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
  date: new Date(0),
};

/** The moment of this visit: unknown for the first render, then the season, then the whole sky. */
export function useExplorerMoment(
  { planetaryPositions, isDaytime, isLoading }: Pick<AlchemicalState, "planetaryPositions" | "isDaytime" | "isLoading">,
  currentElementals: MomentScoringContext["currentElementals"],
): ExplorerMoment {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);

  return useMemo(() => {
    if (now === null) return UNKNOWN_MOMENT;
    const season = getCurrentCulinarySeason(now);
    if (isLoading) return { season, sky: null };
    const sunSign = (planetaryPositions.Sun ?? planetaryPositions.sun)?.sign;
    return {
      season,
      sky: {
        currentElementals,
        ...(typeof sunSign === "string" ? { zodiacSign: sunSign } : {}),
        planetaryPositions,
        isDaytime,
        hourRuler: calculatePlanetaryHoursInfluence(now).hourRuler,
        dayRuler: getPlanetaryDayRuler(now),
        date: now,
      },
    };
  }, [currentElementals, isDaytime, isLoading, now, planetaryPositions]);
}

/** Score one ingredient for the moment, or place it in the prebuilt order while the sky is unknown. */
export function matchForMoment(
  ingredient: Omit<ScoreableIngredient, "season">,
  { season, sky }: ExplorerMoment,
): MomentMatch {
  // An omitted season would make evaluateSeasonality() read the clock; an empty one matches nothing.
  const seasonalEval = evaluateSeasonality(ingredient.seasonality, season ?? "");
  if (sky === null) {
    const { score, dominantElement } = scoreIngredientForMoment(
      { ...ingredient, seasonality: undefined },
      PREBUILT_ORDER,
    );
    return {
      score,
      matchLabel: "…% match",
      dominant: dominantElement,
      rationale: `${dominantElement} balance`,
      seasonalEval,
    };
  }
  const scored = scoreIngredientForMoment(ingredient, sky);
  return {
    score: scored.score,
    matchLabel: `${Math.round(scored.score * 100)}% match`,
    dominant: scored.dominantElement,
    rationale: buildMatchRationale(scored, sky),
    seasonalEval,
  };
}
