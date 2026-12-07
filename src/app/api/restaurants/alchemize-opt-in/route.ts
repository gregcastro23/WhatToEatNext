/**
 * Restaurant Recipe Alchemization Opt-In API Route
 *
 * GET /api/restaurants/alchemize-opt-in?restaurantId=...
 *   Checks if a restaurant is opted in to recipe alchemization. The submissions
 *   themselves carry contact emails, so only an admin receives them.
 *
 * POST /api/restaurants/alchemize-opt-in
 *   Records an owner/chef opt-in or diner nomination. Every submission starts
 *   "pending": nothing proves the sender runs the restaurant, so approval (and
 *   `restaurants.alchemize_opt_in`) is set by an admin in the database.
 *
 * @file src/app/api/restaurants/alchemize-opt-in/route.ts
 */

import { NextResponse } from "next/server";
import { validateAdminRequest } from "@/lib/auth/validateRequest";
import { executeQuery } from "@/lib/database/connection";
import { _logger } from "@/lib/logger";
import { RestaurantAlchemizeOptInSchema } from "@/lib/validation/apiSchemas";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export interface RestaurantAlchemizeOptInRow {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  contact_email: string;
  role: "owner" | "chef" | "diner_nomination";
  signature_dishes_to_alchemize: string[];
  recipe_notes: string | null;
  status: "pending" | "approved" | "alchemized";
  created_at: string;
}

async function readSubmissions(restaurantId: string): Promise<RestaurantAlchemizeOptInRow[]> {
  const result = await executeQuery<RestaurantAlchemizeOptInRow>(
    `SELECT id, restaurant_id, restaurant_name, contact_email, role,
            signature_dishes_to_alchemize, recipe_notes, status, created_at
     FROM restaurant_alchemize_opt_ins
     WHERE restaurant_id = $1
     ORDER BY created_at DESC`,
    [restaurantId],
  );
  return result.rows;
}

async function readStatuses(restaurantId: string): Promise<Array<Pick<RestaurantAlchemizeOptInRow, "status">>> {
  const result = await executeQuery<Pick<RestaurantAlchemizeOptInRow, "status">>(
    `SELECT status FROM restaurant_alchemize_opt_ins WHERE restaurant_id = $1`,
    [restaurantId],
  );
  return result.rows;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const restaurantId = searchParams.get("restaurantId")?.trim();

    if (!restaurantId) {
      return NextResponse.json(
        { success: false, error: "restaurantId query parameter is required" },
        { status: 400 },
      );
    }

    // Check if the restaurant table has alchemize_opt_in = TRUE
    const restCheck = await executeQuery<{ alchemize_opt_in: boolean | null }>(
      `SELECT alchemize_opt_in FROM restaurants WHERE id = $1 OR external_id = $1 LIMIT 1`,
      [restaurantId],
    );
    const isAlchemizedPartner = Boolean(restCheck.rows[0]?.alchemize_opt_in);

    const isAdmin = !("error" in (await validateAdminRequest(request)));
    const submissions = isAdmin ? await readSubmissions(restaurantId) : null;
    const statuses = submissions ?? (await readStatuses(restaurantId));

    return NextResponse.json({
      success: true,
      restaurantId,
      isAlchemizedPartner,
      hasOptedIn: isAlchemizedPartner || statuses.some((r) => r.status === "approved" || r.status === "alchemized"),
      ...(submissions ? { optIns: submissions } : {}),
    });
  } catch (err) {
    _logger.error("[alchemize-opt-in:GET] Failed to check status:", err);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve alchemize opt-in status" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw: unknown = await request.json().catch(() => null);
    if (!raw) {
      return NextResponse.json(
        { success: false, error: "Invalid JSON body" },
        { status: 400 },
      );
    }

    const parseResult = RestaurantAlchemizeOptInSchema.safeParse(raw);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: parseResult.error.flatten(),
        },
        { status: 400 },
      );
    }

    const {data} = parseResult;

    const result = await executeQuery<RestaurantAlchemizeOptInRow>(
      `INSERT INTO restaurant_alchemize_opt_ins (
         restaurant_id, restaurant_name, contact_email, role,
         signature_dishes_to_alchemize, recipe_notes, status
       ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING id, restaurant_id, restaurant_name, contact_email, role,
                 signature_dishes_to_alchemize, recipe_notes, status, created_at`,
      [
        data.restaurantId,
        data.restaurantName,
        data.contactEmail,
        data.role,
        data.signatureDishesToAlchemize ?? [],
        data.recipeNotes?.trim() ?? null,
      ],
    );

    return NextResponse.json(
      {
        success: true,
        message:
          data.role === "diner_nomination"
            ? `Thank you! Nomination for ${data.restaurantName} received.`
            : `Thank you! The opt-in for ${data.restaurantName} is awaiting verification.`,
        optIn: result.rows[0],
      },
      { status: 201 },
    );
  } catch (err) {
    _logger.error("[alchemize-opt-in:POST] Failed to save opt-in:", err);
    return NextResponse.json(
      { success: false, error: "Failed to submit recipe alchemization opt-in" },
      { status: 500 },
    );
  }
}
