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
import type { IgniteRecipeStatus } from "@/lib/api/parsers/igniteWireParser";
import {
  claimCosmicGenerationOperation,
  completeCosmicGenerationOperation,
  computeCosmicRequestFingerprint,
  releaseCosmicClaim,
  type ClaimOperationResult,
} from "@/lib/cooking/cosmicGenerationOperations";
import { attachRecipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { verifyAndRepairCosmicRecipe } from "@/lib/cooking/recipeVerificationGate";
import { executeQuery } from "@/lib/database";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { saveOnboardingRecipe } from "@/lib/recipes/onboardingCookbook";
import { getServiceUrl } from "@/lib/serviceUrls";
import { alchemize, type PlanetaryPosition } from "@/services/RealAlchemizeService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import type { BirthData } from "@/types/natalChart";
import { getAccuratePlanetaryPositions, isCurrentSkyDiurnal } from "@/utils/astrology/positions";
import { getDominantElementFromPositions } from "@/utils/astrology/signElement";
import { logger } from "@/utils/logger";
import { calculateAlchemicalFromPlanets } from "@/utils/planetaryAlchemyMapping";

const PROMPT = "A nourishing, restorative onboarding meal aligned with your alchemical constitution.";

/** Kept back from the generator's budget to count and store the recipe, and answer. */
export const GENERATOR_RESERVE_MS = 8_000;
/** Generations have taken 17-31 s, so none starts with less time for the agents than this. */
export const MIN_UPSTREAM_MS = 20_000;
/** The direct fallback is not started with less time than this. */
export const FALLBACK_MIN_MS = 25_000;
/** Kept back from the fallback's request to store and count its recipe. */
export const FALLBACK_RESERVE_MS = 3_000;
/**
 * The cookbook save, further attempts included, gives up this long after the
 * answer is due, which is still inside the route's time limit.
 */
const SAVE_GIVE_UP_AFTER_DEADLINE_MS = 3_000;

export interface OnboardingRecipe {
  status: IgniteRecipeStatus;
  recipe: Record<string, unknown> | null;
  message?: string;
}

export interface OnboardingRecipeInput {
  /** The ignition request, whose sign-in the generator checks again. */
  request: Request;
  userId: string;
  birthData: BirthData;
  /** `Date.now()` by which the route must answer. */
  deadline: number;
}

const PENDING: OnboardingRecipe = { status: "pending", recipe: null };
/** A generation ran and gave no recipe. */
const RETRY: OnboardingRecipe = { status: "retry", recipe: null };
/** Nothing was generated or looked up: an earlier generation may still be going. */
const UNCHECKED: OnboardingRecipe = { status: "unchecked", recipe: null };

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
      prompt: PROMPT,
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
  if (body.error === "operation_in_progress") return PENDING;
  if (body.error === "ledger_unavailable" || status === 429) return UNCHECKED;
  // 504: the agents were too slow, and may still be working on it.
  if (status === 504) return RETRY;
  if (typeof body.upstreamStatus === "number") {
    return status === 402 || status === 409 ? RETRY : "failed";
  }
  return status >= 500 ? "failed" : { status: "unavailable", recipe: null };
}

/**
 * The direct fallback skips the generator route, so its recipe passes the same
 * schema and culinary safety checks here before anyone sees it.
 */
function checkedFallbackRecipe(candidate: Record<string, unknown>): Record<string, unknown> | null {
  const parsed = cosmicRecipeSchema.safeParse(candidate);
  if (!parsed.success) {
    logger.warn("[ignite] Fallback recipe failed the schema check:", parsed.error.issues.slice(0, 5));
    return null;
  }
  const outcome = verifyAndRepairCosmicRecipe(parsed.data, { requestedDiet: "omnivore" });
  if (!outcome.valid) {
    logger.warn("[ignite] Fallback recipe failed the safety check:", outcome.blockingFindings);
    return null;
  }
  return { ...outcome.recipe };
}

