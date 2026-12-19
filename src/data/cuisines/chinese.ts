// src/data/cuisines/chinese.ts
import derivedProfiles from "./derivedProfiles.json";

export const chinese = {
  name: "Chinese",
  description:
    "Traditional Chinese cuisine with balanced flavors, varied techniques, and regional specialties. Known for harmony in taste, color, and nutrition.",
  traditionalSauces: {
    soy: {
      name: "Soy Sauce",
      description:
        "Fermented soybean sauce that forms the foundation of Chinese cooking",
      base: "fermented soybeans",
      keyIngredients: ["soybeans", "wheat", "salt", "fermenting agents"],
      culinaryUses: [
        "marinades",
        "dipping sauce",
        "flavor base",
        "coloring agent",
      ],
      variants: ["Light soy", "Dark soy", "Sweet soy", "Double black"],
      elementalProperties: {
        Earth: 0.5,
        Water: 0.3,
        Fire: 0.1,
        Air: 0.1,
      },
      astrologicalInfluences: ["Saturn", "Neptune", "capricorn"],
      seasonality: "all",
      preparationNotes:
        "Traditionally fermented for months or years to develop complexity",
      technicalTips:
        "Use light soy for flavor, dark soy for color and deeper notes",
    },
    hoisin: {
      name: "Hoisin Sauce",
      description: "Sweet and savory sauce with a thick consistency",
      base: "fermented soybeans",
      keyIngredients: [
        "fermented soybean paste",
        "garlic",
        "chili",
        "sugar",
        "spices",
      ],
      culinaryUses: ["glazing", "dipping", "stir-fry sauce", "marinade"],
      variants: ["Cantonese style", "Northern style", "Spicy hoisin"],
      elementalProperties: {
        Earth: 0.4,
        Fire: 0.3,
        Water: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Venus", "Jupiter", "taurus"],
      seasonality: "all",
      preparationNotes:
        "Balance of sweet and savory can vary by region and brand",
      technicalTips: "Thin with water or rice wine for a lighter glaze",
    },
    xo: {
      name: "XO Sauce",
      description: "Luxury seafood sauce with deep umami flavors",
      base: "dried seafood",
      keyIngredients: [
        "dried scallops",
        "dried shrimp",
        "Jinhua ham",
        "chili",
        "garlic",
        "shallots",
      ],
      culinaryUses: [
        "flavor enhancer",
        "stir-fries",
        "noodle dishes",
        "premium condiment",
      ],
      variants: ["Traditional Hong Kong style", "Spicy XO", "Vegetarian XO"],
      elementalProperties: {
        Water: 0.4,
        Fire: 0.3,
        Earth: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Neptune", "Mars", "scorpio"],
      seasonality: "all",
      preparationNotes:
        "Traditionally requires expensive ingredients and significant preparation time",
      technicalTips: "A little goes a long way - use sparingly to add depth",
    },
    black_bean: {
      name: "Black Bean Sauce",
      description: "Savory sauce made from fermented black soybeans",
      base: "fermented black soybeans",
      keyIngredients: [
        "fermented black soybeans",
        "garlic",
        "soy sauce",
        "rice wine",
      ],
      culinaryUses: [
        "stir-fries",
        "steamed dishes",
        "marinades",
        "flavor base",
      ],
      variants: [
        "Garlic black bean",
        "Chili black bean",
        "Douchi (whole beans)",
      ],
      elementalProperties: {
        Earth: 0.5,
        Water: 0.2,
        Fire: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Pluto", "Saturn", "capricorn"],
      seasonality: "all",
      preparationNotes:
        "Beans are typically rinsed before use to moderate saltiness",
      technicalTips: "Mash beans slightly to release more flavor when cooking",
    },
    oyster: {
      name: "Oyster Sauce",
      description:
        "Rich, savory sauce with sweet undertones made from oyster extracts",
      base: "oyster extract",
      keyIngredients: [
        "oyster extract",
        "sugar",
        "salt",
        "cornstarch",
        "soy sauce",
      ],
      culinaryUses: [
        "stir-fries",
        "marinades",
        "dipping sauce",
        "flavor enhancer",
      ],
      variants: ["Premium", "Vegetarian (mushroom-based)"],
      elementalProperties: {
        Water: 0.6,
        Earth: 0.2,
        Fire: 0.1,
        Air: 0.1,
      },
      astrologicalInfluences: ["Neptune", "Moon", "pisces"],
      seasonality: "all",
      preparationNotes: "Modern versions are thickened with cornstarch",
      technicalTips: "Add at the end of cooking to preserve flavor complexity",
    },
  },
  sauceRecommender: {
    forProtein: {
      chicken: ["oyster sauce", "black bean sauce", "hoisin sauce"],
      beef: ["black bean sauce", "oyster sauce", "soy sauce"],
      pork: ["sweet and sour sauce", "hoisin sauce", "black bean sauce"],
      fish: [
        "ginger-scallion sauce",
        "sweet soy glaze",
        "Sichuan garlic sauce",
      ],
      tofu: ["mapo sauce", "brown bean sauce", "garlic sauce"],
    },
    forVegetable: {
      leafy: ["garlic sauce", "oyster sauce", "light soy sauce"],
      root: ["brown bean sauce", "XO sauce", "sweet and sour sauce"],
      mushrooms: ["oyster sauce", "ginger sauce", "light soy sauce"],
      eggplant: ["garlic sauce", "yuxiang sauce", "sweet bean sauce"],
      beans: ["sichuan pepper oil", "black bean sauce", "chili garlic sauce"],
    },
    forCookingMethod: {
      stir_fry: ["light soy sauce", "oyster sauce", "hoisin sauce"],
      steaming: ["ginger-scallion oil", "black bean sauce", "light soy sauce"],
      braising: ["master stock", "dark soy sauce", "red cooking sauce"],
      roasting: ["maltose glaze", "five-spice marinade", "hoisin sauce"],
      boiling: ["dipping sauce", "chili oil", "sesame sauce"],
    },
    byAstrological: {
      Fire: ["chili oil", "spicy bean paste", "XO sauce"],
      Earth: ["dark soy sauce", "black bean sauce", "hoisin sauce"],
      Air: ["white pepper sauce", "light vinegar dressing", "clear broths"],
      Water: ["oyster sauce", "ginger sauce", "delicate seafood-based sauces"],
    },
    byRegion: {
      cantonese: ["oyster sauce", "hoisin sauce", "sweet soy sauce"],
      sichuan: ["chili oil", "doubanjiang", "fish-fragrant sauce"],
      hunan: ["black bean chili sauce", "sour-hot sauce", "salted chili sauce"],
      shanghainese: ["sweet soy sauce", "rice wine sauce", "red cooking sauce"],
      northern: ["bean paste", "garlic sauce", "sesame paste"],
    },
    byDietary: {
      vegetarian: ["mushroom sauce", "sweet bean sauce", "light soy sauce"],
      vegan: ["garlic sauce", "rice vinegar dressing", "sweet and sour sauce"],
      glutenFree: ["tamari", "rice wine sauce", "ginger scallion sauce"],
      dairyFree: ["light soy sauce", "black bean sauce", "garlic sauce"],
    },
  },
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Chinese Congee (Jook)",
          "description": "The ultimate restorative foundation of Chinese comfort food. It relies on the prolonged, violent boiling of rice grains in excess liquid until the structural integrity of the starch completely breaks down, resulting in a thick, velvety, homogenized suspension.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 90,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "jasmine rice",
              "notes": "Rinsed well."
            },
            {
              "amount": 8,
              "unit": "cups",
              "name": "water or chicken broth",
              "notes": "High liquid-to-rice ratio is essential (usually 8:1 to 10:1)."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "neutral oil",
              "notes": "Mixed with the raw rice before boiling to help the grains burst open."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 1,
              "unit": "piece (2-inch)",
              "name": "fresh ginger",
              "notes": "Julienned, added during cooking."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "scallions",
              "notes": "Finely sliced, for garnish."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "white pepper",
              "notes": "Freshly ground, for serving."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "For seasoning at the table."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "sesame oil",
              "notes": "For finishing."
            }
          ],
          "instructions": [
            "Step 1: Prep the rice. Rinse the rice until water is clear. Drain completely. Toss the raw rice with the neutral oil and 1 tsp of salt. Let it sit for 30 minutes; this breaks down the grain surface so it cooks faster and silkier.",
            "Step 2: The Boil. In a large, heavy-bottomed pot, bring the water/broth to a rolling boil. Add the oil-coated rice and the julienned ginger.",
            "Step 3: The Simmer. Once boiling again, reduce heat to low. The pot must maintain a gentle, continuous simmer. Cover partially with a lid to allow steam to escape.",
            "Step 4: Agitation. Simmer for 1.5 hours. You MUST stir the congee thoroughly every 10-15 minutes, scraping the bottom of the pot. This agitation helps the starch release and prevents burning.",
            "Step 5: The Consistency. The congee is done when the grains are completely blown open and it looks like a thick, creamy soup. Add boiling water if it gets too thick.",
            "Step 6: Serve hot. Diners customize their bowls with scallions, white pepper, soy sauce, sesame oil, and crispy Youtiao."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "comfort food",
              "vegan"
            ],
            "cookingMethods": [
              "boiling",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.6,
            "Earth": 0.25,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Venus"
            ],
            "signs": [
              "Cancer",
              "Taurus"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 210,
            "proteinG": 5,
            "carbsG": 42,
            "fatG": 4,
            "fiberG": 1,
            "sodiumMg": 580,
            "sugarG": 0,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":3.51,"Essence":4.21,"Matter":4.21,"Substance":3.91},
          thermodynamicProperties: {"heat":0.0704,"entropy":0.3214,"reactivity":2.2977,"gregsEnergy":-0.6681,"kalchm":0.3968,"monica":-0.0376},
          "substitutions": [
            {
              "originalIngredient": "chicken broth",
              "substituteOptions": [
                "water",
                "vegetable broth"
              ]
            },
            {
              "originalIngredient": "jasmine rice",
              "substituteOptions": [
                "short grain white rice"
              ]
            }
          ]
        },
        {
          "name": "Authentic Youtiao (Chinese Fried Dough)",
          "description": "A structural engineering marvel of the breakfast world. The dough utilizes the explosive chemical reaction of baking powder, baking soda, and ammonium bicarbonate (alum). When a pair of the dough strips are pressed together and violently stretched into screaming hot oil, they expand rapidly, creating massive internal air pockets within a shatteringly crisp exterior.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2.5,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Medium protein is best."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "baking powder",
              "notes": "Leavening."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "Leavening."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Flavor."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "Optional, but adds slight richness and structure."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "vegetable oil",
              "notes": "For the dough, plus much more for frying."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "water",
              "notes": "Room temperature."
            }
          ],
          "instructions": [
            "Step 1: The Dough. In a large bowl, whisk the flour, baking powder, baking soda, and salt. Add the egg, 1 tbsp oil, and water. Mix into a shaggy dough.",
            "Step 2: The 'Punching' Knead. Do not fold the dough like bread. Instead, use your knuckles to repeatedly punch the dough down into the bowl, folding it over itself occasionally. Knead like this for 5 minutes until smooth. It will be slightly sticky.",
            "Step 3: The Rest. Coat the dough lightly in oil, wrap it very tightly in plastic wrap, and refrigerate for at least 4 hours, or overnight. This relaxes the gluten completely so it can be stretched without tearing.",
            "Step 4: Prep to fry. Take the dough out 1 hour before frying so it comes to room temperature. Do NOT knead it again.",
            "Step 5: Heat the oil. Heat a deep wok or pot of oil to exactly 390°F (200°C). It must be very hot.",
            "Step 6: Shaping. Gently stretch the dough on an un-floured surface into a long rectangle, about 1/4 inch thick. Cut the rectangle into 1-inch wide strips.",
            "Step 7: The Stack. Stack one strip directly on top of another. Press a chopstick lengthwise firmly down the center of the stacked strips to seal them together.",
            "Step 8: The Stretch and Fry. Grab both ends of the stacked strip, gently pull to stretch it to about 10 inches long, and carefully drop it into the hot oil.",
            "Step 9: Agitate. Immediately and continuously flip the dough back and forth in the oil using chopsticks. It will puff up massively and rapidly. Fry until deep golden brown. Drain and serve hot."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "snack",
              "street food"
            ],
            "cookingMethods": [
              "kneading",
              "resting",
              "deep-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.45,
            "Water": 0.1,
            "Earth": 0.2,
            "Air": 0.25
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Uranus"
            ],
            "signs": [
              "Aries",
              "Aquarius"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 7,
            "carbsG": 52,
            "fatG": 16,
            "fiberG": 2,
            "sodiumMg": 380,
            "sugarG": 1,
            "vitamins": [
              "Vitamin E"
            ],
            "minerals": [
              "Iron",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":1.02,"Essence":1.82,"Matter":3.28,"Substance":2.76},
          thermodynamicProperties: {"heat":0.0176,"entropy":0.306,"reactivity":1.0111,"gregsEnergy":-0.2918,"kalchm":0.0037,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "egg",
              "substituteOptions": [
                "extra 2 tbsp of water (for vegan youtiao)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Sweet/Savory Soy Milk Soup (Dou Jiang)",
          "description": "The essential pairing for Youtiao. True Chinese breakfast soy milk is made from scratch, utilizing the slow, methodical soaking and grinding of raw yellow soybeans. It is served either sweetened with sugar, or in a highly complex savory version (Xian Dou Jiang) where the hot milk is deliberately curdled with black vinegar, creating a silken tofu-like soup.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "dried yellow soybeans",
              "notes": "Must be dried, not canned. Soaked overnight."
            },
            {
              "amount": 6,
              "unit": "cups",
              "name": "water",
              "notes": "Filtered water for blending."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "For the sweet version."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "black rice vinegar (Chinkiang)",
              "notes": "For the savory version (Xian Dou Jiang). Acts as a coagulant."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "For the savory version."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "sesame oil",
              "notes": "For the savory version."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "dried baby shrimp",
              "notes": "For the savory version."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "pickled mustard greens (zha cai)",
              "notes": "Finely chopped, for the savory version."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "scallions",
              "notes": "Finely chopped, for the savory version."
            },
            {
              "amount": 2,
              "unit": "pieces",
              "name": "Youtiao (fried dough)",
              "notes": "Torn into chunks for dipping/soaking."
            }
          ],
          "instructions": [
            "Step 1: Soak. Cover the dried soybeans with 3 inches of water and soak overnight (10-12 hours). They will expand significantly. Drain and rinse.",
            "Step 2: Grind. Place the soaked soybeans in a high-powered blender with 3 cups of fresh water. Blend on high for 2 minutes until it becomes a milky, frothy puree.",
            "Step 3: Extract. Pour the puree into a nut-milk bag or a fine-mesh sieve lined with cheesecloth set over a large pot. Squeeze the bag as hard as possible to extract all the soy milk. The dry pulp left behind is called okara (discard or save for other uses). Blend the okara again with the remaining 3 cups of water and squeeze again.",
            "Step 4: Boil. Place the pot of raw soy milk over medium heat. It will foam aggressively. As it nears boiling, reduce the heat to low and skim the foam. Boil gently for 15-20 minutes. It MUST be boiled thoroughly to destroy naturally occurring toxins in raw soy. Stir frequently to prevent burning on the bottom.",
            "Step 5: For Sweet Dou Jiang. Stir in the sugar until dissolved. Serve hot with Youtiao.",
            "Step 6: For Savory Dou Jiang (Xian Dou Jiang). In individual serving bowls, place 1/2 tbsp black vinegar, 1/4 tbsp soy sauce, a few drops sesame oil, dried shrimp, pickled greens, and scallions.",
            "Step 7: The Curdle. Pour the boiling hot, unsweetened soy milk aggressively into the prepared bowls. The acid in the vinegar will instantly react with the hot soy protein, causing it to curdle beautifully into soft, silken clouds.",
            "Step 8: Top with torn pieces of Youtiao and a drizzle of chili oil."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "beverage",
              "soup"
            ],
            "cookingMethods": [
              "soaking",
              "blending",
              "boiling",
              "curdling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.6,
            "Earth": 0.15,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Uranus"
            ],
            "signs": [
              "Cancer",
              "Aquarius"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 250,
            "proteinG": 18,
            "carbsG": 15,
            "fatG": 12,
            "fiberG": 4,
            "sodiumMg": 480,
            "sugarG": 6,
            "vitamins": [
              "Vitamin K",
              "B Vitamins"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":3.25,"Essence":4.51,"Matter":3.67,"Substance":3.65},
          thermodynamicProperties: {"heat":0.0658,"entropy":0.2999,"reactivity":3.0576,"gregsEnergy":-0.8512,"kalchm":3.0851,"monica":0.9674},
          "substitutions": [
            {
              "originalIngredient": "black vinegar",
              "substituteOptions": [
                "rice vinegar (will alter the flavor slightly, but will still curdle)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Jianbing (Chinese Crepe)",
          "description": "The king of Chinese street food breakfasts. It is an architectural performance art: a thin, slightly elastic mung bean and wheat crepe is poured on a hot cast-iron griddle, coated in egg, slathered in fermented sweet and spicy sauces, and wrapped around a crispy, violently crunchy fried cracker (baocui) or youtiao.",
          "details": {
            "cuisine": "Chinese (Northern)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 10,
            "baseServingSize": 2,
            "spiceLevel": "Mild-Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "For the crepe batter."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "mung bean flour",
              "notes": "Essential for the authentic flavor and slight chew."
            },
            {
              "amount": 1.25,
              "unit": "cups",
              "name": "water",
              "notes": "To thin the batter."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "One cracked over each crepe."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Tianmianjiang (sweet bean sauce)",
              "notes": "The primary savory-sweet glaze."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "chili crisp or chili oil",
              "notes": "For heat."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "cilantro",
              "notes": "Finely chopped."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "scallions",
              "notes": "Finely chopped."
            },
            {
              "amount": 2,
              "unit": "pieces",
              "name": "Baocui (crispy fried cracker) or Youtiao",
              "notes": "Provides the essential structural crunch."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "black sesame seeds",
              "notes": "For garnish."
            }
          ],
          "instructions": [
            "Step 1: The Batter. Whisk the all-purpose flour, mung bean flour, and water together until completely smooth. The batter should be very thin, like a French crepe batter.",
            "Step 2: Heat the Griddle. Heat a large, flat cast-iron crepe pan or griddle over medium heat. Brush lightly with oil and wipe off the excess.",
            "Step 3: The Pour. Pour half the batter into the center of the pan. Using a crepe spreader or the back of a ladle, quickly spread the batter outward in a circular motion to form a large, thin, even circle.",
            "Step 4: The Egg. As soon as the batter sets (about 30 seconds), crack one egg directly onto the center of the crepe. Use the spreader to aggressively scramble the egg and smear it evenly across the entire surface of the crepe.",
            "Step 5: The Herbs. While the egg is still wet, sprinkle half the scallions, cilantro, and black sesame seeds over it so they stick to the cooking egg.",
            "Step 6: The Flip. Once the egg is mostly cooked and the bottom of the crepe releases easily, slide a large spatula under it and flip the entire crepe over.",
            "Step 7: The Sauces. Immediately brush the cooked (non-egg) side facing up with a generous layer of sweet bean sauce and chili crisp.",
            "Step 8: The Crunch and Fold. Place the crispy baocui or youtiao directly in the center. Fold the sides of the crepe over the crunch, then fold the top and bottom to create a neat, sealed rectangular package. Serve immediately while hot and crispy."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "street food",
              "snack"
            ],
            "cookingMethods": [
              "griddling",
              "assembling",
              "folding"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.15,
            "Earth": 0.4,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Mercury",
              "Mars"
            ],
            "signs": [
              "Gemini",
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 14,
            "carbsG": 62,
            "fatG": 16,
            "fiberG": 5,
            "sodiumMg": 850,
            "sugarG": 6,
            "vitamins": [
              "Vitamin A",
              "Vitamin K"
            ],
            "minerals": [
              "Iron",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":3.62,"Essence":3.67,"Matter":3.14,"Substance":3.03},
          thermodynamicProperties: {"heat":0.1174,"entropy":0.4133,"reactivity":2.8631,"gregsEnergy":-1.0659,"kalchm":11.9047,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "mung bean flour",
              "substituteOptions": [
                "all-purpose flour (will change texture significantly)",
                "buckwheat flour"
              ]
            },
            {
              "originalIngredient": "sweet bean sauce",
              "substituteOptions": [
                "hoisin sauce"
              ]
            }
          ]
        },
        {
          "name": "Authentic Scallion Pancakes (Cong You Bing)",
          "description": "A masterclass in Chinese hot-water dough lamination. Boiling water denatures the flour proteins, preventing heavy gluten formation and ensuring a tender dough. The dough is then smeared with a flour-oil roux (you酥) and massive amounts of scallions, coiled into a snail shape, and flattened to create dozens of distinct, flaky, shatteringly crisp layers when pan-fried.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "For the dough."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "boiling water",
              "notes": "Crucial. Must be actively boiling to denature the proteins."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "cold water",
              "notes": "To adjust the dough hydration."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "scallions",
              "notes": "Green parts only, very finely chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "vegetable oil",
              "notes": "For the roux and pan-frying."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "For the oil roux (you酥)."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "For the roux."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "five-spice powder",
              "notes": "Optional aromatic for the roux."
            }
          ],
          "instructions": [
            "Step 1: The Hot Water Dough. Place the 2 cups of flour in a bowl. Pour the boiling water evenly over the flour while stirring rapidly with chopsticks. It will look shaggy and dry.",
            "Step 2: Hydrate. Drizzle in the cold water. Knead by hand for 5 minutes until a smooth, slightly tacky dough forms. Cover with a damp cloth and let rest for 30 minutes to relax completely.",
            "Step 3: The Roux (You酥). In a small heatproof bowl, combine the 2 tbsp flour, salt, and five-spice. Heat 2 tbsp of oil until shimmering, then pour it over the flour mixture. It will sizzle. Stir into a smooth paste. This is the lamination fat.",
            "Step 4: Roll and Laminate. Divide the rested dough into 4 pieces. Roll one piece out on an oiled surface into a very thin rectangle. Smear a thin layer of the oil roux over the entire surface. Sprinkle heavily with chopped scallions.",
            "Step 5: The Coil. Roll the dough up tightly like a cigar (along the long edge) to trap the scallions and oil. Now, take that long rope and coil it in on itself like a snail shell. Tuck the tail end underneath.",
            "Step 6: Second Rest. Flatten the snail slightly with your palm. Let it rest for 15 minutes. (If you roll it immediately, the layers will burst and the dough will snap back).",
            "Step 7: Flatten. Gently roll the rested coil out into a 6-inch pancake, about 1/4-inch thick.",
            "Step 8: Fry. Heat 1 tbsp of oil in a skillet over medium heat. Fry the pancake for 3-4 minutes per side until deeply golden, blistered, and crispy.",
            "Step 9: The Fluff. Remove from the pan and use two spatulas (or your hands) to smash the edges inward toward the center to separate and fluff the flaky layers. Serve hot."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "snack",
              "dim sum",
              "vegan"
            ],
            "cookingMethods": [
              "kneading",
              "laminating",
              "pan-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.35,
            "Water": 0.1,
            "Earth": 0.4,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Mars"
            ],
            "signs": [
              "Taurus",
              "Aries"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 310,
            "proteinG": 6,
            "carbsG": 48,
            "fatG": 10,
            "fiberG": 2,
            "sodiumMg": 480,
            "sugarG": 1,
            "vitamins": [
              "Vitamin K"
            ],
            "minerals": [
              "Iron",
              "Selenium"
            ]
          },

          alchemicalProperties: {"Spirit":1.76,"Essence":2.93,"Matter":3.06,"Substance":2.9},
          thermodynamicProperties: {"heat":0.0354,"entropy":0.2767,"reactivity":1.6913,"gregsEnergy":-0.4325,"kalchm":0.0939,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "scallions",
              "substituteOptions": [
                "chives",
                "wild garlic"
              ]
            }
          ]
        },
      ],
      spring: [],
      summer: [],
      autumn: [],
      winter: [],
    },
    lunch: {
      all: [
        {
          "name": "Authentic Sichuan Dan Dan Noodles",
          "description": "The quintessential street food of Chengdu. It is not a soup, but rather a dry noodle dish characterized by intense stratification. Fresh noodles are placed over a violently red, highly complex sauce of chili oil, sesame paste, and Sichuan peppercorns, then topped with deeply savory, dry-fried pork and preserved vegetables (ya cai).",
          "details": {
            "cuisine": "Chinese (Sichuan)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 15,
            "baseServingSize": 2,
            "spiceLevel": "Fiery",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 250,
              "unit": "g",
              "name": "fresh Chinese wheat noodles",
              "notes": "Alkaline noodles (with a slight chew) are preferred."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "ground pork",
              "notes": "Slightly fatty."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Sui Mi Ya Cai",
              "notes": "Preserved mustard greens. Absolutely essential for the authentic deep, earthy funk. Rinse briefly."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the pork."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dark soy sauce",
              "notes": "For the pork color."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "Sichuan chili oil with sediment",
              "notes": "The foundation of the sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Chinese sesame paste",
              "notes": "Thicker and roasted much darker than tahini."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Chinkiang black vinegar",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "ground roasted Sichuan peppercorns",
              "notes": "Provides the 'ma' (numbing) sensation."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Finely minced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "scallions",
              "notes": "Chopped, for garnish."
            },
            {
              "amount": 1,
              "unit": "handful",
              "name": "bok choy or spinach",
              "notes": "Blanched."
            }
          ],
          "instructions": [
            "Step 1: The Topping. Heat 1 tbsp oil in a wok. Add the ground pork. Stir-fry aggressively over high heat, breaking it up, until the moisture evaporates and the pork begins to crisp and brown in its own fat.",
            "Step 2: Flavor the pork. Add the Shaoxing wine and dark soy sauce. Toss. Add the chopped Ya Cai. Stir-fry for 1 more minute until deeply fragrant and dry. Remove from heat.",
            "Step 3: The Sauce Base. In each individual serving bowl, assemble the sauce. To each bowl add: 1.5 tbsp chili oil, 1/2 tbsp sesame paste, 1/2 tbsp light soy sauce, 1/2 tbsp black vinegar, a heavy pinch of ground Sichuan peppercorns, and half the minced garlic. Mix slightly into a dark paste.",
            "Step 4: The Greens. Blanch the bok choy in boiling water for 30 seconds. Remove and set aside.",
            "Step 5: The Noodles. In the same boiling water, cook the fresh noodles until just al dente. Drain very well.",
            "Step 6: Assemble. Place the hot noodles directly on top of the sauce paste in the serving bowls.",
            "Step 7: Crown. Top the noodles with the crispy pork/ya cai mixture, the blanched greens, and chopped scallions.",
            "Step 8: Serve. The dish is served layered. The diner must vigorously stir the noodles to coat them in the fiery sauce hidden at the bottom immediately before eating."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food",
              "noodle"
            ],
            "cookingMethods": [
              "stir-frying",
              "boiling",
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.6,
            "Water": 0.1,
            "Earth": 0.2,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Pluto"
            ],
            "signs": [
              "Scorpio",
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 580,
            "proteinG": 24,
            "carbsG": 55,
            "fatG": 28,
            "fiberG": 4,
            "sodiumMg": 1100,
            "sugarG": 4,
            "vitamins": [
              "Vitamin A",
              "Vitamin K"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":5.09,"Essence":5.45,"Matter":5.04,"Substance":4.74},
          thermodynamicProperties: {"heat":0.1075,"entropy":0.4187,"reactivity":2.8574,"gregsEnergy":-1.0889,"kalchm":7.364,"monica":0.6974},
          "substitutions": [
            {
              "originalIngredient": "ground pork",
              "substituteOptions": [
                "minced shiitake mushrooms and extra ya cai (vegan)"
              ]
            },
            {
              "originalIngredient": "Chinese sesame paste",
              "substituteOptions": [
                "tahini mixed with a drop of toasted sesame oil"
              ]
            }
          ]
        },
        {
          "name": "Authentic Sichuan Mapo Tofu",
          "description": "A masterpiece of Sichuanese culinary alchemy, defining the 'málà' (numbing and spicy) flavor profile.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "Fiery",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 450,
              "unit": "g",
              "name": "soft tofu",
              "notes": "Cut into cubes."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "ground beef",
              "notes": "Minced."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Pixian doubanjiang",
              "notes": "Fermented chili broad bean paste."
            },
            {
              "amount": 1.5,
              "unit": "tsp",
              "name": "Sichuan peppercorns",
              "notes": "Toasted and ground."
            }
          ],
          "instructions": [
            "Step 1: Blanch tofu in salted water.",
            "Step 2: Toast and grind Sichuan peppercorns.",
            "Step 3: Stir-fry beef until crispy.",
            "Step 4: Fry doubanjiang until oil turns red.",
            "Step 5: Add aromatics, stock, and tofu.",
            "Step 6: Thicken with cornstarch slurry and serve with peppercorns on top."
          ],
          "classifications": {
            "mealType": [
              "dinner"
            ],
            "cookingMethods": [
              "stir-frying",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.6,
            "Water": 0.15,
            "Earth": 0.15,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars"
            ],
            "signs": [
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 310,
            "proteinG": 14,
            "carbsG": 12,
            "fatG": 24,
            "fiberG": 3,
              "sodiumMg": 608,
              "sugarG": 16,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":1.2,"Essence":1.45,"Matter":1.9,"Substance":1.85},
          thermodynamicProperties: {"heat":0.0574,"entropy":0.3928,"reactivity":1.7507,"gregsEnergy":-0.6302,"kalchm":0.2019,"monica":0.2598},
          "substitutions": [
            {
              "originalIngredient": "ground beef",
              "substituteOptions": [
                "mushrooms"
              ]
            }
          ]
        },
        {
          "name": "Authentic Har Gow (Shrimp Dumplings)",
          "description": "The benchmark of a Dim Sum chef's skill. Har Gow relies on a highly specialized dough made from wheat starch and tapioca starch, which turns completely translucent when steamed. The filling is pure, violently mixed shrimp and pork fat, engineered for an explosive, snappy texture rather than a soft paste.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 300,
              "unit": "g",
              "name": "raw shrimp",
              "notes": "Peeled, deveined. Washed with baking soda and rinsed to create a 'snappy' texture."
            },
            {
              "amount": 50,
              "unit": "g",
              "name": "pork back fat",
              "notes": "Finely minced. Essential for moisture and flavor; shrimp alone will dry out."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "granulated sugar",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "sesame oil",
              "notes": "For the filling."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "white pepper",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "wheat starch",
              "notes": "Not wheat flour. This gives the dough its translucent quality."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "tapioca starch",
              "notes": "Provides elasticity."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "boiling water",
              "notes": "Must be violently boiling to gelatinize the starches immediately."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lard or neutral oil",
              "notes": "Kneaded into the dough for suppleness."
            }
          ],
          "instructions": [
            "Step 1: Treat the shrimp. Toss the raw shrimp with 1/2 tsp baking soda and let sit for 15 minutes. Rinse extremely thoroughly under cold water and pat completely dry. This is the secret to 'bouncy' shrimp.",
            "Step 2: The Filling. Roughly chop the shrimp. In a bowl, combine the shrimp, pork fat, salt, sugar, white pepper, and sesame oil. Mix vigorously in one direction for 3 minutes until it becomes a sticky, cohesive paste. Refrigerate.",
            "Step 3: The Dough. In a bowl, mix the wheat starch and tapioca starch. Pour the rapidly boiling water directly over the starches. Stir quickly with chopsticks until a rough dough forms. Cover and rest for 5 minutes.",
            "Step 4: Knead the Dough. Add the lard/oil to the warm dough. Knead vigorously on a flat surface until it is perfectly smooth, white, and elastic. Keep it covered with a damp towel at all times; it dries out instantly.",
            "Step 5: Shaping. Cut a small piece of dough. Roll it into a thin circle using a specialized flat cleaver or rolling pin. The edges must be thinner than the center.",
            "Step 6: Pleating. Place a teaspoon of filling in the center. Fold the wrapper in half, pleating the front edge and pressing it against the flat back edge. A master makes 9 to 13 pleats.",
            "Step 7: Steam. Line a bamboo steamer with perforated parchment paper. Place the dumplings inside. Steam over boiling water for 6-7 minutes. The wrappers will become translucent, revealing the pink shrimp inside.",
            "Step 8: Serve immediately. They become tough as they cool."
          ],
          "classifications": {
            "mealType": [
              "dim sum",
              "appetizer",
              "seafood"
            ],
            "cookingMethods": [
              "mixing",
              "kneading",
              "pleating",
              "steaming"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.45,
            "Earth": 0.25,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Neptune"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 280,
            "proteinG": 14,
            "carbsG": 35,
            "fatG": 10,
            "fiberG": 0,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin B12",
              "Selenium"
            ],
            "minerals": [
              "Iodine",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":2.62,"Essence":3.79,"Matter":5.79,"Substance":5.56},
          thermodynamicProperties: {"heat":0.0267,"entropy":0.358,"reactivity":1.4362,"gregsEnergy":-0.4874,"kalchm":0.0,"monica":0.5564},
          "substitutions": [
            {
              "originalIngredient": "wheat starch",
              "substituteOptions": [
                "cornstarch (wrapper will be softer and less translucent)"
              ]
            },
            {
              "originalIngredient": "pork fat",
              "substituteOptions": [
                "bamboo shoots and extra sesame oil (for a pescatarian version)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Cantonese Char Siu (BBQ Pork)",
          "description": "The pinnacle of Cantonese roasting. Char Siu utilizes long strips of pork shoulder (providing the ideal fat-to-meat ratio) marinated in a complex, high-sugar, fermented bean matrix. High-heat roasting renders the fat, while a maltose glaze applied at the end creates a sticky, lacquer-like, slightly charred exterior.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 1440,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "pork shoulder (butt)",
              "notes": "Cut into long strips about 2 inches wide and 1 inch thick."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "hoisin sauce",
              "notes": "For the marinade."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dark soy sauce",
              "notes": "For color."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "oyster sauce",
              "notes": "For the marinade."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fermented red bean curd (Nam Yu)",
              "notes": "Mashed. Essential for the authentic red color and deep funk. Do not use artificial red food coloring."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "white sugar",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "five-spice powder",
              "notes": "Aromatic base."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "maltose or honey",
              "notes": "Mixed with 1 tbsp hot water for the final lacquer glaze."
            }
          ],
          "instructions": [
            "Step 1: The Marinade. In a bowl, whisk together the hoisin, soy sauce, dark soy sauce, oyster sauce, Shaoxing wine, mashed red bean curd, sugar, five-spice, and garlic until the sugar dissolves.",
            "Step 2: Marinate. Place the pork strips in a large zip-top bag or bowl. Pour the marinade over the meat. Massage thoroughly. Refrigerate for at least 24 hours, up to 48 hours. This prolonged bath is non-negotiable for flavor penetration and tenderizing.",
            "Step 3: Setup. Preheat oven to 400°F (200°C). Line a roasting pan with heavy-duty foil. Place a wire rack over the pan. (Optionally, add 1/2 inch of water to the pan to prevent the dripping sugars from burning).",
            "Step 4: Roast. Place the pork strips on the wire rack, leaving space between them. Roast for 15 minutes.",
            "Step 5: Flip and Roast. Flip the pork strips. Roast for another 15 minutes.",
            "Step 6: The Glaze. Prepare the maltose/honey glaze. Remove the pork from the oven. Brush all sides heavily with the glaze.",
            "Step 7: The Char. Increase the oven temperature to 425°F (220°C) or turn on the broiler. Roast/broil for 5-10 minutes, watching carefully. You want the edges to char and blacken slightly, and the glaze to bubble and turn into a sticky lacquer.",
            "Step 8: Rest. Remove from the oven and let rest for 10 minutes before slicing thinly against the grain. Serve with rice or use in steamed buns."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "bbq",
              "meat"
            ],
            "cookingMethods": [
              "marinating",
              "roasting",
              "glazing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.5,
            "Water": 0.1,
            "Earth": 0.3,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Sun"
            ],
            "signs": [
              "Leo",
              "Aries"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 550,
            "proteinG": 38,
            "carbsG": 32,
            "fatG": 28,
            "fiberG": 1,
            "sodiumMg": 1200,
            "sugarG": 26,
            "vitamins": [
              "Vitamin B6",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.72,"Essence":4.82,"Matter":4.1,"Substance":3.83},
          thermodynamicProperties: {"heat":0.0802,"entropy":0.3312,"reactivity":2.6865,"gregsEnergy":-0.8095,"kalchm":4.6627,"monica":0.6887},
          "substitutions": [
            {
              "originalIngredient": "pork shoulder",
              "substituteOptions": [
                "pork belly (richer)",
                "chicken thighs",
                "firm seitan (vegan)"
              ]
            },
            {
              "originalIngredient": "fermented red bean curd",
              "substituteOptions": [
                "omit and use a drop of red food coloring (authenticity will suffer)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Cantonese Wonton Soup",
          "description": "A paradigm of delicate Chinese comfort. The alchemy lies in the contrast: a pristine, crystal-clear, intensely savory broth (often made from chicken, pork, and dried flounder) housing delicate, slippery wrappers that enclose a snappy, violently mixed filling of shrimp and pork fat.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 180,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 200,
              "unit": "g",
              "name": "ground pork",
              "notes": "With a good fat ratio (70/30)."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "raw shrimp",
              "notes": "Peeled, deveined, treated with baking soda, and roughly chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "sesame oil",
              "notes": "For the filling."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "white pepper",
              "notes": "For the filling."
            },
            {
              "amount": 30,
              "unit": "pieces",
              "name": "square wonton wrappers",
              "notes": "Must be thin, yellow egg/alkaline wrappers."
            },
            {
              "amount": 6,
              "unit": "cups",
              "name": "supreme broth (Gao Tang)",
              "notes": "A clear broth made from chicken, pork bones, and dried seafood. Essential for authenticity."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "yellow chives",
              "notes": "Finely chopped, for garnish."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "sesame oil",
              "notes": "A few drops per bowl for serving."
            }
          ],
          "instructions": [
            "Step 1: The Filling. In a large bowl, combine the ground pork, chopped shrimp, soy sauce, Shaoxing wine, sesame oil, white pepper, and a pinch of salt. Mix violently in one direction with chopsticks for 3-5 minutes. The mixture must become a sticky, cohesive paste (this develops the myosin for a bouncy texture). Refrigerate for 30 minutes.",
            "Step 2: Wrapping. Place a wrapper in your palm. Add 1 teaspoon of filling to the center. Dip your finger in water and wet the edges of the wrapper. Fold in half to form a triangle or rectangle, pressing out air. Bring the two opposite bottom corners together, overlap them, and press to seal (like a tortellini).",
            "Step 3: The Broth. In a separate pot, heat the supreme broth to a gentle simmer. Season to taste with salt and a pinch of sugar. It should be deeply savory but clear.",
            "Step 4: Boil Wontons. Bring a large pot of water to a rolling boil. Drop the wontons in. Cook for 3-4 minutes until they float to the top and the wrappers look wrinkled and translucent.",
            "Step 5: Assemble. Drain the wontons with a spider and divide them among serving bowls. Ladle the boiling hot, clear broth over the wontons.",
            "Step 6: Garnish with yellow chives and a drop of sesame oil. Serve immediately."
          ],
          "classifications": {
            "mealType": [
              "soup",
              "lunch",
              "dinner"
            ],
            "cookingMethods": [
              "mixing",
              "wrapping",
              "boiling",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.6,
            "Earth": 0.15,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Neptune"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 24,
            "carbsG": 45,
            "fatG": 12,
            "fiberG": 2,
            "sodiumMg": 950,
            "sugarG": 2,
            "vitamins": [
              "Vitamin B12",
              "Selenium"
            ],
            "minerals": [
              "Iron",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":4.28,"Essence":4.56,"Matter":4.28,"Substance":4.1},
          thermodynamicProperties: {"heat":0.0964,"entropy":0.3823,"reactivity":2.8695,"gregsEnergy":-1.0006,"kalchm":3.1079,"monica":0.511},
          "substitutions": [
            {
              "originalIngredient": "shrimp and pork",
              "substituteOptions": [
                "minced chicken",
                "shiitake and bok choy paste (vegan)"
              ]
            },
            {
              "originalIngredient": "supreme broth",
              "substituteOptions": [
                "high-quality chicken broth simmered with ginger and scallion"
              ]
            }
          ]
        },
                    {
                      "id": "chinese-lunch-all-egg-drop-soup",
                      "name": "Egg Drop Soup",
                      "description": "Silky golden restaurant-style Chinese soup thickened lightly with cornstarch so whisked eggs blossom into delicate, feathery ribbons, perfumed with white pepper, toasted sesame oil, and scallions.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 5,
                        "cookTimeMinutes": 12,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 4,
                          "unit": "cups",
                          "name": "chicken broth",
                          "notes": "Rich low-sodium broth for the cleanest flavor."
                        },
                        {
                          "amount": 3,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Room temperature, well whisked until streaks disappear."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "cornstarch",
                          "notes": "Whisked into 3 tbsp cold water to make a smooth slurry."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Smoothed into 2 coins for infusing, removed before serving."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "ground turmeric",
                          "notes": "Optional pinch for classic golden takeout tint."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "white pepper",
                          "notes": "Essential aromatic warmth."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "kosher salt",
                          "notes": "Adjust to broth saltiness."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Toasted, drizzled in off the heat."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Finely sliced for garnish."
                        }
                      ],
                      "instructions": [
                        "Step 1: Infuse the broth. Bring chicken broth, ginger slices, salt, white pepper, and turmeric to a gentle simmer in a medium saucepan over medium heat for 5 minutes. Remove and discard ginger.",
                        "Step 2: Thicken the base. Stir the cornstarch slurry to recombine and drizzle it into the simmering broth while stirring continuously. Simmer 1 minute until lightly glossy and thick enough to suspend egg ribbons.",
                        "Step 3: Create the swirl. Lower heat to very gentle (barely bubbling). Stir the broth in one slow circular motion to form a whirlpool.",
                        "Step 4: Ribbon the eggs. Slowly drizzle the beaten eggs in a thin, steady stream into the swirling broth, stopping briefly to allow silky ribbons to set into wide feathery petals.",
                        "Step 5: Finish and serve. Turn off the heat immediately so the eggs stay tender. Swirl in toasted sesame oil, ladle into warmed bowls, and top generously with sliced scallions."
                      ],
                      "classifications": {
                        "mealType": [
                          "lunch",
                          "starter",
                          "soup"
                        ],
                        "cookingMethods": [
                          "simmering"
                        ]
                      },
                      "allergens": [
                        "egg",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2889,
                        "Water": 0.2222,
                        "Earth": 0.3278,
                        "Air": 0.1611
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 137,
                        "proteinG": 10,
                        "carbsG": 12,
                        "fatG": 6,
                        "fiberG": 0
                      },
                      "alchemicalProperties": {
                        "Spirit": 3.51,
                        "Essence": 3.33,
                        "Matter": 3.82,
                        "Substance": 3.78
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0915,
                        "entropy": 0.4506,
                        "reactivity": 2.2004,
                        "gregsEnergy": -0.9,
                        "kalchm": 0.1768,
                        "monica": -0.236
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "chicken broth",
                          "substituteOptions": [
                            "vegetable broth"
                          ]
                        },
                        {
                          "originalIngredient": "cornstarch",
                          "substituteOptions": [
                            "potato starch"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-lunch-all-crispy-pork-egg-rolls",
                      "name": "Crispy Pork Egg Rolls",
                      "description": "Blistered, golden takeout-style egg rolls tightly packed with seasoned pork, tender-crisp cabbage, carrots, ginger, and scallions, fried crisp for shattering crunch.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 30,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 8,
                          "unit": "oz",
                          "name": "ground pork",
                          "notes": "Seasoned savory core."
                        },
                        {
                          "amount": 3,
                          "unit": "cups",
                          "name": "cabbage",
                          "notes": "Green cabbage, finely shredded."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "carrots",
                          "notes": "Finely julienned or coarsely grated."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Thinly sliced."
                        },
                        {
                          "amount": 2,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Grated."
                        },
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "wonton wrappers",
                          "notes": "Large thick egg-roll wrappers if available; keep under a damp towel."
                        },
                        {
                          "amount": 1,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Beaten with 1 tbsp water for sealing edges."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Seasons the filling."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Deepens savory flavor."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Toasted."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "vegetable oil",
                          "notes": "For frying (1-inch depth in heavy skillet)."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "white pepper",
                          "notes": "Traditional seasoning note."
                        }
                      ],
                      "instructions": [
                        "Step 1: Cook the filling. Warm 1 tbsp oil in a wok over medium-high heat. Brown ground pork with garlic and ginger 3 minutes until cooked through.",
                        "Step 2: Wilt vegetables cleanly. Add cabbage and carrots; stir-fry 3 minutes until just softened and dry. Stir in soy sauce, oyster sauce, white pepper, sesame oil, and scallions. Transfer to a colander to drain and cool completely.",
                        "Step 3: Roll tightly. Place a wrapper diamond-wise on the board. Mound 2 to 3 tbsp cooled filling across the lower third. Fold bottom corner up over filling, tuck side corners firmly inward, brush top corner with egg wash, and roll tightly to seal.",
                        "Step 4: Fry until blistered. Heat oil to 350°F (175°C). Fry rolls seam-side down in small batches for 3 to 4 minutes, turning occasionally, until deeply golden and blistered. Drain on a wire rack.",
                        "Step 5: Slice diagonally in half and serve hot with sweet-and-sour or hot mustard dipping sauce."
                      ],
                      "classifications": {
                        "mealType": [
                          "lunch",
                          "appetizer",
                          "snack"
                        ],
                        "cookingMethods": [
                          "deep-frying",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "wheat",
                        "soy",
                        "egg",
                        "shellfish",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.3192,
                        "Water": 0.2423,
                        "Earth": 0.2846,
                        "Air": 0.1539
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 603,
                        "proteinG": 28,
                        "carbsG": 62,
                        "fatG": 27,
                        "fiberG": 8
                      },
                      "alchemicalProperties": {
                        "Spirit": 5.08,
                        "Essence": 5.04,
                        "Matter": 4.98,
                        "Substance": 4.77
                      },
                      "thermodynamicProperties": {
                        "heat": 0.1082,
                        "entropy": 0.4377,
                        "reactivity": 2.6752,
                        "gregsEnergy": -1.0626,
                        "kalchm": 2.614,
                        "monica": 0.4134
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "ground pork",
                          "substituteOptions": [
                            "chopped shrimp",
                            "ground chicken"
                          ]
                        },
                        {
                          "originalIngredient": "cabbage",
                          "substituteOptions": [
                            "napa cabbage"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-lunch-all-crab-rangoon",
                      "name": "Crab Rangoon",
                      "description": "Crisp golden wonton purses stuffed with velvety whipped cream cheese, sweet lump crab meat, scallions, garlic, and a touch of Worcestershire sauce, served with tangy sweet-and-sour dipping sauce.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 25,
                        "cookTimeMinutes": 12,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 8,
                          "unit": "oz",
                          "name": "cream cheese",
                          "notes": "Softened to room temperature for smooth mixing."
                        },
                        {
                          "amount": 6,
                          "unit": "oz",
                          "name": "crab",
                          "notes": "Sweet lump crab meat, picked free of shells and patted dry."
                        },
                        {
                          "amount": 8,
                          "unit": "oz",
                          "name": "wonton wrappers",
                          "notes": "About 24 to 28 square wrappers."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 1,
                          "unit": "clove",
                          "name": "garlic",
                          "notes": "Very finely grated."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "worcestershire sauce",
                          "notes": "Classic savory tang."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "soy sauce",
                          "notes": "Umami balance."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "granulated sugar",
                          "notes": "Rounds out the filling."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "white pepper",
                          "notes": "Subtle peppery warmth."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "vegetable oil",
                          "notes": "For frying crisp golden wontons."
                        }
                      ],
                      "instructions": [
                        "Step 1: Make the filling. Beat softened cream cheese with garlic, Worcestershire sauce, soy sauce, sugar, and white pepper until fluffy. Gently fold in lump crab meat and minced scallions.",
                        "Step 2: Fold the purses. Place 1 rounded tsp filling in the center of each square wonton wrapper. Brush edges lightly with water, draw all four corners up together above the filling, and pinch tightly along the seams to push out air pockets (air causes bursting).",
                        "Step 3: Heat oil. Warm vegetable oil in a deep pan to 350°F (175°C).",
                        "Step 4: Fry until golden. Fry purses in uncrowded batches for 2 to 3 minutes, turning gently, until crisp and evenly amber. Drain on a wire rack.",
                        "Step 5: Cool 2 minutes (filling is molten hot) and serve alongside sweet chili or sweet-and-sour sauce."
                      ],
                      "classifications": {
                        "mealType": [
                          "lunch",
                          "appetizer",
                          "snack"
                        ],
                        "cookingMethods": [
                          "deep-frying"
                        ]
                      },
                      "allergens": [
                        "shellfish",
                        "dairy",
                        "wheat",
                        "soy"
                      ],
                      "elementalProperties": {
                        "Fire": 0.27,
                        "Water": 0.25,
                        "Earth": 0.31,
                        "Air": 0.17
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 446,
                        "proteinG": 14,
                        "carbsG": 38,
                        "fatG": 17,
                        "fiberG": 3
                      },
                      "alchemicalProperties": {
                        "Spirit": 3.32,
                        "Essence": 3.54,
                        "Matter": 3.22,
                        "Substance": 3.2
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0971,
                        "entropy": 0.3987,
                        "reactivity": 2.7252,
                        "gregsEnergy": -0.9895,
                        "kalchm": 2.6416,
                        "monica": 0.3738
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "crab",
                          "substituteOptions": [
                            "finely chopped cooked shrimp"
                          ]
                        },
                        {
                          "originalIngredient": "worcestershire sauce",
                          "substituteOptions": [
                            "additional soy sauce plus 1/2 tsp rice vinegar"
                          ]
                        }
                      ]
                    }
        ],
      spring: [],
      summer: [],
      autumn: [],
      winter: [],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Kung Pao Shrimp",
          "description": "A fiery masterpiece of tender shrimp enveloped in a colorful blend of spices and peanuts, Kung Pao Shrimp exhibits an intricate balance of fire and finesse. A dish where flavor undergoes a transformative dance, releasing an avalanche of taste with every bite.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 500,
                              "unit": "grams",
                              "name": "shrimp",
                              "notes": "peeled and deveined"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "Shaoxing wine"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "cornstarch"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 3,
                              "unit": "drops",
                              "name": "sesame oil"
                    },
                    {
                              "amount": 8,
                              "unit": "pieces",
                              "name": "dried red chilies",
                              "notes": "cut into sections"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "Sichuan peppercorns"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "black vinegar"
                    },
                    {
                              "amount": 2,
                              "unit": "teaspoons",
                              "name": "sugar"
                    },
                    {
                              "amount": 1,
                              "unit": "unit",
                              "name": "green bell pepper",
                              "notes": "cut into chunks"
                    },
                    {
                              "amount": 1,
                              "unit": "unit",
                              "name": "red bell pepper",
                              "notes": "cut into chunks"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "roasted peanuts"
                    }
          ],
          "instructions": [
                    "Step 1: Marinate the shrimp with soy sauce, Shaoxing wine, and cornstarch for 10 minutes.",
                    "Step 2: Heat vegetable oil in a wok over medium-high heat. Add sesame oil, dried chilies, and Sichuan peppercorns. Stir-fry for 1 minute.",
                    "Step 3: Add minced garlic and bell peppers to the wok. Stir-fry until fragrant.",
                    "Step 4: Incorporate the marinated shrimp into the wok. Stir-fry until the shrimp turn pink.",
                    "Step 5: Add the black vinegar and sugar. Stir until the sauce thickens and coats the shrimp.",
                    "Step 6: Toss in roasted peanuts, mix evenly, and serve hot."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "stir-frying"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.3,
                    "Water": 0.2,
                    "Earth": 0.3,
                    "Air": 0.2
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mars",
                              "Mercury"
                    ],
                    "signs": [
                              "Aries",
                              "Gemini"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 300,
                    "proteinG": 30,
                    "carbsG": 15,
                    "fatG": 15,
                    "fiberG": 3,
                    "sodiumMg": 800,
                    "sugarG": 4,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.6,
                    "Essence": 0.8,
                    "Matter": 1.2,
                    "Substance": 0.9
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.25,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.9,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "peanuts",
                              "substitute": "cashews",
                              "notes": "for a different nutty flavor"
                    }
          ]
},
        {
          "name": "Authentic Hot and Sour Soup",
          "description": "This soup thrives on the dynamic interplay between heat and tang. With its tantalizingly bold profile, Hot and Sour Soup invigorates the senses and embraces both shadowy depths and bright acidity.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 8,
                              "unit": "cups",
                              "name": "chicken stock"
                    },
                    {
                              "amount": 200,
                              "unit": "grams",
                              "name": "pork tenderloin",
                              "notes": "sliced thin"
                    },
                    {
                              "amount": 200,
                              "unit": "grams",
                              "name": "firm tofu",
                              "notes": "cut into strips"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "bamboo shoots",
                              "notes": "julienned"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "shiitake mushrooms",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "white pepper"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "rice vinegar"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "cornstarch",
                              "notes": "dissolved in 1/4 cup water"
                    },
                    {
                              "amount": 1,
                              "unit": "egg",
                              "notes": "beaten"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "chili paste",
                              "notes": "adjust to taste"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "sesame oil"
                    },
                    {
                              "amount": 2,
                              "unit": "sprigs",
                              "name": "scallions",
                              "notes": "sliced for garnish"
                    }
          ],
          "instructions": [
                    "Step 1: Heat chicken stock in a pot and bring it to a gentle simmer.",
                    "Step 2: Add pork slices and tofu. Simmer until the pork is cooked through.",
                    "Step 3: Incorporate bamboo shoots and mushrooms, cooking for 5 minutes.",
                    "Step 4: Add white pepper, rice vinegar, soy sauce, and chili paste.",
                    "Step 5: Stir in the cornstarch slurry to thicken the soup.",
                    "Step 6: Drizzle in the beaten egg while stirring the soup to create silky strands.",
                    "Step 7: Finish with sesame oil and garnish with sliced scallions."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "simmering"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.4,
                    "Water": 0.4,
                    "Earth": 0.1,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mars",
                              "Jupiter"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 250,
                    "proteinG": 18,
                    "carbsG": 10,
                    "fatG": 15,
                    "fiberG": 2,
                    "sodiumMg": 1100,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.7,
                    "Essence": 0.9,
                    "Matter": 0.6,
                    "Substance": 0.8
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.3,
                    "reactivity": 2.5,
                    "gregsEnergy": -0.5,
                    "kalchm": 1.0,
                    "monica": 0.3
          },
          "substitutions": [
                    {
                              "ingredient": "pork tenderloin",
                              "substitute": "chicken breast",
                              "notes": "for a lighter option"
                    }
          ]
},
        {
          "name": "Authentic Black Pepper Beef",
          "description": "Savory, spicy, and succulent, this dish harmonizes tender beef with the alchemical prowess of black pepper, unveiling layers of umami and heat that transmute into a gastronomical wonder.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 25,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 400,
                              "unit": "grams",
                              "name": "beef sirloin",
                              "notes": "sliced thin"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "oyster sauce"
                    },
                    {
                              "amount": 2,
                              "unit": "teaspoons",
                              "name": "cornstarch"
                    },
                    {
                              "amount": 2,
                              "unit": "teaspoons",
                              "name": "black pepper",
                              "notes": "freshly cracked"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 1,
                              "unit": "unit",
                              "name": "onion",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "unit",
                              "name": "green bell pepper",
                              "notes": "sliced"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 2,
                              "unit": "teaspoons",
                              "name": "sugar"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "sesame oil"
                    }
          ],
          "instructions": [
                    "Step 1: Marinate beef slices with soy sauce, oyster sauce, and cornstarch for 15 minutes.",
                    "Step 2: Heat a wok and add vegetable oil. Stir-fry the onion, bell pepper, and garlic until fragrant.",
                    "Step 3: Add marinated beef and spread evenly in the wok, allowing it to sear properly.",
                    "Step 4: Stir everything up until the beef is cooked to medium.",
                    "Step 5: Sprinkle freshly cracked black pepper and sugar. Toss well.",
                    "Step 6: Drizzle sesame oil before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "stir-frying"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.4,
                    "Water": 0.3,
                    "Earth": 0.2,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mars",
                              "Saturn"
                    ],
                    "signs": [
                              "Capricorn",
                              "Leo"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 320,
                    "proteinG": 25,
                    "carbsG": 10,
                    "fatG": 20,
                    "fiberG": 2,
                    "sodiumMg": 600,
                    "sugarG": 2,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 1.1,
                    "Essence": 0.7,
                    "Matter": 1.0,
                    "Substance": 0.5
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.4,
                    "reactivity": 1.8,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.75,
                    "monica": 0.65
          },
          "substitutions": [
                    {
                              "ingredient": "beef sirloin",
                              "substitute": "chicken breast",
                              "notes": "to lighten the dish"
                    }
          ]
},
        {
          "name": "Authentic Yu Xiang Eggplant",
          "description": "Yu Xiang Eggplant is a testimony to the arts of flavor layering with its beautiful play of umami, pungency, and sweetness. Crafted meticulously, it binds the senses with its aroma and quenches the soul with every bite.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 25,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "units",
                              "name": "eggplants",
                              "notes": "cut into strips"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "ginger",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "Doubanjiang",
                              "notes": "broad bean chili paste"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "black vinegar"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "sugar"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "water"
                    },
                    {
                              "amount": 2,
                              "unit": "stems",
                              "name": "scallions",
                              "notes": "chopped for garnish"
                    }
          ],
          "instructions": [
                    "Step 1: Heat vegetable oil in a wok. Fry eggplant strips until golden and soft. Drain and set aside.",
                    "Step 2: In the same wok, saut\u00e9 garlic and ginger until aromatic.",
                    "Step 3: Add Doubanjiang, stir-frying briefly until the oil turns red.",
                    "Step 4: Return eggplant to the wok. Combine with soy sauce, black vinegar, sugar, and water. Toss thoroughly to coat.",
                    "Step 5: Cook until the eggplant absorbs the sauce.",
                    "Step 6: Garnish with scallions before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "stir-frying"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.35,
                    "Water": 0.3,
                    "Earth": 0.2,
                    "Air": 0.15
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Venus",
                              "Moon"
                    ],
                    "signs": [
                              "Pisces",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 180,
                    "proteinG": 3,
                    "carbsG": 20,
                    "fatG": 10,
                    "fiberG": 5,
                    "sodiumMg": 800,
                    "sugarG": 8,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.75,
                    "Essence": 0.6,
                    "Matter": 0.9,
                    "Substance": 0.7
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.35,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": [
                    {
                              "ingredient": "eggplants",
                              "substitute": "zucchini",
                              "notes": "for a milder flavor"
                    }
          ]
},
        {
          "name": "Authentic Braised Pork Belly (Hong Shao Rou)",
          "description": "Hong Shao Rou is a rich and savory alchemical transformation of pork belly, where slow-braising cultivates a deep symphony of caramelized notes that harmonize exquisitely with hints of anise and the earthiness of soy.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 120,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kg",
                              "name": "pork belly",
                              "notes": "cut into square chunks"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 4,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "water"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "sugar"
                    },
                    {
                              "amount": 3,
                              "unit": "slices",
                              "name": "ginger"
                    },
                    {
                              "amount": 2,
                              "unit": "scallions",
                              "notes": "tied in a knot"
                    },
                    {
                              "amount": 2,
                              "unit": "star",
                              "name": "anise"
                    },
                    {
                              "amount": 1,
                              "unit": "cinnamon stick"
                    }
          ],
          "instructions": [
                    "Step 1: Blanch the pork belly chunks in boiling water for 5 minutes. Drain and set aside.",
                    "Step 2: Heat a wok and add vegetable oil and sugar. Cook until the sugar caramelizes.",
                    "Step 3: Add ginger, scallions, star anise, and cinnamon. Stir until fragrant.",
                    "Step 4: Incorporate pork and stir-fry until evenly colored.",
                    "Step 5: Add soy sauce and water, ensuring the pork is mostly covered.",
                    "Step 6: Cover and simmer on low heat for 90-120 minutes, or until the pork is tender and sauce has thickened.",
                    "Step 7: Serve hot with rice."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "braising"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.25,
                    "Water": 0.3,
                    "Earth": 0.35,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Venus"
                    ],
                    "signs": [
                              "Taurus",
                              "Virgo"
                    ],
                    "lunarPhases": [
                              "Third Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 600,
                    "proteinG": 15,
                    "carbsG": 20,
                    "fatG": 50,
                    "fiberG": 0,
                    "sodiumMg": 900,
                    "sugarG": 10,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Calcium",
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.9,
                    "Essence": 0.7,
                    "Matter": 1.3,
                    "Substance": 1.1
          },
          "thermodynamicProperties": {
                    "heat": 0.1,
                    "entropy": 0.4,
                    "reactivity": 0.8,
                    "gregsEnergy": -0.7,
                    "kalchm": 0.9,
                    "monica": 0.2
          },
          "substitutions": [
                    {
                              "ingredient": "pork belly",
                              "substitute": "beef brisket",
                              "notes": "for a different texture"
                    }
          ]
},
        {
          "name": "Authentic Red-Cooked Chicken (Hong Shao Ji)",
          "description": "Infusing tender chicken with the potent alchemy of red-cooking, this dish transforms simple ingredients into a luxurious, complex medley that tantalizes with its umami richness and gentle aromatic warmth.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 60,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kg",
                              "name": "chicken",
                              "notes": "cut into pieces"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 4,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "water"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "Shaoxing wine"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "sugar"
                    },
                    {
                              "amount": 3,
                              "unit": "slices",
                              "name": "ginger"
                    },
                    {
                              "amount": 2,
                              "unit": "star",
                              "name": "anise"
                    },
                    {
                              "amount": 1,
                              "unit": "cinnamon stick"
                    },
                    {
                              "amount": 2,
                              "unit": "scallions",
                              "notes": "tied in a knot"
                    }
          ],
          "instructions": [
                    "Step 1: Heat oil in a large pot. Add sugar, stirring until it caramelizes.",
                    "Step 2: Add ginger, star anise, cinnamon, and scallions. Stir fragrant.",
                    "Step 3: Add chicken pieces into the pot, stirring until browned.",
                    "Step 4: Add soy sauce, Shaoxing wine, and water, bringing to a boil.",
                    "Step 5: Reduce heat and simmer for 60 minutes, or until the chicken is tender and flavorful.",
                    "Step 6: Serve with steamed rice."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "braising"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.3,
                    "Water": 0.3,
                    "Earth": 0.3,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Mars"
                    ],
                    "signs": [
                              "Cancer",
                              "Leo"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 400,
                    "proteinG": 25,
                    "carbsG": 15,
                    "fatG": 25,
                    "fiberG": 0,
                    "sodiumMg": 1000,
                    "sugarG": 9,
                    "vitamins": [
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 1.0,
                    "Essence": 0.7,
                    "Matter": 0.8,
                    "Substance": 0.9
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.3,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.7,
                    "monica": 0.3
          },
          "substitutions": [
                    {
                              "ingredient": "chicken",
                              "substitute": "pork shoulder",
                              "notes": "for a different protein texture"
                    }
          ]
},
        {
          "name": "Authentic Chinese Lamb Skewers (Yang Rou Chuan)",
          "description": "Roasting lamb with a fiery blend of cumin, chili, and coriander, Yang Rou Chuan proclaims rustic flavors that bind Earth and Fire, producing succulent morsels that resonate with primal energy.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 4,
                    "spiceLevel": "High",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 600,
                              "unit": "grams",
                              "name": "lamb",
                              "notes": "cut into 1-inch cubes"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "cumin seeds",
                              "notes": "ground"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "coriander seeds",
                              "notes": "ground"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "chili powder"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "salt"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "soy sauce"
                    }
          ],
          "instructions": [
                    "Step 1: Marinate lamb cubes with ground cumin, coriander, chili powder, salt, vegetable oil, and soy sauce for at least 1 hour.",
                    "Step 2: Thread marinated lamb onto skewers.",
                    "Step 3: Grill over high heat, turning occasionally, until cooked through and slightly charred.",
                    "Step 4: Serve hot."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "grilling",
                              "roasting"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.4,
                    "Water": 0.2,
                    "Earth": 0.3,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mars",
                              "Jupiter"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Aries"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 500,
                    "proteinG": 35,
                    "carbsG": 5,
                    "fatG": 35,
                    "fiberG": 2,
                    "sodiumMg": 900,
                    "sugarG": 0,
                    "vitamins": [
                              "Vitamin B6"
                    ],
                    "minerals": [
                              "Zinc",
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 1.2,
                    "Essence": 0.8,
                    "Matter": 1.0,
                    "Substance": 0.6
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.27,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.8,
                    "kalchm": 1.2,
                    "monica": 0.7
          },
          "substitutions": [
                    {
                              "ingredient": "lamb",
                              "substitute": "beef",
                              "notes": "for a widely-accepted alternative"
                    }
          ]
},
        {
          "name": "Authentic Steamed Fish with Ginger and Scallions",
          "description": "Harnessing the gentle dance of steam to preserve its purity, this dish embodies simplicity and reverence for natural flavors. Each filament of fish, infused with the warmth of ginger and scallions, endows a delicate aroma to this act of alchemical balance.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "unit",
                              "name": "whole white fish",
                              "notes": "cleaned and scaled"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 2,
                              "unit": "slices",
                              "name": "ginger"
                    },
                    {
                              "amount": 2,
                              "unit": "stalks",
                              "name": "scallions",
                              "notes": "cut into strips"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    }
          ],
          "instructions": [
                    "Step 1: Prepare the fish by making three diagonal cuts on each side.",
                    "Step 2: Insert ginger slices into the slits.",
                    "Step 3: Place fish on a heatproof dish and drizzle with soy sauce.",
                    "Step 4: Steam fish over boiling water for 15-20 minutes until cooked.",
                    "Step 5: Heat vegetable oil until smoking hot and pour over cooked fish.",
                    "Step 6: Garnish with scallion strips before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "steaming"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.3,
                    "Earth": 0.1,
                    "Air": 0.4
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Moon",
                              "Mercury"
                    ],
                    "signs": [
                              "Cancer",
                              "Pisces"
                    ],
                    "lunarPhases": [
                              "Waxing Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 280,
                    "proteinG": 28,
                    "carbsG": 3,
                    "fatG": 18,
                    "fiberG": 0,
                    "sodiumMg": 400,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Selenium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.5,
                    "Essence": 0.6,
                    "Matter": 0.7,
                    "Substance": 1.2
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.2,
                    "reactivity": 1.3,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.4,
                    "monica": 0.2
          },
          "substitutions": [
                    {
                              "ingredient": "whole white fish",
                              "substitute": "fillet of salmon",
                              "notes": "for ease of preparation"
                    }
          ]
},
        {
          "name": "Authentic Chinese Egg Foo Young",
          "description": "Egg Foo Young represents a golden melding of fluffy eggs and ingredients, achieved through delicate frying, that creates a light yet deeply satisfying and multigrained texture enveloped in earthy, aromatic flavors.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 6,
                              "unit": "units",
                              "name": "eggs"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "bean sprouts"
                    },
                    {
                              "amount": 50,
                              "unit": "grams",
                              "name": "green peas"
                    },
                    {
                              "amount": 50,
                              "unit": "grams",
                              "name": "carrots",
                              "notes": "shredded"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "pork",
                              "notes": "cooked and shredded"
                    },
                    {
                              "amount": 4,
                              "unit": "tablespoons",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 2,
                              "unit": "teaspoons",
                              "name": "cornstarch",
                              "notes": "dissolved in 1/4 cup water"
                    }
          ],
          "instructions": [
                    "Step 1: Beat eggs in a bowl. Add bean sprouts, peas, carrots, and cooked pork. Mix well.",
                    "Step 2: Heat oil in a frying pan on medium heat.",
                    "Step 3: Pour egg mixture into the pan, allowing it to spread evenly. Cook until bottom is set.",
                    "Step 4: Carefully flip and cook until the omelet is golden on both sides.",
                    "Step 5: In a separate pan, stir soy sauce and cornstarch slurry until thickened to make sauce.",
                    "Step 6: Serve omelets with sauce drizzled over the top."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "frying"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.4,
                    "Water": 0.3,
                    "Earth": 0.2,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Sun",
                              "Mercury"
                    ],
                    "signs": [
                              "Leo",
                              "Virgo"
                    ],
                    "lunarPhases": [
                              "Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 300,
                    "proteinG": 20,
                    "carbsG": 10,
                    "fatG": 22,
                    "fiberG": 2,
                    "sodiumMg": 600,
                    "sugarG": 3,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.65,
                    "Essence": 0.7,
                    "Matter": 0.5,
                    "Substance": 0.9
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.19,
                    "reactivity": 1.6,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.7,
                    "monica": 0.3
          },
          "substitutions": [
                    {
                              "ingredient": "pork",
                              "substitute": "chicken",
                              "notes": "for a leaner option"
                    }
          ]
},
        {
          "name": "Authentic Tea Eggs (Cha Ye Dan)",
          "description": "Infusing the earthy, umami notes of tea and spices into the soul of each egg, Cha Ye Dan exemplifies the graceful art of transformation, where textured contrasts meet the deep and tempered tones of flavor.",
          "details": {
                    "cuisine": "Chinese",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 8,
                              "unit": "units",
                              "name": "eggs"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "soy sauce"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "black tea leaves"
                    },
                    {
                              "amount": 1,
                              "unit": "stick",
                              "name": "cinnamon"
                    },
                    {
                              "amount": 1,
                              "unit": "star",
                              "name": "anise"
                    },
                    {
                              "amount": 1,
                              "unit": "slice",
                              "name": "ginger"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "sugar"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "salt"
                    }
          ],
          "instructions": [
                    "Step 1: Place eggs in a pot of water and bring to a boil. Simmer for 7 minutes.",
                    "Step 2: Remove eggs, lightly crack shells with a spoon but keep shells intact.",
                    "Step 3: Return eggs to the pot. Add soy sauce, tea leaves, cinnamon, star anise, ginger, sugar, and salt.",
                    "Step 4: Simmer for another 30 minutes, ensuring eggs are submerged.",
                    "Step 5: Allow eggs to steep in the liquid for several hours or overnight for a deeper flavor.",
                    "Step 6: Peel and serve."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "steeping"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.3,
                    "Earth": 0.4,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mercury",
                              "Moon"
                    ],
                    "signs": [
                              "Gemini",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 150,
                    "proteinG": 12,
                    "carbsG": 1,
                    "fatG": 10,
                    "fiberG": 0,
                    "sodiumMg": 200,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.6,
                    "Essence": 0.5,
                    "Matter": 0.8,
                    "Substance": 0.7
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.25,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.5,
                    "monica": 0.3
          },
          "substitutions": [
                    {
                              "ingredient": "black tea leaves",
                              "substitute": "green tea leaves",
                              "notes": "for a lighter flavor"
                    }
          ]
},
        {
          "name": "Authentic Peking Duck",
          "description": "A world-renowned dish from Beijing featuring duck with thin, crisp skin, served with pancakes, scallions, and hoisin sauce.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 60,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "duck",
              "notes": "Air-dried overnight"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "maltose syrup",
              "notes": "For glazing the skin"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "Mixed into the glaze"
            },
            {
              "amount": 10,
              "unit": "whole",
              "name": "Mandarin pancakes",
              "notes": "For serving"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "scallions",
              "notes": "Cut into thin strips"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "cucumber",
              "notes": "Cut into thin strips"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "sweet bean sauce or hoisin",
              "notes": "For serving"
            }
          ],
          "instructions": [
            "Step 1: Clean the duck and pour boiling water over the skin to tighten it.",
            "Step 2: Mix maltose syrup with boiling water and soy sauce. Brush evenly over the duck.",
            "Step 3: Hang the duck in a cool, well-ventilated area for 24 hours to completely dry the skin.",
            "Step 4: Roast the duck at 400°F (200°C) until the skin is deep brown and crispy.",
            "Step 5: Carve the duck table-side, ensuring every piece has crisp skin.",
            "Step 6: Serve wrapped in Mandarin pancakes with scallions, cucumber, and sweet bean sauce."
          ],
          "classifications": {
            "mealType": [
              "dinner"
            ],
            "cookingMethods": [
              "roasting",
              "glazing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.3,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Sun",
              "Venus"
            ],
            "signs": [
              "Leo",
              "Libra"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 750,
            "proteinG": 35,
            "carbsG": 45,
            "fatG": 48,
            "fiberG": 2,
            "sodiumMg": 900,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Iron"
            ],
            "minerals": [
              "Zinc",
              "Phosphorus"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 5,
            "Essence": 6,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.3,
            "reactivity": 1.5,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.6
          },
          "substitutions": []
        },
        {
          "name": "Authentic Mapo Tofu",
          "description": "A famously fiery and numbing Sichuan dish made of soft silken tofu set in a spicy, brilliant red, minced meat and chili bean sauce.",
          "details": {
            "cuisine": "Chinese (Sichuan)",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "Fiery",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "silken tofu",
              "notes": "Cut into cubes"
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "ground pork or beef",
              "notes": "Finely minced"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "doubanjiang (spicy broad bean paste)",
              "notes": "Essential for the red oil base"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "douchi (fermented black beans)",
              "notes": "Chopped"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Sichuan peppercorns",
              "notes": "Ground, for the 'ma' (numbing) flavor"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "chili oil",
              "notes": "For extra heat and color"
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger",
              "notes": "Minced"
            }
          ],
          "instructions": [
            "Step 1: Blanch the tofu cubes in salted boiling water for 2 minutes, then drain.",
            "Step 2: Heat a wok, add oil, and stir-fry the ground meat until crispy and browned.",
            "Step 3: Lower heat and add doubanjiang, frying until the oil turns bright red.",
            "Step 4: Add garlic, ginger, and douchi, stir-frying until fragrant.",
            "Step 5: Pour in 1 cup of water or broth and bring to a simmer. Gently slide in the tofu.",
            "Step 6: Thicken with a cornstarch slurry. Sprinkle heavily with ground Sichuan peppercorns before serving."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch"
            ],
            "cookingMethods": [
              "stir-frying",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.6,
            "Water": 0.2,
            "Earth": 0.1,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Pluto"
            ],
            "signs": [
              "Aries",
              "Scorpio"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 350,
            "proteinG": 22,
            "carbsG": 12,
            "fatG": 24,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 3,
            "vitamins": [
              "Vitamin C",
              "Vitamin K"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 6,
            "Essence": 5,
            "Matter": 4,
            "Substance": 3
          },
          "thermodynamicProperties": {
            "heat": 0.08,
            "entropy": 0.4,
            "reactivity": 2.2,
            "gregsEnergy": -0.6,
            "kalchm": 0.05,
            "monica": 0.8
          },
          "substitutions": []
        },
        {
          "name": "Authentic Char Siu (Chinese BBQ Pork)",
          "description": "A classic Cantonese roasted pork dish characterized by its sweet, savory, and sticky red glaze and tender, juicy interior.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 40,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 600,
              "unit": "g",
              "name": "pork shoulder or belly",
              "notes": "Cut into thick strips"
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "hoisin sauce",
              "notes": "Base of marinade"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "For saltiness"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "honey or maltose",
              "notes": "For sweetness and glaze"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For depth"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "five-spice powder",
              "notes": "Aromatic"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "red fermented tofu or food coloring",
              "notes": "For the iconic red hue"
            }
          ],
          "instructions": [
            "Step 1: Combine hoisin, soy sauce, honey, wine, five-spice, and coloring to make the marinade.",
            "Step 2: Marinate the pork strips for at least 4 hours, or overnight for best results.",
            "Step 3: Preheat oven to 400°F (200°C). Place pork on a wire rack over a roasting pan.",
            "Step 4: Roast for 20 minutes. Reserve the leftover marinade.",
            "Step 5: Simmer the leftover marinade until thick and syrupy.",
            "Step 6: Flip the pork, brush generously with the thickened glaze, and roast for another 15-20 minutes until caramelized."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch"
            ],
            "cookingMethods": [
              "roasting",
              "marinating"
            ]
          },
          "elementalProperties": {
            "Fire": 0.3,
            "Water": 0.1,
            "Earth": 0.5,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Sun"
            ],
            "signs": [
              "Taurus",
              "Leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 35,
            "carbsG": 20,
            "fatG": 25,
            "fiberG": 1,
            "sodiumMg": 800,
            "sugarG": 15,
            "vitamins": [
              "Vitamin B6",
              "Thiamin"
            ],
            "minerals": [
              "Zinc",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 6,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.3,
            "reactivity": 1.6,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Har Gow (Shrimp Dumplings)",
          "description": "The crown jewel of Cantonese dim sum. Delicate, translucent wrappers pleated elegantly around a crisp, sweet shrimp filling.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 300,
              "unit": "g",
              "name": "raw shrimp",
              "notes": "Peeled, deveined, and roughly chopped"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "bamboo shoots",
              "notes": "Finely diced"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "sesame oil",
              "notes": "For aroma"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "white pepper",
              "notes": "Finely ground"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "wheat starch",
              "notes": "Essential for the translucent wrapper"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "tapioca starch",
              "notes": "Adds chewiness to wrapper"
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "boiling water",
              "notes": "To gelatinize the dough"
            }
          ],
          "instructions": [
            "Step 1: Mix the chopped shrimp, bamboo shoots, sesame oil, white pepper, and salt. Stir vigorously in one direction until sticky.",
            "Step 2: Combine wheat starch and tapioca starch in a bowl. Pour in boiling water and stir rapidly.",
            "Step 3: Knead the dough until smooth, then divide into small balls and flatten them into circles.",
            "Step 4: Place a spoonful of shrimp filling in the center of a wrapper.",
            "Step 5: Fold the wrapper over and make 9-13 fine pleats along the edge to seal it.",
            "Step 6: Steam the dumplings in a bamboo steamer over high heat for 6-8 minutes until the wrappers turn translucent."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "lunch",
              "dim sum"
            ],
            "cookingMethods": [
              "steaming",
              "folding"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.5,
            "Earth": 0.2,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Neptune"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "Waxing Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 250,
            "proteinG": 18,
            "carbsG": 35,
            "fatG": 5,
            "fiberG": 2,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin B12",
              "Selenium"
            ],
            "minerals": [
              "Iodine",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 5,
            "Matter": 4,
            "Substance": 3
          },
          "thermodynamicProperties": {
            "heat": 0.02,
            "entropy": 0.2,
            "reactivity": 1.1,
            "gregsEnergy": -0.2,
            "kalchm": 0.01,
            "monica": 0.2
          },
          "substitutions": []
        },
        {
          "name": "Authentic Dan Dan Noodles",
          "description": "A classic Sichuan street food consisting of fresh noodles tossed in a fiercely spicy, savory, and nutty sauce, topped with crispy spiced pork.",
          "details": {
            "cuisine": "Chinese (Sichuan)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "Hot",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 400,
              "unit": "g",
              "name": "fresh wheat noodles",
              "notes": "Boiled"
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "ground pork",
              "notes": "For the topping"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Sui Mi Ya Cai (preserved mustard greens)",
              "notes": "Essential for authentic umami"
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "chili oil",
              "notes": "With chili flakes"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "sesame paste",
              "notes": "Or peanut butter"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "black vinegar",
              "notes": "Chinkiang preferred"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "Light and dark"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "Sichuan peppercorn powder",
              "notes": "For numbing heat"
            }
          ],
          "instructions": [
            "Step 1: Stir-fry the ground pork until crispy. Add the preserved mustard greens and a dash of soy sauce, cooking until fragrant. Set aside.",
            "Step 2: In serving bowls, whisk together chili oil, sesame paste, black vinegar, soy sauce, and Sichuan peppercorn powder to form the sauce base.",
            "Step 3: Boil the fresh noodles in a large pot of water until al dente.",
            "Step 4: Drain the noodles and immediately divide them into the bowls over the sauce base.",
            "Step 5: Top the noodles with the crispy pork mixture and blanched leafy greens.",
            "Step 6: Toss everything together vigorously right before eating."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food"
            ],
            "cookingMethods": [
              "boiling",
              "stir-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.5,
            "Water": 0.1,
            "Earth": 0.3,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Mercury"
            ],
            "signs": [
              "Aries",
              "Gemini"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 520,
            "proteinG": 22,
            "carbsG": 60,
            "fatG": 22,
            "fiberG": 4,
            "sodiumMg": 800,
            "sugarG": 5,
            "vitamins": [
              "Vitamin B6",
              "Iron"
            ],
            "minerals": [
              "Magnesium",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 5,
            "Essence": 4,
            "Matter": 5,
            "Substance": 4
          },
          "thermodynamicProperties": {
            "heat": 0.06,
            "entropy": 0.35,
            "reactivity": 1.9,
            "gregsEnergy": -0.5,
            "kalchm": 0.03,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Peking Duck",
          "description": "The imperial masterpiece of Chinese roasting. The skin is separated from the meat using compressed air, blanched to tighten pores, coated in a maltose-vinegar glaze, and air-dried for 24 hours. The resulting roast yields skin that shatters like glass, served with thin pancakes, hoisin, and scallions.",
          "details": {
            "cuisine": "Chinese (Beijing)",
            "prepTimeMinutes": 2880,
            "cookTimeMinutes": 75,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "duck (Long Island or Pekin)",
              "notes": "About 5-6 lbs. Head on if possible."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "maltose or honey",
              "notes": "For the glaze. Provides the glassy red lacquer."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "white vinegar",
              "notes": "For the glaze. Helps dry the skin."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "soy sauce",
              "notes": "For the glaze."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "five-spice powder",
              "notes": "Rubbed ONLY inside the cavity, never on the skin."
            },
            {
              "amount": 1,
              "unit": "pack",
              "name": "Peking duck pancakes (Spring pancakes)",
              "notes": "Paper-thin wheat wrappers."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "sweet bean sauce or hoisin sauce",
              "notes": "For serving."
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "scallions",
              "notes": "White and light green parts only, cut into fine julienne/brushes."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "cucumber",
              "notes": "Peeled, seeded, and cut into fine matchsticks."
            }
          ],
          "instructions": [
            "Step 1: Separate the skin. Use a bicycle pump or your fingers to gently separate the duck skin from the meat all over the body. Do not tear the skin. This ensures the fat renders out completely during roasting.",
            "Step 2: Scald. Boil a large pot of water. Hold the duck over the sink and pour the boiling water continuously over the entire bird for 1-2 minutes. The skin will instantly tighten, shrink, and change color.",
            "Step 3: The Glaze. In a bowl, dissolve the maltose, vinegar, and soy sauce in 1 cup of boiling water. Brush this hot glaze evenly over the entire duck. Wait 30 minutes, then brush again.",
            "Step 4: Air Dry (Crucial). Hang the duck in a cool, well-ventilated area (or prop it up in the fridge) for 24 to 48 hours. The skin must feel like dry parchment paper before roasting. If it is moist, it will not crisp.",
            "Step 5: Roast. Preheat oven to 400°F (200°C). Place the duck breast-side up on a rack over a roasting pan half-filled with water (to prevent fat smoking). Roast for 15 minutes.",
            "Step 6: Reduce heat. Reduce oven to 350°F (175°C). Roast for another 45-60 minutes until the skin is a deep, lacquered mahogany and the internal temp of the thigh is 165°F.",
            "Step 7: Carve and Serve. Let rest for 15 minutes. The carving is an art: the skin should be sliced off separately from the meat. Serve the crispy skin and meat with the warm pancakes, scallion brushes, cucumber, and sweet bean sauce."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration",
              "poultry"
            ],
            "cookingMethods": [
              "scalding",
              "air-drying",
              "glazing",
              "roasting"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.1,
            "Air": 0.4
          },
          "astrologicalAffinities": {
            "planets": [
              "Sun",
              "Jupiter"
            ],
            "signs": [
              "Leo",
              "Sagittarius"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 680,
            "proteinG": 35,
            "carbsG": 28,
            "fatG": 48,
            "fiberG": 2,
            "sodiumMg": 750,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Selenium"
            ]
          },

          alchemicalProperties: {"Spirit":2.64,"Essence":4.21,"Matter":3.59,"Substance":3.39},
          thermodynamicProperties: {"heat":0.0513,"entropy":0.2935,"reactivity":2.6818,"gregsEnergy":-0.7357,"kalchm":0.8935,"monica":1.7504},
          "substitutions": [
            {
              "originalIngredient": "whole duck",
              "substituteOptions": [
                "no substitute. Technique is specific to duck skin."
              ]
            }
          ]
        },
        {
          "name": "Authentic Kung Pao Chicken (Gong Bao Ji Ding)",
          "description": "A classic Sichuan stir-fry requiring intense wok hei and the precise balance of the 'lychee flavor' profile—sweet, sour, and fiercely spicy. It utilizes the 'ma la' combination of numbing Sichuan peppercorns and scorching dried chilies.",
          "details": {
            "cuisine": "Chinese (Sichuan)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "Fiery",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 400,
              "unit": "g",
              "name": "chicken thigh meat",
              "notes": "Cut into 1/2 inch cubes. Dark meat is essential for juiciness."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cornstarch",
              "notes": "For 'velveting' the chicken."
            },
            {
              "amount": 10,
              "unit": "whole",
              "name": "dried red chilies",
              "notes": "Sniped in half, seeds shaken out."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "Sichuan peppercorns",
              "notes": "Whole."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Sliced."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh ginger",
              "notes": "Sliced."
            },
            {
              "amount": 4,
              "unit": "stalks",
              "name": "scallions",
              "notes": "White parts only, cut into 1/2 inch rounds."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "roasted unsalted peanuts",
              "notes": "Added at the very end to retain crunch."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "black rice vinegar (Chinkiang)",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "sugar",
              "notes": "For the sauce."
            }
          ],
          "instructions": [
            "Step 1: Velvet the chicken. Mix the chicken cubes with light soy sauce, Shaoxing wine, and cornstarch. Let sit for 15 minutes.",
            "Step 2: Prepare the sauce. In a small bowl, mix the black vinegar, sugar, 1 tbsp light soy sauce, 1 tsp dark soy sauce, 1 tsp cornstarch, and 1 tbsp water. Stir until sugar dissolves.",
            "Step 3: Heat the wok. Heat a wok over high heat until smoking. Add 2 tbsp of peanut oil.",
            "Step 4: Sear the chicken. Add the chicken and stir-fry aggressively until just cooked and slightly browned. Remove from wok.",
            "Step 5: Bloom the spices. In the remaining oil, turn heat to medium-low. Add the dried chilies and Sichuan peppercorns. Fry for 15 seconds until the chilies darken but do not burn.",
            "Step 6: Aromatics. Add the ginger, garlic, and scallions. Stir-fry for 30 seconds until fragrant.",
            "Step 7: Combine and glaze. Return the chicken to the wok. Give the sauce mixture a stir and pour it in. Toss vigorously over high heat until the sauce thickens and glazes the chicken (about 30 seconds).",
            "Step 8: Finish. Turn off the heat. Stir in the roasted peanuts immediately before serving to maintain their crunch."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stir-fry"
            ],
            "cookingMethods": [
              "velveting",
              "stir-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.6,
            "Water": 0.1,
            "Earth": 0.2,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Sun"
            ],
            "signs": [
              "Aries",
              "Scorpio"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 25,
            "carbsG": 12,
            "fatG": 24,
            "fiberG": 3,
            "sodiumMg": 680,
            "sugarG": 6,
            "vitamins": [
              "Vitamin E",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":4.25,"Essence":4.76,"Matter":4.18,"Substance":4.29},
          thermodynamicProperties: {"heat":0.0992,"entropy":0.4315,"reactivity":3.1017,"gregsEnergy":-1.2391,"kalchm":3.8575,"monica":0.7162},
          "substitutions": [
            {
              "originalIngredient": "chicken thigh",
              "substituteOptions": [
                "extra firm tofu cubes (vegan)",
                "shrimp"
              ]
            },
            {
              "originalIngredient": "peanuts",
              "substituteOptions": [
                "cashews"
              ]
            }
          ]
        },
        {
          "name": "Authentic Xiaolongbao (Soup Dumplings)",
          "description": "An architectural marvel of Shanghainese dim sum. The secret is incorporating a rich, gelatinous pork aspic (made from boiled pork skin/bones) directly into the meat filling. Upon steaming, the aspic melts, creating a pocket of scalding, savory soup trapped within a delicate, un-yeasted wheat wrapper.",
          "details": {
            "cuisine": "Chinese (Shanghai)",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 200,
              "unit": "g",
              "name": "pork skin",
              "notes": "Boiled for hours to create the aspic."
            },
            {
              "amount": 300,
              "unit": "g",
              "name": "ground pork",
              "notes": "Must be relatively fatty."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "fresh ginger",
              "notes": "Finely minced."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "For the wrappers."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "warm water",
              "notes": "To hydrate the dough."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "Chinkiang black vinegar",
              "notes": "For the dipping sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh ginger",
              "notes": "Finely julienned, for the dipping sauce."
            }
          ],
          "instructions": [
            "Step 1: The Aspic. Boil the pork skin in water with ginger and scallion for 2-3 hours until the liquid reduces and becomes sticky. Strain and chill the liquid in the fridge until it sets into a firm, solid gelatin (aspic). Mince the solid aspic finely.",
            "Step 2: The Filling. Vigorously mix the ground pork with soy sauce, wine, ginger, salt, and pepper until it becomes a sticky paste. Gently fold the minced aspic into the meat mixture. Keep refrigerated.",
            "Step 3: The Dough. Mix the flour and warm water into a smooth, elastic dough. Rest for 30 minutes.",
            "Step 4: The Wrappers. Divide dough into small 10g pieces. Roll each out into a circle, making the edges thinner than the center.",
            "Step 5: Pleating. Place a spoonful of the cold meat/aspic filling in the center. Pleat the edges together tightly at the top (aiming for 18+ pleats) to seal completely. A leak ruins the dumpling.",
            "Step 6: Steam. Line a bamboo steamer with perforated parchment or cabbage leaves. Steam over boiling water for 6-8 minutes until the wrappers are slightly translucent and the interior feels liquid.",
            "Step 7: Serve immediately. To eat, place on a soup spoon, bite a tiny hole to let steam escape, slurp the soup, then dip in black vinegar and julienned ginger."
          ],
          "classifications": {
            "mealType": [
              "dim sum",
              "appetizer"
            ],
            "cookingMethods": [
              "boiling",
              "kneading",
              "pleating",
              "steaming"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.5,
            "Earth": 0.2,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Neptune"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 22,
            "carbsG": 35,
            "fatG": 20,
            "fiberG": 1,
            "sodiumMg": 650,
            "sugarG": 2,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.37,"Essence":4.04,"Matter":3.75,"Substance":3.48},
          thermodynamicProperties: {"heat":0.0767,"entropy":0.3263,"reactivity":2.5694,"gregsEnergy":-0.7616,"kalchm":1.5509,"monica":0.4266},
          "substitutions": [
            {
              "originalIngredient": "pork skin aspic",
              "substituteOptions": [
                "agar agar set vegetable broth (for vegan version, using mushroom filling)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Sweet and Sour Pork (Tang Cu Li Ji)",
          "description": "A classic dish defined by its contrasting textures and flavors. Lean pork is coated in a heavy wet starch batter and double-fried for maximum crispness, then rapidly tossed in a bright, glossy sauce balanced precisely between sugar and black vinegar, without the heavy use of ketchup found in Westernized versions.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 400,
              "unit": "g",
              "name": "pork tenderloin",
              "notes": "Cut into bite-sized chunks."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "sweet potato starch or cornstarch",
              "notes": "For the batter."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg white",
              "notes": "For the batter."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "sugar",
              "notes": "For the sauce."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "Chinkiang black vinegar",
              "notes": "Provides authentic complex sourness, not harsh white vinegar."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the marinade."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "bell peppers",
              "notes": "Cut into chunks."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "pineapple or lychee",
              "notes": "Optional, but common for fruitiness."
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "neutral oil",
              "notes": "For deep frying."
            }
          ],
          "instructions": [
            "Step 1: Marinate. Toss the pork with Shaoxing wine, a pinch of salt, and white pepper. Let sit 15 mins.",
            "Step 2: The Batter. Mix the starch and egg white with just enough water to create a thick, sticky batter. Coat the pork pieces completely.",
            "Step 3: The First Fry. Heat oil to 320°F (160°C). Fry the pork in batches until the coating is set and pale golden (about 4 mins). Remove and drain. This cooks the meat.",
            "Step 4: The Second Fry (Crucial). Increase oil heat to 390°F (200°C). Return all the pork to the wok. Fry for 1 minute until deeply golden and intensely crispy. Remove and drain.",
            "Step 5: The Sauce. Mix sugar, vinegar, soy sauce, and 1 tsp cornstarch with a splash of water.",
            "Step 6: Combine. Leave 1 tbsp oil in the wok. Quickly stir-fry the bell peppers. Pour in the sauce mixture; it will bubble and thicken instantly.",
            "Step 7: Glaze. Immediately toss the crispy pork into the thickened sauce. Toss rapidly to coat, then remove from heat immediately so the crust doesn't become soggy. Serve."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stir-fry"
            ],
            "cookingMethods": [
              "deep-frying",
              "stir-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.2,
            "Earth": 0.2,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Sun"
            ],
            "signs": [
              "Taurus",
              "Leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 26,
            "carbsG": 35,
            "fatG": 26,
            "fiberG": 2,
            "sodiumMg": 550,
            "sugarG": 18,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.95,"Essence":4.6,"Matter":4.19,"Substance":3.96},
          thermodynamicProperties: {"heat":0.0497,"entropy":0.2911,"reactivity":2.3757,"gregsEnergy":-0.6418,"kalchm":0.2889,"monica":0.7162},
          "substitutions": [
            {
              "originalIngredient": "pork tenderloin",
              "substituteOptions": [
                "chicken breast",
                "cauliflower florets (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Beef with Broccoli",
          "description": "A staple of Chinese-American cuisine relying on the 'velveting' technique (passing meat through oil or water after an alkaline marinade) to render tough cuts of beef incredibly tender, contrasting with the bright crunch of briefly blanched broccoli.",
          "details": {
            "cuisine": "Chinese-American",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 400,
              "unit": "g",
              "name": "flank steak",
              "notes": "Sliced thinly against the grain."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "For the velveting marinade. Tenderizes the meat fibers."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "cornstarch",
              "notes": "For the marinade, creates a protective coating."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Shaoxing wine",
              "notes": "For the marinade."
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "broccoli florets",
              "notes": "Cut into uniform bite-sized pieces."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "oyster sauce",
              "notes": "The primary flavor of the brown sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "light soy sauce",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "dark soy sauce",
              "notes": "For color."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh ginger",
              "notes": "Minced."
            }
          ],
          "instructions": [
            "Step 1: Velvet the beef. Toss the sliced beef with baking soda, cornstarch, Shaoxing wine, and a splash of water. Let marinate for 20-30 minutes.",
            "Step 2: Blanch broccoli. Bring a pot of water to a boil with a pinch of salt and a drop of oil. Blanch the broccoli for exactly 60 seconds. Drain and rinse under cold water to stop the cooking. It must remain bright green and crunchy.",
            "Step 3: Prepare the sauce. Whisk the oyster sauce, light soy, dark soy, 1 tsp cornstarch, and 1/3 cup of water or broth.",
            "Step 4: Sear the beef. Heat a wok with 2 tbsp oil over high heat. Add the beef. Spread it out and let it sear without moving for 30 seconds, then stir-fry until just browned. Remove beef from wok.",
            "Step 5: Aromatics. In the remaining oil, stir-fry the garlic and ginger for 15 seconds.",
            "Step 6: Combine. Return the beef and add the blanched broccoli to the wok. Give the sauce a stir and pour it over. Toss continuously over high heat for 1 minute until the sauce thickens into a glossy glaze coating the meat and vegetables. Serve immediately over rice."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stir-fry"
            ],
            "cookingMethods": [
              "velveting",
              "blanching",
              "stir-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.35,
            "Water": 0.2,
            "Earth": 0.35,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
              "Mars"
            ],
            "signs": [
              "Taurus",
              "Capricorn"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 26,
            "carbsG": 18,
            "fatG": 16,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 4,
            "vitamins": [
              "Vitamin C",
              "Vitamin K"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.98,"Essence":4.22,"Matter":3.74,"Substance":3.38},
          thermodynamicProperties: {"heat":0.111,"entropy":0.3783,"reactivity":2.7048,"gregsEnergy":-0.9122,"kalchm":12.476,"monica":0.6974},
          "substitutions": [
            {
              "originalIngredient": "flank steak",
              "substituteOptions": [
                "chicken breast",
                "seitan (vegan, omit oyster sauce for mushroom stir-fry sauce)"
              ]
            }
          ]
        },
            {
              "name": "Authentic Lion's Head Meatballs",
              "description": "Huaiyang's structural masterpiece. Massive, airy pork meatballs are gently braised in a clear broth with cabbage leaves, designed to resemble a lion's head and mane, achieving a 'melt-in-mouth' texture through high fat content and minimal binding.",
              "details": {
                "cuisine": "Chinese (Huaiyang)",
                "prepTimeMinutes": 30,
                "cookTimeMinutes": 90,
                "baseServingSize": 4,
                "spiceLevel": "None",
                "season": [
                  "winter"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "Pork belly",
                  "notes": "Hand-chopped into 3mm cubes."
                },
                {
                  "amount": 0.5,
                  "unit": "lb",
                  "name": "Napa cabbage",
                  "notes": "Large leaves."
                }
              ],
              "instructions": [
                "Step 1: Hand-chop pork to maintain texture.",
                "Step 2: Gently mix with water chestnuts and aromatics.",
                "Step 3: Form into 4 massive spheres.",
                "Step 4: Briefly sear, then cover with cabbage leaves.",
                "Step 5: Braise in clear stock for 1.5 hours."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "braising"
                ]
              },
              "elementalProperties": {
                "Fire": 0.15,
                "Water": 0.45,
                "Earth": 0.3,
                "Air": 0.1
              },
              "astrologicalAffinities": {
                "planets": [
                  "Moon"
                ],
                "signs": [
                  "cancer"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 580,
                "proteinG": 22,
                "carbsG": 8,
                "fatG": 52,
                "fiberG": 3,
                "sodiumMg": 750,
                "sugarG": 2,
                "vitamins": [
                  "Vitamin B12"
                ],
                "minerals": [
                  "Zinc"
                ]
              },

              alchemicalProperties: {"Spirit":0.55,"Essence":0.85,"Matter":1.1,"Substance":1.05},
              thermodynamicProperties: {"heat":0.0219,"entropy":0.1972,"reactivity":1.2054,"gregsEnergy":-0.2158,"kalchm":0.5363,"monica":0.0466},
              "substitutions": []
            },
            {
              "name": "Authentic Scallion Oil Noodles",
              "description": "The essence of Shanghai. A study in aromatic extraction where scallions are slowly fried in oil until charred and brittle, creating a deep, umami-rich base for perfectly chewy wheat noodles.",
              "details": {
                "cuisine": "Chinese (Shanghai)",
                "prepTimeMinutes": 5,
                "cookTimeMinutes": 15,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "portions",
                  "name": "Fresh wheat noodles",
                  "notes": "Thin."
                },
                {
                  "amount": 1,
                  "unit": "bunch",
                  "name": "Scallions",
                  "notes": "Whites and greens separated."
                }
              ],
              "instructions": [
                "Step 1: Fry scallion whites in oil until golden.",
                "Step 2: Add greens and fry until dark brown and brittle.",
                "Step 3: Remove scallions; stir soy sauce and sugar into oil.",
                "Step 4: Boil noodles until al dente.",
                "Step 5: Toss noodles in the aromatic oil; top with crispy scallions."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "breakfast"
                ],
                "cookingMethods": [
                  "infusing",
                  "boiling"
                ]
              },
              "elementalProperties": {
                "Fire": 0.3,
                "Water": 0.1,
                "Earth": 0.4,
                "Air": 0.2
              },
              "astrologicalAffinities": {
                "planets": [
                  "Mercury"
                ],
                "signs": [
                  "gemini"
                ],
                "lunarPhases": [
                  "New Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 450,
                "proteinG": 12,
                "carbsG": 65,
                "fatG": 24,
                "fiberG": 3,
                "sodiumMg": 950,
                "sugarG": 5,
                "vitamins": [
                  "Vitamin B6"
                ],
                "minerals": [
                  "Manganese"
                ]
              },

              alchemicalProperties: {"Spirit":0.52,"Essence":0.86,"Matter":0.55,"Substance":0.54},
              thermodynamicProperties: {"heat":0.0513,"entropy":0.1897,"reactivity":1.5973,"gregsEnergy":-0.2517,"kalchm":1.2114,"monica":-0.2053},
              "substitutions": []
            },
            {
              "name": "Authentic Biang Biang Noodles",
              "description": "The architectural giant of Shaanxi. Massive, belt-thick noodles are hand-pulled and 'biang-ed' against the counter, then topped with raw garlic and chili flakes which are violently flash-cooked by a pour of smoking hot oil.",
              "details": {
                "cuisine": "Chinese (Shaanxi)",
                "prepTimeMinutes": 45,
                "cookTimeMinutes": 5,
                "baseServingSize": 2,
                "spiceLevel": "High",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "High-gluten flour",
                  "notes": "For elasticity."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "Chili flakes",
                  "notes": "Coarse."
                }
              ],
              "instructions": [
                "Step 1: Knead a high-hydration dough until elastic.",
                "Step 2: Roll and pull into wide belts, slapping the counter.",
                "Step 3: Boil belts for 2 minutes.",
                "Step 4: Top with raw garlic, scallions, and chili flakes.",
                "Step 5: Pour 400°F oil directly onto the spices."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner"
                ],
                "cookingMethods": [
                  "pulling",
                  "boiling",
                  "flash-frying"
                ]
              },
              "elementalProperties": {
                "Fire": 0.5,
                "Water": 0.15,
                "Earth": 0.25,
                "Air": 0.1
              },
              "astrologicalAffinities": {
                "planets": [
                  "Mars",
                  "Jupiter"
                ],
                "signs": [
                  "aries",
                  "sagittarius"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 520,
                "proteinG": 14,
                "carbsG": 75,
                "fatG": 22,
                "fiberG": 4,
                "sodiumMg": 850,
                "sugarG": 2,
                "vitamins": [
                  "Niacin"
                ],
                "minerals": [
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":1.13,"Essence":0.8,"Matter":0.9,"Substance":0.83},
              thermodynamicProperties: {"heat":0.1663,"entropy":0.5047,"reactivity":2.184,"gregsEnergy":-0.936,"kalchm":1.2325,"monica":0.8564},
              "substitutions": []
            },
            {
              "name": "Authentic Squirrel-Shaped Mandarin Fish",
              "description": "A triumph of Suzhou knife work and temperature control. A whole fish is carved into deep diamonds that expand like fur when deep-fried, then drenched in a vibrant, high-viscosity sweet and sour sauce.",
              "details": {
                "cuisine": "Chinese (Jiangsu)",
                "prepTimeMinutes": 45,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "spring"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "whole",
                  "name": "Mandarin fish",
                  "notes": "Deboned but head/tail intact."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Tomato sauce/Vinegar",
                  "notes": "For the glaze."
                }
              ],
              "instructions": [
                "Step 1: Execute 45-degree diamond cuts on the fillets.",
                "Step 2: Dredge in starch, ensuring it enters all cuts.",
                "Step 3: Deep fry until the diamond cubes fan out.",
                "Step 4: Prepare a high-gloss sweet and sour sauce.",
                "Step 5: Pour sauce over the 'furry' fish while hot."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "celebration"
                ],
                "cookingMethods": [
                  "deep-frying",
                  "knife-work"
                ]
              },
              "elementalProperties": {
                "Fire": 0.4,
                "Water": 0.25,
                "Earth": 0.15,
                "Air": 0.2
              },
              "astrologicalAffinities": {
                "planets": [
                  "Venus"
                ],
                "signs": [
                  "libra"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 480,
                "proteinG": 32,
                "carbsG": 45,
                "fatG": 18,
                "fiberG": 1,
                "sodiumMg": 650,
                "sugarG": 32,
                "vitamins": [
                  "Vitamin C"
                ],
                "minerals": [
                  "Selenium"
                ]
              },

              alchemicalProperties: {"Spirit":0.7,"Essence":1.45,"Matter":0.57,"Substance":0.48},
              thermodynamicProperties: {"heat":0.0676,"entropy":0.1572,"reactivity":5.9518,"gregsEnergy":-0.8678,"kalchm":2.6164,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Dongpo Pork",
              "description": "The alchemical reduction of Hangzhou. Thick cubes of pork belly are slow-braised in a dark, aromatic matrix of Shaoxing wine and soy sauce until the fat becomes purely structural jelly and the meat can be eaten with a spoon.",
              "details": {
                "cuisine": "Chinese (Zhejiang)",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 180,
                "baseServingSize": 4,
                "spiceLevel": "None",
                "season": [
                  "winter"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "Pork belly",
                  "notes": "Skin-on."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "Shaoxing wine",
                  "notes": "High quality."
                }
              ],
              "instructions": [
                "Step 1: Blanch pork belly and cut into massive cubes.",
                "Step 2: Tie with twine to maintain structural shape.",
                "Step 3: Place skin-side down on ginger and scallions.",
                "Step 4: Cover with wine and soy; simmer for 3 hours.",
                "Step 5: Steam for final 30 minutes to render fat to jelly."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "braising",
                  "steaming"
                ]
              },
              "elementalProperties": {
                "Fire": 0.1,
                "Water": 0.45,
                "Earth": 0.4,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Saturn",
                  "Moon"
                ],
                "signs": [
                  "capricorn",
                  "cancer"
                ],
                "lunarPhases": [
                  "Waning Gibbous"
                ]
              },
              "nutritionPerServing": {
                "calories": 850,
                "proteinG": 22,
                "carbsG": 12,
                "fatG": 78,
                "fiberG": 1,
                "sodiumMg": 1100,
                "sugarG": 15,
                "vitamins": [
                  "Vitamin B12"
                ],
                "minerals": [
                  "Zinc"
                ]
              },

              alchemicalProperties: {"Spirit":0.5,"Essence":0.78,"Matter":0.94,"Substance":0.93},
              thermodynamicProperties: {"heat":0.0206,"entropy":0.1707,"reactivity":1.0795,"gregsEnergy":-0.1636,"kalchm":0.6605,"monica":-0.0566},
              "substitutions": []
            }
        ,
        {
          name: "Har Gow",
          description: "Har Gow - steamed shrimp dumplings - are the crown jewel of Cantonese dim sum, considered the benchmark by which all dim sum chefs are judged. A perfectly made Har Gow has a translucent, slightly chewy wrapper made from wheat starch and tapioca starch that is thin enough to see the pink shrimp filling through it, yet strong enough to hold without tearing. The filling is classically pure: coarsely chopped shrimp seasoned with sesame oil, white pepper, and a touch of bamboo shoot for crunch, steamed until the shrimp is just barely cooked.",
          details: {"cuisine":"Chinese","prepTimeMinutes":60,"cookTimeMinutes":15,"baseServingSize":4,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":0.75,"unit":"lb","name":"Large shrimp","notes":"Peeled, deveined, and coarsely chopped - not minced."},{"amount":0.25,"unit":"cup","name":"Bamboo shoots","notes":"Canned, finely diced for texture."},{"amount":1,"unit":"tsp","name":"Sesame oil","notes":"Toasted, for the filling."},{"amount":0.5,"unit":"tsp","name":"White pepper","notes":"Freshly ground - this is the defining spice."},{"amount":1,"unit":"tsp","name":"Cornstarch","notes":"To bind the filling."},{"amount":1.5,"unit":"cups","name":"Wheat starch (tang mian fen)","notes":"Not regular wheat flour - wheat starch is essential for the translucent wrapper."},{"amount":0.5,"unit":"cup","name":"Tapioca starch","notes":"Mixed with wheat starch for elasticity."},{"amount":1.25,"unit":"cups","name":"Boiling water","notes":"For the dough - must be boiling."}],
          instructions: ["Step 1: For the filling, coarsely chop the shrimp into rough pieces - some should be nearly whole, others smaller. Do not mince. Combine with finely diced bamboo shoots, sesame oil, white pepper, cornstarch, a pinch of sugar, and salt. Mix in one direction until slightly sticky. Refrigerate.","Step 2: For the wrapper dough, combine wheat starch and tapioca starch in a bowl. Pour the boiling water over the starches all at once and stir immediately with a chopstick or spatula until a rough dough forms. The starches will gelatinize instantly.","Step 3: Turn out the hot dough and knead quickly (it will be very hot) into a smooth, translucent dough. Cover tightly and rest for 5 minutes.","Step 4: Divide the dough into small pieces. Using a cleaver or the flat side of a knife, press each piece between plastic wrap into a thin round disk about 3 inches across. The wrapper should be translucent.","Step 5: Place a generous teaspoon of shrimp filling in the center of each wrapper. Fold one side over the other and crimp the edge with a series of small folds - the traditional har gow has 7 to 10 pleats on one side only, a mark of technical skill.","Step 6: Place each dumpling on an oiled bamboo steamer basket. Steam over vigorously boiling water for exactly 6 minutes. The wrappers will be translucent and slightly sticky, the shrimp just cooked through. Serve immediately with a dipping sauce of soy sauce and chili oil."],
          classifications: {"mealType":["lunch","breakfast","snack","appetizer"],"cookingMethods":["steaming","folding"]},
          elementalProperties: {"Fire":0.1,"Water":0.4,"Earth":0.35,"Air":0.15},
          astrologicalAffinities: {"planets":["Moon","Venus","Mercury"],"signs":["cancer","taurus","virgo"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":2.39,"Essence":2.91,"Matter":3.87,"Substance":3.71},
          thermodynamicProperties: {"heat":0.0441,"entropy":0.3441,"reactivity":1.58,"gregsEnergy":-0.4995,"kalchm":0.0074,"monica":0.0078},
          substitutions: [{"originalIngredient":"Shrimp","substituteOptions":["Scallop and shrimp blend","Crab meat"]},{"originalIngredient":"Wheat starch","substituteOptions":["Tapioca starch alone (slightly different texture)"]}],
            nutritionPerServing: {"calories":47,"proteinG":4,"carbsG":0,"fatG":4,"fiberG":0,"sodiumMg":55,"sugarG":0,"vitamins":["Vitamin B12","Niacin"],"minerals":["Selenium","Phosphorus","Manganese","Iron","Calcium"]}
        },
        {
          name: "Mapo Tofu",
          description: "Mapo Tofu is one of the most electrifying dishes in the entire Chinese culinary canon - a Sichuan preparation of silken tofu trembling in a sauce of extraordinary complexity and layered heat. The dish is named for a pock-marked old woman (ma po) who reportedly invented it. The sauce combines doubanjiang (fermented bean and chili paste), ground pork, Sichuan peppercorn (which creates a unique numbing sensation called ma la on the tongue), fermented black beans, and chili oil into a volcanic, rust-red gravy that envelops the delicate tofu cubes.",
          details: {"cuisine":"Chinese","prepTimeMinutes":20,"cookTimeMinutes":20,"baseServingSize":4,"spiceLevel":"High","season":["all"]},
          ingredients: [{"amount":1,"unit":"block","name":"Silken or soft tofu","notes":"About 14 oz, cut into 1-inch cubes - handle gently."},{"amount":0.25,"unit":"lb","name":"Ground pork","notes":"Or ground beef."},{"amount":2,"unit":"tbsp","name":"Doubanjiang (spicy bean paste)","notes":"Pixian doubanjiang is the authentic choice - red and intensely fermented."},{"amount":1,"unit":"tbsp","name":"Fermented black beans","notes":"Rinsed and roughly chopped."},{"amount":1,"unit":"tsp","name":"Sichuan peppercorns","notes":"Toasted and ground - creates the numbing sensation."},{"amount":3,"unit":"cloves","name":"Garlic","notes":"Minced."},{"amount":1,"unit":"inch","name":"Fresh ginger","notes":"Minced."},{"amount":1,"unit":"cup","name":"Chicken broth","notes":"For the sauce."},{"amount":1,"unit":"tbsp","name":"Cornstarch","notes":"Mixed with water, for thickening."}],
          instructions: ["Step 1: Toast the Sichuan peppercorns in a dry pan until fragrant, about 2 minutes. Grind to a coarse powder. Set aside - this will be added at the very end to preserve its numbing quality.","Step 2: Gently lower the tofu cubes into lightly salted simmering water for 2 minutes to firm them slightly and season them. Drain carefully and set aside.","Step 3: Heat wok or pan over high heat until smoking. Add oil, then ground pork. Stir-fry, breaking it up, until completely browned and starting to crisp at the edges.","Step 4: Add the doubanjiang to the pork - it will spit and the oil will turn deep red from the fermented chili. Add garlic and ginger and fry for 1 minute. Add the fermented black beans and chili oil if using.","Step 5: Pour in the chicken broth. Bring to a vigorous boil. Gently slide the tofu cubes into the sauce. Cook without aggressive stirring for 3 minutes, tilting the wok gently to baste the tofu.","Step 6: Pour in the cornstarch slurry to thicken the sauce. Let it boil once more until glossy. Plate in a shallow bowl. Finish with a generous dusting of ground Sichuan peppercorn, sliced green onions, and a drizzle of chili oil. Serve with steamed white rice."],
          classifications: {"mealType":["lunch","dinner"],"cookingMethods":["stir-frying","simmering","braising"]},
          elementalProperties: {"Fire":0.45,"Water":0.3,"Earth":0.15,"Air":0.1},
          astrologicalAffinities: {"planets":["Mars","Pluto","Uranus"],"signs":["aries","scorpio","aquarius"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.55,"Essence":3.98,"Matter":4.75,"Substance":4.45},
          thermodynamicProperties: {"heat":0.0679,"entropy":0.387,"reactivity":2.022,"gregsEnergy":-0.7147,"kalchm":0.0174,"monica":0.3064},
          substitutions: [{"originalIngredient":"Ground pork","substituteOptions":["Ground beef","Shiitake mushrooms (vegetarian version)"]},{"originalIngredient":"Doubanjiang","substituteOptions":["Gochujang plus soy sauce (different flavor profile)"]}],
            nutritionPerServing: {"calories":142,"proteinG":20,"carbsG":7,"fatG":3,"fiberG":1,"sodiumMg":49,"sugarG":2,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Manganese","Magnesium"]}
        },
        {
          name: "Zhajiangmian",
          description: "Zhajiangmian is the definitive noodle dish of Beijing - thick wheat noodles topped with a deeply savory, slow-cooked ground pork and fermented bean paste sauce called zhajiang, meaning fried sauce. The sauce is built by slowly frying ground pork with yellow soybean paste (huangdoujiang) and sweet bean sauce (tianmianjiang) over low heat for 20 minutes until the pork fat renders into the sauce and the fermented notes mellow and deepen into something rich, complex, and almost caramel-like. It is served over thick noodles with fresh julienned cucumber.",
          details: {"cuisine":"Chinese","prepTimeMinutes":20,"cookTimeMinutes":30,"baseServingSize":4,"spiceLevel":"Mild","season":["all"]},
          ingredients: [{"amount":0.5,"unit":"lb","name":"Ground pork","notes":"Fatty pork preferred for richness."},{"amount":3,"unit":"tbsp","name":"Yellow soybean paste (huangdoujiang)","notes":"Fermented, the defining ingredient."},{"amount":2,"unit":"tbsp","name":"Sweet bean sauce (tianmianjiang)","notes":"For balance and sweetness."},{"amount":1,"unit":"tbsp","name":"Shaoxing rice wine","notes":"For depth."},{"amount":3,"unit":"cloves","name":"Garlic","notes":"Minced."},{"amount":1,"unit":"whole","name":"White onion","notes":"Finely diced."},{"amount":1,"unit":"lb","name":"Thick fresh wheat noodles","notes":"Or dried thick spaghetti or udon."},{"amount":2,"unit":"whole","name":"Persian cucumbers","notes":"Julienned into thin matchsticks, for garnish."}],
          instructions: ["Step 1: Heat a wok or heavy pan over medium heat. Add a small amount of oil. Add the ground pork and cook over medium heat, breaking it up, until the fat begins to render - do not rush this stage.","Step 2: Once the pork is cooked through and the fat has rendered, drain any excess liquid from the pan. The pork should be lightly browned.","Step 3: Add minced garlic and diced onion to the pork. Stir fry for 2 minutes over medium heat.","Step 4: Add the yellow soybean paste and sweet bean sauce. Stir to combine with the pork. Reduce heat to medium-low. This is the critical stage - cook the sauce over low heat for 20 minutes, stirring occasionally, until the pork fat fully integrates with the bean paste and the sauce becomes thick, glossy, and deeply fragrant. Add a splash of water if it becomes too dry.","Step 5: Add Shaoxing rice wine and a small amount of sugar to balance the saltiness. The finished sauce should be thick and coat the pork heavily, with visible oil glistening on the surface.","Step 6: Cook the noodles according to package directions. Drain and toss with a small amount of sesame oil to prevent sticking. Divide into bowls, add a generous ladle of zhajiang sauce on top. Garnish with julienned cucumber and bean sprouts. The diner mixes everything together at the table."],
          classifications: {"mealType":["lunch","dinner"],"cookingMethods":["stir-frying","slow-cooking"]},
          elementalProperties: {"Fire":0.2,"Water":0.2,"Earth":0.5,"Air":0.1},
          astrologicalAffinities: {"planets":["Saturn","Earth","Jupiter"],"signs":["capricorn","taurus","virgo"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":2.64,"Essence":3.34,"Matter":3.85,"Substance":3.35},
          thermodynamicProperties: {"heat":0.0545,"entropy":0.293,"reactivity":1.5557,"gregsEnergy":-0.4014,"kalchm":0.0707,"monica":0.3252},
          substitutions: [{"originalIngredient":"Ground pork","substituteOptions":["Ground beef","Firm tofu crumbled (vegetarian)"]},{"originalIngredient":"Yellow soybean paste","substituteOptions":["Miso paste plus soy sauce"]}],
            nutritionPerServing: {"calories":53,"proteinG":4,"carbsG":6,"fatG":2,"fiberG":1,"sodiumMg":9,"sugarG":3,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C","Folate"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Manganese"]}
        },
        {
          name: "Congee",
          description: "Congee (zhou in Mandarin, jook in Cantonese) is the most elemental and nourishing preparation in the Chinese culinary tradition - a thick, silky rice porridge that is made by cooking rice in a volume of water or broth eight to ten times greater than the rice itself, over a long period, until the grains completely dissolve and surrender their starch into a smooth, flowing, porcelain-white liquid of remarkable soothing power. It is served from birth to death, as everyday breakfast, as restorative food for the sick, and as the template for many of the most refined toppings.",
          details: {"cuisine":"Chinese","prepTimeMinutes":15,"cookTimeMinutes":90,"baseServingSize":6,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":1,"unit":"cup","name":"Jasmine or long-grain white rice","notes":"Rinsed well."},{"amount":8,"unit":"cups","name":"Chicken broth or water","notes":"Chicken broth creates a richer congee."},{"amount":2,"unit":"inch","name":"Fresh ginger","notes":"Sliced, for the broth."},{"amount":0.5,"unit":"lb","name":"Chicken breast or thigh","notes":"Optional but recommended - poached directly in the congee."},{"amount":2,"unit":"tbsp","name":"Soy sauce","notes":"Light soy sauce, for seasoning."},{"amount":1,"unit":"tbsp","name":"Sesame oil","notes":"For serving."},{"amount":2,"unit":"whole","name":"Green onions","notes":"Thinly sliced, for garnish."},{"amount":2,"unit":"tbsp","name":"Fresh ginger","notes":"Julienned, for garnish."},{"amount":0.25,"unit":"cup","name":"Fried shallots or garlic","notes":"For crispy topping."}],
          instructions: ["Step 1: Rinse the rice thoroughly in several changes of water. Combine with the broth or water and sliced ginger in a large, heavy-bottomed pot. Bring to a vigorous boil.","Step 2: Once boiling, reduce heat to a low but active simmer. Cook uncovered, stirring occasionally (especially the bottom to prevent scorching), for 60 to 90 minutes. The rice grains should completely break down and dissolve into a smooth, thick porridge.","Step 3: If adding chicken, lower the raw chicken pieces directly into the simmering congee after the first 30 minutes of cooking. Poach gently until fully cooked, about 20 minutes. Remove, shred finely, and set aside.","Step 4: As the congee cooks, it will thicken significantly. Add more broth or water if needed to maintain a flowing, creamy consistency - it should pour from a spoon but not be watery.","Step 5: Season with soy sauce and white pepper. The congee base should be gently savory, serving as a neutral canvas for the toppings.","Step 6: Ladle into deep bowls. Top with shredded chicken, julienned fresh ginger, sliced green onions, a drizzle of sesame oil, and crispy fried shallots. Optional toppings include century egg, salted egg yolk, or a soft-poached egg cracked into the hot congee just before serving."],
          classifications: {"mealType":["breakfast","lunch","dinner"],"cookingMethods":["long-simmering","poaching"]},
          elementalProperties: {"Fire":0.1,"Water":0.5,"Earth":0.35,"Air":0.05},
          astrologicalAffinities: {"planets":["Moon","Saturn","Neptune"],"signs":["cancer","capricorn","pisces"],"lunarPhases":["Waning Gibbous"]},

          alchemicalProperties: {"Spirit":4.27,"Essence":4.68,"Matter":3.61,"Substance":3.26},
          thermodynamicProperties: {"heat":0.1177,"entropy":0.3456,"reactivity":3.2538,"gregsEnergy":-1.0069,"kalchm":138.9912,"monica":0.4188},
          substitutions: [{"originalIngredient":"Chicken","substituteOptions":["Pork (pork congee)","Fish fillet","Shrimp"]},{"originalIngredient":"Chicken broth","substituteOptions":["Pork bone broth","Vegetable broth"]}],
            nutritionPerServing: {"calories":283,"proteinG":44,"carbsG":11,"fatG":5,"fiberG":1,"sodiumMg":106,"sugarG":2,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin C","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Wonton Soup",
          description: "Wonton Soup is one of the most perfectly balanced soups in existence - a crystalline, golden broth of extraordinary clarity and depth, in which thin-skinned wontons filled with seasoned pork and shrimp float like translucent packets, their wrappers simultaneously silky and slightly springy from the egg in the dough. The Cantonese version prized for its purity demands a broth made from dried flounder, shrimp roe, and pork bones that is clarified to jewel-like clarity - a broth so well-made it is considered a dish in itself.",
          details: {"cuisine":"Chinese","prepTimeMinutes":45,"cookTimeMinutes":30,"baseServingSize":4,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":0.5,"unit":"lb","name":"Ground pork","notes":"With some fat content for juiciness."},{"amount":0.25,"unit":"lb","name":"Shrimp","notes":"Finely chopped."},{"amount":1,"unit":"tbsp","name":"Soy sauce","notes":"Light soy sauce."},{"amount":1,"unit":"tsp","name":"Sesame oil","notes":"For the filling."},{"amount":0.5,"unit":"tsp","name":"White pepper","notes":"The essential seasoning in the filling."},{"amount":30,"unit":"whole","name":"Wonton wrappers","notes":"Thin, square, store-bought or homemade."},{"amount":8,"unit":"cups","name":"Chicken or pork broth","notes":"The best quality available."},{"amount":2,"unit":"whole","name":"Green onions","notes":"Sliced, for the broth and garnish."},{"amount":1,"unit":"cup","name":"Bok choy or baby spinach","notes":"Blanched, for the soup."}],
          instructions: ["Step 1: Combine ground pork and chopped shrimp in a bowl. Add soy sauce, sesame oil, white pepper, a pinch of sugar, and minced ginger. Stir vigorously in one direction with a chopstick for 2 minutes until the mixture becomes sticky and develops a slight springy texture - this is the protein binding.","Step 2: To fold wontons: place a wrapper on your palm with a corner pointing toward you. Add a teaspoon of filling slightly below center. Fold the bottom corner up over the filling. Press to seal, squeezing out any air. Bring the two side corners together around your finger and press firmly to seal. The result is a nurse-hat shape.","Step 3: Bring a large pot of water to a vigorous boil. Cook the wontons in batches of 10, never crowding the pot. They are done approximately 2 minutes after they float to the surface (about 4 minutes total). Remove with a spider.","Step 4: While the wontons cook, heat the broth in a separate pot. Season generously with soy sauce, white pepper, and sesame oil. The broth should be savory and clear.","Step 5: Blanch the bok choy or spinach briefly in the wonton cooking water.","Step 6: Divide the cooked wontons between deep bowls. Ladle the hot seasoned broth over them. Add blanched greens and garnish with sliced green onions, a few drops of sesame oil, and a pinch of white pepper. Serve immediately."],
          classifications: {"mealType":["lunch","dinner","breakfast"],"cookingMethods":["boiling","folding","simmering"]},
          elementalProperties: {"Fire":0.15,"Water":0.5,"Earth":0.25,"Air":0.1},
          astrologicalAffinities: {"planets":["Moon","Mercury","Neptune"],"signs":["cancer","gemini","pisces"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":3.28,"Essence":4.35,"Matter":3.81,"Substance":3.87},
          thermodynamicProperties: {"heat":0.065,"entropy":0.3246,"reactivity":2.7264,"gregsEnergy":-0.8199,"kalchm":0.9588,"monica":0.0734},
          substitutions: [{"originalIngredient":"Wonton wrappers","substituteOptions":["Gyoza wrappers","Homemade egg dough wrappers"]},{"originalIngredient":"Ground pork","substituteOptions":["Chicken and shrimp","Tofu and water chestnuts"]}],
            nutritionPerServing: {"calories":500,"proteinG":51,"carbsG":6,"fatG":29,"fiberG":1,"sodiumMg":124,"sugarG":3,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C","Folate","Vitamin K","Vitamin A"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Manganese","Calcium","Magnesium"]}
        },
                    {
                      "id": "chinese-dinner-all-sesame-chicken",
                      "name": "Sesame Chicken",
                      "description": "Crispy cornstarch-dredged chicken chunks tossed in a glossy, sweet-savory glaze of toasted sesame oil, soy sauce, rice vinegar, honey, ginger, and garlic, finished with nutty toasted sesame seeds and sliced scallions.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 20,
                        "baseServingSize": 4,
                        "spiceLevel": "Mild",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1.5,
                          "unit": "lbs",
                          "name": "chicken",
                          "notes": "Boneless skinless chicken thighs, cut into 1-inch bite-sized pieces."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "cornstarch",
                          "notes": "For crisping the chicken, plus 1 tbsp mixed with 2 tbsp water for the glaze slurry."
                        },
                        {
                          "amount": 1,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Lightly beaten, for binding the dredge."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Divided: 1 tbsp for the marinade, 2 tbsp for the glaze."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "shaoxing wine",
                          "notes": "For velveting the chicken; dry sherry may be substituted."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "rice vinegar",
                          "notes": "Unseasoned, for bright acidity in the glaze."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "honey",
                          "notes": "Provides gloss and classic sweet balance."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "brown sugar",
                          "notes": "Deepens the caramel notes of the glaze."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "sesame oil",
                          "notes": "Toasted sesame oil, central to the dish's aroma."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "chicken broth",
                          "notes": "Low-sodium, to loosen the glaze."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Peeled and finely grated."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "sesame seeds",
                          "notes": "Lightly toasted in a dry skillet until fragrant."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Thinly sliced on the bias for garnish."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "vegetable oil",
                          "notes": "For shallow-frying the chicken (or enough neutral oil for 1-inch depth)."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "Optional subtle warmth.",
                          "optional": true
                        }
                      ],
                      "instructions": [
                        "Step 1: Marinate and velvet the chicken. Toss the 1-inch chicken pieces with 1 tbsp soy sauce and 1 tbsp Shaoxing wine. Let stand 15 minutes at room temperature.",
                        "Step 2: Whisk the sesame glaze. In a small bowl combine the remaining 2 tbsp soy sauce, rice vinegar, honey, brown sugar, chicken broth, and 1 tbsp toasted sesame oil. In a separate cup stir 1 tbsp cornstarch with 2 tbsp cold water to form a slurry.",
                        "Step 3: Dredge the chicken. Mix the beaten egg into the marinated chicken, then toss pieces generously in the remaining cornstarch until thickly coated, pressing gently so craggy flakes form.",
                        "Step 4: Fry until shattering crisp. Heat vegetable oil in a deep skillet or wok to 350°F (175°C). Fry chicken in two uncrowded batches for 4 to 5 minutes until golden brown and 165°F (74°C) internally. Drain on a wire rack.",
                        "Step 5: Build the glaze. Pour off all but 1 tbsp oil from the wok over medium heat. Add garlic, ginger, and optional red pepper flakes; stir-fry 30 seconds until fragrant without browning.",
                        "Step 6: Thicken and toss. Pour in the sauce mixture and bring to a simmer. Stir the cornstarch slurry and stream it in while stirring until the glaze turns glossy and coats the back of a spoon (about 60 seconds). Off heat, stir in the remaining 1 tbsp toasted sesame oil.",
                        "Step 7: Finish and serve. Add the crisp chicken to the wok and toss quickly to coat without losing crunch. Plate immediately and scatter generously with toasted sesame seeds and sliced scallions alongside steamed jasmine rice."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "deep-frying",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "egg",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2906,
                        "Water": 0.2531,
                        "Earth": 0.2813,
                        "Air": 0.175
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 668,
                        "proteinG": 54,
                        "carbsG": 45,
                        "fatG": 29,
                        "fiberG": 2
                      },
                      "alchemicalProperties": {
                        "Spirit": 5.28,
                        "Essence": 5.69,
                        "Matter": 5.72,
                        "Substance": 5.57
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0894,
                        "entropy": 0.4137,
                        "reactivity": 2.5394,
                        "gregsEnergy": -0.9611,
                        "kalchm": 0.4221,
                        "monica": -0.4388
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "shaoxing wine",
                          "substituteOptions": [
                            "dry sherry",
                            "additional chicken broth"
                          ]
                        },
                        {
                          "originalIngredient": "honey",
                          "substituteOptions": [
                            "brown sugar",
                            "maple syrup"
                          ]
                        },
                        {
                          "originalIngredient": "soy sauce",
                          "substituteOptions": [
                            "tamari"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-general-tsos-chicken",
                      "name": "General Tso's Chicken",
                      "description": "Iconic Chinese-American stir-fry of crackling crisp chicken tossed with blistered dried chilies, garlic, and ginger in a bold, tangy-sweet dark soy and Chinkiang vinegar glaze.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 25,
                        "cookTimeMinutes": 20,
                        "baseServingSize": 4,
                        "spiceLevel": "Medium",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1.5,
                          "unit": "lbs",
                          "name": "chicken",
                          "notes": "Boneless skinless chicken thighs, cut into 1.25-inch chunks."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "cornstarch",
                          "notes": "For dredging, plus 1 tbsp for the sauce slurry."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "all-purpose flour",
                          "notes": "Blended with cornstarch for a sturdy crunch."
                        },
                        {
                          "amount": 1,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Lightly beaten, for the marinade batter."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Divided between marinade and glaze."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "dark soy sauce",
                          "notes": "Adds classic mahogany color and molasses depth."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "rice vinegar",
                          "notes": "For clean sour lift."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "hoisin sauce",
                          "notes": "Adds subtle spiced richness to the glaze."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "granulated sugar",
                          "notes": "Balances the tangy vinegar and heat."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "chicken broth",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "Or 8 whole dried Tien Tsin chilies, snapped in half."
                        },
                        {
                          "amount": 4,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 1-inch lengths."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "vegetable oil",
                          "notes": "For frying the chicken."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Drizzled in at the finish."
                        }
                      ],
                      "instructions": [
                        "Step 1: Marinate the chicken. Toss chicken chunks with 1 tbsp soy sauce and the beaten egg; let rest 15 minutes.",
                        "Step 2: Prepare the sauce and slurry. Whisk remaining 2 tbsp soy sauce, dark soy sauce, rice vinegar, hoisin sauce, sugar, and chicken broth in a bowl. Mix 1 tbsp cornstarch with 2 tbsp water in a separate cup.",
                        "Step 3: Coat the chicken. Combine cornstarch and flour in a wide bowl. Lift chicken from marinade and press firmly into the starch blend until evenly encrusted.",
                        "Step 4: Double-fry for crunch. Heat oil to 350°F (175°C). Fry chicken in batches 4 minutes until pale golden; drain 3 minutes. Raise heat to 375°F (190°C) and refry 90 seconds until deeply crisp and browned. Transfer to a wire rack.",
                        "Step 5: Bloom aromatics. Leave 1 tbsp oil in the wok over medium-high heat. Toast the red pepper flakes (or dried chilies) 15 seconds until darkened slightly, then add garlic, ginger, and scallion whites for 20 seconds.",
                        "Step 6: Glaze and coat. Pour in the sauce, simmer 30 seconds, then stir in the cornstarch slurry until thick and lacquered. Toss in the hot fried chicken, scallion greens, and sesame oil for 15 seconds until evenly coated.",
                        "Step 7: Serve right away over steamed white rice with blanched broccoli florets if desired."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "deep-frying",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "egg",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2781,
                        "Water": 0.2531,
                        "Earth": 0.275,
                        "Air": 0.1938
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 624,
                        "proteinG": 54,
                        "carbsG": 50,
                        "fatG": 22,
                        "fiberG": 2
                      },
                      "alchemicalProperties": {
                        "Spirit": 5.28,
                        "Essence": 5.69,
                        "Matter": 5.65,
                        "Substance": 5.5
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0906,
                        "entropy": 0.4135,
                        "reactivity": 2.5832,
                        "gregsEnergy": -0.9775,
                        "kalchm": 0.6181,
                        "monica": -0.7864
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "dark soy sauce",
                          "substituteOptions": [
                            "regular soy sauce plus 1 tsp brown sugar"
                          ]
                        },
                        {
                          "originalIngredient": "hoisin sauce",
                          "substituteOptions": [
                            "oyster sauce"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-orange-chicken",
                      "name": "Orange Chicken",
                      "description": "Golden battered chicken pieces glazed in a bright, sticky sauce of fresh orange juice, aromatic orange zest, rice vinegar, soy sauce, garlic, and ginger with a subtle chili kick.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 20,
                        "baseServingSize": 4,
                        "spiceLevel": "Mild",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1.5,
                          "unit": "lbs",
                          "name": "chicken",
                          "notes": "Boneless skinless chicken thighs, cubed."
                        },
                        {
                          "amount": 10,
                          "unit": "oz",
                          "name": "orange",
                          "notes": "Zested finely and juiced (about 3/4 cup fresh juice and 1 tbsp zest)."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "cornstarch",
                          "notes": "For dredging, plus 1.5 tbsp for thickening the glaze."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "all-purpose flour",
                          "notes": "Creates a light, crisp coating with cornstarch."
                        },
                        {
                          "amount": 1,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Beaten, for dredging."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "rice vinegar",
                          "notes": "Unseasoned."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "brown sugar",
                          "notes": "Rounds out the citrus acidity."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Grated or finely minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Peeled and grated."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "Adjust to taste."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "For finishing aroma."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Thinly sliced."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "vegetable oil",
                          "notes": "For frying."
                        }
                      ],
                      "instructions": [
                        "Step 1: Whisk the citrus sauce. Combine fresh orange juice, half the orange zest, soy sauce, rice vinegar, brown sugar, and red pepper flakes. Stir 1.5 tbsp cornstarch with 2 tbsp water in a small cup.",
                        "Step 2: Batter and dredge chicken. Toss chicken with beaten egg and a pinch of salt, then dredge thoroughly in the combined cornstarch and flour, shaking off loose excess.",
                        "Step 3: Fry until golden. Heat vegetable oil to 360°F (182°C). Fry chicken in batches for 4 to 5 minutes until crisp, pale gold, and cooked through to 165°F (74°C). Drain on a rack.",
                        "Step 4: Cook aromatics. In a clean wok over medium heat, warm 1 tbsp oil. Add garlic and ginger and stir 30 seconds until aromatic.",
                        "Step 5: Reduce and glaze. Pour in the orange juice mixture and bring to a lively simmer. Stir in the cornstarch slurry and simmer 60 to 90 seconds until syrupy and glossy.",
                        "Step 6: Toss and brighten. Fold in the crispy chicken, remaining fresh orange zest, sesame oil, and half the scallions. Toss just to coat and garnish with remaining scallions."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "deep-frying",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "egg",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2929,
                        "Water": 0.2393,
                        "Earth": 0.2643,
                        "Air": 0.2035
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 641,
                        "proteinG": 54,
                        "carbsG": 56,
                        "fatG": 21,
                        "fiberG": 3
                      },
                      "alchemicalProperties": {
                        "Spirit": 5.16,
                        "Essence": 5.64,
                        "Matter": 5.01,
                        "Substance": 4.79
                      },
                      "thermodynamicProperties": {
                        "heat": 0.1024,
                        "entropy": 0.3995,
                        "reactivity": 2.932,
                        "gregsEnergy": -1.0688,
                        "kalchm": 14.1089,
                        "monica": 0.1377
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "brown sugar",
                          "substituteOptions": [
                            "honey",
                            "granulated sugar"
                          ]
                        },
                        {
                          "originalIngredient": "rice vinegar",
                          "substituteOptions": [
                            "white wine vinegar"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-chicken-lo-mein",
                      "name": "Chicken Lo Mein",
                      "description": "Bouncy wheat egg noodles wok-tossed with tender velveted chicken, crisp cabbage, carrots, bell pepper, scallions, and a savory soy-oyster-sesame sauce.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "fresh chinese wheat noodles",
                          "notes": "Lo mein egg noodles; spaghetti may be substituted in a pinch."
                        },
                        {
                          "amount": 1,
                          "unit": "lb",
                          "name": "chicken breast",
                          "notes": "Thinly sliced across the grain into strips."
                        },
                        {
                          "amount": 2,
                          "unit": "cups",
                          "name": "napa cabbage",
                          "notes": "Core removed, thinly shredded."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "carrots",
                          "notes": "Peeled and cut into thin matchsticks."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "red bell pepper",
                          "notes": "Thinly sliced."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 2-inch lengths, whites and greens separated."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Julienned."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "1 tbsp for chicken marinade, 2 tbsp for sauce."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "dark soy sauce",
                          "notes": "Gives classic golden-brown color to the noodles."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Provides glossy umami depth."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "sesame oil",
                          "notes": "Added at the finish."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "cornstarch",
                          "notes": "For velveting the chicken."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For high-heat stir-frying."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "white pepper",
                          "notes": "Freshly ground."
                        }
                      ],
                      "instructions": [
                        "Step 1: Velvet the chicken. Toss sliced chicken with 1 tbsp soy sauce and 1 tsp cornstarch; set aside 10 minutes.",
                        "Step 2: Mix the noodle sauce. Stir together remaining 2 tbsp soy sauce, dark soy sauce, oyster sauce, white pepper, and 2 tbsp warm water.",
                        "Step 3: Parboil the noodles. Cook fresh Chinese wheat noodles in boiling water for 2 to 3 minutes until just tender-chewy. Drain, rinse briefly under cool water to stop cooking, and toss with 1 tsp vegetable oil.",
                        "Step 4: Sear chicken. Heat 1 tbsp vegetable oil in a wok over high heat until smoking. Spread chicken in a single layer, sear 60 seconds undisturbed, then stir-fry 2 minutes until just cooked through. Transfer to a plate.",
                        "Step 5: Stir-fry vegetables. Add remaining 1 tbsp oil. Stir-fry carrots and red bell pepper 2 minutes, then add napa cabbage, scallion whites, garlic, and ginger for 90 seconds until crisp-tender.",
                        "Step 6: Toss noodles and sauce. Return chicken to the wok along with drained noodles and sauce. Toss vigorously over high heat for 2 minutes until noodles absorb the sauce and take on slight wok char.",
                        "Step 7: Off heat, drizzle with toasted sesame oil and fold in scallion greens. Serve hot."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "lunch",
                          "noodles"
                        ],
                        "cookingMethods": [
                          "boiling",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "wheat",
                        "soy",
                        "egg",
                        "shellfish",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2833,
                        "Water": 0.2267,
                        "Earth": 0.3167,
                        "Air": 0.1733
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 638,
                        "proteinG": 47,
                        "carbsG": 78,
                        "fatG": 16,
                        "fiberG": 7
                      },
                      "alchemicalProperties": {
                        "Spirit": 5.15,
                        "Essence": 5.45,
                        "Matter": 5.67,
                        "Substance": 5.26
                      },
                      "thermodynamicProperties": {
                        "heat": 0.091,
                        "entropy": 0.3992,
                        "reactivity": 2.3452,
                        "gregsEnergy": -0.8451,
                        "kalchm": 0.4111,
                        "monica": -0.4054
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "oyster sauce",
                          "substituteOptions": [
                            "hoisin sauce",
                            "vegetarian mushroom stir-fry sauce"
                          ]
                        },
                        {
                          "originalIngredient": "fresh chinese wheat noodles",
                          "substituteOptions": [
                            "dried egg noodles",
                            "spaghetti"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-chicken-fried-rice",
                      "name": "Chicken Fried Rice",
                      "description": "Classic high-heat wok fried rice using chilled day-old jasmine rice so every grain separates cleanly, tossed with diced chicken, scrambled egg, sweet peas, carrots, soy sauce, and toasted sesame oil.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 15,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 4,
                          "unit": "cups",
                          "name": "jasmine rice",
                          "notes": "Cooked and chilled overnight so grains are dry and distinct."
                        },
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "chicken breast",
                          "notes": "Cut into neat 1/2-inch dice."
                        },
                        {
                          "amount": 3,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Lightly beaten with a pinch of salt."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "peas",
                          "notes": "Frozen green peas, thawed."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "carrots",
                          "notes": "Finely diced."
                        },
                        {
                          "amount": 0.5,
                          "unit": "medium",
                          "name": "yellow onion",
                          "notes": "Finely diced."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Thinly sliced, whites and greens separated."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Added around the hot wok rim for smoky aroma."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Optional savory boost."
                        },
                        {
                          "amount": 2,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Toasted."
                        },
                        {
                          "amount": 2.5,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "Divided for chicken, eggs, and rice."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "white pepper",
                          "notes": "Freshly ground."
                        }
                      ],
                      "instructions": [
                        "Step 1: Break up the rice. Gently crumble chilled jasmine rice with damp fingers so no clumps remain.",
                        "Step 2: Cook the chicken. Heat 1 tbsp vegetable oil in a wok over high heat. Sear diced chicken with a pinch of salt and 1 tsp soy sauce for 3 to 4 minutes until lightly browned and cooked through. Transfer out.",
                        "Step 3: Soft-scramble the eggs. Add 1/2 tbsp oil over medium heat, pour in beaten eggs, and scramble just until softly set into large curds. Remove to the plate with chicken.",
                        "Step 4: Stir-fry aromatics and vegetables. Heat remaining 1 tbsp oil over high heat. Cook onion, carrots, and scallion whites 2 to 3 minutes until crisp-tender, adding garlic for the last 20 seconds.",
                        "Step 5: Fry the rice. Add the chilled rice and toss over high heat for 3 minutes, pressing flat against the wok to toast grains lightly.",
                        "Step 6: Season on the rim. Drizzle remaining soy sauce and oyster sauce around the sizzling edge of the wok, toss well, and fold in peas, chicken, eggs, and white pepper for 1 minute.",
                        "Step 7: Remove from heat, drizzle with toasted sesame oil, fold in scallion greens, and serve hot."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "lunch",
                          "main course"
                        ],
                        "cookingMethods": [
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "egg",
                        "wheat",
                        "shellfish",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2538,
                        "Water": 0.2615,
                        "Earth": 0.3038,
                        "Air": 0.1809
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 1199,
                        "proteinG": 52,
                        "carbsG": 203,
                        "fatG": 19,
                        "fiberG": 6
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.66,
                        "Essence": 4.83,
                        "Matter": 5.04,
                        "Substance": 4.83
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0913,
                        "entropy": 0.4145,
                        "reactivity": 2.4001,
                        "gregsEnergy": -0.9037,
                        "kalchm": 0.3753,
                        "monica": -0.3842
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "oyster sauce",
                          "substituteOptions": [
                            "additional soy sauce"
                          ]
                        },
                        {
                          "originalIngredient": "jasmine rice",
                          "substituteOptions": [
                            "long-grain white rice"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-mongolian-beef",
                      "name": "Mongolian Beef",
                      "description": "Silky cornstarch-coated flank steak seared until caramelized at the edges and tumbled in a sticky, peppery brown sugar, soy, ginger, and garlic glaze packed with blistered scallions.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "Mild",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1.25,
                          "unit": "lbs",
                          "name": "beef",
                          "notes": "Flank steak, frozen 20 minutes for easy paper-thin slicing against the grain."
                        },
                        {
                          "amount": 0.25,
                          "unit": "cup",
                          "name": "cornstarch",
                          "notes": "Coats the sliced beef for tender edges."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "soy sauce",
                          "notes": "Low-sodium so the reduction stays balanced."
                        },
                        {
                          "amount": 0.33,
                          "unit": "cup",
                          "name": "brown sugar",
                          "notes": "Gives Mongolian beef its signature caramelized sheen."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "water",
                          "notes": "Or beef broth, to thin the glaze."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "hoisin sauce",
                          "notes": "Optional deeper savory tone."
                        },
                        {
                          "amount": 4,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Peeled and grated."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into generous 2-inch batons."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "For gentle heat."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "High-heat neutral oil for searing."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Finished off heat."
                        }
                      ],
                      "instructions": [
                        "Step 1: Coat the steak. Pat thinly sliced flank steak dry and toss with cornstarch until lightly dusted; shake off excess. Let sit 10 minutes so the coating adheres.",
                        "Step 2: Mix the sauce. Whisk together soy sauce, brown sugar, water, and hoisin sauce until sugar dissolves.",
                        "Step 3: Sear the beef in batches. Heat 2 tbsp vegetable oil in a large wok over high heat until shimmering. Lay half the beef flat without crowding; sear 60 to 90 seconds per side until crisp-browned. Transfer out and repeat with remaining beef.",
                        "Step 4: Infuse aromatics. Reduce heat to medium-high, add remaining 1 tbsp oil, garlic, ginger, and red pepper flakes; stir 30 seconds until fragrant.",
                        "Step 5: Reduce the glaze. Pour in the soy-brown sugar sauce and simmer 2 to 3 minutes until thickened to a glossy syrup (the cornstarch from the beef helps bind it).",
                        "Step 6: Toss together. Return beef and add scallion batons. Toss briskly 45 seconds until meat is glossy and scallions wilt slightly. Finish with sesame oil and serve over jasmine rice."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "stir-frying",
                          "searing"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.3417,
                        "Water": 0.2292,
                        "Earth": 0.275,
                        "Air": 0.1541
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 619,
                        "proteinG": 39,
                        "carbsG": 39,
                        "fatG": 33,
                        "fiberG": 1
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.2,
                        "Essence": 4.46,
                        "Matter": 4.69,
                        "Substance": 4.21
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0904,
                        "entropy": 0.3809,
                        "reactivity": 2.2493,
                        "gregsEnergy": -0.7665,
                        "kalchm": 0.5466,
                        "monica": -0.5641
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "beef",
                          "substituteOptions": [
                            "skirt steak",
                            "sirloin steak"
                          ]
                        },
                        {
                          "originalIngredient": "water",
                          "substituteOptions": [
                            "beef broth"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-cashew-chicken",
                      "name": "Cashew Chicken",
                      "description": "Fast weeknight stir-fry pairing juicy browned chicken breast with crisp bell pepper, celery, scallions, and crunchy toasted cashews bound in a savory garlic-ginger oyster-soy sauce.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 15,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1.25,
                          "unit": "lbs",
                          "name": "chicken breast",
                          "notes": "Cut into 3/4-inch cubes."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "cashews",
                          "notes": "Unsalted roasted whole cashews."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "red bell pepper",
                          "notes": "Cut into 3/4-inch squares."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "green bell pepper",
                          "notes": "Cut into 3/4-inch squares."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "celery",
                          "notes": "Sliced diagonally into 1/2-inch pieces."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 1-inch pieces."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Minced."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Rich savory backbone."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "shaoxing wine",
                          "notes": "Adds classic takeout fragrance."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "chicken broth",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 2,
                          "unit": "tsp",
                          "name": "cornstarch",
                          "notes": "1 tsp for velveting chicken, 1 tsp for sauce."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For stir-frying."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "For finishing."
                        }
                      ],
                      "instructions": [
                        "Step 1: Marinate chicken. Toss cubed chicken with 1 tsp soy sauce, 1/2 tbsp Shaoxing wine, and 1 tsp cornstarch; set aside 10 minutes.",
                        "Step 2: Whisk sauce. Combine remaining soy sauce, Shaoxing wine, oyster sauce, chicken broth, and 1 tsp cornstarch.",
                        "Step 3: Sear chicken. Heat 1.5 tbsp oil in a hot wok over high heat. Brown chicken cubes 3 to 4 minutes until cooked through; remove to a plate.",
                        "Step 4: Stir-fry vegetables. Add remaining 1/2 tbsp oil. Stir-fry celery and bell peppers 2 minutes until vibrant and crisp-tender. Push aside and cook garlic and ginger 20 seconds.",
                        "Step 5: Bring together. Stir the sauce and pour into the wok. Simmer 45 seconds until glossy, then return chicken and fold in roasted cashews and scallions. Toss 30 seconds, finish with toasted sesame oil, and serve over rice."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "tree nuts",
                        "soy",
                        "wheat",
                        "shellfish",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.28,
                        "Water": 0.26,
                        "Earth": 0.2833,
                        "Air": 0.1767
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 432,
                        "proteinG": 47,
                        "carbsG": 27,
                        "fatG": 15,
                        "fiberG": 5
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.78,
                        "Essence": 5.97,
                        "Matter": 5.56,
                        "Substance": 5.15
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0757,
                        "entropy": 0.3395,
                        "reactivity": 2.495,
                        "gregsEnergy": -0.7712,
                        "kalchm": 1.1798,
                        "monica": 1.8694
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "cashews",
                          "substituteOptions": [
                            "peanuts",
                            "almonds"
                          ]
                        },
                        {
                          "originalIngredient": "oyster sauce",
                          "substituteOptions": [
                            "hoisin sauce"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-moo-shu-pork",
                      "name": "Moo Shu Pork",
                      "description": "Classic northern Chinese stir-fry of julienned pork, crisp cabbage, shiitake mushrooms, silky scrambled eggs, and scallions tossed in a fragrant soy-Shaoxing-sesame sauce with sweet hoisin for rolling.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 25,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1,
                          "unit": "lb",
                          "name": "pork",
                          "notes": "Pork tenderloin or boneless loin, thinly sliced into matchsticks."
                        },
                        {
                          "amount": 3,
                          "unit": "large",
                          "name": "egg",
                          "notes": "Lightly beaten with a pinch of salt."
                        },
                        {
                          "amount": 3,
                          "unit": "cups",
                          "name": "napa cabbage",
                          "notes": "Finely shredded."
                        },
                        {
                          "amount": 6,
                          "unit": "oz",
                          "name": "shiitake mushrooms",
                          "notes": "Stems removed, caps thinly sliced."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "carrots",
                          "notes": "Julienned into thin matchsticks."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 2-inch thin strips."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Julienned."
                        },
                        {
                          "amount": 2.5,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Divided between marinade and sauce."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "shaoxing wine",
                          "notes": "1 tbsp marinade, 1 tbsp deglaze."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "hoisin sauce",
                          "notes": "Plus extra at the table for brushing pancakes or wraps."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "rice vinegar",
                          "notes": "Unseasoned."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "sesame oil",
                          "notes": "Toasted."
                        },
                        {
                          "amount": 2,
                          "unit": "tsp",
                          "name": "cornstarch",
                          "notes": "For velveting the pork."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For wok cooking."
                        }
                      ],
                      "instructions": [
                        "Step 1: Marinate pork. Toss pork matchsticks with 1 tbsp soy sauce, 1 tbsp Shaoxing wine, and cornstarch; rest 15 minutes.",
                        "Step 2: Whisk sauce. Stir together remaining soy sauce, Shaoxing wine, rice vinegar, 1 tbsp hoisin sauce, and 2 tbsp water.",
                        "Step 3: Scramble eggs. Heat 1/2 tbsp oil in a wok over medium heat. Quickly scramble eggs into tender ribbons and transfer out.",
                        "Step 4: Sear pork. Raise heat to high, add 1 tbsp oil, and stir-fry pork 2 to 3 minutes until browned and cooked through. Remove to the plate.",
                        "Step 5: Stir-fry mushrooms and vegetables. Add remaining 1/2 tbsp oil; cook shiitake mushrooms 2 minutes until golden. Add carrots, cabbage, garlic, ginger, and scallion whites; stir-fry 2 minutes until crisp-tender.",
                        "Step 6: Toss and serve. Return pork and eggs, add sauce and remaining scallion greens, and toss 45 seconds until glossy. Finish with sesame oil and serve with warm mandarin pancakes or thin wraps brushed with hoisin."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "main course"
                        ],
                        "cookingMethods": [
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "egg",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2667,
                        "Water": 0.27,
                        "Earth": 0.3033,
                        "Air": 0.16
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 505,
                        "proteinG": 41,
                        "carbsG": 16,
                        "fatG": 30,
                        "fiberG": 4
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.98,
                        "Essence": 5.71,
                        "Matter": 5.97,
                        "Substance": 5.59
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0767,
                        "entropy": 0.3739,
                        "reactivity": 2.257,
                        "gregsEnergy": -0.7673,
                        "kalchm": 0.0959,
                        "monica": -0.145
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "pork",
                          "substituteOptions": [
                            "chicken breast",
                            "extra-firm tofu"
                          ]
                        },
                        {
                          "originalIngredient": "shiitake mushrooms",
                          "substituteOptions": [
                            "cremini mushrooms",
                            "wood ear mushrooms"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-pork-potstickers",
                      "name": "Pork Potstickers",
                      "description": "Juicy pork, napa cabbage, ginger, and scallion dumplings seared in a skillet until crisp-laced on the bottom, then steamed tender and served with a tangy soy-rice-vinegar chili dipping sauce.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 35,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "Mild",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1,
                          "unit": "lb",
                          "name": "ground pork",
                          "notes": "Standard 80/20 blend keeps the filling juicy."
                        },
                        {
                          "amount": 2,
                          "unit": "cups",
                          "name": "napa cabbage",
                          "notes": "Finely minced, salted, and squeezed dry."
                        },
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "gyoza wrappers",
                          "notes": "About 30 to 36 round dumpling wrappers."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Finely chopped."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Finely grated."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Divided: 1.5 tbsp in filling, 1.5 tbsp in dipping sauce."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "shaoxing wine",
                          "notes": "Adds savory depth to the pork."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "rice vinegar",
                          "notes": "For the dipping sauce."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "sesame oil",
                          "notes": "1 tbsp in filling, 1/2 tbsp in dipping sauce."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For crisp pan-searing."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "water",
                          "notes": "For steaming the dumplings."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "kosher salt",
                          "notes": "For drawing moisture from cabbage and seasoning."
                        },
                        {
                          "amount": 0.25,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "For dipping sauce.",
                          "optional": true
                        }
                      ],
                      "instructions": [
                        "Step 1: Salt the cabbage. Toss minced napa cabbage with 1/4 tsp salt and let sit 10 minutes. Squeeze very tightly in a clean towel to remove excess water so wrappers stay crisp.",
                        "Step 2: Mix filling. Combine ground pork, squeezed cabbage, scallions, ginger, garlic, 1.5 tbsp soy sauce, Shaoxing wine, 1 tbsp sesame oil, and remaining salt. Stir vigorously in one direction for 2 minutes until tacky.",
                        "Step 3: Pleat dumplings. Spoon 1 heaped tsp filling into the center of each wrapper. Moisten edge with water, fold into a half-moon, and pinch 4 to 5 pleats along one side, sealing firmly with flat bottoms.",
                        "Step 4: Pan-fry and steam. Heat 1 tbsp vegetable oil in a large nonstick skillet over medium-high heat. Arrange half the potstickers flat-side down in a tight circle. Sear 2 minutes until bottoms are deeply golden.",
                        "Step 5: Add 1/4 cup water carefully, immediately cover with a tight lid, and steam 5 minutes until pork reaches 160°F (71°C). Uncover and cook 1 minute until all water evaporates and bottoms recrisp.",
                        "Step 6: Repeat with remaining dumplings. Whisk dipping sauce from remaining soy sauce, rice vinegar, sesame oil, and chili flakes; serve hot."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "appetizer",
                          "main course"
                        ],
                        "cookingMethods": [
                          "pan-frying",
                          "steaming"
                        ]
                      },
                      "allergens": [
                        "wheat",
                        "soy",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2786,
                        "Water": 0.2786,
                        "Earth": 0.2714,
                        "Air": 0.1714
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 674,
                        "proteinG": 41,
                        "carbsG": 59,
                        "fatG": 29,
                        "fiberG": 4
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.46,
                        "Essence": 5.06,
                        "Matter": 5.63,
                        "Substance": 5.28
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0717,
                        "entropy": 0.379,
                        "reactivity": 2.1121,
                        "gregsEnergy": -0.7287,
                        "kalchm": 0.0262,
                        "monica": -0.0947
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "ground pork",
                          "substituteOptions": [
                            "ground chicken",
                            "finely crumbled firm tofu"
                          ]
                        },
                        {
                          "originalIngredient": "gyoza wrappers",
                          "substituteOptions": [
                            "round mandu wrappers",
                            "square wonton wrappers"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-chicken-chow-mein",
                      "name": "Chicken Chow Mein",
                      "description": "Classic Cantonese-American chow mein with golden pan-crisped egg noodles tossed together with tender chicken, crunchy bean sprouts, celery, bok choy or cabbage, and a savory garlic-soy-oyster glaze.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "fresh chinese wheat noodles",
                          "notes": "Thin steamed chow mein noodles."
                        },
                        {
                          "amount": 1,
                          "unit": "lb",
                          "name": "chicken breast",
                          "notes": "Thinly sliced into bite-sized pieces."
                        },
                        {
                          "amount": 1.5,
                          "unit": "cups",
                          "name": "bean sprouts",
                          "notes": "Rinsed and patted dry for crunch."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "celery",
                          "notes": "Thinly sliced on the diagonal."
                        },
                        {
                          "amount": 1,
                          "unit": "cup",
                          "name": "carrots",
                          "notes": "Cut into fine matchsticks."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 2-inch lengths."
                        },
                        {
                          "amount": 3,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Minced."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Glossy savory finish."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "chicken broth",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tsp",
                          "name": "cornstarch",
                          "notes": "Thickens the stir-fry glaze lightly."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Toasted."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For crisping noodles and stir-frying."
                        }
                      ],
                      "instructions": [
                        "Step 1: Parboil and dry noodles. Blanch fresh wheat noodles 90 seconds in boiling water, drain well, and toss with 1 tsp oil.",
                        "Step 2: Whisk sauce. Combine soy sauce, oyster sauce, chicken broth, and cornstarch in a small bowl.",
                        "Step 3: Pan-crisp noodles. Heat 1.5 tbsp oil in a wide skillet or wok over medium-high heat. Spread noodles into an even pancake and cook undisturbed 3 minutes until crisped and golden underneath; flip and crisp 2 minutes more. Transfer to a platter.",
                        "Step 4: Cook chicken. Add 1 tbsp oil over high heat and stir-fry chicken 3 minutes until cooked through; transfer out.",
                        "Step 5: Stir-fry vegetables. Add remaining oil, cook celery and carrots 2 minutes, then add garlic, ginger, and scallion whites 30 seconds. Toss in bean sprouts for 30 seconds.",
                        "Step 6: Glaze and combine. Return chicken and pour in the stirred sauce. Cook 1 minute until glossy and lightly thickened. Drizzle sesame oil and spoon hot over (or toss with) the crisp noodles and scallion greens."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "lunch",
                          "noodles"
                        ],
                        "cookingMethods": [
                          "pan-frying",
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "wheat",
                        "soy",
                        "egg",
                        "shellfish",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.25,
                        "Water": 0.2607,
                        "Earth": 0.3107,
                        "Air": 0.1786
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 660,
                        "proteinG": 49,
                        "carbsG": 80,
                        "fatG": 17,
                        "fiberG": 7
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.28,
                        "Essence": 4.9,
                        "Matter": 5.34,
                        "Substance": 4.97
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0722,
                        "entropy": 0.3689,
                        "reactivity": 2.1043,
                        "gregsEnergy": -0.704,
                        "kalchm": 0.0548,
                        "monica": -0.1152
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "oyster sauce",
                          "substituteOptions": [
                            "hoisin sauce"
                          ]
                        },
                        {
                          "originalIngredient": "bean sprouts",
                          "substituteOptions": [
                            "shredded napa cabbage"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-beef-chow-fun",
                      "name": "Beef Chow Fun",
                      "description": "Cantonese restaurant hallmark (Gan Chao Niu He): wide flat rice noodles seared over roaring heat for smoky wok hei with silky marinated flank steak, crisp bean sprouts, scallions, and light and dark soy.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 20,
                        "cookTimeMinutes": 12,
                        "baseServingSize": 4,
                        "spiceLevel": "None",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 14,
                          "unit": "oz",
                          "name": "thick rice noodles",
                          "notes": "Fresh wide flat ho fun noodles, gently separated into strands."
                        },
                        {
                          "amount": 12,
                          "unit": "oz",
                          "name": "beef",
                          "notes": "Flank steak, thinly sliced across the grain."
                        },
                        {
                          "amount": 2,
                          "unit": "cups",
                          "name": "bean sprouts",
                          "notes": "Trimmed and dried thoroughly."
                        },
                        {
                          "amount": 0.75,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Cut into 3-inch batons, whites and greens separated."
                        },
                        {
                          "amount": 0.5,
                          "unit": "medium",
                          "name": "yellow onion",
                          "notes": "Thinly sliced into petals."
                        },
                        {
                          "amount": 2,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Julienned."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Divided between beef marinade and noodle seasoning."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "dark soy sauce",
                          "notes": "Creates classic glossy caramel-brown color."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "oyster sauce",
                          "notes": "Umami lift."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "shaoxing wine",
                          "notes": "Splashed onto hot wok rim for aroma."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "cornstarch",
                          "notes": "Velvets the beef."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Toasted."
                        },
                        {
                          "amount": 3,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "High-smoke-point neutral oil."
                        }
                      ],
                      "instructions": [
                        "Step 1: Marinate beef. Toss sliced flank steak with 1 tbsp soy sauce, 1 tsp cornstarch, and 1 tsp vegetable oil; marinate 15 minutes.",
                        "Step 2: Mix sauce. Combine remaining 1 tbsp soy sauce, dark soy sauce, oyster sauce, and 1 tsp toasted sesame oil.",
                        "Step 3: Sear beef. Heat 1.5 tbsp vegetable oil in a blazing hot wok. Lay beef flat, sear 45 seconds, flip, and cook 30 seconds more until 80% done. Transfer to a plate.",
                        "Step 4: Char aromatics and noodles. Add remaining oil. Stir-fry onion, ginger, garlic, and scallion whites 1 minute until lightly charred at edges. Add flat rice noodles in an even layer and let sear undisturbed 45 seconds to build wok hei.",
                        "Step 5: Season and toss carefully. Splash Shaoxing wine around the rim, drizzle in the soy sauce mixture, and gently lift and toss noodles with tongs or spatula so they color evenly without tearing.",
                        "Step 6: Finish quickly. Return beef with juices, toss in bean sprouts and scallion greens for 30 seconds so sprouts stay snappy, and serve immediately."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "lunch",
                          "noodles"
                        ],
                        "cookingMethods": [
                          "stir-frying",
                          "searing"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "shellfish",
                        "wheat",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.2893,
                        "Water": 0.2357,
                        "Earth": 0.3036,
                        "Air": 0.1714
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Saturn",
                          "Mercury"
                        ],
                        "signs": [
                          "Virgo",
                          "Capricorn"
                        ],
                        "lunarPhases": [
                          "New Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 740,
                        "proteinG": 31,
                        "carbsG": 94,
                        "fatG": 25,
                        "fiberG": 5
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.79,
                        "Essence": 5.03,
                        "Matter": 5.72,
                        "Substance": 5.21
                      },
                      "thermodynamicProperties": {
                        "heat": 0.0829,
                        "entropy": 0.3939,
                        "reactivity": 2.0824,
                        "gregsEnergy": -0.7374,
                        "kalchm": 0.0526,
                        "monica": -0.1202
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "dark soy sauce",
                          "substituteOptions": [
                            "regular soy sauce plus 1/2 tsp dark brown sugar"
                          ]
                        },
                        {
                          "originalIngredient": "shaoxing wine",
                          "substituteOptions": [
                            "dry sherry"
                          ]
                        }
                      ]
                    },
                    {
                      "id": "chinese-dinner-all-sichuan-dry-fried-green-beans",
                      "name": "Sichuan Dry-Fried Green Beans",
                      "description": "Blistered, wrinkled green beans wok-seared until sweet and smoky, then tossed with savory minced pork, garlic, ginger, toasted Sichuan peppercorns, dried chili warmth, and soy sauce.",
                      "details": {
                        "cuisine": "Chinese",
                        "prepTimeMinutes": 15,
                        "cookTimeMinutes": 15,
                        "baseServingSize": 4,
                        "spiceLevel": "Medium",
                        "season": [
                          "all"
                        ]
                      },
                      "ingredients": [
                        {
                          "amount": 1,
                          "unit": "lb",
                          "name": "green beans",
                          "notes": "Ends trimmed, dried thoroughly to prevent oil spatter."
                        },
                        {
                          "amount": 4,
                          "unit": "oz",
                          "name": "ground pork",
                          "notes": "Crumbled finely until deeply browned and crispy."
                        },
                        {
                          "amount": 4,
                          "unit": "cloves",
                          "name": "garlic",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 1,
                          "unit": "tbsp",
                          "name": "fresh ginger",
                          "notes": "Finely minced."
                        },
                        {
                          "amount": 0.5,
                          "unit": "cup",
                          "name": "scallions",
                          "notes": "Thinly sliced."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sichuan peppercorns",
                          "notes": "Lightly toasted and coarsely crushed for floral tingle."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "red pepper flakes",
                          "notes": "Or 5 whole dried red chilies."
                        },
                        {
                          "amount": 1.5,
                          "unit": "tbsp",
                          "name": "soy sauce",
                          "notes": "Low-sodium."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "rice vinegar",
                          "notes": "Brightens the rich pork and beans."
                        },
                        {
                          "amount": 0.5,
                          "unit": "tsp",
                          "name": "granulated sugar",
                          "notes": "Balances salt and spice."
                        },
                        {
                          "amount": 1,
                          "unit": "tsp",
                          "name": "sesame oil",
                          "notes": "Finished off heat."
                        },
                        {
                          "amount": 2,
                          "unit": "tbsp",
                          "name": "vegetable oil",
                          "notes": "For blistering the beans."
                        }
                      ],
                      "instructions": [
                        "Step 1: Dry-fry the green beans. Heat 1.5 tbsp oil in a wok over medium-high heat. Add thoroughly dry green beans and toss occasionally for 7 to 9 minutes until skins blister, pucker, and turn deeply browned in spots. Transfer out.",
                        "Step 2: Crisp the pork. Add remaining 1/2 tbsp oil to the wok. Fry ground pork over medium-high heat for 3 minutes until rendered and crisp.",
                        "Step 3: Bloom spices. Add garlic, ginger, Sichuan peppercorns, red pepper flakes, and scallion whites; stir-fry 45 seconds until intoxicatingly fragrant.",
                        "Step 4: Recombine and glaze. Return the blistered green beans. Add soy sauce, rice vinegar, and sugar; toss briskly over high heat for 1 minute until evenly coated and glistening.",
                        "Step 5: Finish off heat with sesame oil and scallion greens. Serve warm as a vibrant main or shared table side with steamed rice."
                      ],
                      "classifications": {
                        "mealType": [
                          "dinner",
                          "side dish"
                        ],
                        "cookingMethods": [
                          "stir-frying"
                        ]
                      },
                      "allergens": [
                        "soy",
                        "wheat",
                        "sesame"
                      ],
                      "elementalProperties": {
                        "Fire": 0.3542,
                        "Water": 0.225,
                        "Earth": 0.2458,
                        "Air": 0.175
                      },
                      "astrologicalAffinities": {
                        "planets": [
                          "Sun",
                          "Mars"
                        ],
                        "signs": [
                          "Aries",
                          "Leo"
                        ],
                        "lunarPhases": [
                          "Full Moon"
                        ]
                      },
                      "nutritionPerServing": {
                        "calories": 194,
                        "proteinG": 11,
                        "carbsG": 12,
                        "fatG": 12,
                        "fiberG": 4
                      },
                      "alchemicalProperties": {
                        "Spirit": 4.62,
                        "Essence": 4.54,
                        "Matter": 4.21,
                        "Substance": 3.97
                      },
                      "thermodynamicProperties": {
                        "heat": 0.1202,
                        "entropy": 0.4382,
                        "reactivity": 2.9175,
                        "gregsEnergy": -1.1584,
                        "kalchm": 11.1752,
                        "monica": 0.1645
                      },
                      "substitutions": [
                        {
                          "originalIngredient": "ground pork",
                          "substituteOptions": [
                            "minced shiitake mushrooms",
                            "crumbled firm tofu"
                          ]
                        },
                        {
                          "originalIngredient": "sichuan peppercorns",
                          "substituteOptions": [
                            "cracked black pepper plus a tiny pinch of coriander"
                          ]
                        }
                      ]
                    }
        ],
      spring: [],
      summer: [],
      autumn: [],
      winter: [],
    },
    dessert: {
      all: [
        {
          "name": "Authentic Egg Custard Tarts (Dan Tat)",
          "description": "A staple of Cantonese dim sum, combining Western pastry techniques with Chinese custard. The crust must be a highly laminated, flaky puff pastry (or a shortcrust cookie base in some regions), cradling a glassy, barely-set, brilliant yellow egg custard.",
          "details": {
            "cuisine": "Chinese (Cantonese)",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 20,
            "baseServingSize": 12,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "sheet",
              "name": "puff pastry or shortcrust pastry",
              "notes": "Rolled and cut to fit tartlet tins."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the custard."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "hot water",
              "notes": "To dissolve the sugar."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "evaporated milk",
              "notes": "Provides richness without the heaviness of cream."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Beaten gently."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Optional, but common."
            }
          ],
          "instructions": [
            "Step 1: The Syrup. Dissolve the sugar in the hot water. Let it cool completely to room temperature. If you pour hot syrup into eggs, they will scramble.",
            "Step 2: The Custard Base. In a bowl, whisk the eggs, evaporated milk, and vanilla. Slowly pour in the cooled sugar syrup while whisking.",
            "Step 3: The Strain (Crucial). Strain the custard mixture through a fine-mesh sieve into a pouring jug. This removes chalazae and any unmixed egg white, ensuring a glass-smooth set.",
            "Step 4: Prep the tins. Preheat oven to 400°F (200°C). Press the pastry circles into individual metal tartlet tins.",
            "Step 5: Fill. Pour the custard into the pastry shells, filling them about 80% full.",
            "Step 6: Bake Phase 1. Bake for 10-12 minutes until the edges of the pastry begin to brown.",
            "Step 7: Bake Phase 2. Reduce the oven temperature to 350°F (175°C). Crack the oven door open slightly (to prevent the custard from boiling and puffing up, which ruins the smooth surface). Bake for another 10 minutes until the custard is just set but still jiggles in the center.",
            "Step 8: Cool slightly before unmolding. They are best served warm."
          ],
          "classifications": {
            "mealType": [
              "dim sum",
              "dessert",
              "baking"
            ],
            "cookingMethods": [
              "whisking",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
            "Earth": 0.25,
            "Air": 0.25
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Sun"
            ],
            "signs": [
              "Taurus",
              "Leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 210,
            "proteinG": 4,
            "carbsG": 22,
            "fatG": 12,
            "fiberG": 0,
            "sodiumMg": 110,
            "sugarG": 10,
            "vitamins": [
              "Vitamin A",
              "Vitamin D"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":1.54,"Essence":2.12,"Matter":2.06,"Substance":1.88},
          thermodynamicProperties: {"heat":0.0501,"entropy":0.2622,"reactivity":1.988,"gregsEnergy":-0.4711,"kalchm":0.6586,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "evaporated milk",
              "substituteOptions": [
                "whole milk (custard will be slightly less rich)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Eight Treasure Rice Pudding (Ba Bao Fan)",
          "description": "A highly decorative, ceremonial dessert served at Lunar New Year. Sticky glutinous rice is steamed with sugar and lard/oil, then molded in a bowl lined with exactly eight types of dried fruits, nuts, and seeds (representing fortune), filled with red bean paste, and steamed again to set the structure.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 45,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "winter",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "short-grain glutinous rice (sweet rice)",
              "notes": "Soaked overnight."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "pork lard or coconut oil",
              "notes": "Mixed into the cooked rice for gloss and flavor."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "Mixed into the cooked rice."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "sweetened red bean paste",
              "notes": "The hidden center."
            },
            {
              "amount": 8,
              "unit": "types",
              "name": "dried fruits and nuts ('Treasures')",
              "notes": "E.g., jujubes (red dates), lotus seeds, goji berries, candied winter melon, pumpkin seeds, walnuts, raisins, dried apricots."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "water",
              "notes": "For the finishing syrup."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "sugar",
              "notes": "For the finishing syrup."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cornstarch",
              "notes": "For the finishing syrup."
            }
          ],
          "instructions": [
            "Step 1: Steam the rice. Drain the soaked sticky rice. Steam it in a basket lined with cheesecloth for 30 minutes until fully cooked and translucent.",
            "Step 2: Season the rice. While the rice is still piping hot, transfer it to a bowl and fold in the lard/coconut oil and 1/2 cup sugar until completely absorbed and glossy.",
            "Step 3: The Architecture. Generously grease a medium-sized, heatproof, dome-shaped bowl. Arrange the 'eight treasures' (dried fruits and nuts) in a decorative, geometric pattern on the bottom and sides of the bowl. This will be the top when unmolded.",
            "Step 4: Layering. Carefully press a layer of the warm sticky rice into the bowl over the decorations, making a well in the center.",
            "Step 5: The Center. Fill the well with the red bean paste.",
            "Step 6: Seal. Cover the bean paste with the remaining sticky rice, pressing down firmly to compact the entire pudding so it holds its shape.",
            "Step 7: Second Steam. Place the bowl back into the steamer and steam for another 15 minutes to fuse everything together.",
            "Step 8: The Glaze. While steaming, boil the water, 2 tbsp sugar, and cornstarch slurry to make a clear, sweet glaze.",
            "Step 9: Unmold and Serve. Invert a serving plate over the bowl and carefully flip it over. Lift off the bowl to reveal the jewel-encrusted dome. Pour the clear glaze over the top and serve hot."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "holiday",
              "sweet"
            ],
            "cookingMethods": [
              "steaming",
              "molding"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.3,
            "Earth": 0.5,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Jupiter",
              "Venus"
            ],
            "signs": [
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 6,
            "carbsG": 85,
            "fatG": 8,
            "fiberG": 4,
            "sodiumMg": 10,
            "sugarG": 35,
            "vitamins": [
              "Vitamin C",
              "B Vitamins"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":1.92,"Essence":2.94,"Matter":3.18,"Substance":2.96},
          thermodynamicProperties: {"heat":0.0371,"entropy":0.2604,"reactivity":1.5656,"gregsEnergy":-0.3705,"kalchm":0.0847,"monica":0.3344},
          "substitutions": [
            {
              "originalIngredient": "pork lard",
              "substituteOptions": [
                "coconut oil (vegan)"
              ]
            },
            {
              "originalIngredient": "red bean paste",
              "substituteOptions": [
                "lotus seed paste",
                "black sesame paste"
              ]
            }
          ]
        },
        {
          "name": "Authentic Mango Pomelo Sago",
          "description": "A modern Hong Kong dessert soup utilizing suspended carbohydrate pearls (sago) in a tropical fluid matrix. The alchemy involves balancing the thick, sweet puree of mango and coconut milk with the acidic, bursting vesicles of pomelo citrus.",
          "details": {
            "cuisine": "Chinese (Hong Kong)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "small sago pearls (tapioca pearls)",
              "notes": "Must be boiled until translucent."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "ripe mangoes",
              "notes": "Two pureed, one diced for texture."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "coconut milk",
              "notes": "Provides richness."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "evaporated milk",
              "notes": "Thins the puree and adds dairy sweetness."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "simple syrup or condensed milk",
              "notes": "To taste, depending on the sweetness of the mangoes."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "pomelo segments",
              "notes": "Separated into individual teardrop-shaped vesicles (juice sacs). Grapefruit can be used if pomelo is unavailable."
            }
          ],
          "instructions": [
            "Step 1: Boil the Sago. Bring a large pot of water to a rolling boil. Stir in the sago pearls. Boil for 10 minutes. Turn off the heat, cover, and let sit for another 10 minutes until the pearls are completely translucent with no white dots in the center.",
            "Step 2: Rinse. Drain the sago in a fine-mesh sieve and rinse thoroughly under cold running water to remove the excess starch. This stops the cooking and prevents them from clumping. Set aside in a bowl of cold water.",
            "Step 3: The Puree. Cube the flesh of two mangoes. Place them in a blender with the coconut milk, evaporated milk, and simple syrup. Blend until completely smooth and thick.",
            "Step 4: Prep the texture. Dice the remaining mango. Carefully separate the pomelo flesh into individual little sacs.",
            "Step 5: Assemble. In a large serving bowl or individual glasses, combine the chilled mango puree, the drained sago pearls, the diced mango, and the pomelo sacs.",
            "Step 6: Chill. Stir gently to combine. Refrigerate for at least 1 hour before serving. It must be served ice cold."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "soup",
              "sweet"
            ],
            "cookingMethods": [
              "boiling",
              "blending",
              "chilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.65,
            "Earth": 0.2,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Venus"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 4,
            "carbsG": 52,
            "fatG": 12,
            "fiberG": 4,
            "sodiumMg": 45,
            "sugarG": 38,
            "vitamins": [
              "Vitamin C",
              "Vitamin A"
            ],
            "minerals": [
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":1.35,"Essence":3.17,"Matter":1.91,"Substance":1.64},
          thermodynamicProperties: {"heat":0.031,"entropy":0.1287,"reactivity":3.3683,"gregsEnergy":-0.4024,"kalchm":7.5022,"monica":0.2014},
          "substitutions": [
            {
              "originalIngredient": "pomelo",
              "substituteOptions": [
                "pink grapefruit"
              ]
            },
            {
              "originalIngredient": "evaporated milk",
              "substituteOptions": [
                "extra coconut milk or almond milk (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Sesame Balls (Jian Dui)",
          "description": "A masterpiece of deep-fried pastry physics. A dough made of glutinous rice flour expands drastically when fried, creating a massive, hollow, balloon-like interior lined with chewy mochi, encasing a small center of sweet red bean paste, with a rigid, seed-crusted exterior.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "glutinous rice flour (sweet rice flour)",
              "notes": "Essential for the chewy texture and expansion."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "brown sugar or slab sugar",
              "notes": "Dissolved in boiling water to bind the dough."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "boiling water",
              "notes": "Must be hot to partially cook the rice flour during mixing."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "sweetened red bean paste",
              "notes": "Rolled into small balls for the filling."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "white sesame seeds",
              "notes": "For coating."
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "neutral oil",
              "notes": "For deep frying."
            }
          ],
          "instructions": [
            "Step 1: The Syrup. Dissolve the sugar in the boiling water.",
            "Step 2: The Dough. Place the glutinous rice flour in a bowl. Slowly pour the hot sugar water into the flour, stirring continuously with chopsticks. Once cool enough to handle, knead it into a smooth, pliable dough. If it's too crumbly, add a teaspoon of hot water; if too sticky, add a little flour.",
            "Step 3: Shaping. Pinch off a ping-pong sized piece of dough. Roll it into a ball, then use your thumb to press a deep indentation into it, forming a cup.",
            "Step 4: Filling. Place a small ball of red bean paste into the cup. Carefully pinch the dough closed around the filling and roll it between your palms until perfectly smooth. There must be NO cracks, or they will explode in the oil.",
            "Step 5: Coating. Dip the dough ball very quickly into a bowl of water, then roll it in the sesame seeds, pressing firmly so the seeds adhere to the dough.",
            "Step 6: The Fry (Crucial Technique). Heat the oil to only 275°F-300°F (135°C-150°C). It must be a low temperature to start. Carefully drop the balls in.",
            "Step 7: The Expansion. As they fry, they will begin to float. Use a spatula to gently but firmly press the balls down against the side of the wok. This pressing action forces the air inside to expand, causing the ball to balloon up to 3 times its original size.",
            "Step 8: Finish. Once they are fully expanded and golden brown, increase the heat for 30 seconds to crisp the outside. Remove and drain."
          ],
          "classifications": {
            "mealType": [
              "dim sum",
              "dessert",
              "snack",
              "vegan"
            ],
            "cookingMethods": [
              "kneading",
              "filling",
              "deep-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.3,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Uranus"
            ],
            "signs": [
              "Taurus",
              "Aquarius"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 6,
            "carbsG": 52,
            "fatG": 18,
            "fiberG": 3,
            "sodiumMg": 10,
            "sugarG": 24,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":1.43,"Essence":2.26,"Matter":2.28,"Substance":1.93},
          thermodynamicProperties: {"heat":0.0441,"entropy":0.2446,"reactivity":1.6657,"gregsEnergy":-0.3634,"kalchm":0.4521,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "red bean paste",
              "substituteOptions": [
                "lotus seed paste",
                "black sesame paste"
              ]
            }
          ]
        },
        {
          "name": "Authentic Tangyuan (Glutinous Rice Balls in Syrup)",
          "description": "A ceremonial dessert eaten during the Lantern Festival symbolizing family unity. The alchemy involves creating an emulsion of black sesame, sugar, and solid fat (lard), freezing it, and wrapping it in glutinous rice dough. When boiled, the fat melts, creating a liquid, molten lava center within a chewy mochi-like shell.",
          "details": {
            "cuisine": "Chinese",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "black sesame seeds",
              "notes": "Toasted and ground into a fine powder."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the filling."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "pork lard or solid coconut oil",
              "notes": "Crucial. Must be solid at room temperature to create the molten center effect."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "glutinous rice flour",
              "notes": "For the dough."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "warm water",
              "notes": "To hydrate the dough."
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "water",
              "notes": "For the soup base."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "rock sugar or osmanthus syrup",
              "notes": "To sweeten the soup base."
            },
            {
              "amount": 1,
              "unit": "piece",
              "name": "fresh ginger",
              "notes": "Sliced, infused into the soup base."
            }
          ],
          "instructions": [
            "Step 1: The Molten Filling. In a food processor, blend the toasted black sesame seeds and sugar into a paste. Add the solid lard (or coconut oil) and pulse until it forms a cohesive, fatty dough. Roll this mixture into small, marble-sized balls. Freeze them for 30 minutes until rock solid.",
            "Step 2: The Dough. Mix the glutinous rice flour and warm water. Knead into a smooth, play-dough-like consistency. It should not stick to your hands.",
            "Step 3: Wrapping. Pinch off a piece of dough slightly larger than the filling balls. Flatten it into a disc. Place a frozen sesame ball in the center. Carefully stretch and pinch the dough around the filling to seal it completely. Roll it smoothly between your palms.",
            "Step 4: The Soup. In a pot, bring the 4 cups of water, rock sugar, and ginger slices to a boil. Simmer for 5 minutes to infuse the ginger.",
            "Step 5: Boil the Tangyuan. Gently drop the filled rice balls into the gently boiling soup. Stir carefully to prevent them from sticking to the bottom.",
            "Step 6: The Float. Cook until the balls float to the surface (about 3-5 minutes), then simmer for 1 more minute to ensure the fat inside has melted into liquid.",
            "Step 7: Serve hot. Place 3-4 balls in a small bowl and ladle the sweet ginger broth over them. Warn diners that the center is molten hot."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "sweet",
              "holiday"
            ],
            "cookingMethods": [
              "freezing",
              "kneading",
              "boiling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.5,
            "Earth": 0.3,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Venus"
            ],
            "signs": [
              "Cancer",
              "Libra"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 350,
            "proteinG": 6,
            "carbsG": 45,
            "fatG": 16,
            "fiberG": 3,
            "sodiumMg": 5,
            "sugarG": 18,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.36,"Essence":3.41,"Matter":3.17,"Substance":2.84},
          thermodynamicProperties: {"heat":0.0524,"entropy":0.2507,"reactivity":2.1205,"gregsEnergy":-0.4793,"kalchm":0.6622,"monica":0.2014},
          "substitutions": [
            {
              "originalIngredient": "pork lard",
              "substituteOptions": [
                "coconut oil (solid, refined to avoid strong coconut flavor)",
                "butter"
              ]
            },
            {
              "originalIngredient": "black sesame",
              "substituteOptions": [
                "crushed peanuts",
                "red bean paste (no fat required for this)"
              ]
            }
          ]
        },
      ],
      spring: [],
      summer: [],
      autumn: [],
      winter: [],
    },
  },
  cookingTechniques: [
    {
      name: "Stir-Frying",
      description: "Quick cooking in a wok over high heat with constant motion",
      elementalProperties: { Fire: 0.6, Air: 0.2, Earth: 0.1, Water: 0.1 },
      toolsRequired: ["wok", "wok spatula", "high BTU burner"],
      bestFor: ["vegetables", "thinly sliced meats", "noodles", "rice"],
    },
    {
      name: "Steaming",
      description:
        "Gentle cooking with steam that preserves nutrients and delicate flavors",
      elementalProperties: { Water: 0.7, Air: 0.2, Earth: 0.1, Fire: 0.0 },
      toolsRequired: ["bamboo steamer", "wok or pot", "parchment paper"],
      bestFor: ["seafood", "vegetables", "dumplings", "delicate proteins"],
    },
    {
      name: "Red Cooking",
      description:
        "Slow braising in a soy sauce-based liquid with spices and aromatics",
      elementalProperties: { Water: 0.4, Earth: 0.3, Fire: 0.2, Air: 0.1 },
      toolsRequired: ["clay pot", "heavy-bottomed pot", "ladle"],
      bestFor: ["tough cuts of meat", "tofu", "eggs", "vegetables"],
    },
    {
      name: "Dry-Frying",
      description:
        "Frying without batter in minimal oil until ingredients become dry and crispy",
      elementalProperties: { Fire: 0.7, Earth: 0.2, Air: 0.1, Water: 0.0 },
      toolsRequired: ["wok", "fine mesh strainer", "slotted spoon"],
      bestFor: ["green beans", "beef", "tofu", "mushrooms"],
    },
    {
      name: "Velveting",
      description:
        "Marinating protein in egg white and cornstarch, then blanching before cooking",
      elementalProperties: { Water: 0.5, Air: 0.3, Earth: 0.1, Fire: 0.1 },
      toolsRequired: ["bowl", "strainer", "pot", "thermometer"],
      bestFor: ["chicken", "beef", "seafood", "pork"],
    },
  ],
  regionalCuisines: {
    cantonese: {
      name: "Cantonese Cuisine",
      description:
        "Light, fresh flavors that highlight natural tastes of ingredients, with an emphasis on steaming and stir-frying",
      signature: ["dim sum", "steamed fish", "char siu", "wonton noodles"],
      elementalProperties: { Water: 0.4, Earth: 0.3, Air: 0.2, Fire: 0.1 },
      astrologicalInfluences: ["Venus", "Moon", "Libra"],
      seasonality: "all",
    },
    sichuan: {
      name: "Sichuan Cuisine",
      description:
        "Bold, spicy flavors featuring Sichuan peppercorns' numbing sensation (málà) and complex layering of flavors",
      signature: [
        "mapo tofu",
        "kung pao chicken",
        "dan dan noodles",
        "hot pot",
      ],
      elementalProperties: { Fire: 0.7, Earth: 0.2, Water: 0.1, Air: 0.0 },
      astrologicalInfluences: ["Mars", "Pluto", "Scorpio"],
      seasonality: "all",
    },
    shandong: {
      name: "Shandong Cuisine",
      description:
        "One of China's oldest cuisines, featuring fresh seafood, quick frying, and clear soups",
      signature: [
        "braised sea cucumber",
        "sweet and sour carp",
        "Dezhou chicken",
      ],
      elementalProperties: { Water: 0.4, Earth: 0.3, Fire: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Jupiter", "Saturn", "Capricorn"],
      seasonality: "all",
    },
    jiangsu: {
      name: "Jiangsu Cuisine",
      description:
        "Refined, artistically presented cuisine emphasizing seasonal ingredients and precise cutting techniques",
      signature: [
        "Nanjing salted duck",
        "sweet and sour mandarin fish",
        "beggar's chicken",
      ],
      elementalProperties: { Water: 0.4, Air: 0.3, Earth: 0.2, Fire: 0.1 },
      astrologicalInfluences: ["Mercury", "Venus", "Gemini"],
      seasonality: "all",
    },
  },
  elementalProperties: derivedProfiles.cuisines.Chinese.elementalProperties,
};

export default chinese;
