/**
 * Direct Planetary Agents fallback for onboarding's complimentary recipe.
 *
 * Used only when the main recipe generator fails: claims the day's operation
 * and free-recipe slot, runs the same schema and culinary safety checks as the
 * generator route, and stores the recipe before counting it.
 *
 * @file src/app/api/agent-forge/ignite/igniteFallback.ts
 */

import { isJsonRecord, parseJsonRecord, readJson } from "@/lib/api/json";
import type { IgniteRecipeStatus } from "@/lib/api/parsers/igniteWireParser";
import {
  claimCosmicGenerationOperation,
  completeCosmicGenerationOperation,
  computeCosmicRequestFingerprint,
  releaseCosmicClaim,
  type ClaimOperationResult,
} from "@/lib/cooking/cosmicGenerationOperations";
import {
  claimFreeRecipe,
  countRecipe,
  releaseFreeRecipeSlot,
  type FreeRecipeClaim,
  type FreeRecipeSlot,
} from "@/lib/cooking/freeRecipeSlot";
import { verifyAndRepairCosmicRecipe } from "@/lib/cooking/recipeVerificationGate";
import { getServiceUrl } from "@/lib/serviceUrls";
import { alchemize, type PlanetaryPosition } from "@/services/RealAlchemizeService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import type { BirthData } from "@/types/natalChart";
import { getAccuratePlanetaryPositions, isCurrentSkyDiurnal } from "@/utils/astrology/positions";
import { getDominantElementFromPositions } from "@/utils/astrology/signElement";
import { logger } from "@/utils/logger";
import { calculateAlchemicalFromPlanets } from "@/utils/planetaryAlchemyMapping";

export const ONBOARDING_RECIPE_PROMPT =
  "A nourishing, restorative onboarding meal aligned with your alchemical constitution.";

/** The direct fallback is not started with less time than this. */
export const FALLBACK_MIN_MS = 25_000;
/** Kept back from the fallback's request to store and count its recipe. */
export const FALLBACK_RESERVE_MS = 3_000;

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

export const ONBOARDING_PENDING: OnboardingRecipe = { status: "pending", recipe: null };
/** A generation ran and gave no recipe. */
export const ONBOARDING_RETRY: OnboardingRecipe = { status: "retry", recipe: null };
/** Nothing was generated or looked up: an earlier generation may still be going. */
export const ONBOARDING_UNCHECKED: OnboardingRecipe = { status: "unchecked", recipe: null };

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
      prompt: ONBOARDING_RECIPE_PROMPT,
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
    const requestFingerprint = computeCosmicRequestFingerprint({
      prompt: ONBOARDING_RECIPE_PROMPT,
      diet: "omnivore",
    });
    return await claimCosmicGenerationOperation({ userId, operationKey, requestFingerprint });
  } catch (err) {
    logger.warn("[ignite] Could not claim the recipe operation:", err);
    return null;
  }
}

/** What onboarding answers when today's free recipe cannot be claimed. */
function withoutFreeRecipe({ kind }: Exclude<FreeRecipeClaim, { kind: "free" }>): OnboardingRecipe {
  if (kind === "busy") return ONBOARDING_PENDING;
  if (kind === "used") return { status: "complimentary_used", recipe: null };
  return ONBOARDING_UNCHECKED;
}

/** Stored before it is counted: a counted recipe must be findable. */
async function storeFallbackRecipe(
  operationKey: string,
  slot: FreeRecipeSlot | null,
  userId: string,
  recipe: Record<string, unknown>,
): Promise<void> {
  const stored = await completeCosmicGenerationOperation({
    userId,
    operationKey,
    recipeId: String(recipe.id),
    responsePayload: { success: true, ...recipe },
  });
  if (!stored) return releaseFreeRecipeSlot(slot);
  await countRecipe(userId, slot).catch((err: unknown) => {
    logger.warn("[ignite] Failed to update user_daily_limits:", err);
  });
}

export async function fallbackRecipe(
  input: OnboardingRecipeInput,
  operationKey: string,
): Promise<OnboardingRecipe> {
  if (input.deadline - Date.now() < FALLBACK_MIN_MS) return ONBOARDING_RETRY;
  const { userId } = input;
  const claim = await claimOperation(userId, operationKey);
  // Without the ledger nothing could replay or protect the day's recipe.
  if (!claim) return ONBOARDING_UNCHECKED;
  if (claim.outcome === "replayed" && claim.operation.responsePayload) {
    return { status: "ready", recipe: claim.operation.responsePayload };
  }
  if (claim.outcome !== "claimed") return ONBOARDING_PENDING;

  // The fallback skips the generator route, so it holds today's free recipe too.
  const daily = await claimFreeRecipe(userId, operationKey);
  if (daily.kind !== "free") {
    await releaseCosmicClaim(claim.operation, { errorMessage: "Today's free recipe is not available" });
    return withoutFreeRecipe(daily);
  }

  // Measured after the claims, which take time of its own.
  const timeoutMs = input.deadline - Date.now() - FALLBACK_RESERVE_MS;
  const recipe =
    timeoutMs <= 0
      ? null
      : await fetchFallbackRecipe(input, timeoutMs).catch((err: unknown) => {
          logger.warn("[ignite] Direct fallback failed:", err);
          return null;
        });
  if (!recipe) {
    await releaseFreeRecipeSlot(daily.slot);
    await releaseCosmicClaim(claim.operation, { errorMessage: "The onboarding fallback produced no recipe" });
    return ONBOARDING_RETRY;
  }
  await storeFallbackRecipe(operationKey, daily.slot, userId, recipe);
  return { status: "ready", recipe };
}
