/**
 * Client- and server-safe culinary hook extraction, recipe-focused critique
 * builder, and read-time upgrader for legacy esoteric boilerplate reviews.
 *
 * @file src/lib/recipes/historicalReviewUpgrade.ts
 */

import type { Recipe } from "@/types/recipe";
import {
  classifyRecipeDishKind,
  formatCuisineLabel,
  normalizeHistoricalAgentSlug,
  renderDishTypeCritique,
  type CritiqueDishKind,
} from "./historicalReviewTemplates";

export { classifyRecipeDishKind, formatCuisineLabel, normalizeHistoricalAgentSlug, type CritiqueDishKind };

export interface CritiqueCulinaryHooks {
  leadIngredients: readonly string[];
  accentIngredient?: string;
  primaryMethod?: string;
  cookNote?: string;
  favoriteMatch?: string;
  dishKind?: CritiqueDishKind;
}

const QUANTITY_UNIT_RE =
  /^\d+(?:\s+\d+\/\d+|[./]\d+)?\s*(?:tsps?|tbsps?|teaspoons?|tablespoons?|cups?|oz|ounces?|lbs?|pounds?|g|kg|ml|l|cloves?|slices?|sprigs?|stalks?|cans?|packages?)?\b\s*(?:of\s+)?/i;
const MEASURE_PHRASE_RE =
  /^(?:large pinch of|large pinch|small pinch of|small pinch|pinch of|dash of|splash of|handful of|freshly ground|freshly squeezed|freshly grated|finely chopped|coarsely chopped|room temperature|extra[- ]large)\s+/i;
const MEASURE_WORD_RE = /^(?:large|medium|small|jumbo|pinch|dash|heaping|rounded|scant|generous)\s+/i;
const WHOLE_PREFIX_RE = /^whole\s+(?!wheat\b|grain\b|milk\b|oat)/i;

const WATER_FILLER_RE = /^(?:filtered |tap |cold |warm |hot |boiling |lukewarm |ice |distilled |spring )?water$/;
const SALT_PEPPER_FILLER_RE =
  /^(?:fine |coarse |flaky |iodized |pink |himalayan )?(?:sea |kosher |table )?salt(?:\s*(?:and|&)\s*(?:freshly ground )?(?:black |white )?pepper)?$/;
const PEPPER_FILLER_RE = /^(?:cracked |ground )?(?:black |white )?pepper$/;
const EXTRA_FILLERS = new Set(["ice", "ice cubes", "cooking spray", "nonstick spray"]);

const GENERIC_TOKENS = new Set([
  "fresh", "pure", "ground", "dried", "unsalted", "salted", "clarified", "extra", "virgin",
  "sweet", "dark", "light", "white", "black", "brown", "extract", "juice", "sauce", "powder",
  "flakes", "oil", "organic", "raw",
]);

const ACCENT_TERMS = [
  "vanilla", "nutmeg", "cinnamon", "cardamom", "cocoa", "chocolate", "caramel", "maple",
  "honey", "shoyu", "soy sauce", "tamari", "barley malt", "mirin", "vinegar", "lemon", "lime",
  "ginger", "garlic", "mustard", "gruyere", "parmesan", "cheese", "sour cream", "scallion",
  "green onion", "rosemary", "thyme", "basil", "cilantro", "parsley", "mint", "chili",
  "peppercorn", "turmeric", "cumin", "saffron", "miso", "sesame", "olive oil", "butter",
];

const METHOD_VERB_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bmarinat/i, "marinating"], [/\bsear/i, "searing"], [/\bgrill/i, "grilling"],
  [/\broast/i, "roasting"], [/\bbrais/i, "braising"], [/\bsimmer/i, "simmering"],
  [/\bbak(?:e|ing)\b/i, "baking"], [/\bstir[- ]?fry/i, "stir-frying"], [/\bsaut[eé]/i, "sautéing"],
  [/\bsteam/i, "steaming"], [/\bpoach/i, "poaching"], [/\bwhisk/i, "whisking"],
  [/\btoas/i, "toasting"], [/\btoss/i, "tossing"],
];

const METHOD_NOTES: Record<string, string> = {
  marinating: "a short marinade lets aromatics penetrate without masking the main ingredient",
  searing: "a hot sear builds deep browning while keeping the interior tender",
  grilling: "live-fire charring brings out natural sweetness and savory depth",
  roasting: "dry oven heat concentrates flavor and caramelizes the edges",
  braising: "slow gentle heat melds the aromatics into a cohesive, glossy finish",
  simmering: "an unhurried simmer keeps textures smooth and flavors cohesive",
  baking: "even radiant heat sets the crumb and rounds out the aromatics",
  "stir-frying": "quick high-heat tossing keeps aromatics crisp and vibrant",
  "sautéing": "blooming aromatics in warm fat builds a fragrant base quickly",
  steaming: "gentle steam preserves delicate moisture and clean flavor",
  poaching: "barely trembling liquid keeps textures delicate and evenly cooked",
  whisking: "steady emulsification ties bright and rich notes together smoothly",
  toasting: "brief dry toasting wakes up nutty oils before liquids hit the pan",
  tossing: "light folding coats every bite evenly without bruising herbs",
};

