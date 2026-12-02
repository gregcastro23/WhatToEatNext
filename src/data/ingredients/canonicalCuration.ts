/**
 * Canonical Ingredient Taxonomy & Culinary Profile Curation
 *
 * Ensures every ingredient across `allIngredients` and `unifiedIngredients`:
 * 1. Conforms strictly to its canonical culinary category and subcategory
 *    (preventing plant milks in dairy, baking soda/water chestnuts/vinegar in
 *    beverages, stocks in proteins, liqueurs/marshmallows in seasonings, etc.).
 * 2. Carries accurate, non-duplicated descriptions (fixing copy-pasted cattle
 *    milk descriptions on oat/coconut milk, wheat gluten descriptions on rice
 *    and tapioca flours, live clam descriptions on clam juice, etc.).
 * 3. Replaces folder-stamped boilerplate filler (`"mix, fold, bloom, dissolve"`,
 *    `"Coverage entry generated from recipe corpus"`, `["salt", "acid", "fat"]`)
 *    with authentic, ingredient-specific culinary profiles, cooking methods,
 *    uses, pairings, substitutions, and storage guidance while leaving genuinely
 *    authored profiles untouched.
 */

export type CanonicalCategory =
  | "vegetable"
  | "fruit"
  | "culinary_herb"
  | "spice"
  | "protein"
  | "grain"
  | "dairy"
  | "nut_seed"
  | "oil"
  | "vinegar"
  | "seasoning"
  | "sweetener"
  | "beverage"
  | "misc";

interface TaxonomyOverride {
  category: CanonicalCategory;
  subcategory: string;
}

function normKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Explicit category + subcategory corrections for misclassified catalog entries.
 * Keyed by normalized slug (`normKey(key)` or `normKey(name)`).
 */
const TAXONOMY_OVERRIDES: Readonly<Record<string, TaxonomyOverride>> = {
  // --- Rescued from `beverage` ---
  white_wine_vinegar: { category: "vinegar", subcategory: "wine_vinegar" },
  red_wine_vinaigrette: { category: "seasoning", subcategory: "dressing" },
  baking_soda: { category: "misc", subcategory: "leavening" },
  water_chestnuts: { category: "vegetable", subcategory: "aquatic_tuber" },
  brown_stock: { category: "seasoning", subcategory: "stock" },
  turkey_stock: { category: "seasoning", subcategory: "stock" },
  clam_juice: { category: "seasoning", subcategory: "stock" },
  rose_water: { category: "misc", subcategory: "floral_hydrosol" },

  // --- Plant milks & coconut moved OUT of `dairy` (allergen & category integrity) ---
  oat_milk: { category: "beverage", subcategory: "plant_milk" },
  almond_milk: { category: "beverage", subcategory: "plant_milk" },
  cashew_milk: { category: "beverage", subcategory: "plant_milk" },
  soy_milk: { category: "beverage", subcategory: "plant_milk" },
  soymilk: { category: "beverage", subcategory: "plant_milk" },
  coconut_milk: { category: "beverage", subcategory: "plant_milk" },
  coconut_cream: { category: "seasoning", subcategory: "coconut_base" },

  // --- Rescued from `culinary_herb` / `medicinal herb` ---
  elderberry: { category: "fruit", subcategory: "berry" },
  anise: { category: "spice", subcategory: "seed" },
  echinacea: { category: "culinary_herb", subcategory: "botanical_infusion" },
  pork_sausage: { category: "protein", subcategory: "cured_meat" },

  // --- Rescued from `seasoning` ---
  onion: { category: "vegetable", subcategory: "allium" },
  garlic: { category: "vegetable", subcategory: "allium" },
  shallot: { category: "vegetable", subcategory: "allium" },
  scallion: { category: "vegetable", subcategory: "allium" },
  lemongrass: { category: "culinary_herb", subcategory: "aromatic_stalk" },
  saffron: { category: "spice", subcategory: "stigma" },
  microgreens: { category: "vegetable", subcategory: "leafy_green" },
  sugar: { category: "sweetener", subcategory: "cane_sugar" },
  maple_syrup: { category: "sweetener", subcategory: "tree_syrup" },
  honey: { category: "sweetener", subcategory: "floral_honey" },
  monk_fruit_sweetener: { category: "sweetener", subcategory: "natural_sweetener" },
  date_syrup: { category: "sweetener", subcategory: "fruit_syrup" },
  brown_rice_syrup: { category: "sweetener", subcategory: "grain_syrup" },
  agave_syrup: { category: "sweetener", subcategory: "plant_syrup" },
  chocolate_sauce: { category: "sweetener", subcategory: "cocoa_confections" },
  cacao_nibs: { category: "sweetener", subcategory: "cocoa_confections" },
  carob_powder: { category: "sweetener", subcategory: "cocoa_alternative" },
  cocoa_powder: { category: "sweetener", subcategory: "cocoa_confections" },
  sherry: { category: "beverage", subcategory: "cooking_wine_spirit" },
  brandy: { category: "beverage", subcategory: "cooking_wine_spirit" },
  grand_marnier: { category: "beverage", subcategory: "cooking_wine_spirit" },
  madeira_wine: { category: "beverage", subcategory: "cooking_wine_spirit" },
  rum: { category: "beverage", subcategory: "cooking_wine_spirit" },
  kahlua: { category: "beverage", subcategory: "cooking_wine_spirit" },
  campari: { category: "beverage", subcategory: "cooking_wine_spirit" },
  shaoxing_wine: { category: "beverage", subcategory: "cooking_wine_spirit" },
  marsala_wine: { category: "beverage", subcategory: "cooking_wine_spirit" },
  red_burgundy_wine: { category: "beverage", subcategory: "cooking_wine_spirit" },
  mirin: { category: "seasoning", subcategory: "sweet_rice_wine" },
  baking_powder: { category: "misc", subcategory: "leavening" },
  active_dry_yeast: { category: "misc", subcategory: "fermentation_culture" },
  fresh_yeast: { category: "misc", subcategory: "fermentation_culture" },
  pectin_powder: { category: "misc", subcategory: "hydrocolloid" },
  xanthan_gum: { category: "misc", subcategory: "hydrocolloid" },
  vanilla_extract: { category: "misc", subcategory: "culinary_extract" },
  pandan_extract: { category: "misc", subcategory: "culinary_extract" },
  ogbono_seeds: { category: "nut_seed", subcategory: "seed" },
  kuli_kuli_powder: { category: "nut_seed", subcategory: "nut_paste" },
  tahini: { category: "nut_seed", subcategory: "seed_paste" },
  raw_tahini: { category: "nut_seed", subcategory: "seed_paste" },
  sesame_paste: { category: "nut_seed", subcategory: "seed_paste" },
  chinese_sesame_paste: { category: "nut_seed", subcategory: "seed_paste" },
  cashew_paste: { category: "nut_seed", subcategory: "nut_paste" },

  // --- Salts unified under `seasoning` ---
  kosher_salt: { category: "seasoning", subcategory: "salt" },
  himalayan_salt: { category: "seasoning", subcategory: "mineral_salt" },

  // --- Rescued from `spice` ---
  red_bean_paste: { category: "sweetener", subcategory: "sweet_bean_paste" },
  curry_roux: { category: "seasoning", subcategory: "roux_base" },
  shrimp_paste: { category: "seasoning", subcategory: "fermented_seafood" },
  matcha: { category: "beverage", subcategory: "green_tea" },
  spirulina: { category: "misc", subcategory: "microalgae" },
  poppy_seeds: { category: "nut_seed", subcategory: "seed" },
  peppermint_extract: { category: "misc", subcategory: "culinary_extract" },
  horseradish: { category: "vegetable", subcategory: "pungent_root" },
  harissa: { category: "seasoning", subcategory: "chili_paste" },

  // --- Rescued from `protein` ---
  chicken_stock: { category: "seasoning", subcategory: "stock" },
  chicken_broth: { category: "seasoning", subcategory: "stock" },
  beef_stock: { category: "seasoning", subcategory: "stock" },
  beef_broth: { category: "seasoning", subcategory: "stock" },
  bone_broth: { category: "seasoning", subcategory: "stock" },
  almond_butter: { category: "nut_seed", subcategory: "nut_butter" },
  cashew_butter: { category: "nut_seed", subcategory: "nut_butter" },
  sunflower_seed_butter: { category: "nut_seed", subcategory: "seed_butter" },
  cashews: { category: "nut_seed", subcategory: "tree_nut" },
  flax_seeds: { category: "nut_seed", subcategory: "seed" },
  hemp_hearts: { category: "nut_seed", subcategory: "seed" },

  // --- Rescued from `vegetable` ---
  dried_chickpeas: { category: "protein", subcategory: "legume" },
  peanuts: { category: "nut_seed", subcategory: "legume_nut" },
  crushed_peanuts: { category: "nut_seed", subcategory: "legume_nut" },
  potato_starch: { category: "grain", subcategory: "tuber_starch" },
  sweet_potato_noodles: { category: "grain", subcategory: "starch_noodles" },
  tapioca_pearls: { category: "grain", subcategory: "tuber_starch" },
  cornmeal: { category: "grain", subcategory: "milled_corn" },
  tomato_paste: { category: "seasoning", subcategory: "concentrate" },
  tomato_sauce: { category: "seasoning", subcategory: "sauce_base" },
  pickles: { category: "seasoning", subcategory: "pickled_condiment" },
  pickled_vegetables: { category: "seasoning", subcategory: "pickled_condiment" },

  // --- Rescued from `bakery` / `misc` / `fruit` ---
  butter_croissant: { category: "grain", subcategory: "laminated_pastry" },
  croissant_au_beurre: { category: "grain", subcategory: "laminated_pastry" },
  olives: { category: "vegetable", subcategory: "cured_olive" },
  berry_preserves: { category: "sweetener", subcategory: "fruit_preserve" },
  applesauce: { category: "sweetener", subcategory: "fruit_compote" },
  maple_crystals: { category: "sweetener", subcategory: "tree_sugar" },
  agave_nectar: { category: "sweetener", subcategory: "plant_syrup" },
  unsweetened_cocoa_powder: { category: "sweetener", subcategory: "cocoa_confections" },
  high_quality_cocoa_powder: { category: "sweetener", subcategory: "cocoa_confections" },
  maltose_syrup: { category: "sweetener", subcategory: "grain_syrup" },
  dextrose: { category: "sweetener", subcategory: "simple_sugar" },
  hale_s_blue_boy_syrup: { category: "sweetener", subcategory: "flavored_syrup" },
  collard_greens: { category: "vegetable", subcategory: "leafy_green" },
  watercress: { category: "vegetable", subcategory: "peppery_green" },
  fresh_ginseng: { category: "vegetable", subcategory: "medicinal_root" },
  dried_astragalus_root: { category: "culinary_herb", subcategory: "botanical_root" },
  ni_u00e7oise_olives: { category: "vegetable", subcategory: "cured_olive" },
  nicoise_olives: { category: "vegetable", subcategory: "cured_olive" },
  macaroni: { category: "grain", subcategory: "wheat_pasta" },
  couscous: { category: "grain", subcategory: "semolina_pasta" },
  bulgur: { category: "grain", subcategory: "parboiled_wheat" },
  crushed_wheat_frik: { category: "grain", subcategory: "roasted_wheat" },
  pastitsio_pasta: { category: "grain", subcategory: "wheat_pasta" },
  cassava_flour: { category: "grain", subcategory: "root_flour" },
  korean_pancake_mix: { category: "grain", subcategory: "batter_flour" },
  vietnamese_baguettes_banh_mi: { category: "grain", subcategory: "crusty_bread" },
  pav_rolls: { category: "grain", subcategory: "soft_roll" },
  hoagie_rolls: { category: "grain", subcategory: "sandwich_roll" },
  top_split_hot_dog_buns: { category: "grain", subcategory: "soft_roll" },
  thick_cut_sourdough: { category: "grain", subcategory: "artisan_bread" },
  shrak: { category: "grain", subcategory: "flatbread" },
  crispy_puris: { category: "grain", subcategory: "fried_flatbread" },
  sev: { category: "grain", subcategory: "chickpea_noodle" },
  guanciale: { category: "protein", subcategory: "cured_meat" },
  chorizo: { category: "protein", subcategory: "cured_meat" },
  jambon_de_paris_high_quality_cooked_ham: { category: "protein", subcategory: "cured_meat" },
  cha_lua: { category: "protein", subcategory: "poached_sausage" },
  gruyere: { category: "dairy", subcategory: "alpine_cheese" },
  kefir: { category: "dairy", subcategory: "cultured_milk" },
  khoya_mawa: { category: "dairy", subcategory: "reduced_milk_solids" },
  carom_seeds_ajwain: { category: "spice", subcategory: "seed" },
  chestnuts: { category: "nut_seed", subcategory: "tree_nut" },
  worcestershire_sauce: { category: "seasoning", subcategory: "fermented_condiment" },
  hoisin_sauce: { category: "seasoning", subcategory: "sweet_savory_sauce" },
  sriracha: { category: "seasoning", subcategory: "chili_sauce" },
  yakisoba_sauce: { category: "seasoning", subcategory: "savory_sauce" },
  shoyu_tare: { category: "seasoning", subcategory: "ramen_seasoning" },
  tare_sauce: { category: "seasoning", subcategory: "glaze_sauce" },
  rouille: { category: "seasoning", subcategory: "emulsified_sauce" },
  piperade: { category: "seasoning", subcategory: "pepper_compote" },
  nuoc_mau: { category: "seasoning", subcategory: "caramel_sauce" },
  sauerkraut: { category: "seasoning", subcategory: "fermented_condiment" },
  wasabi: { category: "seasoning", subcategory: "pungent_rhizome" },
  b_u00e9chamel_sauce: { category: "seasoning", subcategory: "mother_sauce" },
  bechamel_sauce: { category: "seasoning", subcategory: "mother_sauce" },
  mam_ruo_c: { category: "seasoning", subcategory: "fermented_seafood" },
  chickpea_miso: { category: "seasoning", subcategory: "miso" },
  espresso: { category: "beverage", subcategory: "coffee" },
  strong_espresso: { category: "beverage", subcategory: "coffee" },
  hot_green_tea_sencha: { category: "beverage", subcategory: "green_tea" },
  black_tea_leaves: { category: "beverage", subcategory: "black_tea" },
  cold_kvas: { category: "beverage", subcategory: "fermented_grain_drink" },
  vodka: { category: "beverage", subcategory: "cooking_wine_spirit" },
  chao: { category: "seasoning", subcategory: "fermented_tofu_curd" },
};

