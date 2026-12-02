/**
 * Curated culinary descriptions replacing erroneous copy-pasted catalog copy
 * (e.g., cattle milk copy on oat/coconut milk, wheat gluten copy on rice/tapioca
 * flours, live shellfish copy on clam juice).
 */

export const DESCRIPTION_OVERRIDES: Readonly<Record<string, string>> = {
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
    "Pungent golden cooking oil pressed from *Brassica juncea* mustard seeds, foundational to Bengali, Bihari, and North Indian kitchens. Traditionally heated just to its smoking point to mellow raw allyl-isothiocyanate bite into nutty, warming depth for fish curries, achars, and bharta mashes.",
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
    "Whole butter cooked past foaming until the sinking milk solids toast mahogany-brown (*beurre noisette*), releasing intoxicating hazelnut, toffee, and caramelized aromatics for sage pasta, skate wing, roasted winter squash, and financiers.",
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
  mint_leaves:
    "Plucked leaves of garden spearmint or peppermint used whole or chiffonaded raw for bright menthol finish in larb, spring rolls, tabbouleh, chutney, and steeped teas.",
  fresh_peas:
    "Raw spring garden peas shelled from crisp green pods just before cooking, prizing tender, grassy-sweet starch best blanched briefly or tossed raw into risottos and pasta.",
  corn_on_the_cob:
    "Whole intact sweet-corn ears roasted in husks or charred over live coals so natural cob milk steams the kernels before buttering or brushing with cotija-chili glaze.",
  romaine_lettuce:
    "Sturdy upright lettuce heads (*Lactuca sativa var. longifolia*) with juicy, crunchy central ribs sturdy enough for classic emulsified Caesar dressings and high-heat grilling.",
  lettuce_leaves:
    "Supple whole butterhead or Bibb lettuce cups used raw as crisp, mild edible wrappers for Korean ssam, minced larb, and chilled poached proteins.",
  pearl_onions:
    "Marble-sized immature onions with mild, concentrated sweetness that hold their spherical shape when glazed whole in wine or roasted alongside winter braises.",
  green_onions:
    "Young scallions harvested before bulb formation, offering dual-texture contrast—mild allium bite in crisp white bases and grassy freshness in hollow green tops.",
  tapioca_starch:
    "Refined pure white cassava root starch used as a crystal-clear thickening agent, gluten-free binder, and crisp dredging powder for fried chicken.",
  crushed_peanuts:
    "Roasted peanuts coarsely pounded in a mortar or chopped with a knife to crown Southeast Asian noodle stir-fries, som tum, and larb with airy crunch.",
  currant_red:
    "Ruby translucent summer berries (*Ribes rubrum*) bursting with sharp malic acidity and high natural pectin for vibrant glazes, pan sauces with duck, and tarts.",
  currant_black:
    "Deeply perfumed violet-black summer berries (*Ribes nigrum*) with tannic muskiness prized for syrups, cassis reductions, sorbets, and game accompaniments.",
  steamed_rice:
    "Fluffy freshly cooked long- or medium-grain white rice served warm as a moisture-absorbing canvas for curries, braises, and stir-fries, or dried overnight for wok fried rice.",
  short_grain_rice:
    "Plump, rounded *japonica* rice grains high in cohesive amylopectin starch, cooking up tender and glossy for grain bowls, congee, arancini, and rice puddings.",
  sliced_rice_cakes:
    "Thin oval disks sliced from steamed non-glutinous rice logs (*garaetteok* / *niangao*) with velvety chew suited to simmering soups and savory wok stir-fries.",
  sticky_rice:
    "Pre-soaked waxy mountain rice steamed rather than boiled in woven bamboo baskets until translucent and cohesively chewy for mango desserts and grilled skewers.",
  bread_stuffing:
    "Cubed day-old bread oven-dried to drink up flavorful poultry stock, softened aromatics, butter, and herbs while keeping crisp golden top edges.",
  rustic_bread:
    "Thick-crusted artisanal hearth loaf with open honeycomb crumb built for charring on a grill, rubbing with raw garlic, or thickening ribollita and panzanella.",
  white_sandwich_bread:
    "Soft, finely textured enriched pan loaf whose tender crumb pulls cleanly into velvety gazpacho/salmorejo emulsions, milk panades, or golden grilled cheese.",
  steel_cut_oats:
    "Whole toasted oat groats chopped cleanly with steel blades rather than flattened, taking longer to simmer into nubby, deeply nutty porridge or savory risotto-style grains.",
  granulated_sugar:
    "Fine even sucrose crystals calibrated for creaming airy pockets into cold butter, stabilizing whipped meringue foams, and measuring cleanly by weight or spoon.",
  sugar_for_caramelizing:
    "Coarse clean sucrose crystals suited to dry-pan melting or wet caramelization toward amber burnt-sugar custards, flans, and praline brittle.",
  sliced_turkey:
    "Roasted deli-thin or carved poultry slices ideal for toasted tartines, layered club sandwiches, and quick protein-rich salads without further roasting.",
  whole_turkey:
    "Intact bird combining lean fast-cooking white breast meat with collagen-rich dark thighs and wings suited to dry-brining, spatchcocking, or classic carving roasts.",
  lamb_chops:
    "Tender loin, rib, or sirloin cross-sections trimmed for fast, high-heat sear-roasting over garlic, rosemary, and olive oil.",
  lamb_shoulder:
    "Well-marbled, collagen-laced forequarter cut built to break down during long, gentle wine-and-herb braises into fork-shreddable succulence.",
  chocolate_chips:
    "Tempered chocolate drops formulated with slightly lower cocoa butter so morsels hold discrete pockets inside cookies, scones, and banana breads.",
  chocolate_sauce:
    "Pourable glossy cocoa-sugar emulsion whisked with butter or cream to warm over profiteroles, ice cream sundaes, and poached pears.",
};

/** Look up a curated replacement description by normalized key or name. */
export function getCuratedDescription(keyNorm: string, nameNorm: string): string | undefined {
  return DESCRIPTION_OVERRIDES[keyNorm] ?? DESCRIPTION_OVERRIDES[nameNorm];
}