function nonEmpty(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

/** Deterministic FNV-1a 32-bit hash for browser and server parity. */
export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Strip quantities, measure prefixes, parens, and alternatives from ingredient labels. */
export function cleanIngredientLabel(raw: string): string {
  const base = raw.replace(/\([^)]*\)/g, " ").split(",")[0]?.split(/\s+or\s+/i)[0] ?? raw;
  let text = base.replace(/\s+/g, " ").trim().toLowerCase();
  const strippedQty = text.replace(QUANTITY_UNIT_RE, "").trim();
  if (strippedQty.length >= 2) text = strippedQty;
  for (let pass = 0; pass < 3; pass += 1) {
    const next = text
      .replace(MEASURE_PHRASE_RE, "")
      .replace(MEASURE_WORD_RE, "")
      .replace(WHOLE_PREFIX_RE, "")
      .trim();
    if (next.length < 2 || next === text) break;
    text = next;
  }
  return text.length > 0 ? text : raw.trim().toLowerCase();
}

function isNeutralFillerIngredient(label: string): boolean {
  return (
    WATER_FILLER_RE.test(label) ||
    SALT_PEPPER_FILLER_RE.test(label) ||
    PEPPER_FILLER_RE.test(label) ||
    EXTRA_FILLERS.has(label)
  );
}

function stemTokens(label: string): string[] {
  return label
    .split(/[^a-z0-9]+/)
    .map((t) => t.replace(/s$/, ""))
    .filter((t) => t.length >= 3 && !GENERIC_TOKENS.has(t));
}

function ingredientsOverlap(a: string, b: string): boolean {
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const bStems = new Set(stemTokens(b));
  return stemTokens(a).some((t) => bStems.has(t));
}

