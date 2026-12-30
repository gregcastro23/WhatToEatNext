/**
 * API Response Zod Schemas
 *
 * Runtime validation schemas for internal Next.js API routes.
 * Use these at API boundaries to catch shape mismatches between
 * services at the earliest possible point rather than deep inside
 * React components.
 *
 * Usage:
 *   const result = RecipeApiResponseSchema.safeParse(await res.json());
 *   if (!result.success) throw new Error("Malformed recipe response");
 *   const { recipe } = result.data; // fully typed, no cast needed
 */

import { z } from "zod";
import { PRACTICE_TYPES } from "@/lib/economy/practices";
import type { TransactionSourceType } from "@/types/economy";
import { FOOD_SOURCES } from "@/types/foodSource";
import type { NatalChart } from "@/types/natalChart";
import type {
  AstrologicalState,
  DayRecommendationOptions,
} from "@/utils/menuPlanner/recommendationBridge";
import {
  BirthDataSchema as WireBirthDataSchema,
  NatalChartSchema as WireNatalChartSchema,
} from "./commensalResponseSchemas";

// ─── Elemental properties ────────────────────────────────────────────────────

export const ElementalPropertiesSchema = z.object({
  Fire: z.number().min(0).max(1),
  Water: z.number().min(0).max(1),
  Earth: z.number().min(0).max(1),
  Air: z.number().min(0).max(1),
});

// ─── Recipe ingredient ───────────────────────────────────────────────────────

export const RecipeIngredientSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  amount: z.number(),
  unit: z.string(),
  category: z.string().optional(),
  optional: z.boolean().optional(),
  preparation: z.string().optional(),
  notes: z.string().optional(),
  function: z.string().optional(),
  substitutes: z.array(z.string()).optional(),
  elementalProperties: ElementalPropertiesSchema.optional(),
}).passthrough(); // allow extra fields from alchemical data

// ─── Core Recipe schema ───────────────────────────────────────────────────────
// Validates the fields that route handlers and client components rely on.
// Uses .passthrough() so that additional alchemical/astrological fields
// from the database don't cause false-positive parse failures.

export const RecipeSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  cuisine: z.string().optional(),
  ingredients: z.array(RecipeIngredientSchema),
  instructions: z.array(z.string()),
  elementalProperties: ElementalPropertiesSchema,
  // Cooking methods exist under two possible keys in the wild
  cookingMethod: z.union([z.string(), z.array(z.string())]).optional(),
  cookingMethods: z.array(z.string()).optional(),
  mealType: z.union([z.string(), z.array(z.string())]).optional(),
  season: z.union([z.string(), z.array(z.string())]).optional(),
  timeToMake: z.string().optional(),
  prepTime: z.string().optional(),
  cookTime: z.string().optional(),
  servingSize: z.number().optional(),
  numberOfServings: z.number().optional(),
  isVegetarian: z.boolean().optional(),
  isVegan: z.boolean().optional(),
  isGlutenFree: z.boolean().optional(),
}).passthrough();

export type ParsedRecipe = z.infer<typeof RecipeSchema>;

// ─── Recipe API response (/api/recipes/[recipeId]) ───────────────────────────

export const RecipeDetailResponseSchema = z.object({
  success: z.literal(true),
  recipe: RecipeSchema,
  recommendedSauces: z.array(z.unknown()).optional(),
  recommendedRecipes: z.array(RecipeSchema).optional(),
});

export type RecipeDetailResponse = z.infer<typeof RecipeDetailResponseSchema>;

// ─── Generic API error ────────────────────────────────────────────────────────

