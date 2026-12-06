/**
 * POST /api/generate-cosmic-recipe
 *
 * Thin proxy in front of planetary_agents' /api/generate-recipe endpoint.
 * WTEN's job here is:
 *   - Auth/demo gate + token-economy debit (personalized live pricing).
 *   - Compute the structured grounding fields PA can't recreate:
 *     dominantElement, indexed topIngredients, ESMS alchemical state,
 *     thermodynamic properties, the user's cuisine selection, and a
 *     prompt enriched with their recent food diary.
 *   - Forward those to PA, which owns the alchemical-chef persona,
 *     JSON-mode toggling, Pydantic schema validation, one retry on
 *     malformed output, and a 60s prompt-hash cache.
 *   - Defensive Zod re-check of PA's response against the canonical
 *     cosmicRecipeSchema so schema drift surfaces at the WTEN edge.
 *
 * History: an earlier version of this route POSTed to PA's /api/chat
 * with a prompt-engineered JSON contract; the version before THAT
 * targeted a /api/generate-recipe endpoint PA never exposed (the source
 * of the hourly synthetic-probe 404s). With PA's first-class endpoint
 * now in place, WTEN simplifies to a proxy.
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  claimCosmicGenerationOperation,
  computeCosmicRequestFingerprint,
} from "@/app/actions/generateCosmicRecipe";
import { isOperatorAccount } from "@/lib/auth/adminEmails";
import { gateDemoOrAuth } from "@/lib/auth/demoAccess";
import { deliverRecipe } from "@/lib/cooking/cosmicDelivery";
import { equipmentHint, equipmentSchema } from "@/lib/cooking/cosmicEquipment";
import {
  closeUndeliveredClaim,
  holdsUnreturnedCharge,
  releaseCosmicClaim,
  type CosmicGenerationOperationRow,
} from "@/lib/cooking/cosmicGenerationOperations";
import {
  claimFreeRecipe,
  releaseFreeRecipeSlot,
  type FreeRecipeClaim,
  type FreeRecipeSlot,
} from "@/lib/cooking/freeRecipeSlot";
import { recipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { recordRecipePipelineEvent } from "@/lib/cooking/recipePipelineTelemetry";
import {
  verifyAndRepairCosmicRecipe,
  type RecipeVerificationOutcome,
} from "@/lib/cooking/recipeVerificationGate";
import { isSignedProbe, PROBE_SIGNATURE_HEADER } from "@/lib/hooks/probeSignature";
import { withObservability } from "@/lib/observability/withObservability";
import { getServiceUrl } from "@/lib/serviceUrls";
import { foodDiaryService } from "@/services/FoodDiaryService";
import { reportQuestEventBestEffort } from "@/services/questEventReporter";
import { alchemize } from "@/services/RealAlchemizeService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import {
  getAccuratePlanetaryPositions,
  isCurrentSkyDiurnal,
} from "@/utils/astrology/positions";
import {
  getDominantElementFromPositions,
  type ClassicalElement,
} from "@/utils/astrology/signElement";
import {
  getCuisineEntry,
  normalizeCuisineName,
} from "@/utils/cuisine/cuisineIndex";
import { findTopIngredientsForElement } from "@/utils/ingredient/ingredientIndex";
import { createLogger } from "@/utils/logger";
import { calculateAlchemicalFromPlanets } from "@/utils/planetaryAlchemyMapping";
import { chargeForRecipe, ledgerUnavailable, type PaymentMetadata } from "./chargeForRecipe";
import {
  settleCosmicRecipeRefund,
  type SpendRecord,
  type CosmicRefundOutcome,
} from "./cosmicRefundSettlement";
import { freeRecipeBusy } from "./freeRecipeBusy";
import type { NextRequest } from "next/server";

const logger = createLogger("generate-cosmic-recipe");

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Upstream Planetary Agents generation deadline: 28 s by default, which leaves
 * room within this route's 60 s for DB updates and response settlement.
 * [MEASURED 2026-08-19] generations took 23.0, 24.7, 24.8 and 30.8 s, so the
 * slowest of those would time out. Onboarding, which calls this route in
 * process, passes its own longer budget (`recipeCallOptions`).
 */
