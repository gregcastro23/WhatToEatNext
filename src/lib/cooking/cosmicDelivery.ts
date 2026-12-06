/**
 * Delivery of a generated recipe: the day's count and the stored replay are
 * written in one transaction, so a counted recipe can always be found again. If
 * that fails, the recipe is stored alone; a held free recipe is then counted
 * once more on its own, and its hold lapses if that fails too.
 *
 * @file src/lib/cooking/cosmicDelivery.ts
 */
import { withTransaction } from "@/lib/database";
import { _logger } from "@/lib/logger";
import { completeCosmicGenerationOperation, storeCosmicCompletion } from "./cosmicGenerationOperations";
import { countRecipe, type FreeRecipeSlot } from "./freeRecipeSlot";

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
  freeSlot,
  body,
}: {
  userId: string;
  /** The operation this request holds; `replay` stores the response for a retry with the same key. */
  operation: { operationKey: string; replay: boolean } | null;
  recipeId: string;
  /** The hold on today's free recipe, when this is it. */
  freeSlot: FreeRecipeSlot | null;
  body: (recipesGeneratedToday: number) => Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  const delivered = { userId, recipeId };
  try {
    return await withTransaction(async (client) => {
      const response = body(await countRecipe(userId, freeSlot, client));
      if (operation) await storeCosmicCompletion(completionOf(delivered, operation, response), client);
      return response;
    });
  } catch (err) {
    _logger.warn("[cosmic-delivery] failed to count and store the recipe:", err);
    const response = body(0);
    // Kept findable, so it replays and a charge for it stands.
    const stored = operation
      ? await completeCosmicGenerationOperation(completionOf(delivered, operation, response))
      : true;
    if (freeSlot && stored) {
      await countRecipe(userId, freeSlot).catch((countErr: unknown) => {
        _logger.warn("[cosmic-delivery] the free recipe stays uncounted; its hold will lapse:", countErr);
      });
    }
    return response;
  }
}
