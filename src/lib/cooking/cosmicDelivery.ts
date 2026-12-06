/**
 * Delivery of a generated recipe: the day's count and the stored replay are
 * written in one transaction, so a counted recipe can always be found again. If
 * that fails, the recipe is stored alone, uncounted.
 *
 * @file src/lib/cooking/cosmicDelivery.ts
 */
import { executeQuery, withTransaction } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { completeCosmicGenerationOperation, storeCosmicCompletion } from "./cosmicGenerationOperations";
import type { PoolClient } from "pg";

/** Counts one of today's recipes; returns the new count. */
async function countRecipe(userId: string, client: PoolClient): Promise<number> {
  const result = await executeQuery<{ recipes_generated: number }>(
    `INSERT INTO user_daily_limits (user_id, date, recipes_generated)
     VALUES ($1, CURRENT_DATE, 1)
     ON CONFLICT (user_id, date)
     DO UPDATE SET recipes_generated = user_daily_limits.recipes_generated + 1
     RETURNING recipes_generated`,
    [userId],
    { client },
  );
  return result.rows[0]?.recipes_generated ?? 1;
}

/** The write that stores a delivered recipe on its operation. */
function completionOf(
  { userId, recipeId }: { userId: string; recipeId: string },
  { operationKey, replay }: { operationKey: string; replay: boolean },
  response: Record<string, unknown>,
): Parameters<typeof storeCosmicCompletion>[0] {
  return { userId, operationKey, recipeId, ...(replay ? { responsePayload: response } : {}) };
}

/**
 * Returns the response for a delivered recipe. When even storing it alone fails,
 * its open operation lets the reconciler return any charge.
 */
export async function deliverRecipe({
  userId,
  operation,
  recipeId,
  body,
}: {
  userId: string;
  /** The operation this request holds; `replay` stores the response for a retry with the same key. */
  operation: { operationKey: string; replay: boolean } | null;
  recipeId: string;
  body: (recipesGeneratedToday: number) => Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  const delivered = { userId, recipeId };
  try {
    return await withTransaction(async (client) => {
      const response = body(await countRecipe(userId, client));
      if (operation) await storeCosmicCompletion(completionOf(delivered, operation, response), client);
      return response;
    });
  } catch (err) {
    _logger.warn("[cosmic-delivery] failed to count and store the recipe:", err);
    const response = body(0);
    // Kept findable, so it replays and a charge for it stands.
    if (operation) await completeCosmicGenerationOperation(completionOf(delivered, operation, response));
    return response;
  }
}
