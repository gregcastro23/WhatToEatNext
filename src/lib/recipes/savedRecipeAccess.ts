/**
 * Who may open a saved recipe by its id: its owner, and anyone when an agent
 * account owns it. One statement decides, so a recipe that may not be read
 * looks the same as one that does not exist.
 *
 * @file src/lib/recipes/savedRecipeAccess.ts
 */
import { AGENTIC_EMAIL_DOMAIN } from "@/lib/agents/canonicalizeAgentEmail";
import { executeQuery } from "@/lib/database/connection";

/**
 * An agent-domain account that holds a real person's record (see
 * `historicalAgentEngagementQueries`): its recipes are private like any
 * person's.
 */
const PERSONAL_AGENT_DOMAIN_ACCOUNT = "greg-castro-1991@agentic.alchm.kitchen";

const RECIPE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ReadableSavedRecipe {
  id: string;
  name: string;
  cuisine: string | null;
  payload: Record<string, unknown> | null;
  notes: string | null;
  is_owner: boolean;
}

/** The recipe `viewerId` may read (null when signed out), or null. */
export async function findReadableSavedRecipe(
  id: string,
  viewerId: string | null,
): Promise<ReadableSavedRecipe | null> {
  if (!RECIPE_ID.test(id)) return null;
  const result = await executeQuery<ReadableSavedRecipe>(
    `SELECT r.id, r.name, r.cuisine, r.payload, r.notes,
            COALESCE(r.user_id::text = $2, false) AS is_owner
       FROM user_custom_recipes r
       JOIN users u ON u.id = r.user_id
      WHERE r.id = $1
        AND (r.user_id::text = $2 OR (lower(u.email) LIKE $3 AND lower(u.email) <> $4))`,
    [id, viewerId, `%${AGENTIC_EMAIL_DOMAIN}`, PERSONAL_AGENT_DOMAIN_ACCOUNT],
  );
  return result.rows[0] ?? null;
}
