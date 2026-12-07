/**
 * Restaurant Menu Alchemy Service
 *
 * Deconstructs restaurant menus and individual dishes into:
 *   1. Key highlight ingredients (for user commentary and preference matching)
 *   2. Elemental constitutional profile (Fire %, Water %, Earth %, Air %, dominant element)
 *   3. Culinary techniques and textural attributes
 *   4. Dietary and lifestyle classifications
 *   5. Kitchen archetype and holistic elemental harmony
 *
 * Persists alchemized menus to the `restaurant_alchemized_menus` PostgreSQL table.
 *
 * @file src/services/restaurantMenuAlchemyService.ts
 */

import { executeQuery } from "@/lib/database/connection";
import { _logger } from "@/lib/logger";
import { CURATED_SOURCE, curatedMenuRefusal, isPartnerRestaurant } from "./restaurantMenuCuration";
import {
  extractRestaurantMenu,
  parseTextMenu,
  type RawExtractedMenuItem,
} from "./restaurantMenuExtractorService";

export type ElementType = "Fire" | "Water" | "Earth" | "Air";

export interface AlchemizedDish {
  id: string;
  name: string;
  category: string;
  description: string;
  price?: string | null;
  ingredients: string[];
  elementalProfile: Record<ElementType, number>;
  dominantElement: ElementType;
  techniques: string[];
  textures: string[];
  dietaryTags: string[];
}

export interface AlchemizedRestaurantMenu {
  restaurantId: string;
  restaurantName: string;
  sourceUrl?: string | null;
  sourceType: string;
  elementalSignature: Record<ElementType, number> & { dominant: ElementType };
  topIngredients: string[];
  dishes: AlchemizedDish[];
  summary: {
    archetype: string;
    dishCount: number;
    topTechnique: string;
    dietaryBreakdown?: Record<string, number>;
  };
  createdAt?: string;
  updatedAt?: string;
  /**
   * No dishes could be read for this request. The menu shown is the stored one,
   * or, when there is none, a sample that is never stored.
   */
  extractionFailed?: boolean;
}

// ─── Culinary Ingredient Lexicon ─────────────────────────────────────────────

