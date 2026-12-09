/**
 * Regional and common names that point at a catalog ingredient (plan §4.1).
 *
 * Every entry names its basis. `canonical` must be a key of the ingredient
 * catalog (lib/ingredients/ingredientCatalog), and `term` must not itself be
 * a catalog ingredient name. The corpus test enforces both, so an entry can't
 * dangle or shadow a real ingredient.
 */
export interface IngredientSynonym {
  term: string;
  canonical: string;
  basis: string;
}

export const INGREDIENT_SYNONYMS: readonly IngredientSynonym[] = [
  { term: "aubergine", canonical: "eggplant", basis: "British and French name for Solanum melongena" },
  { term: "brinjal", canonical: "eggplant", basis: "South Asian English name for Solanum melongena" },
  { term: "courgette", canonical: "zucchini", basis: "British and French name for summer squash (Cucurbita pepo)" },
  { term: "rocket", canonical: "arugula", basis: "British name for Eruca vesicaria" },
  { term: "prawn", canonical: "shrimp", basis: "British and Australian name for shrimp" },
  { term: "prawns", canonical: "shrimp", basis: "plural of prawn" },
  { term: "garbanzo", canonical: "chickpeas", basis: "Spanish-derived US name for Cicer arietinum" },
  { term: "garbanzo beans", canonical: "chickpeas", basis: "US name for Cicer arietinum" },
  { term: "capsicum", canonical: "bell_pepper", basis: "Australian and Indian English name for sweet pepper" },
  { term: "spring onion", canonical: "green_onions", basis: "British name for green onions" },
  { term: "spring onions", canonical: "green_onions", basis: "plural of spring onion" },
  { term: "coriander leaves", canonical: "cilantro", basis: "British name for the leaves of Coriandrum sativum" },
  { term: "coriander leaf", canonical: "cilantro", basis: "singular of coriander leaves" },
  { term: "palak", canonical: "spinach", basis: "Hindi and Urdu name for spinach, as in palak paneer" },
  { term: "maize", canonical: "corn", basis: "British and international name for Zea mays" },
  { term: "beetroot", canonical: "beet", basis: "British name for Beta vulgaris root" },
  { term: "cornflour", canonical: "cornstarch", basis: "British name for corn starch" },
  { term: "bhindi", canonical: "okra", basis: "Hindi name for okra" },
  { term: "ladies finger", canonical: "okra", basis: "Indian English name for okra" },
  { term: "egg", canonical: "chicken_egg", basis: "a recipe's unqualified egg is a hen's egg; duck, quail and goose eggs are named" },
  { term: "eggs", canonical: "chicken_egg", basis: "plural of egg" },
  // Step 7 (Ruling 23) — Bucket 1 aliases to existing cards (no duplicate cards)
  { term: "frisee", canonical: "endive", basis: "French culinary name for curly endive (Cichorium endivia var. crispum)" },
  { term: "white beans", canonical: "white_haricot_beans", basis: "generic culinary white beans (Phaseolus vulgaris) mapped to white haricot beans rather than duplicating white-bean cards" },
  { term: "white bean", canonical: "white_haricot_beans", basis: "singular of white beans" },
  // Step 7 (Ruling 23) — Bucket 2 existing-card synonym and spelling gaps
  { term: "shoyu", canonical: "soy_sauce", basis: "Japanese name for brewed wheat-and-soy sauce" },
  { term: "dry yeast", canonical: "active_dry_yeast", basis: "baker's dry yeast without the 'active' qualifier" },
  { term: "dry active yeast", canonical: "active_dry_yeast", basis: "word-order variant of active dry yeast" },
  { term: "yeast", canonical: "active_dry_yeast", basis: "unqualified baking yeast defaults to active dry yeast; fresh, instant, and nutritional yeasts are named" },
  { term: "currants", canonical: "dried_currants", basis: "unqualified baking currants (Zante currants) refer to dried currants; fresh black and red currants are named" },
  { term: "currant", canonical: "dried_currants", basis: "singular of currants" },
  { term: "arrowroot", canonical: "arrowroot_powder", basis: "culinary arrowroot starch (Maranta arundinacea) sold and used as arrowroot powder" },
  { term: "parmigiano-reggiano", canonical: "parmesan", basis: "Italian DOP name for Parmesan cheese" },
  { term: "large egg", canonical: "chicken_egg", basis: "standard graded hen's egg (3-letter 'egg' is below 4-char containment threshold)" },
  { term: "whole egg", canonical: "chicken_egg", basis: "unseparated hen's egg (3-letter 'egg' is below 4-char containment threshold)" },
  { term: "egg for breading", canonical: "chicken_egg", basis: "hen's egg wash for breading (3-letter 'egg' is below 4-char containment threshold)" },
  { term: "raw egg", canonical: "chicken_egg", basis: "uncooked hen's egg, as in 'egg yolk or raw egg'" },
  { term: "bird eye chilies", canonical: "bird_s_eye_chilies", basis: "unapostrophized spelling of bird's eye chilies (Capsicum annuum)" },
  { term: "bird's eye chili", canonical: "bird_s_eye_chilies", basis: "singular chili spelling of bird's eye chilies" },
  { term: "bird eye chili", canonical: "bird_s_eye_chilies", basis: "singular unapostrophized bird's eye chili" },
  { term: "agave", canonical: "agave_nectar", basis: "culinary shorthand for agave nectar sweetener (Agave tequilana)" },
  { term: "garni", canonical: "bouquet_garni", basis: "importer-truncated form of French bouquet garni herb bundle" },
  { term: "ancho chilies", canonical: "ancho_chiles", basis: "-ies plural spelling of ancho chiles (dried poblano)" },
  { term: "ancho chili", canonical: "ancho_chiles", basis: "singular chili spelling of ancho chiles" },
  { term: "ancho chile", canonical: "ancho_chiles", basis: "singular of ancho chiles" },
  { term: "guajillo chilies", canonical: "guajillo_chiles", basis: "-ies plural spelling of guajillo chiles" },
  { term: "guajillo chili", canonical: "guajillo_chiles", basis: "singular chili spelling of guajillo chiles" },
  { term: "guajillo chile", canonical: "guajillo_chiles", basis: "singular of guajillo chiles" },
  { term: "pasilla chilies", canonical: "pasilla_chiles", basis: "-ies plural spelling of pasilla chiles" },
  { term: "pasilla chili", canonical: "pasilla_chiles", basis: "singular chili spelling of pasilla chiles" },
  { term: "pasilla chile", canonical: "pasilla_chiles", basis: "singular of pasilla chiles" },
  { term: "soba noodles", canonical: "dried_soba_noodles", basis: "Japanese buckwheat soba noodles stocked under dried_soba_noodles" },
  { term: "peppercorns", canonical: "black_peppercorns", basis: "unqualified whole peppercorns in recipes default to black peppercorns (Piper nigrum)" },
  { term: "szechwan peppercorns", canonical: "sichuan_peppercorns", basis: "Wade-Giles spelling of Sichuan peppercorns (Zanthoxylum), preventing fallback to black_peppercorns" },
  { term: "white peppercorns", canonical: "white_pepper", basis: "whole husked Piper nigrum berries behind white_pepper, preventing fallback to black_peppercorns" },
  { term: "nori", canonical: "nori_seaweed", basis: "Japanese name for dried edible seaweed sheets (Pyropia/Porphyra)" },
  { term: "bread crumbs", canonical: "breadcrumbs", basis: "open two-word spelling of breadcrumbs" },
  { term: "bread crumb", canonical: "breadcrumbs", basis: "singular open spelling of breadcrumbs" },
];
