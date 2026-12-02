/**
 * Curated Culinary Synonym & Cross-Cut Fallback Tables for Free-Text Resolution
 */

export const CULINARY_ALIASES: Readonly<Record<string, string>> = {
  // Plant proteins
  "crumbled tempeh": "tempeh", "smoked tempeh": "tempeh",
  "marinated tofu": "firm tofu", "soft tofu": "silken tofu", "pressed tofu": "firm tofu",
  // Sugars & sweeteners
  "powdered sugar": "white sugar", "confectioners sugar": "white sugar",
  "confectioner s sugar": "white sugar", "icing sugar": "white sugar",
  "caster sugar": "white sugar", "superfine sugar": "white sugar",
  "cane sugar": "sugar", "turbinado sugar": "brown sugar", "demerara sugar": "brown sugar",
  "muscovado sugar": "brown sugar", "light brown sugar": "brown sugar", "dark brown sugar": "brown sugar",
  "coconut sugar": "palm sugar", jaggery: "palm sugar", piloncillo: "palm sugar", panela: "palm sugar",
  // Condiments, vinegars & pastes
  "dijon mustard": "mustard", "whole grain mustard": "mustard", "yellow mustard": "mustard", "english mustard": "mustard",
  "brown rice vinegar": "rice vinegar", "seasoned rice vinegar": "rice vinegar", "unseasoned rice vinegar": "rice vinegar",
  "apple cider": "apple", "umeboshi paste": "umeboshi",
  "tamarind paste": "tamarind", "tamarind concentrate": "tamarind", "tamarind pulp": "tamarind",
  "ginger garlic paste": "ginger", "garlic paste": "garlic", "ginger paste": "ginger",
  "garlic powder": "garlic", "granulated garlic": "garlic", "onion powder": "onion",
  "turmeric powder": "turmeric", "cumin powder": "cumin", "coriander powder": "coriander", "cardamom powder": "cardamom",
  "cinnamon stick": "cinnamon", "cinnamon sticks": "cinnamon",
  // Flours, grains & breadcrumbs
  "all purpose flour": "All-Purpose Flour", "unbleached all purpose flour": "All-Purpose Flour",
  "unbleached white flour": "All-Purpose Flour", "unbleached white all purpose flour": "All-Purpose Flour",
  "white flour": "All-Purpose Flour", "plain flour": "All-Purpose Flour",
  "bread flour": "flour", "whole wheat bread flour": "flour", "whole wheat pastry flour": "flour",
  "whole wheat flour": "flour", "cake flour": "flour", "pastry flour": "flour", "self rising flour": "flour",
  "oat flour": "Oats", "almond flour": "almonds", "almond meal": "almonds",
  "chickpea flour": "Chickpeas (Garbanzo Beans)", besan: "Chickpeas (Garbanzo Beans)", "gram flour": "Chickpeas (Garbanzo Beans)",
  "panko breadcrumbs": "panko", "dry breadcrumbs": "breadcrumbs",
  // Produce varieties
  "white onion": "Onion", "sweet onion": "Onion", "vidalia onion": "Onion", "spanish onion": "Onion",
  "spring onion": "green onions", "spring onions": "green onions", scallions: "Scallion",
  "shiitake mushrooms": "mushrooms", "shiitake mushroom": "mushrooms", "dried shiitake mushrooms": "mushrooms",
  "portobello mushrooms": "mushrooms", "button mushrooms": "mushrooms", "white mushrooms": "mushrooms",
  "oyster mushrooms": "mushrooms", "king oyster mushrooms": "mushrooms", "enoki mushrooms": "mushrooms",
  "porcini mushrooms": "mushrooms", "dried porcini mushrooms": "mushrooms",
  "plum tomatoes": "tomato", "plum tomato": "tomato", "roma tomatoes": "tomato", "roma tomato": "tomato",
  "san marzano tomatoes": "tomato", "grape tomatoes": "tomato", "beefsteak tomatoes": "tomato",
  "heirloom tomatoes": "tomato", "canned tomatoes": "tomato", "crushed tomatoes": "tomato",
  "diced tomatoes": "tomato", "whole peeled tomatoes": "tomato", "sun dried tomatoes": "tomato",
  "red bell pepper": "bell pepper", "yellow bell pepper": "bell pepper", "orange bell pepper": "bell pepper", "green bell pepper": "bell pepper",
  "english cucumber": "cucumber", "persian cucumber": "cucumber", "persian cucumbers": "cucumber",
  "yukon gold potatoes": "potato", "yukon gold potato": "potato", "red potatoes": "potato",
  "fingerling potatoes": "potato", "baby potatoes": "potato",
  "hass avocado": "Avocado", avocados: "Avocado",
  // Legumes
  "red lentils": "Lentils", "green lentils": "Lentils", "brown lentils": "Lentils", "black lentils": "Lentils",
  "french lentils": "Lentils", "puy lentils": "Lentils", "yellow lentils": "Lentils",
  "garbanzo beans": "Chickpeas (Garbanzo Beans)", chickpeas: "Chickpeas (Garbanzo Beans)",
  // Lean/matched animal protein cuts
  "pork loin": "Pork", "pork chops": "Pork", "pork tenderloin": "Pork",
  "chicken breast": "Chicken", "chicken breasts": "Chicken",
  "ground beef": "Beef", "leg of lamb": "Lamb",
  "salmon fillet": "Salmon", "salmon fillets": "Salmon", "smoked salmon": "Salmon",
  prawns: "Shrimp", prawn: "Shrimp",
  // Regional & UK/Commonwealth synonyms
  aubergine: "eggplant", brinjal: "eggplant", courgette: "zucchini", rocket: "arugula",
  "coriander leaves": "cilantro", "fresh coriander": "cilantro", beetroot: "Beet", cornflour: "cornstarch",
  "double cream": "Heavy Cream", "single cream": "Heavy Cream", "whipping cream": "heavy whipping cream",
  "natural yogurt": "Yogurt", "plain yogurt": "Yogurt", "bicarbonate of soda": "baking soda", "spring greens": "collard greens",
  "ice water": "Water", "cold water": "Water", "warm water": "Water", "hot water": "Water", "boiling water": "Water",
  "red chili powder": "chili powder", "kashmiri chili powder": "chili powder",
  "sweet paprika": "paprika", "hot paprika": "paprika", "hungarian paprika": "paprika",
  "vanilla bean": "vanilla", "vanilla beans": "vanilla", "vanilla pod": "vanilla",
  "black sesame seeds": "sesame seeds", "white sesame seeds": "sesame seeds", "toasted sesame seeds": "sesame seeds",
  "tomato puree": "tomato sauce", passata: "tomato sauce",
  "green cabbage": "cabbage", "red cabbage": "cabbage", "purple cabbage": "cabbage", "savoy cabbage": "cabbage",
  "long grain white rice": "White Rice", "long grain rice": "White Rice",
  "steamed japanese rice": "sushi rice", "japanese short grain rice": "sushi rice",
  "buckwheat flour": "Buckwheat", "sorghum flour": "flour", "spelt flour": "Spelt Berries", "rye flour": "Rye Berries",
  "anchovy kelp stock": "dashi", "kelp stock": "kombu",
  "makrut lime leaves": "Lime", "kaffir lime leaves": "Lime",
  "yellow pepper": "bell pepper", "red pepper": "bell pepper",
  "full fat coconut milk": "coconut milk", "light coconut milk": "coconut milk", "sweetened condensed milk": "Evaporated Milk",
  // Top recipe-corpus resolutions
  "feta cheese": "feta", "ricotta cheese": "ricotta", "whole milk ricotta cheese": "ricotta",
  "whole milk ricotta": "ricotta", "part skim ricotta": "ricotta", "part skim ricotta cheese": "ricotta",
  "full fat yogurt": "Yogurt", "plain greek yogurt": "Greek Yogurt", "rich almond milk": "almond milk",
  "tomato passata": "tomato sauce", "vine ripened tomatoes": "tomato", "vine ripened tomato": "tomato",
  "granny smith apples": "apple", "granny smith apple": "apple", "iceberg lettuce": "lettuce",
  "short grain white rice": "short_grain_rice", "short grain brown rice": "brown rice", "long grain brown rice": "brown rice",
  "semolina flour": "semolina", "brown rice flour": "rice flour", "tapioca starch flour": "tapioca flour", "tapioca starch": "tapioca flour",
  "bittersweet chocolate": "dark chocolate", "semisweet chocolate": "dark chocolate",
  "pork loin chops": "Pork", "baharat spice blend": "baharat",
  "kashmiri red chili powder": "chili powder", "chinkiang black vinegar": "black vinegar",
};

/**
 * Cross-cut meat/poultry fallbacks omitted from default nutrition aggregation
 * so fat/calorie estimates stay conservative unless opted into (`allowCutFallback: true`).
 */
export const CULINARY_CUT_FALLBACK_ALIASES: Readonly<Record<string, string>> = {
  "pork belly": "Pork", "pork shoulder": "Pork", "pork butt": "Pork", "pork ribs": "Pork", "ground pork": "Pork",
  "chicken thighs": "Chicken", "chicken thigh": "Chicken", "chicken wings": "Chicken",
  "chicken drumsticks": "Chicken", "chicken legs": "Chicken", "ground chicken": "Chicken", "rotisserie chicken": "Chicken",
  "beef chuck": "Beef", "beef brisket": "Beef", "beef short ribs": "Beef", "beef sirloin": "Beef",
  "beef tenderloin": "Beef", "beef shank": "Beef", "ribeye steak": "Beef", "sirloin steak": "Beef",
  "skirt steak": "Beef", "stewing beef": "Beef", oxtail: "Beef",
  "lamb shanks": "Lamb", "lamb shank": "Lamb", "ground lamb": "Lamb",
};
