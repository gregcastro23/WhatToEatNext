/**
 * Pure builder converting the recipe catalog + ingredient catalog + SearchIndex
 * into a compact JSON-serializable `SimulatorCorpus`.
 *
 * Kept separate from `corpusServer.ts` so Jest unit tests can pass
 * `getServerRecipes()` directly without Next.js server caching boundaries.
 *
 * @file src/lib/cooking/simulator/corpusBuilder.ts
 */

import { getIngredientCatalog, type CatalogIngredient } from "@/lib/ingredients/ingredientCatalog";
import { buildIndexForRecipes } from "@/lib/search/loader";
import type { Recipe } from "@/types/recipe";
import { parseServingSizeGrams } from "@/utils/ingredientNutritionAggregation";
import { publicCuisine } from "@/utils/internalCuisineCodes";
import { lookupIngredientFull } from "@/utils/recipeAlchemicalQuantities";
import { buildSimulatorMethods } from "./methodCatalogBuilder";
import { normalizeMethodToken } from "./methods";
import {
  classifyIngredientRole,
  defaultGramsForIngredient,
  KEPT_AROMATICS,
  smokePointForFat,
  ZERO_SIGNAL_STAPLES,
} from "./roleClassifier";
import type {
  ComponentKind,
  ElementalQuad,
  EsmsQuad,
  NutritionQuad,
  SimulatorCorpus,
  SimulatorIngredientSpec,
  SimulatorRecipeSpec,
} from "./types";

const PLATED_ANCHOR_RE =
  /\b(salad|soup|stew|wings|kebabs|greens|tart|pie|cake|crepes|chicken|beef|pork|turkey|duck|lamb|veal|fish|salmon|shrimp|clams|mussels|tacos|noodles|pasta|spaghetti|linguine|fettuccine|penne|biscuits|steak|rice|tofu|potstickers)\b/;
const PREP_BASE_END_RE =
  /\b(croutons|stock|broth|bouillon|dashi|mirepoix|roux|spice blend|curry paste|compound butter|clarified butter)$/;
const DOUGH_CRUST_RE =
  /\b(crust|pie dough|pizza dough|pastry dough|pasta dough|tart shell|dumpling wrappers)\b/;
const DIP_CONDIMENT_END_RE =
  /\b(dip|vinaigrette|dressing|marinade|relish|chutney|salsa|guacamole|tzatziki|aioli|mayonnaise|pesto|tapenade|compote|frosting|icing|ganache|syrup)$/;
const SAUCE_END_RE =
  /\b(sauce|gravy|veloute|bechamel|espagnole|hollandaise|bearnaise|mornay|coulis|jus)$/;
const SAUCE_HEAD_RE =
  /^(sauce|veloute|bechamel|espagnole|hollandaise|bearnaise|mornay|chimichurri|romesco|chermoula|rouille)\b/;

export function classifyComponentKind(rawName: string): ComponentKind | null {
  const folded = rawName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const hasForNote = /\(\s*for\b/i.test(folded);
  const lower = folded.replace(/\([^)]*\)/g, " ").replace(/["“”]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (/^procedure for\b/.test(lower)) {
    return /\b(sauces?|hollandaise|bechamel|veloute|espagnole|mornay|roux)\b/.test(lower) ? "sauce" : "prep_base";
  }
  if (!hasForNote && PLATED_ANCHOR_RE.test(lower) && /\b(with|in|over|on|and)\b/.test(lower)) return null;
  if (PREP_BASE_END_RE.test(lower) || /^croutons\b/.test(lower)) return "prep_base";
  if (DOUGH_CRUST_RE.test(lower)) return "dough_crust";
  if (DIP_CONDIMENT_END_RE.test(lower) || lower === "dipping sauce") return "dip_condiment";
  if (SAUCE_END_RE.test(lower) || SAUCE_HEAD_RE.test(lower)) return "sauce";
  return null;
}

const SMALL_WORDS: ReadonlySet<string> = new Set(["and", "of", "the", "with", "in", "or", "a", "an", "de", "la", "al", "e"]);
const TITLE_STOPWORDS: ReadonlySet<string> = new Set(["with", "style", "classic", "authentic", "homemade", "crispy", "creamy", "spicy", "roasted", "grilled", "baked", "fried", "steamed", "sauteed", "fresh", "sweet", "sour", "sauce", "soup", "salad", "bowl", "plate", "dish", "recipe"]);

function titleCaseName(raw: string): string {
  const cleaned = raw.replace(/_/g, " ").trim();
  if (!cleaned) return raw;
  return cleaned
    .split(/\s+/)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && SMALL_WORDS.has(lower)) return lower;
      return `${lower.charAt(0).toUpperCase()}${lower.slice(1)}`;
    })
    .join(" ");
}

