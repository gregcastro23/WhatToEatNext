import { z } from "zod";

export const tokenBalancesSchema = z.object({
  spirit: z.number().finite(),
  essence: z.number().finite(),
  matter: z.number().finite(),
  substance: z.number().finite(),
  lastDailyClaimAt: z.string().nullable(),
  lastDailyClaimAgentsAt: z.string().nullable(),
  updatedAt: z.string(),
});

export const userStreakSchema = z.object({
  currentStreak: z.number().finite(),
  longestStreak: z.number().finite(),
  lastActivityDate: z.string().nullable(),
  streakFrozenUntil: z.string().nullable(),
  updatedAt: z.string(),
});

export const tokenDistributionSchema = z.object({
  spirit: z.number().finite(),
  essence: z.number().finite(),
  matter: z.number().finite(),
  substance: z.number().finite(),
});

export const dailyYieldSchema = z.object({
  totalTokens: z.number().finite(),
  distribution: tokenDistributionSchema,
  resonance: z.object({
    score: z.number().finite(),
    baseline: z.number().finite().positive(),
    ratio: z.number().finite(),
  }),
  breakdown: z.object({
    spirit: z.object({
      natalRatio: z.number().finite(),
      transitRatio: z.number().finite(),
      antiGlutFactor: z.number().finite(),
      finalYield: z.number().finite(),
    }),
    essence: z.object({
      natalRatio: z.number().finite(),
      transitRatio: z.number().finite(),
      antiGlutFactor: z.number().finite(),
      finalYield: z.number().finite(),
    }),
    matter: z.object({
      natalRatio: z.number().finite(),
      transitRatio: z.number().finite(),
      antiGlutFactor: z.number().finite(),
      finalYield: z.number().finite(),
    }),
    substance: z.object({
      natalRatio: z.number().finite(),
      transitRatio: z.number().finite(),
      antiGlutFactor: z.number().finite(),
      finalYield: z.number().finite(),
    }),
  }),
  newBalances: tokenBalancesSchema,
  streakCount: z.number().finite(),
  milestoneBonus: z
    .object({
      days: z.number().finite(),
      totalTokens: z.number().finite(),
    })
    .optional(),
});

export const economyBalanceResponseSchema = z.object({
  success: z.literal(true),
  balances: tokenBalancesSchema,
  streak: userStreakSchema,
  canClaimDaily: z.boolean(),
});

export const claimDailyResponseSchema = z.object({
  success: z.literal(true),
  yield: dailyYieldSchema,
  message: z.string(),
});

export const economyErrorResponseSchema = z.object({
  success: z.literal(false),
  message: z.string().optional(),
});

export const economyBalanceApiResponseSchema = z.discriminatedUnion("success", [
  economyBalanceResponseSchema,
  economyErrorResponseSchema,
]);

export type EconomyBalanceApiResponse = z.infer<
  typeof economyBalanceApiResponseSchema
>;

const shopItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  isOneTime: z.boolean(),
  baseCost: tokenDistributionSchema,
  liveCost: tokenDistributionSchema,
  canAfford: z.boolean(),
});

export const shopResponseSchema = z.object({
  success: z.literal(true),
  balances: tokenDistributionSchema,
  pricing: z.object({
    multiplier: z.number().finite(),
    aNumber: z.number().finite(),
    dominantElement: z.string(),
    timestamp: z.string(),
  }),
  items: z.array(shopItemSchema),
});

/**
 * GET /api/economy/shop for a signed-out caller: the public catalog with no
 * balances. Consumers that need a wallet treat it like the old 401.
 */
export const shopSignedOutResponseSchema = z.object({
  success: z.literal(true),
  authenticated: z.literal(false),
});

export const purchaseResponseSchema = z.discriminatedUnion("success", [
  z.object({ success: z.literal(true) }),
  economyErrorResponseSchema,
]);

export type ShopResponse = z.infer<typeof shopResponseSchema>;

export const consumerTransactionItemSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    createdAt: z.union([z.string(), z.number(), z.date()]),
    tokenType: z.string(),
    amount: z.number().finite(),
    sourceType: z.string().optional(),
    description: z.string().nullable().optional(),
  })
  .passthrough();

export const consumerTransactionsResponseSchema = z
  .object({
    success: z.boolean().optional(),
    transactions: z.array(consumerTransactionItemSchema).optional(),
    total: z.number().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export type ConsumerTransactionItem = z.infer<
  typeof consumerTransactionItemSchema
>;
export type ConsumerTransactionsResponse = z.infer<
  typeof consumerTransactionsResponseSchema
>;

// GET /api/economy/vessel — KitchenVesselLedger, contract v1.
export const vesselStreamKeySchema = z.enum([
  "jingDuels",
  "staking",
  "pentaclesMelee",
  "kitchenAchievements",
]);

const esmsTupleSchema = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);

const vesselStreamSchema = z.object({
  esms: esmsTupleSchema,
  entries: z.number().finite(),
  lastAt: z.string().nullable(),
  sourceTypes: z.array(z.string()),
});

export const kitchenVesselLedgerSchema = z.object({
  success: z.literal(true),
  version: z.number(),
  generatedAt: z.string(),
  balances: tokenDistributionSchema,
  streakDays: z.number().finite(),
  streams: z.object({
    jingDuels: vesselStreamSchema,
    staking: vesselStreamSchema,
    pentaclesMelee: vesselStreamSchema,
    kitchenAchievements: vesselStreamSchema,
  }),
  quests: z
    .object({
      achievementsUnlocked: z.number().finite(),
      questsCompleted: z.number().finite(),
      rewardsClaimed: z.number().finite(),
    })
    .nullable(),
  recent: z.array(
    z.object({
      id: z.string(),
      stream: z.union([vesselStreamKeySchema, z.literal("other")]),
      sourceType: z.string(),
      tokenType: z.string(),
      amount: z.number().finite(),
      description: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
});

export type VesselStreamKey = z.infer<typeof vesselStreamKeySchema>;
export type KitchenVesselLedger = z.infer<typeof kitchenVesselLedgerSchema>;