const INGREDIENT_LEXICON: Array<{
  name: string;
  regex: RegExp;
  element: ElementType;
}> = [
  // Aromatics & Herbs
  { name: "Black Garlic", regex: /\bblack garlic\b/i, element: "Fire" },
  { name: "Garlic", regex: /\bgarlic\b/i, element: "Fire" },
  { name: "Ginger", regex: /\bginger\b/i, element: "Fire" },
  { name: "Shallots", regex: /\bshallots?\b/i, element: "Fire" },
  { name: "Charred Scallions", regex: /\bcharred scallions?\b/i, element: "Fire" },
  { name: "Scallions", regex: /\bscallions?|green onions?\b/i, element: "Air" },
  { name: "Rosemary", regex: /\brosemary\b/i, element: "Fire" },
  { name: "Thyme", regex: /\bthyme\b/i, element: "Earth" },
  { name: "Genovese Basil", regex: /\b(?:genovese )?basil\b/i, element: "Air" },
  { name: "Cilantro", regex: /\bcilantro|coriander\b/i, element: "Air" },
  { name: "Mint", regex: /\bmint\b/i, element: "Air" },
  { name: "Oregano", regex: /\boregano\b/i, element: "Earth" },
  { name: "Dill", regex: /\bdill\b/i, element: "Air" },
  { name: "Fennel Pollen", regex: /\bfennel pollen|wild fennel\b/i, element: "Air" },
  { name: "Parsley", regex: /\bparsley\b/i, element: "Air" },
  { name: "Tarragon", regex: /\btarragon\b/i, element: "Air" },

  // Spices & Chilies
  { name: "Black Truffle", regex: /\b(?:black )?truffles?\b/i, element: "Earth" },
  { name: "Tellicherry Pepper", regex: /\btellicherry|black pepper|peppercorn\b/i, element: "Fire" },
  { name: "Charred Habanero", regex: /\bhabanero\b/i, element: "Fire" },
  { name: "Jalapeño", regex: /\bjalape[nñ]o\b/i, element: "Fire" },
  { name: "Poblano Chili", regex: /\bpoblano\b/i, element: "Fire" },
  { name: "Guajillo Chili", regex: /\bguajillo\b/i, element: "Fire" },
  { name: "Achiote", regex: /\bachiote\b/i, element: "Fire" },
  { name: "Saffron", regex: /\bsaffron\b/i, element: "Fire" },
  { name: "Smoked Paprika", regex: /\b(?:smoked )?paprika\b/i, element: "Fire" },
  { name: "Cumin", regex: /\bcumin\b/i, element: "Earth" },
  { name: "Chili Oil", regex: /\bchili oil|rayu\b/i, element: "Fire" },
  { name: "Yuzu Kosho", regex: /\byuzu kosho\b/i, element: "Fire" },

  // Vegetables & Mushrooms
  { name: "Wild Mushrooms", regex: /\b(?:wild )?mushrooms?|porcini|chanterelle|morel\b/i, element: "Earth" },
  { name: "Shiitake", regex: /\bshiitake\b/i, element: "Earth" },
  { name: "San Marzano Tomatoes", regex: /\bsan marzano|tomatoes?|pomodoro\b/i, element: "Fire" },
  { name: "Avocado", regex: /\bavocado|guacamole\b/i, element: "Earth" },
  { name: "Castelvetrano Olives", regex: /\b(?:castelvetrano )?olives?\b/i, element: "Earth" },
  { name: "Blood Orange", regex: /\bblood orange|citrus|orange\b/i, element: "Air" },
  { name: "Meyer Lemon", regex: /\b(?:meyer )?lemon|yuzu\b/i, element: "Water" },
  { name: "Lime", regex: /\blime\b/i, element: "Water" },
  { name: "Arugula", regex: /\barugula|rocket\b/i, element: "Air" },
  { name: "Artichoke", regex: /\bartichokes?\b/i, element: "Earth" },
  { name: "Eggplant", regex: /\beggplant|aubergine\b/i, element: "Earth" },
  { name: "Asparagus", regex: /\basparagus\b/i, element: "Earth" },

  // Grains, Pasta & Dough
  { name: "Egg Tagliolini", regex: /\btagliolini|tagliatelle|fettuccine|linguine|spaghetti|pasta\b/i, element: "Earth" },
  { name: "Carnaroli Risotto", regex: /\brisotto|carnaroli|arborio rice\b/i, element: "Earth" },
  { name: "Sourdough Crust", regex: /\bsourdough|pizza crust|focaccia|ciabatta\b/i, element: "Fire" },
  { name: "Heirloom Corn Tortillas", regex: /\b(?:heirloom )?corn tortillas?|masa\b/i, element: "Earth" },
  { name: "Alkaline Noodles", regex: /\b(?:alkaline )?ramen noodles?|soba|udon\b/i, element: "Water" },
  { name: "Polenta", regex: /\bpolenta|grits\b/i, element: "Earth" },

  // Proteins & Seafood
  { name: "Wagyu Beef", regex: /\bwagyu|prime beef|short ribs?|steak|carne asada\b/i, element: "Earth" },
  { name: "Heritage Pork", regex: /\bheritage pork|al pastor|carnitas|chashu|pork belly|prosciutto\b/i, element: "Earth" },
  { name: "Branzino", regex: /\bbranzino|sea bass|snapper|halibut\b/i, element: "Water" },
  { name: "Wild Salmon", regex: /\bsalmon|trout\b/i, element: "Water" },
  { name: "Octopus", regex: /\boctopus|calamari|squid\b/i, element: "Water" },
  { name: "Jumbo Shrimp", regex: /\bshrimp|prawns?|gambas\b/i, element: "Water" },
  { name: "Organic Chicken", regex: /\bchicken|pollo|poultry\b/i, element: "Air" },
  { name: "Duck Confit", regex: /\bduck|confit\b/i, element: "Earth" },
  { name: "Silken Tofu", regex: /\btofu\b/i, element: "Water" },

  // Dairy, Cheeses & Emulsions
  { name: "Buffalo Mozzarella", regex: /\b(?:buffalo )?mozzarella|burrata|stracciatella\b/i, element: "Water" },
  { name: "Parmigiano-Reggiano", regex: /\bparmigiano(?:-reggiano)?|parmesan|pecorino\b/i, element: "Earth" },
  { name: "Mountain Butter", regex: /\b(?:mountain )?butter\b/i, element: "Earth" },
  { name: "Bone Marrow", regex: /\bbone marrow\b/i, element: "Earth" },
  { name: "Extra Virgin Olive Oil", regex: /\b(?:extra virgin )?olive oil|agrumato\b/i, element: "Water" },
  { name: "Ajitsuke Tamago", regex: /\b(?:ajitsuke )?tamago|soft-boiled egg|ramen egg\b/i, element: "Water" },
  { name: "Tonkotsu Broth", regex: /\btonkotsu|pork broth|dashi|kombu\b/i, element: "Water" },
];

