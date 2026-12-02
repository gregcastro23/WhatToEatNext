// src/utils/ingredientResolution.ts
//
// Shared free-text → catalog ingredient parser & resolver.
//
// Handles messy real-world recipe lines and user inputs:
//  - Unicode & ASCII quantities, ranges, parenthetical weights ("1 ½ cups",
//    "1 (14-oz) can", "2-3 tablespoons", "-4 cloves")
//  - Post-comma preparation clauses ("garlic, finely minced", "butter, at room temperature")
//  - Shared-head alternatives ("beef or chicken broth" → beef broth;
//    "pork or chicken stock" → chicken stock when pork stock is uncarded, never raw Pork)
//  - Botanical part words & cuts ("lemon juice" → Lemon, "orange zest" → Orange,
//    "saffron threads" → Saffron, "chicken thighs" → Chicken, "pork belly" → Pork)
//  - Diacritics, hyphens, underscores, irregular plurals, and regional culinary aliases.

import { unifiedIngredients } from "@/data/unified/ingredients";
import type { UnifiedIngredient } from "@/data/unified/unifiedTypes";

const UNICODE_FRACTIONS: Readonly<Record<string, string>> = {
  "½": " 1/2 ",
  "⅓": " 1/3 ",
  "⅔": " 2/3 ",
  "¼": " 1/4 ",
  "¾": " 3/4 ",
  "⅕": " 1/5 ",
  "⅖": " 2/5 ",
  "⅗": " 3/5 ",
  "⅘": " 4/5 ",
  "⅙": " 1/6 ",
  "⅚": " 5/6 ",
  "⅛": " 1/8 ",
  "⅜": " 3/8 ",
  "⅝": " 5/8 ",
  "⅞": " 7/8 ",
};

const UNIT_WORDS = new Set([
  "tablespoon", "tablespoons", "tbsp", "tbs", "tb",
  "teaspoon", "teaspoons", "tsp", "ts",
  "cup", "cups",
  "gram", "grams", "g", "kg", "kilogram", "kilograms", "mg",
  "oz", "ounce", "ounces", "fl",
  "lb", "lbs", "pound", "pounds",
  "ml", "milliliter", "milliliters", "l", "liter", "liters",
  "quart", "quarts", "qt", "pint", "pints", "pt", "gallon", "gallons",
  "clove", "cloves", "piece", "pieces", "slice", "slices",
  "pinch", "pinches", "dash", "dashes", "drop", "drops", "splash", "splashes",
  "sprig", "sprigs", "stalk", "stalks", "rib", "ribs",
  "bunch", "bunches", "head", "heads", "ear", "ears", "bulb", "bulbs",
  "can", "cans", "jar", "jars", "bottle", "bottles", "tin", "tins",
  "package", "packages", "pkg", "packet", "packets", "envelope", "envelopes",
  "stick", "sticks", "sheet", "sheets", "link", "links", "strip", "strips",
  "handful", "handfuls", "container", "containers", "box", "boxes",
]);

/** Preparation/qualifier words that carry no botanical/culinary identity on their own. */
const PREP_WORDS = new Set([
  "pinch", "dash", "large", "small", "medium", "jumbo", "baby", "mini",
  "fresh", "freshly", "dried", "dry", "ground", "minced", "chopped", "diced",
  "sliced", "grated", "shredded", "melted", "toasted", "roasted", "smoked",
  "warm", "boiling", "lukewarm", "tepid", "cold", "chilled", "iced", "hot",
  "room", "temperature", "ripe", "unripe", "overripe", "raw", "cooked",
  "boiled", "poached", "fried", "scrambled", "baked", "grilled", "braised",
  "sauteed", "seared", "charred", "blistered", "broiled", "simmered",
  "whole", "blanched", "peeled", "unpeeled", "crushed", "smashed", "bruised",
  "extra", "virgin", "of", "a", "an", "the",
  "finely", "roughly", "coarsely", "thinly", "thickly", "thick", "thin",
  "light", "lightly", "dark", "plain", "pure", "organic", "natural", "grade",
  "free", "range", "pasture", "raised", "wild", "caught",
  "boneless", "skinless", "bone", "skin", "on",
  "unsalted", "salted", "low", "reduced", "sodium",
  "unsweetened", "sweetened", "granulated", "superfine", "caster",
  "unbleached", "bleached", "sifted", "flaky", "fine", "coarse",
  "packed", "loosely", "firmly", "heaping", "scant", "generous", "level",
  "softened", "beaten", "whisked", "cubed", "halved", "quartered",
  "seeded", "deseeded", "seedless", "stemmed", "trimmed", "cored", "pitted",
  "hulled", "shelled", "shucked", "deveined", "cleaned", "scrubbed",
  "rinsed", "drained", "squeezed", "juiced", "zested", "crumbled", "mashed",
  "thawed", "frozen", "canned", "bottled", "jarred", "filtered", "steamed",
  "julienned", "chiffonade", "torn", "cracked", "split", "divided",
  "optional", "plus", "more", "serving", "dusting", "greasing", "frying",
  "garnish", "to", "taste", "and",
]);

