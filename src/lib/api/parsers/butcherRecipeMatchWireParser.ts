/**
 * Pure runtime wire parser for `GET /api/recipes?q=...` cut recipe summaries
 * rendered inside `/kitchen-lab/butcher` (`ButcherSourcesPanel.tsx`).
 *
 * Producer: `src/app/api/recipes/route.ts:24-58` (`handleGet` returning
 * `{ success: true, recipes, total }`).
 * Zero external dependencies, zero type assertions.
 *
 * @file src/lib/api/parsers/butcherRecipeMatchWireParser.ts
 */

import { isPlainObject, readString } from "./wirePrimitives";

export interface ButcherRecipeMatchSummary {
  id: string;
  name: string;
  cuisine?: string;
  description?: string;
}

function parseSummary(raw: unknown): ButcherRecipeMatchSummary | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const name = readString(raw.name);
  if (!id || !name) return null;
  if (raw.cuisine !== undefined && typeof raw.cuisine !== "string") return null;
  if (raw.description !== undefined && typeof raw.description !== "string") return null;
  const cuisine = readString(raw.cuisine);
  const description = readString(raw.description);
  return {
    id,
    name,
    ...(cuisine !== undefined ? { cuisine } : {}),
    ...(description !== undefined ? { description } : {}),
  };
}

/**
 * Parse `/api/recipes` search payload. Throws on malformed envelope or when
 * non-empty `recipes` rows arrive and all are malformed.
 */
export function parseButcherRecipeMatches(
  raw: unknown,
): readonly ButcherRecipeMatchSummary[] {
  if (!isPlainObject(raw) || typeof raw.success !== "boolean" || !Array.isArray(raw.recipes)) {
    throw new Error("Invalid /api/recipes response envelope");
  }
  if (raw.recipes.length === 0) return [];
  const matches: ButcherRecipeMatchSummary[] = [];
  for (const item of raw.recipes) {
    const parsed = parseSummary(item);
    if (parsed) matches.push(parsed);
  }
  if (matches.length === 0) {
    throw new Error("All /api/recipes summary rows were malformed");
  }
  return matches;
}