// ─── Techniques & Textures ───────────────────────────────────────────────────

const TECHNIQUE_LEXICON: Array<{ name: string; regex: RegExp; element: ElementType }> = [
  { name: "Wood-Fired", regex: /\bwood[- ]fired|oak[- ]fired|brick oven\b/i, element: "Fire" },
  { name: "Charred", regex: /\bcharred|blackened|torched\b/i, element: "Fire" },
  { name: "Oak-Grilled", regex: /\bgrilled|seared|charbroiled\b/i, element: "Fire" },
  { name: "Spit-Roasted", regex: /\bspit[- ]roasted|trompo|rotisserie\b/i, element: "Fire" },
  { name: "Slow-Braised", regex: /\bbraised|slow[- ]cooked|pot roast\b/i, element: "Earth" },
  { name: "Fermented", regex: /\bfermented|aged|sourdough|cured\b/i, element: "Air" },
  { name: "Long-Simmered", regex: /\b24[- ]hour|simmered|dashi|broth|reduction\b/i, element: "Water" },
  { name: "Raw/Cured", regex: /\bcrudo|ceviche|tartare|sashimi|raw|cured\b/i, element: "Water" },
  { name: "Hand-Rolled", regex: /\bhand[- ]rolled|handmade|freshly made\b/i, element: "Earth" },
  { name: "Pan-Seared", regex: /\bpan[- ]seared|crisped\b/i, element: "Fire" },
  { name: "Clarified", regex: /\bclarified|consomme|clean\b/i, element: "Water" },
];

const TEXTURE_LEXICON: Array<{ name: string; regex: RegExp }> = [
  { name: "Crispy", regex: /\bcrispy|crisp|crust|crackling|skirt\b/i },
  { name: "Velvety", regex: /\bvelvety|silky|smooth|creamy|emulsified\b/i },
  { name: "Tender", regex: /\btender|melt-in-your-mouth|succulent\b/i },
  { name: "Al dente", regex: /\bal dente|chewy|springy\b/i },
  { name: "Flaky", regex: /\bflaky|layered|delicate\b/i },
  { name: "Rich", regex: /\brich|hearty|deep|luscious\b/i },
  { name: "Zesty & Refreshing", regex: /\bzesty|refreshing|bright|light\b/i },
];

/**
 * Extracts ingredients from dish name & description.
 */
