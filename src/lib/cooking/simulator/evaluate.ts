/**
 * Single entry point that evaluates a `PanSimulationState` against a
 * `SimulatorCorpus` to produce the current stage, guided prompts, diverse dish
 * forks, ranked closest recipes, and live thermal/alchemical telemetry.
 *
 * @file src/lib/cooking/simulator/evaluate.ts
 */

import { determineSimulationStage, recommendNextIngredients } from "./recommender";
import { scoreRecipesForPan, selectDishForks } from "./scoring";
import { computePanTelemetry } from "./telemetry";
import type {
  PanSimulationEvaluation,
  PanSimulationState,
  SimulatorCorpus,
} from "./types";

export function evaluatePanSimulation(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
): PanSimulationEvaluation {
  const stageInfo = determineSimulationStage(corpus, state);
  const closestRecipes = scoreRecipesForPan(corpus, state);
  const prompts = recommendNextIngredients(corpus, state, closestRecipes);
  const forks = selectDishForks(corpus, state, closestRecipes, 6);
  const telemetry = computePanTelemetry(corpus, state);

  return {
    stage: stageInfo.stage,
    stageTitle: stageInfo.title,
    stageSubtitle: stageInfo.subtitle,
    prompts,
    forks,
    closestRecipes: closestRecipes.slice(0, 12),
    telemetry,
  };
}