export const ApiErrorSchema = z.object({
  success: z.literal(false),
  error: z.string(),
  details: z.unknown().optional(),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

// ─── Food Diary ───────────────────────────────────────────────────────────────

export const ServingSizeSchema = z.object({
  amount: z.number(),
  unit: z.string(),
  grams: z.number(),
  description: z.string().optional(),
});

export const CreateFoodDiaryEntrySchema = z.object({
  userId: z.string().optional(),
  foodName: z.string().min(1),
  foodSource: z.enum(FOOD_SOURCES),
  sourceId: z.string().optional(),
  brandName: z.string().optional(),
  date: z.coerce.date(),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  time: z.string(),
  serving: ServingSizeSchema,
  quantity: z.number().positive(),
  nutrition: z.record(z.string(), z.unknown()).optional(),
  nutritionConfidence: z.enum(["high", "medium", "low"]).optional(),
  elementalProperties: ElementalPropertiesSchema.optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  price: z.number().optional(),
  store: z.string().optional(),
  quality: z.string().optional(),
});

export type ParsedCreateFoodDiaryEntry = z.infer<typeof CreateFoodDiaryEntrySchema>;

// ─── Onboarding ───────────────────────────────────────────────────────────────

export const BirthDataSchema = z.object({
  dateTime: z.string(), // ISO 8601 format
  utcInstant: z.string().optional(),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  timezoneBasis: z
    .enum(["DERIVED_FROM_COORDINATES", "STORED_IANA_STRING", "ABSENT"])
    .optional(),
  location: z
    .union([
      z.string().trim().min(1).max(240),
      z.object({
        latitude: z.number(),
        longitude: z.number(),
      }),
    ])
    .optional(),
});

export const OnboardingRequestSchema = z.object({
  name: z.string().optional(),
  birthData: BirthDataSchema
});

export type ParsedOnboardingRequest = z.infer<typeof OnboardingRequestSchema>;

export const SkipOnboardingRequestSchema = z.object({
  skipNatal: z.literal(true),
});

export type ParsedSkipOnboardingRequest = z.infer<typeof SkipOnboardingRequestSchema>;

// ─── Commensal Request ────────────────────────────────────────────────────────

export const CommensalRelationshipSchema = z.enum([
  "self",
  "family",
  "friend",
  "partner",
  "colleague",
  "other",
]);

export const AddCommensalRequestSchema = z.object({
  name: z.string().min(1, "Name is required"),
  relationship: CommensalRelationshipSchema.optional(),
  birthData: BirthDataSchema,
});

export type ParsedAddCommensalRequest = z.infer<typeof AddCommensalRequestSchema>;

export const UpdateCommensalRequestSchema = z.object({
  name: z.string().min(1).optional(),
  relationship: CommensalRelationshipSchema.optional(),
}).refine((data) => data.name !== undefined || data.relationship !== undefined, {
  message: "At least one of name or relationship must be provided",
});

export type ParsedUpdateCommensalRequest = z.infer<typeof UpdateCommensalRequestSchema>;

export const CommensalRequestSchema = z.object({
  targetUserId: z.string().optional(),
  email: z.string().email().optional()
}).refine(data => data.targetUserId ?? data.email, {
  message: "Either targetUserId or email must be provided",
  path: ["targetUserId"]
});

// ─── Economy: Sync Credit, Debit & Swap ──────────────────────────────────────

export const TokenAmountValueSchema = z.union([z.number(), z.string()]);

export const SyncTokenAmountsSchema = z.object({
  spirit: TokenAmountValueSchema.optional(),
  essence: TokenAmountValueSchema.optional(),
  matter: TokenAmountValueSchema.optional(),
  substance: TokenAmountValueSchema.optional(),
});

export const TransactionSourceTypeSchema = z.enum([
  "daily_yield",
  "agents_yield",
  "agents_operation",
  "quest_reward",
  "purchase",
  "premium_purchase",
  "transmutation",
  "streak_bonus",
  "alchemical_log",
  "signup_grant",
  "admin",
  "mcp_top_up",
  "transit_attunement",
  "group_chat_quest",
  "duel_yield",
  "pentacle_conversion",
  "pentacle_conversion_refund",
  "recipe_ingestion",
  "restaurant_order",
  "restaurant_refund",
  "cosmic_recipe_refund",
  "mint_refund",
  "onchain_claim",
  "onchain_claim_refund",
  "practice_reward",
  "recipe_branch",
  "recipe_reflection",
  "vessel_experiment_catalyst",
]);

// Bidirectional parity with the canonical union in @/types/economy. Adding a
// source there without adding it here makes /api/economy/sync-credit 400 on a
// value the rest of the system considers valid — and the caller is the
// Planetary Agents repo, so the break would surface as a cross-repo outage,
// not a local test failure. Assignability in BOTH directions proves set
// equality, and it lives here rather than in a test because tsc excludes test
// files (ts-jest is transpile-only), where these would never be checked.
// Purely type-level — no runtime value, so it costs nothing at execution and
// adds no lint findings. A drift in either direction fails `tsc` here.
type _AssertTrue<T extends true> = T;
type _SourceEnumCoversUnion = _AssertTrue<
  TransactionSourceType extends z.infer<typeof TransactionSourceTypeSchema> ? true : false
>;
type _SourceUnionCoversEnum = _AssertTrue<
  z.infer<typeof TransactionSourceTypeSchema> extends TransactionSourceType ? true : false
>;

export const SyncCreditRequestSchema = z.object({
  userEmail: z.string().min(1, "userEmail is required"),
  amounts: SyncTokenAmountsSchema,
  source: TransactionSourceTypeSchema.optional(),
  idempotencyKey: z.string().min(1, "idempotencyKey is required"),
  metadata: z
    .object({
      planet: z.string().optional(),
      sign: z.string().optional(),
      degree: z.number().optional(),
      totalTokens: z.number().optional(),
      degreeAgentId: z.string().optional(),
    })
    .passthrough()
    .optional(),
});

export type ParsedSyncCreditRequest = z.infer<typeof SyncCreditRequestSchema>;

export const SyncDebitRequestSchema = z.object({
  userEmail: z.string().min(1, "userEmail is required"),
  amounts: SyncTokenAmountsSchema,
  operationType: z.string().optional(),
  source: z.string().optional(),
  idempotencyKey: z.string().min(1, "idempotencyKey is required"),
  metadata: z.record(z.string(), z.unknown()).optional(),
  /**
   * Cover a short axis by swapping the agent's surplus coins at live EEI
   * parity (the Swapping Bridge) before refusing with insufficient_funds.
   * Defaults to true; false restores the exact-basket-or-402 behaviour.
   */
  autoSwap: z.boolean().optional(),
});

export type ParsedSyncDebitRequest = z.infer<typeof SyncDebitRequestSchema>;

export const TokenTypeSchema = z.enum([
  "Spirit",
  "Essence",
  "Matter",
  "Substance",
]);

export const EconomySwapRequestSchema = z.object({
  fromToken: TokenTypeSchema,
  toToken: TokenTypeSchema,
  amount: z.number().positive("amount must be a positive number").finite(),
}).refine((data) => data.fromToken !== data.toToken, {
  message: "Cannot swap a token for itself",
  path: ["toToken"],
});

export type ParsedEconomySwapRequest = z.infer<typeof EconomySwapRequestSchema>;

/** A price on all four ESMS axes, as a client echoes back a quote it showed. */
const ShownCostSchema = z.object({
  spirit: z.number().nonnegative(),
  essence: z.number().nonnegative(),
  matter: z.number().nonnegative(),
  substance: z.number().nonnegative(),
});

export const EconomyPurchaseRequestSchema = z.object({
  shopItemSlug: z.string().min(1, "shopItemSlug is required"),
  idempotencyKey: z.string().optional(),
  /**
   * The price the buyer was shown (a quote's `liveCost`). When present, a live
   * price above it on any axis is refused with 409 `price_changed` and the new
   * quote, never charged. Absent, the purchase charges the live price as before.
   */
  maxCost: ShownCostSchema.optional(),
});

/**
 * POST /api/economy/transmute — the Transmutation Circle (ADR-018).
 * One door, four acts, discriminated by `action`. Fairness (the corridor),
 * funding and who may act are the service's to judge; this checks shape.
 */
const TransmuteAmountSchema = z
  .number()
  .finite()
  .positive("Amounts must be positive")
  .max(10_000, "Amounts may not exceed 10000");

export const TransmuteOfferActionSchema = z
  .object({
    action: z.literal("offer"),
    giveToken: TokenTypeSchema,
    giveAmount: TransmuteAmountSchema,
    wantToken: TokenTypeSchema,
    wantAmount: TransmuteAmountSchema,
    /** Direct the offer at one practitioner. */
    counterpartyId: z.string().uuid().optional(),
    /** Counter someone's offer (directed at its maker). */
    replyToOfferId: z.string().uuid().optional(),
    message: z.string().max(280).optional(),
    ttlHours: z.number().int().min(1).max(168).optional(),
    idempotencyKey: z.string().trim().min(8).max(160).optional(),
  })
  .refine((data) => data.giveToken !== data.wantToken, {
    message: "An offer must trade one coin for a different coin.",
    path: ["wantToken"],
  })
  .refine((data) => !(data.counterpartyId && data.replyToOfferId), {
    message: "Direct an offer at a practitioner OR counter an offer, not both.",
    path: ["replyToOfferId"],
  });

const TransmuteOfferRefSchema = z.object({ offerId: z.string().uuid() });

export const TransmuteRequestSchema = z.union([
  TransmuteOfferActionSchema,
  TransmuteOfferRefSchema.extend({ action: z.literal("accept") }),
  TransmuteOfferRefSchema.extend({ action: z.literal("cancel") }),
  TransmuteOfferRefSchema.extend({ action: z.literal("decline") }),
]);

export type ParsedTransmuteRequest = z.infer<typeof TransmuteRequestSchema>;

/**
 * POST /api/economy/sync-transmute — the same acts for agents, over the
 * shared sync secret. The acting agent and any counterparty are named by
 * email; `board` reads the Circle as that agent sees it.
 */
const AgentEmailSchema = z.string().trim().toLowerCase().email();

export const SyncTransmuteRequestSchema = z.union([
  z.object({ action: z.literal("board"), agentEmail: AgentEmailSchema }),
  z
    .object({
      action: z.literal("offer"),
      agentEmail: AgentEmailSchema,
      giveToken: TokenTypeSchema,
      giveAmount: TransmuteAmountSchema,
      wantToken: TokenTypeSchema,
      wantAmount: TransmuteAmountSchema,
      counterpartyEmail: AgentEmailSchema.optional(),
      counterpartyId: z.string().uuid().optional(),
      replyToOfferId: z.string().uuid().optional(),
      message: z.string().max(280).optional(),
      ttlHours: z.number().int().min(1).max(168).optional(),
      idempotencyKey: z.string().trim().min(8).max(160).optional(),
    })
    .refine((data) => data.giveToken !== data.wantToken, {
      message: "An offer must trade one coin for a different coin.",
      path: ["wantToken"],
    })
    .refine(
      (data) =>
        [data.counterpartyEmail, data.counterpartyId, data.replyToOfferId].filter(Boolean).length <= 1,
      { message: "Name at most one counterparty.", path: ["counterpartyEmail"] },
    ),
  z.object({ action: z.literal("accept"), agentEmail: AgentEmailSchema, offerId: z.string().uuid() }),
  z.object({ action: z.literal("cancel"), agentEmail: AgentEmailSchema, offerId: z.string().uuid() }),
  z.object({ action: z.literal("decline"), agentEmail: AgentEmailSchema, offerId: z.string().uuid() }),
]);

export type ParsedSyncTransmuteRequest = z.infer<typeof SyncTransmuteRequestSchema>;

export const PracticeTypeSchema = z.enum(PRACTICE_TYPES);

export const EconomyPracticeRequestSchema = z.object({
  type: PracticeTypeSchema,
  targetId: z.unknown().optional(),
});

export const EconomyShopPurchaseRequestSchema = z.object({
  itemId: z.string().min(1, "itemId is required"),
  nonce: z.union([z.string(), z.number()]).optional(),
  txHash: z.string().optional(),
  signature: z.string().optional(),
  deadline: z
    .union([
      z.string().regex(/^\d+$/, "deadline must be a numeric timestamp string"),
      z.number().int().nonnegative("deadline must be a non-negative integer"),
    ])
    .optional(),
});

export type ParsedEconomyShopPurchaseRequest = z.infer<
  typeof EconomyShopPurchaseRequestSchema
>;

/**
 * Lenient metadata schema matching QuestEventMetadata's `[key: string]: unknown`
 * (QuestService.ts:86).
 *
 * Uses `.passthrough().nullish()` to safely accept external metadata (e.g. from
 * planetary-agents) without failing the request on extra/nested fields (such as agentProfile).
 * `broadcastMasterQuestReward` explicitly constructs its persisted record instead of
 * spreading, preventing nested objects from polluting storage.
 */
export const QuestEventMetadataSchema = z
  .object({
    agentName: z.string().optional(),
    sacredStat: z.string().optional(),
    planetarySignature: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough()
  .nullish();

export const EconomySyncEventRequestSchema = z.object({
  userEmail: z
    .string()
    .trim()
    .min(1, "userEmail is required")
    .max(200, "userEmail exceeds maximum length"),
  event: z
    .string()
    .trim()
    .min(1, "event is required")
    .max(100, "event exceeds maximum length"),
  metadata: QuestEventMetadataSchema,
});

export type ParsedEconomySyncEventRequest = z.infer<
  typeof EconomySyncEventRequestSchema
>;

// ─── Recipe Mint Envelope ───────────────────────────────────────────────────

export const RecipeMintRequestEnvelopeSchema = z.object({
  recipe: z.record(z.string(), z.unknown()),
});

export type ParsedRecipeMintRequestEnvelope = z.infer<
  typeof RecipeMintRequestEnvelopeSchema
>;

// ─── Checkout & Stripe ───────────────────────────────────────────────────────

export const CheckoutPreflightRequestSchema = z.object({
  source: z.string().optional(),
  items: z.array(z.unknown()),
  cartType: z.enum(["fresh", "standard"]).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type ParsedCheckoutPreflightRequest = z.infer<
  typeof CheckoutPreflightRequestSchema
>;

export const StripeCheckoutTokensRequestSchema = z.object({
  sku: z.string().min(1, "Missing or invalid token package SKU"),
});

export type ParsedStripeCheckoutTokensRequest = z.infer<
  typeof StripeCheckoutTokensRequestSchema
>;

// ─── User Profile Update ──────────────────────────────────────────────────────

export const UserProfileUpdateSchema = z.object({
  userId: z.string().optional(),
  name: z.string().optional(),
  birthData: BirthDataSchema.optional(),
  natalChart: z.record(z.string(), z.unknown()).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
}).passthrough();

export const PlanetPatchSchema = z
  .object({
    name: z.string().optional(),
    sign: z.string().optional(),
    position: z.number().optional(),
  })
  .passthrough();

export const NatalChartPatchSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    birthData: BirthDataSchema.optional(),
    planets: z.array(PlanetPatchSchema).optional(),
    ascendant: z.string().optional(),
    planetaryPositions: z.record(z.string(), z.string()).optional(),
    dominantElement: z.string().optional(),
    dominantModality: z.string().optional(),
    elementalBalance: z
      .object({
        Fire: z.number().optional(),
        Water: z.number().optional(),
        Earth: z.number().optional(),
        Air: z.number().optional(),
      })
      .passthrough()
      .optional(),
    alchemicalProperties: z
      .object({
        Spirit: z.number().optional(),
        Essence: z.number().optional(),
        Matter: z.number().optional(),
        Substance: z.number().optional(),
      })
      .passthrough()
      .optional(),
    calculatedAt: z.string().optional(),
  })
  .passthrough();

// ─── Batch 1B: Social, Tables, Feed & Groups ───────────────────────────────

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FollowTargetRequestSchema = z.object({
  targetUserId: z.string().regex(UUID_REGEX, "targetUserId must be a valid UUID").optional(),
});
export type ParsedFollowTargetRequest = z.infer<typeof FollowTargetRequestSchema>;

export const FeedReactionKindSchema = z.enum(["spark", "fire", "water", "earth", "air"]);

export const FeedReactionRequestSchema = z.object({
  eventId: z.string().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "eventId is required",
  ),
  kind: z
    .preprocess(
      (val) =>
        typeof val === "string" && ["spark", "fire", "water", "earth", "air"].includes(val)
          ? val
          : "spark",
      FeedReactionKindSchema,
    )
    .default("spark"),
});
export type ParsedFeedReactionRequest = z.infer<typeof FeedReactionRequestSchema>;

export const FeedCommentRequestSchema = z.object({
  eventId: z.string().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "eventId is required",
  ),
  body: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 1 && s.length <= 1000, {
      message: "A comment must be 1–1000 characters.",
    }),
});
export type ParsedFeedCommentRequest = z.infer<typeof FeedCommentRequestSchema>;

export const FeedCommentReportRequestSchema = z.object({
  reason: z.enum(["spam", "harassment", "inappropriate", "other"], {
    message: "A valid reason is required",
  }),
  detail: z.string().trim().max(1000).optional().nullable(),
});
export type ParsedFeedCommentReportRequest = z.infer<
  typeof FeedCommentReportRequestSchema
>;

export const FeedShareTypeSchema = z.enum(["menu", "recipe", "preferences", "cooked"]);

export const FeedShareRequestSchema = z.object({
  shareType: FeedShareTypeSchema,
  shareName: z.boolean().optional(),
  shareIdentity: z.boolean().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});
export type ParsedFeedShareRequest = z.infer<typeof FeedShareRequestSchema>;

export const CommensalAcceptRequestSchema = z.object({
  commensalshipId: z.string().min(1, "commensalshipId is required"),
});
export type ParsedCommensalAcceptRequest = z.infer<
  typeof CommensalAcceptRequestSchema
>;

export const CommensalRejectRequestSchema = z.object({
  commensalshipId: z.string().min(1, "commensalshipId is required"),
});
export type ParsedCommensalRejectRequest = z.infer<
  typeof CommensalRejectRequestSchema
>;

export const CommensalBlockRequestSchema = z
  .object({
    commensalshipId: z.string().min(1).optional(),
    targetUserId: z.string().min(1).optional(),
    action: z
      .enum(["block", "unblock"], {
        message: "action must be 'block' or 'unblock'",
      })
      .default("block"),
  })
  .refine((data) => Boolean(data.commensalshipId || data.targetUserId), {
    message: "commensalshipId or targetUserId is required",
  });
export type ParsedCommensalBlockRequest = z.infer<
  typeof CommensalBlockRequestSchema
>;

export const CreateDiningGroupRequestSchema = z.object({
  name: z.string().trim().min(1, "name and memberIds array are required"),
  memberIds: z.array(z.string(), {
    message: "name and memberIds array are required",
  }),
});
export type ParsedCreateDiningGroupRequest = z.infer<
  typeof CreateDiningGroupRequestSchema
>;

export const UpdateDiningGroupRequestSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    memberIds: z.array(z.string()).optional(),
  })
  .refine((data) => data.name !== undefined || data.memberIds !== undefined, {
    message: "At least one of name or memberIds must be provided",
  });