export function extractIngredients(name: string, description = ""): string[] {
  const combined = `${name} ${description}`.toLowerCase();
  const matched: string[] = [];

  // Sort lexicon by length descending so compound ingredients ("Black Garlic") take precedence over ("Garlic")
  const sortedLexicon = [...INGREDIENT_LEXICON].sort((a, b) => b.name.length - a.name.length);

  for (const entry of sortedLexicon) {
    if (entry.regex.test(combined)) {
      const isSubterm = matched.some((m) => m.toLowerCase().includes(entry.name.toLowerCase()));
      if (!isSubterm) {
        matched.push(entry.name);
      }
    }
  }

  // Fallback: extract capitalised or comma-separated tokens if no lexicon match
  if (matched.length === 0 && description) {
    const parts = description.split(/,|\bwith\b|\band\b/i)
      .map((p) => p.trim())
      .filter((p) => p.length > 2 && p.length < 30);
    matched.push(...parts.slice(0, 4));
  }

  return Array.from(new Set(matched));
}

/**
 * Extracts culinary techniques and textures from dish text.
 */
export function extractTechniquesAndTextures(name: string, description = "") {
  const combined = `${name} ${description}`.toLowerCase();

  const techniques = TECHNIQUE_LEXICON
    .filter((t) => t.regex.test(combined))
    .map((t) => t.name);

  const textures = TEXTURE_LEXICON
    .filter((t) => t.regex.test(combined))
    .map((t) => t.name);

  return {
    techniques: techniques.length > 0 ? Array.from(new Set(techniques)) : ["Chef-Crafted"],
    textures: textures.length > 0 ? Array.from(new Set(textures)) : ["Harmonic"],
  };
}

/**
 * Computes the elemental constitutional profile of a dish.
 */
export function calculateDishElementalProfile(
  name: string,
  description = "",
  ingredients: string[] = [],
): { profile: Record<ElementType, number>; dominant: ElementType } {
  const text = `${name} ${description} ${ingredients.join(" ")}`.toLowerCase();

  let fireScore = 1;
  let waterScore = 1;
  let earthScore = 1;
  let airScore = 1;

  // Keyword weights
  if (/spic|chili|habanero|pepper|roast|char|grill|wood|fire|heat|seared|garlic|ginger|saffron/.test(text)) fireScore += 5;
  if (/soup|broth|dashi|ramen|tonkotsu|fish|branzino|salmon|seafood|octopus|raw|crudo|ceviche|citrus|yuzu|lime|water/.test(text)) waterScore += 5;
  if (/truffle|mushroom|pasta|risotto|beef|wagyu|pork|bone marrow|potato|cheese|parmesan|earth|braised/.test(text)) earthScore += 5;
  if (/salad|greens|basil|herb|mint|cilantro|fennel|citrus|light|fermented|sourdough|airy/.test(text)) airScore += 4;

  // Add individual ingredient weights
  for (const ing of ingredients) {
    const found = INGREDIENT_LEXICON.find((i) => i.name.toLowerCase() === ing.toLowerCase());
    if (found) {
      if (found.element === "Fire") fireScore += 3;
      if (found.element === "Water") waterScore += 3;
      if (found.element === "Earth") earthScore += 3;
      if (found.element === "Air") airScore += 3;
    }
  }

  const total = fireScore + waterScore + earthScore + airScore;
  const profile: Record<ElementType, number> = {
    Fire: Math.round((fireScore / total) * 100),
    Water: Math.round((waterScore / total) * 100),
    Earth: Math.round((earthScore / total) * 100),
    Air: Math.round((airScore / total) * 100),
  };

  const dominant = (["Fire", "Water", "Earth", "Air"] as const).reduce((a, b) =>
    profile[a] > profile[b] ? a : b,
  );

  return { profile, dominant };
}

/**
 * Detects dietary tags from dish ingredients and descriptions.
 */