/**
 * Botanical part or form tails that name the parent whole ingredient when no
 * dedicated compound card exists ("lemon juice" → Lemon, "orange zest" → Orange).
 * Excluded for true structural derived products ("corn syrup", "egg noodles").
 */
const BOTANICAL_PART_TAILS = new Set([
  "juice",
  "zest",
  "peel",
  "rind",
  "thread",
  "pod",
  "floret",
  "sprig",
  "stalk",
  "rib",
  "clove",
  "bulb",
  "leaf",
  "wedge",
  "segment",
  "fillet",
  "filet",
]);

/**
 * Transformative heads where dropping the head noun would change food category
 * ("pork stock" must never fall back to raw "Pork" meat; "corn syrup" must
 * never fall back to "corn"; "egg noodles" must never fall back to "egg").
 */
const TRANSFORMATIVE_HEADS = new Set([
  "stock",
  "broth",
  "syrup",
  "noodle",
  "pasta",
  "flour",
  "vinegar",
  "milk",
  "cream",
  "butter",
  "oil",
  "wine",
  "liqueur",
]);

/** Curated aliases mapping common culinary spellings, cuts, and preparations to catalog names. */
const CULINARY_ALIASES: Readonly<Record<string, string>> = {
  // Plant proteins
  "crumbled tempeh": "tempeh",
  "smoked tempeh": "tempeh",
  "marinated tofu": "firm tofu",
  "soft tofu": "silken tofu",
  "pressed tofu": "firm tofu",

  // Sugars & sweeteners
  "powdered sugar": "white sugar",
  "confectioners sugar": "white sugar",
  "confectioner s sugar": "white sugar",
  "icing sugar": "white sugar",
  "caster sugar": "white sugar",
  "superfine sugar": "white sugar",
  "cane sugar": "sugar",
  "turbinado sugar": "brown sugar",
  "demerara sugar": "brown sugar",
  "muscovado sugar": "brown sugar",
  "light brown sugar": "brown sugar",
  "dark brown sugar": "brown sugar",
  "coconut sugar": "palm sugar",
  "jaggery": "palm sugar",
  "piloncillo": "palm sugar",
  "panela": "palm sugar",

  // Condiments, vinegars & pastes
  "dijon mustard": "mustard",
  "whole grain mustard": "mustard",
  "yellow mustard": "mustard",
  "english mustard": "mustard",
  "brown rice vinegar": "rice vinegar",
  "seasoned rice vinegar": "rice vinegar",
  "unseasoned rice vinegar": "rice vinegar",
  "apple cider": "apple",
  "umeboshi paste": "umeboshi",
  "tamarind paste": "tamarind",
  "tamarind concentrate": "tamarind",
  "tamarind pulp": "tamarind",
  "ginger garlic paste": "ginger",
  "garlic paste": "garlic",
  "ginger paste": "ginger",
  "garlic powder": "garlic",
  "granulated garlic": "garlic",
  "onion powder": "onion",
  "turmeric powder": "turmeric",
  "cumin powder": "cumin",
  "coriander powder": "coriander",
  "cardamom powder": "cardamom",
  "cinnamon stick": "cinnamon",
  "cinnamon sticks": "cinnamon",

  // Flours, grains & breadcrumbs
  "all purpose flour": "All-Purpose Flour",
  "unbleached all purpose flour": "All-Purpose Flour",
  "unbleached white flour": "All-Purpose Flour",
  "unbleached white all purpose flour": "All-Purpose Flour",
  "white flour": "All-Purpose Flour",
  "plain flour": "All-Purpose Flour",
  "bread flour": "flour",
  "whole wheat bread flour": "flour",
  "whole wheat pastry flour": "flour",
  "whole wheat flour": "flour",
  "cake flour": "flour",
  "pastry flour": "flour",
  "self rising flour": "flour",
  "oat flour": "Oats",
  "almond flour": "almonds",
  "almond meal": "almonds",
  "chickpea flour": "Chickpeas (Garbanzo Beans)",
  "besan": "Chickpeas (Garbanzo Beans)",
  "gram flour": "Chickpeas (Garbanzo Beans)",
  "panko breadcrumbs": "panko",
  "dry breadcrumbs": "breadcrumbs",

  // Produce varieties
  "white onion": "Onion",
  "sweet onion": "Onion",
  "vidalia onion": "Onion",
  "spanish onion": "Onion",
  "spring onion": "green onions",
  "spring onions": "green onions",
  "scallions": "Scallion",
  "shiitake mushrooms": "mushrooms",
  "shiitake mushroom": "mushrooms",
  "dried shiitake mushrooms": "mushrooms",
  "portobello mushrooms": "mushrooms",
  "button mushrooms": "mushrooms",
  "white mushrooms": "mushrooms",
  "oyster mushrooms": "mushrooms",
  "king oyster mushrooms": "mushrooms",
  "enoki mushrooms": "mushrooms",
  "porcini mushrooms": "mushrooms",
  "dried porcini mushrooms": "mushrooms",
  "plum tomatoes": "tomato",
  "plum tomato": "tomato",
  "roma tomatoes": "tomato",
  "roma tomato": "tomato",
  "san marzano tomatoes": "tomato",
  "grape tomatoes": "tomato",
  "beefsteak tomatoes": "tomato",
  "heirloom tomatoes": "tomato",
  "canned tomatoes": "tomato",
  "crushed tomatoes": "tomato",
  "diced tomatoes": "tomato",
  "whole peeled tomatoes": "tomato",
  "sun dried tomatoes": "tomato",
  "red bell pepper": "bell pepper",
  "yellow bell pepper": "bell pepper",
  "orange bell pepper": "bell pepper",
  "green bell pepper": "bell pepper",
  "english cucumber": "cucumber",
  "persian cucumber": "cucumber",
  "persian cucumbers": "cucumber",
  "yukon gold potatoes": "potato",
  "yukon gold potato": "potato",
  "red potatoes": "potato",
  "fingerling potatoes": "potato",
  "baby potatoes": "potato",
  "hass avocado": "Avocado",
  "avocados": "Avocado",

  // Legumes
  "red lentils": "Lentils",
  "green lentils": "Lentils",
  "brown lentils": "Lentils",
  "black lentils": "Lentils",
  "french lentils": "Lentils",
  "puy lentils": "Lentils",
  "yellow lentils": "Lentils",
  "garbanzo beans": "Chickpeas (Garbanzo Beans)",
  "chickpeas": "Chickpeas (Garbanzo Beans)",

  // Meat, poultry & seafood cuts whose USDA macro density matches the generic card
  "pork loin": "Pork",
  "pork chops": "Pork",
  "pork tenderloin": "Pork",
  "chicken breast": "Chicken",
  "chicken breasts": "Chicken",
  "ground beef": "Beef",
  "leg of lamb": "Lamb",
  "salmon fillet": "Salmon",
  "salmon fillets": "Salmon",
  "smoked salmon": "Salmon",
  "prawns": "Shrimp",
  "prawn": "Shrimp",

  // Regional & UK/Commonwealth synonyms
  "aubergine": "eggplant",
  "brinjal": "eggplant",
  "courgette": "zucchini",
  "rocket": "arugula",
  "coriander leaves": "cilantro",
  "fresh coriander": "cilantro",
  "beetroot": "Beet",
  "cornflour": "cornstarch",
  "double cream": "Heavy Cream",
  "single cream": "Heavy Cream",
  "whipping cream": "heavy whipping cream",
  "natural yogurt": "Yogurt",
  "plain yogurt": "Yogurt",
  "bicarbonate of soda": "baking soda",
  "spring greens": "collard greens",
  "ice water": "Water",
  "cold water": "Water",
  "warm water": "Water",
  "hot water": "Water",
  "boiling water": "Water",
  "red chili powder": "chili powder",
  "kashmiri chili powder": "chili powder",
  "sweet paprika": "paprika",
  "hot paprika": "paprika",
  "hungarian paprika": "paprika",
  "vanilla bean": "vanilla",
  "vanilla beans": "vanilla",
  "vanilla pod": "vanilla",
  "black sesame seeds": "sesame seeds",
  "white sesame seeds": "sesame seeds",
  "toasted sesame seeds": "sesame seeds",
  "tomato puree": "tomato sauce",
  "passata": "tomato sauce",
  "green cabbage": "cabbage",
  "red cabbage": "cabbage",
  "purple cabbage": "cabbage",
  "savoy cabbage": "cabbage",
  "long grain white rice": "White Rice",
  "long grain rice": "White Rice",
  "steamed japanese rice": "sushi rice",
  "japanese short grain rice": "sushi rice",
  "buckwheat flour": "Buckwheat",
  "sorghum flour": "flour",
  "spelt flour": "Spelt Berries",
  "rye flour": "Rye Berries",
  "anchovy kelp stock": "dashi",
  "kelp stock": "kombu",
  "makrut lime leaves": "Lime",
  "kaffir lime leaves": "Lime",
  "yellow pepper": "bell pepper",
  "red pepper": "bell pepper",
  "full fat coconut milk": "coconut milk",
  "light coconut milk": "coconut milk",
  "sweetened condensed milk": "Evaporated Milk",
};

