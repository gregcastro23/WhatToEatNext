import "server-only";

import { allIngredients } from "@/data/ingredients";
import { enrichIngredientCulinaryProfile } from "@/data/ingredients/culinaryEnrichment";
import { isBoilerplateCoverageIngredient } from "@/lib/ingredients/coverageQuality";
import { ingredientSlug } from "@/lib/ingredients/ingredientSlug";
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
 * Returns the catalog projected down to {@link SLIM_FIELDS}, plus the stable
 * catalog `slug` for dossier deep-links (`/ingredients/[slug]`).
 */
export function getSlimIngredients(): SlimIngredient[] {
  if (cachedSlim) return cachedSlim;
  cachedSlim = Object.entries(allIngredients)
    // Auto-generated recipe-coverage entries (boilerplate copy + placeholder
    // nutrition) stay in the catalog for recipe mapping but are kept off the
    // browse page; surfacing them next to curated entries reads as low quality.
    .filter(([, ing]) => !isBoilerplateCoverageIngredient(ing))
    .map(([key, ing]) => {
      const enriched = enrichIngredientCulinaryProfile(key, ing);
      const picked = Object.fromEntries(
        Object.entries(enriched).filter(
          ([field, val]) => SLIM_FIELD_SET.has(field) && val !== undefined,
        ),
      );
      const slim: SlimIngredient = {
        ...picked,
        name: enriched.name,
        category: enriched.category,
        elementalProperties: enriched.elementalProperties,
        slug: ingredientSlug(key),
      };
      return slim;
    });
  return cachedSlim;
}