export function detectDietaryTags(name: string, description = "", ingredients: string[] = []): string[] {
  const text = `${name} ${description} ${ingredients.join(" ")}`.toLowerCase();
  const tags: string[] = [];

  const hasMeat = /beef|steak|short rib|pork|asada|pastor|chashu|bacon|prosciutto|chicken|wagyu|duck/.test(text);
  const hasFish = /fish|salmon|branzino|tuna|octopus|shrimp|seafood|dashi|squid|caviar/.test(text);
  const hasDairy = /butter|cheese|mozzarella|parmesan|pecorino|cream|burrata|dairy/.test(text);
  const hasGluten = /pasta|noodles?|crust|sourdough|bread|dough|flour|wrapper/.test(text);

  if (!hasMeat && !hasFish && !hasDairy) {
    tags.push("Vegan");
  } else if (!hasMeat && !hasFish) {
    tags.push("Vegetarian");
  }

  if (hasFish && !hasMeat) {
    tags.push("Pescatarian");
  }

  if (!hasGluten) {
    tags.push("Gluten-Free");
  }

  if (!hasDairy) {
    tags.push("Dairy-Free");
  }

  if (hasMeat || hasFish || /wagyu|egg|protein|tofu/.test(text)) {
    tags.push("High-Protein");
  }

  return tags;
}

/** `source_type` of the sample shown when no menu can be read. */
const SAMPLE_SOURCE = "culinary_alchemy_engine";

// Bounds on what one menu may cost to analyze and store. Real menus are far
// below them; pages and pasted text come from users.
const MAX_MENU_ITEMS = 500;
const MAX_NAME_LENGTH = 160;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_PRICE_LENGTH = 40;

/** At most `max` characters, never ending on half of a surrogate pair. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

function boundItem({ id, name, category, description, price }: RawExtractedMenuItem): RawExtractedMenuItem {
  return {
    ...(id ? { id: clip(id, MAX_NAME_LENGTH) } : {}),
    name: clip(name, MAX_NAME_LENGTH),
    ...(category ? { category: clip(category, MAX_NAME_LENGTH) } : {}),
    ...(description ? { description: clip(description, MAX_DESCRIPTION_LENGTH) } : {}),
    price: price ? clip(price, MAX_PRICE_LENGTH) : (price ?? null),
  };
}

/**
 * Alchemizes an array of raw menu items into fully deconstructed dishes.
 */
export function alchemizeRawItems(
  items: RawExtractedMenuItem[],
  restaurantName: string,
): {
  dishes: AlchemizedDish[];
  elementalSignature: Record<ElementType, number> & { dominant: ElementType };
  topIngredients: string[];
  summary: AlchemizedRestaurantMenu["summary"];
} {
  const dishes: AlchemizedDish[] = items.slice(0, MAX_MENU_ITEMS).map(boundItem).map((item, idx) => {
    const ingredients = extractIngredients(item.name, item.description ?? "");
    const { profile, dominant } = calculateDishElementalProfile(item.name, item.description ?? "", ingredients);
    const { techniques, textures } = extractTechniquesAndTextures(item.name, item.description ?? "");
    const dietaryTags = detectDietaryTags(item.name, item.description ?? "", ingredients);

    return {
      id: item.id || `dish_${restaurantName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${idx + 1}`,
      name: item.name,
      category: item.category || "Signature Offerings",
      description: item.description || `Signature ${item.name} prepared with culinary artistry.`,
      price: item.price ?? null,
      ingredients,
      elementalProfile: profile,
      dominantElement: dominant,
      techniques,
      textures,
      dietaryTags,
    };
  });

  // Calculate kitchen aggregate elemental profile
  let totalFire = 0;
  let totalWater = 0;
  let totalEarth = 0;
  let totalAir = 0;

  const ingredientCounts: Record<string, number> = {};
  const techniqueCounts: Record<string, number> = {};

  for (const d of dishes) {
    totalFire += d.elementalProfile.Fire;
    totalWater += d.elementalProfile.Water;
    totalEarth += d.elementalProfile.Earth;
    totalAir += d.elementalProfile.Air;

    for (const ing of d.ingredients) {
      ingredientCounts[ing] = (ingredientCounts[ing] || 0) + 1;
    }
    for (const tech of d.techniques) {
      techniqueCounts[tech] = (techniqueCounts[tech] || 0) + 1;
    }
  }

  const count = dishes.length || 1;
  const avgSignature: Record<ElementType, number> = {
    Fire: Math.round(totalFire / count),
    Water: Math.round(totalWater / count),
    Earth: Math.round(totalEarth / count),
    Air: Math.round(totalAir / count),
  };

  const dominant = (["Fire", "Water", "Earth", "Air"] as const).reduce((a, b) =>
    avgSignature[a] > avgSignature[b] ? a : b,
  );

  const topIngredients = Object.entries(ingredientCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name]) => name);

  const topTechnique = Object.entries(techniqueCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || "Hearth & Braise";

  const archetypeDescriptions: Record<ElementType, string> = {
    Fire: "Fire Dominant — Embers, Searing Heat & High Vitality Aromatics",
    Water: "Water Dominant — Restorative Broths, Raw Crudos & Harmonic Hydration",
    Earth: "Earth Dominant — Grounding Hearth, Wild Foraged Fungi & Comforting Grains",
    Air: "Air Dominant — Fresh Herbaceous Greens, Ferments & Uplifting Zest",
  };

  return {
    dishes,
    elementalSignature: { ...avgSignature, dominant },
    topIngredients,
    summary: {
      archetype: archetypeDescriptions[dominant],
      dishCount: dishes.length,
      topTechnique,
    },
  };
}