export type ParsedUpdateDiningGroupRequest = z.infer<
  typeof UpdateDiningGroupRequestSchema
>;

export const GroupRecommendationsRequestSchema = z.object({
  commensalIds: z.array(z.string()).optional().default([]),
  linkedUserIds: z.array(z.string()).optional().default([]),
  strategy: z.string().optional().default("average"),
});
export type ParsedGroupRecommendationsRequest = z.infer<
  typeof GroupRecommendationsRequestSchema
>;

export const SaveGuestSchema = z.object({
  name: z.string().min(1, "Guest name is required"),
  relationship: z.string().optional(),
  birthData: BirthDataSchema,
  natalChart: z.custom<NatalChart>(
    (n) =>
      Boolean(
        n &&
          typeof n === "object" &&
          "dominantElement" in n &&
          "elementalBalance" in n,
      ),
    "natalChart incomplete",
  ),
});
export type ParsedSaveGuest = z.infer<typeof SaveGuestSchema>;

export const CommensalSaveGroupRequestSchema = z.object({
  groupName: z
    .string()
    .trim()
    .min(1, "groupName is required")
    .max(100, "groupName must be at most 100 characters"),
  guests: z
    .array(SaveGuestSchema, {
      message: "guests array must not be empty",
    })
    .min(1, "guests array must not be empty")
    .max(12, "Cannot save a group with more than twelve guests"),
});
export type ParsedCommensalSaveGroupRequest = z.infer<
  typeof CommensalSaveGroupRequestSchema