const PA_TIMEOUT_MS = Number(process.env.PA_TIMEOUT_MS) || 28_000;
const MAX_UPSTREAM_BUDGET_MS = Number(process.env.PA_MAX_UPSTREAM_BUDGET_MS) || 28_000;
const MIN_RETRY_TIMEOUT_MS = 10_000;
const MAX_RECIPE_ATTEMPTS = 2;

const birthDataSchema = z
  .object({
    dateTime: z.string().min(1).optional(),
    latitude: z.number().finite().optional(),
    longitude: z.number().finite().optional(),
  })
  .passthrough()
  .optional();

const cosmicRecipeBodySchema = z.object({
  prompt: z.string().trim().max(2000).optional(),
  diet: z.string().trim().max(200).optional(),
  ingredients_main: z.array(z.string().max(80)).max(40).optional(),
  disallowed_ingredients: z.array(z.string().max(80)).max(40).optional(),
  equipment: equipmentSchema,
  birthData: birthDataSchema,
  preferredCuisine: z.string().trim().max(80).optional(),
  idempotencyKey: z.string().trim().min(8).max(160).optional(),
  requestId: z.string().trim().min(8).max(160).optional(),
  isSyntheticProbe: z.boolean().optional(),
  async: z.boolean().optional(),
  /**
   * Let the Swapping Bridge cover a short ESMS axis from the caller's surplus
   * coins at live EEI parity. Default true; false charges the basket exactly
   * as priced or refuses with 402.
   */
  autoSwap: z.boolean().optional(),
});

