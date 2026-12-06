/**
 * Onboarding's complimentary recipe in the user's cookbook
 * (`user_custom_recipes`), so it can be found after the reveal.
 *
 * A plain insert: quests, learning signals and rewards belong to recipes the
 * user chooses to save, through `POST /api/users/me/recipes/custom`.
 *
 * @file src/lib/recipes/onboardingCookbook.ts
 */

import { createHash } from "node:crypto";
import { storableJson } from "@/lib/cooking/cosmicStorable";
import { executeQuery } from "@/lib/database";
import { withTimeout } from "@/lib/performance/withTimeout";
import type { FirstRecipe } from "@/lib/validation/recipeResponseSchemas";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import { mapCosmicToStoreRecipe, type CosmicRecipe } from "@/utils/cosmicRecipeMapper";
import { logger } from "@/utils/logger";

/** What `/generated-recipe/[id]` sends on Like, so a Like updates this row instead of copying it. */
const SOURCE = "generator";
/**
 * Onboarding's `source_recipe_id` is this followed by the row's own id. A Like
 * keeps the value, so on any other row it names a different id.
 */
const MARKER = "onboarding-recipe:";
/** The wait before each further attempt at a failed save. */
const RETRY_WAITS_MS = [250, 1_000, 2_000];
/** The least time an attempt is given, and a further one needs to be made at all. */
const MIN_ATTEMPT_MS = 500;
/** How long a save may take for a caller that names no time. */
const DEFAULT_SAVE_MS = 5_000;

/**
 * A UUIDv5 of the user and the recipe itself: the same recipe always lands on
 * the same row, and nobody can work the id out from a user id and a date.
 */
function rowId(userId: string, recipe: CosmicRecipe): string {
  const hex = createHash("sha1")
    .update(Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex"))
    .update(JSON.stringify(["wten-onboarding-recipe", userId, recipe]))
    .digest("hex");
  const variant = ((Number.parseInt(hex.slice(16, 17), 16) & 3) | 8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** The stored payload: the fields also kept in columns, and the rest of the recipe. */
interface PagePayload {
  id: string;
  name: string;
  cuisine?: string;
  [field: string]: unknown;
}

/** The recipe in the shape `/generated-recipe/[id]` reads. */
function pagePayload(recipe: CosmicRecipe, id: string): PagePayload {
  const mapped = mapCosmicToStoreRecipe(recipe);
  return {
    ...mapped,
    id,
    // Keep non-plain written quantities (e.g. "1/2") verbatim on the recipe page.
    ingredients: mapped.ingredients.map((ingredient, index) => {
      const written = recipe.ingredients[index]?.quantity.trim();
      return written && !Number.isFinite(Number(written)) ? { ...ingredient, amount: written } : ingredient;
    }),
  };
}

/** `write`, failing if it has not settled within `ms`. */
async function settledWithin(write: Promise<unknown>, ms: number): Promise<void> {
  const unsettled = Symbol("unsettled");
  if ((await withTimeout<unknown>(write, ms, unsettled)) === unsettled) {
    throw new Error(`No answer within ${ms} ms`);
  }
}

/**
 * Runs a write that is safe to repeat, again after each short wait while it
 * fails. Nothing is started or waited for past `giveUpAt` (a `Date.now()`
 * value), except that the first attempt always gets `MIN_ATTEMPT_MS`. Throws the
 * last failure.
 */
async function withRetries(write: () => Promise<unknown>, giveUpAt: number): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await settledWithin(write(), Math.max(giveUpAt - Date.now(), MIN_ATTEMPT_MS));
      return;
    } catch (err) {
      const wait = RETRY_WAITS_MS[attempt];
      if (wait === undefined || Date.now() + wait + MIN_ATTEMPT_MS > giveUpAt) throw err;
      logger.warn("[onboarding-cookbook] Save failed, trying again:", err);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

/**
 * Saves the recipe once, however often it arrives, trying a failed insert again
 * until `giveUpAt`. Never throws: onboarding has already succeeded, so a failure
 * is logged.
 */
export async function saveOnboardingRecipe(
  userId: string,
  recipe: Record<string, unknown>,
  giveUpAt: number = Date.now() + DEFAULT_SAVE_MS,
): Promise<void> {
  try {
    // Cleaned as the generator's stored replay is, so both land on the same row.
    const parsed = cosmicRecipeSchema.parse(JSON.parse(storableJson(recipe)));
    const id = rowId(userId, parsed);
    const payload = pagePayload(parsed, `${MARKER}${id}`);
    const row = [id, userId, payload.name, payload.cuisine ?? null, SOURCE, payload.id, JSON.stringify(payload)];
    const insert = (): Promise<unknown> =>
      executeQuery(
        `INSERT INTO user_custom_recipes (id, user_id, name, cuisine, source, source_recipe_id, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        row,
      );
    await withRetries(insert, giveUpAt);
  } catch (err) {
    logger.error(`[onboarding-cookbook] Recipe not saved for user ${userId}:`, err);
  }
}

/**
 * The user's first onboarding recipe, or null when there is none. Only a row
 * onboarding wrote counts: its marker names its own id. Throws when it cannot be
 * read.
 */
export async function findFirstOnboardingRecipe(userId: string): Promise<FirstRecipe | null> {
  const result = await executeQuery<FirstRecipe>(
    `SELECT id, name, cuisine, payload->>'description' AS description
       FROM user_custom_recipes
      WHERE user_id = $1 AND source = $2 AND source_recipe_id = $3 || id::text
      ORDER BY created_at ASC
      LIMIT 1`,
    [userId, SOURCE, MARKER],
  );
  return result.rows[0] ?? null;
}