>;

export const PushPreferenceRequestSchema = z.object({
  enabled: z.boolean().optional(),
});
export type ParsedPushPreferenceRequest = z.infer<
  typeof PushPreferenceRequestSchema
>;

export const PushSubscribeRequestSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().refine((u) => u.startsWith("https://"), {
      message: "A valid subscription is required",
    }),
    keys: z.object({
      p256dh: z.string().min(1, "A valid subscription is required"),
      auth: z.string().min(1, "A valid subscription is required"),
    }),
  }),
});
export type ParsedPushSubscribeRequest = z.infer<
  typeof PushSubscribeRequestSchema
>;

export const PushUnsubscribeRequestSchema = z.object({
  endpoint: z.string().min(1, "endpoint is required"),
});
export type ParsedPushUnsubscribeRequest = z.infer<
  typeof PushUnsubscribeRequestSchema
>;

export const PremiumTableRequestSchema = z.object({
  hostData: z.custom<NatalChart>(
    (val) => Boolean(val && typeof val === "object" && "birthData" in val),
    "Missing birth data for Host",
  ),
  friendData: z.custom<NatalChart>(
    (val) => Boolean(val && typeof val === "object" && "birthData" in val),
    "Missing birth data for Friend",
  ),
});
export type ParsedPremiumTableRequest = z.infer<
  typeof PremiumTableRequestSchema
>;

export const GroupBackendProxyRequestSchema = z
  .object({
    members: z.array(z.unknown()).min(2, "Group must have at least 2 members"),
  })
  .passthrough();
export type ParsedGroupBackendProxyRequest = z.infer<
  typeof GroupBackendProxyRequestSchema
>;

export const NatalPlanetInputSchema = z.object({
  sign: z.string(),
  degree: z.number(),
  retrograde: z.boolean().optional(),
  house: z.number().optional(),
});
export type ParsedNatalPlanetInput = z.infer<typeof NatalPlanetInputSchema>;

export const SynastryRequestSchema = z.object({
  viewer: z.object({
    id: z.string().optional(),
    natalChart: z.object({
      planets: z.record(z.string(), NatalPlanetInputSchema),
      ascendant: z.union([z.number(), NatalPlanetInputSchema]).optional(),
      midheaven: z.union([z.number(), NatalPlanetInputSchema]).optional(),
    }),
  }),
});
export type ParsedSynastryRequest = z.infer<typeof SynastryRequestSchema>;


// ─── Alchm Quantities API (/api/alchm-quantities) ───────────────────────────

const EsmsQuantitiesSchema = z.object({
  Spirit: z.number(),
  Essence: z.number(),
  Matter: z.number(),
  Substance: z.number(),
});

const EsmsKineticsSchema = z.object({
  Spirit: z.number(),
  Essence: z.number(),
  Matter: z.number(),
  Substance: z.number(),
});

const StatSummarySchema = z.object({
  mean: z.number(),
  variance: z.number(),
  stdDev: z.number()
});

const HistoricalContextSchema = z.object({
  timeframeDays: z.number(),
  dataPoints: z.number(),
  metrics: z.object({
    Spirit: StatSummarySchema,
    Essence: StatSummarySchema,
    Matter: StatSummarySchema,
    Substance: StatSummarySchema,
    heat: StatSummarySchema,
    entropy: StatSummarySchema,
    reactivity: StatSummarySchema,
    kalchm: StatSummarySchema,
    monica: StatSummarySchema,
    charge: StatSummarySchema,
    power: StatSummarySchema,
    currentFlow: StatSummarySchema,
  })
});

export const AlchmQuantitiesApiResponseSchema = z.object({
  success: z.literal(true),
  timestamp: z.string(),
  quantities: EsmsQuantitiesSchema.extend({
    ANumber: z.number(),
    DayEssence: z.number(),
    NightEssence: z.number(),
  }),
  dominantElement: z.string(),
  isDiurnal: z.boolean(),
  heat: z.number(),
  entropy: z.number(),
  reactivity: z.number(),
  energy: z.number(),
  kalchm: z.number(),
  monica: z.number(),
  // Present only when the result is not fully live (silent astronomy fallbacks
  // or a degenerate monica). Absent on healthy payloads — purely additive.
  degraded: z.object({
    reasons: z.array(z.string()),
  }).optional(),
  kinetics: z.object({
    velocity: EsmsKineticsSchema,
    acceleration: EsmsKineticsSchema,
    momentum: EsmsKineticsSchema,
    reactivity: z.number(),
    entropy: z.number(),
    power: z.number(),
  }),
  circuit: z.object({
    charge: z.number(),
    potentialDifference: z.number(),
    currentFlow: z.number(),
    power: z.number(),
    inertia: z.number(),
    forceMagnitude: z.number(),
    forceClassification: z.enum(["accelerating", "decelerating", "balanced"]),
    thermalDirection: z.enum(["heating", "cooling", "stable"]),
    primaryElement: z.string(),
    elementalBalance: ElementalPropertiesSchema,
    esmsBalance: EsmsQuantitiesSchema,
  }),
  alchemical: EsmsQuantitiesSchema,
  planetaryMomentum: z.record(z.string(), z.number()),
  historicalContext: HistoricalContextSchema.optional(),
  vectorCircuit: z.object({
    esmsField: z.record(z.string(), z.object({ x: z.number(), y: z.number(), z: z.number() })),
    esmsForce: z.record(z.string(), z.object({ x: z.number(), y: z.number(), z: z.number() })),
    esmsMagnitude: EsmsQuantitiesSchema,
    omega: z.number(),
    capacitance: z.number(),
    inductance: z.number(),
    resistance: z.number(),
    inductiveReactance: z.number(),
    capacitiveReactance: z.number(),
    reactance: z.number(),
    impedance: z.number(),
    phaseAngle: z.number(),
    powerFactor: z.number(),
    acCurrent: z.number(),
    realPower: z.number(),
    reactivePower: z.number(),
    apparentPower: z.number(),
    dominantState: z.enum(["capacitive", "inductive", "resistive"]),
    applyingStrength: z.number(),
    separatingStrength: z.number(),
    aspectCount: z.number(),
  }).optional(),
  crossVerification: z.object({
    success: z.boolean(),
    backendUrl: z.string(),
    localQuantities: EsmsQuantitiesSchema,
    backendQuantities: EsmsQuantitiesSchema,
    discrepancy: EsmsQuantitiesSchema,
    status: z.enum(["verified", "rectified", "discrepant", "failed"]),
    error: z.string().optional(),
  }).optional(),
});

