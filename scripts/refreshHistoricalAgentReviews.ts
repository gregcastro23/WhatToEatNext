/**
 * scripts/refreshHistoricalAgentReviews.ts
 *
 * Idempotent maintenance script to refresh legacy esoteric/bio-dumping
 * historical agent reviews in `recipe_reflections` and `feed_events`
 * into recipe-focused culinary reviews.
 *
 * Usage:
 *   bun scripts/refreshHistoricalAgentReviews.ts            # dry-run (default)
 *   bun scripts/refreshHistoricalAgentReviews.ts --dry-run
 *   bun scripts/refreshHistoricalAgentReviews.ts --apply
 *   bun scripts/refreshHistoricalAgentReviews.ts --apply --limit=100
 */

import { executeQuery, closeDatabase } from "../src/lib/database/connection";
import {
  buildCatalogCritiqueText,
  upgradeLegacyEsotericReview,
} from "../src/lib/recipes/historicalAgentCopy";
import { deriveAgentDietaryProfile } from "../src/lib/recipes/historicalAgentPersona";
import { LocalRecipeService } from "../src/services/LocalRecipeService";
import type { Recipe } from "../src/types/recipe";

export interface RefreshReviewCliOptions {
  apply: boolean;
  limit: number | null;
}

export function parseRefreshReviewArgs(
  argv: readonly string[],
): RefreshReviewCliOptions {
  let apply = false;
  let limit: number | null = null;

  for (const arg of argv) {
    if (arg === "--apply") {
      apply = true;
    } else if (arg === "--dry-run" || arg === "-n") {
      apply = false;
    } else if (arg.startsWith("--limit=")) {
      const parsed = Number.parseInt(arg.slice("--limit=".length), 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        limit = parsed;
      }
    }
  }

  return { apply, limit };
}

export function computeUpgradedAgentReviewText(params: {
  existingReview: string;
  recipeId?: string | null;
  recipeName?: string | null;
  agentSlug: string;
  agentName: string;
  dominantElement?: string | null;
  dietaryPreferences?: Record<string, unknown> | null;
  recipe?: Recipe | null;
}): string | null {
  const upgraded = upgradeLegacyEsotericReview({
    review: params.existingReview,
    ...(params.recipeName ? { recipeName: params.recipeName } : {}),
    agentSlug: params.agentSlug,
    agentName: params.agentName,
    ...(params.recipe ? { recipe: params.recipe } : {}),
  });

  if (upgraded === params.existingReview) {
    return null;
  }

  if (params.recipe) {
    const profile = deriveAgentDietaryProfile(
      params.agentSlug,
      params.dietaryPreferences ?? null,
    );
    return buildCatalogCritiqueText({
      agentSlug: params.agentSlug,
      agentName: params.agentName,
      dominantElement: params.dominantElement ?? null,
      profile,
      recipe: params.recipe,
    });
  }

  return upgraded;
}

interface LegacyReflectionRow {
  id: string;
  recipe_id: string;
  review: string;
  author_email: string | null;
  author_name: string | null;
  dominant_element: string | null;
  dietary_preferences: Record<string, unknown> | null;
}

interface LegacyFeedEventRow {
  id: string;
  metadata_payload: Record<string, unknown> | null;
  actor_email: string | null;
  actor_name: string | null;
  dominant_element: string | null;
  dietary_preferences: Record<string, unknown> | null;
}

