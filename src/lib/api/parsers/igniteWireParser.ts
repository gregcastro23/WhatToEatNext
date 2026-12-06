/**
 * Wire parser for a 2xx POST /api/agent-forge/ignite, read by `/onboarding`.
 *
 * Producer: `src/app/api/agent-forge/ignite/route.ts` (the response payload).
 *   - `alchemical_constitution` is built literally there, every field present;
 *   - `birthData` is `enrichBirthDataWithInstant(...)` and `natalChart` is
 *     `calculateNatalChart(birthData)`, both checked with the shared guards;
 *   - `cosmicRecipe` is `null`, the generator's answer, or a checked direct
 *     fallback recipe, in the generator's own shape; see `readCardRecipe`.
 *     `recipeStatus` says why there is none (`./igniteRecipe`).
 *
 * Other objects that pass are returned as sent: unmodeled keys survive into the
 * `userProfile` localStorage entry. Never throws: the ignition already persisted.
 *
 * @file src/lib/api/parsers/igniteWireParser.ts
 */

import { isBirthData, isNatalChart } from "@/types/apiResponses";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import type { BirthData, NatalChart } from "@/types/natalChart";
import type { Recipe } from "@/types/recipe";
import { mapCosmicToStoreRecipe } from "@/utils/cosmicRecipeMapper";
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

const RECIPE_STATUSES = [
  /** The recipe is in this answer. */
  "ready",
  /** Still being made; asking again later returns it. */
  "pending",
  /** Tried and not made; asking again tries again. */
  "retry",
  /** Not tried or not looked up this time, so an earlier answer may still hold. */
  "unchecked",
  /** Today's complimentary recipe was already used, and onboarding never charges. */
  "complimentary_used",
  "unavailable",
] as const;

export type IgniteRecipeStatus = (typeof RECIPE_STATUSES)[number];

export interface IgniteResponse {
  success: boolean;
  message?: string;
  alchemical_constitution?: AlchemicalConstitution;
  cosmicRecipe?: Recipe;
  /** `ready` only with a recipe; without one, why there is none. */
  recipeStatus?: IgniteRecipeStatus;
  recipeMessage?: string;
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

/** What `RecipeCard` reads unguarded: `elementalProperties` (`elements.Fire` etc). */
function isRenderableRecipe(value: unknown): value is Recipe {
  return isPlainObject(value) && isPlainObject(value.elementalProperties);
}

/**
 * The recipe for the card. Both producers, `/api/generate-cosmic-recipe` and the
 * planetary agents' `/api/generate-recipe`, answer in `cosmicRecipeSchema`
 * (`title`, `elementalBalance`), which is mapped to the card's `Recipe` the same
 * way the recipe generator page maps it. A recipe already in the card's shape is
 * passed on as sent; anything else reads as no recipe.
 */
function readCardRecipe(value: unknown): Recipe | undefined {
  const cosmic = cosmicRecipeSchema.safeParse(value);
  if (cosmic.success) return mapCosmicToStoreRecipe(cosmic.data);
  return isRenderableRecipe(value) ? value : undefined;
}

/** A recipe that cannot be shown is worth asking for again. */
function readRecipeStatus(value: unknown, recipe: Recipe | undefined): IgniteRecipeStatus {
  if (recipe) return "ready";
  const status = RECIPE_STATUSES.find((known) => known === value);
  return status && status !== "ready" ? status : "retry";
}

export function parseIgniteResponse(raw: unknown): IgniteResponse {
  if (!isPlainObject(raw)) return { success: false };
  const out: IgniteResponse = { success: raw.success === true };
  const message = readString(raw.message);
  if (message !== undefined) out.message = message;
  if (isAlchemicalConstitution(raw.alchemical_constitution)) {
    out.alchemical_constitution = raw.alchemical_constitution;
  }
  const cosmicRecipe = readCardRecipe(raw.cosmicRecipe);
  if (cosmicRecipe) out.cosmicRecipe = cosmicRecipe;
  if (out.success) out.recipeStatus = readRecipeStatus(raw.recipeStatus, cosmicRecipe);
  const recipeMessage = readString(raw.recipeMessage);
  if (recipeMessage !== undefined) out.recipeMessage = recipeMessage;
  if (isBirthData(raw.birthData)) out.birthData = raw.birthData;
  if (isNatalChart(raw.natalChart)) out.natalChart = raw.natalChart;
  return out;
}
