/**
 * Client- and server-safe culinary hook extraction, recipe-focused critique
 * builder, and read-time upgrader for legacy esoteric boilerplate reviews.
 *
 * @file src/lib/recipes/historicalReviewUpgrade.ts
 */

import type { Recipe } from "@/types/recipe";

export interface CritiqueCulinaryHooks {
  leadIngredients: readonly string[];
  accentIngredient?: string;
  primaryMethod?: string;
  cookNote?: string;
  favoriteMatch?: string;
}

const PANTRY_BASICS = new Set([
  "water", "cold water", "warm water", "hot water", "ice",
  "salt", "sea salt", "kosher salt", "table salt", "black pepper", "pepper", "cooking spray",
]);

const ACCENT_TERMS = [
  "soy sauce", "tamari", "fish sauce", "vinegar", "lemon", "lime", "honey",
  "brown sugar", "maple", "ginger", "garlic", "scallion", "green onion", "sesame",
  "rosemary", "thyme", "basil", "cilantro", "parsley", "mint", "chili", "peppercorn",
  "cinnamon", "turmeric", "cumin", "cardamom", "saffron", "miso", "mustard", "olive oil", "butter",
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
  simmering: "an unhurried simmer keeps textures supple and broths clear",
  baking: "even radiant heat sets the crumb and rounds out the aromatics",
  "stir-frying": "quick high-heat tossing keeps aromatics crisp and vibrant",
  "sautéing": "blooming aromatics in warm fat builds a fragrant base quickly",
  steaming: "gentle steam preserves delicate moisture and clean flavor",
  poaching: "barely trembling liquid keeps proteins delicate and evenly cooked",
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

/** Normalize catalog ingredient phrasing ("beef ribeye or sirloin, thinly sliced" -> "beef ribeye"). */
export function cleanIngredientLabel(raw: string): string {
  const withoutParens = raw.replace(/\([^)]*\)/g, " ");
  const beforeComma = withoutParens.split(",")[0] ?? withoutParens;
  const beforeOr = beforeComma.split(/\s+or\s+/i)[0] ?? beforeComma;
  const normalized = beforeOr.replace(/\s+/g, " ").trim().toLowerCase();
  return normalized.length > 0 ? normalized : raw.trim().toLowerCase();
}

