/**
 * POST /api/economy/purchase — Purchase a shop item with ESMS tokens
 *
 * Body: { shopItemSlug: string }
 * Returns: { success, balances, transactionGroupId } or error
 *
 * @file src/app/api/economy/purchase/route.ts
 */

import { NextResponse } from "next/server";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import {
  applyPersonalizedPricing,
  getPersonalizedPricingContext,
} from "@/lib/economy/livePricing";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import { EconomyPurchaseRequestSchema } from "@/lib/validation/apiSchemas";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

    const hasAccess = item.isOneTime
      ? await tokenEconomy.hasActivePurchase(user.id, shopItemSlug)
      : false;

    return NextResponse.json({
      success: true,
      hasAccess,
      item: {
        slug: item.slug,
        title: item.title,
        isOneTime: item.isOneTime,
        cost: {
          spirit: item.costSpirit,
          essence: item.costEssence,
          matter: item.costMatter,
          substance: item.costSubstance,
        },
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

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 },
      );
    }

    const parseResult = EconomyPurchaseRequestSchema.safeParse(rawBody);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: "shopItemSlug is required",
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { shopItemSlug, idempotencyKey } = parseResult.data;

    // Validate the item exists
    const item = await tokenEconomy.getShopItem(shopItemSlug);
    if (!item?.isActive) {
      return NextResponse.json(
        { success: false, message: "Shop item not found or unavailable" },
        { status: 404 },
      );
    }

    // Personalized live pricing: per-token multipliers adjusted by the user's
    // natal chart × the chart of the moment. Falls back to the global
    // multiplier when the user hasn't completed onboarding yet.
    const natalPositions = getCapitalizedNatalPositions(user.profile?.natalChart);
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

    // Attempt purchase
    const result = await tokenEconomy.purchaseShopItem(user.id, shopItemSlug, {
      overrideCosts: liveCost,
      descriptionSuffix: pricing.personalized
        ? `live x${pricing.multiplier.toFixed(2)} · personalized`
        : `live x${pricing.multiplier.toFixed(2)}`,
      ...(idempotencyKey
        ? { idempotencyKey: `purchase:${idempotencyKey}` }
        : {}),
    });
    if (!result.success) {
      if (result.reason === "already_owned") {
        return NextResponse.json(
          {
            success: false,
            reason: "already_owned",
            message: "You already unlocked this item.",
          },
          { status: 409 },
        );
      }

      if (result.reason === "already_applied") {
        return NextResponse.json(
          { success: false, reason: "already_applied", message: "This purchase was already processed." },
          { status: 409 },
        );
      }

      if (result.reason === "item_not_found") {
        return NextResponse.json(
          { success: false, message: "Shop item not found or unavailable" },
          { status: 404 },
        );
      }

      // The database could not settle the purchase: not a balance refusal.
      if (result.reason === "purchase_failed") {
        return NextResponse.json(
          { success: false, reason: "purchase_failed", message: "Could not complete the purchase. Please try again." },
          { status: 503 },
        );
      }

      // Get current balances to show the user what they're short
      const currentBalances = await tokenEconomy.getBalances(user.id);
      return NextResponse.json(
        {
          success: false,
          reason: result.reason,
          message: "Insufficient tokens to purchase this item",
          currentBalances,
          cost: {
            spirit: liveCost.spirit,
            essence: liveCost.essence,
            matter: liveCost.matter,
            substance: liveCost.substance,
          },
          // Why the Swapping Bridge could not cover the short axes, when it tried.
          ...(result.autoSwap ? { autoSwap: result.autoSwap } : {}),
        },
        { status: 402 },
      );
    }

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
