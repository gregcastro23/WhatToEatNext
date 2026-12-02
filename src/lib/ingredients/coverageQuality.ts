/**
 * Quality gate & display-name normalization for auto-generated "recipe coverage"
 * tokens vs genuine culinary catalog ingredients.
 *
 * Generic recipe tokens ("oil", "juice", "ice", "vegetables", "stale bread"),
 * non-food items ("cedar plank", "red food coloring"), and prepared restaurant
 * dishes ("char siu bao", "spring rolls") remain in `allIngredients` /
 * `unifiedIngredients` so recipe-line mapping and slug lookups continue to
 * resolve, but are excluded from user-facing recommendation and browse grids.
 */

const BOILERPLATE_DESCRIPTION_MARKER =
  "recipe-linked ingredient captured from live cuisine data";
const SCHEMA_STANDIN_MARKER = "Schema stand-in";

const NON_RECOMMENDABLE_NAMES = new Set([
  // Generic abstract recipe tokens
  "oil",
  "neutral oil",
  "cooking oil",
  "frying oil",
  "neutral frying oil",
  "juice",
  "ice",
  "shaved ice",
  "crushed ice",
  "water",
  "vinegar",
  "pepper",
  "vegetables",
  "nuts",
  "stock",
  "small fish",
  "prized fish",
  "small bony fish for stock",
  "mixed firm and flaky fish",
  "cooked meat",
  "fresh herbs",
  "fine herbs",
  "herbs mix",
  "vietnamese herbs",
  "mixed berries",
  "dried fruits",
  "mixed fruits",
  "fresh fruit",
  "fresh berries",
  "mixed seafood",
  "shellfish",
  "sausages",
  "roma",
  "hass",

  // Non-food equipment / additives / bags
  "cedar plank",
  "red food coloring",
  "tea bags",
  "alchemical binding agent",
  "aromatic catalyst",
  "toppings matrix",

  // Recipe-specific leftover / instruction fragments
  "stale crusty bread ideally saltless tuscan bread",
  "stale bread",
  "stale white bread",
  "stale corn tortillas",
  "unsliced white bread",
  "leftover dry injera",
  "tenkasu tempura scraps",
  "sugar for caramelizing",
  "cornstarch slurry",
  "bacon or pancetta",
  "active lieveto madre stiff sourdough starter",

  // Prepared restaurant / dessert dishes masquerading as raw ingredients
  "char siu bao",
  "spring rolls",
  "cheong fun (rice noodle rolls)",
  "bread stuffing",
  "stuffing",
  "youtiao fried dough",
  "youtiao quay",
  "baocui crispy fried cracker",
  "almond granita",
  "chocolate ice cream",
  "vanilla ice cream",
]);

function normalizeCandidateName(name: string): string {
  return name
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * True when `ingredient` is an auto-generated coverage entry or non-ingredient
 * recipe token that should not appear on recommendation or browse surfaces.
 *
 * Preserves existing description-marker checks while also catching generic
 * recipe tokens whose descriptions were batch-curated.
 */
export function isBoilerplateCoverageIngredient(
  ingredient: unknown,
): boolean {
  if (!ingredient || typeof ingredient !== "object") return false;

  const description = "description" in ingredient ? ingredient.description : undefined;
  const name = "name" in ingredient ? ingredient.name : undefined;
  if (
    typeof description === "string" &&
    (description.includes(BOILERPLATE_DESCRIPTION_MARKER) ||
      description.includes(SCHEMA_STANDIN_MARKER))
  ) {
    return true;
  }

  if (typeof name === "string" && name.trim().length > 0) {
    if (NON_RECOMMENDABLE_NAMES.has(normalizeCandidateName(name))) {
      return true;
    }
  }

  return false;
}

const DISPLAY_NAME_OVERRIDES: Readonly<Record<string, string>> = {
  "ni u00e7oise olives": "Niçoise Olives",
  "b u00e9chamel sauce": "Béchamel Sauce",
  "tvorog farmer s cheese": "Tvorog (Farmer's Cheese)",
  "bird s eye chilies": "Bird's Eye Chilies",
  "hale s blue boy syrup": "Hale's Blue Boy Syrup",
  "mam ruo c": "Mắm Ruốc",
  "za atar": "Za'atar",
  "jambon de paris high quality cooked ham": "Jambon de Paris (Cooked Ham)",
  "white miso paste shiro miso": "White Miso Paste (Shiro Miso)",
  "aonori dried green seaweed flakes": "Aonori (Green Seaweed Flakes)",
  "asafoetida hing": "Asafoetida (Hing)",
  "carom seeds ajwain": "Carom Seeds (Ajwain)",
  "khoya mawa": "Khoya (Mawa)",
  "preserved radish chai poh": "Preserved Radish (Chai Poh)",
  "danmuji yellow pickled radish": "Danmuji (Yellow Pickled Radish)",
  "shungiku chrysanthemum greens": "Shungiku (Chrysanthemum Greens)",
  "ndole leaves bitterleaf": "Ndolé Leaves (Bitterleaf)",
  "scotch bonnet peppers ata rodo": "Scotch Bonnet Peppers (Ata Rodo)",
  "katsuobushi bonito flakes": "Katsuobushi (Bonito Flakes)",
  "eomuk fish cakes": "Eomuk (Korean Fish Cakes)",
  "cooked octopus tako": "Octopus (Tako)",
  "tianmianjiang sweet bean sauce": "Tianmianjiang (Sweet Bean Sauce)",
  "supreme broth gao tang": "Supreme Broth (Gao Tang)",
  "hot green tea sencha": "Sencha Green Tea",
  "vietnamese baguettes banh mi": "Vietnamese Baguette (Bánh Mì)",
  "somyeon thin wheat noodles": "Somyeon (Thin Wheat Noodles)",
  "savoiardi ladyfingers": "Savoiardi (Ladyfingers)",
  "cantuccini biscotti": "Cantuccini (Biscotti)",
  "jujubes dried dates": "Jujubes (Red Dates)",
};

const LOWERCASE_PARTICLES = new Set(["of", "and", "or", "in", "de", "du", "la", "le", "el", "al"]);

/**
 * Formats any raw or slug-form ingredient name into clean culinary title case,
 * repairing escaped Unicode sequences, split apostrophes, and underscore keys.
 */
export function formatIngredientDisplayName(rawName: string): string {
  const trimmed = rawName.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!trimmed) return "";

  const override = DISPLAY_NAME_OVERRIDES[trimmed.toLowerCase()];
  if (override) return override;

  const repaired = trimmed
    .replace(/\bni\s*u00e7oise\b/gi, "Niçoise")
    .replace(/\bb\s*u00e9chamel\b/gi, "Béchamel")
    .replace(/\bfarmer\s+s\b/gi, "Farmer's")
    .replace(/\bbird\s+s\b/gi, "Bird's")
    .replace(/\bhale\s+s\b/gi, "Hale's");

  return repaired
    .split(" ")
    .map((word, idx) => {
      if (!word) return word;
      if (word.startsWith("(") && word.length > 1) {
        return `(${word.charAt(1).toUpperCase()}${word.slice(2).toLowerCase()}`;
      }
      const lower = word.toLowerCase();
      if (idx > 0 && LOWERCASE_PARTICLES.has(lower)) return lower;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}