/**
 * Cross-cut meat/poultry fallbacks whose fat/calorie density differs materially
 * from the generic catalog cut (e.g. pork belly 53% fat vs roasted loin 14.7% fat).
 * Opted into by search/pantry callers (`allowCutFallback: true`) and omitted from
 * default nutrition aggregation so recipe totals never publish misleading calories.
 */
const CULINARY_CUT_FALLBACK_ALIASES: Record<string, string> = {
  "pork belly": "Pork",
  "pork shoulder": "Pork",
  "pork butt": "Pork",
  "pork ribs": "Pork",
  "ground pork": "Pork",
  "chicken thighs": "Chicken",
  "chicken thigh": "Chicken",
  "chicken wings": "Chicken",
  "chicken drumsticks": "Chicken",
  "chicken legs": "Chicken",
  "ground chicken": "Chicken",
  "rotisserie chicken": "Chicken",
  "beef chuck": "Beef",
  "beef brisket": "Beef",
  "beef short ribs": "Beef",
  "beef sirloin": "Beef",
  "beef tenderloin": "Beef",
  "beef shank": "Beef",
  "ribeye steak": "Beef",
  "sirloin steak": "Beef",
  "skirt steak": "Beef",
  "stewing beef": "Beef",
  "oxtail": "Beef",
  "lamb shanks": "Lamb",
  "lamb shank": "Lamb",
  "ground lamb": "Lamb",
};