function slugFromEmail(email: string | null, fallbackName: string): string {
  if (email && email.includes("@")) {
    return (email.split("@")[0] ?? fallbackName).toLowerCase().trim();
  }
  return fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function runRefreshHistoricalAgentReviews(
  options: RefreshReviewCliOptions,
): Promise<void> {
  const catalog = await LocalRecipeService.getAllRecipes();
  const recipeById = new Map<string, Recipe>();
  for (const recipe of catalog) {
    recipeById.set(recipe.id, recipe);
  }

  const limitClause = options.limit ? `LIMIT ${options.limit}` : "";

  const reflectionsRes = await executeQuery<LegacyReflectionRow>(
    `SELECT rr.id, rr.recipe_id, rr.review, u.email AS author_email,
            COALESCE(up.name, u.name) AS author_name,
            up.dominant_element, up.dietary_preferences
       FROM recipe_reflections rr
       JOIN users u ON u.id = rr.author_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE rr.is_agent = true
        AND rr.deleted_at IS NULL
        AND (
          rr.review LIKE 'From the perspective of %'
          OR rr.review LIKE 'In observing %'
          OR rr.review LIKE '%exemplifies this balance at the table.'
        )
      ORDER BY rr.created_at DESC
      ${limitClause}`,
  );

  let reflectionUpdated = 0;
  for (const row of reflectionsRes.rows) {
    const agentName = row.author_name?.trim() || "Historical Agent";
    const agentSlug = slugFromEmail(row.author_email, agentName);
    const recipe = recipeById.get(row.recipe_id) ?? null;
    const nextText = computeUpgradedAgentReviewText({
      existingReview: row.review,
      recipeId: row.recipe_id,
      recipeName: recipe?.name ?? null,
      agentSlug,
      agentName,
      dominantElement: row.dominant_element,
      dietaryPreferences: row.dietary_preferences,
      recipe,
    });
    if (!nextText) continue;

    if (options.apply) {
      await executeQuery(
        `UPDATE recipe_reflections SET review = $1, updated_at = now() WHERE id = $2`,
        [nextText, row.id],
      );
    } else if (reflectionUpdated < 3) {
      console.log(`[dry-run reflection ${row.id}] ${agentSlug}: "${nextText}"`);
    }
    reflectionUpdated += 1;
  }

  const eventsRes = await executeQuery<LegacyFeedEventRow>(
    `SELECT fe.id, fe.metadata_payload, u.email AS actor_email,
            COALESCE(up.name, u.name) AS actor_name,
            up.dominant_element, up.dietary_preferences
       FROM feed_events fe
       JOIN users u ON u.id = fe.actor_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE fe.event_type = 'recipe_review'
        AND COALESCE(u.is_agent, false) = true
        AND (
          COALESCE(fe.metadata_payload->>'review', '') LIKE 'From the perspective of %'
          OR COALESCE(fe.metadata_payload->>'review', '') LIKE 'In observing %'
          OR COALESCE(fe.metadata_payload->>'review', '') LIKE '%exemplifies this balance at the table.'
        )
      ORDER BY fe.created_at DESC
      ${limitClause}`,
  );

  let eventUpdated = 0;
  for (const row of eventsRes.rows) {
    const meta = row.metadata_payload ?? {};
    const existingReview = typeof meta.review === "string" ? meta.review : "";
    if (!existingReview) continue;

    const rawRecipeId = meta.recipeId ?? meta.recipe_id;
    const recipeId = typeof rawRecipeId === "string" ? rawRecipeId : null;
    const recipeName = typeof meta.recipeName === "string" ? meta.recipeName : null;
    const agentName = row.actor_name?.trim() || "Historical Agent";
    const agentSlug = slugFromEmail(row.actor_email, agentName);
    const recipe = recipeId ? (recipeById.get(recipeId) ?? null) : null;

    const nextText = computeUpgradedAgentReviewText({
      existingReview,
      recipeId,
      recipeName,
      agentSlug,
      agentName,
      dominantElement: row.dominant_element,
      dietaryPreferences: row.dietary_preferences,
      recipe,
    });
    if (!nextText) continue;

    if (options.apply) {
      await executeQuery(
        `UPDATE feed_events
            SET metadata_payload = jsonb_set(COALESCE(metadata_payload, '{}'::jsonb), '{review}', to_jsonb($1::text), true)
          WHERE id = $2`,
        [nextText, row.id],
      );
    } else if (eventUpdated < 3) {
      console.log(`[dry-run feed_event ${row.id}] ${agentSlug}: "${nextText}"`);
    }
    eventUpdated += 1;
  }

  console.log(
    `[refresh-historical-reviews] mode=${options.apply ? "APPLY" : "DRY-RUN"} | reflections matched=${reflectionsRes.rows.length}, updated=${reflectionUpdated} | feed_events matched=${eventsRes.rows.length}, updated=${eventUpdated}`,
  );
}

if (process.argv[1]?.includes("refreshHistoricalAgentReviews")) {
  const cliOptions = parseRefreshReviewArgs(process.argv.slice(2));
  runRefreshHistoricalAgentReviews(cliOptions)
    .then(async () => {
      await closeDatabase();
    })
    .catch(async (err: unknown) => {
      console.error("[refresh-historical-reviews] Fatal error:", err);
      await closeDatabase();
      process.exit(1);
    });
}
