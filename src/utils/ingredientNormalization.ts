export const MATCH_STOPWORDS = new Set([
    "fresh",
    "dried",
    "dry",
    "ground",
    "minced",
    "chopped",
    "sliced",
    "diced",
    "whole",
    "boneless",
    "skinless",
    "large",
    "small",
    "medium",
    "extra",
    "virgin",
    "to",
    "taste",
    "for",
    "garnish",
    "optional",
    "organic",
    "ripe",
    "raw",
    "cooked",
    "warm",
    "cold",
    "split",
    "lightly",
    "toasted",
    "unsalted",
    "salted",
    "full",
    "fat",
    "juice",
    "oil",
    "sauce",
    "pepper",
    "powder",
]);

const UNICODE_FRACTION_MAP: Readonly<Record<string, string>> = {
    "½": " 1/2 ",
    "⅓": " 1/3 ",
    "⅔": " 2/3 ",
    "¼": " 1/4 ",
    "¾": " 3/4 ",
    "⅛": " 1/8 ",
    "⅜": " 3/8 ",
    "⅝": " 5/8 ",
    "⅞": " 7/8 ",
};

export function stripQuotes(text: string): string {
    return text.replace(/^["'`]|["'`]$/g, "");
}

export function normalize(text: string): string {
    let expanded = text;
    for (const [glyph, ascii] of Object.entries(UNICODE_FRACTION_MAP)) {
        if (expanded.includes(glyph)) expanded = expanded.split(glyph).join(ascii);
    }
    return expanded
        .toLowerCase()
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/_/g, " ")
        .replace(/[^\w\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export function singularize(token: string): string {
    if (token === "chilies" || token === "chiles") return "chili";
    if (token === "leaves") return "leaf";
    if (token === "loaves") return "loaf";
    if (token === "halves") return "half";
    if (token === "potatoes") return "potato";
    if (token === "tomatoes") return "tomato";
    if (token === "anchovies") return "anchovy";
    if (token === "radishes") return "radish";
    if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
    if (token.endsWith("oes") && token.length > 4) return token.slice(0, -2);
    if (/(ches|shes|xes|sses)$/.test(token) && token.length > 4) return token.slice(0, -2);
    if (token.endsWith("s") && token.length > 3 && !/(ss|us|is)$/.test(token)) return token.slice(0, -1);
    return token;
}

export function normalizedVariants(input: string, skipStopwordOnly = true): Set<string> {
    const out = new Set<string>();
    const raw = normalize(input);
    if (!raw) return out;

    // Manual canonical mappings
    const corrected = raw
        .replace(/\bgruye re\b/g, "gruyere")
        .replace(/\bgruy re\b/g, "gruyere")
        .replace(/\bcre me\b/g, "creme")
        .replace(/\bcr me\b/g, "creme")
        .replace(/\bpa tissie re\b/g, "patissiere")
        .replace(/\bp tissi re\b/g, "patissiere")
        .replace(/\bjalapen os\b/g, "jalapenos")
        .replace(/\bjalape os\b/g, "jalapenos")
        .replace(/\bnu o c\b/g, "nuoc")
        .replace(/\bn c\b/g, "nuoc")
        .replace(/\bma m\b/g, "mam")
        .replace(/\bthi t\b/g, "thit")
        .replace(/\bla u\b/g, "lau")
        .replace(/\bcha o\b/g, "chao")
        .replace(/\bch o\b/g, "chao")
        .replace(/\bpa te\b/g, "pate")
        .replace(/\bba nh mi\b/g, "banh mi")
        .replace(/\bb nh\b/g, "banh")
        .replace(/\bo p la\b/g, "op la")
        .replace(/\bm p la\b/g, "mi op la")
        .replace(/\bmi p la\b/g, "mi op la")
        .replace(/\bt u\b/g, "tau")
        .replace(/\bth i\b/g, "thai")
        .replace(/\bqua y\b/g, "quay")
        .replace(/\bqu y\b/g, "quay")
        .replace(/\bche ba ma u\b/g, "che ba mau")
        .replace(/\bch ba m u\b/g, "che ba mau")
        .replace(/\bch m\b/g, "cham")
        .replace(/\bm u\b/g, "mau")
        .replace(/\bta u\b/g, "tau")
        .replace(/\btha i\b/g, "thai")
        .replace(/foundation of th t kho t u/g, "thit kho tau")
        .replace(/foundation of thi t kho ta u/g, "thit kho tau")
        .replace(/foundation of l u th i/g, "lau thai")
        .replace(/foundation of la u tha i/g, "lau thai")
        .replace(/\bcha lu a\b/g, "cha lua")
        .replace(/\s+/g, " ")
        .trim();

    const addVariant = (v: string): void => {
        const trimmed = v.trim();
        if (!trimmed) return;
        // If skipStopwordOnly is true, don't emit a variant that is strictly a stopword
        // unless the original input itself was exactly that stopword (e.g. they explicitly requested "oil").
        if (skipStopwordOnly && MATCH_STOPWORDS.has(trimmed) && trimmed !== raw) {
            return;
        }
        out.add(trimmed);
    };

    addVariant(raw);
    if (corrected !== raw) addVariant(corrected);

    const noParens = raw.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
    addVariant(noParens);

    // Prefix stripping helpers
    const prefixReplacements = [
        /^foundation of\s+/,
        /^recipe\s+/,
        /^loosely packed\s+/,
        /^lightly toasted\s+/,
        /^sifted\s+/,
        /^freshly grated\s+/,
        /^freshly ground\s+/,
        /^small heads\s+/,
        /^bunch\s+/,
        /^leaves\s+/,
        /^toppings\s+/,
        /^crumbled\s+/,
        /^shelled\s+/,
        /^dried\s+/,
        /^fresh\s+/,
        /^warm\s+/,
        /^cold\s+/,
        /^caramel sauce\s+/,
        /^partially blind baked 9 inch crust\s*/,
        /^blind baked 9 inch tart shell\s*/,
        /^partially blind baked\s+/,
        /^blind baked\s+/,
        /^loaf french or italian\s+/,
        /^loaf\s+/,
        /^container\s+/,
    ];

    for (const base of [raw, corrected, noParens]) {
        for (const re of prefixReplacements) {
            if (re.test(base)) {
                addVariant(base.replace(re, "").trim());
            }
        }
    }

    // Embedded quantity + unit prefix stripping (e.g. "6 cups stock" -> "stock", "1 1 2 cups whole wheat bread crumbs" -> "whole wheat bread crumbs", "2 pounds kabocha squash" -> "kabocha squash")
    const qtyRegex = /^(?:\d+[\s\d/]*\s*(?:cups?|pounds?|lbs?|ounces?|oz|tablespoons?|tbsp|teaspoons?|tsp|heads?|bunch|leaves|toppings|pieces?|cloves?|slices?|cans?|bottles?|pinches?|pinch|plus\s+\d+[\s\d/]*\s*(?:teaspoons?|tablespoons?|cups?))(?:\s+of)?|\d+\s+)\s*/i;
    for (const base of [raw, corrected, noParens]) {
        if (qtyRegex.test(base)) {
            const stripped = base.replace(qtyRegex, "").trim();
            if (stripped) addVariant(stripped);
        }
    }

    // Suffix and preparation phrase stripping
    const suffixReplacements = [
        /\s+cooked and mashed$/,
        /\s+cooked al dente$/,
        /\s+for garnish$/,
        /\s+plus 2 teaspoons for dusting pan$/,
        /\s+stems and leaves$/,
        /\s+filets?$/,
        /\s+and brush$/,
    ];
    for (const base of [raw, corrected, noParens]) {
        for (const re of suffixReplacements) {
            if (re.test(base)) {
                addVariant(base.replace(re, "").trim());
            }
        }
    }

    // Synonym variations
    const synonyms: Array<[RegExp, string]> = [
        [/\bpeppercorns\b/g, "black pepper"],
        [/\bfrisee\b/g, "curly endive"],
        [/\btabasco sauce\b/g, "hot sauce"],
        [/\bgrand marnier\b/g, "orange liqueur"],
        [/\bmadeira wine\b/g, "madeira"],
        [/\bbowtie pasta\b/g, "farfalle"],
        [/\bromaine hearts\b/g, "romaine lettuce"],
        [/\bgreat northern beans\b/g, "white beans"],
        [/\bloose lapsang souchong tea\b/g, "lapsang souchong"],
        [/\bszechwan peppercorns\b/g, "sichuan peppercorn"],
        [/\baduki beans\b/g, "adzuki beans"],
        [/\bdried chipotle\b/g, "chipotle"],
        [/\bgarnet yams\b/g, "sweet potato"],
        [/\byam\b/g, "sweet potato"],
        [/\bcarob powder\b/g, "carob"],
        [/\bcacao nibs\b/g, "cocoa nibs"],
        [/\bkefalotyri or mizithra cheese\b/g, "kefalotyri"],
        [/\bfresh or frozen udon noodles\b/g, "udon noodles"],
        [/\bbrandy or rum\b/g, "brandy"],
        [/\bgluten free or whole wheat fusilli\b/g, "fusilli"],
        [/\bmam ruoc\b/g, "fermented shrimp paste"],
        [/\bplain crepes\b/g, "crepes"],
        [/\bfilet of sole\b/g, "sole"],
        [/\bwinter squash\b/g, "squash"],
        [/\bblackening spice mix\b/g, "cajun seasoning"],
        [/\bwhole wheat elbow pasta\b/g, "elbow macaroni"],
        [/\bwhole wheat bread crumbs\b/g, "breadcrumbs"],
        [/\bbread crumbs\b/g, "breadcrumbs"],
        [/\bgluten free bread crumbs\b/g, "breadcrumbs"],
        [/\bdried porcinis\b/g, "porcini mushrooms"],
        [/\bbonito flakes\b/g, "katsuobushi"],
        [/\bmesclun greens\b/g, "mesclun"],
        [/\bred belgian endive\b/g, "endive"],
        [/\bred endive\b/g, "endive"],
    ];

    for (const [re, target] of synonyms) {
        if (re.test(raw)) {
            addVariant(raw.replace(re, target));
        }
        if (re.test(corrected)) {
            addVariant(corrected.replace(re, target));
        }
    }

    const splitOr = corrected.split(/\s+or\s+/).map((s) => s.trim()).filter(Boolean);
    if (splitOr.length > 1) {
        for (const part of splitOr) addVariant(part);
    }

    const tokens = raw.split(" ").map((t) => t.trim()).filter(Boolean);

    const droppedStops = tokens.filter((t) => !MATCH_STOPWORDS.has(t));
    if (droppedStops.length > 0) addVariant(droppedStops.join(" "));

    const singularTokens = droppedStops.map((t) => singularize(t));
    if (singularTokens.length > 0) addVariant(singularTokens.join(" "));

    return new Set([...out].filter(Boolean));
}

const COVERAGE_NAME_FIXES: ReadonlyArray<readonly [RegExp, string]> = [
    [/\bgruye? ?re\b/g, "gruyere"],
    [/\bcr me p tissi re\b|\bcre me pa tissie re\b/g, "creme patissiere"],
    [/\bjalapen ?o\b|\bjalape o\b/g, "jalapeno"],
    [/\bjalapen ?os\b|\bjalape os\b/g, "jalapenos"],
    [/\bb nh\b/g, "banh"],
    [/\bm p\b/g, "mi p"],
    [/\bch o\b/g, "chao"],
    [/\bth t\b/g, "thit"],
    [/\bl u\b/g, "lau"],
    [/\bpa te\b/g, "pate"],
    [/\b(?:nu o c|n c)\b/g, "nuoc"],
    [/\bma m\b/g, "mam"],
    [/\bch m\b/g, "cham"],
    [/\bm u\b/g, "mau"],
    [/\bqu[a ]?y\b/g, "quay"],
    [/\bcaf au lait\b/g, "cafe au lait"],
    [/\bcha lu a\b/g, "cha lua"],
    [/\bba nh mi o p la\b/g, "banh mi op la"],
    [/\bthi t kho ta u\b/g, "thit kho tau"],
    [/\bla u tha i\b/g, "lau thai"],
    [/\bche ba ma u\b/g, "che ba mau"],
];

export function canonicalizeCoverageName(input: string): string {
    let name = input.toLowerCase().replace(/\s+/g, " ").trim();
    for (const [re, next] of COVERAGE_NAME_FIXES) {
        name = name.replace(re, next);
    }
    name = name
        .replace(/^foundation of\s+/, "")
        .replace(/^warm\s+/, "")
        .replace(/^caramel sauce\s+/, "")
        .replace(/\s+/g, " ")
        .trim();
    const splitOr = name.split(/\s+or\s+/).map((s) => s.trim()).filter(Boolean);
    const [firstOption] = splitOr;
    if (splitOr.length > 1 && firstOption !== undefined) {
        name = firstOption;
    }
    return name.replace(/\s+/g, " ").trim();
}

export function toSlug(name: string): string {
    return name
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^\w\s]/g, " ")
        .replace(/\s+/g, "_")
        .replace(/^_+|_+$/g, "")
        .replace(/__+/g, "_");
}

type InferredCategory =
    | "culinary_herb" | "spice" | "vegetable" | "fruit" | "protein" | "grain" | "dairy"
    | "nut_seed" | "oil" | "vinegar" | "seasoning" | "sweetener" | "beverage" | "misc";

interface CategoryRule {
    readonly category: InferredCategory;
    readonly test: (n: string) => boolean;
}

const INFER_CATEGORY_RULES: readonly CategoryRule[] = [
    {
        category: "misc",
        test: (n): boolean => /\b(yeast|baking soda|baking powder|agar|pectin|xanthan|gelatin|extract|jelly|gum|cream of tartar|rose water)\b/.test(n),
    },
    { category: "vinegar", test: (n): boolean => /\b(vinegar|verjus)\b/.test(n) },
    { category: "oil", test: (n): boolean => /\b(oil|ghee|lard|tallow|shortening)\b/.test(n) },
    { category: "culinary_herb", test: (n): boolean => /\b(lemon balm|lemon verbena|dried fennel|bay leaf|curry leaf|lemongrass)\b/.test(n) },
    {
        category: "spice",
        test: (n): boolean => /\b(mustard seed|fennel seed|coriander seed|caraway seed|celery seed|anise)s?\b/.test(n),
    },
    {
        category: "sweetener",
        test: (n): boolean =>
            /\b(sugar|honey|syrup|molasses|agave|chocolate|cocoa|cacao|carob|marshmallow|applesauce)\b/.test(n) ||
            /\b(red bean paste|berry preserves)\b/.test(n),
    },
    {
        category: "seasoning",
        test: (n): boolean =>
            /\b(stock|broth|dashi|sauce|miso|vinaigrette|mustard|ketchup|mayonnaise|sriracha|tamari|shoyu|kimchi|sauerkraut|salt|harissa|aonori|clam juice)\b/.test(n) ||
            /\b(coconut cream|coconut aminos|fermented tofu|preserved radish)\b/.test(n) ||
            (/\bpaste\b/.test(n) && !/\b(red bean|almond|cashew|sesame|nut)\s+paste\b/.test(n)),
    },
    {
        category: "nut_seed",
        test: (n): boolean =>
            /\b(peanut|almond|cashew|sunflower|sesame|walnut|pistachio|hazelnut)\s+(butter|paste)\b/.test(n) ||
            /\b(tahini|chia)\b/.test(n) && !/\bsauce\b/.test(n),
    },
    {
        category: "beverage",
        test: (n): boolean =>
            /\b(oat|almond|cashew|soy|coconut|rice|hemp)\s+milk\b/.test(n) ||
            /\b(soymilk|wine|sherry|brandy|cognac|rum|vodka|sake|liqueur|espresso|coffee|tea|matcha|kvas)\b/.test(n),
    },
    {
        category: "nut_seed",
        test: (n): boolean =>
            /\b(pecan|walnut|almond|pistachio|cashew|peanut|hazelnut|macadamia|pine nut|sesame seed|poppy seed|flax seed|chia seed|hemp heart|pumpkin seed|sunflower seed)s?\b/.test(n) ||
            (/\bchestnut\b/.test(n) && !/\bwater chestnut\b/.test(n)),
    },
    {
        category: "grain",
        test: (n): boolean =>
            (/\b(noodles?|pastas?|spaghetti|macaroni|udon|soba|ramen|vermicelli|flour|starch|cornmeal|polenta|semolina|couscous|bulgur|quinoa|barley|farro|oats|millet|buckwheat|bread|baguette|tortilla|pita|phyllo|pastry|croissant|rice)\b/.test(n) &&
                !/\bquinoa protein\b/.test(n)),
    },
    {
        category: "dairy",
        test: (n): boolean =>
            /\b(milk|cream|cheese|yogurt|kefir|labneh|quark|ricotta|paneer|feta|mozzarella|cheddar|parmesan|gruyere|pecorino|mascarpone|burrata|halloumi|tvorog|khoya|butter)\b/.test(n) &&
            !/\bcoconut\b/.test(n),
    },
    {
        category: "vegetable",
        test: (n): boolean =>
            /\b(green bean|bean sprout|cherry tomato|water chestnut)(?:es|s)?\b/.test(n) ||
            /\b(bell pepper|poblano|jalapeno|tomatillo|eggplant|tomato|onion|garlic|shallot|scallion|leek|radish|daikon|cabbage|bok choy|broccoli|cauliflower|kale|spinach|chard|arugula|collard|watercress|lettuce|endive|chicory|potato|carrot|beet|parsnip|celeriac|turnip|squash|pumpkin|zucchini|cucumber|celery|asparagus|artichoke|okra|fennel|bamboo shoot|mushroom|wakame|kombu|nori|seaweed|olive)s?\b/.test(n),
    },
    {
        category: "protein",
        test: (n): boolean =>
            /\b(quinoa protein)\b/.test(n) ||
            (/\b(tofu|tempeh|seitan|chickpea|lentil|dal|edamame|bean|chicken|turkey|duck|beef|veal|pork|lamb|mutton|venison|sausage|bacon|pancetta|guanciale|chorizo|prosciutto|ham|salmon|tuna|cod|halibut|flounder|sole|trout|mackerel|sardine|anchovy|shrimp|prawn|crab|lobster|scallop|clam|mussel|squid|octopus|egg)s?\b/.test(n) &&
                !/\b(vanilla|coffee)\s+bean\b/.test(n)),
    },
    {
        category: "culinary_herb",
        test: (n): boolean =>
            /\b(basil|mint|cilantro|parsley|oregano|thyme|rosemary|sage|dill|chive|tarragon|chervil|marjoram|savory|shiso|epazote|pandan)\b/.test(n),
    },
    {
        category: "spice",
        test: (n): boolean =>
            /\b(pepper|peppercorn|chili|chile|masala|clove|cumin|coriander|cardamom|cinnamon|nutmeg|allspice|turmeric|ginger|saffron|paprika|cayenne|sumac|za atar|berbere|fenugreek|mustard seed|caraway|vanilla)\b/.test(n),
    },
    {
        category: "fruit",
        test: (n): boolean =>
            /\b(lemon|lime|orange|grapefruit|yuzu|berry|strawberry|blueberry|raspberry|blackberry|cranberry|elderberry|apple|pear|peach|plum|apricot|cherry|mango|pineapple|papaya|banana|plantain|avocado|melon|watermelon|fig|date|pomegranate|grape|raisin|tamarind|coconut)s?\b/.test(n),
    },
];

export function inferCategory(name: string): InferredCategory {
    const n = normalize(name);
    return INFER_CATEGORY_RULES.find((rule) => rule.test(n))?.category ?? "misc";
}
