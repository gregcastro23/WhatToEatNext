/**
 * Client- and server-safe dish classification, slug normalization, and
 * dish-type-aware critique templates (sweet, sauce, beverage, savory).
 *
 * @file src/lib/recipes/historicalReviewTemplates.ts
 */

export type CritiqueDishKind = "sweet" | "sauce" | "beverage" | "savory";

export interface CritiqueTemplateCtx {
  recipeName: string;
  cuisineLabel: string;
  leadList: string;
  firstIng: string;
  secondIng: string;
  accent: string | undefined;
  method: string;
  cookNote: string;
}

type CritiqueTemplateFn = (c: CritiqueTemplateCtx) => string;

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const GENERIC_CUISINES = new Set(["", "hsca", "all", "general", "unknown"]);
const SAUCE_ENTREE_RE = /\b(chicken|beef|pork|salmon|shrimp|tofu|pasta|noodles|bowl|stir-?fry|rice)\b/i;
const SAUCE_NAME_RE =
  /\b(sauce|glaze|dressing|marinade|vinaigrette|condiment|aioli|pesto|salsa|chutney|gravy|relish|mayonnaise)\s*$/i;
const SAUCE_CLASSIC_RE =
  /\b(teriyaki|mornay|b[eé]chamel|hollandaise|chimichurri|tzatziki|guacamole|hummus)\b/i;
const SAVORY_CAKE_RE =
  /\b(crab|fish|salmon|cod|shrimp|clam|potato|scallion|kimchi|savory|shepherd|cottage|pot\s+pie|meat|beef|chicken|pork)\b/i;
const SWEET_NAME_RE =
  /\b(custard|cr[eè]me\s+caramel|flan|cr[eè]me\s+br[uû]l[eé]e|cheesecake|cake|cupcake|tart|pie|cobbler|crisp|crumble|cookie|biscotti|brownie|blondie|pudding|mousse|ice\s+cream|gelato|sorbet|sherbet|parfait|trifle|tiramisu|macaron|meringue|croissant|muffin|scone|fudge|truffle|baklava|cannoli|donut|doughnut|sweet\s+syrup)\b/i;
const BEVERAGE_NAME_RE =
  /\b(tea|tisane|latte|smoothie|elixir|tonic|lemonade|cocktail|mocktail|infusion|consomm[eé]|hot\s+chocolate|cider)\b/i;
const BEVERAGE_END_RE = /\b(broth|stock|juice)\s*$/i;

/** Strip trailing 4-digit birth-year suffix (`nikola-tesla-1856` -> `nikola-tesla`). */
export function normalizeHistoricalAgentSlug(slug: string): string {
  return slug.trim().toLowerCase().replace(/-\d{4}$/, "");
}

/** Format cuisine labels for prose, filtering internal codes like `"hsca"`. */
export function formatCuisineLabel(cuisine: string | undefined, dishKind: CritiqueDishKind): string {
  const cleaned = cuisine?.trim() ?? "";
  if (!GENERIC_CUISINES.has(cleaned.toLowerCase())) return cleaned;
  if (dishKind === "sweet") return "artisanal";
  if (dishKind === "sauce") return "classic";
  if (dishKind === "beverage") return "house";
  return "home-style";
}

function joinList(value: string | readonly string[] | undefined): string {
  if (!value) return "";
  return typeof value === "string" ? value.toLowerCase() : value.join(" ").toLowerCase();
}

function hasSweetIngredients(ingredients: readonly string[]): boolean {
  const joined = ingredients.join(" ").toLowerCase();
  const hasFlavor = /\b(vanilla|chocolate|cocoa|caramel)\b/.test(joined);
  const hasSweetener = /\b(sugar|maple|honey|molasses)\b/.test(joined);
  const hasSavory = /\b(garlic|onion|shoyu|soy sauce|stock|broth|beef|chicken)\b/.test(joined);
  return hasFlavor && hasSweetener && !hasSavory;
}

/** Classify a recipe into `sweet`, `sauce`, `beverage`, or `savory` for template tone. */
export function classifyRecipeDishKind(input: {
  id?: string;
  name: string;
  mealType?: string | readonly string[];
  course?: readonly string[];
  dishType?: readonly string[];
  ingredients?: readonly string[];
}): CritiqueDishKind {
  const courseTag = `${joinList(input.course)} ${joinList(input.dishType)}`;
  if (/\b(sauce|condiment|dressing|marinade)\b/.test(courseTag)) return "sauce";
  if (SAUCE_NAME_RE.test(input.name) || (SAUCE_CLASSIC_RE.test(input.name) && !SAUCE_ENTREE_RE.test(input.name))) {
    return "sauce";
  }
  const sweetTag = `${joinList(input.mealType)} ${courseTag} ${(input.id ?? "").toLowerCase()}`;
  if (/\b(dessert|pastry|sweet)\b/.test(sweetTag)) return "sweet";
  if (SWEET_NAME_RE.test(input.name) && !SAVORY_CAKE_RE.test(input.name)) return "sweet";
  if (input.ingredients && hasSweetIngredients(input.ingredients)) return "sweet";
  if (/\b(beverage|drink)\b/.test(courseTag) || BEVERAGE_NAME_RE.test(input.name) || BEVERAGE_END_RE.test(input.name)) {
    return "beverage";
  }
  return "savory";
}

