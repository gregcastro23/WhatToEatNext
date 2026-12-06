/**
 * The answer while another request is generating today's free recipe: nothing is
 * charged and the caller's key is freed, so a retry runs at once.
 *
 * @file src/app/api/generate-cosmic-recipe/freeRecipeBusy.ts
 */
import { releaseCosmicClaim, type CosmicGenerationOperationRow } from "@/lib/cooking/cosmicGenerationOperations";

export async function freeRecipeBusy(claim: CosmicGenerationOperationRow | null): Promise<Response> {
  const message = "Your free recipe is still being made. Try again in a moment.";
  await releaseCosmicClaim(claim, { errorMessage: message });
  return new Response(JSON.stringify({ error: "free_recipe_in_progress", message }), {
    status: 409,
    headers: { "Content-Type": "application/json" },
  });
}
