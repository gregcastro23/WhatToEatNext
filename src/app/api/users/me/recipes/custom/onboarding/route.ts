/**
 * GET /api/users/me/recipes/custom/onboarding: the signed-in user's first
 * onboarding recipe, or null, for the profile's "Your first recipe" card.
 *
 * @file src/app/api/users/me/recipes/custom/onboarding/route.ts
 */

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { _logger } from "@/lib/logger";
import { findFirstOnboardingRecipe } from "@/lib/recipes/onboardingCookbook";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ authenticated: false, recipe: null });
    }
    const recipe = await findFirstOnboardingRecipe(userId);
    return NextResponse.json({ authenticated: true, recipe });
  } catch (error) {
    _logger.error("[GET /api/users/me/recipes/custom/onboarding]", error);
    return NextResponse.json({ error: "Failed to load your first recipe" }, { status: 500 });
  }
}