export type AlchmQuantitiesApiResponse = z.infer<
  typeof AlchmQuantitiesApiResponseSchema
>;

// ─── Batch 1C: Recipe, Menu Planning & AI Generation Endpoints ──────────────

export const IgniteRequestSchema = z.object({
  dob: z.string().min(1, "Date of Birth is required"),
  city: z.string().min(1, "City is required"),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  timezone: z.string().optional(),
});
export type ParsedIgniteRequest = z.infer<typeof IgniteRequestSchema>;

export const NanobananaGenerateRequestSchema = z.object({
  title: z.string().trim().min(1, "Missing recipe title."),
  description: z.string().trim().optional(),
});
export type ParsedNanobananaGenerateRequest = z.infer<
  typeof NanobananaGenerateRequestSchema
>;

export const RecipesQueryBodySchema = z.object({
  element: z.string().optional(),
  cuisine: z.string().optional(),
  search: z.string().optional(),
  // No ceiling and no default: the catalog is never capped. Without a limit
  // the response carries every recipe.
  limit: z.coerce.number().int().min(1).optional(),
  offset: z.coerce.number().int().min(0).optional().default(0),
});
export type ParsedRecipesQueryBody = z.infer<typeof RecipesQueryBodySchema>;

export const RecipeRefineRequestSchema = z.object({
  cuisine: z.string().trim().optional(),
});
export type ParsedRecipeRefineRequest = z.infer<typeof RecipeRefineRequestSchema>;

export const RecipeExtractJsonBodySchema = z.object({
  text: z.string().optional(),
});
export type ParsedRecipeExtractJsonBody = z.infer<typeof RecipeExtractJsonBodySchema>;

export const GenerateRecommendationsRequestSchema = z.object({
  dayOfWeek: z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
  ]),
  astroState: z.custom<AstrologicalState>(
    (val): boolean => Boolean(val && typeof val === "object" && !Array.isArray(val)),
    "astroState must be an object",
  ),
  options: z
    .custom<DayRecommendationOptions>(
      (val): boolean => Boolean(val && typeof val === "object" && !Array.isArray(val)),
      "options must be an object",
    )
    .optional(),
  retryToken: z.string().optional(),
});
export type ParsedGenerateRecommendationsRequest = z.infer<
  typeof GenerateRecommendationsRequestSchema
>;

export const RitualCookingInstructionRequestSchema = z.object({
  recipe_id: z.string().optional(),
});
export type ParsedRitualCookingInstructionRequest = z.infer<
  typeof RitualCookingInstructionRequestSchema
>;

export const UserRecipeInteractionSchema = z.object({
  madeIt: z.boolean().optional().default(false),
  rating: z.coerce.number().min(0).max(5).optional().default(0),
  review: z.string().max(500).optional().default(""),
});
export type ParsedUserRecipeInteraction = z.infer<typeof UserRecipeInteractionSchema>;

export const BulkImportMealPlanEntrySchema = z.object({
  recipeId: z.string().min(1),
  recipeName: z.string().nullable().optional(),
  date: z.string().min(1),
  mealType: z.string().nullable().optional(),
  servings: z.number().int().optional().default(1),
});

export const UserMealPlanPostSchema = z.object({
  bulkImport: z.array(BulkImportMealPlanEntrySchema).optional(),
  recipeId: z.string().optional(),
  recipeName: z.string().nullable().optional(),
  date: z.string().optional(),
  mealType: z.string().nullable().optional(),
  servings: z.number().int().optional(),
});
export type ParsedUserMealPlanPost = z.infer<typeof UserMealPlanPostSchema>;

export const FoodDiaryRatingSchema = z.object({
  rating: z.number().min(0).max(5).refine((r) => (r * 2) % 1 === 0, {
    message: "rating must be in 0.5 increments",
  }),
  moodTags: z.array(z.string()).optional(),
  wouldEatAgain: z.boolean().optional(),
});
export type ParsedFoodDiaryRating = z.infer<typeof FoodDiaryRatingSchema>;

export const UpdateFoodLabEntryBodySchema = z.object({
  dishName: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  notes: z.string().optional(),
  recipeName: z.string().optional(),
  cuisineType: z.string().optional(),
  cookingMethod: z.string().optional(),
  cookedAt: z.string().datetime().optional(),
  photos: z
    .array(
      z.object({
        dataUrl: z.string(),
        caption: z.string().optional(),
        uploadedAt: z.string().datetime(),
      }),
    )
    .optional(),
  elementalTags: z.record(z.string(), z.number().finite()).optional(),
  alchemicalTags: z.record(z.string(), z.number().finite()).optional(),
  planetaryContext: z.record(z.string(), z.unknown()).optional(),
  rating: z.number().finite().optional(),
  tags: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
});
export type ParsedUpdateFoodLabEntryBody = z.infer<typeof UpdateFoodLabEntryBodySchema>;

export const RestaurantsDiscoverRequestSchema = z.object({
  cuisine: z.string().optional(),
  latitude: z.union([z.number(), z.string()]).optional(),
  longitude: z.union([z.number(), z.string()]).optional(),
  radius: z.union([z.number(), z.string()]).optional(),
  limit: z.union([z.number(), z.string()]).optional(),
});
export type ParsedRestaurantsDiscoverRequest = z.infer<
  typeof RestaurantsDiscoverRequestSchema
>;

export const RestaurantsSearchRequestSchema = z.object({
  cuisineType: z.string().optional(),
  latitude: z.union([z.number(), z.string()]).optional(),
  longitude: z.union([z.number(), z.string()]).optional(),
  radius: z.union([z.number(), z.string()]).optional(),
  limit: z.union([z.number(), z.string()]).optional(),
});
export type ParsedRestaurantsSearchRequest = z.infer<
  typeof RestaurantsSearchRequestSchema
>;

export const RestaurantOnboardRequestSchema = z.object({
  restaurantId: z.string().optional(),
  name: z.string().trim().min(1, "Restaurant name is required"),
  email: z.string().email().optional(),
  businessType: z.string().optional(),
  externalProvider: z.string().optional(),
  externalId: z.string().optional(),
  menuUrl: z.string().url().optional(),
});
export type ParsedRestaurantOnboardRequest = z.infer<
  typeof RestaurantOnboardRequestSchema
>;

export const InstacartPriceEstimateItemSchema = z.union([
  z.string().min(1, "Item string cannot be empty"),
  z.object({
    name: z.string().min(1, "Item name is required"),
    display_text: z.string().optional(),
    product_ids: z.array(z.number()).optional(),
    upcs: z.array(z.string()).optional(),
    line_item_measurements: z
      .array(
        z.object({
          quantity: z.number(),
          unit: z.string(),
        }),
      )
      .optional(),
  }),
]);