/** The direct fallback bypasses the generator route, so it records the daily limit itself. */
async function countFallbackRecipe(userId: string): Promise<void> {
  try {
    await executeQuery(`
      INSERT INTO user_daily_limits (user_id, date, recipes_generated)
      VALUES ($1, CURRENT_DATE, 1)
      ON CONFLICT (user_id, date)
      DO UPDATE SET recipes_generated = user_daily_limits.recipes_generated + 1
    `, [userId]);
  } catch (err) {
    logger.warn("[ignite] Failed to update user_daily_limits:", err);
  }
}

/** A recipe straight from the agents service, free-tier models, checked. */
async function fetchFallbackRecipe(
  { userId, birthData }: OnboardingRecipeInput,
  timeoutMs: number,
): Promise<Record<string, unknown> | null> {
  const skyDate = new Date();
  const raw = getAccuratePlanetaryPositions(skyDate);
  const planetaryPositions: Record<string, PlanetaryPosition> = {};
  for (const [planet, pos] of Object.entries(raw)) {
    planetaryPositions[planet] = {
      sign: String(pos.sign).toLowerCase(),
      degree: Number(pos.degree) || 0,
      minute: 0,
      isRetrograde: Boolean(pos.isRetrograde),
      ...(typeof pos.exactLongitude === "number" ? { exactLongitude: pos.exactLongitude } : {}),
    };
  }
  const response = await fetch(`${getServiceUrl("planetaryAgentsApi")}/api/generate-recipe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: PROMPT,
      dominantElement: getDominantElementFromPositions(raw),
      birthData,
      dietPreference: "omnivore",
      alchemicalState: calculateAlchemicalFromPlanets(raw, isCurrentSkyDiurnal(skyDate)),
      thermodynamicProperties: alchemize(planetaryPositions).thermodynamicProperties,
      userId,
      tier: "free", // Strictly free-tier Groq/Gemini
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Planetary agents direct fallback failed with status ${response.status}`);
  const payload = await readJson(response, parseJsonRecord);
  return checkedFallbackRecipe(isJsonRecord(payload.recipe) ? payload.recipe : payload);
}

/** Takes the day's onboarding operation, so only one fallback runs at a time. */
async function claimOperation(userId: string, operationKey: string): Promise<ClaimOperationResult | null> {
  try {
    const requestFingerprint = computeCosmicRequestFingerprint({ prompt: PROMPT, diet: "omnivore" });
    return await claimCosmicGenerationOperation({ userId, operationKey, requestFingerprint });
  } catch (err) {
    logger.warn("[ignite] Could not claim the recipe operation:", err);
    return null;
  }
}

async function fallbackRecipe(input: OnboardingRecipeInput, operationKey: string): Promise<OnboardingRecipe> {
  if (input.deadline - Date.now() < FALLBACK_MIN_MS) return RETRY;
  const { userId } = input;
  const claim = await claimOperation(userId, operationKey);
  // Without the ledger nothing could replay or protect the day's recipe.
  if (!claim) return UNCHECKED;
  if (claim.outcome === "replayed" && claim.operation.responsePayload) {
    return { status: "ready", recipe: claim.operation.responsePayload };
  }
  if (claim.outcome !== "claimed") return PENDING;

  // Measured after the claim, which takes time of its own.
  const timeoutMs = input.deadline - Date.now() - FALLBACK_RESERVE_MS;
  const recipe =
    timeoutMs <= 0
      ? null
      : await fetchFallbackRecipe(input, timeoutMs).catch((err: unknown) => {
          logger.warn("[ignite] Direct fallback failed:", err);
          return null;
        });
  if (!recipe) {
    await releaseCosmicClaim(claim.operation, { errorMessage: "The onboarding fallback produced no recipe" });
    return RETRY;
  }
  // Stored before it is counted: a counted recipe must be findable.
  const stored = await completeCosmicGenerationOperation({
    userId,
    operationKey,
    recipeId: String(recipe.id),
    responsePayload: { success: true, ...recipe },
  });
  if (stored) await countFallbackRecipe(userId);
  return { status: "ready", recipe };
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
    return UNCHECKED;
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
  if (input.deadline - Date.now() < GENERATOR_RESERVE_MS + MIN_UPSTREAM_MS) return UNCHECKED;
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
  return recipe ?? PENDING;
}
