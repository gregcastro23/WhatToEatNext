import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { _logger } from "@/lib/logger";
import { findReadableSavedRecipe, type ReadableSavedRecipe } from "@/lib/recipes/savedRecipeAccess";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Answers depend on who is signed in, so nothing may cache them. */
const PRIVATE_ANSWER = { "Cache-Control": "private, no-store" };

/** The signed-in user's id; null when signed out or the session cannot be read. */
async function sessionUserId(): Promise<string | null> {
  try {
    const session = await auth();
    const id = session?.user?.id;
    return typeof id === "string" && id.length > 0 ? id : null;
  } catch (error) {
    _logger.warn("[GET /api/recipes/custom] Could not read the session:", error);
    return null;
  }
}

/** The recipe as the page reads it; notes only for its owner. */
function recipeFor(row: ReadableSavedRecipe): Record<string, unknown> {
  const recipe: Record<string, unknown> = {
    id: row.id,
    name: row.name,
    cuisine: row.cuisine ?? undefined,
    notes: row.notes ?? undefined,
    ...(typeof row.payload === "object" && row.payload !== null ? row.payload : {}),
  };
  if (row.is_owner) return recipe;
  const shared: Record<string, unknown> = { ...recipe };
  delete shared.notes;
  return shared;
}

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing id parameter" }, { status: 400 });
  }

  try {
    const row = await findReadableSavedRecipe(id, await sessionUserId());
    if (!row) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404, headers: PRIVATE_ANSWER });
    }
    return NextResponse.json({ success: true, recipe: recipeFor(row) }, { headers: PRIVATE_ANSWER });
  } catch (error) {
    _logger.error("[GET /api/recipes/custom]", error);
    return NextResponse.json({ error: "Failed to fetch custom recipe" }, { status: 500 });
  }
}