// The statement checks the stored row itself, so neither a race nor a failed
// read gets round it: without $9 only a stored sample is replaced, and without
// $10 never a curated menu. A curated menu stays curated when it is replaced.
const UPSERT_MENU_SQL = `
  INSERT INTO restaurant_alchemized_menus (
    restaurant_id, restaurant_name, source_url, source_type,
    elemental_signature, top_ingredients, dishes, summary,
    created_at, updated_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
  ON CONFLICT (restaurant_id) DO UPDATE SET
    restaurant_name = EXCLUDED.restaurant_name,
    source_url = EXCLUDED.source_url,
    source_type = CASE restaurant_alchemized_menus.source_type
      WHEN '${CURATED_SOURCE}' THEN '${CURATED_SOURCE}' ELSE EXCLUDED.source_type END,
    elemental_signature = EXCLUDED.elemental_signature,
    top_ingredients = EXCLUDED.top_ingredients,
    dishes = EXCLUDED.dishes,
    summary = EXCLUDED.summary,
    updated_at = NOW()
  WHERE ($9::boolean OR restaurant_alchemized_menus.source_type = '${SAMPLE_SOURCE}')
    AND ($10::boolean OR restaurant_alchemized_menus.source_type IS DISTINCT FROM '${CURATED_SOURCE}')
  RETURNING source_type`;

/**
 * Stores a computed menu, and returns it with the source type the database kept
 * when it was written. `replace` (an explicit refresh) may overwrite the
 * restaurant's menu; otherwise only a stored sample is replaced, so a save that
 * failed to read the stored menu cannot overwrite it. A curated menu is written
 * only with `mayReplaceCurated`.
 */
async function persistMenu(
  menu: AlchemizedRestaurantMenu,
  replace: boolean,
  mayReplaceCurated: boolean,
): Promise<AlchemizedRestaurantMenu> {
  const partner = isPartnerRestaurant(menu.restaurantId);
  // A partner's menu is curated even when no stored row says so.
  if (partner && !mayReplaceCurated) return menu;
  const result = await executeQuery<{ source_type: string }>(UPSERT_MENU_SQL, [
    menu.restaurantId,
    menu.restaurantName,
    menu.sourceUrl ?? null,
    partner ? CURATED_SOURCE : menu.sourceType,
    JSON.stringify(menu.elementalSignature),
    menu.topIngredients,
    JSON.stringify(menu.dishes),
    JSON.stringify(menu.summary),
    replace,
    mayReplaceCurated,
  ]).catch((err: unknown) => {
    _logger.error(`[MenuAlchemy] Failed to persist alchemized menu for ${menu.restaurantId}:`, err);
    return null;
  });
  // Only a curated row refuses a replacement: the check before it did not see that.
  if (replace && result?.rowCount === 0) throw curatedMenuRefusal();
  const sourceType = result?.rows[0]?.source_type;
  return sourceType ? { ...menu, sourceType } : menu;
}

