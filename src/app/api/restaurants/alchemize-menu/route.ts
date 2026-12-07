/**
 * Restaurant Menu Alchemy API Route
 *
 * GET /api/restaurants/alchemize-menu?restaurantId=...&url=...
 *   Retrieves the alchemized menu, elemental breakdown, and ingredient taxonomy
 *   for a restaurant from database cache or falls back to on-demand alchemy.
 *   Public, and writes nothing: `stored` says whether the menu answered is the
 *   stored one. `refresh` is ignored, and so is a non-public `url`.
 *
 * POST /api/restaurants/alchemize-menu (sign-in required)
 *   Reads an online menu from a restaurant website URL or plain text,
 *   extracts dishes, deconstructs ingredients, computes elemental signatures,
 *   and stores the menu; without `refresh`, only when none is stored.
 *   Only public web addresses are fetched. A request that carries a cookie needs
 *   an allowed origin; a token caller that sends no cookie does not.
 *
 * Only an admin may replace a curated menu (see `restaurantMenuCuration`). Any
 * other signed-in POST for a curated menu gets 403. A non-admin's write gets 503
 * when the menu cannot be checked. Viewing stays public.
 *
 * @file src/app/api/restaurants/alchemize-menu/route.ts
 */

import { NextResponse } from "next/server";
import { checkAllowedOrigin } from "@/lib/auth/originCheck";
import { requireUserId } from "@/lib/auth/requireUserId";
import { validateAdminRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import { isPublicHttpUrl } from "@/lib/security/publicHttpFetch";
import {
  AlchemizeRestaurantMenuSchema,
  type AlchemizeRestaurantMenu,
} from "@/lib/validation/apiSchemas";
import { getOrAlchemizeRestaurantMenu, viewRestaurantMenu } from "@/services/restaurantMenuAlchemyService";
import { assertNotCurated, MenuWriteRefusedError } from "@/services/restaurantMenuCuration";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const OTHER_SITE_REFUSAL =
  "This request did not come from an allowed site, so nothing was changed. Use the menu dialog on alchm.kitchen.";

/**
 * The 403 for a submission that carries a cookie but no allowed origin: a cookie
 * alone does not show which site a request came from. Null for any other.
 */
function refuseOtherSite(request: NextRequest): NextResponse | null {
  if (!request.headers.has("cookie") || checkAllowedOrigin(request).allowed) return null;
  return NextResponse.json({ success: false, error: OTHER_SITE_REFUSAL }, { status: 403 });
}

/**
 * What this submission may do to a curated menu: only an admin's may replace one.
 * Anyone else's for a curated menu is refused here, with `MenuWriteRefusedError`,
 * before any menu page is fetched.
 */
async function authorizeMenuWrite(
  request: NextRequest,
  restaurantId: string,
): Promise<{ mayReplaceCurated: boolean }> {
  if (!("error" in (await validateAdminRequest(request)))) return { mayReplaceCurated: true };
  await assertNotCurated(restaurantId);
  return { mayReplaceCurated: false };
}

/** A refused write answers with its own reason; anything else is this route's failure. */
function failureResponse(err: unknown, method: "GET" | "POST", error: string): NextResponse {
  if (err instanceof MenuWriteRefusedError) {
    return NextResponse.json({ success: false, error: err.message }, { status: err.status });
  }
  _logger.error(`[api/restaurants/alchemize-menu] ${method} failed:`, err);
  return NextResponse.json({ success: false, error }, { status: 500 });
}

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

    // A GET only reads: saving a menu takes a POST.
    const { menu, stored } = await viewRestaurantMenu({ restaurantId, ...(url ? { url } : {}) });

    return NextResponse.json({
      success: true,
      menu,
      stored,
    });
  } catch (err) {
    return failureResponse(err, "GET", "Failed to retrieve alchemized menu");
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
    const otherSite = refuseOtherSite(request);
    if (otherSite) return otherSite;

    const signedIn = await requireUserId(request);
    if ("response" in signedIn) return signedIn.response;

    const raw: unknown = await request.json().catch(() => null);
    const submission = readSubmission(raw);
    if ("response" in submission) return submission.response;
    const { restaurantId, restaurantName, url, menuText, refresh } = submission.data;
    const access = await authorizeMenuWrite(request, restaurantId);

    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId,
      forceRefresh: refresh === true,
      ...access,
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
    return failureResponse(err, "POST", "Failed to alchemize restaurant menu");
  }
}
