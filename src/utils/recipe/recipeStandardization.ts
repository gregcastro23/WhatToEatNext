import type { Recipe } from "@/types/recipe";
import { claimedMeals } from "./claimedMeals";

// ============ NAME NORMALIZATION & DEDUPLICATION ============

/**
 * Normalize a recipe name for use as a deduplication key.
 * Strips "(Monica Enhanced)", trailing numbers/copy suffixes,
 * and reduces to lowercase alphanumeric + spaces.
 */
export function normalizeRecipeName(name: string): string {
  return name
    .replace(/\s*\(Monica Enhanced\)\s*/gi, "")
    .replace(/\s*[-_]?\s*(copy|duplicate)\s*\d*\s*$/gi, "")
    .replace(/\s*[-_]?\d+\s*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Count the number of populated (non-empty, non-null) fields on a recipe object.
 * Used to determine which duplicate version is more complete.
 */
export function countPopulatedFields(recipe: Record<string, unknown>): number {
  let count = 0;
  for (const value of Object.values(recipe)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    count++;
  }
  return count;
}

// ============ MONICA SCORING (COOKING-METHOD HEURISTIC) ============

// Method categories for the weighted Monica score
const HIGH_REACTIVITY_METHODS = new Set([
  "frying", "deep-frying", "searing", "grilling", "pressure-cooking",
  "stir-frying", "flash-frying", "wok-frying", "broiling", "charring",
]);
const HIGH_STABILITY_METHODS = new Set([
  "baking", "roasting", "slow-cooking", "braising", "oven-roasting",
  "smoking", "curing", "confit",
]);
const HIGH_HARMONY_METHODS = new Set([
  "steaming", "poaching", "raw", "blanching", "sous-vide",
  "fermenting", "pickling", "marinating",
]);

// Keywords for special Monica modifiers
const MOLECULAR_KEYWORDS = ["molecular", "spherification", "gelification", "foam"];
const ENTROPIC_KEYWORDS = ["microwave", "reheat", "reheating"];

/**
 * Calculate a weighted Monica heuristic score (0-100) for a recipe
 * based on its cooking methods.
 */
export function calculateMethodMonicaScore(cookingMethods: unknown[]): number {
  if (!cookingMethods || cookingMethods.length === 0) return 50;

  let score = 50;

  for (const method of cookingMethods) {
    const methodName =
      typeof method === "string"
        ? method
        : typeof method === "object" && method !== null && "name" in method
          ? String((method as Record<string, unknown>).name)
          : "";

    const normalized = methodName.toLowerCase().replace(/\s+/g, "-");

    if (HIGH_REACTIVITY_METHODS.has(normalized)) {
      score += 15;
    } else if (HIGH_STABILITY_METHODS.has(normalized)) {
      score += 10;
    } else if (HIGH_HARMONY_METHODS.has(normalized)) {
      score += 5;
    }

    if (MOLECULAR_KEYWORDS.some((kw) => normalized.includes(kw))) {
      score += 20;
    }

    if (ENTROPIC_KEYWORDS.some((kw) => normalized.includes(kw))) {
      score -= 10;
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Classify a Monica score into a human-readable label.
 */
export function classifyMonicaScoreLabel(score: number): string {
  if (score >= 90) return "Alchemical Gold";
  if (score >= 75) return "Philosopher's Stone";
  if (score >= 60) return "Harmonious";
  if (score >= 45) return "Transitional";
  if (score >= 30) return "Volatile";
  return "Entropic";
}

// ============ INLINE RECIPE STANDARDIZATION ============

/**
 * Transliterate common Latin ligatures/diacritics to ASCII equivalents so
 * slugs remain readable and collision-free (e.g., "Phở Gà" → "Pho Ga").
 */
export function transliterateAscii(text: string): string {
  return text
    .replace(/[đĐ]/g, "d")
    .replace(/[øØ]/g, "o")
    .replace(/ß/g, "ss")
    .replace(/[æÆ]/g, "ae")
    .replace(/[œŒ]/g, "oe")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "");
}

/**
 * Generate a standardized ID from recipe name and cuisine.
 */
export function generateRecipeId(
  name: string,
  cuisine?: string,
  mealType?: string,
  season?: string,
): string {
  const parts: string[] = [];

  if (cuisine) {
    parts.push(cuisine.toLowerCase().replace(/[^a-z0-9]/g, ""));
  }

  if (mealType) {
    parts.push(mealType.toLowerCase().replace(/[^a-z0-9]/g, ""));
  }

  if (season) {
    parts.push(season.toLowerCase().replace(/[^a-z0-9]/g, ""));
  }

  const baseName = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();

  parts.push(baseName);

  return parts.join("-");
}

/**
 * Generate a standardized ID using NFKD ASCII transliteration for diacritics
 * and ligatures (preserving existing legacy IDs when called separately).
 */
export function generateTransliteratedRecipeId(
  name: string,
  cuisine?: string,
  mealType?: string,
  season?: string,
): string {
  return generateRecipeId(transliterateAscii(name), cuisine, mealType, season);
}

/**
 * Standardize a single recipe during load.
 */
export function standardizeRecipe(
  recipe: unknown,
  cuisineName: string,
  mealType: string,
  season: string,
): { standardizedRecipe: Recipe; wasOriginallyEnhanced: boolean } {
  if (!recipe || typeof recipe !== "object") {
    return { standardizedRecipe: recipe as Recipe, wasOriginallyEnhanced: false };
  }

  const standardized: Record<string, unknown> = { ...(recipe as Record<string, unknown>) };
  let wasOriginallyEnhanced = false;

  let canonicalName = typeof standardized.name === "string" ? standardized.name : "unnamed";
  if (canonicalName.includes("(Monica Enhanced)")) {
    canonicalName = canonicalName.replace(/\s*\(Monica Enhanced\)\s*/g, "").trim();
    wasOriginallyEnhanced = true;
  }
  standardized.name = canonicalName;
  const expectedIdPrefix = `${cuisineName.toLowerCase().replace(/[^a-z0-9]/g, "")}-${mealType.toLowerCase().replace(/[^a-z0-9]/g, "")}-${season.toLowerCase().replace(/[^a-z0-9]/g, "")}-`;
  const authoredId = typeof standardized.id === "string" ? standardized.id.trim() : "";
  standardized.id = authoredId.startsWith(expectedIdPrefix)
    ? authoredId
    : generateRecipeId(canonicalName, cuisineName, mealType, season);

  if (!standardized.cuisine) {
    standardized.cuisine = cuisineName.toLowerCase();
  } else if (typeof standardized.cuisine === "string") {
    const rawCuisine = standardized.cuisine;
    const regionMatch = rawCuisine.match(/\(([^)]+)\)/);
    if (regionMatch) {
      standardized.regionalVariant = regionMatch[1]?.trim();
    }
    standardized.cuisine = rawCuisine.replace(/\s*\([^)]*\)\s*/g, "").trim().toLowerCase();
  }

  // The dish's own classification, not the bucket it is filed under; see claimedMeals.
  if (!standardized.mealType) {
    standardized.mealType = claimedMeals(standardized, mealType);
  } else if (!Array.isArray(standardized.mealType)) {
    standardized.mealType = [standardized.mealType];
  }

  if (!standardized.season) {
    standardized.season =
      season === "all" ? ["spring", "summer", "autumn", "winter"] : [season];
  } else if (!Array.isArray(standardized.season)) {
    standardized.season = [standardized.season];
  }

  if (!standardized.elementalProperties) {
    standardized.elementalProperties = {
      Fire: 0.25,
      Water: 0.25,
      Earth: 0.25,
      Air: 0.25,
    };
  } else {
    const props = standardized.elementalProperties as Record<string, number>;
    const elements = ["Fire", "Water", "Earth", "Air"];
    let sum = 0;

    for (const elem of elements) {
      const val = typeof props[elem] === "number" ? props[elem] : 0.25;
      props[elem] = val;
      sum += val;
    }

    if (Math.abs(sum - 1) > 0.01 && sum > 0) {
      for (const [elem, value] of Object.entries(props)) {
        props[elem] = value / sum;
      }
    }

    standardized.elementalProperties = props;
  }

  if (
    standardized.servingSize === undefined ||
    standardized.servingSize === null
  ) {
    standardized.servingSize = standardized.numberOfServings ?? 4;
  } else if (typeof standardized.servingSize === "string") {
    standardized.servingSize = parseInt(standardized.servingSize, 10) || 4;
  }

  if (
    (!standardized.instructions ||
      !Array.isArray(standardized.instructions) ||
      standardized.instructions.length === 0) &&
    Array.isArray(standardized.preparationSteps) &&
    standardized.preparationSteps.length > 0
  ) {
    standardized.instructions = standardized.preparationSteps;
  }

  if (!Array.isArray(standardized.instructions)) {
    if (typeof standardized.instructions === "string") {
      standardized.instructions = [standardized.instructions];
    } else {
      standardized.instructions = ["Prepare according to traditional methods"];
    }
  }

  if (!Array.isArray(standardized.ingredients)) {
    standardized.ingredients = [];
  } else {
    standardized.ingredients = standardized.ingredients.map((ing: unknown) => {
      if (!ing || typeof ing !== "object") return ing;
      const ingRec = ing as Record<string, unknown>;

      return {
        ...ingRec,
        amount:
          typeof ingRec.amount === "number"
            ? ingRec.amount
            : typeof ingRec.amount === "string"
              ? parseFloat(ingRec.amount) || 1
              : 1,
        unit: typeof ingRec.unit === "string" ? ingRec.unit : "piece",
        name:
          typeof ingRec.name === "string"
            ? ingRec.name.toLowerCase()
            : String(ingRec.name ?? ""),
      };
    });
  }

  if (
    standardized.cookingMethods &&
    !Array.isArray(standardized.cookingMethods)
  ) {
    standardized.cookingMethods = [standardized.cookingMethods];
  }

  if (standardized.tools && !Array.isArray(standardized.tools)) {
    standardized.tools = [standardized.tools];
  }

  if (standardized.allergens && !Array.isArray(standardized.allergens)) {
    standardized.allergens = [standardized.allergens];
  }

  // Cooking methods live under `classifications.cookingMethods` in the
  // cuisine data; the legacy top-level `cookingMethods`/`cookingMethod`
  // are also accepted. Without this lookup the Monica heuristic always
  // received an empty array and produced a flat default for every recipe.
  const classifications = (standardized.classifications ?? {}) as Record<
    string,
    unknown
  >;
  const methods = Array.isArray(standardized.cookingMethods)
    ? standardized.cookingMethods
    : Array.isArray(standardized.cookingMethod)
      ? (standardized.cookingMethod as unknown[])
      : Array.isArray(classifications.cookingMethods)
        ? (classifications.cookingMethods as unknown[])
        : [];
  const monicaScore = calculateMethodMonicaScore(methods);
  standardized.monicaScore = monicaScore;
  standardized.monicaScoreLabel = classifyMonicaScoreLabel(monicaScore);

  return { standardizedRecipe: standardized as unknown as Recipe, wasOriginallyEnhanced };
}

// ============ FLATTEN & DEDUPLICATE ============

export const PRIMARY_CUISINE_KEYS = [
  "African",
  "American",
  "Chinese",
  "French",
  "Greek",
  "Indian",
  "Italian",
  "Japanese",
  "Korean",
  "Mexican",
  "Middle Eastern",
  "Russian",
  "Thai",
  "Vietnamese",
  "Fusion",
  "HSCA",
] as const;

interface CuisineDishesEntry {
  dishes?: Record<string, Record<string, unknown[]>>;
  [key: string]: unknown;
}

/**
 * Create a flattened, deduplicated list of all recipes from cuisines data.
 */
export const flattenCuisineRecipes = (cuisinesData: Record<string, unknown>): Recipe[] => {
  const recipeMap = new Map<string, Recipe>();
  const enhancedFlags = new Map<string, boolean>();

  PRIMARY_CUISINE_KEYS.forEach((cuisineName) => {
    const rawCuisine =
      cuisinesData[cuisineName] ??
      cuisinesData[cuisineName.toLowerCase()] ??
      cuisinesData[cuisineName.toUpperCase()];

    if (rawCuisine && typeof rawCuisine === "object") {
      const cuisine = rawCuisine as CuisineDishesEntry;
      if (cuisine.dishes && typeof cuisine.dishes === "object") {
        Object.entries(cuisine.dishes).forEach(
          ([mealType, mealTypeData]) => {
            if (mealTypeData && typeof mealTypeData === "object") {
              Object.entries(mealTypeData as Record<string, unknown>).forEach(
                ([season, recipes]) => {
                  if (Array.isArray(recipes)) {
                    recipes.forEach((recipe: unknown) => {
                      if (!recipe || typeof recipe !== "object") {
                        return;
                      }
                      const rec = recipe as Record<string, unknown>;
                      if (!rec.name) {
                        return;
                      }

                      const rawName = String(rec.name);
                      const isEnhanced = rawName.includes("(Monica Enhanced)");
                      const normalizedKey = normalizeRecipeName(rawName);

                      const { standardizedRecipe } =
                        standardizeRecipe(
                          recipe,
                          cuisineName,
                          mealType,
                          season,
                        );

                      const existingEntry = recipeMap.get(normalizedKey);

                      if (!existingEntry) {
                        recipeMap.set(normalizedKey, standardizedRecipe);
                        enhancedFlags.set(normalizedKey, isEnhanced);
                      } else {
                        const existingIsEnhanced = enhancedFlags.get(normalizedKey) ?? false;

                        if (existingIsEnhanced && !isEnhanced) {
                          recipeMap.set(normalizedKey, standardizedRecipe);
                          enhancedFlags.set(normalizedKey, false);
                        } else if (!existingIsEnhanced && isEnhanced) {
                          // Skip
                        } else {
                          const existingFields = countPopulatedFields(
                            existingEntry,
                          );
                          const newFields = countPopulatedFields(
                            standardizedRecipe,
                          );
                          if (newFields > existingFields) {
                            recipeMap.set(normalizedKey, standardizedRecipe);
                            enhancedFlags.set(normalizedKey, isEnhanced);
                          }
                        }
                      }
                    });
                  }
                },
              );
            }
          },
        );
      }
    }
  });

  return Array.from(recipeMap.values());
};