/**
 * Authentic culinary descriptions replacing erroneous copy-pasted source text.
 */
const DESCRIPTION_OVERRIDES: Readonly<Record<string, string>> = {
  oat_milk:
    "Creamy plant-based beverage milled from whole oats and water, prized for soluble beta-glucan fibers that give it natural body, subtle cereal sweetness, and superior microfoam stability in espresso drinks, porridges, and dairy-free baking.",
  coconut_milk:
    "Rich, opaque emulsion pressed from grated mature coconut meat (*Cocos nucifera*) and water. Its high lauric-fat content (~17–24%) lends velvety body, gentle tropical sweetness, and heat-tamering roundness to Southeast Asian curries, braises, rice dishes, and custards.",
  evaporated_milk:
    "Unsweetened cow's milk gently heated under vacuum until roughly 60% of its water is removed, concentrating milk solids and Maillard-toasted lactose notes for silky custards, chowders, mac-and-cheese emulsions, and Latin tres leches.",
  skim_milk:
    "Nonfat cow's milk (<0.5% milkfat) with milkfat centrifugally removed while retaining complete whey and casein proteins, lactose, and calcium—ideal for lean poaching, lightened béchamel, and high-volume meringue-like milk foams.",
  palm_sugar:
    "Unrefined golden-brown sugar boiled down from the sap of palmyra or coconut palm blossoms. Delivers mellow butterscotch, toasted caramel, and mineral depth indispensable for balancing fish sauce and lime in Thai curries, som tum, and Southeast Asian desserts.",
  rice_flour:
    "Finely milled powder of polished white *Oryza sativa* kernels, naturally gluten-free with crisp, low-oil-absorption starch structure ideal for lacy tempura batters, steamed dim sum skins, banh xeo crepes, and tender shortbread.",
  tapioca_flour:
    "Fine, snowy starch extracted from cassava root (*Manihot esculenta*) that gelatinizes at a relatively low temperature into a glossy, crystal-clear, elastic gel—essential for Brazilian pão de queijo, fruit pie fillings, and gluten-free flour blends.",
  glutinous_rice_flour:
    "Ultra-fine flour milled from waxy sweet rice (*mochigome*) containing nearly 100% amylopectin starch, producing signature stretchy, chewy elasticity in Japanese mochi, Chinese tangyuan, Korean tteok, and crisp-chewy fried doughs.",
  roasted_pumpkin_seed_oil:
    "Deep emerald-russet Styrian finishing oil cold-pressed from toasted hull-less pepitas (*Cucurbita pepo*), prized for intense roasted-nut aroma and velvety richness drizzled raw over autumn soups, bitter greens, and soft cheeses.",
  pumpkin_puree:
    "Smooth cooked flesh of sugar or Dickinson squash varieties, offering concentrated beta-carotene sweetness, velvety pectin-starch body, and warm autumn earthiness for pies, spiced quick breads, gnocchi, risotto, and curries.",
  kabocha_pumpkin:
    "Japanese winter squash (*Cucurbita maxima*) with jade-green rind and dense, dry, chestnut-sweet golden flesh that holds clean wedges in dashi braises, tempura, and caramelized roasts without turning watery.",
  basil_infused_olive_oil:
    "Fragrant finishing oil made by steeping blanched sweet basil leaves in extra-virgin olive oil, capturing bright linalool and estragole aromatics in vivid green form for caprese salads, grilled fish, tomato soups, and fresh pasta.",
  mustard_seed_oil:
    "Pungent golden cooking oil pressed from *Brassica juncea* mustard seeds, foundational to Bengali, Bihari, and North Indian kitchens. Traditionally heated just to its smoking point to mellow raw allyl-isothiocyanate bite into nutty, warming depth for fish curries,achars, andarta mashes.",
  turkey_stock:
    "Savory golden stock simmered from roasted turkey bones, wings, necks, and mirepoix. Rich in extracted gelatin and roasted poultry glutamates, forming the backbone of pan gravies, autumn stuffings, and hearty bean or grain soups.",
  clam_juice:
    "Clear, briny liquor steamed from fresh ocean clams, concentrated with marine glutamates, natural salinity, and sweet shellfish aroma—used to fortify New England and Manhattan chowders, linguine alle vongole, cioppino, and seafood risottos.",
  red_wine_vinaigrette:
    "Classic French pan-continental salad emulsion whisked from sharp aged red wine vinegar, extra-virgin olive oil, Dijon mustard, and aromatics—delivering brisk tannic acidity that cuts through bitter chicories, grilled steak salads, and roasted beets.",
  rose_water:
    "Fragrant culinary hydrosol steam-distilled from fresh damask rose petals (*Rosa × damascena*). Used drop by drop across Persian, Levantine, and Indian patisserie to perfume baklava syrups, rice puddings, falooda, lassi, and pistachio confections.",
  shrimp_paste:
    "Intensely savory Southeast Asian fermented condiment (*belacan*, *kapi*, *bagoong*) made from salted sun-dried krill or tiny shrimp. Toasted or bloomed in oil, its fierce funk transforms into deep, irreplaceable oceanic umami in curry pastes, sambals, and stir-fries.",
  pickled_vegetables:
    "Crisp vegetables preserved through lacto-fermentation or spiced vinegar brining, contributing bright lactic or acetic acidity, crunch, and palate-cleansing contrast alongside rich grilled meats, rice bowls, sandwiches, and charcuterie.",
  tomato_paste:
    "Double- or triple-concentrated cooked tomato solids reduced until thick and brick-red. Caramelizing (*pincé*) it briefly in hot fat before deglazing unlocks deep lycopene sweetness and roasted glutamate umami for ragùs, stocks, stews, and braises.",
  tomato_sauce:
    "Simmered purée of ripe plum tomatoes seasoned with aromatics and olive oil, providing bright sweet-tart acidity, natural pectin body, and savory glutamate richness across pastas, braised meats, shakshuka, and baked gratins.",
  clarified_butter:
    "Pure golden butterfat gently rendered to evaporate water and remove milk solids, raising its smoke point (~450°F / 232°C) for clean high-heat searing, seafood dipping, and stable emulsified sauces.",
  brown_butter:
    "Whole butter cooked past foaming until the sinking milk solids toast mahogany-brown (*beurre noisette*), releasing intoxicating hazelnut, toffee, and焦-caramel aromatics for sage pasta, skate wing, roasted winter squash, and financiers.",
  glutinous_rice:
    "Short- or long-grain waxy rice (*Oryza sativa var. glutinosa*) lacking amylose starch so grains cling together with a glossy, plump chew when steamed in bamboo baskets—central to Lao khao niao, mango sticky rice, and zongzi.",
  idli_rice:
    "Parboiled short-grain South Indian rice with firm, chalky endosperm formulated for wet-grinding with urad dal into airy, lactic-fermented idli steamed cakes and crisp golden dosas.",
  flattened_rice:
    "Parboiled paddy rice rolled flat into thin, papery flakes (*poha*) that rehydrate in seconds with a light rinse, retaining tender individual texture when tempered with mustard seeds, curry leaves, peanuts, and turmeric.",
  sushi_rice:
    "Plump Japanese *japonica* short-grain rice balanced between amylose and amylopectin so cooked grains stay distinct yet cohesive when fanned and seasoned warm with rice vinegar, sugar, and salt (*shari*).",
  rice_cakes:
    "Dense, chewy steamed or pounded rice dough cakes (*tteok* / *niangao*) prized for springy, sauce-clinging bounce in Korean tteokbokki, New Year soups, and savory stir-fries.",
  broken_rice:
    "Fractured jasmine rice grains (*gạo tấm*) separated during milling that cook up softer, faster-absorbing, and delicately fluffy—the signature base of Saigon *cơm tấm* with grilled lemongrass pork.",
  sweet_potato_noodles:
    "Translucent gray-amber Korean starch noodles (*dangmyeon*) extruded from sweet potato starch, celebrated for slippery, ultra-elastic chew that drinks up toasted sesame oil and soy sauce in japchae and hotpots.",
  glass_noodles:
    "Thread-fine transparent mung-bean starch vermicelli (*fensi* / *woon sen*) that turn silky-firm on soaking and simmering, absorbing aromatic broths, crab, garlic, and chili dressings.",
  rice_noodles:
    "Delicate ribbons or strands steamed and cut from rice-flour slurry, offering clean neutral sweetness and tender snap in pho, pad thai, laksa, and fresh herb noodle salads.",
  thick_rice_noodles:
    "Wide, chewy rice-flour ribbons or round vermicelli (*sen yai* / *bún bò Huế* noodles) built to stand up to fiery char-wok hei in pad see ew and robust lemongrass-beef broths.",
  coffee:
    "Roasted seeds of *Coffea arabica* or *robusta* brewed or ground as a deeply aromatic culinary bittering and roasting agent—amplifying chocolate desserts, tiramisù, dry spice rubs for brisket, and red-eye pan gravies.",
};