/** Common irregular plurals worth handling explicitly. */
const IRREGULAR_PLURALS: Record<string, string> = {
  leaves: "leaf",
  loaves: "loaf",
  halves: "half",
  calves: "calf",
  knives: "knife",
  potatoes: "potato",
  tomatoes: "tomato",
  anchovies: "anchovy",
  radishes: "radish",
  peaches: "peach",
  berries: "berry",
  cherries: "cherry",
  chilies: "chili",
  chiles: "chili",
  fungi: "fungus",
};

export interface ParsedIngredientLine {
  raw: string;
  quantity: string | null;
  unit: string | null;
  item: string;
  parentheticals: string[];
  prepNotes: string[];
  alternatives: string[];
}

function expandUnicodeFractions(input: string): string {
  let out = input;
  for (const [glyph, replacement] of Object.entries(UNICODE_FRACTIONS)) {
    if (out.includes(glyph)) {
      out = out.split(glyph).join(replacement);
    }
  }
  return out;
}

export function normName(s: string): string {
  return expandUnicodeFractions(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/_/g, " ")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const LEADING_QTY_UNIT_RE =
  /^\s*[-•*]?\s*((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?)\s*(?:\([^)]*\)\s*)?([a-zA-Z]+)?\b/i;

/** Strip a leading quantity + optional parenthetical size + optional unit ("1 (14 oz) can ...", "1-2 tbsp ..."). */
export function stripLeadingQuantity(s: string): string {
  const expanded = expandUnicodeFractions(s).trim();
  // Handle leading unit-only forms like "pinch of ..." or "juice of 1 lemon"
  const match = expanded.match(LEADING_QTY_UNIT_RE);
  if (!match) return expanded;

  const [fullMatch] = match;
  const maybeUnit = match[2]?.toLowerCase();
  if (maybeUnit && UNIT_WORDS.has(maybeUnit)) {
    return expanded.slice(fullMatch.length).replace(/^\s*of\b\s*/i, " ").trim();
  }
  // Bare leading number without a recognized unit ("2 jalapeños", "1/2 onion")
  const qtyOnly = expanded.match(
    /^\s*[-•*]?\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?\s*(?:\([^)]*\)\s*)?/i,
  );
  if (qtyOnly) {
    return expanded.slice(qtyOnly[0].length).replace(/^\s*of\b\s*/i, " ").trim();
  }
  return expanded;
}

