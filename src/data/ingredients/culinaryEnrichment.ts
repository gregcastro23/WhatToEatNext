/**
 * Server-First Ingredient Culinary Enrichment
 *
 * Replaces folder-stamped boilerplate filler and copy-pasted catalog descriptions
 * with authentic, ingredient-specific profiles while preserving genuinely
 * authored fields. Separated from `taxonomyCuration.ts` so heavy prose maps and
 * templates never inflate root-layout client chunks.
 */

import { PRODUCE_HERB_SPICE_ARCHETYPES, type ArchetypeBlueprint } from "./culinaryArchetypes";
import { PANTRY_PROTEIN_GRAIN_ARCHETYPES } from "./culinaryArchetypesMore";
import {
  DEFAULT_PANTRY_ARCHETYPE,
  PROTEIN_GRAIN_ARCHETYPES,
} from "./culinaryArchetypesProteinsGrains";
import { getCuratedDescription } from "./culinaryDescriptions";
import {
  type CanonicalCategory,
  normTaxonomyKey,
  resolveCanonicalTaxonomy,
} from "./taxonomyCuration";

const ALL_ARCHETYPES: Readonly<Record<string, ArchetypeBlueprint>> = {
  ...PRODUCE_HERB_SPICE_ARCHETYPES,
  ...PANTRY_PROTEIN_GRAIN_ARCHETYPES,
  ...PROTEIN_GRAIN_ARCHETYPES,
};

const BOILERPLATE_TEXT_RE =
  /Coverage entry generated from recipe corpus|Store based on ingredient subtype|Check package for specific shelf life|mix, fold, bloom, dissolve|Measure carefully|A seasoning; add it gradually and taste as you go|Season in layers and taste as you build the dish|Season in layers rather than all at once|Use as liquid base in reductions, braises, or cocktails|Warm or chill to optimal serving temperature|Salt 10-15 min before cooking to draw moisture|Store unwashed; wash just before use|Add fresh herbs at the end of cooking to preserve volatile oils|Fresh dairy: 5-10 days; aged cheese: weeks to months|Acid and heat cause separation; temper carefully|Bloom in fat or dry-toast briefly to activate aromatics|Ripeness drives use: firm\/underripe|Absorbs surrounding flavors; gains complexity via toasting|Heat below smoke point for frying; finish raw|Brown in dry heat for Maillard, then finish gently|A grain or starch; rinse and cook it in the right ratio|Concentrated dried spice; bloom or toast it to release|A protein component; cook it to a safe internal temperature|A recipe component; follow its role and quantity/i;

const BOILERPLATE_ARRAYS = [
  '["salt","acid","fat"]',
  '["oil","acid","alliums","herbs"]',
  '["onion","garlic","oil","salt","complementary spices"]',
  '["citrus","herbs","spices"]',
  '["olive oil","lemon","garlic","butter","tomato"]',
  '["olive oil","garlic","salt","lemon","herbs"]',
  '["citrus","honey","vanilla","dairy","mint"]',
  '["butter","olive oil","stock","herbs","alliums"]',
  '["acid","salt","herbs","garlic"]',
  '["salt","fat","acid","herbs","garlic"]',
  '["base ingredient","salt","acid"]',
] as const;

interface ArchetypeRule {
  readonly category: CanonicalCategory;
  readonly pattern: RegExp;
  readonly exclude?: RegExp;
  readonly target: string;
}

