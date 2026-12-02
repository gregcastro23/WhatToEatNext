/**
 * Canonical User-Facing Ingredient Category Definitions & Family Signatures
 *
 * Kept lightweight (no heavy physics/alchemical imports) so client components
 * like `/recipe-builder`'s IngredientSuggestions can resolve categories and
 * food-family signatures without inflating route bundles.
 */

export interface CategoryDefinition {
  id: string;
  name: string;
  icon: string;
  /** Canonical `.category` values belonging to this bucket. */
  matchIds: readonly string[];
  /** Culinary priority weight (1.0 = core meal building block). */
  culinaryWeight: number;
}

/**
 * Single source of truth for user-facing ingredient categories across
 * `EnhancedIngredientRecommender`, `IngredientsExplorer`, and `IngredientSuggestions`.
 */
export const INGREDIENT_CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: "vegetables",
    name: "Vegetables",
    icon: "🥬",
    matchIds: ["vegetable", "vegetables"],
    culinaryWeight: 1.0,
  },
  {
    id: "proteins",
    name: "Proteins",
    icon: "🥩",
    matchIds: ["protein", "proteins", "meats", "meat", "poultry", "seafood", "legumes", "eggs"],
    culinaryWeight: 1.0,
  },
  {
    id: "herbs",
    name: "Herbs",
    icon: "🌿",
    matchIds: ["culinary_herb", "herb", "herbs", "medicinal_herb", "medicinal herb"],
    culinaryWeight: 0.99,
  },
  {
    id: "spices",
    name: "Spices",
    icon: "🌶️",
    matchIds: ["spice", "spices"],
    culinaryWeight: 0.98,
  },
  {
    id: "fruits",
    name: "Fruits",
    icon: "🍎",
    matchIds: ["fruit", "fruits"],
    culinaryWeight: 0.99,
  },
  {
    id: "grains",
    name: "Grains & Pasta",
    icon: "🌾",
    matchIds: ["grain", "grains", "pseudo-grain", "bakery"],
    culinaryWeight: 0.98,
  },
  {
    id: "dairy",
    name: "Dairy & Cheese",
    icon: "🧀",
    matchIds: ["dairy", "cheese", "milk"],
    culinaryWeight: 0.98,
  },
  {
    id: "nuts_seeds",
    name: "Nuts & Seeds",
    icon: "🥜",
    matchIds: ["nut_seed", "nuts", "nut", "seeds", "seed"],
    culinaryWeight: 0.97,
  },
  {
    id: "oils",
    name: "Oils & Fats",
    icon: "🫒",
    matchIds: ["oil", "oils"],
    culinaryWeight: 0.96,
  },
  {
    id: "vinegars",
    name: "Vinegars",
    icon: "🍶",
    matchIds: ["vinegar", "vinegars"],
    culinaryWeight: 0.96,
  },
  {
    id: "seasonings",
    name: "Condiments & Stocks",
    icon: "🧂",
    matchIds: ["seasoning", "seasonings", "condiment", "condiments", "salt", "mineral salt"],
    culinaryWeight: 0.95,
  },
  {
    id: "sweeteners",
    name: "Sweeteners & Cocoa",
    icon: "🍯",
    matchIds: ["sweetener", "sweeteners"],
    culinaryWeight: 0.93,
  },
  {
    id: "beverages",
    name: "Beverages & Wines",
    icon: "🍵",
    matchIds: ["beverage", "beverages"],
    culinaryWeight: 0.92,
  },
  {
    id: "misc",
    name: "Baking & Pantry",
    icon: "🧪",
    matchIds: ["misc", "prepared", "preserved"],
    culinaryWeight: 0.89,
  },
] as const;

const MISC_CATEGORY: CategoryDefinition = INGREDIENT_CATEGORIES[
  INGREDIENT_CATEGORIES.length - 1
] ?? {
  id: "misc",
  name: "Baking & Pantry",
  icon: "🧪",
  matchIds: ["misc", "prepared", "preserved"],
  culinaryWeight: 0.89,
};

/** Resolve any raw catalog category string into its canonical user-facing bucket. */
export function findCategoryDefinition(rawCategory: string | undefined): CategoryDefinition {
  const lower = (rawCategory ?? "misc").trim().toLowerCase();
  return (
    INGREDIENT_CATEGORIES.find((c) => c.id === lower || c.matchIds.includes(lower)) ?? MISC_CATEGORY
  );
}

/** Return true when an ingredient's `.category` belongs to `selectedCategoryId`. */
export function matchesCategoryFilter(
  ingredientCategory: string | undefined,
  selectedCategoryId: string,
): boolean {
  const def = INGREDIENT_CATEGORIES.find((c) => c.id === selectedCategoryId);
  const lower = (ingredientCategory ?? "").trim().toLowerCase();
  if (!def) return lower === selectedCategoryId.toLowerCase();
  return def.id === lower || def.matchIds.includes(lower);
}

const COMPOUND_HEAD_NOUNS = new Set([
  "oil",
  "vinegar",
  "milk",
  "cheese",
  "butter",
  "sauce",
  "paste",
  "beans",
  "rice",
  "noodles",
  "flour",
]);

/**
 * Extract the base culinary family token so near-duplicates ("Mustard Seed Oil"
 * and "Mustard Oil", or "Fresh Mint" and "Mint") don't crowd the same top shelf.
 */
export function ingredientFamilySignature(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(
      /\b(fresh|dried|ground|whole|raw|cooked|toasted|roasted|unsalted|salted|cold|extra|virgin|seed|leaves|leaf|flakes|powder)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(" ").filter(Boolean);
  const lastWord = words[words.length - 1];
  const [firstWord] = words;
  if (!lastWord) return name.toLowerCase();
  if (words.length >= 2 && firstWord && COMPOUND_HEAD_NOUNS.has(lastWord)) {
    return `${firstWord}_${lastWord}`;
  }
  return lastWord;
}