function formatIngredientList(items: readonly string[]): string {
  if (items.length === 0) return "the core ingredients";
  if (items.length === 1) return items[0] ?? "the core ingredients";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items[0]}, ${items[1]}, and ${items[2]}`;
}

function detectMethodFromRecipe(
  recipe: Pick<Recipe, "instructions" | "cookingMethod"> & { cookingMethods?: string[] },
): string | undefined {
  for (const method of recipe.cookingMethods ?? recipe.cookingMethod ?? []) {
    if (typeof method === "string" && method.trim().length > 0) {
      const lower = method.trim().toLowerCase();
      for (const [pattern, label] of METHOD_VERB_MAP) {
        if (pattern.test(lower)) return label;
      }
      return lower;
    }
  }
  const stepsText = recipe.instructions.join(" ");
  for (const [pattern, label] of METHOD_VERB_MAP) {
    if (pattern.test(stepsText)) return label;
  }
  return undefined;
}

/** Extract clean, non-filler, disjoint culinary hooks and dish classification. */
export function extractRecipeCulinaryHooks(
  recipe: Pick<Recipe, "name" | "cuisine" | "ingredients" | "instructions" | "cookingMethod"> & {
    id?: string;
    mealType?: string | string[];
    course?: string[];
    dishType?: string[];
    cookingMethods?: string[];
  },
  favoriteKeywords: readonly string[] = [],
): CritiqueCulinaryHooks {
  const cleanedUnique = Array.from(
    new Set(recipe.ingredients.map((i) => cleanIngredientLabel(i.name)).filter(Boolean)),
  );
  const nonFillers = cleanedUnique.filter((item) => !isNeutralFillerIngredient(item));
  const pool = nonFillers.length > 0 ? nonFillers : cleanedUnique;
  const leadIngredients = pool.slice(0, 3);
  const disjointCandidates = nonFillers
    .slice(leadIngredients.length)
    .filter((item) => !leadIngredients.some((lead) => ingredientsOverlap(item, lead)));
  const accentIngredient =
    disjointCandidates.find((item) => ACCENT_TERMS.some((term) => item.includes(term))) ??
    disjointCandidates[0];
  const primaryMethod = detectMethodFromRecipe(recipe);
  const cookNote = primaryMethod ? METHOD_NOTES[primaryMethod] : undefined;
  const favoriteMatch = nonFillers.find((item) => favoriteKeywords.some((kw) => item.includes(kw)));
  const dishKind = classifyRecipeDishKind({
    ...(recipe.id ? { id: recipe.id } : {}),
    name: recipe.name,
    ...(recipe.mealType ? { mealType: recipe.mealType } : {}),
    ...(recipe.course ? { course: recipe.course } : {}),
    ...(recipe.dishType ? { dishType: recipe.dishType } : {}),
    ingredients: cleanedUnique,
  });
  return {
    leadIngredients,
    dishKind,
    ...(accentIngredient ? { accentIngredient } : {}),
    ...(primaryMethod ? { primaryMethod } : {}),
    ...(cookNote ? { cookNote } : {}),
    ...(favoriteMatch ? { favoriteMatch } : {}),
  };
}

/** Generate a grounded, dish-appropriate 2-sentence culinary review. */
export function buildRecipeFocusedCritique(params: {
  agentSlug: string;
  recipeName: string;
  cuisine?: string;
  hooks: CritiqueCulinaryHooks;
  seedKey?: string;
}): string {
  const { agentSlug, recipeName, cuisine, hooks, seedKey } = params;
  const dishKind = hooks.dishKind ?? classifyRecipeDishKind({ name: recipeName, ingredients: hooks.leadIngredients });
  const firstIng = hooks.leadIngredients[0] ?? "the base ingredients";
  const secondIng = hooks.leadIngredients[1] ?? "subtle aromatics";
  const leadList = formatIngredientList(hooks.leadIngredients);
  const accent =
    hooks.accentIngredient && !hooks.leadIngredients.some((l) => ingredientsOverlap(l, hooks.accentIngredient ?? ""))
      ? hooks.accentIngredient
      : undefined;
  return renderDishTypeCritique({
    dishKind,
    hash: fnv1aHash(seedKey ?? `${agentSlug}:${recipeName}:critique-v3`),
    recipeName,
    cuisineLabel: formatCuisineLabel(cuisine, dishKind),
    leadList,
    firstIng,
    secondIng,
    accent,
    method: hooks.primaryMethod ?? "cooking",
    cookNote: hooks.cookNote ?? "steady heat lets the natural aromatics meld without scorching",
  });
}

const LEGACY_PERSPECTIVE_RE =
  /^From the perspective of .+ tradition,\s*"([^"]+)"\s*brings together\s+(.+?)\s+with\s+[A-Za-z]+-aligned clarity\.\s*In keeping with .+ culinary ethos\s*[—-]/is;
const LEGACY_IN_OBSERVING_RE =
  /^In observing\s+"([^"]+)",\s*the\s+[A-Za-z]+\s+element harmonizes the culinary transformation\.\s*(?:As I have always observed:|A balanced preparation that honors both bodily constitution)/i;
const LEGACY_INTERPLAY_TAIL_RE = /\s*The interplay of\s+([^.]+?)\s+exemplifies this balance at the table\.\s*$/i;

function hooksFromCapturedIngredients(recipeName: string, rawList: string): CritiqueCulinaryHooks {
  const cleaned = Array.from(new Set(rawList.split(/,|\band\b/i).map(cleanIngredientLabel).filter(Boolean)));
  const nonFillers = cleaned.filter((item) => !isNeutralFillerIngredient(item));
  const pool = nonFillers.length > 0 ? nonFillers : cleaned;
  const leadIngredients = pool.slice(0, 3);
  return {
    leadIngredients: leadIngredients.length > 0 ? leadIngredients : ["seasonal ingredients"],
    dishKind: classifyRecipeDishKind({ name: recipeName, ingredients: cleaned }),
  };
}

function buildUpgradedReplacement(params: {
  capturedName: string | undefined;
  capturedIngredients: string;
  recipeName?: string;
  agentSlug?: string;
  agentName?: string;
  recipe?: Recipe | null;
}): string {
  const recipeName = nonEmpty(params.capturedName, nonEmpty(params.recipeName, "this dish"));
  const agentKey = params.agentSlug ?? params.agentName ?? "historical-agent";
  const hooks = params.recipe
    ? extractRecipeCulinaryHooks(params.recipe)
    : hooksFromCapturedIngredients(recipeName, params.capturedIngredients);
  return buildRecipeFocusedCritique({
    agentSlug: agentKey,
    recipeName,
    ...(params.recipe?.cuisine ? { cuisine: params.recipe.cuisine } : {}),
    hooks,
    seedKey: `${agentKey}:${recipeName}:v3`,
  });
}

/** Upgrade stored legacy esoteric/bio-dumping agent review text on read. */
export function upgradeLegacyEsotericReview(params: {
  review: string;
  recipeName?: string;
  agentSlug?: string;
  agentName?: string;
  recipe?: Recipe | null;
}): string {
  const trimmed = params.review.trim();
  if (!trimmed) return params.review;
  const perspectiveMatch = trimmed.match(LEGACY_PERSPECTIVE_RE);
  if (perspectiveMatch) {
    return buildUpgradedReplacement({ capturedName: perspectiveMatch[1], capturedIngredients: perspectiveMatch[2] ?? "", ...params });
  }
  const observingMatch = trimmed.match(LEGACY_IN_OBSERVING_RE);
  if (observingMatch) {
    return buildUpgradedReplacement({ capturedName: observingMatch[1], capturedIngredients: "seasonal aromatics, warm seasoning", ...params });
  }
  const tailMatch = trimmed.match(LEGACY_INTERPLAY_TAIL_RE);
  if (tailMatch) {
    const bodyWithoutTail = trimmed.slice(0, tailMatch.index).trim();
    if (bodyWithoutTail.length > 40) return bodyWithoutTail;
  }
  return params.review;
}