/**
 * Parse a raw recipe ingredient line into structured quantity, unit, core item,
 * parenthetical glosses, post-comma preparation notes, and `or` alternatives.
 */
export function parseIngredientLine(raw: string): ParsedIngredientLine {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return {
      raw: "",
      quantity: null,
      unit: null,
      item: "",
      parentheticals: [],
      prepNotes: [],
      alternatives: [],
    };
  }

  const expanded = expandUnicodeFractions(trimmed);
  const parentheticals: string[] = [];
  expanded.replace(/\(([^)]+)\)/g, (_, inner: string) => {
    const cleanInner = inner.trim();
    if (cleanInner) parentheticals.push(cleanInner);
    return "";
  });

  const withoutParens = expanded.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

  let quantity: string | null = null;
  let unit: string | null = null;
  let body = withoutParens;

  const match = withoutParens.match(LEADING_QTY_UNIT_RE);
  if (match) {
    quantity = match[1]?.trim() ?? null;
    const candidateUnit = match[2]?.toLowerCase() ?? null;
    if (candidateUnit && UNIT_WORDS.has(candidateUnit)) {
      unit = candidateUnit;
      body = withoutParens.slice(match[0].length).replace(/^\s*of\b\s*/i, "").trim();
    } else {
      const qtyPrefix = withoutParens.match(
        /^\s*[-•*]?\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?\s*/i,
      );
      if (qtyPrefix) {
        body = withoutParens.slice(qtyPrefix[0].length).replace(/^\s*of\b\s*/i, "").trim();
      }
    }
  }

  // Separate post-comma preparation notes ONLY when the clause before the comma
  // already names an ingredient (so "boneless, skinless chicken thighs" stays intact!)
  const prepNotes: string[] = [];
  if (body.includes(",") && !/,\s*or\b/i.test(body)) {
    const [head = "", ...rest] = body.split(",");
    const headWords = normName(head)
      .split(" ")
      .filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w) && !UNIT_WORDS.has(w));
    if (head.trim() && headWords.length > 0) {
      body = head.trim();
      for (const r of rest) {
        if (r.trim()) prepNotes.push(r.trim());
      }
    }
  }

  const alternatives = body
    .split(/\s+or\s+/i)
    .map((part) => stripLeadingQuantity(part).trim())
    .filter(Boolean);

  return {
    raw: trimmed,
    quantity,
    unit,
    item: body,
    parentheticals,
    prepNotes,
    alternatives,
  };
}

export function singularizeWord(w: string): string {
  const irregular = IRREGULAR_PLURALS[w];
  if (irregular) return irregular;
  if (w.length <= 3) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ves")) return `${w.slice(0, -3)}f`;
  if (w.endsWith("oes")) return w.slice(0, -2);
  if (/(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Words that open a post-modifier ("oil for frying", "pepper to taste"). */
const POST_MODIFIER_WORDS = new Set(["for", "with", "in", "to", "as", "plus"]);

function stripPostModifiers(words: string[]): string[] {
  const cut = words.findIndex((w, idx) => idx > 0 && POST_MODIFIER_WORDS.has(w));
  return cut === -1 ? words : words.slice(0, cut);
}

/** Produce the cleaned core noun-phrase tokens for a free-text ingredient name. */
function coreTokens(name: string): string[] {
  const outsideParens = name.replace(/\([^)]*\)/g, " ").trim();
  const source = outsideParens || name;
  // Drop post-comma prep instructions ("garlic, minced" -> "garlic") ONLY when
  // the pre-comma segment actually contains a non-modifier food word
  // (preserving "boneless, skinless chicken thighs"!).
  let targetSource = source;
  if (source.includes(",") && !/,\s*or\b/i.test(source)) {
    const firstClause = source.split(",")[0] ?? source;
    const firstFoodWords = normName(stripLeadingQuantity(firstClause))
      .split(" ")
      .filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w) && !UNIT_WORDS.has(w));
    if (firstFoodWords.length > 0) {
      targetSource = firstClause;
    }
  }

  let base = normName(stripLeadingQuantity(targetSource));
  base = (base.split(/\b(?:or)\b/)[0] ?? base).trim();
  const rawWords = stripPostModifiers(base.split(" ").filter(Boolean));
  const nonPrep = rawWords.filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w));
  const nonUnit = nonPrep.filter((w) => !UNIT_WORDS.has(w));
  const kept = nonUnit.length > 0 ? nonUnit : nonPrep;

  return kept.map(singularizeWord);
}