interface MenuRow {
  restaurant_id: string;
  restaurant_name: string;
  source_url: string | null;
  source_type: string;
  elemental_signature: AlchemizedRestaurantMenu["elementalSignature"];
  top_ingredients: string[];
  dishes: AlchemizedDish[];
  summary: AlchemizedRestaurantMenu["summary"];
  created_at: string;
  updated_at: string;
}

/**
 * The restaurant's stored menu; null when there is none or it cannot be read. A
 * stored sample (saved by earlier versions) counts as none.
 */
async function readStoredMenu(
  restaurantId: string,
  restaurantName: string | undefined,
): Promise<AlchemizedRestaurantMenu | null> {
  try {
    const res = await executeQuery<MenuRow>(
      `SELECT restaurant_id, restaurant_name, source_url, source_type,
              elemental_signature, top_ingredients, dishes, summary,
              created_at, updated_at
       FROM restaurant_alchemized_menus
       WHERE restaurant_id = $1
       LIMIT 1`,
      [restaurantId],
    );
    const row = res?.rows?.[0];
    if (!row || row.source_type === SAMPLE_SOURCE) return null;
    return {
      restaurantId: row.restaurant_id,
      restaurantName: row.restaurant_name || restaurantName || "Restaurant Sanctuary",
      sourceUrl: row.source_url,
      sourceType: row.source_type,
      elementalSignature: row.elemental_signature,
      topIngredients: row.top_ingredients,
      dishes: row.dishes,
      summary: row.summary,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  } catch (err) {
    _logger.warn(`[MenuAlchemy] Cache lookup failed for ${restaurantId}:`, err);
    return null;
  }
}

interface MenuSource {
  items: RawExtractedMenuItem[];
  name: string;
  sourceType: string;
}

/** The dishes in the pasted text or on the website; none when neither yields any. */
async function readMenuSource({
  restaurantName,
  url,
  menuText,
}: {
  restaurantName?: string;
  url?: string;
  menuText?: string;
}): Promise<MenuSource> {
  const name = restaurantName || "Restaurant";
  if (menuText && menuText.trim().length > 0) {
    const parsed = parseTextMenu(menuText, name);
    return { items: parsed.sections.flatMap((s) => s.items), name, sourceType: "text_parsed" };
  }
  if (url?.startsWith("http")) {
    try {
      const extracted = await extractRestaurantMenu(url);
      return {
        items: extracted.sections.flatMap((s) => s.items),
        name: extracted.restaurantName || name,
        sourceType: extracted.sourceType,
      };
    } catch (err) {
      _logger.error(`[MenuAlchemy] Failed to extract from URL ${url}:`, err);
    }
  }
  return { items: [], name, sourceType: "website" };
}

/**
 * Whether a scraped web page may replace a stored menu: a bot check or an error
 * page can read as a few "dishes". At least two of the dishes that would be
 * saved, and half of them, need to show a price. Structured data and pasted text
 * always may.
 */
function mayReplaceStored({ items, sourceType }: MenuSource): boolean {
  if (sourceType !== "html_semantic") return items.length > 0;
  const saved = items.slice(0, MAX_MENU_ITEMS);
  const priced = saved.filter((item) => item.priceShown).length;
  return priced >= 2 && priced * 2 >= saved.length;
}

/** Shown when no menu can be read and none is stored. Never stored itself. */
const SAMPLE_ITEMS: RawExtractedMenuItem[] = [
  {
    name: "Chef's Signature Offering",
    category: "Mains",
    description: "Seasonal preparation crafted with fresh herbs, garlic, extra virgin olive oil, and sea salt.",
    price: "$24.00",
  },
  {
    name: "Harvest Hearth Salad",
    category: "Antipasti",
    description: "Wild baby greens, shaved fennel, citrus vinaigrette, and toasted pumpkin seeds.",
    price: "$14.00",
  },
  {
    name: "Slow-Braised Comfort Bowl",
    category: "Bowls",
    description: "Slow-simmered savory dashi with roasted mushrooms, scallions, and tender greens.",
    price: "$20.00",
  },
];

/** Runs the alchemy engine over what was read. */
function buildMenu(restaurantId: string, source: MenuSource, url: string | undefined): AlchemizedRestaurantMenu {
  const name = clip(source.name, MAX_NAME_LENGTH);
  return {
    restaurantId,
    restaurantName: name,
    sourceUrl: url ?? null,
    sourceType: source.sourceType,
    ...alchemizeRawItems(source.items, name),
  };
}

/** The menu the source reads as; the sample, marked unread, when it has no dishes. */
function menuFromSource(restaurantId: string, source: MenuSource, url: string | undefined): AlchemizedRestaurantMenu {
  if (source.items.length > 0) return buildMenu(restaurantId, source, url);
  const sample = { ...source, items: SAMPLE_ITEMS, sourceType: SAMPLE_SOURCE };
  return { ...buildMenu(restaurantId, sample, url), extractionFailed: true };
}

/**
 * A restaurant's menu for a viewer: the stored one, or else what its web address
 * reads as now, with `stored` saying which. Nothing is written.
 */
export async function viewRestaurantMenu({
  restaurantId,
  url,
}: {
  restaurantId: string;
  url?: string;
}): Promise<{ menu: AlchemizedRestaurantMenu; stored: boolean }> {
  const saved = await readStoredMenu(restaurantId, undefined);
  if (saved) return { menu: saved, stored: true };
  const source = await readMenuSource(url ? { url } : {});
  return { menu: menuFromSource(restaurantId, source, url), stored: false };
}

/**
 * The write path: the stored menu unless `forceRefresh`, or else one read from
 * the URL or text, which is then stored.
 *
 * A menu is stored only when dishes were actually read, so a page that cannot
 * be fetched or parsed never replaces the restaurant's menu; see
 * {@link mayReplaceStored} for what can. A curated menu is written only with
 * `mayReplaceCurated`; a replacement the database refuses throws.
 */
export async function getOrAlchemizeRestaurantMenu(options: {
  restaurantId: string;
  restaurantName?: string;
  url?: string;
  menuText?: string;
  forceRefresh?: boolean;
  /** Set only for an admin's submission that may replace a curated menu. */
  mayReplaceCurated?: boolean;
}): Promise<AlchemizedRestaurantMenu> {
  const { restaurantId, restaurantName, url, forceRefresh, mayReplaceCurated = false } = options;

  // 1. Check database cache
  if (!forceRefresh) {
    const cached = await readStoredMenu(restaurantId, restaurantName);
    if (cached) return cached;
  }

  // 2. Fetch or parse menu items
  const source = await readMenuSource(options);
  const replaces = mayReplaceStored(source);
  if (!replaces && forceRefresh) {
    // Without a refresh the cache was already checked above.
    const stored = await readStoredMenu(restaurantId, restaurantName);
    if (stored) return { ...stored, extractionFailed: true };
  }

  // 3. Run Alchemy Engine, then 4. persist to PostgreSQL what was read
  const menu = menuFromSource(restaurantId, source, url);
  if (source.items.length === 0) return menu;
  return persistMenu(menu, replaces && forceRefresh === true, mayReplaceCurated);
}