const SWEET_TEMPLATES: readonly CritiqueTemplateFn[] = [
  (c): string =>
    `${c.recipeName} gets delicate balance from ${c.leadList}, keeping sweetness nuanced rather than cloying.${c.accent ? ` Letting ${c.accent} thread through gently rounds out the richness.` : " Give it unhurried cooling time so the texture sets cleanly before serving."}`,
  (c): string =>
    `In ${c.recipeName}, pairing ${c.firstIng} with ${c.secondIng} builds a lush, comforting base.${c.accent ? ` Folding in ${c.accent} keeps the aromatic finish clean and lifted.` : " Moderate oven heat keeps the surface gently caramelized without drying the center."}`,
  (c): string =>
    `What makes a ${c.cuisineLabel} sweet like ${c.recipeName} memorable is the interplay of ${c.leadList}.${c.accent ? ` A restrained touch of ${c.accent} stops the pastry notes from flattening out.` : " Resting until just warm or chilled sharpens both crumb and sweetness."}`,
  (c): string =>
    `${c.recipeName} rewards patience during ${c.method}—letting ${c.firstIng} and ${c.secondIng} meld slowly protects the silky set.${c.accent ? ` ${cap(c.accent)} adds subtle warmth on the spoon.` : " Avoid rushing the chill so every slice holds a clean edge."}`,
  (c): string =>
    `Keeping ingredients focused on ${c.leadList} lets ${c.recipeName} shine without heavy frosting or fuss.${c.accent ? ` Measuring ${c.accent} lightly leaves the finish fragrant and refined.` : " Pull it from heat right as the center shows a gentle wobble for a tender texture."}`,
  (c): string =>
    `${c.recipeName} balances tender structure with golden caramelization across ${c.leadList}.${c.accent ? ` Finishing with ${c.accent} deepens the aroma alongside unsweetened tea or coffee.` : " Pair a modest slice with hot tea or black coffee to echo the toasted notes."}`,
];

const SAUCE_TEMPLATES: readonly CritiqueTemplateFn[] = [
  (c): string =>
    `${c.recipeName} draws clean depth from ${c.leadList}, whisking into a smooth, spoon-coating finish.${c.accent ? ` Letting ${c.accent} meld over gentle heat rounds out the glaze without masking the base.` : " Keep the simmer calm so the emulsion stays glossy instead of separating."}`,
  (c): string =>
    `What sets ${c.recipeName} apart is how ${c.firstIng} and ${c.secondIng} balance body and punch.${c.accent ? ` A measured finish of ${c.accent} keeps the sauce bright against grilled meats or steamed vegetables.` : " Brush or spoon a light coat just before serving so the aromatics remain lively."}`,
  (c): string =>
    `${c.recipeName} keeps the formula disciplined around ${c.leadList}, letting steady reduction concentrate the flavor.${c.accent ? ` Stirring in ${c.accent} late preserves a brisk edge on the spoon.` : " Taste the warm sauce before pulling from the burner and thin with a splash of hot liquid if needed."}`,
  (c): string =>
    `In a ${c.cuisineLabel} condiment like ${c.recipeName}, gentle ${c.method} lets ${c.leadList} bind without scorching.${c.accent ? ` ${cap(c.accent)} brings quiet contrast that keeps the sauce versatile across vegetables, grains, or proteins.` : " Cool slightly to let the consistency tighten naturally before jarring or drizzling."}`,
  (c): string =>
    `The strength of ${c.recipeName} lies in patient melding of ${c.firstIng} and ${c.secondIng}.${c.accent ? ` Letting ${c.accent} infuse off direct boil yields a rounded, glossy drizzle.` : " Whisk steadily during reduction so the texture stays velvety from pan to table."}`,
  (c): string =>
    `${c.recipeName} gets impressive mileage from ${c.leadList} with minimal prep—because ${c.cookNote}, a small batch elevates simple staples cleanly.${c.accent ? ` ${cap(c.accent)} adds welcome backbone to the glaze.` : " Keep the heat gentle once thickened so the finish remains bright."}`,
];

