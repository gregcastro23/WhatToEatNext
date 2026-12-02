/**
 * Static token sets, fraction glyphs, irregular plurals, and transformable
 * head-noun guards used by `ingredientLineParser` and `ingredientResolution`.
 */

export const UNICODE_FRACTIONS: Readonly<Record<string, string>> = {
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

export const UNIT_WORDS = new Set([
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

/** Preparation/qualifier words that carry no botanical or culinary identity on their own. */
export const PREP_WORDS = new Set([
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
 * Botanical part/cut tails that map to the parent whole ingredient when no
 * dedicated compound card exists (excluded for `TRANSFORMATIVE_HEADS`).
 */
export const BOTANICAL_PART_TAILS = new Set([
  "juice", "zest", "peel", "rind", "thread", "pod", "floret", "sprig",
  "stalk", "rib", "clove", "bulb", "leaf", "wedge", "segment", "fillet", "filet",
]);

/**
 * Transformative heads where dropping the head noun changes food category
 * ("pork stock" -> never raw "Pork"; "corn syrup" -> never "corn").
 */
export const TRANSFORMATIVE_HEADS = new Set([
  "stock", "broth", "syrup", "noodle", "pasta", "flour", "vinegar",
  "milk", "cream", "butter", "oil", "wine", "liqueur",
]);

/** Stock-base modifier nouns for shared-head stock/broth fallback disambiguation. */
export const STOCK_BASE_MODIFIERS = new Set([
  "pork", "veal", "lamb", "duck", "turkey", "shrimp",
  "prawn", "seafood", "anchovy", "kelp", "mushroom",
]);

/** Words that introduce a trailing preparation/purpose clause. */
export const POST_MODIFIER_WORDS = new Set(["for", "with", "in", "to", "as", "plus"]);

/** Common irregular plurals handled explicitly by `singularizeWord`. */
export const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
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
