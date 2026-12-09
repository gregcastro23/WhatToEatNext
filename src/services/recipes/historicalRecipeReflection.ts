import { resolveHistoricalLoreCritique } from "@/data/historicalCritiqueLore";
import { planetaryAgentsGateway } from "@/lib/agents/planetaryAgentsGateway";
import { _logger } from "@/lib/logger";
import { buildCatalogCritiqueText } from "@/lib/recipes/historicalAgentCopy";
import { deriveAgentDietaryProfile } from "@/lib/recipes/historicalAgentPersona";
import { extractRecipeCulinaryHooks } from "@/lib/recipes/historicalReviewUpgrade";
import type { Recipe } from "@/types/recipe";

interface ReflectionContext {
  agentSlug: string;
  agentName: string;
  diet: Record<string, unknown>;
  cuisine: string;
  recipeName: string;
  recipeId: string;
  dominantElement: string | null;
  recipe?: Recipe | null;
}

interface HistoricalRecipeReflection {
  text: string;
  contentState: "live" | "gateway-degraded" | "curated";
}

function buildGatewayPrompt(context: ReflectionContext): string {
  const hooks = context.recipe ? extractRecipeCulinaryHooks(context.recipe) : null;
  const ingContext =
    hooks && hooks.leadIngredients.length > 0
      ? ` Key ingredients: ${hooks.leadIngredients.join(", ")}.`
      : "";
  const methodContext = hooks?.primaryMethod ? ` Primary technique: ${hooks.primaryMethod}.` : "";
  return `As ${context.agentName}, write a grounded 2-3 sentence first-person culinary review of "${context.recipeName}" (${context.cuisine}).${ingContext}${methodContext} Focus directly on the dish's flavor balance, texture/cooking technique, and one practical seasoning or serving tip. Avoid esoteric jargon and do not recite a third-person biography.`;
}

async function gatewayReflection(context: ReflectionContext): Promise<HistoricalRecipeReflection | null> {
  try {
    const response = await planetaryAgentsGateway.chatWithAgent({
      agentId: context.agentSlug,
      userMessage: buildGatewayPrompt(context),
      culinaryContext: { selectedRecipeId: context.recipeId, cuisine: context.cuisine },
    });
    if (response.status === "live" && response.providerAgentId !== context.agentSlug) return null;
    if ((response.status === "live" || response.status === "degraded") && typeof response.content === "string" && response.content.trim().length > 20) {
      if (response.status === "degraded") {
        _logger.error(`[recipe-critique] Gateway chat returned degraded state for ${context.agentSlug}`);
      }
      return { text: response.content.trim(), contentState: response.status === "live" && response.metadata.aiGenerated === true ? "live" : "gateway-degraded" };
    }
  } catch (error) {
    _logger.error(`[recipe-critique] Gateway chat failed for ${context.agentSlug}`, error);
  }
  return null;
}

function curatedReflection(context: ReflectionContext): string {
  if (context.recipe) {
    const profile = deriveAgentDietaryProfile(context.agentSlug, context.diet);
    return buildCatalogCritiqueText({
      agentSlug: context.agentSlug,
      agentName: context.agentName,
      dominantElement: context.dominantElement,
      profile,
      recipe: context.recipe,
    });
  }
  const generator = resolveHistoricalLoreCritique(context.agentSlug);
  if (generator) return generator(context.recipeName, context.cuisine);
  return `In observing "${context.recipeName}", the ${context.dominantElement ?? "Fire"} element harmonizes the cooking heat and seasoning balance. Give the dish a brief rest before serving so the aromatics settle cleanly.`;
}

export async function generateHistoricalReflection(context: ReflectionContext): Promise<HistoricalRecipeReflection> {
  const generated = await gatewayReflection(context);
  if (generated) return generated;
  _logger.error(`[recipe-critique] Used curated lore fallback for ${context.agentSlug}`);
  return { text: curatedReflection(context), contentState: "curated" };
}
