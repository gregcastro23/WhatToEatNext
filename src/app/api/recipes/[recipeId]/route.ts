import { NextResponse } from "next/server";
import { resolveTrackingUserId } from "@/lib/auth/resolveTrackingUserId";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { withObservability } from "@/lib/observability/withObservability";
import { rateLimit } from "@/lib/rateLimit";
import { loadAuthoredFacts, loadSimilarRecipePool, withAuthoredFactsAll } from "@/lib/recipes/recipeRefResolver";
import { withAuthoredFacts } from "@/lib/search/authoredFacts";
import { RecipeSchema } from "@/lib/validation/apiSchemas";
import { _recipeRecommender } from "@/services/recipeRecommendations";
import { sauceRecommender } from "@/services/sauceRecommender";
import { createLogger } from "@/utils/logger";

const logger = createLogger("recipes:detail");

export const dynamic = "force-dynamic";

const RECIPE_DETAIL_LIMIT = { window: 60_000, max: 60, bucket: "recipe-detail" };
const { HONO_API_URL } = process.env;

/** Safely extract cooking methods from a recipe regardless of singular/plural key. */
function getCookingMethods(recipe: Record<string, unknown>): string[] {
  const raw = recipe.cookingMethods ?? recipe.cookingMethod;
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map((m) =>
      typeof m === "string"
        ? m
        : typeof m === "object" && m !== null && "name" in m
          ? String((m as { name: unknown }).name)
          : "",
    )
    .filter(Boolean);
}

async function handleGet(request: Request, props: { params: Promise<{ recipeId: string }> }) {
  const rl = await rateLimit(request, RECIPE_DETAIL_LIMIT);
  if (!rl.allowed) return rl.response!;
  try {
    const { recipeId } = await props.params;

    // Proxy to Hono if configured
    if (HONO_API_URL) {
      try {
        const honoResponse = await fetch(`${HONO_API_URL}/api/recipes/${recipeId}`);
        if (honoResponse.ok) {
          const data: unknown = await honoResponse.json();
          return NextResponse.json(data);
        }
      } catch (err) {
        logger.error("Hono Gateway proxy failed for recipe", {
          recipeId,
          error: err,
        });
      }
    }

    // Use LocalRecipeService to fetch from database (matches /api/recipes listing)
    const { LocalRecipeService } = await import("@/services/LocalRecipeService");
    const liveRecipe = await LocalRecipeService.getRecipeById(recipeId);

    if (!liveRecipe) {
      return NextResponse.json({ success: false, error: "Recipe not found" }, { status: 404 });
    }
    // Served with its authored times and meal, never the live placeholders.
    const rawRecipe = withAuthoredFacts(liveRecipe, await loadAuthoredFacts(liveRecipe));

    // Validate recipe shape at the service boundary.
    // On failure we still serve the raw recipe; the warning surfaces schema
    // drift in logs without breaking the response.
    const parsed = RecipeSchema.safeParse(rawRecipe);
    if (!parsed.success) {
      logger.warn(`[recipeId] Recipe ${recipeId} has unexpected shape:`, parsed.error.flatten());
    }
    const recipe = parsed.success ? parsed.data : rawRecipe;

    // Ingredient classification
    const proteins = recipe.ingredients
      .filter((i) => i.category === "protein")
      .map((i) => i.name);
    const vegetables = recipe.ingredients
      .filter((i) => i.category === "vegetable")
      .map((i) => i.name);

    const cookingMethods = getCookingMethods(recipe);

    const recommendedSauces = await sauceRecommender.recommendSauce(recipe.cuisine ?? "", {
      ...(proteins[0] !== undefined ? { protein: proteins[0] } : {}),
      ...(vegetables[0] !== undefined ? { vegetable: vegetables[0] } : {}),
      ...(cookingMethods[0] !== undefined ? { cookingMethod: cookingMethods[0] } : {}),
    });

    const allRecipes = await loadSimilarRecipePool();
    const recommendedRecipes = await withAuthoredFactsAll(
      await _recipeRecommender.recommendSimilarRecipes(liveRecipe, allRecipes),
    );

    // Track interaction if user is logged in (Data Hose injection). The user is
    // resolved pre-response; the INSERT runs in the after() lifecycle.
    const viewerId = await resolveTrackingUserId(request);
    if (viewerId) {
      const payload = {
        recipeId,
        cuisine: recipe.cuisine,
        cookingMethod: cookingMethods[0],
        ingredients: recipe.ingredients.map((i) => i.name),
        complexity: "complexity" in recipe && typeof recipe.complexity === "string" ? recipe.complexity : "moderate",
        elementalBalance: recipe.elementalProperties,
      };
      runAfterResponse("recipes.recordView", async () => {
        const { recordInteraction } = await import("@/services/userInteractionsService");
        await recordInteraction({ userId: viewerId, type: "recipe_view", payload });
      });
    }

    return NextResponse.json({ success: true, recipe, recommendedSauces, recommendedRecipes });
  } catch (error) {
    logger.error("Error fetching recipe:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch recipe details" },
      { status: 500 },
    );
  }
}

export const GET = withObservability(
  { routeName: "/api/recipes/:recipeId" },
  handleGet,
);
