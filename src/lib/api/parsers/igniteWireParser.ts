/**
 * Wire parser for a 2xx POST /api/agent-forge/ignite, read by `/onboarding`.
 *
 * Producer: `src/app/api/agent-forge/ignite/route.ts:371-386`.
 *   - `alchemical_constitution` is built literally there, every field present;
 *   - `birthData` is `enrichBirthDataWithInstant(...)` (:162) and `natalChart` is
 *     `calculateNatalChart(birthData)` (:170), both checked with the shared guards;
 *   - `cosmicRecipe` is `null` or whatever the generator answered (:279, :347), so
 *     it is not guaranteed to be a `Recipe`; see `isRenderableRecipe`.
 *
 * Objects that pass are returned as sent: unmodeled keys survive into the
 * `userProfile` localStorage entry. Never throws: the ignition already persisted.
 *
 * @file src/lib/api/parsers/igniteWireParser.ts
 */

import { isBirthData, isNatalChart } from "@/types/apiResponses";
import type { BirthData, NatalChart } from "@/types/natalChart";
import type { Recipe } from "@/types/recipe";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export interface AlchemicalConstitution {
  userId: string;
  spiritBalance: number;
  essenceBalance: number;
  matterBalance: number;
  substanceBalance: number;
  baseArchetype: string;
  lastTransitSync: string;
}

export interface IgniteResponse {
  success: boolean;
  message?: string;
  alchemical_constitution?: AlchemicalConstitution;
  cosmicRecipe?: Recipe;
  birthData?: BirthData;
  natalChart?: NatalChart;
}

function isAlchemicalConstitution(value: unknown): value is AlchemicalConstitution {
  return (
    isPlainObject(value) &&
    typeof value.userId === "string" &&
    readFiniteNumber(value.spiritBalance) !== undefined &&
    readFiniteNumber(value.essenceBalance) !== undefined &&
    readFiniteNumber(value.matterBalance) !== undefined &&
    readFiniteNumber(value.substanceBalance) !== undefined &&
    typeof value.baseArchetype === "string" &&
    typeof value.lastTransitSync === "string"
  );
}

/**
 * What `RecipeCard` reads unguarded: `elementalProperties` (it renders
 * `elements.Fire` and friends). Everything else it guards, so the rest of the
 * object is passed on as sent, as before. The generator's own shape
 * (`cosmicRecipeSchema`: `title`, `elementalBalance`) has no
 * `elementalProperties`; rendering it used to throw, so it now reads as no recipe.
 */
function isRenderableRecipe(value: unknown): value is Recipe {
  return isPlainObject(value) && isPlainObject(value.elementalProperties);
}

export function parseIgniteResponse(raw: unknown): IgniteResponse {
  if (!isPlainObject(raw)) return { success: false };
  const out: IgniteResponse = { success: raw.success === true };
  const message = readString(raw.message);
  if (message !== undefined) out.message = message;
  if (isAlchemicalConstitution(raw.alchemical_constitution)) {
    out.alchemical_constitution = raw.alchemical_constitution;
  }
  if (isRenderableRecipe(raw.cosmicRecipe)) out.cosmicRecipe = raw.cosmicRecipe;
  if (isBirthData(raw.birthData)) out.birthData = raw.birthData;
  if (isNatalChart(raw.natalChart)) out.natalChart = raw.natalChart;
  return out;
}