export const InstacartPriceEstimateRequestSchema = z.object({
  line_items: z.array(InstacartPriceEstimateItemSchema).min(1, "Missing line_items"),
});
export type ParsedInstacartPriceEstimateRequest = z.infer<
  typeof InstacartPriceEstimateRequestSchema
>;

export const InstacartShoppingListBodySchema = z
  .object({
    title: z.string().optional(),
    line_items: z
      .array(
        z.object({
          name: z.string().min(1, "Item name is required"),
          quantity: z.number().optional(),
          unit: z.string().optional(),
          display_text: z.string().optional(),
          line_item_measurements: z
            .array(
              z.object({
                quantity: z.number(),
                unit: z.string(),
              }),
            )
            .optional(),
        }),
      )
      .optional(),
    ingredients: z.array(z.string()).optional(),
  })
  .refine(
    (data): boolean =>
      (data.line_items !== undefined && data.line_items.length > 0) ||
      (data.ingredients !== undefined && data.ingredients.length > 0),
    { message: "No items provided" },
  );
export type ParsedInstacartShoppingListBody = z.infer<
  typeof InstacartShoppingListBodySchema
>;

// ⚠️ Every key here is `.optional()` DELIBERATELY. Under zod 4 a bare
// `z.unknown()` object key is REQUIRED — `safeParse({})` fails with
// `expected: "nonoptional"` — unlike zod 3, where it was implicitly optional.
// These 17 fields were all `?:` on the `RestaurantOrderBody` interface this
// schema replaced, so dropping `.optional()` 400s every realistic payload on
// the ESMS restaurant-settlement path. The route normalises each value through
// `text()` / `currency()` / `normalizeCustomerInfo()`, which already handle
// `undefined`; this schema's job is shape, not presence.
export const RestaurantOrderBodySchema = z
  .object({
    cuisineType: z.unknown().optional(),
    provider: z.unknown().optional(),
    restaurant: z
      .object({
        id: z.unknown().optional(),
        name: z.unknown().optional(),
        url: z.unknown().optional(),
        stripeConnectedAccountId: z.unknown().optional(),
      })
      .optional(),
    order: z
      .object({
        amountCents: z.unknown().optional(),
        currency: z.unknown().optional(),
        description: z.unknown().optional(),
        items: z.unknown().optional(),
        splitMode: z.unknown().optional(),
        orderType: z.unknown().optional(),
        customer: z.unknown().optional(),
        deliveryAddress: z.unknown().optional(),
        specialInstructions: z.unknown().optional(),
        preparationTime: z.unknown().optional(),
        paymentMethod: z.unknown().optional(),
      })
      .optional(),
  })
  .passthrough();
export type ParsedRestaurantOrderBody = z.infer<typeof RestaurantOrderBodySchema>;

// ─── Account & Billing ────────────────────────────────────────────────────────

export const AccountMcpTopUpRequestSchema = z.object({
  sku: z.string().min(1, "sku is required"),
});

export const AccountMintApiKeyRequestSchema = z.object({
  name: z.string().trim().min(1, "`name` is required"),
  scopes: z.unknown().optional(),
  expiresAt: z.unknown().optional(),
});

export const AccountLinkPrivyRequestSchema = z.object({
  privyToken: z.string().trim().min(1, "`privyToken` is required"),
});

export const SubscriptionTrackUsageRequestSchema = z.object({
  feature: z.string().min(1, "Missing feature parameter"),
});

// ─── Quests ──────────────────────────────────────────────────────────────────

export const QuestReportEventRequestSchema = z.object({
  event: z.string().min(1, "event is required and must be a string"),
});

export const QuestClaimRewardRequestSchema = z.object({
  questSlug: z.string().min(1, "questSlug is required"),
  periodStart: z.string().nullable().optional(),
});

// ─── User Profile & Cosmic Identity ──────────────────────────────────────────

export const CreateUserChartRequestSchema = z.object({
  label: z.string().min(1, "label is required"),
  birthData: BirthDataSchema,
});

export const UserIdentityPreferencesRequestSchema = z.object({
  shareIdentity: z.boolean(),
});

export const UserAvatarUploadRequestSchema = z.object({
  photoDataUrl: z.string().min(1, "photoDataUrl is required"),
});

export const UserDietaryPreferencesRequestSchema = z.object({
  preferences: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]),
});

export const UserKitchenSettingsRequestSchema = z.object({
  kitchenElevationM: z
    .union([z.number(), z.string().regex(/^-?\d+(\.\d+)?$/).transform(Number)])
    .nullable()
    .optional()
    .refine(
      (val) => val === undefined || val === null || (Number.isFinite(val) && val >= -500 && val <= 9000),
      { message: "kitchenElevationM must be a number within -500..9000 metres" },
    ),
  kitchenElevationBasis: z.string().nullable().optional(),
  kitchenSettings: z.record(z.string(), z.unknown()).optional(),
  recipeAdjustments: z.array(z.unknown()).optional(),
});

export const UserProfileLayoutRequestSchema = z.object({
  layout: z.array(z.unknown()),
});

export const TasteInteractionTypeSchema = z.enum([
  "recipe_view",
  "recipe_save",
  "recipe_cook",
  "ingredient_select",
  "cooking_method",
  "planetary_query",
  "food_diary_entry",
  "food_rating",
]);

export const UserTasteGraphRecordRequestSchema = z.object({
  type: TasteInteractionTypeSchema,
  payload: z.record(z.string(), z.unknown()).optional(),
  context: z.record(z.string(), z.unknown()).optional(),
  weight: z.number().optional(),
});

export const TasteVerdictSchema = z.enum(["love", "block"]);

export const UserTasteCorrectionsSchema = z.object({
  cuisines: z.record(z.string(), TasteVerdictSchema).optional(),
  ingredients: z.record(z.string(), TasteVerdictSchema).optional(),
  methods: z.record(z.string(), TasteVerdictSchema).optional(),
  planets: z.record(z.string(), TasteVerdictSchema).optional(),
});

// ─── Sessions & Onboarding ───────────────────────────────────────────────────

export const CreateSessionRequestSchema = z.object({
  name: z.string().optional(),
  memberIds: z.array(z.string()).min(1, "At least 1 member ID is required"),
  strategy: z.string().optional(),
});

const WAITLIST_EMAIL_PATTERN = /^[^\s@,;:<>()[\]\\"]+@[^\s@,;:<>()[\]\\"]+\.[A-Za-z]{2,}$/;

export const WaitlistSignupRequestSchema = z.object({
  email: z
    .string()
    .max(254)
    .transform((val) => val.trim().replace(/^<|>$/g, "").toLowerCase())
    .refine((val) => WAITLIST_EMAIL_PATTERN.test(val), { message: "A valid email is required" }),
  name: z.string().max(80).optional(),
  source: z.string().max(64).optional(),
  event: z.string().max(120).nullable().optional(),
});

// ─── Admin & Composite Calculations ──────────────────────────────────────────

export const AdminUpdateUserRequestSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.string().optional(),
});

export const AdminUpdateUserStatusRequestSchema = z.object({
  isActive: z.boolean(),
});

export const AdminGrantTokensRequestSchema = z.object({
  credits: z
    .array(
      z.object({
        tokenType: TokenTypeSchema,
        amount: z.number().positive().max(10_000),
      }),
    )
    .min(1)
    .max(4),
  idempotencyKey: z.string().min(8).max(200),
  description: z.string().max(500).optional(),
});

