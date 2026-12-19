/**
 * Culinary role classification, fat smoke-point data, and soft ingredient
 * equivalence families for the Guided Pan-First Cooking Simulator.
 *
 * @file src/lib/cooking/simulator/roleClassifier.ts
 */

import type { CulinaryRole } from "./types";

const FAT_KEYS: ReadonlySet<string> = new Set([
  "unsalted_butter",
  "butter",
  "salted_butter",
  "ghee",
  "clarified_butter",
  "lard",
  "duck_fat",
  "beef_tallow",
  "schmaltz",
  "bacon_fat",
  "shortening",
  "margarine",
]);

const AROMATIC_KEYS: ReadonlySet<string> = new Set([
  "garlic",
  "shallot",
  "yellow_onion",
  "onion",
  "red_onion",
  "white_onion",
  "sweet_onion",
  "pearl_onions",
  "ginger",
  "scallion",
  "green_onion",
  "leek",
  "celery",
  "lemongrass",
  "galangal",
  "thai_chilies",
  "jalapeno",
  "serrano_chiles",
  "habanero",
  "scotch_bonnet_pepper",
  "poblano_peppers",
  "red_pepper_flakes",
  "fennel_seeds",
  "cumin_seeds",
  "mustard_seeds",
  "curry_leaves",
]);

const LIQUID_SAUCE_KEYS: ReadonlySet<string> = new Set([
  "soy_sauce",
  "tamari",
  "fish_sauce",
  "oyster_sauce",
  "hoisin_sauce",
  "worcestershire_sauce",
  "sriracha",
  "tomato_sauce",
  "crushed_tomatoes",
  "coconut_milk",
  "heavy_cream",
  "buttermilk",
  "mirin",
  "sake",
  "shaoxing_wine",
  "dry_white_wine",
  "white_wine",
  "red_wine",
  "lemon_juice",
  "lime_juice",
  "dijon_mustard",
  "honey",
  "maple_syrup",
  "gochujang",
  "miso",
  "white_miso",
  "red_curry_paste",
  "green_curry_paste",
  "thai_yellow_curry_paste",
  "enchilada_sauce",
  "sweetened_condensed_milk",
  "tahini",
  "tomato_paste",
]);

const LIQUID_SAUCE_SUFFIXES: readonly string[] = [
  "_sauce",
  "_broth",
  "_stock",
  "_vinegar",
  "_wine",
  "_paste",
];

const FINISH_KEYS: ReadonlySet<string> = new Set([
  "sesame_seeds",
  "capers",
  "lemon",
  "lime",
  "parmesan",
  "pecorino_romano",
  "nutritional_yeast",
  "kosher_salt",
  "sea_salt",
  "salt",
  "table_salt",
  "black_pepper",
  "white_pepper",
]);

export const ZERO_SIGNAL_STAPLES: ReadonlySet<string> = new Set([
  "salt",
  "kosher_salt",
  "sea_salt",
  "table_salt",
  "water",
  "black_pepper",
]);

export const KEPT_AROMATICS: ReadonlySet<string> = new Set([
  "garlic",
  "onion",
  "yellow_onion",
  "shallot",
  "ginger",
  "scallion",
]);

export const THICKENER_KEYS: ReadonlySet<string> = new Set([
  "cornstarch",
  "all_purpose_flour",
  "potato_starch",
  "tapioca_starch",
  "arrowroot_powder",
  "xanthan_gum",
  "gelatin",
  "baking_powder",
  "baking_soda",
]);

const SMOKE_POINTS_C: Readonly<Record<string, number>> = {
  unsalted_butter: 175,
  butter: 175,
  salted_butter: 175,
  sesame_oil: 177,
  coconut_oil: 177,
  lard: 190,
  olive_oil: 195,
  extra_virgin_olive_oil: 195,
  vegetable_oil: 215,
  canola_oil: 215,
  sunflower_oil: 215,
  corn_oil: 215,
  grapeseed_oil: 215,
  peanut_oil: 232,
  ghee: 250,
  clarified_butter: 250,
  avocado_oil: 270,
};