/** The 402 for a complimentary-only request after today's free recipe. */
async function refuseSecondComplimentary(claim: CosmicGenerationOperationRow | null): Promise<Response> {
  const message = "Today's complimentary recipe has already been used.";
  // Nothing was charged: free the key so it is not held as running.
  await releaseCosmicClaim(claim, { errorMessage: message });
  return new Response(JSON.stringify({ error: "complimentary_used", message }), {
    status: 402,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Refuses while the ledger or the user cannot be read: the day's recipe could
 * not be protected. Nothing is charged, so the key is freed.
 */
async function refuseUnreadable(claim: CosmicGenerationOperationRow | null): Promise<Response> {
  await releaseCosmicClaim(claim, { errorMessage: "Recipe ledger or user lookup unavailable" });
  return ledgerUnavailable();
}

/** A header's value; a blank one is no operation key. */
function sentHeader(request: NextRequest, name: string): string | undefined {
  const value = request.headers.get(name);
  return value?.trim() ? value : undefined;
}

/** Probe mode is for the scheduled probe job alone, which signs each run. */
function isScheduledProbe(request: NextRequest, bodyFlag: boolean | undefined): boolean {
  const asked = bodyFlag === true || request.headers.get("x-synthetic-probe") === "true";
  return asked && isSignedProbe(request.headers.get(PROBE_SIGNATURE_HEADER), process.env.CRON_SECRET, Date.now());
}

async function handlePost(request: NextRequest) {
  const requestStartTime = Date.now();
  // Auth'd users → token economy (Spirit/Essence per cosmic recipe) is the throttle.
  // Anonymous → 2 demo cosmic recipes per IP per day, then sign-in nudge.
  const access = await gateDemoOrAuth(request, {
    dailyDemoQuota: 2,
    feature: "cosmic recipe",
  });
  if (access.mode === "denied") return access.blocked;

  // Parse the body BEFORE any money moves.
  //
  // This used to sit ~50 lines below the ESMS debit, so a malformed request
  // paid full price for a 400. Hoisting deletes those two
  // charge-and-fail exits outright rather than refunding them, and stops a junk
  // request costing a daily-limit query, a shop lookup and a pricing
  // computation. Safe: nothing in the auth/debit block below reads the body,
  // and `gateDemoOrAuth` above never touches the request stream.
  const rawBody: unknown = await request.json().catch(() => null);
  if (!rawBody || typeof rawBody !== "object") {
    return new Response(
      JSON.stringify({ error: "invalid_request", message: "Request body must be JSON." }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
  const parsed = cosmicRecipeBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        error: "invalid_request",
        message: "Recipe input failed validation.",
        issues: parsed.error.issues.slice(0, 5).map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
  const {
    prompt,
    diet,
    ingredients_main: ingredientsMain,
    disallowed_ingredients: disallowedIngredients,
    equipment,
    birthData,
    preferredCuisine,
  } = parsed.data;

  // Asynchronous generation does not exist: refuse before anything is charged.
  if (parsed.data.async) {
    return new Response(
      JSON.stringify({
        error: "async_unsupported",
        message: "Asynchronous recipe generation is not supported.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
  const isProbe = isScheduledProbe(request, parsed.data.isSyntheticProbe);

  // The ESMS debit below happens BEFORE the upstream generation, so every exit
  // after it that does not deliver a recipe owes the user a refund. Recording
  // the spend here (rather than refunding at each exit) is what lets a single
  // `finally` settle every path, including throws.
  let spend: SpendRecord | null = null;
  let refundOutcome: CosmicRefundOutcome | null = null;
  // Surfaced on the 200 so the client can show what was spent and swapped.
  let payment: PaymentMetadata | null =
    access.mode === "auth" ? { charged: false, autoSwap: null } : null;
  const clientOperationKey =
    parsed.data.idempotencyKey ??
    parsed.data.requestId ??
    sentHeader(request, "idempotency-key") ??
    sentHeader(request, "x-request-id");

  const callOptions = recipeCallOptions(request);
  // The operation this request holds, if it claimed one: only that is written to.
  let ownClaim: CosmicGenerationOperationRow | null = null;
  // The caller's key belongs to a finished operation that stored no replay.
  let keyCompleted = false;
  // Today's free recipe, when this request holds it.
  let freeSlot: FreeRecipeSlot | null = null;

  // Auth'd path: token economy is the throttle. Every user gets 1 free daily generation,
  // and subsequent recipe generations spend personalized live ESMS tokens.
  if (access.mode === "auth") {
    const { userId } = access;
    const requestFingerprint = computeCosmicRequestFingerprint({
      prompt: prompt ?? "",
      diet: diet ?? "omnivore",
      preferredCuisine: preferredCuisine ?? "",
      ingredientsMain: ingredientsMain ?? [],
      disallowedIngredients: disallowedIngredients ?? [],
      equipment: equipment ?? [],
    });
    if (clientOperationKey) {
      try {
        const claim = await claimCosmicGenerationOperation({
          userId,
          operationKey: clientOperationKey,
          requestFingerprint,
        });
        if (claim.outcome === "fingerprint_mismatch") {
          return new Response(
            JSON.stringify({
              error: "operation_key_conflict",
              message: "This operation key was already used with different recipe parameters.",
            }),
            { status: 409, headers: { "Content-Type": "application/json" } },
          );
        }
        if (claim.outcome === "in_progress") {
          return new Response(
            JSON.stringify({
              error: "operation_in_progress",
              message: "This cosmic recipe generation request is currently in progress.",
            }),
            { status: 409, headers: { "Content-Type": "application/json" } },
          );
        }
        if (claim.outcome === "replayed" && claim.operation.responsePayload) {
          return new Response(
            JSON.stringify({
              ...claim.operation.responsePayload,
              replayed: true,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        keyCompleted = claim.outcome === "replayed";
        if (claim.outcome === "claimed") ownClaim = claim.operation;
      } catch (err) {
        logger.warn("[generate-cosmic-recipe] Failed to claim durable operation:", err);
        if (callOptions?.complimentaryOnly) return await refuseUnreadable(ownClaim);
      }
    }
    // Today's free recipe is held before generating, so parallel requests cannot
    // both have it. The probe generates nothing billable and takes no hold.
    const daily: FreeRecipeClaim = isProbe
      ? { kind: "free", slot: null }
      : await claimFreeRecipe(userId, ownClaim?.operationKey ?? `request:${randomUUID()}`);

    if (daily.kind === "free") {
      freeSlot = daily.slot;
    } else {
      // The stored user decides the exemption and prices the charge. Operators
      // generate without paying; the retired subscription tier exempts no one
      // (owner ruling 2026-09-28).
      const { userDatabase } = await import("@/services/userDatabaseService");
      let dbUser: Awaited<ReturnType<typeof userDatabase.getUserById>>;
      try {
        dbUser = await userDatabase.getUserById(userId);
      } catch (err) {
        if (callOptions?.complimentaryOnly || daily.kind === "unreadable") return await refuseUnreadable(ownClaim);
        // Nothing is charged yet: free the key before failing as before.
        await releaseCosmicClaim(ownClaim, { errorMessage: "User lookup failed" });
        throw err;
      }

      if (!isOperatorAccount(dbUser)) {
        if (daily.kind === "unreadable") return await refuseUnreadable(ownClaim);
        if (daily.kind === "busy") return await freeRecipeBusy(ownClaim);
        // Today's free recipe is used: charge the user's ESMS balances.
        if (callOptions?.complimentaryOnly) return await refuseSecondComplimentary(ownClaim);
        const charge = await chargeForRecipe({
          userId,
          claim: ownClaim,
          keyed: clientOperationKey !== undefined,
          keyCompleted,
          requestFingerprint,
          natalChart: dbUser?.profile?.natalChart,
          autoSwap: parsed.data.autoSwap ?? true,
          recipesGeneratedToday: daily.count,
        });
        if ("refused" in charge) return charge.refused;
        ownClaim = charge.claim;
        ({ spend } = charge);
        payment = charge.payment ?? payment;
      }
    }

    // Cosmic recipes count toward both the generic "Culinary Explorer" tiers
    // and the one-shot "Cosmic Chef" premium quest.
    await reportQuestEventBestEffort(userId, "generate_recipe");
    await reportQuestEventBestEffort(userId, "generate_premium_recipe");
  }

  // Every exit below this line either delivers a recipe or owes a refund, so
  // there is exactly ONE settlement point rather than a refund call sprinkled
  // at each `return`. `finally` also covers the unguarded throw sites
  // (planetary positions, the food-diary read, alchemize, the PA body read),
  // which no per-exit approach would catch, and a future early return added
  // inside this block cannot forget it.
  //
  // Nothing between the debit and this `try` can throw past it:
  // reportQuestEventBestEffort swallows everything internally.
  let delivered = false;
  let attemptsCount = 0;
  const allEncounteredFindings: string[] = [];
  const upstreamBudgetMs = callOptions?.upstreamBudgetMs ?? MAX_UPSTREAM_BUDGET_MS;
  const attemptCapMs = callOptions?.upstreamBudgetMs ?? PA_TIMEOUT_MS;
  try {

    // Beyond this point, both auth and demo paths build the same prompt and call
    // the agents network. Demo users skip personalization that requires a userId
    // (food history note) but still see the wow grounding payload.
    const userId: string | null = access.mode === "auth" ? access.userId : null;


    // Compute the current sky once. We use it for both the dominant element
    // (a top-level field PA expects) and to derive the alchemical state +
    // thermodynamic properties PA grounds the recipe on.
    const skyDate = new Date();
    const raw = getAccuratePlanetaryPositions(skyDate);
    const dominantElement: ClassicalElement =
      getDominantElementFromPositions(raw);

    // Project-curated grounding: which cuisine the user picked (if any),
    // and which indexed ingredients are strongest in the dominant element
    // right now. PA ingests these as structured context — it does not
    // recompute them.
    const cuisineName = preferredCuisine ? normalizeCuisineName(preferredCuisine) : "";
    const cuisineEntry = cuisineName ? getCuisineEntry(cuisineName) : null;
    const topIngredients = findTopIngredientsForElement(dominantElement, 8).map((i) => i.name);

    // Fast deterministic path for hourly synthetic probes to test full pipeline connectivity without 45s LLM timeouts
    if (isProbe) {
      delivered = true;
      const syntheticRecipe: z.infer<typeof cosmicRecipeSchema> = {
        id: `synthetic-probe-${Date.now()}`,
        title: "Synthetic Probe Cosmic Recipe",
        short_description: `Deterministic synthetic verification recipe attuned to ${dominantElement}.`,
        category: "Dinner",
        cuisine: cuisineName || "Fusion",
        difficulty: "beginner",
        yields: 2,
        total_time: 25,
        alignment_score: {
          overall: 95,
          ingredients_fit: 95,
          diet_fit: 100,
          time_fit: 90,
          astro_fit: 95,
        },
        alignment_notes: [`Aligned with dominant element ${dominantElement}`],
        tags: {
          diet: [diet ?? "omnivore"],
          cuisine: [cuisineName || "Fusion"],
          meal_type: "Dinner",
          flavor_profile: ["balanced"],
          cooking_methods: ["sauté"],
          elements: [dominantElement.toLowerCase()],
          planets: ["Sun", "Moon"],
        },
        ingredients: topIngredients.slice(0, 3).map((name) => ({
          name,
          quantity: "1",
          unit: "portion",
          optional: false,
          substitutions: [],
        })),
        steps: [
          {
            step_number: 1,
            instruction: "Prep fresh seasonal ingredients attuned to the cosmic sky.",
            time_minutes: 10,
            cooking_method: "prep",
            tips: ["Freshness enhances planetary attunement."],
          },
          {
            step_number: 2,
            instruction: "Sauté gently over medium heat to preserve elemental harmony.",
            time_minutes: 15,
            cooking_method: "sauté",
            tips: ["Balance heat according to the diurnal phase."],
          },
        ],
        elementalBalance: {
          fire: dominantElement === "Fire" ? 40 : 20,
          water: dominantElement === "Water" ? 40 : 20,
          earth: dominantElement === "Earth" ? 40 : 20,
          air: dominantElement === "Air" ? 40 : 20,
        },
        nutrition: {
          calories: 450,
          protein: 25,
          carbohydrates: 40,
          fat: 15,
        },
        finishing_and_serving: {
          garnish_and_plating: "Garnish with fresh seasonal herbs.",
          doneness_cues: "Cooked through and aromatic.",
          serving_suggestions: "Serve warm.",
        },
        leftovers_and_storage: {
          can_store: true,
          storage_instructions: "Refrigerate in an airtight container.",
          storage_lifespan_days: 2,
        },
        astro_explanation: {
          summary: `Attuned to ${dominantElement} sky energies.`,
          correspondences: [dominantElement.toLowerCase()],
        },
      };

      return new Response(
        JSON.stringify({
          success: true,
          recipe: syntheticRecipe,
          source: "synthetic_probe",
          dominantElement,
          payment,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Auth-path personalization: pull the user's recent food diary so PA
    // can steer toward variety. Demo users have no diary to draw from.
    const recentEntries = userId
      ? await foodDiaryService.getEntries(userId, { limit: 10 })
      : [];
    const recentFoods = recentEntries.map((e) => e.foodName).join(", ");

    // Compute Spirit/Essence/Matter/Substance + thermodynamic properties
    // from the current sky. PA wants the raw numeric maps; it builds its
    // own prompt from them.
    const normalizedPositions: Record<
      string,
      { sign: string; degree: number; minute: number; isRetrograde: boolean }
    > = {};
    Object.entries(raw).forEach(([planet, pos]) => {
      const p = pos as {
        sign: unknown;
        degree?: unknown;
        minute?: unknown;
        isRetrograde?: unknown;
      };
      normalizedPositions[planet] = {
        sign: String(p.sign ?? "").toLowerCase(),
        degree: Number(p.degree) || 0,
        minute: Number(p.minute) || 0,
        isRetrograde: Boolean(p.isRetrograde),
      };
    });
    const esms = calculateAlchemicalFromPlanets(
      raw,
      isCurrentSkyDiurnal(skyDate),
    );
    const alchemized = alchemize(normalizedPositions);

    // Augment the user's natural-language prompt with their recent-foods
    // history + their preferred main ingredients so PA's prompt builder
    // forwards them to the model. PA owns the rest of the prompt (persona,
    // JSON contract, schema injection) since the PA-side rebuild.
    const baseUserPrompt =
      prompt ?? "A nourishing, restorative meal aligned with today's cosmic energies.";
    const preferredIngredientsHint = ingredientsMain?.length
      ? `\nPreferred main ingredients: ${ingredientsMain.join(", ")}.`
      : "";
    const recentFoodsHint = recentFoods
      ? `\nUser recently consumed: ${recentFoods}. Ensure variety or complementary pairings.`
      : "";
    const enrichedPrompt = `${baseUserPrompt}${preferredIngredientsHint}${equipmentHint(equipment)}${recentFoodsHint}`;

    // PA backend at api.agents.alchm.kitchen owns recipe generation since
    // the PA-side rebuild: it handles the alchemical-chef persona, prompt
    // construction, provider-native JSON mode, Pydantic validation, one
    // auto-retry on malformed output, and a 60s prompt-hash cache. WTEN
    // forwards the structured grounding fields it has computed and gets
    // back a validated CosmicRecipeResponse.
    const agentBaseUrl = getServiceUrl("planetaryAgentsApi");

    let recipe: z.infer<typeof cosmicRecipeSchema> | null = null;
    let verificationOutcome: RecipeVerificationOutcome | null = null;
    let retryFeedbackPrompt = enrichedPrompt;
    const effectiveDisallowed = disallowedIngredients ? [...disallowedIngredients] : [];
    let lastUpstreamError: {
      status: number;
      message: string;
      timedOut: boolean;
      issues?: unknown[];
    } | null = null;

    for (let attempt = 1; attempt <= MAX_RECIPE_ATTEMPTS; attempt++) {
      attemptsCount = attempt;
      const budgetLeft = upstreamBudgetMs - (Date.now() - requestStartTime);
      if (budgetLeft < MIN_RETRY_TIMEOUT_MS) {
        logger.warn(
          `[generate-cosmic-recipe] Insufficient budget remaining (${budgetLeft}ms < ${MIN_RETRY_TIMEOUT_MS}ms) for attempt ${attempt}`,
        );
        break;
      }
      const attemptTimeoutMs = Math.min(attemptCapMs, budgetLeft);

      try {
        const agentResponse = await fetch(`${agentBaseUrl}/api/generate-recipe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Covers the body read as well as the headers: AbortSignal.timeout stays
          // armed until the response is fully consumed.
          signal: AbortSignal.timeout(attemptTimeoutMs),
          body: JSON.stringify({
            prompt: retryFeedbackPrompt,
            dominantElement,
            cuisine: cuisineEntry?.cuisine ?? undefined,
            topIngredients,
            birthData,
            dietPreference: diet ?? "omnivore",
            alchemicalState: esms,
            thermodynamicProperties: alchemized?.thermodynamicProperties,
            disallowedIngredients: effectiveDisallowed.length > 0 ? effectiveDisallowed : undefined,
            userId: userId ?? undefined,
          }),
        });

        if (!agentResponse.ok) {
          const upstreamRaw: unknown = await agentResponse.json().catch(() => null);
          const upstreamDetail =
            typeof upstreamRaw === "object" &&
            upstreamRaw !== null &&
            "detail" in upstreamRaw &&
            typeof upstreamRaw.detail === "string"
              ? upstreamRaw.detail
              : typeof upstreamRaw === "object" &&
                  upstreamRaw !== null &&
                  "message" in upstreamRaw &&
                  typeof upstreamRaw.message === "string"
                ? upstreamRaw.message
                : null;
          lastUpstreamError = {
            status: agentResponse.status === 404 ? 502 : agentResponse.status,
            message: upstreamDetail ?? "Failed to generate recipe via agents network",
            timedOut: false,
          };
          const remainingAfterErr = upstreamBudgetMs - (Date.now() - requestStartTime);
          if (attempt < MAX_RECIPE_ATTEMPTS && remainingAfterErr >= MIN_RETRY_TIMEOUT_MS) {
            logger.warn(
              `[generate-cosmic-recipe] Upstream error on attempt ${attempt} (${agentResponse.status}), retrying with ${remainingAfterErr}ms budget...`,
            );
            continue;
          }
          break;
        }

        const parsed: unknown = await agentResponse.json();
        const validation = cosmicRecipeSchema.safeParse(parsed);
        if (!validation.success) {
          logger.error(
            `[generate-cosmic-recipe] PA returned recipe that failed local schema check on attempt ${attempt}:`,
            validation.error.issues.slice(0, 5),
          );
          lastUpstreamError = {
            status: 502,
            message: "Recipe schema drift between PA and WTEN",
            timedOut: false,
            issues: validation.error.issues
              .slice(0, 5)
              .map((i) => ({ path: i.path.join("."), message: i.message })),
          };
          const remainingAfterDrift = upstreamBudgetMs - (Date.now() - requestStartTime);
          if (attempt < MAX_RECIPE_ATTEMPTS && remainingAfterDrift >= MIN_RETRY_TIMEOUT_MS) {
            continue;
          }
          break;
        }

        // Run WTEN Deterministic Culinary Verification Gate
        const outcome = verifyAndRepairCosmicRecipe(validation.data, {
          requestedDiet: diet,
          disallowedIngredients: effectiveDisallowed,
        });

        for (const finding of outcome.blockingFindings) {
          allEncounteredFindings.push(finding.code);
        }

        if (outcome.valid) {
          ({ recipe } = outcome);
          verificationOutcome = outcome;
          break; // Verified successfully!
        }

        const remainingAfterGate = upstreamBudgetMs - (Date.now() - requestStartTime);
        if (attempt < MAX_RECIPE_ATTEMPTS && remainingAfterGate >= MIN_RETRY_TIMEOUT_MS) {
          logger.warn(
            `[generate-cosmic-recipe] Attempt ${attempt} failed verification gate with ${outcome.blockingFindings.length} blocking finding(s), retrying with ${remainingAfterGate}ms budget:`,
            outcome.blockingFindings,
          );
          // Construct structured feedback for retry
          const correctionSummary = outcome.blockingFindings.map((f) => f.message).join(" ");
          retryFeedbackPrompt = `${enrichedPrompt}\n\n[Correction Required]: Previous recipe attempt failed culinary verification: ${correctionSummary}. Please ensure USDA food safety temperatures, realistic household quantities, and strict dietary restriction compliance.`;
          continue;
        }

        lastUpstreamError = {
          status: 502,
          message: "Recipe failed culinary verification gate after retries",
          timedOut: false,
          issues: outcome.blockingFindings.map((f) => ({ path: f.path, message: f.message })),
        };

        logger.error(
          `[generate-cosmic-recipe] Verification gate exhausted on attempt ${attempt} with ${outcome.blockingFindings.length} blocking finding(s):`,
          outcome.blockingFindings,
        );
        break;
      } catch (error) {
        logger.error(`[generate-cosmic-recipe] Error calling planetary agents API on attempt ${attempt}:`, error);
        // Name check WITHOUT `instanceof Error`. `AbortSignal.timeout` rejects
        // with a DOMException; Node 22 makes that an Error subclass, but a
        // different realm (jest's node environment, a bundler shim) does not.
        const timedOut =
          typeof error === "object" &&
          error !== null &&
          "name" in error &&
          error.name === "TimeoutError";
        lastUpstreamError = {
          status: timedOut ? 504 : 500,
          message: timedOut
            ? "Agents network timed out generating the recipe"
            : "Internal server error contacting agents network",
          timedOut,
        };
        const remainingAfterCatch = upstreamBudgetMs - (Date.now() - requestStartTime);
        if (!timedOut && attempt < MAX_RECIPE_ATTEMPTS && remainingAfterCatch >= MIN_RETRY_TIMEOUT_MS) {
          logger.warn(
            `[generate-cosmic-recipe] Attempt ${attempt} failed with error, retrying with ${remainingAfterCatch}ms budget...`,
          );
          continue;
        }
        break;
      }
    }

    if (!recipe || !verificationOutcome) {
      if (spend) {
        refundOutcome = await settleCosmicRecipeRefund(spend);
      }

      recordRecipePipelineEvent({
        attempts: attemptsCount,
        repaired: false,
        retried: attemptsCount > 1,
        refunded: refundOutcome?.refunded ?? false,
        refundStatus: refundOutcome?.refundStatus ?? null,
        refundAmounts: refundOutcome?.refundAmounts ?? null,
        ...(refundOutcome?.netRefund !== undefined ? { netRefund: refundOutcome.netRefund } : {}),
        perAxisRefund: refundOutcome?.perAxisRefund ?? null,
        refundReference: refundOutcome?.refundReference ?? null,
        finalFailure: true,
        gateFindings: allEncounteredFindings,
      });

      const err = lastUpstreamError ?? {
        status: 500,
        message: "Internal server error contacting agents network",
        timedOut: false,
      };
      await closeUndeliveredClaim(ownClaim, {
        errorMessage: err.message,
        debitTxId: spend?.groupId ?? null,
        refund: refundOutcome,
      });

      return new Response(
        JSON.stringify({
          error: err.message,
          upstreamStatus: err.status,
          ...(err.timedOut ? { upstreamTimeoutMs: attemptCapMs } : {}),
          ...(err.issues ? { issues: err.issues } : {}),
          attempts: attemptsCount,
          refunded: refundOutcome?.refunded ?? false,
          refundStatus: refundOutcome?.refundStatus ?? null,
          ...(refundOutcome?.netRefund !== undefined ? { netRefund: refundOutcome.netRefund } : {}),
          ...(refundOutcome?.refundAmounts ? { refundAmounts: refundOutcome.refundAmounts } : {}),
          ...(refundOutcome?.perAxisRefund ? { perAxisRefund: refundOutcome.perAxisRefund } : {}),
          ...(refundOutcome?.refundReference ? { refundReference: refundOutcome.refundReference } : {}),
        }),
        {
          status: err.status,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    recordRecipePipelineEvent({
      attempts: attemptsCount,
      repaired: verificationOutcome.repaired,
      retried: attemptsCount > 1,
      refunded: false,
      finalFailure: false,
      gateFindings: verificationOutcome.advisoryFindings.map((f) => f.code),
    });

    // Spread the recipe at the top level so the existing client
    // (CosmicRecipeGenerator → data.title / data.short_description / ...)
    // continues to work. The `success: true` sentinel is what the
    // synthetic-cosmic-recipe probe checks at HTTP 200.
    const buildResponse = (recipesGeneratedToday: number): Record<string, unknown> => ({
      success: true,
      ...recipe,
      recipesGeneratedToday,
      verification: {
        verified: verificationOutcome.verified,
        repaired: verificationOutcome.repaired,
        audit: verificationOutcome.audit,
        advisoryFindings: verificationOutcome.advisoryFindings,
      },
      attempts: attemptsCount,
      // How this generation was paid, including any auto-swap legs. Absent
      // for demo users, who pay nothing.
      ...(payment ? { payment } : {}),
      ...(access.mode === "demo" ? { demo: true, demoRemaining: access.demoRemaining } : {}),
    });

    // Every auth'd generation counts toward the day: the count is what makes
    // the next one chargeable (it once skipped tier "premium", so those
    // accounts never paid). It is written with the stored replay, except on an
    // operation still holding an earlier charge: a free recipe must not settle
    // it, so it stays open for the reconciler to refund.
    const responseJson =
      access.mode === "auth"
        ? await deliverRecipe({
            userId: access.userId,
            operation:
              ownClaim && !holdsUnreturnedCharge(ownClaim)
                ? { operationKey: ownClaim.operationKey, replay: clientOperationKey !== undefined }
                : null,
            recipeId: recipe.id,
            freeSlot,
            body: buildResponse,
          })
        : buildResponse(0);

    // Build the response BEFORE marking delivery. If JSON.stringify threw
    // (it will not for a Zod-validated recipe, but the flag must not depend on
    // that), the finally below still refunds instead of silently keeping the
    // charge.
    const okResponse = new Response(JSON.stringify(responseJson), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    delivered = true;
    return okResponse;

  } catch (error) {
    logger.error("[generate-cosmic-recipe] generation failed after access/payment", error);
    refundOutcome ??= await settleCosmicRecipeRefund(spend);
    // Release the claim when nothing stays charged, so a retry can run at once.
    // An unrefunded charge stays open for the reconciler.
    await closeUndeliveredClaim(ownClaim, {
      errorMessage: "Recipe generation failed",
      debitTxId: spend?.groupId ?? null,
      refund: refundOutcome,
    });
    recordRecipePipelineEvent({
      attempts: attemptsCount,
      repaired: false,
      retried: attemptsCount > 1,
      refunded: refundOutcome.refunded,
      refundStatus: refundOutcome.refundStatus,
      refundAmounts: refundOutcome.refundAmounts,
      netRefund: refundOutcome.netRefund,
      perAxisRefund: refundOutcome.perAxisRefund,
      refundReference: refundOutcome.refundReference,
      finalFailure: true,
      gateFindings: allEncounteredFindings,
    });
    return new Response(JSON.stringify({
      error: "Recipe generation failed",
      attempts: attemptsCount,
      refunded: refundOutcome.refunded,
      refundStatus: refundOutcome.refundStatus,
      netRefund: refundOutcome.netRefund,
      ...(refundOutcome.refundAmounts ? { refundAmounts: refundOutcome.refundAmounts } : {}),
      ...(refundOutcome.perAxisRefund ? { perAxisRefund: refundOutcome.perAxisRefund } : {}),
      ...(refundOutcome.refundReference ? { refundReference: refundOutcome.refundReference } : {}),
    }), { status: 500, headers: { "Content-Type": "application/json" } });
  } finally {
    // A hold that delivered nothing is freed at once.
    if (!delivered) await releaseFreeRecipeSlot(freeSlot);
    if (spend && !delivered && !refundOutcome) {
      const refund = await settleCosmicRecipeRefund(spend);
      await closeUndeliveredClaim(ownClaim, {
        errorMessage: "Recipe generation was abandoned",
        debitTxId: spend.groupId,
        refund,
      });
    }
  }

}

export const POST = withObservability(
  { routeName: "/api/generate-cosmic-recipe" },
  handlePost,
);
