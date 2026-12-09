/**
 * Community Tips API
 * GET /api/recipes/[recipeId]/community-tips
 *
 * Returns top human user-submitted reviews (rating ≥ 4, non-empty review),
 * joined with user display data, ordered by rating DESC, limited to 10.
 *
 * Distinguishes healthy empty results from unavailable/degraded service states.
 */

import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database/connection";
import { _logger } from "@/lib/logger";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface TipRow {
  author_id?: string | null;
  author_name: string | null;
  author_email: string | null;
  share_identity?: boolean | null;
  dominant_element?: string | null;
  rating: number;
  review: string;
  updated_at: string;
}

export interface CommunityTip {
  author: string;
  authorId?: string | null;
  authorSlug?: string | null;
  isAgent?: boolean;
  dominantElement?: string | null;
  rating: number;
  tip: string;
  postedAt: string;
}

function displayName(row: TipRow): string {
  if (row.share_identity === false) return "Anonymous cook";
  if (row.author_name?.trim()) return row.author_name.trim();
  if (row.author_email) {
    const [local = row.author_email] = row.author_email.split("@");
    return local
      .split(/[-_]/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
  return "Anonymous cook";
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ recipeId: string }> },
): Promise<NextResponse> {
  const { recipeId } = await params;

  if (!recipeId || typeof recipeId !== "string" || !recipeId.trim()) {
    return NextResponse.json({ tips: [], error: "recipeId is required" }, { status: 400 });
  }

  try {
    const result = await executeQuery<TipRow>(
      `SELECT u.id AS author_id,
              COALESCE(up.name, u.name) AS author_name,
              u.email AS author_email,
              up.share_identity,
              up.dominant_element,
              uri.rating, uri.review, uri.updated_at
       FROM user_recipe_interactions uri
       JOIN users u ON u.id = uri.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE uri.recipe_id = $1
         AND COALESCE(u.is_agent, false) = false
         AND uri.rating >= 4
         AND uri.review IS NOT NULL
         AND length(uri.review) > 0
       ORDER BY uri.rating DESC, uri.updated_at DESC
       LIMIT 10`,
      [recipeId.trim()],
    );

    const tips: CommunityTip[] = result.rows.map((row) => {
      const concealed = row.share_identity === false;
      const authorId = !concealed && typeof row.author_id === "string" && row.author_id.trim()
        ? row.author_id.trim()
        : undefined;
      const dominantElement = !concealed && typeof row.dominant_element === "string" && row.dominant_element.trim()
        ? row.dominant_element.trim()
        : undefined;

      return {
        author: displayName(row),
        ...(authorId ? { authorId } : {}),
        ...(dominantElement ? { dominantElement } : {}),
        rating: row.rating,
        tip: row.review,
        postedAt: row.updated_at,
      };
    });

    return NextResponse.json({
      tips,
      recipeId: recipeId.trim(),
      totalTips: tips.length,
    });
  } catch (_error) {
    const emptyTips: CommunityTip[] = [];
    return NextResponse.json(
      {
        tips: emptyTips,
        error: "Community tips query failed; service temporarily unavailable",
        degraded: true,
      },
      { status: 503 },
    );
  }
}