export const AdminRestaurantSettlementRequestSchema = z.object({
  orderId: z.string().min(8).max(120),
  action: z.enum(["retry", "refund"]),
});

export const AdeptTableRequestSchema = PremiumTableRequestSchema;

// ─── Batch 1: Public / Guest-Facing Inbound Request Schemas ──────────────────

export const FeedEventIngestSchema = z.object({
  agentEmail: z.string().trim().min(1).max(320),
  eventType: z.string().trim().min(1).max(50),
  agentDisplayName: z.string().trim().max(120).optional(),
  metadataPayload: z.record(z.string(), z.unknown()).optional().default({}),
});
export type FeedEventIngestRequest = z.infer<typeof FeedEventIngestSchema>;

export const PlanetaryPositionsRequestSchema = z.object({
  year: z.number().int().optional(),
  month: z.number().int().min(1).max(12).optional(),
  day: z.number().int().min(1).max(31).optional(),
  date: z.number().int().min(1).max(31).optional(),
  hour: z.number().int().min(0).max(23).optional(),
  minute: z.number().int().min(0).max(59).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});
export type PlanetaryPositionsRequest = z.infer<typeof PlanetaryPositionsRequestSchema>;

export const PlanetaryRectificationRequestSchema = z.object({
  date: z.string().optional(),
  birthDate: z.string().optional(),
  latitude: z.union([z.number(), z.string()]).optional(),
  longitude: z.union([z.number(), z.string()]).optional(),
});
export type PlanetaryRectificationRequest = z.infer<typeof PlanetaryRectificationRequestSchema>;

export const PhilosophersStonePositionsRequestSchema = z.object({
  date: z.string().optional(),
  year: z.number().int().optional(),
  month: z.number().int().min(1).max(12).optional(),
  day: z.number().int().min(1).max(31).optional(),
  hour: z.number().int().min(0).max(23).optional(),
  minute: z.number().int().min(0).max(59).optional(),
  customPlanets: z.record(z.string(), z.unknown()).optional(),
});
export type PhilosophersStonePositionsRequest = z.infer<typeof PhilosophersStonePositionsRequestSchema>;

export const PersonalizedRecommendationsRequestSchema = z.object({
  includeChartAnalysis: z.boolean().optional(),
});
export type PersonalizedRecommendationsRequest = z.infer<typeof PersonalizedRecommendationsRequestSchema>;

export const TransmutationRecommendationsRequestSchema = z.object({
  alchemicalQuantities: z.record(z.string(), z.unknown()).optional(),
  location: z.object({
    latitude: z.number().optional(),
    longitude: z.number().optional(),
  }).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  lat: z.number().optional(),
  Spirit: z.number().optional(),
  Essence: z.number().optional(),
  Matter: z.number().optional(),
  Substance: z.number().optional(),
  spirit_score: z.number().optional(),
  essence_score: z.number().optional(),
  matter_score: z.number().optional(),
  substance_score: z.number().optional(),
}).passthrough();
export type TransmutationRecommendationsRequest = z.infer<typeof TransmutationRecommendationsRequestSchema>;

// ─── Batch 2: Agent & Menu Workflows Inbound Request Schemas ─────────────────

export const AgentWeeklyMenuRequestSchema = z.object({
  agentEmail: z.string().optional(),
  agentSlug: z.string().optional(),
  agentDisplayName: z.string().optional(),
  weekStartDate: z.string().optional(),
  meals: z.array(z.unknown()).optional(),
  // No `nutritionalTotals`: an agent's flat, model-estimated totals are stripped
  // here and never stored (owner ruling 2026-09-27).
  groceryList: z.array(z.unknown()).optional(),
  inventory: z.unknown().optional(),
  weeklyBudget: z.number().optional(),
  status: z.string().optional(),
  shareToFeed: z.boolean().optional(),
  title: z.string().optional(),
  menuTitle: z.string().optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
  planetaryFocus: z.string().optional(),
  dietaryFocus: z.string().optional(),
  planetarySignature: z.record(z.string(), z.unknown()).optional(),
  featuredMeals: z.array(z.unknown()).optional(),
  idempotencyKey: z.string().optional(),
}).passthrough();
export type AgentWeeklyMenuRequest = z.infer<typeof AgentWeeklyMenuRequestSchema>;

export const AgentGroupChatRequestSchema = z.object({
  agents: z.array(
    z.object({
      id: z.string().min(1),
      planet: z.string().optional(),
      sign: z.string().optional(),
      degree: z.number().optional(),
      name: z.string().optional(),
    }).passthrough(),
  ).optional(),
  transit: z.object({
    aspect: z.string().optional(),
    key: z.string().optional(),
    label: z.string().optional(),
  }).nullable().optional(),
  source: z.string().optional(),
});
export type AgentGroupChatRequest = z.infer<typeof AgentGroupChatRequestSchema>;

// ─── Batch 3: External Integrations & Lab Inbound Request Schemas ───────────

export const FoodLabUploadFormDataSchema = z.custom<FormData>(
  (val) => typeof val === "object" && val !== null && "get" in val,
  { message: "Must be FormData" },
);

export const InstacartRecipeRequestSchema = z.object({
  title: z.string().min(1),
  ingredients: z.array(z.any()).min(1),
  author: z.string().optional(),
  image_url: z.string().optional(),
  instructions: z.array(z.string()).optional(),
  servings: z.number().optional(),
  cooking_time_minutes: z.number().optional(),
  prep_time_minutes: z.number().optional(),
  external_reference_id: z.string().optional(),
  inventory: z.array(z.string()).optional(),
}).passthrough();
export type ParsedInstacartRecipeRequest = z.infer<typeof InstacartRecipeRequestSchema>;

export const AmazonFeedbackRequestSchema = z.object({
  ingredientName: z.string().trim().min(1).max(200),
  asin: z.string().trim().toUpperCase(),
});
export type AmazonFeedbackRequest = z.infer<typeof AmazonFeedbackRequestSchema>;

export const AmazonSearchBatchRequestSchema = z.object({
  ingredients: z.array(z.unknown()),
});
export type AmazonSearchBatchRequest = z.infer<typeof AmazonSearchBatchRequestSchema>;

export const InternalRevalidateRequestSchema = z.object({
  paths: z.array(z.unknown()).optional(),
}).nullable().optional();
export type InternalRevalidateRequest = z.infer<typeof InternalRevalidateRequestSchema>;

// ─── Batch 4: Admin Endpoints Inbound Request Schemas ────────────────────────

export const AdminAgentSyncRequestSchema = z.object({
  agentId: z.string().optional(),
  email: z.string().optional(),
  all: z.boolean().optional(),
});
export type AdminAgentSyncRequest = z.infer<typeof AdminAgentSyncRequestSchema>;

export const AdminResolveChatReportRequestSchema = z.object({
  status: z.enum(["reviewed", "dismissed", "actioned"]),
});
export type AdminResolveChatReportRequest = z.infer<typeof AdminResolveChatReportRequestSchema>;

export const AdminEnvironmentSeedRequestSchema = z.object({
  locations: z.array(
    z.object({
      latitude: z.number(),
      longitude: z.number(),
      label: z.string().optional(),
    }),
  ).min(1).max(5),
});
export type AdminEnvironmentSeedRequest = z.infer<typeof AdminEnvironmentSeedRequestSchema>;

export const AdminResolveCommentReportRequestSchema = z.object({
  status: z.enum(["open", "reviewed", "dismissed", "actioned"]),
  commentId: z.string().optional(),
  deleteComment: z.boolean().optional(),
});
export type AdminResolveCommentReportRequest = z.infer<typeof AdminResolveCommentReportRequestSchema>;

