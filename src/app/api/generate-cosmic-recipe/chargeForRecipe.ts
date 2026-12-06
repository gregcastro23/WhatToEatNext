/**
 * The charge for a generation past today's free recipe. Money moves only for an
 * operation the request holds, once per operation, and every outcome that may
 * have charged without a recipe leaves that operation for the reconciler.
 *
 * @file src/app/api/generate-cosmic-recipe/chargeForRecipe.ts
 */

import { randomUUID } from "node:crypto";
import { claimCosmicGenerationOperation, recordCosmicOperationDebit } from "@/app/actions/generateCosmicRecipe";
import { cosmicDebitKey, findCosmicDebitGroup } from "@/lib/cooking/cosmicDebit";
import {
  closeUndeliveredClaim,
  markCosmicRefundPending,
  releaseCosmicClaim,
  type CosmicGenerationOperationRow,
} from "@/lib/cooking/cosmicGenerationOperations";
import { applyPersonalizedPricing, getPersonalizedPricingContext } from "@/lib/economy/livePricing";
import { refundBasketAfterSwap, type AutoSwapExecution } from "@/lib/economy/swappingBridge";
import { tokenEconomy, type PurchaseResult } from "@/services/TokenEconomyService";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";
import { createLogger } from "@/utils/logger";
import {
  settleCosmicRecipeRefund,
  type CosmicRefundOutcome,
  type SpendRecord,
} from "./cosmicRefundSettlement";
import { insufficientTokensMessage } from "./insufficientTokensMessage";

const logger = createLogger("generate-cosmic-recipe");
const UNLOCK_ITEM = "unlock-cosmic-recipe";

/** What the response tells the client about how the generation was paid. */
export interface PaymentMetadata {
  charged: boolean;
  /** The live, personalized ESMS basket debited. */
  costs?: { spirit: number; essence: number; matter: number; substance: number };
  transactionGroupId?: string;
  /** Surplus coins the Swapping Bridge converted to fund this charge, if any. */
  autoSwap: AutoSwapExecution | null;
}

export interface ChargeRequest {
  userId: string;
  /** The operation the request holds, claimed with the caller's key. */
  claim: CosmicGenerationOperationRow | null;
  /** The caller sent an operation key. */
  keyed: boolean;
  /** The caller's key belongs to a finished operation. */
  keyCompleted: boolean;
  requestFingerprint: string;
  natalChart: Parameters<typeof getCapitalizedNatalPositions>[0];
  autoSwap: boolean;
  recipesGeneratedToday: number;
}

export type RecipeCharge =
  | { refused: Response }
  | {
      claim: CosmicGenerationOperationRow;
      /** The debit to refund if no recipe is delivered; null when nothing was taken. */
      spend: SpendRecord | null;
      payment: PaymentMetadata | null;
    };

type Basket = NonNullable<PaymentMetadata["costs"]>;

interface PricedUnlock {
  liveCost: Basket;
  pricing: Awaited<ReturnType<typeof getPersonalizedPricingContext>>;
}