const DEFAULT_GRAMS_BY_ROLE: Readonly<Record<CulinaryRole, number>> = {
  fat: 14,
  aromatic: 18,
  anchor: 170,
  liquid_sauce: 45,
  herb_spice_finish: 5,
};

interface EquivalenceFamily {
  readonly credit: number;
  readonly members: readonly string[];
}

const EQUIVALENT_FAMILIES: readonly EquivalenceFamily[] = [
  { credit: 0.8, members: ["vegetable_oil", "peanut_oil", "canola_oil", "sunflower_oil", "corn_oil"] },
  { credit: 0.9, members: ["onion", "yellow_onion", "white_onion"] },
  { credit: 0.95, members: ["butter", "unsalted_butter", "salted_butter"] },
  { credit: 0.85, members: ["butter", "unsalted_butter", "salted_butter", "clarified_butter", "ghee"] },
  { credit: 0.95, members: ["flour", "all_purpose_flour", "bread_flour"] },
  { credit: 0.95, members: ["white_wine", "dry_white_wine"] },
  { credit: 0.9, members: ["chicken_broth", "chicken_stock", "stock"] },
  { credit: 0.9, members: ["vegetable_broth", "vegetable_stock"] },
  { credit: 0.9, members: ["lemon", "lemon_juice"] },
  { credit: 0.9, members: ["lime", "lime_juice"] },
];

export function classifyIngredientRole(key: string, category: string): CulinaryRole {
  const cat = category.toLowerCase();
  if (cat === "oil" || FAT_KEYS.has(key)) return "fat";
  if (AROMATIC_KEYS.has(key)) return "aromatic";
  if (cat === "vinegar" || cat === "beverage" || LIQUID_SAUCE_KEYS.has(key)) {
    return "liquid_sauce";
  }
  if (LIQUID_SAUCE_SUFFIXES.some((suffix) => key.endsWith(suffix))) {
    return "liquid_sauce";
  }
  if (cat === "culinary_herb" || cat === "spice" || FINISH_KEYS.has(key)) {
    return "herb_spice_finish";
  }
  return "anchor";
}

export function smokePointForFat(key: string): number | null {
  return SMOKE_POINTS_C[key] ?? null;
}

export function defaultGramsForIngredient(key: string, role: CulinaryRole): number {
  if (key === "garlic") return 12;
  if (key === "ginger") return 15;
  if (key === "scallion") return 20;
  if (key === "red_pepper_flakes") return 2;
  if (key === "soy_sauce" || key === "tamari" || key === "sesame_oil") return 15;
  if (
    key === "spaghetti" ||
    key === "penne" ||
    key === "fettuccine" ||
    key === "ziti" ||
    key === "linguine" ||
    key === "jumbo_pasta_shells" ||
    key === "rice" ||
    key === "white_rice"
  ) {
    return 110;
  }
  if (key === "chicken_broth" || key === "chicken_stock" || key === "vegetable_broth") return 180;
  return DEFAULT_GRAMS_BY_ROLE[role];
}

export function ingredientMatchCredit(activeId: string, recipeId: string): number {
  if (activeId === recipeId) return 1.0;
  let best = 0;
  for (const family of EQUIVALENT_FAMILIES) {
    if (family.members.includes(activeId) && family.members.includes(recipeId)) {
      best = Math.max(best, family.credit);
    }
  }
  return best;
}

export function isAcidOrDeglazeLiquid(key: string): boolean {
  return (
    key.includes("wine") ||
    key.includes("vinegar") ||
    key.includes("broth") ||
    key.includes("stock") ||
    key === "lemon" ||
    key === "lemon_juice" ||
    key === "lime" ||
    key === "lime_juice" ||
    key === "mirin" ||
    key === "sake"
  );
}
