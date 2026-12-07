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
 * Only an admin may replace a curated menu (see `restaurantMenuCuration`), and
 * only by POST; a POST that carries a cookie also needs an allowed origin. Any
 * other signed-in POST or `refresh=true` for a curated menu gets 403. A
 * non-admin's write gets 503 when the menu cannot be checked. Viewing stays
 * public.
 *
 * @file src/app/api/restaurants/alchemize-menu/route.ts
 */

import { NextResponse } from "next/server";
import { checkAllowedOrigin } from "@/lib/auth/originCheck";
import { requireUserId } from "@/lib/auth/requireUserId";
import { getUserIdFromRequest, validateAdminRequest } from "@/lib/auth/validateRequest";
import { _logger } from "@/lib/logger";
import { isPublicHttpUrl } from "@/lib/security/publicHttpFetch";
import {
  AlchemizeRestaurantMenuSchema,
  type AlchemizeRestaurantMenu,
} from "@/lib/validation/apiSchemas";
import { getOrAlchemizeRestaurantMenu } from "@/services/restaurantMenuAlchemyService";
import {
  ADMIN_ONLY_REFUSAL,
  assertNotCurated,
  BY_ADDRESS_REFUSAL,
  MenuWriteRefusedError,
  OTHER_SITE_REFUSAL,
} from "@/services/restaurantMenuCuration";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** What a write may do to a curated menu. */
interface CuratedAccess {
  mayReplaceCurated: boolean;
  /** Why it may not. */
  curatedRefusal?: string;
}

/** Why an admin's request may not replace a curated menu; null when it may. */
function adminRefusal(request: NextRequest): string | null {
  // Only a submission replaces one. A GET handler also answers HEAD.
  if (request.method !== "POST") return BY_ADDRESS_REFUSAL;
  // A cookie alone does not show which site a request came from.
  if (request.headers.has("cookie") && !checkAllowedOrigin(request).allowed) return OTHER_SITE_REFUSAL;
  return null;
}

/**
 * What this write may do to a curated menu. A write that may not replace one is
 * refused here for a curated menu, with `MenuWriteRefusedError`, before any
 * menu page is fetched.
 */
async function authorizeMenuWrite(request: NextRequest, restaurantId: string): Promise<CuratedAccess> {
  const isAdmin = !("error" in (await validateAdminRequest(request)));
  const refusal = isAdmin ? adminRefusal(request) : ADMIN_ONLY_REFUSAL;
  if (refusal === null) return { mayReplaceCurated: true };
  // An admin's write to any other menu does not depend on this check.
  await assertNotCurated(restaurantId, { refusal, allowUnchecked: isAdmin });
  return { mayReplaceCurated: false, curatedRefusal: refusal };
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

    const forceRefresh = searchParams.get("refresh") === "true";
    const userId = await getUserIdFromRequest(request);
    if (forceRefresh && !userId) {
      return NextResponse.json({ success: false, error: "Sign in required" }, { status: 401 });
    }

    // A refresh asks to replace the menu. A plain view never writes a curated one.
    const access: CuratedAccess = forceRefresh
      ? await authorizeMenuWrite(request, restaurantId)
      : { mayReplaceCurated: false };

    // Another site can send a signed-in browser here, so only a request from
    // our own pages may write; and a refused address must not replace a menu.
    const persist =
      userId !== null && url === requestedUrl && request.headers.get("sec-fetch-site") === "same-origin";
    const menu = await getOrAlchemizeRestaurantMenu({
      restaurantId,
      forceRefresh,
      persist,
      ...access,
      ...(url ? { url } : {}),
    });

    return NextResponse.json({
      success: true,
      menu,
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