function refusal(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function ledgerUnavailable(details: Record<string, unknown> = {}): Response {
  const message = "Recipe generation is temporarily unavailable.";
  return refusal(503, { error: "ledger_unavailable", message, ...details });
}

function alreadyProcessed(): Response {
  return refusal(409, {
    error: "already_processed",
    message:
      "This recipe generation request was already processed. Start a new request; a charge without a recipe is refunded.",
  });
}

/** A paid request always holds an operation: the record its charge is refunded from. */
async function holdOperation(request: ChargeRequest): Promise<CosmicGenerationOperationRow | Response> {
  if (request.claim) return request.claim;
  if (request.keyCompleted) return alreadyProcessed();
  // The caller's key could not be claimed: its operation is unreadable.
  if (request.keyed) return ledgerUnavailable();
  try {
    const claimed = await claimCosmicGenerationOperation({
      userId: request.userId,
      operationKey: `server:${randomUUID()}`,
      requestFingerprint: request.requestFingerprint,
    });
    if (claimed.outcome === "claimed") return claimed.operation;
  } catch (err) {
    logger.warn("[generate-cosmic-recipe] Could not claim an operation to charge:", err);
  }
  return ledgerUnavailable();
}

/** The live, per-user price; null when the unlock is not for sale. */
async function priceUnlock(natalChart: ChargeRequest["natalChart"]): Promise<PricedUnlock | null> {
  const item = await tokenEconomy.getShopItem(UNLOCK_ITEM);
  if (!item?.isActive) return null;
  // Natal chart for per-user pricing. Falls back to global multiplier
  // when the user hasn't onboarded a chart yet.
  const pricing = await getPersonalizedPricingContext(getCapitalizedNatalPositions(natalChart));
  const liveCost = applyPersonalizedPricing(
    {
      spirit: item.costSpirit,
      essence: item.costEssence,
      matter: item.costMatter,
      substance: item.costSubstance,
    },
    pricing,
  );
  return { liveCost, pricing };
}

/**
 * After a purchase that may have charged: records a debit the ledger already
 * shows and leaves the operation to the reconciler. The key is free at once, and
 * a repeat finds the debit instead of paying again.
 */
async function keepForRefund({ userId, operationKey }: CosmicGenerationOperationRow): Promise<void> {
  const debitTxId = await findCosmicDebitGroup(userId, operationKey).catch((err: unknown) => {
    logger.warn("[generate-cosmic-recipe] Could not look up a possible debit:", err);
    return null;
  });
  await markCosmicRefundPending({
    userId,
    operationKey,
    debitTxId,
    errorMessage: "The purchase may have charged without delivering a recipe.",
    recheckNow: true,
  });
}

async function refusePurchase(
  claim: CosmicGenerationOperationRow,
  purchase: Extract<PurchaseResult, { success: false }>,
  { liveCost, pricing }: PricedUnlock,
  recipesGeneratedToday: number,
): Promise<Response> {
  // `purchase_failed` means the debit threw server-side (e.g. a DB error
  // inside purchaseShopItem) — NOT that the user is out of tokens. Return
  // 5xx so it surfaces as an incident on the synthetic probe / dashboards
  // instead of masquerading as a billing 402. (Masking a server throw as
  // "insufficient tokens" is exactly what hid the 42702 CTE bug fixed in
  // #446.) Only genuine balance failures get the 402 + upsell copy.
  if (purchase.reason === "already_applied" || purchase.reason === "purchase_failed") {
    await keepForRefund(claim);
    return purchase.reason === "already_applied"
      ? alreadyProcessed()
      : refusal(503, {
          error: "generation_unavailable",
          message: "Recipe generation is temporarily unavailable. Please try again shortly.",
        });
  }
  await releaseCosmicClaim(claim, { errorMessage: "Purchase refused" });
  return refusal(402, {
    error: "Insufficient tokens",
    message: insufficientTokensMessage(liveCost, purchase.autoSwap),
    liveCost,
    pricing,
    recipesGeneratedToday,
    // Why the Swapping Bridge could not fund it (shortfall, per-axis
    // deficits) — absent when auto-swap was switched off.
    ...(purchase.autoSwap ? { autoSwap: purchase.autoSwap } : {}),
  });
}

/** Debits the unlock for this operation; a throw counts as an unknown outcome. */
async function purchaseUnlock(
  { userId, autoSwap }: ChargeRequest,
  { operationKey }: CosmicGenerationOperationRow,
  { liveCost, pricing }: PricedUnlock,
): Promise<PurchaseResult> {
  return tokenEconomy
    .purchaseShopItem(userId, UNLOCK_ITEM, {
      overrideCosts: liveCost,
      descriptionSuffix: pricing.personalized
        ? `live x${pricing.multiplier.toFixed(2)} · personalized`
        : `live x${pricing.multiplier.toFixed(2)}`,
      idempotencyKey: cosmicDebitKey(userId, operationKey),
      // A short axis is covered from the user's surplus coins at live EEI
      // parity, in the same transaction as the debit (Swapping Bridge).
      autoSwap,
    })
    .catch((err: unknown): PurchaseResult => {
      logger.error("[generate-cosmic-recipe] purchase threw", err);
      return { success: false, reason: "purchase_failed" };
    });
}

/**
 * Puts the charge on its operation. When it cannot be recorded it is returned at
 * once, and the refund's outcome comes back.
 */
async function recordCharge(
  claim: CosmicGenerationOperationRow,
  spend: SpendRecord,
): Promise<CosmicRefundOutcome | null> {
  const { userId, operationKey } = claim;
  if (await recordCosmicOperationDebit({ userId, operationKey, debitTxId: spend.groupId })) return null;
  const refund = await settleCosmicRecipeRefund(spend);
  await closeUndeliveredClaim(claim, {
    errorMessage: "The debit could not be recorded",
    debitTxId: spend.groupId,
    refund,
  });
  return refund;
}

async function payForRecipe(
  request: ChargeRequest,
  claim: CosmicGenerationOperationRow,
  priced: PricedUnlock,
): Promise<RecipeCharge> {
  const purchase = await purchaseUnlock(request, claim, priced);
  if (!purchase.success) {
    // `already_owned` moves no balance: generate without a charge.
    if (purchase.reason === "already_owned") return { claim, spend: null, payment: null };
    return { refused: await refusePurchase(claim, purchase, priced, request.recipesGeneratedToday) };
  }
  // The `mem_` guard covers the no-DATABASE_URL in-memory fallback, which
  // returns `success: true` with a `mem_<ts>` group id while debiting
  // nothing. Refunding that would credit ESMS never taken. Dev-only, but
  // this is a money path.
  if (purchase.transactionGroupId.startsWith("mem_")) return { claim, spend: null, payment: null };

  // `?? null`: a result without the field (older mocks, the in-memory
  // path) means nothing was swapped.
  const swapped = purchase.autoSwap ?? null;
  const spend: SpendRecord = {
    userId: request.userId,
    groupId: purchase.transactionGroupId,
    costs: priced.liveCost,
    refund: refundBasketAfterSwap(priced.liveCost, swapped?.legs ?? []),
  };
  const returned = await recordCharge(claim, spend);
  if (returned) {
    const { refunded, refundStatus } = returned;
    return { refused: ledgerUnavailable({ refunded, refundStatus }) };
  }
  return {
    claim,
    spend,
    payment: { charged: true, costs: priced.liveCost, transactionGroupId: spend.groupId, autoSwap: swapped },
  };
}

export async function chargeForRecipe(request: ChargeRequest): Promise<RecipeCharge> {
  const held = await holdOperation(request);
  if (held instanceof Response) return { refused: held };
  if (held.debitTxId) {
    // This operation already holds a charge: never take a second one.
    await markCosmicRefundPending({
      userId: held.userId,
      operationKey: held.operationKey,
      errorMessage: "A repeat request found an earlier charge.",
    });
    return { refused: alreadyProcessed() };
  }
  const priced = await priceUnlock(request.natalChart).catch(async (err: unknown) => {
    await releaseCosmicClaim(held, { errorMessage: "Pricing the unlock failed" });
    throw err;
  });
  if (!priced) {
    await releaseCosmicClaim(held, { errorMessage: "Unlock item not configured" });
    return {
      refused: refusal(500, { error: "shop_item_unavailable", message: "Cosmic recipe unlock is not configured." }),
    };
  }
  return payForRecipe(request, held, priced);
}
