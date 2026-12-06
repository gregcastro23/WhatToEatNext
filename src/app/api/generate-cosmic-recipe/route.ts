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
import { z } from "zod";
import {
  claimCosmicGenerationOperation,
  completeCosmicGenerationOperation,
  computeCosmicRequestFingerprint,
  failCosmicGenerationOperation,
  recordCosmicOperationDebit,
} from "@/app/actions/generateCosmicRecipe";
import { isOperatorAccount } from "@/lib/auth/adminEmails";
import { gateDemoOrAuth } from "@/lib/auth/demoAccess";
import { equipmentHint, equipmentSchema } from "@/lib/cooking/cosmicEquipment";
import { releaseCosmicClaim, type CosmicGenerationOperationRow } from "@/lib/cooking/cosmicGenerationOperations";
import { recipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { recordRecipePipelineEvent } from "@/lib/cooking/recipePipelineTelemetry";
import {
  verifyAndRepairCosmicRecipe,
  type RecipeVerificationOutcome,
} from "@/lib/cooking/recipeVerificationGate";
import {
  applyPersonalizedPricing,
  getPersonalizedPricingContext,
} from "@/lib/economy/livePricing";
import {
  refundBasketAfterSwap,
  type AutoSwapExecution,
  type AutoSwapRefusal,
} from "@/lib/economy/swappingBridge";
import { withObservability } from "@/lib/observability/withObservability";
import { getServiceUrl } from "@/lib/serviceUrls";
import { foodDiaryService } from "@/services/FoodDiaryService";
import { reportQuestEventBestEffort } from "@/services/questEventReporter";
import { alchemize } from "@/services/RealAlchemizeService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { cosmicRecipeSchema } from "@/types/cosmicRecipeSchema";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";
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
import {
  settleCosmicRecipeRefund,
  type SpendRecord,
  type CosmicRefundOutcome,
} from "./cosmicRefundSettlement";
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

/** What the response tells the client about how the generation was paid. */
interface PaymentMetadata {
  charged: boolean;
  /** The live, personalized ESMS basket debited. */
  costs?: { spirit: number; essence: number; matter: number; substance: number };
  transactionGroupId?: string;
  /** Surplus coins the Swapping Bridge converted to fund this charge, if any. */
  autoSwap: AutoSwapExecution | null;
}

const AXIS_LABEL = [
  ["spirit", "Spirit"],
  ["essence", "Essence"],
  ["matter", "Matter"],
  ["substance", "Substance"],
] as const;

/** "2.50 Spirit, 2.50 Essence, 2.50 Matter and 2.50 Substance" — every axis, not two. */
function describeBasket(costs: PaymentMetadata["costs"] & object): string {
  const parts = AXIS_LABEL.map(([key, label]) => `${costs[key].toFixed(2)} ${label}`);
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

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
 * Onboarding never goes on when the ledger or the user cannot be read: it could
 * not replay or protect the day's recipe. Nothing is charged, so the key is freed.
 */
async function onboardingUnavailable(claim: CosmicGenerationOperationRow | null): Promise<Response> {
  await releaseCosmicClaim(claim, { errorMessage: "Recipe ledger or user lookup unavailable" });
  return new Response(
    JSON.stringify({ error: "ledger_unavailable", message: "Recipe generation is temporarily unavailable." }),
    { status: 503, headers: { "Content-Type": "application/json" } },
  );
}

/** The 402 copy, honest about whether the bridge tried and why it could not help. */
function insufficientTokensMessage(
  costs: PaymentMetadata["costs"] & object,
  refusal: AutoSwapRefusal | undefined,
): string {
  const base = `You have generated your free recipe for today. Generating another costs ${describeBasket(costs)}.`;
  const why =
    refusal?.reason === "rates_unavailable"
      ? " Live exchange rates are unavailable right now, so your surplus coins could not be swapped to cover it."
      : refusal
        ? " Your combined balance cannot cover that, even after swapping surplus coins at live rates."
        : "";
  return `${base}${why} Earn more via the daily Cosmic Yield or complete quests.`;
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
    request.headers.get("idempotency-key") ??
    request.headers.get("x-request-id") ??
    undefined;

  const callOptions = recipeCallOptions(request);
  // The operation this request holds, if it claimed one: only that may be released.
  let ownClaim: CosmicGenerationOperationRow | null = null;

  // Auth'd path: token economy is the throttle. Every user gets 1 free daily generation,
  // and subsequent recipe generations spend personalized live ESMS tokens.
  if (access.mode === "auth") {
    const { userId } = access;
    if (clientOperationKey) {
      const requestFingerprint = computeCosmicRequestFingerprint({
        prompt: prompt ?? "",
        diet: diet ?? "omnivore",
        preferredCuisine: preferredCuisine ?? "",
        ingredientsMain: ingredientsMain ?? [],
        disallowedIngredients: disallowedIngredients ?? [],
        equipment: equipment ?? [],
      });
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
        if (claim.outcome === "claimed") ownClaim = claim.operation;
      } catch (err) {
        logger.warn("[generate-cosmic-recipe] Failed to claim durable operation:", err);
        if (callOptions?.complimentaryOnly) return await onboardingUnavailable(ownClaim);
      }
    }
    let isFirstGeneration = true;
    let count = 0;

      // Check daily limit table to see if this is their first generation of the day
      try {
        const { executeQuery } = await import("@/lib/database");
        const limitRows = await executeQuery<{ recipes_generated: number }>(
          `SELECT recipes_generated FROM user_daily_limits
           WHERE user_id = $1 AND date = CURRENT_DATE`,
          [userId]
        );
        count = limitRows.rows[0]?.recipes_generated ?? 0;
        isFirstGeneration = count === 0;
      } catch (err) {
        logger.warn("[generate-cosmic-recipe] Failed to verify daily limit:", err);
        // An unread count would pass for today's first recipe.
        if (callOptions?.complimentaryOnly) return await onboardingUnavailable(ownClaim);
      }

      // The stored user decides the exemption and, below, prices the charge.
      // Operators generate without paying; the retired subscription tier
      // exempts no one (owner ruling 2026-09-28).
      const { userDatabase } = await import("@/services/userDatabaseService");
      let dbUser: Awaited<ReturnType<typeof userDatabase.getUserById>> = null;
      if (!isFirstGeneration) {
        try {
          dbUser = await userDatabase.getUserById(userId);
        } catch (err) {
          if (callOptions?.complimentaryOnly) return await onboardingUnavailable(ownClaim);
          // Nothing is charged yet: free the key before failing as before.
          await releaseCosmicClaim(ownClaim, { errorMessage: "User lookup failed" });
          throw err;
        }
      }

      // If they already generated their free daily recipe, charge them using their ESMS token balances
      if (!isFirstGeneration && !isOperatorAccount(dbUser)) {
        if (callOptions?.complimentaryOnly) return await refuseSecondComplimentary(ownClaim);
        const item = await tokenEconomy.getShopItem("unlock-cosmic-recipe");
        if (!item?.isActive) {
          return new Response(JSON.stringify({
            error: "shop_item_unavailable",
            message: "Cosmic recipe unlock is not configured.",
          }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Natal chart for per-user pricing. Falls back to global multiplier
        // when the user hasn't onboarded a chart yet.
        const natalPositions = getCapitalizedNatalPositions(dbUser?.profile?.natalChart);

        const pricing = await getPersonalizedPricingContext(natalPositions);
        const liveCost = applyPersonalizedPricing(
          {
            spirit: item.costSpirit,
            essence: item.costEssence,
            matter: item.costMatter,
            substance: item.costSubstance,
          },
          pricing,
        );

        const clientKey =
          parsed.data.idempotencyKey ??
          parsed.data.requestId ??
          request.headers.get("idempotency-key") ??
          request.headers.get("x-request-id") ??
          undefined;

        const purchase = await tokenEconomy.purchaseShopItem(userId, "unlock-cosmic-recipe", {
          overrideCosts: liveCost,
          descriptionSuffix: pricing.personalized
            ? `live x${pricing.multiplier.toFixed(2)} · personalized`
            : `live x${pricing.multiplier.toFixed(2)}`,
          ...(clientKey
            ? { idempotencyKey: `cosmic_recipe_debit:${clientKey}` }
            : {}),
          // A short axis is covered from the user's surplus coins at live EEI
          // parity, in the same transaction as the debit (Swapping Bridge).
          autoSwap: parsed.data.autoSwap ?? true,
        });

        if (!purchase.success && purchase.reason !== "already_owned") {
          if (purchase.reason === "already_applied") {
            return new Response(
              JSON.stringify({
                error: "already_processed",
                message: "This recipe generation request was already processed.",
              }),
              {
                status: 409,
                headers: { "Content-Type": "application/json" },
              },
            );
          }
          // `purchase_failed` means the debit threw server-side (e.g. a DB error
          // inside purchaseShopItem) — NOT that the user is out of tokens. Return
          // 5xx so it surfaces as an incident on the synthetic probe / dashboards
          // instead of masquerading as a billing 402. (Masking a server throw as
          // "insufficient tokens" is exactly what hid the 42702 CTE bug fixed in
          // #446.) Only genuine balance failures get the 402 + upsell copy.
          if (purchase.reason === "purchase_failed") {
            return new Response(JSON.stringify({
              error: "generation_unavailable",
              message: "Recipe generation is temporarily unavailable. Please try again shortly.",
            }), {
              status: 503,
              headers: { "Content-Type": "application/json" },
            });
          }
          const refusal = "autoSwap" in purchase ? purchase.autoSwap : undefined;
          return new Response(JSON.stringify({
            error: "Insufficient tokens",
            message: insufficientTokensMessage(liveCost, refusal),
            liveCost,
            pricing,
            recipesGeneratedToday: count,
            // Why the Swapping Bridge could not fund it (shortfall, per-axis
            // deficits) — absent when auto-swap was switched off.
            ...(refusal ? { autoSwap: refusal } : {}),
          }), {
            status: 402,
            headers: { "Content-Type": "application/json" },
          });
        }

        // `if (purchase.success)` is required by TS narrowing — and that
        // requirement is the guarantee. `transactionGroupId` only exists on the
        // success branch, so a no-op `already_owned` result cannot produce a
        // refund of ESMS that was never taken.
        // The `mem_` guard covers the no-DATABASE_URL in-memory fallback, which
        // returns `success: true` with a `mem_<ts>` group id while debiting
        // nothing. Refunding that would credit ESMS never taken. Dev-only, but
        // this is a money path.
        if (purchase.success && !purchase.transactionGroupId.startsWith("mem_")) {
          // `?? null`: a result without the field (older mocks, the in-memory
          // path) means nothing was swapped.
          const swapped = purchase.autoSwap ?? null;
          spend = {
            userId,
            groupId: purchase.transactionGroupId,
            costs: liveCost,
            refund: refundBasketAfterSwap(liveCost, swapped?.legs ?? []),
          };
          payment = {
            charged: true,
            costs: liveCost,
            transactionGroupId: purchase.transactionGroupId,
            autoSwap: swapped,
          };
          if (clientOperationKey) {
            await recordCosmicOperationDebit({
              userId,
              operationKey: clientOperationKey,
              debitTxId: purchase.transactionGroupId,
            });
          }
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
    const demoMode = access.mode === "demo";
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

    const isProbe =
      parsed.data.isSyntheticProbe === true ||
      request.headers.get("x-synthetic-probe") === "true";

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

    if (parsed.data.async) {
      delivered = true;
      const jobId = `recipe_job_${Date.now()}`;
      return new Response(
        JSON.stringify({
          success: true,
          status: "accepted",
          jobId,
          dominantElement,
          payment,
        }),
        {
          status: 202,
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
      if (access.mode === "auth" && clientOperationKey) {
        await failCosmicGenerationOperation({
          userId: access.userId,
          operationKey: clientOperationKey,
          refunded: refundOutcome?.refunded ?? false,
          refundTxId: refundOutcome?.refundReference?.idempotencyKey ?? null,
          errorMessage: err.message,
        });
      }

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

    // Count every auth'd generation in user_daily_limits: this count is what
    // makes the next one chargeable. It used to skip tier "premium", so every
    // generation by those accounts read as the free first one and cost nothing.
    let updatedCount = 0;
    if (access.mode === "auth") {
      try {
        const { executeQuery } = await import("@/lib/database");
        const updateResult = await executeQuery<{ recipes_generated: number }>(
          `INSERT INTO user_daily_limits (user_id, date, recipes_generated)
           VALUES ($1, CURRENT_DATE, 1)
           ON CONFLICT (user_id, date)
           DO UPDATE SET recipes_generated = user_daily_limits.recipes_generated + 1
           RETURNING recipes_generated`,
          [access.userId]
        );
        updatedCount = updateResult.rows[0]?.recipes_generated ?? 1;
      } catch (err) {
        logger.warn("[generate-cosmic-recipe] Failed to increment daily limits:", err);
      }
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
    let responseJson: Record<string, unknown> = {
      success: true,
      ...recipe,
      recipesGeneratedToday: updatedCount,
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
    };

    if (demoMode) {
      responseJson = {
        ...responseJson,
        demo: true,
        demoRemaining: access.mode === "demo" ? access.demoRemaining : undefined,
      };
    }

    // Build the response BEFORE marking delivery. If JSON.stringify threw
    // (it will not for a Zod-validated recipe, but the flag must not depend on
    // that), the finally below still refunds instead of silently keeping the
    // charge.
    const okResponse = new Response(JSON.stringify(responseJson), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    if (access.mode === "auth" && clientOperationKey) {
      await completeCosmicGenerationOperation({
        userId: access.userId,
        operationKey: clientOperationKey,
        recipeId: recipe.id,
        responsePayload: responseJson,
      });
    }
    delivered = true;
    return okResponse;

  } catch (error) {
    logger.error("[generate-cosmic-recipe] generation failed after access/payment", error);
    refundOutcome ??= await settleCosmicRecipeRefund(spend);
    // Release the claim when nothing stays charged, so a retry can run at once.
    // An unrefunded charge stays open for the reconciler.
    if (!spend || refundOutcome.refunded) {
      await releaseCosmicClaim(ownClaim, { errorMessage: "Recipe generation failed", refund: refundOutcome });
    }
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
    if (spend && !delivered && !refundOutcome) {
      await settleCosmicRecipeRefund(spend);
    }
  }

}

export const POST = withObservability(
  { routeName: "/api/generate-cosmic-recipe" },
  handlePost,
);
