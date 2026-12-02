/**
 * Canonical Recipe-Builder Ingredient Catalog Adapter
 *
 * Replaces legacy `foodRecommender.getAllIngredients()` so `/recipe-builder`
 * search, prefill, and suggestions read the curated `unifiedIngredients`
 * catalog (including eggs, legumes, yogurts, plant milks in `beverage`, and
 * clean 14-category taxonomy) without importing the 1,662-line legacy module.
 */

import { unifiedIngredients } from "@/data/unified/ingredients";
import { isBoilerplateCoverageIngredient } from "@/lib/ingredients/coverageQuality";

export interface BuilderIngredient {
  name: string;
  category: string;
  id?: string;
  subCategory?: string;
  subcategory?: string;
  aliases?: string[];
  description?: string;
  elementalProperties: Record<string, number>;
  pairingRecommendations?: unknown;
  affinities?: string[];
  [key: string]: unknown;
}

const DEFAULT_ELEMENTALS: Readonly<Record<string, number>> = {
  Fire: 0.25,
  Water: 0.25,
  Earth: 0.25,
  Air: 0.25,
};

let cachedBuilderIngredients: readonly BuilderIngredient[] | null = null;

function toElementalRecord(props: Record<string, number> | undefined): Record<string, number> {
  if (!props) return { ...DEFAULT_ELEMENTALS };
  const Fire = typeof props.Fire === "number" ? props.Fire : 0.25;
  const Water = typeof props.Water === "number" ? props.Water : 0.25;
  const Earth = typeof props.Earth === "number" ? props.Earth : 0.25;
  const Air = typeof props.Air === "number" ? props.Air : 0.25;
  return { Fire, Water, Earth, Air };
}

/**
 * Return the deduplicated, non-boilerplate catalog ingredients for `/recipe-builder`.
 */
export function getBuilderIngredients(): readonly BuilderIngredient[] {
  if (cachedBuilderIngredients) return cachedBuilderIngredients;
  const deduped = new Map<string, BuilderIngredient>();

  for (const [key, raw] of Object.entries(unifiedIngredients)) {
    if (isBoilerplateCoverageIngredient(raw)) continue;
    const rawName = typeof raw.name === "string" && raw.name.trim().length > 0 ? raw.name : key;
    const normName = rawName.toLowerCase().replace(/_/g, " ").trim();
    if (!normName || deduped.has(normName)) continue;

    const aliases = "aliases" in raw && Array.isArray(raw.aliases)
      ? raw.aliases.filter((a): a is string => typeof a === "string")
      : undefined;
    const subCategory = "subCategory" in raw && typeof raw.subCategory === "string" ? raw.subCategory : undefined;
    const id = "id" in raw && typeof raw.id === "string" ? raw.id : key;
    const item: BuilderIngredient = {
      ...raw,
      id,
      name: rawName,
      category: raw.category || "misc",
      ...(aliases ? { aliases } : {}),
      ...(subCategory ? { subCategory } : {}),
      elementalProperties: toElementalRecord(raw.elementalProperties),
    };
    deduped.set(normName, item);
  }

  cachedBuilderIngredients = [...deduped.values()];
  return cachedBuilderIngredients;
}
