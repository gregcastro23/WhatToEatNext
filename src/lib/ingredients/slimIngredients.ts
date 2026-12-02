import "server-only";

import { enrichIngredientCulinaryProfile } from "@/data/ingredients/culinaryEnrichment";
import { isBoilerplateCoverageIngredient } from "@/lib/ingredients/coverageQuality";
import { catalogRecord, getIngredientCatalog } from "@/lib/ingredients/ingredientCatalog";
import type { Ingredient } from "@/types";

export type SlimIngredient = Ingredient & { slug?: string };

/**
 * Slim projection of the ingredient catalog for the `/ingredients` page.
 *
 * The full `allIngredients` collection is ~2.6 MB of serialized data (1021
 * ingredients × heavy alchemical / astrological / nutritional / lunar fields).
 * The discovery page only reads a small slice of that — list search/filter,
 * the Amazon Fresh mapping, and `getCulinaryDetails()` for expanded cards.
 *
 * Importing the full catalog into the `"use client"` page shipped the entire
 * 2.6 MB to the browser (and baked it into the static prerender). This module
 * is `server-only`, so it stays out of the client bundle; the server component
 * passes the slim array (~1.1 MB, ~43% of full) to the client island as props
 * instead. Everything dropped here (lunarPhaseModifiers, nutritional / sensory
 * / astrological profiles, storage, etc.) is unused by the page.
 *
 * Keep this field list in sync with the reads in
 * `src/app/ingredients/IngredientsExplorer.tsx` — adding a new field access
 * there means adding it here. NOTE: that file reads several fields through type
 * casts (`(ingredient as {...}).image_url`, `getCulinaryDetails`'s `root.*`),
 * which a plain `ingredient.field` grep misses — audit casts too.
 */
const SLIM_FIELDS = [
  // list / search / card render + Amazon Fresh mapping
  "id",
  "name",
  "category",
  "subcategory",
  "subCategory",
  "description",
  "elementalProperties",
  "seasonality",
  "season",
  "origin",
  "qualities",
  // card hero image — read via cast in IngredientsExplorer (image_url/imageUrl)
  "image_url",
  "imageUrl",
  // getCulinaryDetails() — read on cards & expanded views
  "culinaryProfile",
  "culinaryApplications",
  "flavorProfile",
  "culinaryUses",
  "uses",
  "cookingMethods",
  "cuisineAffinity",
  "pairings",
  "pairingRecommendations",
  "affinities",
  "preparationTips",
  "substitutions",
  "storage",
  "notes",
] as const;

const SLIM_FIELD_SET: ReadonlySet<string> = new Set<string>(SLIM_FIELDS);

let cachedSlim: SlimIngredient[] | null = null;

/**
 * Returns the union catalog projected down to {@link SLIM_FIELDS}, plus the stable
 * catalog `slug` for dossier deep-links (`/ingredients/[slug]`).
 */
export function getSlimIngredients(): SlimIngredient[] {
  if (cachedSlim) return cachedSlim;
  const rows: SlimIngredient[] = [];
  for (const entry of getIngredientCatalog().entries) {
    const base = catalogRecord(entry);
    if (isBoilerplateCoverageIngredient(base)) continue;
    const enriched = enrichIngredientCulinaryProfile(entry.key, base);
    const picked = Object.fromEntries(
      Object.entries(enriched).filter(
        ([field, val]) => SLIM_FIELD_SET.has(field) && val !== undefined,
      ),
    );
    const category =
      typeof enriched.category === "string"
        ? enriched.category
        : (entry.source?.category ?? entry.unified?.category ?? "misc");
    const elementalProperties =
      entry.source?.elementalProperties ??
      entry.unified?.elementalProperties ?? { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };
    rows.push({
      ...picked,
      name: entry.name,
      category,
      elementalProperties,
      slug: entry.slug,
      ...(entry.imageUrl !== null ? { image_url: entry.imageUrl, imageUrl: entry.imageUrl } : {}),
    });
  }
  cachedSlim = rows;
  return cachedSlim;
}