interface ArchetypeBlueprint {
  flavorPrimary: string[];
  flavorSecondary: string[];
  flavorNotesTemplate: (label: string) => string;
  methods: string[];
  cuisines: string[];
  usesTemplate: (label: string) => string[];
  tipsTemplate: (label: string) => string[];
  pairsComplementary: string[];
  pairsContrasting: string[];
  substitutions: string[];
  storageContainer: string;
  storageDuration: string;
  storageTemp: string;
  storageNotesTemplate: (label: string) => string;
}

const ARCHETYPES = {
  dried_chile: {
    flavorPrimary: ["smoky-sweet", "earthy"],
    flavorSecondary: ["fruity heat", "raisin-cocoa"],
    flavorNotesTemplate: (n) => `${n} builds rounded chile warmth, dried-fruit depth, and brick-red color without harsh raw capsaicin bite.`,
    methods: ["toast dry on comal", "rehydrate & purée", "infuse in oil", "grind"],
    cuisines: ["Mexican", "Southwestern", "Central American"],
    usesTemplate: (n) => [`${n} adobos and moles`, "braised meats & birria", "chili oil & salsa macha"],
    tipsTemplate: (n) => [`Stem, seed, and toast ${n} for 15–20 seconds per side just until fragrant—never blackened, which turns bitter.`, "Soak in hot broth for 15 minutes before blending into silky sauces."],
    pairsComplementary: ["garlic", "cumin", "Mexican oregano", "dark chocolate", "cinnamon", "pork"],
    pairsContrasting: ["lime juice", "queso fresco", "crema", "cilantro"],
    substitutions: ["ancho or guajillo chiles", "chipotle en adobo", "smoked paprika + cayenne"],
    storageContainer: "airtight jar away from light",
    storageDuration: "6–12 months",
    storageTemp: "cool, dry pantry",
    storageNotesTemplate: (n) => `pliable ${n} pods have the richest volatile oils; brittle pods are past peak.`,
  },
  fresh_chile: {
    flavorPrimary: ["bright heat", "vegetal"],
    flavorSecondary: ["grassy", "crisp"],
    flavorNotesTemplate: (n) => `${n} delivers immediate capsaicin heat paired with crisp green or fruity pepper aroma.`,
    methods: ["char & blister", "mince raw", "quick-pickle", "stir-fry"],
    cuisines: ["Mexican", "Southeast Asian", "Indian", "Caribbean"],
    usesTemplate: (n) => [`fresh salsas with ${n}`, "curries & stir-fries", "vinegar chili pickles"],
    tipsTemplate: (n) => [`Remove the white pith ribs inside ${n} if you want its fruity pepper aroma with gentler heat.`, "Char whole over open flame and steam in a covered bowl to slip off tough skins."],
    pairsComplementary: ["lime", "cilantro", "garlic", "tomato", "ginger", "coconut milk"],
    pairsContrasting: ["yogurt", "avocado", "mango", "honey"],
    substitutions: ["serrano pepper", "jalapeño", "bird's eye chili"],
    storageContainer: "breathable produce bag",
    storageDuration: "1–2 weeks",
    storageTemp: "refrigerator crisper",
    storageNotesTemplate: (n) => `Keep ${n} dry before refrigerating; freeze whole chiles for grating straight into hot pans.`,
  },
  spice_blend: {
    flavorPrimary: ["layered aromatic", "warming"],
    flavorSecondary: ["toasty", "savory-spiced"],
    flavorNotesTemplate: (n) => `${n} layers toasted whole-spice aromatics into a balanced regional seasoning chorus.`,
    methods: ["bloom in warm fat", "dry rub", "finish at table", "roast"],
    cuisines: ["Middle Eastern", "Indian", "North African", "Global"],
    usesTemplate: (n) => [`${n}-rubbed roasted proteins`, "spiced lentil & grain pilafs", "seasoned yogurt dips"],
    tipsTemplate: (n) => [`Bloom ${n} in warm oil or ghee for 30 seconds to wake fat-soluble aromatics, or sprinkle half at the end for top-note fragrance.`, "Balance concentrated spice blends with a squeeze of citrus and flaky salt."],
    pairsComplementary: ["garlic", "yogurt", "olive oil", "lemon", "lamb", "chickpeas"],
    pairsContrasting: ["pomegranate", "fresh mint", "cucumber"],
    substitutions: ["garam masala", "ras el hanout", "toasted cumin + coriander"],
    storageContainer: "opaque airtight tin or glass jar",
    storageDuration: "4–6 months",
    storageTemp: "cool, dark cabinet",
    storageNotesTemplate: (n) => `Heat and sunlight strip volatile terpenes from ${n}; keep away from the stove.`,
  },
  whole_or_ground_spice: {
    flavorPrimary: ["warm", "aromatic"],
    flavorSecondary: ["earthy", "resinous"],
    flavorNotesTemplate: (n) => `${n} releases concentrated essential oils when toasted or bloomed in fat, anchoring both savory braises and spiced baking.`,
    methods: ["dry-toast", "bloom in oil/ghee", "mortar-grind", "simmer whole"],
    cuisines: ["Indian", "Middle Eastern", "Mediterranean", "Southeast Asian"],
    usesTemplate: (n) => [`tempering (tadka) with ${n}`, "slow braises & pilafs", "spiced syrups & baking"],
    tipsTemplate: (n) => [`Warm ${n} gently until aromatic before grinding or adding liquids so essential oils disperse evenly.`, "Add ground forms a minute after alliums soften so moisture prevents scorching."],
    pairsComplementary: ["garlic", "ginger", "onion", "ghee", "cardamom", "black pepper"],
    pairsContrasting: ["lemon zest", "yogurt", "tamarind", "honey"],
    substitutions: ["toasted cumin", "coriander seed", "allspice"],
    storageContainer: "airtight dark glass jar",
    storageDuration: "6–12 months whole; 4–6 months ground",
    storageTemp: "cool, dry pantry",
    storageNotesTemplate: (n) => `Rub a pinch of ${n} between your fingers—vivid aroma signals active essential oils.`,
  },
  fresh_herb: {
    flavorPrimary: ["herbaceous", "bright"],
    flavorSecondary: ["green-floral", "citrusy-peppery"],
    flavorNotesTemplate: (n) => `${n} lifts rich dishes with volatile green aromatics that shine brightest when added just off the heat.`,
    methods: ["tear or chiffonade raw", "fold in off-heat", "blend into herb oil/salsa", "gentle infusion"],
    cuisines: ["Mediterranean", "Southeast Asian", "French", "Middle Eastern"],
    usesTemplate: (n) => [`finishing garnish with ${n}`, "bright green sauces & pestos", "herb salads & spring rolls"],
    tipsTemplate: (n) => [`Slice ${n} cleanly with a sharp knife rather than mashing so leaves stay vibrant green instead of blackening.`, "Save tender stems—finely minced, they pack intense aromatic flavor for soffrittos and dressings."],
    pairsComplementary: ["lemon", "olive oil", "garlic", "tomato", "goat cheese", "grilled fish"],
    pairsContrasting: ["chili flakes", "aged balsamic", "toasted nuts"],
    substitutions: ["flat-leaf parsley", "cilantro", "mint", "tarragon"],
    storageContainer: "loosely wrapped in damp towel inside zip bag, or stems in jar of water",
    storageDuration: "5–10 days",
    storageTemp: "refrigerator",
    storageNotesTemplate: (n) => `Wash and spin ${n} completely dry just before prepping so delicate leaves do not rot.`,
  },
  dried_herb: {
    flavorPrimary: ["earthy-herbal", "concentrated"],
    flavorSecondary: ["woody", "savory"],
    flavorNotesTemplate: (n) => `${n} offers concentrated, slow-releasing herbal depth suited to long simmers, marinades, and dry rubs.`,
    methods: ["crush between palms", "simmer in stocks & sauces", "roast rub", "infuse in oil"],
    cuisines: ["Mediterranean", "French", "Italian", "American"],
    usesTemplate: (n) => [`long-simmered sauces with ${n}`, "herb breadings & rubs", "bean & vegetable soups"],
    tipsTemplate: (n) => [`Crush ${n} between your palms as you add it to fracture dried oil glands and wake its aroma.`, "Use roughly one-third the volume of fresh herbs and add early so it rehydrates in cooking liquid."],
    pairsComplementary: ["olive oil", "garlic", "tomato", "lemon", "white beans", "roast chicken"],
    pairsContrasting: ["red wine vinegar", "capers", "feta"],
    substitutions: ["fresh herb equivalent (3× amount, added late)", "herbes de Provence"],
    storageContainer: "airtight jar away from stove steam",
    storageDuration: "6–9 months",
    storageTemp: "cool, dark pantry",
    storageNotesTemplate: (n) => `Replace ${n} once its olive-green hue fades to dusty gray-brown.`,
  },
  allium_veg: {
    flavorPrimary: ["pungent-savory", "sweet when cooked"],
    flavorSecondary: ["sulfurous raw", "caramelized"],
    flavorNotesTemplate: (n) => `${n} shifts from crisp, pungent bite when raw to mellow, jammy umami sweetness as slow heat caramelizes its natural sugars.`,
    methods: ["sweat gently", "caramelize", "roast whole", "shave raw & acid-macerate"],
    cuisines: ["French", "Italian", "Indian", "Chinese", "Global"],
    usesTemplate: (n) => [`aromatic soffritto / mirepoix with ${n}`, "pan sauces & braises", "quick-pickled salad toppers"],
    tipsTemplate: (n) => [`Sweat ${n} with a pinch of salt over medium-low heat to draw moisture and build sweetness without bitter scorching.`, "For milder raw bite in salads, soak thin slices in ice water or vinegar for 10 minutes."],
    pairsComplementary: ["butter", "olive oil", "thyme", "garlic", "beef", "mushrooms"],
    pairsContrasting: ["sherry vinegar", "lemon juice", "goat cheese"],
    substitutions: ["shallot", "yellow onion", "leeks"],
    storageContainer: "mesh bag or open basket with airflow",
    storageDuration: "3–8 weeks (bulbs) or 1 week refrigerated (green tops)",
    storageTemp: "cool, dark, dry pantry",
    storageNotesTemplate: (n) => `Store ${n} away from potatoes, whose moisture and ethylene gas trigger sprouting.`,
  },
  leafy_crucifer_veg: {
    flavorPrimary: ["vegetal", "earthy-sweet"],
    flavorSecondary: ["peppery-bitter", "mineral"],
    flavorNotesTemplate: (n) => `${n} balances mineral green bitterness with natural sugars that caramelize beautifully under high dry heat.`,
    methods: ["high-heat roast", "char-grill", "garlic sauté", "blanch & shock"],
    cuisines: ["Mediterranean", "Italian", "East Asian", "Southern American"],
    usesTemplate: (n) => [`charred ${n} with lemon & olive oil`, "garlic-chili stir-fries", "hearty bean & grain bowls"],
    tipsTemplate: (n) => [`Dry ${n} thoroughly after washing so high heat blisters and browns the edges instead of steaming them gray.`, "Finish cooked greens with acid (lemon or vinegar) and fat to round any pleasant bitterness."],
    pairsComplementary: ["garlic", "olive oil", "lemon", "anchovies", "parmesan", "chili flakes"],
    pairsContrasting: ["toasted pine nuts", "raisins", "balsamic glaze", "bacon"],
    substitutions: ["lacinato kale", "broccolini", "Swiss chard", "bok choy"],
    storageContainer: "unwashed in perforated produce bag with dry towel",
    storageDuration: "4–7 days",
    storageTemp: "refrigerator crisper",
    storageNotesTemplate: (n) => `Excess surface moisture wilts ${n}; wash right before cooking.`,
  },
  root_squash_veg: {
    flavorPrimary: ["earthy-sweet", "nutty"],
    flavorSecondary: ["starchy", "caramelized"],
    flavorNotesTemplate: (n) => `${n} concentrates dense natural starches and sugars into velvety sweetness when roasted or puréed.`,
    methods: ["roast at high heat", "braise in stock", "simmer & purée", "shave crisp"],
    cuisines: ["European", "Middle Eastern", "Japanese", "North American"],
    usesTemplate: (n) => [`caramelized roasted ${n}`, "velvety puréed soups", "autumn gratins & grain bowls"],
    tipsTemplate: (n) => [`Cut ${n} into even pieces and give them space on a preheated sheet pan for deep caramelized edges.`, "Balance natural root sweetness with warm spices, woody herbs, and a splash of sharp vinegar."],
    pairsComplementary: ["brown butter", "sage", "thyme", "maple", "nutmeg", "goat cheese"],
    pairsContrasting: ["apple cider vinegar", "pomegranate", "chili crisp", "yogurt"],
    substitutions: ["butternut squash", "carrot", "parsnip", "sweet potato"],
    storageContainer: "ventilated bin or crisper",
    storageDuration: "2–6 weeks",
    storageTemp: "cool, dark cellar or crisper",
    storageNotesTemplate: (n) => `Keep ${n} unpeeled until prep to lock in moisture and prevent oxidation.`,
  },
  sea_veg: {
    flavorPrimary: ["umami-marine", "briny"],
    flavorSecondary: ["mineral", "savory-sweet"],
    flavorNotesTemplate: (n) => `${n} contributes natural oceanic glutamates, clean sea minerality, and crisp or silky texture.`,
    methods: ["cold-soak infusion", "rehydrate for salads", "toast crisp", "simmer gently"],
    cuisines: ["Japanese", "Korean", "Coastal Asian"],
    usesTemplate: (n) => [`umami broths & miso soups with ${n}`, "sesame-dressed seaweed salads", "rice & noodle toppings"],
    tipsTemplate: (n) => [`Avoid boiling ${n} vigorously—gentle steeping extracts clean glutamate savoriness without mucilaginous bitterness.`, "Rehydrate dried sea vegetables in cool water for 5–10 minutes; they expand dramatically."],
    pairsComplementary: ["toasted sesame oil", "rice vinegar", "soy sauce", "tofu", "ginger", "cucumber"],
    pairsContrasting: ["yuzu or citrus", "chili oil", "toasted sesame seeds"],
    substitutions: ["wakame", "kombu", "nori"],
    storageContainer: "sealed moisture-proof pouch with desiccant",
    storageDuration: "12+ months",
    storageTemp: "cool, dry, dark pantry",
    storageNotesTemplate: (n) => `Humidity softens ${n} rapidly—reseal immediately after taking a portion.`,
  },
  general_veg: {
    flavorPrimary: ["fresh-vegetal", "crisp"],
    flavorSecondary: ["mildly sweet", "juicy"],
    flavorNotesTemplate: (n) => `${n} brings fresh moisture, crisp-tender texture, and clean vegetal brightness to savory dishes.`,
    methods: ["sauté", "roast", "grill", "slice raw"],
    cuisines: ["Mediterranean", "Asian", "Latin American", "Contemporary"],
    usesTemplate: (n) => [`quick-seared ${n} side dishes`, "fresh salads & slaws", "aromatic stir-fries"],
    tipsTemplate: (n) => [`Season ${n} just before high-heat cooking so cell walls stay snappy rather than weeping liquid early.`, "Pair cooked and raw textures together for lively contrast on the plate."],
    pairsComplementary: ["extra-virgin olive oil", "garlic", "lemon", "flaky sea salt", "fresh herbs"],
    pairsContrasting: ["aged cheese", "chili oil", "toasted nuts", "vinegar"],
    substitutions: ["zucchini", "bell pepper", "fennel", "asparagus"],
    storageContainer: "breathable crisper bag",
    storageDuration: "5–10 days",
    storageTemp: "refrigerator crisper",
    storageNotesTemplate: (n) => `Store ${n} away from ethylene-heavy ripening fruit to preserve snap.`,
  },
  fruit_card: {
    flavorPrimary: ["sweet-tart", "juicy"],
    flavorSecondary: ["floral-fruity", "bright"],
    flavorNotesTemplate: (n) => `${n} balances natural fruit sugars with organic acids and volatile floral esters for both sweet and savory contrast.`,
    methods: ["serve fresh", "macerate", "roast or grill", "reduce into compote/glaze"],
    cuisines: ["Mediterranean", "Tropical", "Patisserie", "Middle Eastern"],
    usesTemplate: (n) => [`seasonal tarts & compotes with ${n}`, "bright savory salads & salsas", "glazes, Shrubs & vinaigrettes"],
    tipsTemplate: (n) => [`A tiny pinch of salt and squeeze of citrus amplifies ${n}'s perceived sweetness and aroma.`, "Taste for ripeness before sweetening—peak-season fruit needs minimal added sugar."],
    pairsComplementary: ["honey", "vanilla", "mint", "yogurt", "mascarpone", "almonds"],
    pairsContrasting: ["aged cheese", "prosciutto", "black pepper", "balsamic vinegar", "chili"],
    substitutions: ["seasonal citrus, berry, or stone fruit of matching acidity"],
    storageContainer: "countertop until ripe, then unsealed bowl in refrigerator",
    storageDuration: "3–7 days ripe",
    storageTemp: "cool room temp or refrigerator",
    storageNotesTemplate: (n) => `Bring chilled ${n} back toward room temperature before serving so muted aromas open up.`,
  },
  cheese_dairy: {
    flavorPrimary: ["savory-lactic", "creamy"],
    flavorSecondary: ["nutty-umami", "tangy"],
    flavorNotesTemplate: (n) => `${n} contributes cultured milkfat richness, lactic tang, and savory glutamate depth as it warms or melts.`,
    methods: ["melt off-heat", "grate or crumble to finish", "bake into gratin", "serve tempered"],
    cuisines: ["Italian", "French", "Mediterranean", "Mexican"],
    usesTemplate: (n) => [`finishing pastas & risottos with ${n}`, "gratins, tarts & flatbreads", "composed salads & cheese boards"],
    tipsTemplate: (n) => [`Fold ${n} into sauces off direct heat so milk proteins emulsify smoothly instead of turning stringy or grainy.`, "Let chilled cheese sit 20–30 minutes before serving raw to unlock full aroma."],
    pairsComplementary: ["crusty bread", "olive oil", "black pepper", "roasted vegetables", "pasta", "eggs"],
    pairsContrasting: ["honey", "figs", "pickled onions", "crisp white wine", "acidic tomatoes"],
    substitutions: ["aged pecorino or gruyère (hard)", "feta or goat cheese (crumbly)", "mascarpone or crème fraîche (creamy)"],
    storageContainer: "wrapped in cheese/wax paper inside a loosely closed container",
    storageDuration: "1–2 weeks fresh; 3–6 weeks aged",
    storageTemp: "refrigerator cheese drawer",
    storageNotesTemplate: (n) => `Avoid tight plastic wrap on aged ${n}, which traps ammonia moisture; fresh brined cheeses keep best in clean brine.`,
  },
  plant_milk_bev: {
    flavorPrimary: ["creamy-mild", "lightly sweet"],
    flavorSecondary: ["toasty-nutty", "smooth"],
    flavorNotesTemplate: (n) => `${n} provides dairy-free emulsion body and gentle plant sweetness in beverages, porridges, batters, and curries.`,
    methods: ["simmer gently", "froth/steam", "blend", "bake"],
    cuisines: ["Contemporary", "Southeast Asian", "East Asian", "Plant-Based"],
    usesTemplate: (n) => [`creamy porridges & smoothies with ${n}`, "dairy-free baking & custards", "gentle soups & lattes"],
    tipsTemplate: (n) => [`Shake ${n} well before measuring so settled plant solids redistribute evenly.`, "Keep sauces at a gentle simmer rather than a hard boil to maintain a smooth emulsion."],
    pairsComplementary: ["oats", "coffee", "matcha", "vanilla", "cinnamon", "berries"],
    pairsContrasting: ["espresso", "dark chocolate", "lime"],
    substitutions: ["oat milk", "soy milk", "cashew milk", "coconut milk"],
    storageContainer: "sealed carton or glass bottle",
    storageDuration: "7–10 days after opening",
    storageTemp: "refrigerated once opened",
    storageNotesTemplate: (n) => `Unopened shelf-stable ${n} keeps in a cool pantry; refrigerate promptly once unsealed.`,
  },
  nut_seed_card: {
    flavorPrimary: ["nutty-toasty", "rich"],
    flavorSecondary: ["buttery", "earthy-sweet"],
    flavorNotesTemplate: (n) => `${n} delivers crunch, polyunsaturated richness, and toasted Maillard aroma that anchors both pestos and pastries.`,
    methods: ["toast dry in skillet/oven", "grind into paste/butter", "crush as garnish", "bake"],
    cuisines: ["Mediterranean", "Middle Eastern", "Southeast Asian", "Patisserie"],
    usesTemplate: (n) => [`toasted ${n} crunch on salads & noodles`, "pestos, romesco & nut sauces", "tarts, baklava & cookies"],
    tipsTemplate: (n) => [`Toast ${n} over medium-low heat, tossing frequently until golden at the core—carryover heat finishes browning off the burner.`, "Chop or grind after cooling so warm natural oils do not smear into paste prematurely."],
    pairsComplementary: ["honey", "olive oil", "garlic", "herbs", "dark chocolate", "citrus zest"],
    pairsContrasting: ["flaky sea salt", "pomegranate", "sharp greens", "chili"],
    substitutions: ["toasted almonds", "walnuts", "pistachios", "toasted sesame seeds"],
    storageContainer: "airtight glass jar",
    storageDuration: "3 months pantry; up to 12 months refrigerated/frozen",
    storageTemp: "refrigerator or freezer for peak freshness",
    storageNotesTemplate: (n) => `Unsaturated oils in ${n} oxidize quickly in warm kitchens—cold storage prevents rancidity.`,
  },
  oil_fat_card: {
    flavorPrimary: ["rich-unctuous", "lipid-rounding"],
    flavorSecondary: ["nutty or fruity", "aromatic carrier"],
    flavorNotesTemplate: (n) => `${n} conducts heat, carries fat-soluble spice aromatics across the palate, and rounds sharp acidity.`,
    methods: ["sear & sauté", "whisk into emulsions", "bloom spices", "drizzle to finish"],
    cuisines: ["Mediterranean", "Asian", "French", "Global"],
    usesTemplate: (n) => [`blooming aromatics in ${n}`, "vinaigrettes & Finishing drizzles", "roasting & pan-searing"],
    tipsTemplate: (n) => [`Match ${n} to heat level: save delicate unrefined/infused oils for finishing and use refined or clarified fats for high-heat searing.`, "Add oil to a preheated pan just before ingredients so it shimmers without smoking."],
    pairsComplementary: ["garlic", "flaky salt", "vinegar", "lemon", "fresh herbs", "crusty bread"],
    pairsContrasting: ["citrus juice", "wine vinegar", "bitter greens"],
    substitutions: ["extra-virgin olive oil (finishing)", "avocado or grapeseed oil (high heat)", "ghee"],
    storageContainer: "dark tinted bottle, tightly capped",
    storageDuration: "6–12 months",
    storageTemp: "cool, dark cupboard away from stove",
    storageNotesTemplate: (n) => `Light, heat, and oxygen degrade ${n}; keep tightly stoppered away from sunny counters.`,
  },
  vinegar_card: {
    flavorPrimary: ["bright-acidic", "tangy"],
    flavorSecondary: ["fermented-fruity", "clean"],
    flavorNotesTemplate: (n) => `${n} cuts richness with volatile acetic brightness, waking flat flavors at the finish of braises, salads, and sauces.`,
    methods: ["whisk into dressings", "deglaze hot pans", "quick-pickle", "splash to finish"],
    cuisines: ["French", "Italian", "East Asian", "Global"],
    usesTemplate: (n) => [`vinaigrettes & pan deglazing with ${n}`, "quick-pickled onions & vegetables", "brightening rich stews & beans"],
    tipsTemplate: (n) => [`Add a splash of ${n} right before serving—long boiling drives off delicate aromatic esters.`, "Start with ~1 part acid to 3 parts fat in dressings, adjusting to the sweetness of the vinegar."],
    pairsComplementary: ["extra-virgin olive oil", "shallot", "Dijon mustard", "honey", "fresh herbs"],
    pairsContrasting: ["rich braised meats", "butter", "avocado", "roasted roots"],
    substitutions: ["sherry vinegar", "apple cider vinegar", "rice vinegar", "lemon juice"],
    storageContainer: "glass bottle with non-reactive cap",
    storageDuration: "2+ years",
    storageTemp: "cool, dark pantry",
    storageNotesTemplate: (n) => `Acidity makes ${n} virtually self-preserving; cap tightly to prevent aroma evaporation.`,
  },
  stock_broth: {
    flavorPrimary: ["savory-umami", "aromatic"],
    flavorSecondary: ["mineral-rich", "rounded"],
    flavorNotesTemplate: (n) => `${n} supplies dissolved glutamates, aromatic backbone, and silky body wherever plain water would taste thin.`,
    methods: ["simmer soups & grains", "deglaze & reduce into pan sauce", "braise", "poach"],
    cuisines: ["French", "East Asian", "Italian", "Global"],
    usesTemplate: (n) => [`risottos, pilafs & soups built on ${n}`, "pan reductions & veloutés", "braising meats, beans & greens"],
    tipsTemplate: (n) => [`Wait until ${n} finishes reducing before final salting so condensed sauces never turn oversalted.`, "Skim foam gently during simmering and avoid a rolling boil to keep broths crystal-clear."],
    pairsComplementary: ["mirepoix", "garlic", "thyme", "bay leaf", "white wine", "butter"],
    pairsContrasting: ["lemon juice", "fresh herbs", "sherry vinegar"],
    substitutions: ["mushroom stock", "vegetable broth", "dashi"],
    storageContainer: "airtight container or frozen portion cubes",
    storageDuration: "4–5 days refrigerated; 4–6 months frozen",
    storageTemp: "refrigerated or frozen",
    storageNotesTemplate: (n) => `Chill ${n} uncovered until cold before sealing, and freeze 1-cup portions for quick pan sauces.`,
  },
  savory_seasoning: {
    flavorPrimary: ["umami-savory", "concentrated"],
    flavorSecondary: ["salty-tangy", "complex"],
    flavorNotesTemplate: (n) => `${n} packs concentrated fermented, saline, or aromatic umami that deepens marinades, glazes, and pan sauces.`,
    methods: ["whisk into marinades & glazes", "caramelize briefly in pan", "season broths", "drizzle/dip"],
    cuisines: ["East Asian", "Southeast Asian", "Mediterranean", "Global"],
    usesTemplate: (n) => [`stir-fry sauces & glazes with ${n}`, "umami marinades & dressings", "dipping sauces & noodle bowls"],
    tipsTemplate: (n) => [`Because ${n} carries concentrated salt or umami, add it before extra salt and taste after reducing.`, "Pair with aromatics (garlic, ginger, scallion) and a touch of acid or sweetness for full three-dimensional balance."],
    pairsComplementary: ["garlic", "ginger", "scallions", "sesame oil", "rice vinegar", "lime"],
    pairsContrasting: ["honey or palm sugar", "fresh herbs", "crisp cucumber"],
    substitutions: ["soy sauce / tamari", "miso paste", "Worcestershire sauce"],
    storageContainer: "original sealed bottle or glass jar",
    storageDuration: "3–12 months after opening",
    storageTemp: "refrigerated after opening (for pastes/sauces) or cool pantry",
    storageNotesTemplate: (n) => `Wipe rims clean and keep ${n} sealed so surface oxidation does not dull its savory punch.`,
  },
  sweetener_card: {
    flavorPrimary: ["sweet", "caramel-rounded"],
    flavorSecondary: ["floral or molasses", "browning-active"],
    flavorNotesTemplate: (n) => `${n} provides sweetness alongside moisture retention, caramelization chemistry, and counterbalance to sharp acid or heat.`,
    methods: ["dissolve into syrups & glazes", "cream with fat", "caramelize", "balance savory sauces"],
    cuisines: ["Patisserie", "Global Baking", "Southeast Asian", "American"],
    usesTemplate: (n) => [`baked goods & custards sweetened with ${n}`, "glazes, caramels & simple syrups", "balancing spicy-sour dressings"],
    tipsTemplate: (n) => [`Account for hygroscopic moisture and browning speed when swapping ${n} for white granulated sugar in baking.`, "A tiny pinch in savory tomato, chili, or vinegar sauces rounds harsh edges without tasting sugary."],
    pairsComplementary: ["vanilla", "cinnamon", "butter", "flaky sea salt", "roasted nuts", "espresso"],
    pairsContrasting: ["lemon or lime juice", "dark cocoa", "tangy yogurt", "chili"],
    substitutions: ["maple syrup", "honey", "brown sugar", "coconut/palm sugar"],
    storageContainer: "airtight moisture-proof jar",
    storageDuration: "12–24 months",
    storageTemp: "cool, dry pantry",
    storageNotesTemplate: (n) => `Seal ${n} tightly against kitchen humidity to prevent clumping or fermentation.`,
  },
  cooking_wine_spirit: {
    flavorPrimary: ["aromatic-vinous", "complex"],
    flavorSecondary: ["fruity-acidic or oaky", "warming"],
    flavorNotesTemplate: (n) => `${n} unlocks alcohol-soluble flavor compounds in tomatoes, aromatics, and browned fond while leaving behind concentrated fruit, oak, or botanical depth.`,
    methods: ["deglaze browned fond", "simmer & reduce by half", "flambé carefully", "macerate fruit"],
    cuisines: ["French", "Italian", "Chinese", "Patisserie"],
    usesTemplate: (n) => [`pan sauces & braises deglazed with ${n}`, "savory reductions & gravies", "macerated fruit & pastry syrups"],
    tipsTemplate: (n) => [`Simmer ${n} briskly for 1–2 minutes after deglazing so harsh raw alcohol evaporates, leaving pure aroma.`, "Cook only with wines and spirits clean enough to sip—reduction concentrates flaws as well as flavor."],
    pairsComplementary: ["shallots", "butter", "garlic", "thyme", "mushrooms", "cream"],
    pairsContrasting: ["dark chocolate", "citrus peel", "aged cheese"],
    substitutions: ["dry vermouth", "dry sherry", "stock + splash of wine vinegar"],
    storageContainer: "tightly corked/capped glass bottle",
    storageDuration: "1–2 weeks refrigerated (table wine); 6+ months pantry (fortified/spirits)",
    storageTemp: "cool, dark cabinet (or refrigerator for opened table wines)",
    storageNotesTemplate: (_n) => `Store opened table wines chilled to slow oxidation; fortified wines and spirits keep well tightly stoppered in a dark cupboard.`,
  },
  tea_coffee_bev: {
    flavorPrimary: ["roasted or vegetal-bitter", "aromatic"],
    flavorSecondary: ["tannic", "complex"],
    flavorNotesTemplate: (n) => `${n} lends aromatic bitterness, roasted or grassy complexity, and delicate tannin structure to infusions, desserts, and rubs.`,
    methods: ["steep at controlled warmth", "infuse into cream/milk", "grind into rubs/batters", "whisk"],
    cuisines: ["East Asian", "Italian", "Middle Eastern", "Patisserie"],
    usesTemplate: (n) => [`infused custards, ganaches & ice creams with ${n}`, "hot or iced brewed infusions", "savory smoking mixes & spice rubs"],
    tipsTemplate: (n) => [`Avoid over-steeping or scorching ${n} with rolling-boil water, which pulls harsh astringent tannins over sweet aromatics.`, "Steep directly in warm cream or milk for 15–20 minutes, then strain, to perfume pastry bases cleanly."],
    pairsComplementary: ["milk or oat milk", "dark chocolate", "cardamom", "honey", "vanilla", "citrus"],
    pairsContrasting: ["flaky salt", "tart berries", "ginger"],
    substitutions: ["espresso powder", "loose-leaf green or black tea"],
    storageContainer: "opaque, airtight tin away from strong odors",
    storageDuration: "3–6 months",
    storageTemp: "cool, dry, dark pantry",
    storageNotesTemplate: (n) => `${n} readily absorbs nearby spice aromas—store sealed in its own opaque tin.`,
  },
  legume_pulse: {
    flavorPrimary: ["earthy-nutty", "savory"],
    flavorSecondary: ["creamy-starchy", "mild"],
    flavorNotesTemplate: (n) => `${n} cooks down into creamy, protein-rich tenderness that absorbs aromatics, smoky spices, and herb-infused fats.`,
    methods: ["soak & gentle simmer", "pressure-cook", "braise with aromatics", "mash or crisp-roast"],
    cuisines: ["Indian", "Mediterranean", "Middle Eastern", "Latin American"],
    usesTemplate: (n) => [`spiced dals, stews & soups with ${n}`, "creamy bean dips & purées", "warm Mediterranean grain-legume salads"],
    tipsTemplate: (n) => [`Salt soaking and simmering water lightly so ${n} skins stay supple and interiors turn buttery rather than chalky.`, "Hold acidic ingredients (tomatoes, vinegar, lemon) until beans are fully tender so pectin in the skins softens properly."],
    pairsComplementary: ["garlic", "cumin", "olive oil", "bay leaf", "onion", "coriander"],
    pairsContrasting: ["lemon juice", "pickled chiles", "cilantro", "yogurt"],
    substitutions: ["chickpeas", "cannellini beans", "lentils", "black beans"],
    storageContainer: "airtight glass jar",
    storageDuration: "12–18 months dry; 4 days cooked refrigerated",
    storageTemp: "cool, dark pantry",
    storageNotesTemplate: (n) => `Older dried ${n} take longer to soften—buy from high-turnover purveyors when possible.`,
  },
  plant_protein: {
    flavorPrimary: ["mild-savory", "umami-absorbent"],
    flavorSecondary: ["nutty-fermented", "clean"],
    flavorNotesTemplate: (n) => `${n} acts as a structural, protein-dense canvas that crisps golden outside while soaking up bold marinades and sauces.`,
    methods: ["press & pan-sear", "high-heat roast", "simmer in broth/braise", "crumble & brown"],
    cuisines: ["East Asian", "Southeast Asian", "Plant-Based", "Global"],
    usesTemplate: (n) => [`crispy glazed ${n} stir-fries`, "simmered curries, mapo & hotpots", "marinated bowls & sandwiches"],
    tipsTemplate: (n) => [`Blot or press excess surface moisture from ${n} and dust lightly with cornstarch before searing for a shatteringly crisp crust.`, "Simmer briefly in salted water before marinating so internal pores open and draw flavor deep inside."],
    pairsComplementary: ["soy sauce", "ginger", "garlic", "toasted sesame oil", "scallions", "chili crisp"],
    pairsContrasting: ["rice vinegar", "lime", "pickled radish", "fresh cilantro"],
    substitutions: ["firm tofu", "tempeh", "seitan", "king oyster mushrooms"],
    storageContainer: "sealed container (submerged in fresh water for open tofu)",
    storageDuration: "3–5 days opened refrigerated; 2 months frozen",
    storageTemp: "refrigerated",
    storageNotesTemplate: (n) => `Change soaking water daily on opened ${n}, or freeze and thaw to create a meaty, sauce-sponging lattice.`,
  },
  animal_protein: {
    // IMPORTANT: zero uncited °F/°C numbers per culinaryCard.test.ts safety contract!
    flavorPrimary: ["savory-umami", "rich"],
    flavorSecondary: ["caramelized-Maillard", "succulent"],
    flavorNotesTemplate: (n) => `${n} develops deep Maillard savoriness under dry heat and rich, gelatinous tenderness when gently braised or poached.`,
    methods: ["pat dry & pan-sear", "roast or grill", "gentle braise", "poach"],
    cuisines: ["French", "Mediterranean", "East Asian", "Latin American"],
    usesTemplate: (n) => [`pan-seared or grilled ${n} mains`, "aromatic braises & stews", "skewers, stir-fries & rich broths"],
    tipsTemplate: (n) => [`Pat ${n} completely dry with paper towels and season ahead so surface moisture evaporates for rapid golden browning.`, "Rest briefly after cooking so internal juices redistribute evenly before slicing."],
    pairsComplementary: ["garlic", "thyme", "rosemary", "black pepper", "butter", "shallot"],
    pairsContrasting: ["lemon", "wine vinegar", "capers", "chimichurri", "mustard"],
    substitutions: ["comparable cut of matching fat & connective-tissue content"],
    storageContainer: "sealed tray on lowest refrigerator shelf",
    storageDuration: "1–2 days fresh (seafood/poultry) or 3–4 days (cuts); 2–3 months frozen",
    storageTemp: "coldest bottom shelf of refrigerator",
    storageNotesTemplate: (n) => `Keep ${n} well-wrapped on a rimmed plate on the bottom shelf to prevent cross-contact.`,
  },
  noodle_pasta: {
    flavorPrimary: ["clean-wheaty or starchy", "sauce-clinging"],
    flavorSecondary: ["subtle sweetness", "springy"],
    flavorNotesTemplate: (n) => `${n} provides springy chew and surface starch that emulsifies cooking liquids into glossy, clinging sauces.`,
    methods: ["boil in salted water", "finish tossing in pan sauce", "stir-fry over high heat", "rinse cold for salads"],
    cuisines: ["Italian", "Chinese", "Japanese", "Korean", "Southeast Asian"],
    usesTemplate: (n) => [`pan-emulsified ${n} dishes`, "high-heat wok noodle stir-fries", "aromatic noodle soups & chilled salads"],
    tipsTemplate: (n) => [`Pull ${n} a minute shy of tender and finish cooking directly in the sauce with a splash of starchy cooking water.`, "For Asian stir-fried or cold noodles, rinse briefly under cool water and toss with a drop of sesame or neutral oil to prevent sticking."],
    pairsComplementary: ["garlic", "olive or sesame oil", "scallions", "parmesan or soy sauce", "black pepper"],
    pairsContrasting: ["chili oil", "lemon zest", "rice vinegar", "crisp greens"],
    substitutions: ["spaghetti / bucatini (wheat)", "rice noodles or soba (Asian)"],
    storageContainer: "airtight canister (dried) or sealed wrap (fresh)",
    storageDuration: "12–24 months dried; 2–3 days fresh refrigerated",
    storageTemp: "cool dry pantry (dried) or refrigerator (fresh)",
    storageNotesTemplate: (n) => `Keep dried ${n} dry and dark; dust fresh noodles with starch and freeze if holding past a couple of days.`,
  },
  flour_starch: {
    flavorPrimary: ["neutral-grainy", "mildly nutty"],
    flavorSecondary: ["clean-starchy", "structural"],
    flavorNotesTemplate: (n) => `${n} governs crumb structure, crisp coatings, and glossy sauce thickening through starch gelatinization and protein hydration.`,
    methods: ["whisk into batters/doughs", "cold-water slurry thicken", "dredge & crisp-fry", "bake"],
    cuisines: ["Global Baking", "French", "East Asian", "Latin American"],
    usesTemplate: (n) => [`breads, batters & pastries with ${n}`, "crisp fry coatings & dredges", "velvety thickened sauces & gravies"],
    tipsTemplate: (n) => [`Weigh ${n} on a digital scale (or fluff, spoon, and level) rather than scooping, which packs up to 25% extra flour.`, "For pure starches, always whisk into cold liquid before hitting a hot pan to prevent instant lumps."],
    pairsComplementary: ["butter", "eggs", "milk", "yeast", "salt", "olive oil"],
    pairsContrasting: ["buttermilk", "citrus zest", "fermented starters"],
    substitutions: ["all-purpose flour", "rice flour (gluten-free crispness)", "cornstarch or arrowroot (thickening)"],
    storageContainer: "airtight bin away from heat and moisture",
    storageDuration: "6–12 months (white/starch); 3–6 months refrigerated (whole-grain)",
    storageTemp: "cool, dry pantry (chill whole-grain flours)",
    storageNotesTemplate: (n) => `Whole-grain ${n} contains natural germ oils—refrigerate or freeze if storing past a few months.`,
  },
  bread_pastry: {
    flavorPrimary: ["toasty-yeasted", "wheaty"],
    flavorSecondary: ["crust-caramelized", "buttery or tangy"],
    flavorNotesTemplate: (n) => `${n} offers crisp Maillard crust and tender, sauce-soaking crumb for sandwiches, panzanellas, tarts, and wraps.`,
    methods: ["toast or grill", "bake until golden", "tear & crisp for croutons", "wrap & fill"],
    cuisines: ["French", "Italian", "Middle Eastern", "Mexican", "Global"],
    usesTemplate: (n) => [`toasted ${n} tartines, sandwiches & wraps`, "panzanella, ribollita & strata", "filled pastries & crisp accompaniments"],
    tipsTemplate: (n) => [`Revive day-old ${n} with a light mist of water and a few minutes in a hot oven to re-crisp the crust.`, "Keep pastry doughs and wrappers covered with a barely damp towel during assembly so edges do not crack."],
    pairsComplementary: ["cultured butter", "extra-virgin olive oil", "garlic", "aged cheese", "cured meats", "herbs"],
    pairsContrasting: ["vinegar-dressed tomatoes", "pickles", "sharp mustard"],
    substitutions: ["sourdough boule", "baguette", "pita or flatbread"],
    storageContainer: "paper bag or bread box at room temp; airtight wrap for freezer",
    storageDuration: "2–3 days room temp; up to 2 months frozen",
    storageTemp: "room temperature or freezer (never refrigerator, which stales starch)",
    storageNotesTemplate: (n) => `Refrigeration accelerates starch retrogradation in ${n}—slice and freeze instead, then toast from frozen.`,
  },
  whole_grain_rice: {
    flavorPrimary: ["nutty-earthy", "starchy-sweet"],
    flavorSecondary: ["toasty", "clean"],
    flavorNotesTemplate: (n) => `${n} cooks into fragrant, separate or comforting creamy grains that anchor bowls, pilafs, and braises.`,
    methods: ["rinse & absorption-simmer", "toast dry before simmering", "pilaf", "porridge/risotto"],
    cuisines: ["Asian", "Middle Eastern", "Mediterranean", "Latin American"],
    usesTemplate: (n) => [`steamed ${n} & aromatic pilafs`, "grain salads & stuffed vegetables", "creamy porridges & risottos"],
    tipsTemplate: (n) => [`Rinse ${n} until water runs mostly clear to remove loose surface starch for fluffy, distinct grains.`, "Let cooked grains rest covered off the heat for 10 minutes before fluffing with a fork so moisture equalizes."],
    pairsComplementary: ["stock", "garlic", "onion", "butter or olive oil", "fresh herbs", "toasted nuts"],
    pairsContrasting: ["lemon juice", "pomegranate", "pickled vegetables", "yogurt"],
    substitutions: ["jasmine or basmati rice", "farro", "quinoa", "barley"],
    storageContainer: "airtight jar or bin",
    storageDuration: "12–24 months white/polished; 6 months whole-grain",
    storageTemp: "cool, dry pantry",
    storageNotesTemplate: (n) => `Cool cooked ${n} quickly and refrigerate within an hour in shallow containers.`,
  },
  pantry_functional: {
    flavorPrimary: ["clean-functional", "subtle"],
    flavorSecondary: ["structural", "aromatic-lift"],
    flavorNotesTemplate: (n) => `${n} works in small, precise ratios to drive leavening, gelation, fermentation, or concentrated aromatic lift.`,
    methods: ["measure precisely by weight/spoon", "whisk into dry or cold phase", "hydrate/bloom", "fold in"],
    cuisines: ["Baking & Patisserie", "Modernist", "Global"],
    usesTemplate: (n) => [`leavening, gelling or perfuming batters with ${n}`, "gluten-free & pastry structure", "stabilized sauces, foams & confections"],
    tipsTemplate: (n) => [`Measure ${n} accurately—functional leaveners, hydrocolloids, and extracts shift texture dramatically with extra grams.`, "Check freshness on leaveners and yeasts before committing expensive pastry ingredients."],
    pairsComplementary: ["flour", "sugar", "butter", "milk", "eggs", "citrus"],
    pairsContrasting: ["buttermilk", "cocoa", "salt"],
    substitutions: ["see recipe-specific functional ratio equivalent"],
    storageContainer: "original airtight jar or tin",
    storageDuration: "6–18 months",
    storageTemp: "cool, dry, dark cupboard (refrigerate live yeasts once opened)",
    storageNotesTemplate: (n) => `Date ${n} when opened and keep tightly sealed away from steam.`,
  },
} satisfies Readonly<Record<string, ArchetypeBlueprint>>;

