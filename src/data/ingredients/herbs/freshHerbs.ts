import { fixIngredientMappings } from "@/utils/elementalUtils";

const rawFreshHerbs = {

  chives: {
    image_url: "ingredients/chives.png",
    description: "Elegant, thin, hollow green grass-like stems of the allium family (*Allium schoenoprasum*). Possesses a delicate, sweet onion fragrance and bright green visual appeal. Must be used fresh and raw as heat destroys its volatile oils. Active in Air and Fire elements.",
    name: "Chives",
    season: ["spring", "summer"],
    category: "culinary_herb",
    subCategory: "fresh_herb",
    elementalProperties: { Air: 0.40, Fire: 0.35, Water: 0.15, Earth: 0.10 },
    quantityBase: { amount: 3, unit: "g" },
    scaledElemental: { Air: 0.40, Fire: 0.35, Water: 0.15, Earth: 0.10 },
    alchemicalProperties: {
      Spirit: 0.70,
      Essence: 0.65,
      Matter: 0.15,
      Substance: 0.20,
    },
    kineticsImpact: { thermalDirection: 0.08, forceMagnitude: 1.05 },
    qualities: ["onion-like", "delicate", "aromatic", "fresh", "vibrant"],
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Mars"],
      favorableZodiac: ["gemini", "aries"],
      seasonalAffinity: ["spring"],
    },
    nutritionalProfile: {
      composition: {
        water: 0.906,
        protein: 0.0327,
        fat: 0.0073,
        carbohydrate: 0.0435,
        ash: 0.01,
        basis: "usda-fdc",
        fdcId: 169994,
        fdcDescription: "Chives, raw",
        retrieved: "2026-08-18",
      },
      serving_size: "1 tbsp chopped (3g)",
      calories: 1,
      macros: { protein: 0.1, carbs: 0.1, fat: 0.01, fiber: 0.1, sugar: 0.05, sodium: 0.09 }, // sodium mg: FDC 169994, 3 mg/100 g x 3 g (was 0.001)
      vitamins: { A: 0.05, C: 0.02, K: 0.08 },
      minerals: { potassium: 0.01 },
      source: "USDA FoodData Central",
    },
    flavorProfile: {
      sweet: 0.15,
      salt: 0.0,
      salty: 0.0,
      sour: 0.0,
      bitter: 0.05,
      umami: 0.1,
      spicy: 0.2,
      aromatic: 0.75
    },
    sensoryProfile: { 
      taste: { sweet: 0.15, salty: 0.0, sour: 0.0, bitter: 0.05, umami: 0.1, spicy: 0.2 }, 
      aroma: { onion: 0.7, grassy: 0.5, fresh: 0.6 }, 
      texture: { hollow: 0.8, crisp: 0.7 } 
    },
    culinaryProfile: { 
      flavorProfile: { primary: ["onion", "aromatic"], secondary: ["grassy", "sweet", "spicy"], notes: "Provides clean, subtle allium flavor without the heaviness of garlic or standard onions." }, 
      cookingMethods: ["raw", "garnish", "fold", "infuse"], 
      cuisineAffinity: ["French", "European", "global"], 
      preparationTips: ["Always cut with a razor-sharp knife to avoid bruising the delicate cells.", "Add at the very last second as a raw garnish to preserve color and aroma."] 
    },
    pairingRecommendations: { complementary: ["potatoes", "eggs", "lemon", "butter", "sour cream", "yogurt", "tarragon"], contrasting: ["heavy spices"], toAvoid: [] },
    storage: { pantry: "Wrap in damp paper towel, store in refrigerator crisper.", notes: "Use within 3-4 days of purchase." }
  },
  basil: {
      image_url: "ingredients/basil.png",
    description: "A tender, aromatic herb (*Ocimum basilicum*) of the mint family, defined by its bright green, delicate leaves. Its complex flavor profile includes notes of anise, clove, and sweet citrus; because its volatile oils evaporate quickly, it should be added at the very end of cooking or used raw.",
    name: "Basil",
    season: ["summer"],
    category: "culinary_herb",
    subCategory: "fresh_herb",

    // Base elemental properties (unscaled)
    elementalProperties: { Air: 0.43, Water: 0.27, Fire: 0.22, Earth: 0.08 },

    // Phase 2: Quantity scaling metadata
    quantityBase: { amount: 5, unit: "g" }, // Standard serving: 2 tablespoons chopped
    scaledElemental: { Air: 0.43, Water: 0.27, Fire: 0.22, Earth: 0.08 }, // Scaled for harmony (already balanced)
    alchemicalProperties: {
      Spirit: 0.75,
      Essence: 0.80,
      Matter: 0.10,
      Substance: 0.12,
    }, // Independent dimensions (0.0-1.0 each, do not sum to 1.0)
    kineticsImpact: { thermalDirection: 0.12, forceMagnitude: 1.15 }, // Mild warming, high force (concentrated flavor)
    qualities: ["aromatic", "sweet", "peppery", "fresh", "vibrant", "delicate"],
    origin: ["India", "Southeast Asia", "Mediterranean"],

    // Nutritional information (standardized)
    nutritionalProfile: {
      serving_size: "2 tablespoons, chopped (5g)",
      calories: 1,
      macros: {
        protein: 0.2,
        carbs: 0.1,
        fat: 0.0,
        fiber: 0.1,
      },
      vitamins: {
        K: 0.13, // Values as percentage of RDA
        A: 0.03,
        C: 0.02,
        folate: 0.01,
        B6: 0.01,
      },
      minerals: {
        manganese: 0.03,
        calcium: 0.01,
        iron: 0.01,
        magnesium: 0.01,
        potassium: 0.01,
      },
      antioxidants: {
        phenolics: "high",
        flavonoids: "high",
        carotenoids: "moderate",
      },
      source: "USDA FoodData Central",
    },

    // Sensory profile (standardized)
    sensoryProfile: {
      taste: { spicy: 0.1, sweet: 0.3, sour: 0, bitter: 0.2, salty: 0, umami: 0.2 },
      aroma: {
        floral: 0.6,
        fruity: 0.3,
        herbal: 0.9,
        spicy: 0.3,
        earthy: 0.1,
        woody: 0.0,
      },
      texture: {
        crisp: 0.3,
        tender: 0.8,
        creamy: 0.0,
        chewy: 0.0,
        crunchy: 0.0,
        silky: 0.1,
      },
    },

    // Storage information (standardized)
    storage: {
      temperature: "room temperature or refrigerated",
      duration: "4-7 days fresh6-12 months dried",
      container: "stem in water like flowers, loosely cover with plastic",
      tips: [
        "Do not refrigerate if possible - causes blackening",
        "Change water daily if storing in water",
        "Wrap in slightly damp paper towel if refrigerating",
        "Freeze whole leaves in olive oil in ice cube trays",
      ],
    },

    // Preparation (standardized)
    preparation: {
      washing: true,
      methods: [
        "fresh",
        "torn",
        "chiffonade",
        "pureed",
        "infused",
        "dried",
        "frozen",
      ],
      processing: {
        washing: "gentle rinse, pat dry with paper towels",
        drying: "air-dry or use lowest setting on dehydrator",
        chopping: "tear by hand or cut with sharp knife just before using",
        preserving: "freeze in oil, infuse in vinegar or oil, dry",
      },
      notes:
        "Turns black when cut with dull knife or exposed to acid for too long add at end of cooking to preserve flavor",
    },

    // Culinary applications (standardized)
    culinaryApplications: {
      commonUses: [
        "pesto",
        "tomato dishes",
        "salads",
        "infused oils",
        "cocktails",
        "desserts",
        "sauces",
      ],
      pairingRecommendations: {
        complementary: [
          "tomato",
          "garlic",
          "olive oil",
          "pine nuts",
          "lemon",
          "mozzarella",
          "pasta",
          "eggplant",
        ],
        contrasting: [
          "strawberry",
          "peach",
          "watermelon",
          "balsamic vinegar",
          "chocolate",
        ],
        toAvoid: ["strong spices", "prolonged cooking", "bitter greens"],
      },
      seasonalPeak: ["summer"],
      techniques: {
        pesto: {
          method: "food processor or mortar and pestle",
          ingredients: ["olive oil", "pine nuts", "parmesan", "garlic", "salt"],
          notes: "Use only the leaves, adjust garlic to taste",
        },
        caprese: {
          method: "layered or arranged",
          ingredients: ["tomato", "mozzarella", "olive oil", "balsamic"],
          notes: "Use whole small leaves, add just before serving",
        },
      },
    },

    // Health benefits (standardized)
    healthBenefits: [
      "Anti-inflammatory properties",
      "Rich in antioxidants",
      "May help lower blood sugar",
      "Supports digestive health",
      "Contains antimicrobial compounds",
      "May help reduce stress",
      "Supports cardiovascular health",
    ],

    // Varieties (standardized)
    varieties: {
      sweet_basil: {
        name: "Sweet Basil (Genovese)",
        appearance: "bright green, rounded leaves",
        aroma: "sweet, slightly clove-like",
        flavor: "sweet with slight peppery notes",
        uses: "Italian cuisine, pesto, tomato dishes",
        oil_content: 0.7, // percentage
      },
      thai_basil: {
        name: "Thai Basil",
        appearance: "narrower leaves, purple stems",
        aroma: "anise-like, spicy",
        flavor: "more stable under high heat than sweet basil",
        uses: "Southeast Asian cuisine, stir-fries, curries",
        oil_content: 0.6,
      },
      holy_basil: {
        name: "Holy Basil (Tulsi)",
        appearance: "fuzzy leaves, often purplish",
        aroma: "spicy, complex",
        flavor: "peppery, clove-like",
        uses: "Indian cuisine, medicinal tea, stir-fries",
        oil_content: 0.8,
      },
      lemon_basil: {
        name: "Lemon Basil",
        appearance: "light green, narrow leaves",
        aroma: "strong citrus scent",
        flavor: "lemony, lighter than sweet basil",
        uses: "Southeast Asian cuisine, seafood, desserts",
      },
    },

    // Category-specific extension: herbs
    potency: 7, // 1-10 scale
    aroma: {
      intensity: 8, // 1-10 scale
      volatility: 9, // How quickly aroma dissipates (1-10)
      mainCompounds: [
        "linalool",
        "eugenol",
        "citral",
        "limonene",
        "methyl chavicol",
      ],
    },
    drying: {
      methods: ["air-drying", "dehydrator", "microwave", "oven"],
      flavorRetention: 0.4, // 40% of flavor retained when dried
      bestPractices: [
        "Harvest before flowering for best flavor",
        "Dry quickly in well-ventilated area",
        "Store in airtight container away from light",
      ],
    },
    timing: {
      addEarly: false,
      addLate: true,
      notes: "Add in last few minutes of cooking or after removing from heat",
    },
    substitutions: ["oregano", "thyme", "tarragon", "mint"],

    // Herb-specific properties
    essentialOilContent: 0.5, // percentage
    aromaticCompounds: [
      {
        name: "Linalool",
        percentage: 40,
        aroma: "floral, fresh",
        properties: ["calming", "anti-inflammatory"],
      },
      {
        name: "Eugenol",
        percentage: 15,
        aroma: "clove-like, spicy",
        properties: ["antiseptic", "analgesic"],
      },
      {
        name: "Estragole (Methyl chavicol)",
        percentage: 30,
        aroma: "anise-like",
        properties: ["stimulant", "digestive aid"],
      },
    ],

    // Herb usage by cuisine type
    culinaryTraditions: {
      vietnamese: {
        name: "rau quế",
        usage: ["pho", "spring rolls", "bánh mì"],
        preparation: "fresh, served raw",
        regional_importance: 7,
      },
    },

    // Seasonal adjustments for herb growing
    seasonality: {
      planting: "after last frost",
      harvesting: "throughout summer until first frost",
      peak_flavor: "mid-summer",
      growth_conditions: {
        soil: "well-draining, pH 6-7",
        sun: "full sun",
        water: "moderate, consistent moisture",
        spacing: "8-12 inches apart",
      },
    },

    // Astrology / (elemental || 1) connections (standardized)
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Venus"],
      favorableZodiac: ["gemini", "libra", "virgo"],
      elementalAffinity: {
        base: "Air",
        secondary: "Fire",
        decanModifiers: {
          first: { element: "Air", planet: "Mercury" },
          second: { element: "Fire", planet: "Venus" },
          third: { element: "Water", planet: "Jupiter" },
        },
      },
      lunarPhaseModifiers: {
        "new moon": {
          elementalBoost: { Air: 0.1, Water: 0.05 },
          preparationTips: ["Harvest in morning", "Gentle processing"],
        },
        "full moon": {
          elementalBoost: { Air: 0.15, Fire: 0.1 },
          preparationTips: [
            "Enhanced aroma when harvested",
            "Good for infusions",
          ],
        },
      },
      aspectEnhancers: ["Mercury trine Venus", "Jupiter in Libra"],
    },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] }
},

  // More herbs would be added here...
  pork_sausage: {
      image_url: "ingredients/pork_sausage.png",
    description: "A remarkably broad category of ground meat (usually pork) mixed with salt, spices, and fat, typically stuffed into a casing. Fresh sausages (like bratwurst or Italian sausage) require cooking, while cured or smoked sausages (like andouille or kielbasa) are preserved and often ready to eat.\n\n**Selection & Storage:** Fresh sausages must be kept in the coldest part of the refrigerator and cooked within 1-2 days, or frozen for long-term storage.",
    name: "pork sausage",
    origin: ["East Asia (domestication)"],
    season: ["all"],
    // Corrected: pork sausage is a cured meat, not an herb.
    // Fire-dominant (high heat cooking), secondary Earth (rich, dense).
    elementalProperties: { Fire: 0.5, Water: 0.1, Earth: 0.35, Air: 0.05 },
    qualities: ["savory", "rich", "cured", "umami"],
    category: "meats",
    astrologicalProfile: {
      rulingPlanets: ["Mars", "Saturn"],
      favorableZodiac: ["aries", "capricorn", "scorpio"],
      seasonalAffinity: ["fall", "winter"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 link (68g)", calories: 220, macros: { protein: 12, carbs: 1, fat: 19, fiber: 0 }, vitamins: { B1: 0.25, B3: 0.18, B12: 0.28 }, minerals: { iron: 0.06, zinc: 0.15, phosphorus: 0.12 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  thyme: {
      image_url: "ingredients/thyme.png",
    description: "A resilient, woody-stemmed herb (*Thymus vulgaris*) featuring tiny leaves packed with the essential oil thymol. Its earthy, slightly floral, and sharp flavor holds up exceptionally well to long, slow cooking, making it a foundational aromatic for stocks, stews, and roasted meats.",
    name: "thyme",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Warm, earthy Mediterranean herb. Fire (warming thymol), Air (volatile aromatics), Earth (woody stem).
    elementalProperties: { Fire: 0.30, Water: 0.10, Earth: 0.20, Air: 0.40 },
    qualities: ["aromatic", "warming", "earthy", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Venus", "Mercury"],
      favorableZodiac: ["taurus", "libra", "virgo"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (2.4g)", calories: 2, macros: { protein: 0.1, carbs: 0.6, fat: 0.02, fiber: 0.3 }, vitamins: { C: 0.03, A: 0.02 }, minerals: { iron: 0.02, manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  fresh_thyme: {
      image_url: "ingredients/fresh_thyme.png",
    description: "A resilient, woody-stemmed herb (*Thymus vulgaris*) featuring tiny leaves packed with the essential oil thymol. Its earthy, slightly floral, and sharp flavor holds up exceptionally well to long, slow cooking, making it a foundational aromatic for stocks, stews, and roasted meats.\n\n**Selection & Storage:** Look for bright green, fragrant sprigs without woody or dried-out tips. Store fresh thyme wrapped loosely in a damp paper towel inside a plastic bag in the refrigerator's crisper drawer.",
    name: "fresh thyme",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Similar to dried thyme but slightly more Water (moisture in fresh leaves).
    elementalProperties: { Fire: 0.25, Water: 0.15, Earth: 0.18, Air: 0.42 },
    qualities: ["aromatic", "fresh", "warming", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Venus", "Mercury"],
      favorableZodiac: ["taurus", "libra", "virgo"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (2.4g)", calories: 2, macros: { protein: 0.1, carbs: 0.6, fat: 0.02, fiber: 0.3 }, vitamins: { C: 0.03, A: 0.02 }, minerals: { iron: 0.02, manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  sage: {
      image_url: "ingredients/sage.png",
    description: "A hardy herb (*Salvia officinalis*) with velvety, grey-green leaves and a highly assertive, pine-like, and slightly astringent aroma. Because its flavor is so robust and somewhat resinous, it pairs perfectly with fatty meats like pork and sausage, or browned butter sauces.",
    name: "sage",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Warm, pungent, slightly bitter. Strong Fire (warming oils), Air (volatile compounds), Earth (grounding).
    elementalProperties: { Fire: 0.35, Water: 0.10, Earth: 0.20, Air: 0.35 },
    qualities: ["warming", "pungent", "savory", "medicinal", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Jupiter", "Mercury"],
      favorableZodiac: ["sagittarius", "gemini", "virgo"],
      seasonalAffinity: ["fall", "winter"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (2g)", calories: 2, macros: { protein: 0.1, carbs: 0.4, fat: 0.05, fiber: 0.3 }, vitamins: { K: 0.12, A: 0.02 }, minerals: { magnesium: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  fresh_mint: {
      image_url: "ingredients/fresh_mint.png",
    description: "A rapidly spreading, aromatic herb (*Mentha*) characterized by the cooling compound menthol. It provides a sharp, refreshing contrast to rich or spicy dishes, and is utilized globally in everything from Middle Eastern lamb marinades to Southeast Asian salads and sweet desserts.\n\n**Selection & Storage:** Look for perky, bright green leaves without dark spots or wilting. Store unwashed mint wrapped in a lightly damp paper towel inside a plastic bag in the crisper drawer.",
    name: "fresh mint",
    origin: ["Mediterranean", "Western Asia"],
    season: ["spring", "summer", "fall"],
    // Cooling menthol creates a paradoxical sensation: Water (cooling), Air (volatile menthol), minimal Fire/Earth.
    elementalProperties: { Fire: 0.05, Water: 0.40, Earth: 0.05, Air: 0.50 },
    qualities: ["cooling", "refreshing", "menthol", "aromatic", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Venus", "Moon"],
      favorableZodiac: ["libra", "cancer", "pisces"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (3.2g)", calories: 2, macros: { protein: 0.1, carbs: 0.5, fat: 0.03, fiber: 0.3 }, vitamins: { A: 0.05, C: 0.02 }, minerals: { iron: 0.02, manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  fresh_sage: {
      image_url: "ingredients/fresh_sage.png",
    description: "A hardy herb (*Salvia officinalis*) with velvety, grey-green leaves and a highly assertive, pine-like, and slightly astringent aroma. Because its flavor is so robust and somewhat resinous, it pairs perfectly with fatty meats like pork and sausage, or browned butter sauces.\n\n**Selection & Storage:** Look for fresh, pliable leaves that are fuzzy and aromatic; avoid dried-out or black-spotted leaves. Store wrapped in a slightly damp paper towel in a plastic bag in the refrigerator.",
    name: "fresh sage",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Fresh sage: slightly more Water than dried, warm pungent oils still dominate.
    elementalProperties: { Fire: 0.30, Water: 0.15, Earth: 0.20, Air: 0.35 },
    qualities: ["warming", "pungent", "fresh", "savory", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Jupiter", "Mercury"],
      favorableZodiac: ["sagittarius", "gemini", "virgo"],
      seasonalAffinity: ["spring", "summer", "fall"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (2g)", calories: 2, macros: { protein: 0.1, carbs: 0.4, fat: 0.05, fiber: 0.3 }, vitamins: { K: 0.12, A: 0.02 }, minerals: { magnesium: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  bay_leaf: {
      image_url: "ingredients/bay_leaf.png",
    description: "The aromatic leaf of the sweet bay tree (*Laurus nobilis*), typically used dried. When simmered in liquid for an extended period, it releases complex, woodsy, floral, and slightly menthol notes that add essential savory depth to soups, stews, and braises.",
    name: "bay leaf",
    origin: ["Mediterranean (Asia Minor)"],
    season: ["all"],
    // Subtle, woody background note. Earth (woody structure), Air (slow-release aromatics), mild Fire.
    elementalProperties: { Fire: 0.15, Water: 0.10, Earth: 0.35, Air: 0.40 },
    qualities: ["aromatic", "woody", "subtle", "earthy", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Apollo"],
      favorableZodiac: ["gemini", "leo", "virgo"],
      seasonalAffinity: ["fall"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 leaf (0.6g)", calories: 2, macros: { protein: 0.05, carbs: 0.4, fat: 0.05, fiber: 0.2 }, vitamins: { A: 0.01, C: 0.01 }, minerals: { iron: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  flat_leaf_parsley: {
      image_url: "ingredients/flat_leaf_parsley.png",
    description: "A mild, grassy, and slightly bitter herb (*Petroselinum crispum*) available in curly (best for garnishing) and flat-leaf (best for cooking) varieties. Its clean, mineral-rich flavor acts as a culinary palate cleanser, cutting through heavy fats and brightening rich stews and sauces.\n\n**Selection & Storage:** Choose bunches with vibrant, dark green leaves and firm stems. Store it by trimming the ends and placing the stems in a jar of water in the refrigerator, covered loosely with a plastic bag.",
    name: "flat-leaf parsley",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Bright, fresh, green. Air (fresh volatile compounds), Water (high moisture, fresh green), minimal Fire/Earth.
    elementalProperties: { Fire: 0.10, Water: 0.35, Earth: 0.10, Air: 0.45 },
    qualities: ["fresh", "bright", "green", "clean", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Moon"],
      favorableZodiac: ["gemini", "virgo", "cancer"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (8g)", calories: 3, macros: { protein: 0.2, carbs: 0.5, fat: 0.06, fiber: 0.3 }, vitamins: { K: 0.65, C: 0.12, A: 0.08 }, minerals: { iron: 0.03, folate: 0.03 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  oregano: {
      image_url: "ingredients/oregano.png",
    description: "A robust, highly aromatic herb (*Origanum vulgare*) essential to Mediterranean and Mexican cuisines. Unlike delicate herbs, its pungent, slightly bitter, and peppery flavor actually deepens and improves when dried, making it a powerful seasoning for tomato sauces and grilled meats.",
    name: "oregano",
    origin: ["Mediterranean (Greece)"],
    season: ["summer", "fall"],
    // Robust Mediterranean herb. Strong Fire (warming carvacrol), Air (pungent aromatics), Earth (robust drying).
    elementalProperties: { Fire: 0.40, Water: 0.10, Earth: 0.15, Air: 0.35 },
    qualities: ["pungent", "warming", "robust", "aromatic", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mars", "Mercury"],
      favorableZodiac: ["aries", "gemini", "scorpio"],
      seasonalAffinity: ["summer", "fall"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (3g)", calories: 3, macros: { protein: 0.1, carbs: 0.6, fat: 0.08, fiber: 0.4 }, vitamins: { K: 0.08, C: 0.02, A: 0.03 }, minerals: { iron: 0.03, calcium: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  parsley: {
      image_url: "ingredients/parsley.png",
    description: "A mild, grassy, and slightly bitter herb (*Petroselinum crispum*) available in curly (best for garnishing) and flat-leaf (best for cooking) varieties. Its clean, mineral-rich flavor acts as a culinary palate cleanser, cutting through heavy fats and brightening rich stews and sauces.",
    name: "parsley",
    origin: ["Mediterranean"],
    season: ["spring", "summer", "fall"],
    // Classic culinary parsley. Air dominant (fresh aromatics), Water (moisture-rich leaves).
    elementalProperties: { Fire: 0.10, Water: 0.35, Earth: 0.12, Air: 0.43 },
    qualities: ["fresh", "bright", "mild", "versatile", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Moon"],
      favorableZodiac: ["gemini", "virgo", "cancer"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (8g)", calories: 3, macros: { protein: 0.2, carbs: 0.5, fat: 0.06, fiber: 0.3 }, vitamins: { K: 0.65, C: 0.12, A: 0.08 }, minerals: { iron: 0.03, folate: 0.03 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  mint: {
      image_url: "ingredients/mint.png",
    description: "A rapidly spreading, aromatic herb (*Mentha*) characterized by the cooling compound menthol. It provides a sharp, refreshing contrast to rich or spicy dishes, and is utilized globally in everything from Middle Eastern lamb marinades to Southeast Asian salads and sweet desserts.",
    name: "mint",
    origin: ["Mediterranean", "Western Asia"],
    season: ["spring", "summer", "fall"],
    // Cooling, menthol-dominant. Water (cooling effect), Air (extremely volatile menthol compounds).
    elementalProperties: { Fire: 0.05, Water: 0.40, Earth: 0.08, Air: 0.47 },
    qualities: ["cooling", "refreshing", "menthol", "aromatic", "medicinal", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Venus", "Moon"],
      favorableZodiac: ["libra", "cancer", "pisces"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (3.2g)", calories: 2, macros: { protein: 0.1, carbs: 0.5, fat: 0.03, fiber: 0.3 }, vitamins: { A: 0.05, C: 0.02 }, minerals: { iron: 0.02, manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  dill: {
      image_url: "ingredients/dill.png",
    description: "A feathery, delicate herb (*Anethum graveolens*) with a distinctively clean, grassy flavor featuring notes of anise and celery. It pairs classicly with mild, sweet ingredients like seafood, cucumbers, and yogurt, and its seeds are essential for pickling.",
    name: "dill",
    origin: ["Mediterranean", "Russia"],
    season: ["summer"],
    // Feathery, delicate, anise-like. Very Air dominant (extremely aromatic, feathery texture), Water (fresh green).
    elementalProperties: { Fire: 0.05, Water: 0.30, Earth: 0.10, Air: 0.55 },
    qualities: ["delicate", "feathery", "anise-like", "fresh", "aromatic", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Moon"],
      favorableZodiac: ["gemini", "cancer", "pisces"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (1g)", calories: 1, macros: { protein: 0.03, carbs: 0.1, fat: 0.01, fiber: 0.05 }, vitamins: { A: 0.03, C: 0.02 }, minerals: { manganese: 0.01, iron: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  bay_leaves: {
      image_url: "ingredients/bay_leaves.png",
    description: "Bay Leaves is an aromatic herb used to brighten savory dishes with fresh, volatile flavor compounds. Add early for mellow infusion or late for sharper aromatic lift, depending on the recipe goal. Because aroma degrades quickly with heat and air, keep it cold and dry, and chop just before use when possible.",
    name: "bay leaves",
    origin: ["Cultivated worldwide"],
    season: ["spring", "summer"],
    // Same profile as bay_leaf (plural form, same ingredient).
    elementalProperties: { Fire: 0.15, Water: 0.10, Earth: 0.35, Air: 0.40 },
    qualities: ["aromatic", "woody", "subtle", "earthy", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Apollo"],
      favorableZodiac: ["gemini", "leo", "virgo"],
      seasonalAffinity: ["fall"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 leaf (0.6g)", calories: 2, macros: { protein: 0.05, carbs: 0.4, fat: 0.05, fiber: 0.2 }, vitamins: { A: 0.01, C: 0.01 }, minerals: { iron: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  rosemary: {
      image_url: "ingredients/rosemary.png",
    description: "A fragrant, evergreen shrub (*Salvia rosmarinus*) of the mint family known for its needle-like leaves and robust, pine-and-citrus aroma. Its essential oils contain rosmarinic acid, a powerful antioxidant that helps preserve the flavor and freshness of the foods it's cooked with, making it a classic pairing for roasted meats and root vegetables.\\n\\n",
    name: "rosemary",
    origin: ["Mediterranean"],
    season: ["all"],
    // Piney, resinous, powerful. Fire dominant (warming terpenes, resinous oils), Air (piney volatile aroma).
    elementalProperties: { Fire: 0.45, Water: 0.10, Earth: 0.15, Air: 0.30 },
    qualities: ["piney", "resinous", "warming", "robust", "aromatic", "medicinal", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Sun", "Mars"],
      favorableZodiac: ["leo", "aries", "capricorn"],
      seasonalAffinity: ["year-round"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1 tbsp fresh (1.7g)", calories: 2, macros: { protein: 0.05, carbs: 0.4, fat: 0.1, fiber: 0.2 }, vitamins: { A: 0.01, C: 0.01 }, minerals: { iron: 0.01, calcium: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  mint_leaves: {
      image_url: "ingredients/mint_leaves.png",
    description: "A rapidly spreading, aromatic herb (*Mentha*) characterized by the cooling compound menthol. It provides a sharp, refreshing contrast to rich or spicy dishes, and is utilized globally in everything from Middle Eastern lamb marinades to Southeast Asian salads and sweet desserts.\n\n**Selection & Storage:** Look for perky, bright green leaves without dark spots or wilting. Store unwashed mint wrapped in a lightly damp paper towel inside a plastic bag in the crisper drawer.",
    name: "mint leaves",
    origin: ["Mediterranean", "Western Asia"],
    season: ["spring", "summer", "fall"],
    // Mint leaves — same cooling profile as mint.
    elementalProperties: { Fire: 0.05, Water: 0.40, Earth: 0.08, Air: 0.47 },
    qualities: ["cooling", "refreshing", "aromatic", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Venus", "Moon"],
      favorableZodiac: ["libra", "cancer", "pisces"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (3.2g)", calories: 2, macros: { protein: 0.1, carbs: 0.5, fat: 0.03, fiber: 0.3 }, vitamins: { A: 0.05, C: 0.02 }, minerals: { iron: 0.02, manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  fresh_basil: {
      image_url: "ingredients/fresh_basil.png",
    description: "A tender, aromatic herb (*Ocimum basilicum*) of the mint family, defined by its bright green, delicate leaves. Its complex flavor profile includes notes of anise, clove, and sweet citrus; because its volatile oils evaporate quickly, it should be added at the very end of cooking or used raw.\n\n**Selection & Storage:** Choose vibrant, unblemished leaves; avoid any with black spots. Store fresh basil like a bouquet of flowers: stems in a glass of water at room temperature, loosely covered with a plastic bag.",
    name: "fresh basil",
    origin: ["South Asia (India)", "Southeast Asia"],
    season: ["summer"],
    // Fresh basil shares the profile of the detailed basil entry above: Air dominant, sweet/warm.
    elementalProperties: { Fire: 0.22, Water: 0.27, Earth: 0.08, Air: 0.43 },
    qualities: ["aromatic", "sweet", "fresh", "warm", "culinary"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Venus"],
      favorableZodiac: ["gemini", "libra", "virgo"],
      seasonalAffinity: ["summer"],
    },
      sensoryProfile: { taste: { sweet: 0.1, salty: 0.0, sour: 0.0, bitter: 0.2, umami: 0.0, spicy: 0.0 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "2 tbsp fresh (5g)", calories: 1, macros: { protein: 0.15, carbs: 0.13, fat: 0.03, fiber: 0.08 }, vitamins: { K: 0.26, A: 0.05 }, minerals: { manganese: 0.02 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  cilantro: {
      image_url: "ingredients/cilantro.png",
    description: "A delicate, leafy green herb (*Coriandrum sativum*) known for its bright, citrusy, and slightly peppery flavor (though a genetic trait makes it taste like soap to some). It loses its flavor entirely when cooked, so it is used exclusively as a fresh garnish or pounded into raw salsas and chutneys.",
    name: "cilantro",
    origin: ["Mediterranean", "Western Asia"],
    season: ["spring", "fall"],
    // Bright, citrusy-soapy. Air very dominant (highly volatile aldehydes), Water (fresh green moisture).
    elementalProperties: { Fire: 0.08, Water: 0.32, Earth: 0.10, Air: 0.50 },
    qualities: ["citrusy", "fresh", "aromatic", "bright", "culinary", "medicinal"],
    category: "culinary_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Venus"],
      favorableZodiac: ["gemini", "libra", "aquarius"],
      seasonalAffinity: ["spring", "summer"],
    },
      sensoryProfile: { taste: { spicy: 0.1, sweet: 0.1, sour: 0.1, bitter: 0.3, salty: 0, umami: 0.1 }, aroma: { herbaceous: 0.9, grassy: 0.5, floral: 0.3 }, texture: { tender: 0.6, delicate: 0.5 } },
      nutritionalProfile: { serving_size: "1/4 cup fresh (4g)", calories: 1, macros: { protein: 0.1, carbs: 0.15, fat: 0.02, fiber: 0.1 }, vitamins: { K: 0.16, A: 0.04 }, minerals: { manganese: 0.01 }, source: "USDA FoodData Central" },
      culinaryProfile: { flavorProfile: { primary: ["herbaceous"], secondary: ["grassy", "bright"], notes: "Add fresh herbs at the end of cooking to preserve volatile oils; dried herbs go in early." }, cookingMethods: ["raw", "infuse", "finish", "chiffonade"], cuisineAffinity: ["Mediterranean", "French", "Middle-Eastern", "Asian"], preparationTips: ["Chop with a sharp knife to avoid bruising.", "Add fresh at service, dried during simmer."] },
      pairingRecommendations: { complementary: ["olive oil", "lemon", "garlic", "butter", "tomato"], contrasting: ["chili", "vinegar", "citrus zest"], toAvoid: [] },
      storage: { refrigerated: "Wrap in damp paper towel, bag loosely — 5-7 days.", notes: "Hardy herbs (rosemary, thyme) freeze well; tender herbs (basil, cilantro) wilt fast." }
},
  tarragon: {
    image_url: "ingredients/tarragon.webp",
    name: "Tarragon",
    description:
      "Slender, glossy green leaves of French tarragon (*Artemisia dracunculus* var. *sativa*), prized as one of the four classic *fines herbes*. Driven by estragole, its bittersweet anise, fennel, and faint vanilla aroma defines Béarnaise sauce, braised chicken, egg dishes, and pickled mushrooms.",
    origin: ["Eurasia", "France"],
    season: ["spring", "summer"],
    elementalProperties: { Air: 0.45, Fire: 0.25, Water: 0.20, Earth: 0.10 },
    quantityBase: { amount: 2, unit: "g" },
    scaledElemental: { Air: 0.45, Fire: 0.25, Water: 0.20, Earth: 0.10 },
    alchemicalProperties: {
      Spirit: 0.74,
      Essence: 0.62,
      Matter: 0.12,
      Substance: 0.18,
    },
    qualities: ["anise-like", "aromatic", "delicate", "bittersweet", "herbal"],
    category: "culinary_herb",
    subCategory: "fresh_herb",
    astrologicalProfile: {
      rulingPlanets: ["Mercury", "Venus"],
      favorableZodiac: ["gemini", "libra", "taurus"],
      seasonalAffinity: ["spring", "summer"],
    },
    nutritionalProfile: {
      composition: {
        water: 0.0774,
        protein: 0.228,
        fat: 0.0724,
        carbohydrate: 0.502,
        ash: 0.12,
        basis: "usda-fdc",
        fdcId: 170937,
        fdcDescription: "Spices, tarragon, dried",
        retrieved: "2026-12-08",
      },
      serving_size: "1 tbsp crumbled leaves (2g)",
      calories: 6,
      macros: {
        protein: 0.46,
        carbs: 1.0,
        fat: 0.14,
        fiber: 0.15,
        sodium: 1.24,
      },
      vitamins: { B6: 0.03, B2: 0.02, C: 0.01, folate: 0.01 },
      minerals: { manganese: 0.07, iron: 0.04, calcium: 0.02, magnesium: 0.02, potassium: 0.01 },
      source: "USDA FoodData Central (FDC 170937 — sole USDA FDC tarragon entry)",
    },
    sensoryProfile: {
      taste: { sweet: 0.25, salty: 0.0, sour: 0.0, bitter: 0.25, umami: 0.05, spicy: 0.1 },
      aroma: { herbal: 0.85, floral: 0.35, spicy: 0.25 },
      texture: { tender: 0.75, crisp: 0.2 },
    },
    culinaryProfile: {
      flavorProfile: {
        primary: ["anise", "herbal"],
        secondary: ["sweet", "bittersweet"],
        notes: "Assertive estragole aroma carries far in butter, vinegar, and cream emulsions; too much long heat dulls its lift.",
      },
      cookingMethods: ["raw", "infuse", "finish", "emulsify", "steep"],
      cuisineAffinity: ["French", "Mediterranean", "European"],
      preparationTips: [
        "Strip tender leaves from woody stems and slice gently just before folding into eggs, quinoa, or sauces.",
        "Add fresh leaves near the end of chicken braises or steep stems briefly in warm vinegar for dressings.",
      ],
    },
    pairingRecommendations: {
      complementary: ["chicken", "eggs", "mushrooms", "shallot", "white wine vinegar", "butter", "dijon mustard", "asparagus"],
      contrasting: ["lemon", "black beans", "cold-pressed olive oil"],
      toAvoid: ["heavy chili pastes that mask delicate anise notes"],
    },
    storage: {
      refrigerated: "Wrap unwashed sprigs in a barely damp towel inside a breathable bag — 4-6 days.",
      notes: "French tarragon bruises and darkens rapidly if chilled soaking wet.",
    },
  },
};

// ✅ Pattern MM-1: Type assertion for ZodiacSignType[] compatibility
export const freshHerbs = fixIngredientMappings(
  rawFreshHerbs,
);

export default freshHerbs;
