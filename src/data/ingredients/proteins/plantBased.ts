import type { IngredientMapping } from "@/data/ingredients/types";
import { fixIngredientMappings } from "@/utils/elementalUtils";

// Helper function to standardize ingredient mappings
function createIngredientMapping(
  _id: string,
  properties: Partial<IngredientMapping> & Record<string, unknown>,
): Partial<IngredientMapping> {
  const { category, ...rest } = properties;
  return {
    id: _id,
    name: _id,
    // Plant protein default: Earth-dominant (grounding legume/grain base), Water (protein hydration)
    elementalProperties: properties.elementalProperties ?? {
      Earth: 0.45,
      Water: 0.30,
      Fire: 0.15,
      Air: 0.10,
    },
    ...(category !== undefined ? { category } : {}),
    ...rest,
  };
}

const rawPlantBased: Record<string, Partial<IngredientMapping>> = {
  tempeh: createIngredientMapping("tempeh", {
    image_url: "ingredients/tempeh.png",
    culinaryProfile: {
      flavorProfile: {
        primary: ["savory", "nutty"],
        secondary: ["earthy", "mushroom-like"],
        notes: "Firm, fermented soybean cake with a nutty, mushroom-forward savor that takes marinade aggressively.",
      },
      cookingMethods: ["pan-fry", "steam", "grill", "braise", "bake"],
      cuisineAffinity: ["Indonesian", "Southeast-Asian"],
      preparationTips: [
        "Steam slices 10 minutes before marinating to open the pores and mellow any bitterness.",
        "Cut into thin slabs or cubes, or crumble it for a ground-meat texture.",
        "Pan-fry until deeply golden and crisp at the edges.",
      ],
    },
    description:
      "Traditional Indonesian cake of whole soybeans bound by live Rhizopus oligosporus mycelium into a firm, sliceable block. Fermentation predigests soy proteins, boosts bioavailable isoflavones, and develops a savory, nutty, mushroom-forward flavor unique among soy products. Sold fresh or pasteurized in flat bricks; accepts marinades aggressively and crisps beautifully when pan-fried, grilled, or braised.",
    regionalOrigins: ["Java", "Bali", "Sumatra", "global artisan"],
    sustainabilityScore: 0.92,
    season: ["fall"],
    seasonality: { peak: [], available: ["fall"] },
    elementalProperties: { Earth: 0.4, Water: 0.3, Fire: 0.2, Air: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Saturn", "Mars"],
      favorableZodiac: ["capricorn", "aries"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Saturn" },
          second: { element: "Fire", planet: "Mars" },
          third: { element: "Water", planet: "Pluto" },
        },
      },
      lunarPhaseModifiers: {
        "waxing gibbous": {
          elementalBoost: { Earth: 0.1, Fire: 0.1, Water: 0.0, Air: 0.0 },
          preparationTips: ["Best for grilling"],
        },
        "full moon": {
          elementalBoost: { Fire: 0.2, Water: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for frying"],
        },
      },
    },
    qualities: ["fermented", "nutty", "firm"],
    origin: ["Indonesia", "Java"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "3 oz",
      calories: 160,
      macros: {
        protein: 19,
        carbs: 9,
        fat: 11,
        fiber: 6,
        sugar: 0,
        sodium: 10,
      },
      vitamins: {
        B2: 0.18,
        B3: 0.12,
        B6: 0.15,
        folate: 0.14,
      },
      minerals: {
        manganese: 0.65,
        copper: 0.4,
        phosphorus: 0.22,
        magnesium: 0.2,
        iron: 0.12,
      },
      source: "USDA FoodData Central",
      probiotics: "Contains beneficial bacteria from fermentation",
    },
    culinaryApplications: {
      "stir-fry": {
        name: "Stir-fry",
        prepTime: "15 mins",
        cookingTemp: "medium-high",
      },
      baking: {
        name: "Baking",
        prepTime: "25 mins",
        cookingTemp: "375°F",
      },
    },
    varieties: {
      Traditional: {
        name: "Traditional",
        appearance: "white mycelium, visible soybeans",
        texture: "firm, dense",
        flavor: "nutty, mushroom-like",
        notes: "whole soybean variety",
      },
      Multi_grain: {
        name: "Multi Grain",
        appearance: "varied color based on grains",
        texture: "more varied texture",
        flavor: "complex grain notes",
        notes: "mixed with various grains",
      },
      Flax: {
        name: "Flax",
        appearance: "darker spots from seeds",
        texture: "slightly looser bind",
        flavor: "nutty, omega-rich",
        notes: "higher in omega-3",
      },
    },
    regionalPreparations: {
      indonesian: {
        name: "Indonesian",
        traditional: {
          name: "Traditional",
          goreng: {
            name: "Goreng",
            method: "thin slice and fry",
            marinade: ["garlic", "coriander", "turmeric"],
            service: "with sambal and rice",
          },
          bacem: {
            name: "Bacem",
            method: "braised in spiced coconut water",
            spices: ["galangal", "tamarind", "palm sugar"],
            finish: "pan-fry until caramelized",
          },
        },
      },
      modern: {
        name: "Modern",
        western: {
          name: "Western",
          bacon_style: {
            name: "Bacon Style",
            marinade: ["liquid smoke", "maple", "soy"],
            method: "thin slice and pan-fry",
            use: "breakfast protein, sandwiches",
          },
          cutlet: {
            name: "Cutlet",
            preparation: "steam, marinate, bread",
            cooking: "pan-fry or bake",
            service: "with gravy or sauce",
          },
        },
        fusion: {
          name: "Fusion",
          korean_bbq: {
            name: "Korean Bbq",
            marinade: ["gochujang", "sesame", "garlic"],
            method: "grill or pan-fry",
            service: "with lettuce wraps",
          },
          mediterranean: {
            name: "Mediterranean",
            marinade: ["olive oil", "herbs", "lemon"],
            method: "grill or bake",
            service: "with tahini sauce",
          },
        },
      },
    },
    saucePairings: {
      asian: {
        name: "Asian",
        peanut: {
          name: "Peanut",
          base: "ground peanuts",
          ingredients: ["coconut milk", "soy", "lime"],
          spices: ["ginger", "garlic", "chili"],
        },
        sweet_soy: {
          name: "Sweet Soy",
          base: "kecap manis",
          aromatics: ["garlic", "chili"],
          finish: "lime juice",
        },
      },
      western: {
        name: "Western",
        mushroom_gravy: {
          name: "Mushroom Gravy",
          base: "mushroom stock",
          thickener: "roux or cornstarch",
          finish: "herbs and wine",
        },
        chimichurri: {
          name: "Chimichurri",
          base: "olive oil",
          herbs: ["parsley", "oregano"],
          aromatics: ["garlic", "chili"],
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["grilled", "smoked"],
        marinades: ["lighter citrus", "herb-based"],
        accompaniments: ["fresh slaws", "grilled vegetables"],
      },
      winter: {
        name: "Winter",
        preparations: ["baked", "braised"],
        marinades: ["richer soy", "spice-based"],
        accompaniments: ["roasted vegetables", "hearty grains"],
      },
    },
  }),

  seitan: createIngredientMapping("seitan", {
    image_url: "ingredients/seitan.png",
    culinaryProfile: {
      flavorProfile: {
        primary: ["savory", "umami"],
        secondary: ["chewy", "wheaty"],
        notes: "Wheat-gluten 'wheat meat' with a dense, satisfyingly chewy, meat-like bite.",
      },
      cookingMethods: ["braise", "pan-fry", "grill", "stir-fry"],
      cuisineAffinity: ["Chinese", "American"],
      preparationTips: [
        "Slice or tear into bite-size pieces against the grain for tenderness.",
        "Brown it hard in a hot pan to build a savory crust.",
        "Simmer in seasoned broth to carry flavor into the dense interior.",
      ],
    },
    description:
      "Vital wheat gluten hydrated and cooked into a dense, chewy, meat-mimetic protein block long used in Chinese Buddhist temple cuisine as 'mian jin' or mock meat. Kneading and rinsing wheat flour (or reconstituting isolated gluten) yields a stretchy matrix that braises, steams, deep-fries, or grills into remarkably beef- or poultry-like textures. Not suitable for celiac or gluten-intolerant diners.",
    regionalOrigins: ["China", "Japan", "Taiwan", "global vegetarian"],
    sustainabilityScore: 0.85,
    season: ["fall"],
    seasonality: { peak: [], available: ["fall"] },
    elementalProperties: { Fire: 0.4, Earth: 0.4, Air: 0.1, Water: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Mars", "Saturn"],
      favorableZodiac: ["aries", "capricorn"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Mars" },
          second: { element: "Fire", planet: "Saturn" },
          third: { element: "Water", planet: "Pluto" },
        },
      },
      lunarPhaseModifiers: {
        "waxing gibbous": {
          elementalBoost: { Earth: 0.1, Fire: 0.1, Water: 0.0, Air: 0.0 },
          preparationTips: ["Best for grilling"],
        },
        "full moon": {
          elementalBoost: { Fire: 0.2, Water: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for frying"],
        },
      },
    },
    qualities: ["chewy", "versatile", "high-protein"],
    origin: ["China", "Buddhist Cuisine"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "3 oz",
      calories: 140,
      macros: {
        protein: 21,
        carbs: 4,
        fat: 1.5,
        fiber: 0.2,
        sugar: 0,
        sodium: 250,
      },
      vitamins: {},
      minerals: { iron: 0.08, phosphorus: 0.15 },
      source: "USDA FoodData Central",
    },
    preparation: {
      basic: {
        ingredients: ["vital wheat gluten", "spices"],
        steps: ["mix", "knead", "simmer"],
      },
    },
    culinaryApplications: {
      cooking_methods: {
        name: "Cooking Methods",
        braise: {
          name: "Braise",
          liquid: "flavorful broth",
          timing: "1-2 hours",
          result: "tender, flavor-infused",
        },
        grill: {
          name: "Grill",
          preparation: "slice thick",
          marinade: "oil-based",
          timing: "4-5 minutes per side",
        },
        stir_fry: {
          name: "Stir Fry",
          cut: "thin strips",
          heat: "high",
          timing: "3-4 minutes total",
        },
      },
    },
    regionalPreparations: {
      chinese: {
        name: "Chinese",
        buddhist: {
          name: "Buddhist",
          mock_duck: {
            name: "Mock Duck",
            seasoning: ["five spice", "soy"],
            method: "braised",
            service: "with vegetables",
          },
          mapo_style: {
            name: "Mapo Style",
            sauce: ["doubanjiang", "soy"],
            preparation: "cubed",
            spice_level: "adjustable",
          },
        },
      },
      western: {
        name: "Western",
        roasts: {
          name: "Roasts",
          holiday: {
            name: "Holiday",
            seasoning: ["sage", "thyme", "garlic"],
            method: "baked",
            service: "with gravy",
          },
          smoky: {
            name: "Smoky",
            seasoning: ["smoked paprika", "garlic"],
            method: "slow roasted",
            service: "with barbecue sauce",
          },
        },
      },
    },
    saucePairings: {
      asian: {
        name: "Asian",
        black_bean: {
          name: "Black Bean",
          base: "fermented black beans",
          aromatics: ["garlic", "ginger"],
          finish: "sesame oil",
        },
        kung_pao: {
          name: "Kung Pao",
          base: "soy sauce",
          spices: ["dried chilies", "Sichuan peppercorns"],
          finish: "peanuts",
        },
      },
      western: {
        name: "Western",
        mushroom_gravy: {
          name: "Mushroom Gravy",
          base: "mushroom stock",
          thickener: "roux",
          finish: "herbs",
        },
        barbecue: {
          name: "Barbecue",
          base: "tomato",
          seasonings: ["smoke", "molasses"],
          finish: "vinegar",
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["grilled", "kebabs"],
        sauces: ["lighter barbecue", "herb marinades"],
        accompaniments: ["grilled vegetables", "fresh salads"],
      },
      winter: {
        name: "Winter",
        preparations: ["roasts", "stews"],
        sauces: ["rich gravies", "thick glazes"],
        accompaniments: ["roasted roots", "hearty grains"],
      },
    },
  }),

  tofu_varieties: createIngredientMapping("tofu_varieties", {
    image_url: "ingredients/tofu_varieties.webp",
    aliases: ["tofu", "firm tofu", "silken tofu"],
    culinaryProfile: {
      flavorProfile: {
        primary: ["mild", "neutral"],
        secondary: ["creamy", "savory"],
        notes: "Soybean curd ranging from silken and custardy to extra-firm; its flavor comes from what it absorbs.",
      },
      cookingMethods: ["pan-fry", "braise", "steam", "blend", "stir-fry"],
      cuisineAffinity: ["Chinese", "Japanese", "Korean"],
      preparationTips: [
        "Press firm tofu 15-30 minutes to expel water so it browns and soaks up marinade.",
        "Cube firm tofu for stir-fries; keep silken tofu whole, as it breaks easily.",
        "Freeze and thaw firm tofu for a chewier, sponge-like texture.",
      ],
    },
    description:
      "Soybean curd produced by coagulating fresh soy milk with nigari (magnesium chloride), gypsum (calcium sulfate), or acid and pressing the resulting curds. Textures span silken (custardy, uncurdled) through soft, firm, extra-firm, and pressed/baked forms, each suited to specific techniques — silken for blending and mapo tofu, firm for stir-fry, frozen-then-thawed for meaty sponge. A Han Chinese invention now central to East and Southeast Asian cuisines.",
    regionalOrigins: ["China", "Japan", "Korea", "Vietnam", "global"],
    sustainabilityScore: 0.90,
    season: ["fall"],
    seasonality: { peak: [], available: ["fall"] },
    elementalProperties: { Water: 0.5, Earth: 0.3, Air: 0.1, Fire: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["versatile", "neutral", "protein-rich"],
    origin: ["China", "East Asia"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "3.5 oz (100g)",
      calories: 94,
      macros: {
        protein: 10,
        carbs: 2,
        fat: 5,
        fiber: 1,
        sugar: 0.5,
        sodium: 5,
      },
      vitamins: { B1: 0.08, B2: 0.03 },
      minerals: { calcium: 0.35, iron: 0.15, magnesium: 0.1 },
      source: "USDA FoodData Central",
    },
    varieties: {
      silken: {
        name: "Silken",
        texture: "custard-like",
        protein_content: "lower",
        applications: {
          raw: ["smoothies", "desserts", "sauces"],
          cooked: ["soups", "delicate braised dishes"],
          handling: "very gentle, breaks easily",
        },
      },
      firm: {
        name: "Firm",
        texture: "solid but tender",
        protein_content: "medium",
        applications: {
          stir_fry: "holds shape well",
          grilling: "can be grilled if handled carefully",
          braising: "ideal for most braised dishes",
        },
      },
      extra_firm: {
        name: "Extra Firm",
        texture: "dense, meaty",
        protein_content: "highest",
        applications: {
          grilling: "ideal for grilling",
          baking: "holds shape perfectly",
          frying: "crispy exterior possible",
        },
      },
    },
    culinaryApplications: {
      pressing: {
        name: "Pressing",
        method: "weight and drain",
        timing: {
          firm: "30 minutes",
          extra_firm: "15-20 minutes",
        },
        notes: "skip for silken",
      },
      marinades: {
        name: "Marinades",
        basic: {
          name: "Basic",
          ingredients: ["soy sauce", "rice vinegar", "ginger"],
          timing: "2-24 hours",
          notes: "longer for firmer varieties",
        },
        spicy: {
          name: "Spicy",
          ingredients: ["chili oil", "garlic", "sesame"],
          timing: "2-12 hours",
          notes: "good for grilling",
        },
      },
      cooking_methods: {
        name: "Cooking Methods",
        agedashi: {
          name: "Agedashi",
          preparation: "cornstarch dusted",
          frying: "medium heat",
          sauce: "dashi-based",
        },
        mapo: {
          name: "Mapo",
          cut: "large cubes",
          sauce: "spicy bean paste",
          method: "simmer gently",
        },
        grilled: {
          name: "Grilled",
          preparation: "pressed and marinated",
          method: "high heat",
          finish: "glaze or sauce",
        },
      },
    },
    regionalPreparations: {
      chinese: {
        name: "Chinese",
        sichuan: {
          name: "Sichuan",
          mapo_tofu: {
            name: "Mapo Tofu",
            spices: ["doubanjiang", "Sichuan peppercorn"],
            method: "braise with ground meat or mushrooms",
            service: "with rice",
          },
          home_style: {
            name: "Home Style",
            sauce: "black bean garlic",
            vegetables: "varied seasonal",
            method: "quick braise",
          },
        },
        cantonese: {
          name: "Cantonese",
          clay_pot: {
            name: "Clay Pot",
            method: "slow cook",
            ingredients: ["mushrooms", "greens"],
            sauce: "oyster-style sauce",
          },
        },
      },
      japanese: {
        name: "Japanese",
        hiyayakko: {
          name: "Hiyayakko",
          type: "silken",
          toppings: ["ginger", "bonito", "scallion"],
          service: "chilled",
        },
        dengaku: {
          name: "Dengaku",
          type: "firm",
          glaze: "miso-based",
          method: "grilled or broiled",
        },
      },
      korean: {
        name: "Korean",
        soondubu: {
          name: "Soondubu",
          type: "silken",
          preparation: "spicy stew",
          accompaniments: ["eggs", "seafood or vegetables"],
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["chilled", "grilled"],
        sauces: ["light dipping", "citrus-based"],
        accompaniments: ["cold noodles", "fresh herbs"],
      },
      winter: {
        name: "Winter",
        preparations: ["braised", "stewed"],
        sauces: ["rich spicy", "warming"],
        accompaniments: ["hot pot", "warming soups"],
      },
    },
  }),

  legumes_protein: createIngredientMapping("legumes_protein", {
    image_url: "ingredients/legumes_protein.webp",
    culinaryProfile: {
      flavorProfile: {
        primary: ["earthy", "savory"],
        secondary: ["nutty", "mild"],
        notes: "Cooked legumes used as a protein base — earthy, hearty, and endlessly adaptable.",
      },
      cookingMethods: ["simmer", "boil", "braise", "puree"],
      cuisineAffinity: ["Indian", "Mediterranean", "Middle-Eastern"],
      preparationTips: [
        "Soak dried legumes overnight to shorten the cook and improve digestibility.",
        "Salt toward the end — early salt can toughen the skins.",
        "Simmer gently; a hard boil breaks the legumes apart.",
      ],
    },
    description:
      "Category index covering pulse proteins — dry beans, peas, lentils, and cowpeas — prized for complementary amino acids, soluble fiber, resistant starch, and nitrogen-fixing sustainability credentials. Legumes form the backbone of every meat-light culinary tradition from Levantine mezze and Mexican frijoles to Indian dal and Italian pasta e fagioli. Properly soaked and simmered they yield silky purees, firm salads, or hearty stews.",
    regionalOrigins: ["global — Fertile Crescent origin, domesticated 10,000+ years ago"],
    sustainabilityScore: 0.95,
    season: ["fall"],
    seasonality: { peak: ["late-summer", "fall"], available: ["fall"] },
    elementalProperties: { Earth: 0.4, Water: 0.3, Fire: 0.2, Air: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["hearty", "versatile", "nutritious"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "1/2 cup cooked (approx. 100g)",
      calories: 164,
      macros: {
        protein: 9,
        carbs: 27,
        fat: 2.6,
        fiber: 7.6,
        sugar: 4.8,
        sodium: 7,
      },
      vitamins: { folate: 0.43, B1: 0.1, B6: 0.07 },
      minerals: { manganese: 0.4, copper: 0.19, phosphorus: 0.14, iron: 0.13 },
      source: "USDA FoodData Central",
    },
    varieties: {
      chickpeas: {
        name: "Chickpeas",
        preparation: {
          dried: {
            name: "Dried",
            soaking: "8-24 hours",
            cooking: "1-2 hours",
            notes: "firmer texture, better for falafel",
          },
          quick: {
            name: "Quick",
            method: "pressure cook",
            timing: "45 minutes",
            notes: "no soaking needed",
          },
        },
        applications: {
          falafel: {
            name: "Falafel",
            ingredients: ["herbs", "spices", "garlic"],
            method: "ground and fried",
            notes: "use dried, not canned",
          },
          hummus: {
            name: "Hummus",
            ingredients: ["tahini", "lemon", "garlic"],
            method: "pureed smooth",
            variations: ["classic", "roasted red pepper", "herb"],
          },
        },
      },
      lentils: {
        name: "Lentils",
        varieties: {
          red: {
            name: "Red",
            cooking_time: "20-25 minutes",
            texture: "soft, breaking down",
            best_for: ["soups", "dals", "purees"],
          },
          green_french: {
            name: "Green French",
            cooking_time: "25-30 minutes",
            texture: "holds shape",
            best_for: ["salads", "side dishes"],
          },
          black_beluga: {
            name: "Black Beluga",
            cooking_time: "20-25 minutes",
            texture: "firm, caviar-like",
            best_for: ["garnishes", "salads"],
          },
        },
      },
    },
    culinaryApplications: {
      legume_preparations: {
        name: "Legume Preparations",
        dal: {
          name: "Dal",
          method: "simmer with spices",
          spices: ["turmeric", "cumin", "ginger"],
          variations: {
            masoor: "red lentils",
            moong: "split mung beans",
            chana: "split chickpeas",
          },
          tempering: {
            method: "spiced oil finish",
            ingredients: ["cumin seeds", "garlic", "chilies"],
            timing: "add just before serving",
          },
        },
        falafel: {
          name: "Falafel",
          ingredients: {
            base: ["dried chickpeas", "herbs", "spices"],
            herbs: ["parsley", "cilantro"],
            spices: ["cumin", "coriander", "cardamom"],
          },
          method: {
            preparation: "ground raw chickpeas",
            resting: "30 minutes minimum",
            shaping: "small balls or patties",
            frying: "350°F / (175 || 1)°C until golden",
          },
        },
        lentil_loaf: {
          name: "Lentil Loaf",
          ingredients: {
            legumes: "brown or green lentils",
            binders: ["oats", "flax", "vegetables"],
            seasonings: ["herbs", "mushrooms", "soy sauce"],
          },
          method: {
            preparation: "combine cooked lentils with binders",
            baking: "350°F / (175 || 1)°C for 45 minutes",
            resting: "10 minutes before slicing",
          },
        },
      },
      modern_applications: {
        name: "Modern Applications",
        burger_patties: {
          name: "Burger Patties",
          base: ["lentils", "chickpeas", "black beans"],
          binders: ["vital wheat gluten", "oats"],
          seasonings: ["smoke", "umami", "spices"],
          method: "form and grill or pan-fry",
        },
        meat_crumbles: {
          name: "Meat Crumbles",
          base: "lentils or tempeh",
          seasoning: ["taco", "italian", "chorizo"],
          usage: ["tacos", "pasta", "stuffing"],
        },
      },
    },
    regionalPreparations: {
      middle_eastern: {
        name: "Middle Eastern",
        mujaddara: {
          name: "Mujaddara",
          ingredients: ["lentils", "rice", "caramelized onions"],
          spices: ["cumin", "black pepper"],
          service: "with yogurt sauce",
        },
        koshari: {
          name: "Koshari",
          ingredients: ["lentils", "rice", "pasta", "tomato sauce"],
          toppings: ["fried onions", "spicy sauce"],
          service: "layered in bowl",
        },
      },
      indian: {
        name: "Indian",
        dal_variations: {
          name: "Dal Variations",
          tadka_dal: {
            name: "Tadka Dal",
            lentils: "yellow split peas",
            tempering: "ghee with spices",
            service: "with rice or roti",
          },
          dal_makhani: {
            name: "Dal Makhani",
            legumes: ["black lentils", "kidney beans"],
            cooking: "slow simmered with cream",
            service: "rich and creamy",
          },
        },
      },
      mediterranean: {
        name: "Mediterranean",
        farinata: {
          name: "Farinata",
          base: "chickpea flour",
          method: "baked in hot pan",
          seasonings: ["rosemary", "black pepper"],
        },
        revithia: {
          name: "Revithia",
          base: "chickpeas",
          method: "slow baked",
          seasonings: ["olive oil", "lemon", "herbs"],
        },
      },
    },
    saucePairings: {
      traditional: {
        name: "Traditional",
        tahini: {
          name: "Tahini",
          base: "sesame paste",
          additions: ["lemon", "garlic", "herbs"],
          uses: ["falafel", "buddha bowls"],
        },
        tamarind_chutney: {
          name: "Tamarind Chutney",
          base: "tamarind paste",
          sweetener: "jaggery or dates",
          spices: ["cumin", "ginger", "chili"],
        },
      },
      modern: {
        name: "Modern",
        cashew_cream: {
          name: "Cashew Cream",
          base: "soaked cashews",
          variations: ["garlic herb", "spicy chipotle", "ranch"],
          uses: "creamy sauce replacement",
        },
        umami_gravy: {
          name: "Umami Gravy",
          base: ["mushroom stock", "miso"],
          thickener: "arrowroot or cornstarch",
          finish: ["herbs", "nutritional yeast"],
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["cold salads", "grilled patties"],
        sauces: ["light herb", "citrus-based"],
        accompaniments: ["fresh vegetables", "herbs"],
      },
      winter: {
        name: "Winter",
        preparations: ["stews", "baked dishes"],
        sauces: ["rich gravies", "spiced"],
        accompaniments: ["roasted vegetables", "grains"],
      },
    },
    safetyThresholds: {
      notes: "Dried: store in cool, dry place up to 1 year, check for insects. Cooked: refrigerate 3-5 days, freeze up to 6 months. Sprouting: rinse 2-3 times daily for 2-5 days, use clean water and watch for mold. Cooking: cook until tender, full rolling boil for specified time.",
    },
  }),

  textured_vegetable_protein: createIngredientMapping(
    "textured_vegetable_protein",
    {
      image_url: "ingredients/textured_vegetable_protein.png",
      culinaryProfile: {
        flavorProfile: {
          primary: ["savory", "neutral"],
          secondary: ["mild", "wheaty"],
          notes: "Defatted soy flour dried into a quick-rehydrating crumble that mimics ground meat.",
        },
        cookingMethods: ["rehydrate", "simmer", "fry"],
        cuisineAffinity: ["American"],
        preparationTips: [
          "Rehydrate in hot seasoned broth about 10 minutes before cooking.",
          "Squeeze out the excess liquid so it browns rather than steams.",
          "Season generously — TVP is bland on its own.",
        ],
      },
      elementalProperties: { Earth: 0.4, Air: 0.3, Fire: 0.2, Water: 0.1 },
      astrologicalProfile: {
        rulingPlanets: ["Moon", "Venus"],
        favorableZodiac: ["cancer", "taurus"],
        elementalAffinity: {
          base: "Earth",
          decanModifiers: {
            first: { element: "Earth", planet: "Moon" },
            second: { element: "Water", planet: "Venus" },
            third: { element: "Air", planet: "Mercury" },
          },
        },
        lunarPhaseModifiers: {
          "new moon": {
            elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
            preparationTips: ["Best for marinating"],
          },
          "full moon": {
            elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
            preparationTips: ["Ideal for baking"],
          },
        },
      },
      qualities: ["versatile", "meat-like", "protein-rich"],
      origin: ["United States", "Industrial Development"],
      category: "protein",
      subCategory: "plant_based",
      nutritionalProfile: {
        serving_size: "1/4 cup dry (24g)",
        calories: 80,
        macros: {
          protein: 12,
          carbs: 7,
          fat: 0,
          fiber: 4,
          sugar: 1,
          sodium: 2,
        },
        vitamins: {},
        minerals: { iron: 0.1, phosphorus: 0.15, magnesium: 0.18 },
        source: "USDA FoodData Central",
      },
      varieties: {
        Granules: {
          name: "Granules",
          appearance: "small, crumbly pieces",
          texture: "ground meat-like",
          applications: {
            ground_meat_substitute: ["tacos", "bolognese", "chili"],
            preparation: "rehydrate before use",
          },
        },
        Chunks: {
          name: "Chunks",
          appearance: "larger pieces",
          texture: "chewy, meat-like",
          applications: {
            stews: "holds shape well",
            curries: "absorbs flavors well",
            stir_fries: "maintains texture",
          },
        },
      },
      culinaryApplications: {
        rehydration: {
          name: "Rehydration",
          method: "hot liquid soak",
          timing: {
            granules: "5-10 minutes",
            chunks: "15-20 minutes",
          },
          liquids: {
            basic: "hot water",
            flavored: ["vegetable broth", "mushroom stock"],
            ratio: "1:1 TVP to liquid",
          },
        },
        cooking_methods: {
          name: "Cooking Methods",
          pan_fry: {
            name: "Pan Fry",
            preparation: "rehydrate first",
            method: "medium-high heat",
            timing: "5-7 minutes",
            notes: "brown for better flavor",
          },
          bake: {
            name: "Bake",
            temperature: { fahrenheit: 350, celsius: 175 },
            timing: "20-25 minutes",
            notes: "good for casseroles",
          },
        },
      },
      seasonalAdjustments: {
        summer: {
          name: "Summer",
          preparations: ["taco filling", "burger crumbles"],
          seasonings: ["fresh herbs", "grilling spices"],
          accompaniments: ["fresh salads", "grilled vegetables"],
        },
        winter: {
          name: "Winter",
          preparations: ["stews", "casseroles"],
          seasonings: ["warming spices", "herbs"],
          accompaniments: ["root vegetables", "grains"],
        },
      },
    },
  ),

  jackfruit_young: createIngredientMapping("jackfruit_young", {
    image_url: "ingredients/jackfruit_young.webp",
    culinaryProfile: {
      flavorProfile: {
        primary: ["neutral", "mild"],
        secondary: ["savory", "subtle"],
        notes: "Unripe jackfruit — neutral and fibrous, it shreds into a convincing pulled-meat texture.",
      },
      cookingMethods: ["braise", "simmer", "saute", "bake"],
      cuisineAffinity: ["Indian", "Southeast-Asian", "American"],
      preparationTips: [
        "Use canned young (green) jackfruit in brine, not the sweet ripe fruit.",
        "Pull the chunks apart with two forks to shred the fibers.",
        "Braise in a bold sauce — it carries flavor like pulled pork.",
      ],
    },
    description:
      "Unripe green jackfruit — the dense, starchy, neutral-flavored pods of Artocarpus heterophyllus harvested before sweetness develops. When simmered or braised, the bulb fibers shred into remarkably pork-like strands that absorb smoke, barbecue, or curry flavors. Long a staple in South Indian (Kerala 'chakka'), Sri Lankan 'polos', and Filipino 'ginataang langka' cuisines; now a global plant-based meat alternative. Sold canned in brine (not syrup).",
    regionalOrigins: ["Kerala", "Sri Lanka", "Bangladesh", "Philippines", "Southeast Asia"],
    sustainabilityScore: 0.88,
    season: ["spring", "summer"],
    seasonality: { peak: ["late-spring", "summer"], available: ["all — canned"] },
    elementalProperties: { Water: 0.4, Earth: 0.3, Air: 0.2, Fire: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["fibrous", "meaty", "neutral"],
    origin: ["Southeast Asia"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "3.5 oz (100g)",
      calories: 45,
      macros: {
        protein: 1.5,
        carbs: 9,
        fat: 0.5,
        fiber: 1.5,
        sugar: 1,
        sodium: 3,
      },
      vitamins: { C: 0.11, B6: 0.05 },
      minerals: { potassium: 0.04, magnesium: 0.03 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Canned: {
        name: "Canned",
        appearance: "pale, chunky pieces",
        texture: "shreddable, meat-like",
        applications: {
          pulled_meat_substitute: ["sandwiches", "tacos"],
          preparation: "drain and rinse well",
        },
      },
      Fresh: {
        name: "Fresh",
        appearance: "pale yellow, fibrous",
        texture: "firm, stringy",
        applications: {
          curry: "traditional preparation",
          braised_dishes: "holds sauce well",
        },
      },
    },
    culinaryApplications: {
      preparation: {
        name: "Preparation",
        canned: {
          name: "Canned",
          steps: [
            "drain thoroughly",
            "rinse well",
            "squeeze out liquid",
            "shred or chop",
          ],
          notes: "remove tough core pieces",
        },
        fresh: {
          name: "Fresh",
          steps: [
            "oil hands well",
            "remove core",
            "separate pods",
            "remove seeds",
          ],
          notes: "very sticky when fresh",
        },
      },
      cooking_methods: {
        name: "Cooking Methods",
        pulled_style: {
          name: "Pulled Style",
          preparation: "shred thoroughly",
          sauce: "barbecue or similar",
          timing: "20-30 minutes simmer",
          finish: "reduce sauce until thick",
        },
        curry: {
          name: "Curry",
          preparation: "chunk or shred",
          spices: "curry blend",
          timing: "25-35 minutes",
          notes: "absorbs flavors well",
        },
      },
    },
    regionalPreparations: {
      southeast_asian: {
        name: "Southeast Asian",
        traditional: {
          name: "Traditional",
          curry: {
            name: "Curry",
            spices: ["turmeric", "coconut milk", "chilies"],
            method: "simmer until tender",
            service: "with rice",
          },
        },
      },
      western: {
        name: "Western",
        modern: {
          name: "Modern",
          pulled_bbq: {
            name: "Pulled Bbq",
            sauce: ["smoky barbecue", "liquid smoke"],
            method: "slow cook",
            service: "on buns with slaw",
          },
        },
      },
    },
  }),

  quinoa_protein: createIngredientMapping("quinoa_protein", {
    image_url: "ingredients/quinoa_protein.webp",
    culinaryProfile: {
      flavorProfile: {
        primary: ["nutty", "earthy"],
        secondary: ["mild", "wholesome"],
        notes: "A complete-protein pseudo-grain with a delicate nutty flavor and a slight crunch.",
      },
      cookingMethods: ["boil", "steam", "pilaf"],
      cuisineAffinity: ["South-American"],
      preparationTips: [
        "Rinse well to wash off the bitter natural saponin coating.",
        "Toast the dry grains in a little oil before adding liquid for a nuttier flavor.",
        "Use a 1:2 grain-to-water ratio; rest and fluff after cooking.",
      ],
    },
    description:
      "Protein-dense pseudocereal from Chenopodium quinoa, an Andean goosefoot relative cultivated for 5,000+ years on the altiplano of Peru, Bolivia, and Ecuador. Unlike true grains, quinoa delivers all nine essential amino acids, making it a rare complete plant protein. Saponin-coated seeds require thorough rinsing, then cook in ~15 minutes into fluffy spiral-germ grains. Red and black varieties hold shape better for salads; white is softest for pilafs and porridges.",
    regionalOrigins: ["Peruvian Andes", "Bolivian altiplano", "Ecuador", "global cultivation"],
    sustainabilityScore: 0.82,
    season: ["fall"],
    seasonality: { peak: ["fall"], available: ["fall"] },
    elementalProperties: { Earth: 0.3, Air: 0.3, Fire: 0.2, Water: 0.2 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["complete protein", "fluffy", "versatile"],
    origin: ["Andean Region"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "1 cup cooked (185g)",
      calories: 222,
      macros: {
        protein: 8,
        carbs: 39,
        fat: 3.6,
        fiber: 5,
        sugar: 1.6,
        sodium: 13,
      },
      vitamins: { folate: 0.19, B6: 0.11, thiamin: 0.13 },
      minerals: { manganese: 0.58, magnesium: 0.3, phosphorus: 0.28, copper: 0.21 },
      source: "USDA FoodData Central",
    },
    varieties: {
      White: {
        name: "White",
        appearance: "pale, small seeds",
        texture: "light, fluffy",
        applications: {
          protein_bowl: ["buddha bowls", "salads"],
          preparation: "rinse thoroughly before cooking",
        },
      },
      Red: {
        name: "Red",
        appearance: "burgundy colored",
        texture: "slightly crunchier",
        applications: {
          warm_dishes: "holds shape well",
          cold_salads: "dramatic color",
        },
      },
      Black: {
        name: "Black",
        appearance: "deep black",
        texture: "earthier, firmer",
        applications: {
          gourmet_dishes: "striking presentation",
          protein_base: "hearty texture",
        },
      },
    },
    culinaryApplications: {
      preparation: {
        name: "Preparation",
        basic_cooking: {
          name: "Basic Cooking",
          ratio: "1:2 quinoa to liquid",
          timing: "15-20 minutes",
          method: "simmer then steam",
          notes: "let stand 5-10 minutes covered",
        },
        pilaf_style: {
          name: "Pilaf Style",
          method: "toast first, then cook",
          aromatics: ["onion", "garlic", "herbs"],
          liquid: "vegetable broth",
        },
      },
      modern_applications: {
        name: "Modern Applications",
        quinoa_burger: {
          name: "Quinoa Burger",
          base: ["cooked quinoa", "black beans"],
          binders: ["ground flax", "breadcrumbs"],
          seasonings: ["cumin", "garlic", "smoked paprika"],
          method: "form and pan-fry",
        },
        protein_crust: {
          name: "Protein Crust",
          method: "bind with flax egg",
          applications: ["quiche", "savory tarts"],
          notes: "pre-bake for crispy texture",
        },
      },
    },
    regionalPreparations: {
      andean: {
        name: "Andean",
        traditional: {
          name: "Traditional",
          quinoa_soup: {
            name: "Quinoa Soup",
            ingredients: ["vegetables", "herbs", "quinoa"],
            method: "simmer until tender",
            service: "hot with garnishes",
          },
        },
      },
      modern_global: {
        name: "Modern Global",
        breakfast_bowl: {
          name: "Breakfast Bowl",
          base: "cooked quinoa",
          toppings: ["nuts", "fruits", "plant milk"],
          variations: ["sweet", "savory"],
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["cold salads", "stuffed vegetables"],
        seasonings: ["fresh herbs", "citrus"],
        accompaniments: ["grilled vegetables", "light dressings"],
      },
      winter: {
        name: "Winter",
        preparations: ["warm bowls", "soups"],
        seasonings: ["warming spices", "roasted garlic"],
        accompaniments: ["roasted vegetables", "hearty sauces"],
      },
    },
  }),

  hemp_protein: createIngredientMapping("hemp_protein", {
    image_url: "ingredients/hemp_protein.png",
    culinaryProfile: {
      flavorProfile: {
        primary: ["nutty", "earthy"],
        secondary: ["grassy", "mild"],
        notes: "Hemp-seed protein powder with a soft, nutty, slightly grassy flavor.",
      },
      cookingMethods: ["blend", "raw", "bake"],
      cuisineAffinity: ["American"],
      preparationTips: [
        "Blend into smoothies, where its grassy note disappears.",
        "Stir into batters and energy bites for a protein boost.",
        "Start with a small amount; the earthy flavor builds quickly.",
      ],
    },
    description:
      "Protein-rich powder and hulled seeds ('hemp hearts') from Cannabis sativa cultivated for non-psychoactive food use. Hemp delivers a rare plant-based ratio of omega-6 to omega-3 fatty acids (~3:1) plus edestin and albumin proteins that are highly digestible. Nutty, grassy flavor reads best in smoothies, energy bars, granolas, and pesto bases. Unlike flax or chia, hemp hearts are soft enough to eat raw with no grinding required.",
    regionalOrigins: ["Canada (primary)", "France", "Romania", "China"],
    sustainabilityScore: 0.93,
    season: ["fall"],
    seasonality: { peak: ["fall"], available: ["fall"] },
    elementalProperties: { Earth: 0.4, Air: 0.3, Water: 0.2, Fire: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["complete protein", "nutty", "sustainable"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "3 tbsp (30g)",
      calories: 166,
      macros: {
        protein: 9.5,
        carbs: 2.6,
        fat: 14.6,
        fiber: 1.2,
        sugar: 0.5,
        sodium: 2,
      },
      vitamins: { E: 0.05 },
      minerals: { magnesium: 0.45, phosphorus: 0.35, zinc: 0.25, iron: 0.15 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Seeds: {
        name: "Seeds",
        appearance: "small, greenish",
        texture: "crunchy, tender",
        applications: {
          topping: ["salads", "bowls", "yogurt"],
          preparation: "no preparation needed",
        },
      },
      Protein_Powder: {
        name: "Protein Powder",
        appearance: "fine green powder",
        texture: "slightly gritty",
        applications: {
          smoothies: "blend with liquids",
          baking: "partial flour replacement",
        },
      },
    },
    culinaryApplications: {
      protein_boost: {
        name: "Protein Boost",
        smoothies: {
          name: "Smoothies",
          base: ["plant milk", "fruits"],
          additions: ["hemp protein", "seeds"],
          notes: "blend thoroughly",
        },
        baked_goods: {
          name: "Baked Goods",
          method: "replace 25% flour",
          applications: ["breads", "muffins"],
          notes: "increases moisture needed",
        },
      },
      raw_applications: {
        name: "Raw Applications",
        energy_balls: {
          name: "Energy Balls",
          ingredients: ["dates", "nuts", "hemp"],
          method: "process and form",
          storage: "refrigerate",
        },
        seed_coating: {
          name: "Seed Coating",
          applications: ["tofu", "tempeh"],
          method: "press seeds into surface",
          cooking: "pan-sear for crunch",
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["smoothie bowls", "cold drinks"],
        combinations: ["fresh fruits", "herbs"],
        notes: "lighter applications",
      },
      winter: {
        name: "Winter",
        preparations: ["hot cereals", "baking"],
        combinations: ["warming spices", "dried fruits"],
        notes: "heartier applications",
      },
    },
  }),

  pea_protein: createIngredientMapping("pea_protein", {
    image_url: "ingredients/pea_protein.webp",
    culinaryProfile: {
      flavorProfile: {
        primary: ["savory", "mild"],
        secondary: ["earthy", "neutral"],
        notes: "Yellow-pea protein with a fairly neutral, mildly savory flavor; the base of many meat substitutes.",
      },
      cookingMethods: ["blend", "bake"],
      cuisineAffinity: ["American"],
      preparationTips: [
        "Blend into smoothies and shakes for a clean protein boost.",
        "Whisk thoroughly — pea protein can clump in cold liquid.",
        "Pair with cocoa or fruit to mask any faint earthy note.",
      ],
    },
    description:
      "Isolated protein fraction extracted from yellow split peas (Pisum sativum) via wet fractionation or dry milling. Neutral-flavored, allergen-friendly (soy-free, gluten-free, dairy-free), and high in BCAAs, it is the backbone of most modern plant-based burgers, sausages, and protein drinks. Forms gels on heating, emulsifies fats, and extrudes into fibrous meat-analog textures. Best hydrated with a touch of acid or salt to tame mild legume-earthiness.",
    regionalOrigins: ["Canada (prairies)", "France", "USA", "global processors"],
    sustainabilityScore: 0.94,
    season: ["fall"],
    seasonality: { peak: [], available: ["fall"] },
    elementalProperties: { Earth: 0.4, Water: 0.3, Air: 0.2, Fire: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["versatile", "neutral", "complete protein"],
    origin: ["Global"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "30g powder",
      calories: 120,
      macros: {
        protein: 24,
        carbs: 1,
        fat: 2,
        fiber: 1,
        sugar: 0,
        sodium: 230,
      },
      vitamins: {},
      minerals: { iron: 0.3, potassium: 0.02 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Isolate: {
        name: "Isolate",
        appearance: "fine beige powder",
        texture: "smooth when blended",
        applications: {
          protein_shakes: "complete amino profile",
          meat_alternatives: "binding and structure",
        },
      },
      Textured: {
        name: "Textured",
        appearance: "granules or chunks",
        texture: "meat-like when hydrated",
        applications: {
          meat_substitute: ["ground meat alternatives", "patties"],
          preparation: "rehydrate before use",
        },
      },
    },
    culinaryApplications: {
      protein_fortification: {
        name: "Protein Fortification",
        baking: {
          name: "Baking",
          method: "blend with dry ingredients",
          ratio: "up to 15% of flour weight",
          notes: "may need additional liquid",
        },
        smoothies: {
          name: "Smoothies",
          method: "blend with liquid first",
          ratio: "20-30g per serving",
          notes: "combine with fruits for flavor",
        },
      },
      meat_alternative: {
        name: "Meat Alternative",
        burger_base: {
          name: "Burger Base",
          ingredients: ["pea protein", "vegetable oils", "binders"],
          method: "mix and form",
          cooking: "grill or pan-fry",
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["protein shakes", "cold applications"],
        combinations: ["fresh fruits", "mint"],
        notes: "lighter preparations",
      },
      winter: {
        name: "Winter",
        preparations: ["baked goods", "hot drinks"],
        combinations: ["cocoa", "warming spices"],
        notes: "heartier applications",
      },
    },
  }),

  chickpea_protein: createIngredientMapping("chickpea_protein", {
    image_url: "ingredients/chickpea_protein.webp",
    culinaryProfile: {
      flavorProfile: {
        primary: ["nutty", "savory"],
        secondary: ["earthy", "mild"],
        notes: "Chickpea-based protein with a gentle, nutty, legume flavor.",
      },
      cookingMethods: ["blend", "bake", "cook"],
      cuisineAffinity: ["Middle-Eastern", "Mediterranean"],
      preparationTips: [
        "Whisk into batters; chickpea flour also sets into a savory pancake.",
        "Blend into smoothies for a mild, nutty protein boost.",
        "Cook chickpea-flour batters fully — raw, they taste bitter.",
      ],
    },
    description:
      "Protein-forward flour and isolate derived from Cicer arietinum — the garbanzo bean domesticated in southeastern Anatolia ~9,500 years ago. Besan (gram flour) is central to South Asian pakoras, socca/farinata of Nice and Liguria, and Provençal panisse; the cooking liquid (aquafaba) whips into stable vegan meringues. Delivers ~20g protein per 100g dry with a rich nutty-legume flavor that fries and bakes into firm, satisfying textures.",
    regionalOrigins: ["India", "Turkey", "Middle East", "North Africa", "Mediterranean"],
    sustainabilityScore: 0.93,
    season: ["fall"],
    seasonality: { peak: ["summer", "fall"], available: ["fall"] },
    elementalProperties: { Earth: 0.4, Fire: 0.2, Air: 0.2, Water: 0.2 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["versatile", "nutty", "hearty"],
    origin: ["Mediterranean", "Middle East"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "30g flour/protein",
      calories: 110,
      macros: {
        protein: 6,
        carbs: 18,
        fat: 2,
        fiber: 3,
        sugar: 3,
        sodium: 20,
      },
      vitamins: { folate: 0.3, B6: 0.1 },
      minerals: { iron: 0.1, magnesium: 0.1, phosphorus: 0.1 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Whole: {
        name: "Whole",
        appearance: "round, beige",
        texture: "firm, creamy when cooked",
        applications: {
          hummus: "traditional spread",
          falafel: "deep-fried patties",
          curries: "whole bean dishes",
        },
      },
      Flour: {
        name: "Flour",
        appearance: "fine yellow powder",
        texture: "smooth when cooked",
        applications: {
          flatbreads: "socca / (farinata || 1)",
          batters: "binding agent",
          protein_boost: "baking enhancement",
        },
      },
    },
    culinaryTraditions: {
      middle_eastern: {
        name: "hummus",
        usage: ["dips", "spreads", "sauces"],
        preparation: "pureed with tahini and lemon",
        pairings: ["olive oil", "paprika", "pita"],
        cultural_notes: "Essential mezze component",
      },
      indian: {
        name: "chana",
        usage: ["curries", "stews", "snacks"],
        preparation: "whole or ground preparations",
        pairings: ["spices", "rice", "flatbreads"],
        cultural_notes: "Important protein source",
      },
    },
    preparation: {
      soaking: "8-12 hours",
      cooking: "45-60 minutes",
      notes: "Save aquafaba (cooking liquid)",
    },
    storage: {
      dried: {
        temperature: "room temperature",
        duration: "1-2 years",
        method: "airtight container",
      },
      cooked: {
        temperature: { fahrenheit: 40, celsius: 4 },
        duration: "3-5 days",
        method: "refrigerated in liquid",
      },
    },
  }),

  lupin_protein: createIngredientMapping("lupin_protein", {
    image_url: "ingredients/lupin_protein.png",
    culinaryProfile: {
      flavorProfile: {
        primary: ["savory", "nutty"],
        secondary: ["earthy", "mild"],
        notes: "High-protein lupin-bean flour or flakes with a mild, nutty taste.",
      },
      cookingMethods: ["bake", "blend", "cook"],
      cuisineAffinity: ["Mediterranean", "Australian"],
      preparationTips: [
        "Use de-bittered (sweet) lupin — bitter varieties need long soaking.",
        "Blend the flour into batters and breads for extra protein.",
        "It is a legume — treat it with care around peanut allergies.",
      ],
    },
    description:
      "Ultra-high-protein legume (~40% dry protein) from sweet-cultivar Lupinus angustifolius or L. albus, traditionally brined as Mediterranean 'lupini' bean snacks and increasingly milled into flour for gluten-free pastas and meat analogs. Among the most sustainable crops on record — nitrogen-fixing, low-water, and cold-tolerant. Bitter wild varieties contain alkaloids; only sweet cultivars or thoroughly de-bittered beans are food-safe. Allergenic for some (cross-reacts with peanut).",
    regionalOrigins: ["Mediterranean basin", "Australia", "Andes — tarwi"],
    sustainabilityScore: 0.96,
    season: ["fall", "winter"],
    seasonality: { peak: ["fall"], available: ["all — dried/brined"] },
    elementalProperties: { Earth: 0.4, Air: 0.3, Fire: 0.2, Water: 0.1 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["high-protein", "low-carb", "alkaline"],
    origin: ["Mediterranean", "Australia"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "100g",
      calories: 371,
      macros: {
        protein: 36,
        carbs: 40,
        fat: 10,
        fiber: 19,
        sugar: 0,
        sodium: 15,
      },
      vitamins: { folate: 0.1, thiamin: 0.05 },
      minerals: { potassium: 0.2, magnesium: 0.05, phosphorus: 0.1 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Flour: {
        name: "Flour",
        appearance: "fine yellow powder",
        texture: "smooth, protein-rich",
        applications: {
          baking: "protein enrichment",
          pasta: "protein boost",
          protein_bars: "binding agent",
        },
      },
      Flakes: {
        name: "Flakes",
        appearance: "golden flakes",
        texture: "crunchy when dry",
        applications: {
          coating: "breading alternative",
          granola: "protein boost",
          yogurt_topping: "crunchy addition",
        },
      },
    },
    culinaryApplications: {
      baking: {
        name: "Baking",
        bread: {
          name: "Bread",
          ratio: "up to 20% flour replacement",
          benefits: "protein boost, structure",
          notes: "may need additional liquid",
        },
        pasta: {
          name: "Pasta",
          method: "blend with semolina",
          ratio: "15-30% replacement",
          notes: "increases protein content",
        },
      },
      protein_enrichment: {
        name: "Protein Enrichment",
        smoothies: {
          name: "Smoothies",
          amount: "10-20g per serving",
          method: "blend with liquid first",
          notes: "neutral flavor profile",
        },
        bars: {
          name: "Bars",
          binding: "combines well with dates",
          ratio: "20-30% of dry ingredients",
          notes: "good protein-to-fiber ratio",
        },
      },
    },
    seasonalAdjustments: {
      summer: {
        name: "Summer",
        preparations: ["smoothie bowls", "cold drinks"],
        combinations: ["fresh fruits", "seeds"],
        notes: "light applications",
      },
      winter: {
        name: "Winter",
        preparations: ["baked goods", "warm cereals"],
        combinations: ["nuts", "dried fruits"],
        notes: "heartier applications",
      },
    },
  }),

  fava_protein: createIngredientMapping("fava_protein", {
    image_url: "ingredients/fava_beans.png",
    culinaryProfile: {
      flavorProfile: {
        primary: ["earthy", "savory"],
        secondary: ["nutty", "green"],
        notes: "Fava-bean protein with an earthy, slightly green, legume flavor.",
      },
      cookingMethods: ["blend", "bake", "cook"],
      cuisineAffinity: ["Mediterranean", "Middle-Eastern"],
      preparationTips: [
        "Blend into smoothies; pair with fruit to soften the earthy note.",
        "Whisk into batters for a protein lift.",
        "Treat it as a legume — note it around legume allergies.",
      ],
    },
    description:
      "Broad beans (Vicia faba), one of the oldest cultivated legumes — found in Neolithic deposits across the Mediterranean and Nile Valley. Fresh green favas dominate Italian springtime menus (crudo with pecorino); dried and split favas build Egyptian 'ful medames', Sicilian 'maccu', and Portuguese 'favada'. Rare warning: individuals with G6PD deficiency may develop favism, an acute hemolytic reaction to raw or undercooked fava consumption.",
    regionalOrigins: ["Egypt", "Mediterranean basin", "Middle East", "North Africa", "Latin America"],
    sustainabilityScore: 0.94,
    season: ["spring", "early-summer"],
    seasonality: { peak: ["spring"], available: ["spring fresh", "all dried"] },
    safetyThresholds: {
      notes: "Favism — individuals with G6PD deficiency (common in Mediterranean, African, Middle Eastern, South Asian populations) can develop acute hemolytic anemia from raw, lightly cooked, or even pollen exposure. Cook thoroughly and know family medical history.",
    },
    elementalProperties: { Earth: 0.3, Water: 0.3, Air: 0.2, Fire: 0.2 },
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "taurus"],
      elementalAffinity: {
        base: "Earth",
        decanModifiers: {
          first: { element: "Earth", planet: "Moon" },
          second: { element: "Water", planet: "Venus" },
          third: { element: "Air", planet: "Mercury" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Earth: 0.1, Water: 0.1, Fire: 0.0, Air: 0.0 },
          preparationTips: ["Best for marinating"],
        },
        "full moon": {
          elementalBoost: { Water: 0.2, Fire: 0.0, Earth: 0.0, Air: 0.0 },
          preparationTips: ["Ideal for baking"],
        },
      },
    },
    qualities: ["rich", "creamy", "versatile"],
    origin: ["Mediterranean", "Middle East"],
    category: "protein",
    subCategory: "plant_based",
    nutritionalProfile: {
      serving_size: "100g cooked",
      calories: 110,
      macros: {
        protein: 8,
        carbs: 18,
        fat: 0.4,
        fiber: 5,
        sugar: 1.8,
        sodium: 5,
      },
      vitamins: { folate: 0.2, C: 0.05 },
      minerals: { manganese: 0.15, copper: 0.1, phosphorus: 0.08, magnesium: 0.08 },
      source: "USDA FoodData Central",
    },
    varieties: {
      Whole_Beans: {
        name: "Whole Beans",
        appearance: "large, light green",
        texture: "creamy when cooked",
        applications: {
          stews: "traditional dishes",
          purees: "dips and spreads",
          salads: "when young and tender",
        },
      },
      Split: {
        name: "Split",
        appearance: "yellow split beans",
        texture: "smooth when cooked",
        applications: {
          soups: "quick-cooking",
          dips: "traditional bessara",
          patties: "formed and fried",
        },
      },
    },
    culinaryTraditions: {
      egyptian: {
        name: "ful medames",
        usage: ["breakfast", "main dish"],
        preparation: "slow-cooked with olive oil",
        pairings: ["cumin", "lemon", "parsley"],
        cultural_notes: "Traditional breakfast dish",
      },
      moroccan: {
        name: "bessara",
        usage: ["soup", "dip"],
        preparation: "pureed with olive oil and spices",
        pairings: ["olive oil", "paprika", "cumin"],
        cultural_notes: "Popular street food",
      },
    },
    preparation: {
      soaking: "8-12 hours",
      peeling: "recommended for whole beans",
      cooking: "30-45 minutes",
      notes: "Remove skins for smoother texture",
    },
    storage: {
      dried: {
        temperature: "room temperature",
        duration: "1 year",
        method: "airtight container",
      },
      cooked: {
        temperature: { fahrenheit: 40, celsius: 4 },
        duration: "3-4 days",
        method: "refrigerated in liquid",
      },
    },
  }),

  flax_seeds: {
    image_url: "ingredients/flax_seeds.webp",
    name: "flax seeds",
    description: "Tiny brown or golden seeds of *Linum usitatissimum*, exceptionally rich in alpha-linolenic acid (plant omega-3), lignans, and soluble fiber. Whole seeds pass through largely undigested — grind just before use to access their nutrients. Mixed with water, ground flax forms a gel ('flax egg') that binds vegan baked goods.",
    origin: ["Mediterranean", "Middle East"],
    season: ["all"],
    elementalProperties: { Fire: 0.1, Water: 0.25, Earth: 0.55, Air: 0.1 },
    qualities: ["nutty", "omega-rich", "binding", "fibrous", "plant-based"],
    category: "protein",
    subCategory: "seed",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Saturn"],
      favorableZodiac: ["virgo", "capricorn"],
      seasonalAffinity: ["fall"],
    },
    nutritionalProfile: {
      serving_size: "2 tbsp ground (14g)",
      calories: 75,
      macros: { protein: 3, carbs: 4, fat: 6, fiber: 4, sugar: 0, sodium: 0 },
      vitamins: { thiamin: 0.15 },
      minerals: { manganese: 0.35, magnesium: 0.18, phosphorus: 0.1 },
    },
    sensoryProfile: { taste: { sweet: 0.1, salty: 0, sour: 0, bitter: 0.1, umami: 0.1, spicy: 0 }, aroma: { earthy: 0.5, woody: 0.3 }, texture: { crunchy: 0.5, silky: 0.3 } },
    culinaryProfile: { flavorProfile: { primary: ["nutty"], secondary: ["earthy"], notes: "Grind in a spice grinder right before use; oils oxidize quickly." }, cookingMethods: ["grind", "bake", "sprinkle", "bind"], cuisineAffinity: ["vegan", "Scandinavian", "American"], preparationTips: ["1 tbsp ground + 3 tbsp water = vegan egg substitute.", "Refrigerate ground meal to prevent rancidity."] },
    pairingRecommendations: { complementary: ["oats", "yogurt", "berries", "honey", "smoothies"], contrasting: ["citrus"], toAvoid: [] },
    storage: {
      dried: {
        temperature: "refrigerator if ground; pantry if whole",
        duration: "12 months whole, 90 days ground",
        method: "airtight container",
      },
    },
  },

  hemp_hearts: {
      image_url: "/api/assets/ingredients/hemp_hearts.webp",
    name: "hemp hearts",
    description: "Shelled seeds of *Cannabis sativa* (industrial hemp, non-psychoactive). Soft, slightly nutty seeds with a notable 10g protein per 3 tbsp serving and a near-ideal 3:1 omega-6:omega-3 ratio. Eaten raw on yogurt, salads, smoothies; no grinding required for digestion.",
    origin: ["Central Asia"],
    season: ["all"],
    elementalProperties: { Fire: 0.1, Water: 0.15, Earth: 0.6, Air: 0.15 },
    qualities: ["nutty", "protein-rich", "omega-balanced", "plant-based", "raw"],
    category: "protein",
    subCategory: "seed",
    astrologicalProfile: {
      rulingPlanets: ["Saturn", "Mercury"],
      favorableZodiac: ["aquarius", "virgo"],
      seasonalAffinity: ["summer", "fall"],
    },
    nutritionalProfile: {
      serving_size: "3 tbsp (30g)",
      calories: 170,
      macros: { protein: 10, carbs: 3, fat: 14, fiber: 1, sugar: 0, sodium: 0 },
      vitamins: { E: 0.05, thiamin: 0.3 },
      minerals: { magnesium: 0.5, iron: 0.2, zinc: 0.3, phosphorus: 0.35 },
    },
    sensoryProfile: { taste: { sweet: 0.15, salty: 0, sour: 0, bitter: 0.1, umami: 0.15, spicy: 0 }, aroma: { earthy: 0.4, herbal: 0.2 }, texture: { tender: 0.5, creamy: 0.3 } },
    culinaryProfile: { flavorProfile: { primary: ["nutty"], secondary: ["soft", "fresh"], notes: "Eat raw or sprinkle over finished dishes — heat dulls the omega-3 oils." }, cookingMethods: ["sprinkle", "blend", "no-cook"], cuisineAffinity: ["raw", "vegan", "modern American"], preparationTips: ["Stir into smoothies for a protein boost.", "Blend with water for a fast 'hemp milk'."] },
    pairingRecommendations: { complementary: ["berries", "yogurt", "spinach", "lemon", "avocado"], contrasting: [], toAvoid: [] },
    storage: {
      dried: {
        temperature: "refrigerator",
        duration: "12 months sealed, 6 months opened",
        method: "airtight container",
      },
    },
  },

  soft_tofu: createIngredientMapping("soft_tofu", {
    image_url: "ingredients/soft_tofu.webp",
    name: "Soft Tofu",
    description:
      "Delicate, high-moisture soybean curd coagulated with calcium sulfate and nigari to yield a spoonable, quivering gel softer than block tofu yet gently curdled. Essential to Sichuan mapo tofu, Korean sundubu-jjigae and budae-jjigae, and blended dairy-free dressings where custardy body is prized.",
    regionalOrigins: ["China", "Korea", "Japan"],
    origin: ["China", "East Asia"],
    sustainabilityScore: 0.92,
    season: ["all"],
    seasonality: { peak: [], available: ["spring", "summer", "fall", "winter"] },
    elementalProperties: { Water: 0.55, Earth: 0.25, Air: 0.10, Fire: 0.10 },
    qualities: ["custardy", "delicate", "silky", "mild", "hydrating"],
    category: "protein",
    subCategory: "plant_based",
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Venus"],
      favorableZodiac: ["cancer", "pisces", "taurus"],
      seasonalAffinity: ["spring", "summer", "fall", "winter"],
    },
    nutritionalProfile: {
      composition: {
        water: 0.873,
        protein: 0.0717,
        fat: 0.0369,
        carbohydrate: 0.0118,
        ash: 0.007,
        basis: "usda-fdc",
        fdcId: 172449,
        fdcDescription: "Tofu, soft, prepared with calcium sulfate and magnesium chloride (nigari)",
        retrieved: "2026-12-08",
      },
      serving_size: "3.5 oz (100g)",
      calories: 61,
      macros: {
        protein: 7.2,
        carbs: 1.2,
        fat: 3.7,
        fiber: 0.2,
        saturatedFat: 0.5,
        sugar: 0.7,
        potassium: 120,
        sodium: 8,
      },
      vitamins: { folate: 0.11, B1: 0.04, B3: 0.03, B6: 0.03 },
      minerals: { manganese: 0.17, copper: 0.17, calcium: 0.09, phosphorus: 0.07, iron: 0.06, magnesium: 0.06, zinc: 0.06 },
      source: "USDA FoodData Central (FDC 172449)",
    },
    sensoryProfile: {
      taste: { sweet: 0.15, salty: 0.0, sour: 0.0, bitter: 0.05, umami: 0.2, spicy: 0.0 },
      aroma: { earthy: 0.15, sweet: 0.1 },
      texture: { silky: 0.85, tender: 0.85, creamy: 0.7 },
    },
    culinaryProfile: {
      flavorProfile: {
        primary: ["mild", "creamy"],
        secondary: ["clean", "sweet-beany"],
        notes: "Sits between custard-smooth silken tofu and sliceable block tofu; sponges up spicy broths while keeping gentle curds.",
      },
      cookingMethods: ["simmer", "poach", "steam", "blend", "chilled"],
      cuisineAffinity: ["Chinese", "Korean", "Japanese", "plant-based"],
      preparationTips: [
        "Blanch cubes for 2 minutes in lightly salted simmering water so they tighten slightly and hold together in mapo tofu.",
        "Scoop directly with a spoon into bubbling sundubu or budae-jjigae rather than pressing.",
      ],
    },
    pairingRecommendations: {
      complementary: ["doubanjiang", "scallions", "kimchi", "sesame oil", "garlic", "ginger", "soy sauce"],
      contrasting: ["sichuan peppercorns", "lemon juice", "chili crisp"],
      toAvoid: ["dry high-heat grilling"],
    },
    storage: {
      refrigerator: "Submerged in fresh cold water after opening; change water daily and use within 3 days.",
      notes: "Do not freeze soft tofu unless intentionally creating a porous sponge.",
    },
  }),

  tofu: createIngredientMapping("tofu", {
    image_url: "ingredients/tofu.webp",
    name: "Tofu",
    description:
      "Classic regular block soybean curd (*doufu*) formed by curdling hot soy milk with calcium sulfate and pressing the curds into sliceable cakes. Balances tender moisture with enough structural integrity to pan-sear, simmer in broths, crumble into scrambles, or marinate for everyday East Asian cooking.",
    regionalOrigins: ["China", "Japan", "Korea", "Southeast Asia"],
    origin: ["China", "East Asia"],
    sustainabilityScore: 0.92,
    season: ["all"],
    seasonality: { peak: [], available: ["spring", "summer", "fall", "winter"] },
    elementalProperties: { Water: 0.45, Earth: 0.35, Air: 0.10, Fire: 0.10 },
    qualities: ["absorbent", "tender", "versatile", "protein-rich", "mild"],
    category: "protein",
    subCategory: "plant_based",
    astrologicalProfile: {
      rulingPlanets: ["Moon", "Saturn"],
      favorableZodiac: ["cancer", "virgo", "taurus"],
      seasonalAffinity: ["spring", "summer", "fall", "winter"],
    },
    nutritionalProfile: {
      composition: {
        water: 0.846,
        protein: 0.0808,
        fat: 0.0478,
        carbohydrate: 0.0187,
        ash: 0.0072,
        basis: "usda-fdc",
        fdcId: 172476,
        fdcDescription: "Tofu, raw, regular, prepared with calcium sulfate",
        retrieved: "2026-12-08",
      },
      serving_size: "3.5 oz (100g)",
      calories: 76,
      macros: {
        protein: 8.1,
        carbs: 1.9,
        fat: 4.8,
        fiber: 0.3,
        saturatedFat: 0.7,
        sugar: 0.6,
        potassium: 121,
        sodium: 7,
      },
      vitamins: { B1: 0.07, folate: 0.04, B2: 0.04, B6: 0.03 },
      minerals: { iron: 0.3, calcium: 0.27, manganese: 0.26, copper: 0.21, phosphorus: 0.08, magnesium: 0.07, zinc: 0.07 },
      source: "USDA FoodData Central (FDC 172476)",
    },
    sensoryProfile: {
      taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.05, umami: 0.2, spicy: 0.0 },
      aroma: { earthy: 0.2 },
      texture: { tender: 0.75, creamy: 0.45, chewy: 0.2 },
    },
    culinaryProfile: {
      flavorProfile: {
        primary: ["neutral", "mild"],
        secondary: ["clean", "savory"],
        notes: "Regular gypsum-set block tofu carries light bounce and sponges up marinades, stocks, and glazes.",
      },
      cookingMethods: ["pan-sear", "braise", "stir-fry", "simmer", "bake"],
      cuisineAffinity: ["Chinese", "Japanese", "Korean", "Vietnamese", "plant-based"],
      preparationTips: [
        "Drain and wrap in a clean towel under light weight for 15 minutes before pan-searing so moisture turns to crisp golden edges.",
        "Simmer slabs gently in seasoned dashi or kombu-soy broth before draining so the interior seasons evenly.",
      ],
    },
    pairingRecommendations: {
      complementary: ["tamari", "ginger", "scallions", "miso", "sesame oil", "garlic", "bok choy"],
      contrasting: ["rice vinegar", "yuzu", "chili paste"],
      toAvoid: ["unseasoned dry baking without oil or marinade"],
    },
    storage: {
      refrigerator: "Keep submerged in cold water in an airtight tub; change water daily and consume within 4 days.",
      notes: "Freezing creates a layered, spongy curd ideal for braising sauces.",
    },
  }),
};

// Fix the ingredient mappings to ensure they have all required properties
const mappedPlantBased: Record<string, IngredientMapping> =
  fixIngredientMappings(rawPlantBased);
export const plantBased: Record<string, IngredientMapping> = mappedPlantBased;

// Add validation for elemental sums
Object.entries(plantBased).forEach(([_id, ingredient]) => {
  if (!ingredient.elementalProperties) return;

  const sum = Object.values(ingredient.elementalProperties).reduce(
    (a, b) => Number(a) + Number(b),
    0,
  );
  if (Math.abs(Number(sum) - 1) > 0.0001) {
    // console.error(`Elemental sum error in ${ingredient.name || id}: ${sum}`);

    // Optionally auto-normalize the values
    const factor = 1 / (Number(sum) || 1);
    const elementKeys: ReadonlyArray<"Fire" | "Water" | "Earth" | "Air"> = [
      "Fire",
      "Water",
      "Earth",
      "Air",
    ];
    for (const elementKey of elementKeys) {
      ingredient.elementalProperties[elementKey] =
        Number(ingredient.elementalProperties[elementKey]) * Number(factor);
    }
  }
});

// Create a collection of all plant-based proteins
export const _allPlantBased = Object.values(plantBased);

export default plantBased;