function pickArchetype(
  slug: string,
  name: string,
  category: CanonicalCategory,
  subcategory: string,
): ArchetypeBlueprint {
  const text = `${slug} ${name} ${subcategory}`.toLowerCase();

  if (category === "spice") {
    if (/(ancho|guajillo|pasilla|mulato|cascabel|chilhuacle|chipotle|dried_red_chil|chili_flake|pepper_flake|aleppo|gochugaru|bydagi)/.test(text)) {
      return ARCHETYPES.dried_chile;
    }
    if (/(habanero|scotch_bonnet|serrano|bird_s_eye|thai_chil|green_chil|red_chil|chili_pepper)/.test(text)) {
      return ARCHETYPES.fresh_chile;
    }
    if (/(masala|blend|powder|five_spice|ras_el_hanout|za_atar|berbere|dukkah|togarashi|baharat|jerk|creole|cajun|shawarma|mitmita|hawaij|tajin|herbes_de_provence)/.test(text) && !/(cayenne|turmeric|sichuan|garlic|onion)_powder/.test(text)) {
      return ARCHETYPES.spice_blend;
    }
    return ARCHETYPES.whole_or_ground_spice;
  }

  if (category === "culinary_herb") {
    if (/(dried|kasuri_methi|bay_leaf|laurel)/.test(text)) return ARCHETYPES.dried_herb;
    return ARCHETYPES.fresh_herb;
  }

  if (category === "vegetable") {
    if (/(onion|garlic|shallot|scallion|leek|chive)/.test(text)) return ARCHETYPES.allium_veg;
    if (/(kombu|wakame|nori|hijiki|hiziki|arame|dulse|seaweed|gim)/.test(text)) return ARCHETYPES.sea_veg;
    if (/(kale|spinach|chard|arugula|collard|cabbage|broccoli|cauliflower|brussels|rapini|watercress|chicory|radicchio|endive|puntarelle|treviso|dandelion|mesclun|lettuce|bok_choy|microgreen)/.test(text)) {
      return ARCHETYPES.leafy_crucifer_veg;
    }
    if (/(carrot|beet|radish|daikon|parsnip|turnip|celeriac|burdock|potato|squash|pumpkin|kabocha|artichoke|taro|yam|chestnut|horseradish|ginseng)/.test(text)) {
      return ARCHETYPES.root_squash_veg;
    }
    return ARCHETYPES.general_veg;
  }

  if (category === "fruit") return ARCHETYPES.fruit_card;
  if (category === "dairy") return ARCHETYPES.cheese_dairy;
  if (category === "nut_seed") return ARCHETYPES.nut_seed_card;
  if (category === "oil") return ARCHETYPES.oil_fat_card;
  if (category === "vinegar") return ARCHETYPES.vinegar_card;
  if (category === "sweetener") return ARCHETYPES.sweetener_card;

  if (category === "seasoning") {
    if (/(stock|broth|dashi|clam_juice)/.test(text)) return ARCHETYPES.stock_broth;
    return ARCHETYPES.savory_seasoning;
  }

  if (category === "beverage") {
    if (/(oat_milk|almond_milk|cashew_milk|soy_milk|soymilk|coconut_milk)/.test(text)) return ARCHETYPES.plant_milk_bev;
    if (/(wine|sake|sherry|brandy|cognac|rum|vodka|marnier|madeira|marsala|kahlua|campari)/.test(text)) return ARCHETYPES.cooking_wine_spirit;
    return ARCHETYPES.tea_coffee_bev;
  }

  if (category === "protein") {
    if (/(bean|lentil|chickpea|pea|dal|gram|borlotti|cannellini|haricot|tarbais|gigantes|edamame|natto|lupin|fava)/.test(text)) {
      return ARCHETYPES.legume_pulse;
    }
    if (/(tofu|tempeh|seitan|plant_based|textured_vegetable|jackfruit)/.test(text)) {
      return ARCHETYPES.plant_protein;
    }
    return ARCHETYPES.animal_protein;
  }

  if (category === "grain") {
    if (/(noodle|pasta|spaghetti|macaroni|udon|soba|ramen|vermicelli|orzo|ditalini|pici|tonnarelli|fideo|bowtie|farfalle|fusilli|dangmyeon|somyeon|naengmyeon|jajangmyeon|shirataki|cao_lau|sev)/.test(text)) {
      return ARCHETYPES.noodle_pasta;
    }
    if (/(flour|starch|cornmeal|semolina|masa_harina|pancake_mix|kuzu|tapioca)/.test(text)) {
      return ARCHETYPES.flour_starch;
    }
    if (/(bread|bun|roll|baguette|brioche|croissant|pastry|dough|crust|phyllo|kataifi|wonton|gyoza|mandu|pita|tortilla|flatbread|shrak|puri|papadam|cracker|biscotti|ladyfinger|crouton|panko|breadcrumb)/.test(text)) {
      return ARCHETYPES.bread_pastry;
    }
    return ARCHETYPES.whole_grain_rice;
  }

  return ARCHETYPES.pantry_functional;
}

