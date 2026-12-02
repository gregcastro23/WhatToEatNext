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
};

/** Look up a curated replacement description by normalized key or name. */
export function getCuratedDescription(keyNorm: string, nameNorm: string): string | undefined {
  return DESCRIPTION_OVERRIDES[keyNorm] ?? DESCRIPTION_OVERRIDES[nameNorm];
}
