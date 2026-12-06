/**
 * Onboarding's complimentary recipe.
 *
 * One generation at a time, inside the route's time limit. The generator runs in
 * this function (not over HTTP, so nothing keeps running unheard), gets the
 * time that is left, never spends tokens, and is keyed to the user and day:
 * submitting again returns the same recipe instead of making another. The direct
 * agents call is a fallback only after the generator has failed. Whatever recipe
 * arrives is saved to the user's cookbook, so it can be found later.
 *
 * @file src/app/api/agent-forge/ignite/igniteRecipe.ts
 */

import { NextRequest } from "next/server";
import { POST as generateCosmicRecipe } from "@/app/api/generate-cosmic-recipe/route";
import { isJsonRecord, parseJsonRecord, readJson } from "@/lib/api/json";
import { attachRecipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { saveOnboardingRecipe } from "@/lib/recipes/onboardingCookbook";
import { logger } from "@/utils/logger";
import {
  FALLBACK_MIN_MS,
  FALLBACK_RESERVE_MS,
  fallbackRecipe,
  ONBOARDING_PENDING,
  ONBOARDING_RECIPE_PROMPT,
  ONBOARDING_RETRY,
  ONBOARDING_UNCHECKED,
  type OnboardingRecipe,
  type OnboardingRecipeInput,
} from "./igniteFallback";

export { FALLBACK_MIN_MS, FALLBACK_RESERVE_MS, type OnboardingRecipe, type OnboardingRecipeInput };

/** Kept back from the generator's budget to count and store the recipe, and answer. */
export const GENERATOR_RESERVE_MS = 8_000;
/** Generations have taken 17-31 s, so none starts with less time for the agents than this. */
export const MIN_UPSTREAM_MS = 20_000;
/**
 * The cookbook save, further attempts included, gives up this long after the
 * answer is due, which is still inside the route's time limit.
 */
const SAVE_GIVE_UP_AFTER_DEADLINE_MS = 3_000;

/** One onboarding recipe per user per day. */
export function onboardingOperationKey(userId: string, now = new Date()): string {
  return `onboarding-recipe:${userId}:${now.toISOString().slice(0, 10)}`;
}

function generatorRequest({ request, birthData, deadline }: OnboardingRecipeInput, key: string): NextRequest {
  const headers = new Headers({ "Content-Type": "application/json" });
  for (const name of ["cookie", "host", "x-forwarded-for", "x-forwarded-host", "x-forwarded-proto"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const generation = new NextRequest(new URL("/api/generate-cosmic-recipe", request.url), {
    method: "POST",
    headers,
    body: JSON.stringify({
      birthData: {
        dateTime: birthData.dateTime,
        latitude: birthData.latitude,
        longitude: birthData.longitude,
      },
      prompt: ONBOARDING_RECIPE_PROMPT,
      idempotencyKey: key,
    }),
  });
  attachRecipeCallOptions(generation, {
    complimentaryOnly: true,
    upstreamBudgetMs: deadline - Date.now() - GENERATOR_RESERVE_MS,
  });
  return generation;
}

/** What the generator's answer means here, or "failed" when a fallback may be tried. */
async function readGeneratorAnswer(response: Response): Promise<OnboardingRecipe | "failed"> {
  const { status } = response;
  if (status === 200) {
    const payload = await readJson(response, parseJsonRecord);
    return { status: "ready", recipe: isJsonRecord(payload.recipe) ? payload.recipe : payload };
  }
  const body: Record<string, unknown> = await readJson(response, parseJsonRecord).catch(() => ({}));
  logger.warn(`[ignite] Recipe generator answered ${status}:`, body.error);
  return readRefusal(status, body);
}

/**
 * A non-200 answer. The generator's own verdicts are named by `error`; an answer
 * carrying `upstreamStatus` is the agents service failing, whatever its status.
 */
function readRefusal(status: number, body: Record<string, unknown>): OnboardingRecipe | "failed" {
  if (body.error === "complimentary_used") {
    const message = typeof body.message === "string" ? body.message : undefined;
    return { status: "complimentary_used", recipe: null, ...(message ? { message } : {}) };
  }
  if (body.error === "operation_in_progress" || body.error === "free_recipe_in_progress") {
    return ONBOARDING_PENDING;
  }
  if (body.error === "ledger_unavailable" || status === 429) return ONBOARDING_UNCHECKED;
  // 504: the agents were too slow, and may still be working on it.
  if (status === 504) return ONBOARDING_RETRY;
  if (typeof body.upstreamStatus === "number") {
    return status === 402 || status === 409 ? ONBOARDING_RETRY : "failed";
  }
  return status >= 500 ? "failed" : { status: "unavailable", recipe: null };
}

async function produceRecipe(input: OnboardingRecipeInput): Promise<OnboardingRecipe> {
  const operationKey = onboardingOperationKey(input.userId);
  try {
    const response = await generateCosmicRecipe(generatorRequest(input, operationKey));
    const answer = await readGeneratorAnswer(response);
    if (answer !== "failed") return answer;
  } catch (err) {
    logger.warn("[ignite] Recipe generator failed:", err);
  }
  try {
    return await fallbackRecipe(input, operationKey);
  } catch (err) {
    logger.warn("[ignite] Complimentary recipe failed:", err);
    return ONBOARDING_UNCHECKED;
  }
}

/** Saves the recipe to the user's cookbook, whenever it arrives. */
async function keepRecipe(
  { userId, deadline }: OnboardingRecipeInput,
  run: Promise<OnboardingRecipe>,
): Promise<void> {
  const { recipe } = await run;
  if (recipe) await saveOnboardingRecipe(userId, recipe, deadline + SAVE_GIVE_UP_AFTER_DEADLINE_MS);
}

/**
 * The onboarding recipe, or why there is none yet. Always answers by the
 * deadline and never throws: onboarding has already succeeded.
 */
export async function onboardingRecipe(input: OnboardingRecipeInput): Promise<OnboardingRecipe> {
  if (input.deadline - Date.now() < GENERATOR_RESERVE_MS + MIN_UPSTREAM_MS) return ONBOARDING_UNCHECKED;
  const run = produceRecipe(input);
  // Saved as soon as it arrives, without delaying this answer. `after()` keeps
  // the function alive for that and any further attempts, and for a slow
  // generation to finish.
  const kept = keepRecipe(input, run);
  runAfterResponse("onboarding recipe", () => kept);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), input.deadline - Date.now());
  });
  const recipe = await Promise.race([run, late]);
  clearTimeout(timer);
  return recipe ?? ONBOARDING_PENDING;
}
