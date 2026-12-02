/**
 * Lightweight Canonical Ingredient Taxonomy Curation
 *
 * Ensures every ingredient across `allIngredients` and `unifiedIngredients`
 * conforms strictly to its canonical culinary category and subcategory while
 * keeping client/shared bundles minimal (~2.5 KiB gzipped).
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

export interface TaxonomyOverride {
  category: CanonicalCategory;
  subcategory: string;
}

/** Normalize an ingredient key or display name for override table lookup. */
export function normTaxonomyKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const TAXONOMY_OVERRIDES: Readonly<Record<string, TaxonomyOverride>> = {
  // Rescued from `beverage`
  white_wine_vinegar: { category: "vinegar", subcategory: "wine_vinegar" },
  red_wine_vinaigrette: { category: "seasoning", subcategory: "dressing" },
  baking_soda: { category: "misc", subcategory: "leavening" },
  water_chestnuts: { category: "vegetable", subcategory: "aquatic_tuber" },
  brown_stock: { category: "seasoning", subcategory: "stock" },
  turkey_stock: { category: "seasoning", subcategory: "stock" },
  clam_juice: { category: "seasoning", subcategory: "stock" },
  rose_water: { category: "misc", subcategory: "floral_hydrosol" },
  // Plant milks & coconut moved out of `dairy`
  oat_milk: { category: "beverage", subcategory: "plant_milk" },
  almond_milk: { category: "beverage", subcategory: "plant_milk" },
  cashew_milk: { category: "beverage", subcategory: "plant_milk" },
  soy_milk: { category: "beverage", subcategory: "plant_milk" },
  soymilk: { category: "beverage", subcategory: "plant_milk" },
  coconut_milk: { category: "beverage", subcategory: "plant_milk" },
  coconut_cream: { category: "seasoning", subcategory: "coconut_base" },
  // Rescued from `culinary_herb` / `medicinal herb`
  elderberry: { category: "fruit", subcategory: "berry" },
  anise: { category: "spice", subcategory: "seed" },
  echinacea: { category: "culinary_herb", subcategory: "botanical_infusion" },
  pork_sausage: { category: "protein", subcategory: "cured_meat" },
  // Rescued from `seasoning`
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
  kosher_salt: { category: "seasoning", subcategory: "salt" },
  himalayan_salt: { category: "seasoning", subcategory: "mineral_salt" },
  // Rescued from `spice`
  red_bean_paste: { category: "sweetener", subcategory: "sweet_bean_paste" },
  curry_roux: { category: "seasoning", subcategory: "roux_base" },
  shrimp_paste: { category: "seasoning", subcategory: "fermented_seafood" },
  matcha: { category: "beverage", subcategory: "green_tea" },
  spirulina: { category: "misc", subcategory: "microalgae" },
  poppy_seeds: { category: "nut_seed", subcategory: "seed" },
  peppermint_extract: { category: "misc", subcategory: "culinary_extract" },
  horseradish: { category: "vegetable", subcategory: "pungent_root" },
  harissa: { category: "seasoning", subcategory: "chili_paste" },
  // Rescued from `protein`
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
  // Rescued from `vegetable` / `grain` / `misc`
  chickpeas: { category: "protein", subcategory: "legume" },
  dried_chickpeas: { category: "protein", subcategory: "legume" },
  chia: { category: "nut_seed", subcategory: "seed" },
  chia_seeds: { category: "nut_seed", subcategory: "seed" },
  peanuts: { category: "nut_seed", subcategory: "legume_nut" },
  crushed_peanuts: { category: "nut_seed", subcategory: "legume_nut" },
  potato_starch: { category: "grain", subcategory: "tuber_starch" },
  arrowroot_powder: { category: "grain", subcategory: "tuber_starch" },
  kuzu: { category: "grain", subcategory: "tuber_starch" },
  sweet_potato_noodles: { category: "grain", subcategory: "starch_noodles" },
  tapioca_pearls: { category: "grain", subcategory: "tuber_starch" },
  cornmeal: { category: "grain", subcategory: "milled_corn" },
  tomato_paste: { category: "seasoning", subcategory: "concentrate" },
  tomato_sauce: { category: "seasoning", subcategory: "sauce_base" },
  pickles: { category: "seasoning", subcategory: "pickled_condiment" },
  pickled_vegetables: { category: "seasoning", subcategory: "pickled_condiment" },
  // Rescued from `bakery` / `misc` / `fruit`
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

const RAW_CATEGORY_MAP: Readonly<Record<string, CanonicalCategory>> = {
  vegetable: "vegetable", vegetables: "vegetable",
  fruit: "fruit", fruits: "fruit",
  culinary_herb: "culinary_herb", herb: "culinary_herb", herbs: "culinary_herb",
  "medicinal herb": "culinary_herb", medicinal_herb: "culinary_herb",
  spice: "spice", spices: "spice",
  protein: "protein", proteins: "protein", meat: "protein", meats: "protein",
  poultry: "protein", seafood: "protein", legumes: "protein", eggs: "protein",
  grain: "grain", grains: "grain", bakery: "grain",
  dairy: "dairy",
  nut_seed: "nut_seed", nuts: "nut_seed", nut: "nut_seed", seeds: "nut_seed", seed: "nut_seed",
  oil: "oil", oils: "oil",
  vinegar: "vinegar", vinegars: "vinegar",
  seasoning: "seasoning", seasonings: "seasoning", salt: "seasoning",
  "mineral salt": "seasoning", condiment: "seasoning", condiments: "seasoning",
  sweetener: "sweetener", sweeteners: "sweetener",
  beverage: "beverage", beverages: "beverage",
};

/** Resolve canonical category and subcategory for any catalog ingredient record. */
export function resolveCanonicalTaxonomy(
  key: string,
  name: string,
  rawCategory: string | undefined,
  rawSubcategory: string | undefined,
): TaxonomyOverride {
  const kNorm = normTaxonomyKey(key);
  const nNorm = normTaxonomyKey(name);
  const explicit = TAXONOMY_OVERRIDES[kNorm] ?? TAXONOMY_OVERRIDES[nNorm];
  if (explicit) return explicit;
  const normalizedCat = RAW_CATEGORY_MAP[(rawCategory ?? "misc").trim().toLowerCase()] ?? "misc";
  return {
    category: normalizedCat,
    subcategory: rawSubcategory ?? "",
  };
}

/**
 * Shallow-copy an ingredient record with canonical `category` and `subcategory`
 * without shipping heavy prose templates in shared/client catalog chunks.
 */
export function curateIngredientTaxonomy<T extends object>(key: string, rawRecord: T): T {
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(rawRecord));
  const rawName = typeof record.name === "string" && record.name.length > 0 ? record.name : key;
  const rawCategory = typeof record.category === "string" ? record.category : undefined;
  const rawSubcategory =
    typeof record.subcategory === "string" && record.subcategory.length > 0
      ? record.subcategory
      : typeof record.subCategory === "string"
        ? record.subCategory
        : "";
  const { category, subcategory } = resolveCanonicalTaxonomy(key, rawName, rawCategory, rawSubcategory);
  const patch: Record<string, unknown> = {
    category,
    ...(subcategory ? { subcategory, subCategory: subcategory } : {}),
  };
  return Object.assign({}, rawRecord, patch);
}