const ARCHETYPE_RULES: readonly ArchetypeRule[] = [
  { category: "spice", pattern: /(ancho|guajillo|pasilla|mulato|cascabel|chilhuacle|chipotle|dried_red_chil|chili_flake|pepper_flake|aleppo|gochugaru|bydagi)/, target: "dried_chile" },
  { category: "spice", pattern: /(habanero|scotch_bonnet|serrano|bird_s_eye|thai_chil|green_chil|red_chil|chili_pepper)/, target: "fresh_chile" },
  { category: "spice", pattern: /(masala|blend|powder|five_spice|ras_el_hanout|za_atar|berbere|dukkah|togarashi|baharat|jerk|creole|cajun|shawarma|mitmita|hawaij|tajin|herbes_de_provence)/, exclude: /(cayenne|turmeric|sichuan|garlic|onion)_powder/, target: "spice_blend" },
  { category: "culinary_herb", pattern: /(dried|kasuri_methi|bay_leaf|laurel)/, target: "dried_herb" },
  { category: "vegetable", pattern: /(onion|garlic|shallot|scallion|leek|chive)/, target: "allium_veg" },
  { category: "vegetable", pattern: /(kombu|wakame|nori|hijiki|hiziki|arame|dulse|seaweed|gim)/, target: "sea_veg" },
  { category: "vegetable", pattern: /(kale|spinach|chard|arugula|collard|cabbage|broccoli|cauliflower|brussels|rapini|watercress|chicory|radicchio|endive|puntarelle|treviso|dandelion|mesclun|lettuce|bok_choy|microgreen)/, target: "leafy_crucifer_veg" },
  { category: "vegetable", pattern: /(carrot|beet|radish|daikon|parsnip|turnip|celeriac|burdock|potato|squash|pumpkin|kabocha|artichoke|taro|yam|chestnut|horseradish|ginseng)/, target: "root_squash_veg" },
  { category: "seasoning", pattern: /(stock|broth|dashi|clam_juice)/, target: "stock_broth" },
  { category: "beverage", pattern: /(oat_milk|almond_milk|cashew_milk|soy_milk|soymilk|coconut_milk)/, target: "plant_milk_bev" },
  { category: "beverage", pattern: /(wine|sake|sherry|brandy|cognac|rum|vodka|marnier|madeira|marsala|kahlua|campari)/, target: "cooking_wine_spirit" },
  { category: "protein", pattern: /(bean|lentil|chickpea|pea|dal|gram|borlotti|cannellini|haricot|tarbais|gigantes|edamame|natto|lupin|fava)/, target: "legume_pulse" },
  { category: "protein", pattern: /(tofu|tempeh|seitan|plant_based|textured_vegetable|jackfruit)/, target: "plant_protein" },
  { category: "grain", pattern: /(noodle|pasta|spaghetti|macaroni|udon|soba|ramen|vermicelli|orzo|ditalini|pici|tonnarelli|fideo|bowtie|farfalle|fusilli|dangmyeon|somyeon|naengmyeon|jajangmyeon|shirataki|cao_lau|sev)/, target: "noodle_pasta" },
  { category: "grain", pattern: /(flour|starch|cornmeal|semolina|masa_harina|pancake_mix|kuzu|tapioca)/, target: "flour_starch" },
  { category: "grain", pattern: /(bread|bun|roll|baguette|brioche|croissant|pastry|dough|crust|phyllo|kataifi|wonton|gyoza|mandu|pita|tortilla|flatbread|shrak|puri|papadam|cracker|biscotti|ladyfinger|crouton|panko|breadcrumb)/, target: "bread_pastry" },
];

const CATEGORY_DEFAULT_ARCHETYPE: Readonly<Record<CanonicalCategory, string>> = {
  spice: "whole_or_ground_spice",
  culinary_herb: "fresh_herb",
  vegetable: "general_veg",
  fruit: "fruit_card",
  dairy: "cheese_dairy",
  nut_seed: "nut_seed_card",
  oil: "oil_fat_card",
  vinegar: "vinegar_card",
  sweetener: "sweetener_card",
  seasoning: "savory_seasoning",
  beverage: "tea_coffee_bev",
  protein: "animal_protein",
  grain: "whole_grain_rice",
  misc: "pantry_functional",
};

function pickArchetype(
  slug: string,
  name: string,
  category: CanonicalCategory,
  subcategory: string,
): ArchetypeBlueprint {
  const text = `${slug} ${name} ${subcategory}`.toLowerCase();
  const matched = ARCHETYPE_RULES.find(
    (rule) =>
      rule.category === category &&
      rule.pattern.test(text) &&
      !(rule.exclude?.test(text) ?? false),
  );
  const key = matched?.target ?? CATEGORY_DEFAULT_ARCHETYPE[category];
  return ALL_ARCHETYPES[key] ?? DEFAULT_PANTRY_ARCHETYPE;
}

function isBoilerplateObject(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  const serialized = JSON.stringify(val);
  if (serialized === "{}" || serialized === "[]") return true;
  if (BOILERPLATE_TEXT_RE.test(serialized)) return true;
  return BOILERPLATE_ARRAYS.some((pattern) => serialized.includes(pattern));
}

function fillTemplate(template: string, label: string): string {
  return template.split("{n}").join(label);
}

function humanizeLabel(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .replace(/\bu00e7\b/gi, "ç")
    .replace(/\bni\s+ç/gi, "niç")
    .replace(/\bb\s+u00e9/gi, "bé")
    .replace(/\bu00e9/gi, "é")
    .replace(/\bfarmer\s+s\b/gi, "farmer's")
    .replace(/\bbird\s+s\b/gi, "bird's")
    .replace(/\bhale\s+s\b/gi, "Hale's")
    .replace(/\bmam\s+ruo\s+c\b/gi, "mắm ruốc")
    .replace(/\s+/g, " ")
    .trim();
}

function selectRotatedSubset(pool: readonly string[], seed: string, count: number): string[] {
  if (pool.length <= count) return [...pool];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const offset = Math.abs(h) % pool.length;
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const item = pool[(offset + i) % pool.length];
    if (item && !result.includes(item)) result.push(item);
  }
  return result;
}