export const AdminSlowQueryThresholdRequestSchema = z.object({
  ms: z.coerce.number().min(5).max(60_000),
});
export type AdminSlowQueryThresholdRequest = z.infer<typeof AdminSlowQueryThresholdRequestSchema>;

export const AdminPlanetarySyncRequestSchema = z.object({
  action: z.enum(["sync-all", "sync-one"]),
  agentEmail: z.string().optional(),
  agentId: z.string().optional(),
});
export type AdminPlanetarySyncRequest = z.infer<typeof AdminPlanetarySyncRequestSchema>;

export const AdminSendTestEmailRequestSchema = z.object({
  to: z.string().email().optional(),
  name: z.string().optional(),
  dominantElement: z.string().optional(),
  type: z.enum(["welcome", "admin", "login", "bulletin"]).optional(),
});
export type AdminSendTestEmailRequest = z.infer<typeof AdminSendTestEmailRequestSchema>;

// ─── Restaurant Dish Rating & Comment Schema ───────────────────────────────

export const RestaurantDishRatingSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
  restaurantName: z.string().min(1, "Restaurant name is required"),
  dishName: z.string().min(1, "Dish name is required").max(120),
  rating: z.number().min(0.5).max(5),
  comment: z.string().max(1000).optional(),
  moodTags: z.array(z.string()).optional(),
  wouldEatAgain: z.boolean().optional(),
  addToDiary: z.boolean().optional(),
  orderId: z.string().optional(),
  likedIngredients: z.array(z.string().trim()).max(20).optional(),
  dishFeatures: z.array(z.string().trim()).max(10).optional(),
  elementalResonance: z.string().trim().max(100).optional(),
});
export type RestaurantDishRating = z.infer<typeof RestaurantDishRatingSchema>;

// ─── Restaurant Favorites, Comments & Alchemize Opt-In Schemas ───────────────

export const ToggleFavoriteRestaurantSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
  restaurantName: z.string().min(1, "Restaurant name is required"),
  cuisine: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().max(1000).optional(),
  favoriteDishes: z.array(z.string()).optional(),
  isFavorite: z.boolean().optional(),
});
export type ToggleFavoriteRestaurant = z.infer<typeof ToggleFavoriteRestaurantSchema>;

export const DeleteFavoriteRestaurantSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
});
export type DeleteFavoriteRestaurant = z.infer<typeof DeleteFavoriteRestaurantSchema>;

export const CreateRestaurantCommentSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
  menuItemId: z.string().optional(),
  dishName: z.string().max(120).optional(),
  comment: z.string().min(1, "Comment cannot be empty").max(1000),
  userDisplayName: z.string().max(60).optional(),
  elementalNote: z.string().max(200).optional(),
  likedIngredients: z.array(z.string().trim()).max(20).optional(),
  dishFeatures: z.array(z.string().trim()).max(10).optional(),
  textureNotes: z.array(z.string().trim()).max(10).optional(),
  elementalResonance: z.string().trim().max(100).optional(),
});
export type CreateRestaurantComment = z.infer<typeof CreateRestaurantCommentSchema>;

export const RestaurantAlchemizeOptInSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
  restaurantName: z.string().min(1, "Restaurant name is required"),
  contactEmail: z.string().email("Valid email is required"),
  role: z.enum(["owner", "chef", "diner_nomination"]),
  signatureDishesToAlchemize: z.array(z.string().min(1)).optional().default([]),
  recipeNotes: z.string().max(2000).optional(),
});
export type RestaurantAlchemizeOptIn = z.infer<typeof RestaurantAlchemizeOptInSchema>;

export const AlchemizeRestaurantMenuSchema = z.object({
  restaurantId: z.string().trim().min(1, "Restaurant ID is required"),
  restaurantName: z.string().trim().optional(),
  // `abort`: a huge address is refused before the URL parser reads it.
  url: z.string().max(2048, { abort: true, message: "Valid URL required" }).url("Valid URL required").optional(),
  menuText: z.string().optional(),
  refresh: z.boolean().optional(),
});
export type AlchemizeRestaurantMenu = z.infer<typeof AlchemizeRestaurantMenuSchema>;

// ─── Favorite Recipes & Tracked Ingredients Schemas ─────────────────────────

export const ToggleFavoriteRecipeSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  recipeName: z.string().min(1, "Recipe name is required"),
  cuisine: z.string().optional(),
  ingredients: z.array(z.string().trim()).optional().default([]),
  likedIngredients: z.array(z.string().trim()).optional().default([]),
  elementalProfile: z.record(z.string(), z.number()).optional(),
  notes: z.string().max(1000).optional(),
  isFavorite: z.boolean().optional(),
});
export type ToggleFavoriteRecipe = z.infer<typeof ToggleFavoriteRecipeSchema>;

export const DeleteFavoriteRecipeSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
});
export type DeleteFavoriteRecipe = z.infer<typeof DeleteFavoriteRecipeSchema>;

// ─── Helper: extract cooking methods normalised to string[] ──────────────────
// Replaces the `as unknown as Record<string, unknown>` dance in route handlers.

export function extractCookingMethods(recipe: ParsedRecipe): string[] {
  const raw = recipe.cookingMethods ?? recipe.cookingMethod;
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map((m) =>
      typeof m === "string"
        ? m
        : typeof m === "object" && m !== null && "name" in m
          ? String((m as { name: unknown }).name)
          : "",
    )
    .filter(Boolean);
}

// ─── Cross-Site Profile Sync & Geocoding Lookup Schemas ──────────────────────

export const InternalProfileSyncBirthInfoSchema = z.object({
  year: z.number().int().min(1900).max(2100),
  month: z.number().int().min(0).max(11),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationName: z.string().optional(),
  timezone: z.string().optional(),
});

export const InternalProfileSyncBirthDataSchema = z.object({
  dateTime: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/),
  utcInstant: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  location: z.string().optional(),
  timezone: z.string().optional(),
});

export const InternalProfileSyncPostSchema = z
  .object({
    source: z.string().optional(),
    paUserId: z.string().optional(),
    email: z.string().trim().email(),
    name: z.string().trim().min(1).max(120).optional(),
    birthInfo: InternalProfileSyncBirthInfoSchema.optional(),
    birthData: InternalProfileSyncBirthDataSchema.optional(),
  })
  .refine((data) => Boolean(data.birthInfo ?? data.birthData), {
    message: "Either birthInfo or birthData is required",
  });

export type InternalProfileSyncPostInput = z.infer<typeof InternalProfileSyncPostSchema>;

export const AgentsProfileSyncGetResponseSchema = z
  .object({
    ok: z.boolean(),
    found: z.boolean().optional(),
    email: z.string().optional(),
    paUserId: z.string().optional(),
    name: z.string().nullable().optional(),
    birthData: z
      .object({
        dateTime: z.string(),
        utcInstant: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        location: z.string().optional(),
        timezone: z.string().optional(),
      })
      .optional(),
  })
  .passthrough();

export type AgentsProfileSyncGetResponse = z.infer<typeof AgentsProfileSyncGetResponseSchema>;

export const SyncAgentsProfileClientResponseSchema = z
  .object({
    success: z.boolean(),
    found: z.boolean().optional(),
    message: z.string().optional(),
    birthData: WireBirthDataSchema.optional(),
    natalChart: WireNatalChartSchema.optional(),
    profile: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .passthrough();

export const GeocodingTimezoneLookupResponseSchema = z.object({
  success: z.boolean(),
  timezone: z.string().nullable().optional(),
  message: z.string().optional(),
});