const BEVERAGE_TEMPLATES: readonly CritiqueTemplateFn[] = [
  (c): string =>
    `${c.recipeName} makes thoughtful use of ${c.leadList} for a clear, restorative pour.${c.accent ? ` Letting ${c.accent} steep lightly adds lift without turning bitter.` : " Mind the infusion temperature so delicate top notes stay intact."}`,
  (c): string =>
    `In ${c.recipeName}, ${c.firstIng} and ${c.secondIng} strike a clean balance between warmth and clarity.${c.accent ? ` A subtle note of ${c.accent} lingers cleanly at the end of the sip.` : " Serve promptly while the steam carries the full bouquet."}`,
  (c): string =>
    `A ${c.cuisineLabel} pour like ${c.recipeName} rewards unhurried ${c.method}—forcing the heat clouds the profile of ${c.leadList}.${c.accent ? ` Finishing with ${c.accent} rounds the cup gracefully.` : " Strain cleanly so every sip feels silky and balanced."}`,
  (c): string =>
    `${c.recipeName} keeps the blend focused on ${c.leadList}, avoiding muddy flavors.${c.accent ? ` Touching in ${c.accent} last keeps the aroma vibrant.` : " Taste gently and serve at a comfortable sipping warmth."}`,
];

const SAVORY_TEMPLATES: readonly CritiqueTemplateFn[] = [
  (c): string =>
    `${c.recipeName} gets strong mileage out of ${c.leadList}.${c.accent ? ` Letting ${c.accent} tie the dish together gives real lift without heaviness, and ${c.cookNote}.` : ` Giving the ${c.method} step full attention pays off because ${c.cookNote}.`}`,
  (c): string =>
    `For a ${c.cuisineLabel} dish like ${c.recipeName}, pairing ${c.firstIng} with ${c.secondIng} builds a savory backbone.${c.accent ? ` Adding ${c.accent} late wakes up the whole plate.` : " Serve it hot so the browned aromatics hit cleanly."}`,
  (c): string =>
    `The balance of ${c.leadList} gives ${c.recipeName} real depth on the palate.${c.accent ? ` Finishing with ${c.accent} keeps every bite lively during ${c.method}.` : ` Watch your heat during ${c.method} so the edges caramelize cleanly instead of steaming.`}`,
  (c): string =>
    `What makes ${c.recipeName} work is how ${c.firstIng} carries hearty structure alongside ${c.secondIng}.${c.accent ? ` A bright touch of ${c.accent} lifts the finish.` : ` Take your time with the ${c.method} stage—${c.cookNote}.`}`,
  (c): string =>
    `${c.recipeName} is a rewarding take on ${c.cuisineLabel} cooking: ${c.leadList} layer warmth and clean savory depth.${c.accent ? ` Folding in ${c.accent} just before plating keeps the contrast crisp.` : " A brief rest off the heat lets the seasoning settle evenly before serving."}`,
  (c): string =>
    `I appreciate how ${c.recipeName} keeps the focus on ${c.leadList}.${c.accent ? ` Letting ${c.accent} step in as a bright counterweight rounds out the ${c.method}.` : ` Keeping the ${c.method} steady and uncrowded makes all the difference in texture.`}`,
  (c): string =>
    `${c.recipeName} delivers clean, confident ${c.cuisineLabel} flavor across ${c.leadList}.${c.accent ? ` Balancing the richness with ${c.accent} keeps the finish sharp.` : ` Mastering the ${c.method} timing keeps textures distinct from start to finish.`}`,
  (c): string =>
    `${c.recipeName} shines when ${c.firstIng} and ${c.secondIng} get proper room in the pan during ${c.method}.${c.accent ? ` Finishing with ${c.accent} adds a crisp aromatic edge.` : " Serve alongside something fresh or lightly bitter to echo the warm savoriness."}`,
];

/** Pick and render a template from the dish-appropriate pool. */
export function renderDishTypeCritique(params: CritiqueTemplateCtx & { dishKind: CritiqueDishKind; hash: number }): string {
  const pool =
    params.dishKind === "sweet"
      ? SWEET_TEMPLATES
      : params.dishKind === "sauce"
        ? SAUCE_TEMPLATES
        : params.dishKind === "beverage"
          ? BEVERAGE_TEMPLATES
          : SAVORY_TEMPLATES;
  const fn = pool[params.hash % pool.length] ?? pool[0];
  return fn
    ? fn(params)
    : `${params.recipeName} brings ${params.leadList} together with steady ${params.method} technique.`;
}