function specificMethodPhrase(
  baseMethods: readonly string[],
  cleanLabel: string,
  qualities: readonly string[],
): string[] {
  const qLower = qualities.map((q) => q.toLowerCase());
  const tail = qLower.some((q) => q.includes("crisp") || q.includes("crunchy"))
    ? `finish with ${cleanLabel} for crunch`
    : qLower.some((q) => q.includes("aromatic") || q.includes("fragrant"))
      ? `bloom or infuse ${cleanLabel} gently`
      : qLower.some((q) => q.includes("rich") || q.includes("creamy"))
        ? `fold ${cleanLabel} in at the finish`
        : `incorporate ${cleanLabel} in balanced layers`;
  return [...baseMethods.slice(0, 3), tail];
}

function extractStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
}

function buildCuratedProfile(
  bp: ArchetypeBlueprint,
  cleanLabel: string,
  kNorm: string,
  qualities: readonly string[],
  origin: readonly string[],
): Record<string, unknown> {
  const originCuisines = origin.filter((o) => !/worldwide|various|global/i.test(o)).slice(0, 2);
  const rotatedCuisines = selectRotatedSubset(bp.cuisines, kNorm, 3);
  return {
    flavorProfile: {
      primary: bp.flavorPrimary,
      secondary:
        qualities.length > 0
          ? [...new Set([...qualities.slice(0, 2), ...bp.flavorSecondary])].slice(0, 3)
          : bp.flavorSecondary,
      notes: fillTemplate(bp.flavorNotes, cleanLabel),
    },
    cookingMethods: specificMethodPhrase(bp.methods, cleanLabel, qualities),
    cuisineAffinity:
      originCuisines.length > 0
        ? [...new Set([...originCuisines, ...rotatedCuisines])].slice(0, 4)
        : rotatedCuisines,
    preparationTips: bp.tips.map((tip) => fillTemplate(tip, cleanLabel)),
  };
}

function buildCuratedPairings(
  bp: ArchetypeBlueprint,
  cleanLabel: string,
  kNorm: string,
  authoredAffinities: readonly string[],
): Record<string, unknown> {
  const lower = cleanLabel.toLowerCase();
  const rotatedComp = selectRotatedSubset(
    bp.pairsComplementary.filter((p) => p.toLowerCase() !== lower),
    kNorm,
    4,
  );
  const rotatedContrast = selectRotatedSubset(
    bp.pairsContrasting.filter((p) => p.toLowerCase() !== lower),
    `${kNorm}:contrast`,
    2,
  );
  return {
    complementary:
      authoredAffinities.length >= 2
        ? [...new Set([...authoredAffinities, ...rotatedComp])].slice(0, 5)
        : rotatedComp,
    contrasting: rotatedContrast,
    toAvoid: [],
  };
}

/**
 * Enrich an ingredient record with canonical taxonomy, repaired descriptions,
 * and non-boilerplate culinary profile, applications, pairings, substitutions, and storage.
 */
export function enrichIngredientCulinaryProfile<T extends object>(key: string, rawRecord: T): T {
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(rawRecord));
  const rawName = typeof record.name === "string" && record.name.length > 0 ? record.name : key;
  const rawCategory = typeof record.category === "string" ? record.category : undefined;
  const rawSub =
    typeof record.subcategory === "string" && record.subcategory.length > 0
      ? record.subcategory
      : typeof record.subCategory === "string"
        ? record.subCategory
        : "";
  const { category, subcategory } = resolveCanonicalTaxonomy(key, rawName, rawCategory, rawSub);
  const kNorm = normTaxonomyKey(key);
  const nNorm = normTaxonomyKey(rawName);
  const curatedDesc = getCuratedDescription(kNorm, nNorm);
  const cleanLabel = humanizeLabel(rawName);
  const bp = pickArchetype(kNorm, cleanLabel, category, subcategory);
  const qualities = extractStrings(record.qualities);
  const origins = extractStrings(record.origin);
  const affinities = extractStrings(record.affinities);
  const existingSubs = extractStrings(record.substitutions);
  const patch: Record<string, unknown> = {
    category,
    ...(subcategory ? { subcategory, subCategory: subcategory } : {}),
    ...(curatedDesc ? { description: curatedDesc } : {}),
  };
  if (isBoilerplateObject(record.culinaryProfile)) {
    patch.culinaryProfile = buildCuratedProfile(bp, cleanLabel, kNorm, qualities, origins);
  }
  if (isBoilerplateObject(record.culinaryApplications)) {
    patch.culinaryApplications = { commonUses: bp.uses.map((u) => fillTemplate(u, cleanLabel)) };
  }
  if (isBoilerplateObject(record.pairingRecommendations)) {
    patch.pairingRecommendations = buildCuratedPairings(bp, cleanLabel, kNorm, affinities);
  }
  if (existingSubs.length === 0) {
    patch.substitutions = bp.substitutions.filter((s) => s.toLowerCase() !== cleanLabel.toLowerCase());
  }
  if (isBoilerplateObject(record.storage)) {
    patch.storage = {
      container: bp.storageContainer,
      duration: bp.storageDuration,
      temperature: bp.storageTemp,
      notes: fillTemplate(bp.storageNotes, cleanLabel),
    };
  }
  return Object.assign({}, rawRecord, patch);
}