/**
 * Shared-head alternative readings for `"X or Y <head>"`:
 *  1. First distributes the shared tail of `Y` onto `X` ("beef or chicken broth" → "beef broth").
 *  2. If `X` has food tokens and `"<X> <head>"` is uncarded (e.g. "pork or chicken stock"
 *     or "mushroom or vegetable stock"), also offers `Y` with its head ("chicken stock",
 *     "vegetable stock") so we resolve to a real stock card instead of raw Pork meat!
 *  3. Never shrinks a qualifier-only first option ("light or dark corn syrup",
 *     "fresh or dried egg noodles") to a bare head noun ("syrup", "noodles").
 */
interface SharedHeadAnalysis {
  readings: string[];
  hasTransformativeSharedHead: boolean;
}

const STOCK_BASE_MODIFIERS = new Set([
  "pork",
  "veal",
  "lamb",
  "duck",
  "turkey",
  "shrimp",
  "prawn",
  "seafood",
  "anchovy",
  "kelp",
  "mushroom",
]);

function analyzeSharedHead(name: string): SharedHeadAnalysis {
  const cleaned = normName(stripLeadingQuantity(name.replace(/\([^)]*\)/g, " ")));
  const [first = "", next] = cleaned.split(/\bor\b/);
  if (next === undefined || /^\s*\d/.test(next)) {
    return { readings: [], hasTransformativeSharedHead: false };
  }
  const words = next.trim().split(" ");
  const phrase = stripPostModifiers(words);
  const head = phrase[phrase.length - 1];
  const phraseCore = coreTokens(phrase.join(" "));
  const firstTokens = coreTokens(first);

  // When first option was purely qualifier/size words ("large or jumbo shrimp",
  // "light or dark corn syrup"), `phrase` holds the head noun(s).
  if (firstTokens.length === 0) {
    if (!head || phraseCore.length === 0 || phrase.length < 2) {
      return { readings: [], hasTransformativeSharedHead: false };
    }
    const singHead = singularizeWord(head);
    return {
      readings: [`${first} ${phrase.slice(1).join(" ")}`, phrase.slice(1).join(" ")],
      hasTransformativeSharedHead: TRANSFORMATIVE_HEADS.has(singHead) && phraseCore.length >= 2,
    };
  }

  if (!head || phraseCore.length < 2) {
    return { readings: [], hasTransformativeSharedHead: false };
  }
  const singHead = singularizeWord(head);
  if (firstTokens.includes(singHead)) {
    return { readings: [], hasTransformativeSharedHead: false };
  }

  const readings: string[] = [];
  for (let start = 1; start < phrase.length; start++) {
    readings.push(`${first} ${phrase.slice(start).join(" ")}`);
  }

  // Only when `first` is a stock-base protein/fungi ("pork or chicken stock",
  // "mushroom or vegetable stock") and `<first> stock` is uncarded, prefer
  // `<second> stock` over collapsing to raw meat/mushrooms.
  const [firstToken] = firstTokens;
  if (
    (singHead === "stock" || singHead === "broth") &&
    firstTokens.length === 1 &&
    firstToken &&
    STOCK_BASE_MODIFIERS.has(firstToken)
  ) {
    readings.push(phrase.join(" "));
  }

  return { readings, hasTransformativeSharedHead: false };
}

interface TokenEntry {
  tokens: Set<string>;
  count: number;
  ingredient: UnifiedIngredient;
}

export interface ResolveIngredientOptions {
  /**
   * When true, cross-cut meat aliases whose fat density differs materially from
   * the generic catalog cut (e.g. "pork belly", "beef brisket", "chicken thighs")
   * fall back to the parent protein card ("Pork", "Beef", "Chicken"). Keep false
   * for calorie/macro aggregation so partial cut totals stay conservative.
   */
  allowCutFallback?: boolean;
}

