/**
 * The work after an extraction has been paid for. The debit stands only when the recipes are
 * delivered: anything else (extraction fails, runs past its deadline, finds nothing, or something
 * throws afterwards) returns the Essence, and an answer says "refunded" only when the credit was
 * confirmed.
 *
 * @file src/app/api/recipes/extract/paidIngestion.ts
 */
import { NextResponse } from "next/server";
import { _logger } from "@/lib/logger";
import { alchemizeExtractedRecipe } from "@/lib/recipes/alchemizeExtractedRecipe";
import { extractRecipesFromImages, extractRecipesFromText } from "@/lib/recipes/extractRecipe";
import { tokenEconomy } from "@/services/TokenEconomyService";

/**
 * How long an extraction may take. The route's `maxDuration` is 60 s, and the model client allows
 * 55 s per attempt with a retry, which no such limit can contain: an extraction the platform kills
 * is neither delivered nor refunded. 45 s leaves 15 s for the refund credit and the answer.
 */
export const EXTRACTION_DEADLINE_MS = 45_000;

/** Reject when `work` has not settled within `ms`; the work itself is not cancelled, only ignored. */
async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`extraction exceeded its ${ms} ms deadline`)), ms);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

export interface PaidIngestion {
  userId: string;
  extractionId: string;
  /** The Essence already debited for this extraction. */
  liveEssence: number;
  text: string;
  imageDataUrls: string[];
}

interface RefundFields {
  refunded: boolean;
  netRefund: number;
  refundAmounts: { spirit: number; essence: number; matter: number; substance: number };
  perAxisRefund: { Spirit: number; Essence: number; Matter: number; Substance: number };
  refundReference: { sourceId: string; idempotencyKey: string };
}

/** What the user is told for each way an ingestion can fail, by whether the Essence is confirmed back. */
const EXTRACTION_FAILED = {
  refunded: "Extraction failed. Your Essence was refunded — please try again.",
  unconfirmed: "Extraction failed, and we couldn't confirm your Essence was returned. Please contact support.",
};
const NO_RECIPE_FOUND = {
  refunded: "No recipe detected — your Essence was refunded.",
  unconfirmed: "No recipe detected, and we couldn't confirm your Essence was returned. Please contact support.",
};
const INGESTION_FAILED = {
  refunded: "Failed to ingest recipe. Your Essence was refunded — please try again.",
  unconfirmed: "Failed to ingest recipe, and we couldn't confirm your Essence was returned. Please contact support.",
};

/** The refund fields of an answer. Only a confirmed credit reports an amount returned. */
function refundFields(paid: PaidIngestion, refunded: boolean): RefundFields {
  const essence = refunded ? paid.liveEssence : 0;
  return {
    refunded,
    netRefund: essence,
    refundAmounts: { spirit: 0, essence, matter: 0, substance: 0 },
    perAxisRefund: { Spirit: 0, Essence: essence, Matter: 0, Substance: 0 },
    refundReference: { sourceId: paid.extractionId, idempotencyKey: `recipe_extract_refund:${paid.extractionId}` },
  };
}

/**
 * Return the Essence of a paid extraction that delivered nothing. `creditTokens` answers null on a
 * database error and does not throw, so a refund that is not checked is a refund that may not have
 * happened: true only when the credit is confirmed.
 */
async function refundEssence(paid: PaidIngestion, reason: string): Promise<boolean> {
  const { userId, extractionId, liveEssence } = paid;
  try {
    const credited = await tokenEconomy.creditTokens(userId, "Essence", liveEssence, "recipe_ingestion", {
      sourceId: extractionId,
      transactionGroupId: extractionId,
      idempotencyKey: refundFields(paid, true).refundReference.idempotencyKey,
      description: `Refund — ${reason}`,
    });
    if (credited !== null) return true;
  } catch (e) {
    _logger.error("[recipes/extract] refund failed:", e);
  }
  _logger.error("[recipes/extract] refund not confirmed — the user is owed Essence:", {
    userId,
    extractionId,
    owed: liveEssence,
  });
  return false;
}

/** A failed ingestion: refund, and say "refunded" only if the credit was confirmed. */
async function failIngestion(
  paid: PaidIngestion,
  status: number,
  reason: string,
  messages: { refunded: string; unconfirmed: string },
): Promise<NextResponse> {
  const refunded = await refundEssence(paid, reason);
  return NextResponse.json(
    { success: false, error: refunded ? messages.refunded : messages.unconfirmed, ...refundFields(paid, refunded) },
    { status },
  );
}

/** Extraction found nothing: the Essence goes back, and the empty result is still a success. */
async function noRecipeFound(paid: PaidIngestion): Promise<NextResponse> {
  const refunded = await refundEssence(paid, "no recipe detected");
  const balances = await tokenEconomy.getBalances(paid.userId);
  return NextResponse.json({
    success: true,
    recipes: [],
    balances,
    message: refunded ? NO_RECIPE_FOUND.refunded : NO_RECIPE_FOUND.unconfirmed,
    ...refundFields(paid, refunded),
  });
}

/**
 * Extract and alchemize recipes the user has already paid for. The debit stands only when the
 * recipes are delivered: anything else (extraction fails, finds nothing, or something throws
 * afterwards) returns the Essence.
 */
export async function ingestPaidRecipes(paid: PaidIngestion): Promise<NextResponse> {
  try {
    let extracted;
    try {
      extracted = await withDeadline(
        paid.imageDataUrls.length > 0
          ? extractRecipesFromImages(paid.imageDataUrls)
          : extractRecipesFromText(paid.text),
        EXTRACTION_DEADLINE_MS,
      );
    } catch (err) {
      _logger.error("[recipes/extract] extraction error:", err);
      return await failIngestion(paid, 502, "extraction failed", EXTRACTION_FAILED);
    }
    if (!extracted || extracted.length === 0) return await noRecipeFound(paid);

    // ── Alchemize + return for preview (saving is a separate, free step) ──
    const recipes = extracted.map(alchemizeExtractedRecipe);
    const balances = await tokenEconomy.getBalances(paid.userId);
    return NextResponse.json({ success: true, recipes, balances });
  } catch (error) {
    _logger.error("[recipes/extract] failed after the debit:", error);
    return failIngestion(paid, 500, "the recipe could not be prepared", INGESTION_FAILED);
  }
}