/**
 * Patterns marking folder-stamped or generator-stamped filler values that must
 * be replaced with authentic ingredient-specific culinary information.
 */
const BOILERPLATE_TEXT_RE =
  /Coverage entry generated from recipe corpus|Store based on ingredient subtype|Check package for specific shelf life|mix, fold, bloom, dissolve|Measure carefully|A seasoning; add it gradually and taste as you go|Season in layers and taste as you build the dish|Season in layers rather than all at once|Use as liquid base in reductions, braises, or cocktails|Warm or chill to optimal serving temperature|Salt 10-15 min before cooking to draw moisture|Store unwashed; wash just before use|Add fresh herbs at the end of cooking to preserve volatile oils|Fresh dairy: 5-10 days; aged cheese: weeks to months|Acid and heat cause separation; temper carefully|Bloom in fat or dry-toast briefly to activate aromatics|Ripeness drives use: firm\/underripe|Absorbs surrounding flavors; gains complexity via toasting|Heat below smoke point for frying; finish raw|Brown in dry heat for Maillard, then finish gently|A grain or starch; rinse and cook it in the right ratio|Concentrated dried spice; bloom or toast it to release|A protein component; cook it to a safe internal temperature|A recipe component; follow its role and quantity/i;

function isBoilerplateObject(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  const serialized = JSON.stringify(val);
  if (serialized === "{}" || serialized === "[]") return true;
  if (BOILERPLATE_TEXT_RE.test(serialized)) return true;
  if (
    serialized.includes('["salt","acid","fat"]') ||
    serialized.includes('["oil","acid","alliums","herbs"]') ||
    serialized.includes('["onion","garlic","oil","salt","complementary spices"]') ||
    serialized.includes('["citrus","herbs","spices"]') ||
    serialized.includes('["olive oil","lemon","garlic","butter","tomato"]') ||
    serialized.includes('["olive oil","garlic","salt","lemon","herbs"]') ||
    serialized.includes('["citrus","honey","vanilla","dairy","mint"]') ||
    serialized.includes('["butter","olive oil","stock","herbs","alliums"]') ||
    serialized.includes('["acid","salt","herbs","garlic"]') ||
    serialized.includes('["salt","fat","acid","herbs","garlic"]') ||
    serialized.includes('["base ingredient","salt","acid"]')
  ) {
    return true;
  }
  return false;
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

function normalizeRawCategory(rawCat: string): CanonicalCategory {
  const c = rawCat.trim().toLowerCase();
  switch (c) {
    case "vegetable":
    case "vegetables":
      return "vegetable";
    case "fruit":
    case "fruits":
      return "fruit";
    case "culinary_herb":
    case "herb":
    case "herbs":
    case "medicinal herb":
    case "medicinal_herb":
      return "culinary_herb";
    case "spice":
    case "spices":
      return "spice";
    case "protein":
    case "proteins":
    case "meat":
    case "meats":
    case "poultry":
    case "seafood":
    case "legumes":
    case "eggs":
      return "protein";
    case "grain":
    case "grains":
    case "bakery":
      return "grain";
    case "dairy":
      return "dairy";
    case "nut_seed":
    case "nuts":
    case "nut":
    case "seeds":
    case "seed":
      return "nut_seed";
    case "oil":
    case "oils":
      return "oil";
    case "vinegar":
    case "vinegars":
      return "vinegar";
    case "seasoning":
    case "seasonings":
    case "salt":
    case "mineral salt":
    case "condiment":
    case "condiments":
      return "seasoning";
    case "sweetener":
    case "sweeteners":
      return "sweetener";
    case "beverage":
    case "beverages":
      return "beverage";
    default:
      return "misc";
  }
}

/**
 * Resolve canonical category + subcategory for any ingredient record.
 */
export function resolveCanonicalTaxonomy(
  key: string,
  name: string,
  rawCategory: string | undefined,
  rawSubcategory: string | undefined,
): TaxonomyOverride {
  const kNorm = normKey(key);
  const nNorm = normKey(name);
  const explicit = TAXONOMY_OVERRIDES[kNorm] ?? TAXONOMY_OVERRIDES[nNorm];
  if (explicit) return explicit;

  return {
    category: normalizeRawCategory(rawCategory ?? "misc"),
    subcategory: rawSubcategory ?? "",
  };
}

function selectRotatedSubset(
  pool: readonly string[],
  seed: string,
  count: number,
): string[] {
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
  const extra: string[] = [];
  if (qLower.some((q) => q.includes("crisp") || q.includes("crunchy"))) {
    extra.push(`finish with ${cleanLabel} for crunch`);
  } else if (qLower.some((q) => q.includes("aromatic") || q.includes("fragrant"))) {
    extra.push(`bloom or infuse ${cleanLabel} gently`);
  } else if (qLower.some((q) => q.includes("rich") || q.includes("creamy"))) {
    extra.push(`fold ${cleanLabel} in at the finish`);
  } else {
    extra.push(`incorporate ${cleanLabel} in balanced layers`);
  }
  return [...baseMethods.slice(0, 3), ...extra];
}

/**
 * Curate an ingredient record in place / shallow-copy with canonical taxonomy,
 * repaired copy-pasted descriptions, and rich ingredient-specific culinary info
 * whenever source fields hold generic template filler.
 */
export function curateIngredientRecord<T extends object>(
  key: string,
  rawRecord: T,
): T {
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(rawRecord));
  const rawName = typeof record.name === "string" && record.name.length > 0 ? record.name : key;
  const rawCategory = typeof record.category === "string" ? record.category : undefined;
  const rawSubcategory =
    typeof record.subcategory === "string" && record.subcategory.length > 0
      ? record.subcategory
      : typeof record.subCategory === "string"
        ? record.subCategory
        : "";

  const { category, subcategory } = resolveCanonicalTaxonomy(
    key,
    rawName,
    rawCategory,
    rawSubcategory,
  );

  const kNorm = normKey(key);
  const nNorm = normKey(rawName);
  const curatedDesc = DESCRIPTION_OVERRIDES[kNorm] ?? DESCRIPTION_OVERRIDES[nNorm];

  const cleanLabel = humanizeLabel(rawName);
  const bp = pickArchetype(kNorm, cleanLabel, category, subcategory);

  const patch: Record<string, unknown> = {
    category,
    ...(subcategory ? { subcategory, subCategory: subcategory } : {}),
    ...(curatedDesc ? { description: curatedDesc } : {}),
  };

  const existingQualities = Array.isArray(record.qualities)
    ? record.qualities.filter((q): q is string => typeof q === "string" && q.length > 0)
    : [];
  const originCuisines = Array.isArray(record.origin)
    ? record.origin
        .filter(
          (o): o is string =>
            typeof o === "string" &&
            o.length > 0 &&
            !/worldwide|various|global/i.test(o),
        )
        .slice(0, 2)
    : [];

  // Upgrade boilerplate culinaryProfile while preserving genuinely authored ones
  if (isBoilerplateObject(record.culinaryProfile)) {
    const rotatedCuisines = selectRotatedSubset(bp.cuisines, kNorm, 3);
    patch.culinaryProfile = {
      flavorProfile: {
        primary: bp.flavorPrimary,
        secondary:
          existingQualities.length > 0
            ? [...new Set([...existingQualities.slice(0, 2), ...bp.flavorSecondary])].slice(0, 3)
            : bp.flavorSecondary,
        notes: bp.flavorNotesTemplate(cleanLabel),
      },
      cookingMethods: specificMethodPhrase(bp.methods, cleanLabel, existingQualities),
      cuisineAffinity:
        originCuisines.length > 0
          ? [...new Set([...originCuisines, ...rotatedCuisines])].slice(0, 4)
          : rotatedCuisines,
      preparationTips: bp.tipsTemplate(cleanLabel),
    };
  }

  // Ensure concrete culinaryApplications (`commonUses`) is populated
  if (isBoilerplateObject(record.culinaryApplications)) {
    patch.culinaryApplications = {
      commonUses: bp.usesTemplate(cleanLabel),
    };
  }

  // Upgrade boilerplate pairingRecommendations
  if (isBoilerplateObject(record.pairingRecommendations)) {
    const authoredAffinities = Array.isArray(record.affinities)
      ? record.affinities.filter(
          (a): a is string => typeof a === "string" && a.length > 0,
        )
      : [];
    const rotatedComp = selectRotatedSubset(
      bp.pairsComplementary.filter((p) => p.toLowerCase() !== cleanLabel.toLowerCase()),
      kNorm,
      4,
    );
    const rotatedContrast = selectRotatedSubset(
      bp.pairsContrasting.filter((p) => p.toLowerCase() !== cleanLabel.toLowerCase()),
      `${kNorm}:contrast`,
      2,
    );
    patch.pairingRecommendations = {
      complementary:
        authoredAffinities.length >= 2
          ? [...new Set([...authoredAffinities, ...rotatedComp])].slice(0, 5)
          : rotatedComp,
      contrasting: rotatedContrast,
      toAvoid: [],
    };
  }

  // Populate substitutions when missing so CulinaryCard + Dossier show real substitutes
  if (!record.substitutions || (Array.isArray(record.substitutions) && record.substitutions.length === 0)) {
    patch.substitutions = bp.substitutions.filter(
      (s) => s.toLowerCase() !== cleanLabel.toLowerCase(),
    );
  }

  // Upgrade boilerplate storage guidance
  if (isBoilerplateObject(record.storage)) {
    patch.storage = {
      container: bp.storageContainer,
      duration: bp.storageDuration,
      temperature: bp.storageTemp,
      notes: bp.storageNotesTemplate(cleanLabel),
    };
  }

  return Object.assign({}, rawRecord, patch);
}
