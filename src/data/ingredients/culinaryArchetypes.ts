/**
 * Culinary Archetype Blueprints — Part 1 (Spices, Herbs, Produce, Fruit, Dairy)
 *
 * Uses `{n}` template placeholders instead of lambdas so blueprint data adds zero
 * function/return-type overhead to lint audits.
 */

export interface ArchetypeBlueprint {
  readonly flavorPrimary: readonly string[];
  readonly flavorSecondary: readonly string[];
  readonly flavorNotes: string;
  readonly methods: readonly string[];
  readonly cuisines: readonly string[];
  readonly uses: readonly string[];
  readonly tips: readonly string[];
  readonly pairsComplementary: readonly string[];
  readonly pairsContrasting: readonly string[];
  readonly substitutions: readonly string[];
  readonly storageContainer: string;
  readonly storageDuration: string;
  readonly storageTemp: string;
  readonly storageNotes: string;
}

export const PRODUCE_HERB_SPICE_ARCHETYPES: Readonly<Record<string, ArchetypeBlueprint>> = {
  dried_chile: {
    flavorPrimary: ["smoky-sweet", "earthy"],
    flavorSecondary: ["fruity heat", "raisin-cocoa"],
    flavorNotes:
      "{n} builds rounded chile warmth, dried-fruit depth, and brick-red color without harsh raw capsaicin bite.",
    methods: ["toast dry on comal", "rehydrate & purée", "infuse in oil", "grind"],
    cuisines: ["Mexican", "Southwestern", "Central American"],
    uses: ["{n} adobos and moles", "braised meats & birria", "chili oil & salsa macha"],
    tips: [
      "Stem, seed, and toast {n} for 15–20 seconds per side just until fragrant—never blackened, which turns bitter.",
      "Soak in hot broth for 15 minutes before blending into silky sauces.",
    ],
    pairsComplementary: ["garlic", "cumin", "Mexican oregano", "dark chocolate", "cinnamon", "pork"],
    pairsContrasting: ["lime juice", "queso fresco", "crema", "cilantro"],
    substitutions: ["ancho or guajillo chiles", "chipotle en adobo", "smoked paprika + cayenne"],
    storageContainer: "airtight jar away from light",
    storageDuration: "6–12 months",
    storageTemp: "cool, dry pantry",
    storageNotes: "pliable {n} pods have the richest volatile oils; brittle pods are past peak.",
  },
  fresh_chile: {
    flavorPrimary: ["bright heat", "vegetal"],
    flavorSecondary: ["grassy", "crisp"],
    flavorNotes:
      "{n} delivers immediate capsaicin heat paired with crisp green or fruity pepper aroma.",
    methods: ["char & blister", "mince raw", "quick-pickle", "stir-fry"],
    cuisines: ["Mexican", "Southeast Asian", "Indian", "Caribbean"],
    uses: ["fresh salsas with {n}", "curries & stir-fries", "vinegar chili pickles"],
    tips: [
      "Remove the white pith ribs inside {n} if you want its fruity pepper aroma with gentler heat.",
      "Char whole over open flame and steam in a covered bowl to slip off tough skins.",
    ],
    pairsComplementary: ["lime", "cilantro", "garlic", "tomato", "ginger", "coconut milk"],
    pairsContrasting: ["yogurt", "avocado", "mango", "honey"],
    substitutions: ["serrano pepper", "jalapeño", "bird's eye chili"],
    storageContainer: "breathable produce bag",
    storageDuration: "1–2 weeks",
    storageTemp: "refrigerator crisper",
    storageNotes:
      "Keep {n} dry before refrigerating; freeze whole chiles for grating straight into hot pans.",
  },
  spice_blend: {
    flavorPrimary: ["layered aromatic", "warming"],
    flavorSecondary: ["toasty", "savory-spiced"],
    flavorNotes: "{n} layers toasted whole-spice aromatics into a balanced regional seasoning chorus.",
    methods: ["bloom in warm fat", "dry rub", "finish at table", "roast"],
    cuisines: ["Middle Eastern", "Indian", "North African", "Global"],
    uses: ["{n}-rubbed roasted proteins", "spiced lentil & grain pilafs", "seasoned yogurt dips"],
    tips: [
      "Bloom {n} in warm oil or ghee for 30 seconds to wake fat-soluble aromatics, or sprinkle half at the end for top-note fragrance.",
      "Balance concentrated spice blends with a squeeze of citrus and flaky salt.",
    ],
    pairsComplementary: ["garlic", "yogurt", "olive oil", "lemon", "lamb", "chickpeas"],
    pairsContrasting: ["pomegranate", "fresh mint", "cucumber"],
    substitutions: ["garam masala", "ras el hanout", "toasted cumin + coriander"],
    storageContainer: "opaque airtight tin or glass jar",
    storageDuration: "4–6 months",
    storageTemp: "cool, dark cabinet",
    storageNotes: "Heat and sunlight strip volatile terpenes from {n}; keep away from the stove.",
  },
  whole_or_ground_spice: {
    flavorPrimary: ["warm", "aromatic"],
    flavorSecondary: ["earthy", "resinous"],
    flavorNotes:
      "{n} releases concentrated essential oils when toasted or bloomed in fat, anchoring both savory braises and spiced baking.",
    methods: ["dry-toast", "bloom in oil/ghee", "mortar-grind", "simmer whole"],
    cuisines: ["Indian", "Middle Eastern", "Mediterranean", "Southeast Asian"],
    uses: ["tempering (tadka) with {n}", "slow braises & pilafs", "spiced syrups & baking"],
    tips: [
      "Warm {n} gently until aromatic before grinding or adding liquids so essential oils disperse evenly.",
      "Add ground forms a minute after alliums soften so moisture prevents scorching.",
    ],
    pairsComplementary: ["garlic", "ginger", "onion", "ghee", "cardamom", "black pepper"],
    pairsContrasting: ["lemon zest", "yogurt", "tamarind", "honey"],
    substitutions: ["toasted cumin", "coriander seed", "allspice"],
    storageContainer: "airtight dark glass jar",
    storageDuration: "6–12 months whole; 4–6 months ground",
    storageTemp: "cool, dry pantry",
    storageNotes: "Rub a pinch of {n} between your fingers—vivid aroma signals active essential oils.",
  },
  fresh_herb: {
    flavorPrimary: ["herbaceous", "bright"],
    flavorSecondary: ["green-floral", "citrusy-peppery"],
    flavorNotes:
      "{n} lifts rich dishes with volatile green aromatics that shine brightest when added just off the heat.",
    methods: ["tear or chiffonade raw", "fold in off-heat", "blend into herb oil/salsa", "gentle infusion"],
    cuisines: ["Mediterranean", "Southeast Asian", "French", "Middle Eastern"],
    uses: ["finishing garnish with {n}", "bright green sauces & pestos", "herb salads & spring rolls"],
    tips: [
      "Slice {n} cleanly with a sharp knife rather than mashing so leaves stay vibrant green instead of blackening.",
      "Save tender stems—finely minced, they pack intense aromatic flavor for soffrittos and dressings.",
    ],
    pairsComplementary: ["lemon", "olive oil", "garlic", "tomato", "goat cheese", "grilled fish"],
    pairsContrasting: ["chili flakes", "aged balsamic", "toasted nuts"],
    substitutions: ["flat-leaf parsley", "cilantro", "mint", "tarragon"],
    storageContainer: "loosely wrapped in damp towel inside zip bag, or stems in jar of water",
    storageDuration: "5–10 days",
    storageTemp: "refrigerator",
    storageNotes: "Wash and spin {n} completely dry just before prepping so delicate leaves do not rot.",
  },
  dried_herb: {
    flavorPrimary: ["earthy-herbal", "concentrated"],
    flavorSecondary: ["woody", "savory"],
    flavorNotes:
      "{n} offers concentrated, slow-releasing herbal depth suited to long simmers, marinades, and dry rubs.",
    methods: ["crush between palms", "simmer in stocks & sauces", "roast rub", "infuse in oil"],
    cuisines: ["Mediterranean", "French", "Italian", "American"],
    uses: ["long-simmered sauces with {n}", "herb breadings & rubs", "bean & vegetable soups"],
    tips: [
      "Crush {n} between your palms as you add it to fracture dried oil glands and wake its aroma.",
      "Use roughly one-third the volume of fresh herbs and add early so it rehydrates in cooking liquid.",
    ],
    pairsComplementary: ["olive oil", "garlic", "tomato", "lemon", "white beans", "roast chicken"],
    pairsContrasting: ["red wine vinegar", "capers", "feta"],
    substitutions: ["fresh herb equivalent (3× amount, added late)", "herbes de Provence"],
    storageContainer: "airtight jar away from stove steam",
    storageDuration: "6–9 months",
    storageTemp: "cool, dark pantry",
    storageNotes: "Replace {n} once its olive-green hue fades to dusty gray-brown.",
  },
  allium_veg: {
    flavorPrimary: ["pungent-savory", "sweet when cooked"],
    flavorSecondary: ["sulfurous raw", "caramelized"],
    flavorNotes:
      "{n} shifts from crisp, pungent bite when raw to mellow, jammy umami sweetness as slow heat caramelizes its natural sugars.",
    methods: ["sweat gently", "caramelize", "roast whole", "shave raw & acid-macerate"],
    cuisines: ["French", "Italian", "Indian", "Chinese", "Global"],
    uses: ["aromatic soffritto / mirepoix with {n}", "pan sauces & braises", "quick-pickled salad toppers"],
    tips: [
      "Sweat {n} with a pinch of salt over medium-low heat to draw moisture and build sweetness without bitter scorching.",
      "For milder raw bite in salads, soak thin slices in ice water or vinegar for 10 minutes.",
    ],
    pairsComplementary: ["butter", "olive oil", "thyme", "garlic", "beef", "mushrooms"],
    pairsContrasting: ["sherry vinegar", "lemon juice", "goat cheese"],
    substitutions: ["shallot", "yellow onion", "leeks"],
    storageContainer: "mesh bag or open basket with airflow",
    storageDuration: "3–8 weeks (bulbs) or 1 week refrigerated (green tops)",
    storageTemp: "cool, dark, dry pantry",
    storageNotes: "Store {n} away from potatoes, whose moisture and ethylene gas trigger sprouting.",
  },
  leafy_crucifer_veg: {
    flavorPrimary: ["vegetal", "earthy-sweet"],
    flavorSecondary: ["peppery-bitter", "mineral"],
    flavorNotes:
      "{n} balances mineral green bitterness with natural sugars that caramelize beautifully under high dry heat.",
    methods: ["high-heat roast", "char-grill", "garlic sauté", "blanch & shock"],
    cuisines: ["Mediterranean", "Italian", "East Asian", "Southern American"],
    uses: ["charred {n} with lemon & olive oil", "garlic-chili stir-fries", "hearty bean & grain bowls"],
    tips: [
      "Dry {n} thoroughly after washing so high heat blisters and browns the edges instead of steaming them gray.",
      "Finish cooked greens with acid (lemon or vinegar) and fat to round any pleasant bitterness.",
    ],
    pairsComplementary: ["garlic", "olive oil", "lemon", "anchovies", "parmesan", "chili flakes"],
    pairsContrasting: ["toasted pine nuts", "raisins", "balsamic glaze", "bacon"],
    substitutions: ["lacinato kale", "broccolini", "Swiss chard", "bok choy"],
    storageContainer: "unwashed in perforated produce bag with dry towel",
    storageDuration: "4–7 days",
    storageTemp: "refrigerator crisper",
    storageNotes: "Excess surface moisture wilts {n}; wash right before cooking.",
  },
  root_squash_veg: {
    flavorPrimary: ["earthy-sweet", "nutty"],
    flavorSecondary: ["starchy", "caramelized"],
    flavorNotes:
      "{n} concentrates dense natural starches and sugars into velvety sweetness when roasted or puréed.",
    methods: ["roast at high heat", "braise in stock", "simmer & purée", "shave crisp"],
    cuisines: ["European", "Middle Eastern", "Japanese", "North American"],
    uses: ["caramelized roasted {n}", "velvety puréed soups", "autumn gratins & grain bowls"],
    tips: [
      "Cut {n} into even pieces and give them space on a preheated sheet pan for deep caramelized edges.",
      "Balance natural root sweetness with warm spices, woody herbs, and a splash of sharp vinegar.",
    ],
    pairsComplementary: ["brown butter", "sage", "thyme", "maple", "nutmeg", "goat cheese"],
    pairsContrasting: ["apple cider vinegar", "pomegranate", "chili crisp", "yogurt"],
    substitutions: ["butternut squash", "carrot", "parsnip", "sweet potato"],
    storageContainer: "ventilated bin or crisper",
    storageDuration: "2–6 weeks",
    storageTemp: "cool, dark cellar or crisper",
    storageNotes: "Keep {n} unpeeled until prep to lock in moisture and prevent oxidation.",
  },
  sea_veg: {
    flavorPrimary: ["umami-marine", "briny"],
    flavorSecondary: ["mineral", "savory-sweet"],
    flavorNotes:
      "{n} contributes natural oceanic glutamates, clean sea minerality, and crisp or silky texture.",
    methods: ["cold-soak infusion", "rehydrate for salads", "toast crisp", "simmer gently"],
    cuisines: ["Japanese", "Korean", "Coastal Asian"],
    uses: ["umami broths & miso soups with {n}", "sesame-dressed seaweed salads", "rice & noodle toppings"],
    tips: [
      "Avoid boiling {n} vigorously—gentle steeping extracts clean glutamate savoriness without mucilaginous bitterness.",
      "Rehydrate dried sea vegetables in cool water for 5–10 minutes; they expand dramatically.",
    ],
    pairsComplementary: ["toasted sesame oil", "rice vinegar", "soy sauce", "tofu", "ginger", "cucumber"],
    pairsContrasting: ["yuzu or citrus", "chili oil", "toasted sesame seeds"],
    substitutions: ["wakame", "kombu", "nori"],
    storageContainer: "sealed moisture-proof pouch with desiccant",
    storageDuration: "12+ months",
    storageTemp: "cool, dry, dark pantry",
    storageNotes: "Humidity softens {n} rapidly—reseal immediately after taking a portion.",
  },
  general_veg: {
    flavorPrimary: ["fresh-vegetal", "crisp"],
    flavorSecondary: ["mildly sweet", "juicy"],
    flavorNotes:
      "{n} brings fresh moisture, crisp-tender texture, and clean vegetal brightness to savory dishes.",
    methods: ["sauté", "roast", "grill", "slice raw"],
    cuisines: ["Mediterranean", "Asian", "Latin American", "Contemporary"],
    uses: ["quick-seared {n} side dishes", "fresh salads & slaws", "aromatic stir-fries"],
    tips: [
      "Season {n} just before high-heat cooking so cell walls stay snappy rather than weeping liquid early.",
      "Pair cooked and raw textures together for lively contrast on the plate.",
    ],
    pairsComplementary: ["extra-virgin olive oil", "garlic", "lemon", "flaky sea salt", "fresh herbs"],
    pairsContrasting: ["aged cheese", "chili oil", "toasted nuts", "vinegar"],
    substitutions: ["zucchini", "bell pepper", "fennel", "asparagus"],
    storageContainer: "breathable crisper bag",
    storageDuration: "5–10 days",
    storageTemp: "refrigerator crisper",
    storageNotes: "Store {n} away from ethylene-heavy ripening fruit to preserve snap.",
  },
  fruit_card: {
    flavorPrimary: ["sweet-tart", "juicy"],
    flavorSecondary: ["floral-fruity", "bright"],
    flavorNotes:
      "{n} balances natural fruit sugars with organic acids and volatile floral esters for both sweet and savory contrast.",
    methods: ["serve fresh", "macerate", "roast or grill", "reduce into compote/glaze"],
    cuisines: ["Mediterranean", "Tropical", "Patisserie", "Middle Eastern"],
    uses: ["seasonal tarts & compotes with {n}", "bright savory salads & salsas", "glazes, shrubs & vinaigrettes"],
    tips: [
      "A tiny pinch of salt and squeeze of citrus amplifies {n}'s perceived sweetness and aroma.",
      "Taste for ripeness before sweetening—peak-season fruit needs minimal added sugar.",
    ],
    pairsComplementary: ["honey", "vanilla", "mint", "yogurt", "mascarpone", "almonds"],
    pairsContrasting: ["aged cheese", "prosciutto", "black pepper", "balsamic vinegar", "chili"],
    substitutions: ["seasonal citrus, berry, or stone fruit of matching acidity"],
    storageContainer: "countertop until ripe, then unsealed bowl in refrigerator",
    storageDuration: "3–7 days ripe",
    storageTemp: "cool room temp or refrigerator",
    storageNotes:
      "Bring chilled {n} back toward room temperature before serving so muted aromas open up.",
  },
  cheese_dairy: {
    flavorPrimary: ["savory-lactic", "creamy"],
    flavorSecondary: ["nutty-umami", "tangy"],
    flavorNotes:
      "{n} contributes cultured milkfat richness, lactic tang, and savory glutamate depth as it warms or melts.",
    methods: ["melt off-heat", "grate or crumble to finish", "bake into gratin", "serve tempered"],
    cuisines: ["Italian", "French", "Mediterranean", "Mexican"],
    uses: ["finishing pastas & risottos with {n}", "gratins, tarts & flatbreads", "composed salads & cheese boards"],
    tips: [
      "Fold {n} into sauces off direct heat so milk proteins emulsify smoothly instead of turning stringy or grainy.",
      "Let chilled cheese sit 20–30 minutes before serving raw to unlock full aroma.",
    ],
    pairsComplementary: ["crusty bread", "olive oil", "black pepper", "roasted vegetables", "pasta", "eggs"],
    pairsContrasting: ["honey", "figs", "pickled onions", "crisp white wine", "acidic tomatoes"],
    substitutions: ["aged pecorino or gruyère (hard)", "feta or goat cheese (crumbly)", "mascarpone or crème fraîche (creamy)"],
    storageContainer: "wrapped in cheese/wax paper inside a loosely closed container",
    storageDuration: "1–2 weeks fresh; 3–6 weeks aged",
    storageTemp: "refrigerator cheese drawer",
    storageNotes:
      "Avoid tight plastic wrap on aged {n}, which traps ammonia moisture; fresh brined cheeses keep best in clean brine.",
  },
};
