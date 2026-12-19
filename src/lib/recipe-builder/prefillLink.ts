/**
 * The Recipe Builder link that queues ingredients (omnibar Phase 4, "Cook
 * with this") and optional cooking methods from the Pan Simulator. One module
 * for the link and its reader, so parameter names cannot drift; kept free of
 * the builder's ingredient data so search and simulator chunks can import it.
 */
export const PREFILL_PARAM = "ingredients";
export const PREFILL_METHOD_PARAM = "method";
const MAX_LINK_INGREDIENTS = 8;

export function cookHref(name: string): string {
  return `/recipe-builder?${PREFILL_PARAM}=${encodeURIComponent(name)}`;
}

export function simulatorToBuilderHref(
  ingredientNames: readonly string[],
  methods: readonly string[] = [],
): string {
  const params = new URLSearchParams();
  for (const raw of ingredientNames.slice(0, MAX_LINK_INGREDIENTS)) {
    const trimmed = raw.trim();
    if (trimmed) params.append(PREFILL_PARAM, trimmed);
  }
  for (const raw of methods) {
    const trimmed = raw.trim();
    if (trimmed) params.append(PREFILL_METHOD_PARAM, trimmed);
  }
  const qs = params.toString();
  return qs ? `/recipe-builder?${qs}` : "/recipe-builder";
}