function formatIngredientList(items: readonly string[]): string {
  if (items.length === 0) return "seasonal ingredients";
  if (items.length === 1) return items[0] ?? "seasonal ingredients";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items[0]}, ${items[1]}, and ${items[2]}`;
}

function detectMethodFromRecipe(
  recipe: Pick<Recipe, "instructions" | "cookingMethod"> & { cookingMethods?: string[] },
): string | undefined {
  const rawMethods = recipe.cookingMethods ?? recipe.cookingMethod ?? [];
  for (const method of rawMethods) {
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

/** Extract clean, dish-specific culinary hooks from a recipe for reviews and comments. */
export function extractRecipeCulinaryHooks(
  recipe: Pick<Recipe, "name" | "cuisine" | "ingredients" | "instructions" | "cookingMethod"> & {
    cookingMethods?: string[];
  },
  favoriteKeywords: readonly string[] = [],
): CritiqueCulinaryHooks {
  const cleanedUnique: string[] = [];
  const seen = new Set<string>();
  for (const ing of recipe.ingredients) {
    const label = cleanIngredientLabel(ing.name);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    cleanedUnique.push(label);
  }
  const substantive = cleanedUnique.filter((item) => !PANTRY_BASICS.has(item));
  const pool = substantive.length >= 2 ? substantive : cleanedUnique;
  const leadIngredients = pool.slice(0, 3);
  const accentIngredient =
    cleanedUnique.find((item, idx) => idx >= 2 && ACCENT_TERMS.some((t) => item.includes(t))) ??
    cleanedUnique.find((item, idx) => idx >= 1 && ACCENT_TERMS.some((t) => item.includes(t))) ??
    leadIngredients[leadIngredients.length - 1] ??
    leadIngredients[0];
  const primaryMethod = detectMethodFromRecipe(recipe);
  const cookNote = primaryMethod ? METHOD_NOTES[primaryMethod] : undefined;
  const favoriteMatch = cleanedUnique.find((item) => favoriteKeywords.some((kw) => item.includes(kw)));
  return {
    leadIngredients,
    ...(accentIngredient ? { accentIngredient } : {}),
    ...(primaryMethod ? { primaryMethod } : {}),
    ...(cookNote ? { cookNote } : {}),
    ...(favoriteMatch ? { favoriteMatch } : {}),
  };
}

interface TemplateCtx {
  recipeName: string;
  cuisine: string;
  leadList: string;
  firstIng: string;
  secondIng: string;
  accent: string;
  method: string;
  cookNote: string;
}

const RECIPE_FOCUSED_TEMPLATES: ReadonlyArray<(ctx: TemplateCtx) => string> = [
  (c): string => `${c.recipeName} gets strong mileage out of ${c.leadList}, letting ${c.accent} bind the dish without turning heavy. Giving the ${c.method} step full attention pays off because ${c.cookNote}.`,
  (c): string => `For a ${c.cuisine} classic like ${c.recipeName}, pairing ${c.firstIng} with ${c.secondIng} creates a savory backbone that pops once ${c.accent} hits the pan. Serve it right away while the aroma is still bright.`,
  (c): string => `The balance of ${c.leadList} gives ${c.recipeName} real depth on the palate, and ${c.accent} keeps every bite lively. Watch your heat during ${c.method} so the edges caramelize cleanly instead of steaming.`,
  (c): string => `What makes ${c.recipeName} work is how ${c.firstIng} carries the richness while ${c.accent} lifts the finish. Take your time with the ${c.method} stage—${c.cookNote}.`,
  (c): string => `${c.recipeName} is a rewarding take on ${c.cuisine} comfort: ${c.leadList} layer sweetness, savoriness, and clean aroma in every forkful. A modest squeeze of acid or fresh herbs at the end sharpens ${c.accent} beautifully.`,
  (c): string => `I appreciate how ${c.recipeName} keeps the ingredient list focused on ${c.firstIng} and ${c.secondIng}, letting ${c.accent} do the seasoning work. Keeping the ${c.method} steady and uncrowded makes all the difference in texture.`,
  (c): string => `${c.recipeName} rewards good prep—having ${c.leadList} measured before the pan heats keeps ${c.accent} bright and the timing crisp. Because ${c.cookNote}, even a simple weeknight batch tastes deliberate and well-rounded.`,
  (c): string => `In ${c.recipeName}, ${c.firstIng} brings body while ${c.secondIng} and ${c.accent} supply the savory-sweet tension that defines great ${c.cuisine} cooking. Taste the sauce just before plating and adjust seasoning lightly.`,
  (c): string => `The interplay of ${c.leadList} gives ${c.recipeName} plenty of character without fussy technique. Keep an eye on moisture during ${c.method} so ${c.accent} glosses the dish rather than pooling at the bottom.`,
  (c): string => `With ${c.firstIng} at the center and ${c.accent} threading through the background, ${c.recipeName} hits an inviting sweet-savory stride. It is especially satisfying when you lean into patience—${c.cookNote}.`,
  (c): string => `${c.recipeName} delivers clean, confident ${c.cuisine} flavor: ${c.leadList} hold their own without competing for attention. Mastering the ${c.method} timing keeps the textures distinct and the finish memorable.`,
  (c): string => `${c.recipeName} shines when ${c.firstIng} and ${c.secondIng} get proper room in the pan and ${c.accent} finishes the glaze. Pair it with something crisp or lightly pickled on the side to echo that bright edge.`,
];

/** Generate a grounded, conversational 2-sentence culinary review focused on the dish. */
export function buildRecipeFocusedCritique(params: {
  agentSlug: string;
  recipeName: string;
  cuisine?: string;
  hooks: CritiqueCulinaryHooks;
  seedKey?: string;
}): string {
  const { agentSlug, recipeName, cuisine, hooks, seedKey } = params;
  const secondIng = hooks.leadIngredients[1] ?? hooks.accentIngredient ?? "warm spices";
  const leadList = formatIngredientList(hooks.leadIngredients);
  const idx = fnv1aHash(seedKey ?? `${agentSlug}:${recipeName}:critique-v2`) % RECIPE_FOCUSED_TEMPLATES.length;
  const template = RECIPE_FOCUSED_TEMPLATES[idx] ?? RECIPE_FOCUSED_TEMPLATES[0];
  if (!template) {
    return `${recipeName} pairs ${leadList} with confident ${hooks.primaryMethod ?? "cooking"} technique for a satisfying plate.`;
  }
  return template({
    recipeName,
    cuisine: nonEmpty(cuisine, "home-style"),
    leadList,
    firstIng: hooks.leadIngredients[0] ?? "seasonal aromatics",
    secondIng,
    accent: hooks.accentIngredient ?? secondIng,
    method: hooks.primaryMethod ?? "cooking",
    cookNote: hooks.cookNote ?? "steady heat lets the natural aromatics meld without scorching",
  });
}

const LEGACY_PERSPECTIVE_RE =
  /^From the perspective of .+ tradition,\s*"([^"]+)"\s*brings together\s+(.+?)\s+with\s+[A-Za-z]+-aligned clarity\.\s*In keeping with .+ culinary ethos\s*[—-]/is;
const LEGACY_IN_OBSERVING_RE =
  /^In observing\s+"([^"]+)",\s*the\s+[A-Za-z]+\s+element harmonizes the culinary transformation\.\s*(?:As I have always observed:|A balanced preparation that honors both bodily constitution)/i;
const LEGACY_INTERPLAY_TAIL_RE =
  /\s*The interplay of\s+([^.]+?)\s+exemplifies this balance at the table\.\s*$/i;

function hooksFromCapturedIngredients(rawList: string): CritiqueCulinaryHooks {
  const items = rawList
    .split(/,|\band\b/i)
    .map((part) => cleanIngredientLabel(part))
    .filter((part) => part.length > 0);
  const unique = Array.from(new Set(items)).slice(0, 3);
  const last = unique[unique.length - 1];
  return {
    leadIngredients: unique.length > 0 ? unique : ["seasonal aromatics"],
    ...(last ? { accentIngredient: last } : {}),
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
    : hooksFromCapturedIngredients(params.capturedIngredients);
  return buildRecipeFocusedCritique({
    agentSlug: agentKey,
    recipeName,
    ...(params.recipe?.cuisine ? { cuisine: params.recipe.cuisine } : {}),
    hooks,
    seedKey: `${agentKey}:${recipeName}:v2`,
  });
}

/**
 * Upgrade stored legacy esoteric/bio-dumping agent review text on read.
 * Leaves human reviews, live AI critiques, and already-clean reviews untouched.
 */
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
    return buildUpgradedReplacement({
      capturedName: perspectiveMatch[1],
      capturedIngredients: perspectiveMatch[2] ?? "",
      ...params,
    });
  }

  const observingMatch = trimmed.match(LEGACY_IN_OBSERVING_RE);
  if (observingMatch) {
    return buildUpgradedReplacement({
      capturedName: observingMatch[1],
      capturedIngredients: "seasonal aromatics, warm seasoning",
      ...params,
    });
  }

  const tailMatch = trimmed.match(LEGACY_INTERPLAY_TAIL_RE);
  if (tailMatch) {
    const bodyWithoutTail = trimmed.slice(0, tailMatch.index).trim();
    if (bodyWithoutTail.length > 40) return bodyWithoutTail;
  }

  return params.review;
}