let exactIndex: Map<string, UnifiedIngredient> | null = null;
let cutFallbackIndex: Map<string, UnifiedIngredient> | null = null;
let tokenIndex: TokenEntry[] | null = null;

function registerAliasMap(
  aliasMap: Record<string, string>,
  targetMap: Map<string, UnifiedIngredient>,
  canonicalMap: Map<string, UnifiedIngredient>,
): void {
  for (const [alias, targetName] of Object.entries(aliasMap)) {
    const normTarget = normName(targetName);
    const targetIng =
      unifiedIngredients[targetName] ??
      canonicalMap.get(normTarget) ??
      canonicalMap.get(normTarget.split(" ").map(singularizeWord).join(" "));
    if (!targetIng) continue;
    const normAlias = normName(alias);
    if (!targetMap.has(normAlias)) targetMap.set(normAlias, targetIng);
    const singAlias = normAlias.split(" ").map(singularizeWord).join(" ");
    if (!targetMap.has(singAlias)) targetMap.set(singAlias, targetIng);
  }
}

function buildIndex(): void {
  exactIndex = new Map();
  cutFallbackIndex = new Map();
  tokenIndex = [];
  for (const ingredient of Object.values(unifiedIngredients)) {
    const name = ingredient?.name;
    if (typeof name !== "string" || !name) continue;
    const norm = normName(name);
    if (!exactIndex.has(norm)) exactIndex.set(norm, ingredient);
    const singular = norm.split(" ").map(singularizeWord).join(" ");
    if (!exactIndex.has(singular)) exactIndex.set(singular, ingredient);
    const tokens = new Set(coreTokens(name));
    if (tokens.size > 0) {
      tokenIndex.push({ tokens, count: tokens.size, ingredient });
    }
  }
  // Second pass: authored aliases on catalog records
  for (const ingredient of Object.values(unifiedIngredients)) {
    const aliases = "aliases" in ingredient ? ingredient.aliases : undefined;
    if (!Array.isArray(aliases)) continue;
    for (const alias of aliases) {
      if (typeof alias !== "string" || !alias) continue;
      const norm = normName(alias);
      if (!exactIndex.has(norm)) exactIndex.set(norm, ingredient);
      const singular = norm.split(" ").map(singularizeWord).join(" ");
      if (!exactIndex.has(singular)) exactIndex.set(singular, ingredient);
      const tokens = new Set(coreTokens(alias));
      if (tokens.size > 0) {
        tokenIndex.push({ tokens, count: tokens.size, ingredient });
      }
    }
  }
  // Third pass: curated culinary aliases & opt-in cross-cut fallbacks
  registerAliasMap(CULINARY_ALIASES, exactIndex, exactIndex);
  registerAliasMap(CULINARY_CUT_FALLBACK_ALIASES, cutFallbackIndex, exactIndex);

  tokenIndex.sort((a, b) =>
    a.count !== b.count
      ? a.count - b.count
      : a.ingredient.name.localeCompare(b.ingredient.name),
  );
}

/** Cleaned-exact match, then botanical-part stripping ("lemon juice" -> "lemon"), then token-subset. */
function resolveTokens(
  tokens: string[],
  idx: Map<string, UnifiedIngredient>,
  entries: TokenEntry[],
  cutIdx?: Map<string, UnifiedIngredient>,
): UnifiedIngredient | undefined {
  if (tokens.length === 0) return undefined;
  const joined = tokens.join(" ");
  const cleanedHit = idx.get(joined) ?? cutIdx?.get(joined);
  if (cleanedHit) return cleanedHit;

  const query = new Set(tokens);
  for (const entry of entries) {
    let all = true;
    for (const t of query) {
      if (!entry.tokens.has(t)) {
        all = false;
        break;
      }
    }
    if (all) return entry.ingredient;
  }

  // Botanical part fallback: "lemon juice" -> ["lemon", "juice"] -> drop trailing "juice" -> "lemon"
  // (Never fires on transformative heads like "corn syrup" or "egg noodles")
  if (tokens.length >= 2) {
    const tail = tokens[tokens.length - 1];
    if (tail && BOTANICAL_PART_TAILS.has(tail) && !TRANSFORMATIVE_HEADS.has(tail)) {
      const stemTokens = tokens.slice(0, -1);
      const stemHit = resolveTokens(stemTokens, idx, entries, cutIdx);
      if (stemHit) return stemHit;
    }
    // Leading part-word form: "juice of 2 lemons" -> ["juice", "lemon"] -> drop leading "juice"
    const [lead] = tokens;
    if (lead && BOTANICAL_PART_TAILS.has(lead)) {
      const restTokens = tokens.slice(1);
      const restHit = resolveTokens(restTokens, idx, entries, cutIdx);
      if (restHit) return restHit;
    }
  }

  return undefined;
}

