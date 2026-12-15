/**
 * GET  /api/economy/purchase?shopItemSlug=… — access check and price quote
 * POST /api/economy/purchase — purchase a shop item with ESMS tokens
 *
 * Body: { shopItemSlug: string, idempotencyKey?: string, maxCost?: Coins }
 * Returns: { success, balances, transactionGroupId } or error
 *
 * The price GET quotes (`item.liveCost`) and the price POST charges come from
 * one quote, src/lib/economy/purchaseQuote.ts. A POST carrying the price the
 * buyer was shown (`maxCost`) is refused with 409 `price_changed` and the new
 * quote when the live price has risen above it: nobody is charged more than
 * they were shown.
 *
 * @file src/app/api/economy/purchase/route.ts
 */

import { NextResponse } from "next/server";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { chargesMoreThan, liveCostOf, pricingFor, storedCostOf, type Coins } from "@/lib/economy/purchaseQuote";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import { EconomyPurchaseRequestSchema } from "@/lib/validation/apiSchemas";
import { tokenEconomy, type PurchaseFailureReason, type PurchaseResult } from "@/services/TokenEconomyService";
import type { NextRequest } from "next/server";
import type { z } from "zod";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PurchaseRequest = z.infer<typeof EconomyPurchaseRequestSchema>;
type PurchaseRefusal = Extract<PurchaseResult, { success: false }>;
type ReadResult = { ok: true; body: PurchaseRequest } | { ok: false; response: NextResponse };

interface FixedRefusal {
  status: number;
  body: { success: false; reason?: PurchaseFailureReason; message: string };
}

/** Refusals whose answer does not depend on the buyer's balances. */
const FIXED_REFUSALS: Partial<Record<PurchaseFailureReason, FixedRefusal>> = {
  already_owned: {
    status: 409,
    body: { success: false, reason: "already_owned", message: "You already unlocked this item." },
  },
  already_applied: {
    status: 409,
    body: { success: false, reason: "already_applied", message: "This purchase was already processed." },
  },
  item_not_found: { status: 404, body: { success: false, message: "Shop item not found or unavailable" } },
  // The database could not settle the purchase: not a balance refusal.
  purchase_failed: {
    status: 503,
    body: { success: false, reason: "purchase_failed", message: "Could not complete the purchase. Please try again." },
  },
};

export async function GET(request: NextRequest) {
  try {
    const user = await getDatabaseUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const shopItemSlug = searchParams.get("shopItemSlug");
    if (!shopItemSlug) {
      return NextResponse.json(
        { success: false, message: "shopItemSlug is required" },
        { status: 400 },
      );
    }

    const item = await tokenEconomy.getShopItem(shopItemSlug);
    if (!item?.isActive) {
      return NextResponse.json(
        { success: false, message: "Shop item not found or unavailable" },
        { status: 404 },
      );
    }

    const [hasAccess, pricing] = await Promise.all([
      item.isOneTime ? tokenEconomy.hasActivePurchase(user.id, shopItemSlug) : Promise.resolve(false),
      pricingFor(user),
    ]);

    return NextResponse.json({
      success: true,
      hasAccess,
      item: {
        slug: item.slug,
        title: item.title,
        isOneTime: item.isOneTime,
        cost: storedCostOf(item),
        // What a purchase right now would debit: the price to show.
        liveCost: liveCostOf(item, pricing),
      },
    });
  } catch (error) {
    _logger.error("[economy/purchase] GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to check purchase status" },
      { status: 500 },
    );
  }
}

async function readJsonBody(request: NextRequest): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    const value: unknown = await request.json();
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

async function readPurchaseRequest(request: NextRequest): Promise<ReadResult> {
  const raw = await readJsonBody(request);
  if (!raw.ok) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 }),
    };
  }
  const parseResult = EconomyPurchaseRequestSchema.safeParse(raw.value);
  if (!parseResult.success) {
    const details = parseResult.error.flatten().fieldErrors;
    const message = details.shopItemSlug ? "shopItemSlug is required" : "Invalid purchase request";
    return { ok: false, response: NextResponse.json({ success: false, message, details }, { status: 400 }) };
  }
  return { ok: true, body: parseResult.data };
}

/** The answer to a purchase the service refused. */
async function refusalResponse(result: PurchaseRefusal, liveCost: Coins, userId: string): Promise<NextResponse> {
  const fixed = FIXED_REFUSALS[result.reason];
  if (fixed) return NextResponse.json(fixed.body, { status: fixed.status });

  // A balance refusal: show the user what they're short.
  const currentBalances = await tokenEconomy.getBalances(userId);
  return NextResponse.json(
    {
      success: false,
      reason: result.reason,
      message: "Insufficient tokens to purchase this item",
      currentBalances,
      cost: liveCost,
      // Why the Swapping Bridge could not cover the short axes, when it tried.
      ...(result.autoSwap ? { autoSwap: result.autoSwap } : {}),
    },
    { status: 402 },
  );
}

export async function POST(request: NextRequest) {
  try {
    const user = await getDatabaseUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      );
    }

    const rl = await rateLimit(request, { window: 60_000, max: 10, bucket: "economy-purchase", identifier: user.id });
    if (!rl.allowed) return rl.response!;

    const parsed = await readPurchaseRequest(request);
    if (!parsed.ok) return parsed.response;
    const { shopItemSlug, idempotencyKey, maxCost } = parsed.body;

    // Validate the item exists
    const item = await tokenEconomy.getShopItem(shopItemSlug);
    if (!item?.isActive) {
      return NextResponse.json(
        { success: false, message: "Shop item not found or unavailable" },
        { status: 404 },
      );
    }

    // The one quote GET shows: per-token multipliers from the user's natal
    // chart × the chart of the moment (the global multiplier without a chart).
    const pricing = await pricingFor(user);
    const liveCost = liveCostOf(item, pricing);
    if (maxCost && chargesMoreThan(liveCost, maxCost)) {
      return NextResponse.json(
        {
          success: false,
          reason: "price_changed",
          message: "The price changed since it was shown. Check the new price and try again.",
          liveCost,
        },
        { status: 409 },
      );
    }

    const result = await tokenEconomy.purchaseShopItem(user.id, shopItemSlug, {
      overrideCosts: liveCost,
      descriptionSuffix: pricing.personalized
        ? `live x${pricing.multiplier.toFixed(2)} · personalized`
        : `live x${pricing.multiplier.toFixed(2)}`,
      ...(idempotencyKey
        ? { idempotencyKey: `purchase:${idempotencyKey}` }
        : {}),
    });
    if (!result.success) return refusalResponse(result, liveCost, user.id);

    return NextResponse.json({
      success: true,
      balances: result.balances,
      transactionGroupId: result.transactionGroupId,
      liveCost,
      pricing,
      // Surplus coins swapped (at live EEI parity) to fund a short axis; null if none.
      autoSwap: result.autoSwap,
      message: `✨ Purchased: ${item.title}`,
    });
  } catch (error) {
    _logger.error("[economy/purchase] POST error:", error);
    return NextResponse.json(
      { success: false, message: "Purchase failed. Please try again." },
      { status: 500 },
    );
  }
}
