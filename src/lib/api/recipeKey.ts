/**
 * Whether the generator is finished with an operation key: its charge came back,
 * or the request was already processed. The next attempt is then a new request
 * under a new key; reusing the old one would only be refused again.
 *
 * @file src/lib/api/recipeKey.ts
 */
export function isSpentRecipeKey(body: { error?: unknown; refunded?: unknown } | null): boolean {
  return body?.refunded === true || body?.error === "already_processed";
}