function ensureIndexes(): {
  idx: Map<string, UnifiedIngredient>;
  cutMap: Map<string, UnifiedIngredient>;
  entries: TokenEntry[];
} {
  if (!exactIndex || !tokenIndex || !cutFallbackIndex) buildIndex();
  return {
    idx: exactIndex ?? new Map<string, UnifiedIngredient>(),
    cutMap: cutFallbackIndex ?? new Map<string, UnifiedIngredient>(),
    entries: tokenIndex ?? [],
  };
}

/**
 * Resolve a free-text ingredient name or full recipe line to a catalog ingredient.
 * Exact-normalized matches always win first; conservative fallbacks handle
 * quantities, units, prep clauses, shared-head alternatives, cuts, and botanical parts.
 */
export function resolveIngredientByName(
  name: string | undefined | null,
  options?: ResolveIngredientOptions,
): UnifiedIngredient | undefined {
  if (!name || typeof name !== "string") return undefined;
  const { idx, cutMap, entries } = ensureIndexes();
  const cutIdx = options?.allowCutFallback ? cutMap : undefined;

  const rawNorm = normName(name);
  if (!rawNorm) return undefined;

  const rawAlias = CULINARY_ALIASES[rawNorm];
  const aliasedRaw = rawAlias ? normName(rawAlias) : rawNorm;
  const exact = idx.get(aliasedRaw) ?? idx.get(rawNorm) ?? cutIdx?.get(rawNorm);
  if (exact) return exact;

  // Check quantity-stripped & comma-stripped exact alias before tokenizing
  const strippedNorm = normName(
    stripLeadingQuantity(
      name.includes(",") && !/,\s*or\b/i.test(name)
        ? (name.split(",")[0] ?? name)
        : name,
    ),
  );
  if (strippedNorm && strippedNorm !== rawNorm) {
    const strippedDirect = idx.get(strippedNorm) ?? cutIdx?.get(strippedNorm);
    if (strippedDirect) return strippedDirect;
  }

  // Shared-head "X or Y <head>" resolution
  const shared = analyzeSharedHead(name);
  for (const reading of shared.readings) {
    const rNorm = normName(reading);
    const directReading = idx.get(rNorm) ?? cutIdx?.get(rNorm);
    if (directReading) return directReading;
    const hit = resolveTokens(coreTokens(reading), idx, entries, cutIdx);
    if (hit) return hit;
  }

  // If the phrase had a transformative shared head ("light or dark corn syrup",
  // "fresh or dried egg noodles") and none of the shared-head readings matched,
  // do NOT collapse to the bare modifier!
  if (shared.hasTransformativeSharedHead && shared.readings.length > 0) {
    return undefined;
  }

  const tokens = coreTokens(name);
  if (tokens.length > 0) {
    // Guard single-clause uncarded transformative compounds ("corn syrup", "egg noodles")
    // from matching unrelated rows via partial token overlap, while allowing exact/subset hits.
    const hit = resolveTokens(tokens, idx, entries, cutIdx);
    if (hit) return hit;
  }

  // Parenthetical gloss fallback: e.g. "mawa (khoya)" when outside didn't resolve
  const parenMatches = [...name.matchAll(/\(([^)]+)\)/g)];
  for (const pm of parenMatches) {
    const inner = pm[1]?.trim();
    if (inner && inner !== name) {
      const innerHit = resolveIngredientByName(inner, options);
      if (innerHit) return innerHit;
    }
  }

  // Compound lines ("sea salt and pepper to taste") resolve as their first item
  const [firstSegment] = name.split(/\s+and\s+/i);
  if (firstSegment?.trim() && firstSegment !== name) {
    return resolveIngredientByName(firstSegment, options);
  }

  return undefined;
}

/** Test-only hook: drop the memoized indexes so a fresh catalog is reindexed. */
export function __resetIngredientResolutionIndex(): void {
  exactIndex = null;
  cutFallbackIndex = null;
  tokenIndex = null;
}