function readNum(obj: object | null | undefined, key: string): number {
  if (!obj) return 0;
  const val: unknown = Reflect.get(obj, key);
  return typeof val === "number" && Number.isFinite(val) ? val : 0;
}

function extractNutritionPer100g(entry: CatalogIngredient): NutritionQuad {
  const profileObj: unknown = entry.source?.nutritionalProfile ?? entry.unified?.nutritionalProfile;
  if (!profileObj || typeof profileObj !== "object") {
    return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  }
  const servingStrVal: unknown = Reflect.get(profileObj, "serving_size");
  const servingGrams = typeof servingStrVal === "string" ? (parseServingSizeGrams(servingStrVal) ?? 100) : 100;
  const scale = servingGrams > 0 ? 100 / servingGrams : 1;
  const macrosVal: unknown = Reflect.get(profileObj, "macros");
  const macrosObj = macrosVal && typeof macrosVal === "object" ? macrosVal : profileObj;
  return {
    calories: Math.round(readNum(profileObj, "calories") * scale * 10) / 10,
    protein: Math.round(readNum(macrosObj, "protein") * scale * 10) / 10,
    carbs: Math.round(readNum(macrosObj, "carbs") * scale * 10) / 10,
    fat: Math.round(readNum(macrosObj, "fat") * scale * 10) / 10,
    fiber: Math.round(readNum(macrosObj, "fiber") * scale * 10) / 10,
  };
}

function finiteOr(val: number | undefined, fallback: number): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function extractElementalAndEsms(entry: CatalogIngredient): { readonly elemental: ElementalQuad; readonly esms: EsmsQuad } {
  const full = lookupIngredientFull(entry.name) ?? lookupIngredientFull(entry.key);
  const rawEl = full?.elemental ?? entry.source?.elementalProperties ?? entry.unified?.elementalProperties;
  const f = finiteOr(rawEl?.Fire, 0.25);
  const w = finiteOr(rawEl?.Water, 0.25);
  const e = finiteOr(rawEl?.Earth, 0.25);
  const a = finiteOr(rawEl?.Air, 0.25);
  const sum = f + w + e + a || 1;
  const alc = full?.alchemical;
  return {
    elemental: { Fire: f / sum, Water: w / sum, Earth: e / sum, Air: a / sum },
    esms: {
      Spirit: finiteOr(alc?.Spirit, 0.25),
      Essence: finiteOr(alc?.Essence, 0.25),
      Matter: finiteOr(alc?.Matter, 0.25),
      Substance: finiteOr(alc?.Substance, 0.25),
    },
  };
}

function stemWord(word: string): string {
  const lower = word.toLowerCase().replace(/[^a-z]/g, "");
  if (lower.endsWith("ies") && lower.length > 4) return `${lower.slice(0, -3)}y`;
  if (lower.endsWith("es") && lower.length > 4) return lower.slice(0, -2);
  if (lower.endsWith("s") && !lower.endsWith("ss") && lower.length > 3) return lower.slice(0, -1);
  return lower;
}

function titleStems(recipeName: string): ReadonlySet<string> {
  const words = recipeName
    .toLowerCase()
    .split(/[^a-z]+/)
    .map(stemWord)
    .filter((w) => w.length >= 4 && !TITLE_STOPWORDS.has(w));
  return new Set(words);
}

function sharesTitleStem(stems: ReadonlySet<string>, ingName: string): boolean {
  if (stems.size === 0) return false;
  return ingName
    .toLowerCase()
    .split(/[^a-z]+/)
    .some((part) => {
      const st = stemWord(part);
      return st.length >= 4 && stems.has(st);
    });
}

function readRecipeMethodTokens(recipe: Recipe): readonly string[] {
  const raw = recipe.cookingMethod;
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  const tokens = new Set<string>();
  for (const item of list) {
    const norm = normalizeMethodToken(String(item));
    if (norm) tokens.add(norm);
  }
  return [...tokens];
}

function readCalories(recipe: Recipe): number | null {
  const nutrVal = recipe.nutrition?.calories;
  if (typeof nutrVal === "number" && Number.isFinite(nutrVal) && nutrVal > 0) {
    return Math.round(nutrVal);
  }
  const perServing: unknown = recipe.nutritionPerServing;
  if (perServing && typeof perServing === "object") {
    const cal: unknown = Reflect.get(perServing, "calories");
    if (typeof cal === "number" && Number.isFinite(cal) && cal > 0) {
      return Math.round(cal);
    }
  }
  return null;
}

interface RecipeIndexMaps {
  readonly byRecipeAll: ReadonlyMap<string, Set<string>>;
  readonly byRecipeTitle: ReadonlyMap<string, Set<string>>;
  readonly docFreqMap: ReadonlyMap<string, number>;
}

