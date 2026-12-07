/**
 * Restaurant Menu Alchemy API Route
 *
 * GET /api/restaurants/alchemize-menu?restaurantId=...
 *   Retrieves the alchemized menu, elemental breakdown, and ingredient taxonomy
 *   for a restaurant from database cache or falls back to on-demand alchemy.
 *   Public. A result is stored only for a signed-in viewer on this site, and
 *   `refresh=true` requires sign-in. A non-public `url` is ignored.
 *
 * POST /api/restaurants/alchemize-menu (sign-in required)
 *   Reads an online menu from a restaurant website URL or plain text,
 *   extracts dishes, deconstructs ingredients, and computes elemental signatures.
 *   Only public web addresses are fetched.
 *
 * @file src/app/api/restaurants/alchemize-menu/route.ts
 */

import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/requireUserId";
import { getUserIdFromRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import { isPublicHttpUrl } from "@/lib/security/publicHttpFetch";
import {
  AlchemizeRestaurantMenuSchema,
  type AlchemizeRestaurantMenu,
} from "@/lib/validation/apiSchemas";
import { getOrAlchemizeRestaurantMenu } from "@/services/restaurantMenuAlchemyService";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const restaurantId = searchParams.get("restaurantId")?.trim();
    const requestedUrl = searchParams.get("url")?.trim() || undefined;
    const url = requestedUrl && isPublicHttpUrl(requestedUrl) ? requestedUrl : undefined;

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: "restaurantId query parameter is required" },
        { status: 400 },
      );
    }

    const forceRefresh = searchParams.get("refresh") === "true";
    const userId = await getUserIdFromRequest(request);
    if (forceRefresh && !userId) {
      return NextResponse.json({ success: false, error: "Sign in required" }, { status: 401 });
    }

    // Another site can send a signed-in browser here, so only a request from
    // our own pages may write; and a refused address must not replace a menu.
    const persist =
      userId !== null && url === requestedUrl && request.headers.get("sec-fetch-site") === "same-origin";
    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId,
      forceRefresh,
      persist,
      ...(url ? { url } : {}),
    });

    return NextResponse.json({
      success: true,
      menu,
    });
  } catch (err) {
    _logger.error("[api/restaurants/alchemize-menu] GET failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve alchemized menu" },
      { status: 500 },
    );
  }
}

type Submission = { data: AlchemizeRestaurantMenu } | { response: NextResponse };

function refuse(error: string, details?: unknown): Submission {
  return {
    response: NextResponse.json(
      { success: false, error, ...(details ? { details } : {}) },
      { status: 400 },
    ),
  };
}

/** The validated menu submission, or the 400 explaining why it was refused. */
function readSubmission(raw: unknown): Submission {
  if (!raw) return refuse("Invalid JSON body");
  const parsed = AlchemizeRestaurantMenuSchema.safeParse(raw);
  if (!parsed.success) return refuse("Validation error", parsed.error.flatten().fieldErrors);
  const { url } = parsed.data;
  if (url !== undefined && !isPublicHttpUrl(url)) return refuse("Only public web addresses can be used");
  return { data: parsed.data };
}

export async function POST(request: NextRequest) {
  try {
    const signedIn = await requireUserId(request);
    if ("response" in signedIn) return signedIn.response;

    const raw: unknown = await request.json().catch(() => null);
    const submission = readSubmission(raw);
    if ("response" in submission) return submission.response;
    const { restaurantId, restaurantName, url, menuText, refresh } = submission.data;

    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId,
      forceRefresh: refresh === true,
      ...(restaurantName ? { restaurantName } : {}),
      ...(url ? { url } : {}),
      ...(menuText ? { menuText } : {}),
    });

    return NextResponse.json(
      {
        success: true,
        menu,
      },
      { status: 200 },
    );
  } catch (err) {
    _logger.error("[api/restaurants/alchemize-menu] POST failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to alchemize restaurant menu" },
      { status: 500 },
    );
  }
}
