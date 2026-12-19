/**
 * Memoized server-side loader for the Pan Simulator corpus.
 *
 * Called only from server components/routes so `src/data/cuisines/*` and
 * `allIngredients` never enter client JS bundles.
 *
 * @file src/lib/cooking/simulator/corpusServer.ts
 */

import { getServerRecipes } from "@/actions/recipes";
import { buildSimulatorCorpus } from "./corpusBuilder";
import type { SimulatorCorpus } from "./types";

let cachedRecipesRef: unknown = null;
let cachedCorpus: SimulatorCorpus | null = null;

export async function getSimulatorCorpus(): Promise<SimulatorCorpus> {
  const recipes = await getServerRecipes();
  if (cachedCorpus && cachedRecipesRef === recipes) {
    return cachedCorpus;
  }
  const built = buildSimulatorCorpus(recipes);
  cachedRecipesRef = recipes;
  cachedCorpus = built;
  return built;
}