function indexRecipeUses(
  recipeUses: ReadonlyMap<string, ReadonlyArray<{ readonly recipeId: string; readonly inTitle: boolean }>>,
): RecipeIndexMaps {
  const byRecipeAll = new Map<string, Set<string>>();
  const byRecipeTitle = new Map<string, Set<string>>();
  const docFreqMap = new Map<string, number>();
  for (const [key, uses] of recipeUses) {
    const seen = new Set<string>();
    for (const use of uses) {
      seen.add(use.recipeId);
      const set = byRecipeAll.get(use.recipeId) ?? new Set<string>();
      set.add(key);
      byRecipeAll.set(use.recipeId, set);
      if (use.inTitle) {
        const tSet = byRecipeTitle.get(use.recipeId) ?? new Set<string>();
        tSet.add(key);
        byRecipeTitle.set(use.recipeId, tSet);
      }
    }
    docFreqMap.set(key, seen.size);
  }
  return { byRecipeAll, byRecipeTitle, docFreqMap };
}

function buildIngredientSpec(
  entry: CatalogIngredient,
  docFreqMap: ReadonlyMap<string, number>,
  totalRecipes: number,
): SimulatorIngredientSpec {
  const category = entry.source?.category ?? entry.unified?.category ?? "misc";
  const role = classifyIngredientRole(entry.key, category);
  const docFreq = docFreqMap.get(entry.key) ?? 0;
  const idf = Math.log((totalRecipes + 1) / (docFreq + 1));
  const { elemental, esms } = extractElementalAndEsms(entry);
  return {
    id: entry.key, slug: entry.slug, name: titleCaseName(entry.name), category, role,
    isZeroSignalStaple: ZERO_SIGNAL_STAPLES.has(entry.key),
    isKeptAromatic: KEPT_AROMATICS.has(entry.key),
    smokePointC: smokePointForFat(entry.key),
    defaultGrams: defaultGramsForIngredient(entry.key, role),
    idf: Math.round(idf * 1000) / 1000, docFreq,
    nutritionPer100g: extractNutritionPer100g(entry), elemental, esms,
  };
}

function buildRecipeSpec(
  recipe: Recipe,
  maps: RecipeIndexMaps,
  ingNameById: ReadonlyMap<string, string>,
  minutesMap: ReadonlyMap<string, number | null>,
): SimulatorRecipeSpec {
  const id = String(recipe.id);
  const allIds = [...(maps.byRecipeAll.get(id) ?? new Set<string>())];
  const coreIngredientIds = allIds.filter((ingId) => !ZERO_SIGNAL_STAPLES.has(ingId));
  const titleHits = new Set<string>(maps.byRecipeTitle.get(id) ?? []);
  const stems = titleStems(recipe.name);
  for (const ingId of coreIngredientIds) {
    if (sharesTitleStem(stems, ingNameById.get(ingId) ?? ingId)) titleHits.add(ingId);
  }
  const mealRaw = recipe.mealType;
  const mealTypes = Array.isArray(mealRaw) ? mealRaw.map(String) : typeof mealRaw === "string" ? [mealRaw] : [];
  const servings = typeof recipe.servings === "number" && recipe.servings > 0 ? recipe.servings : 4;
  const componentKind = classifyComponentKind(recipe.name);
  return {
    id, name: recipe.name, cuisine: publicCuisine(recipe.cuisine) ?? "Global", mealTypes,
    methodTokens: readRecipeMethodTokens(recipe),
    ingredientIds: allIds, coreIngredientIds, headlineIngredientIds: [...titleHits],
    totalMinutes: minutesMap.get(id) ?? null, servings, caloriesPerServing: readCalories(recipe),
    isComponent: componentKind !== null, componentKind,
  };
}

export function buildSimulatorCorpus(recipes: readonly Recipe[]): SimulatorCorpus {
  const index = buildIndexForRecipes(recipes);
  const catalog = getIngredientCatalog();
  const totalRecipes = Math.max(1, recipes.length);
  const maps = indexRecipeUses(index.recipeUses);
  const ingredients = catalog.entries.map((e) => buildIngredientSpec(e, maps.docFreqMap, totalRecipes));
  const ingNameById = new Map(ingredients.map((i) => [i.id, i.name]));
  const minutesMap = new Map([...index.recipes.entries()].map(([id, rec]) => [id, rec.totalMinutes]));
  const recipeSpecs = recipes.map((r) => buildRecipeSpec(r, maps, ingNameById, minutesMap));
  return { totalRecipes: recipeSpecs.length, methods: buildSimulatorMethods(), ingredients, recipes: recipeSpecs };
}
