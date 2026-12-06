/**
 * What a caller in the same process may ask of the recipe generator. The options
 * hang off the request object itself, so no HTTP request can set them.
 *
 * @file src/lib/cooking/recipeCallOptions.ts
 */

export interface RecipeCallOptions {
  /** Only today's free recipe: never debit tokens; answer 402 once it is used. */
  complimentaryOnly: boolean;
  /** The agents service gets this long, per attempt and in total, from the request's start. */
  upstreamBudgetMs: number;
}

const attached = new WeakMap<Request, RecipeCallOptions>();

export function attachRecipeCallOptions(request: Request, options: RecipeCallOptions): void {
  attached.set(request, options);
}

export function recipeCallOptions(request: Request): RecipeCallOptions | undefined {
  return attached.get(request);
}
