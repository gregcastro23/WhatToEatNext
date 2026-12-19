// src/data/cuisines/indian.ts
import derivedProfiles from "./derivedProfiles.json";

export const indian = {
  id: "indian",
  name: "Indian",
  description:
    "Traditional Indian cuisine spanning diverse regional specialties, spice blends, and cooking techniques",
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Masala Dosa",
          "description": "A marvel of South Indian fermentation. A batter of rice and black lentils (urad dal) is fermented for 12+ hours to develop complex lactic acid tang and carbonation. When spread on a hot griddle, the proteins and starches Maillard-caramelize into a shatteringly crisp, paper-thin crepe that encases a soft, turmeric-stained potato mash.",
          "details": {
            "cuisine": "Indian (South)",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "parboiled rice",
              "notes": "Must be idli/dosa rice."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "whole skinless urad dal",
              "notes": "Black lentils."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "fenugreek seeds",
              "notes": "Aids in fermentation and color."
            },
            {
              "amount": 3,
              "unit": "medium",
              "name": "potatoes",
              "notes": "Boiled and mashed for the masala filling."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
              "notes": "Sliced for the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "mustard seeds",
              "notes": "For tempering."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "turmeric",
              "notes": "For color."
            },
            {
              "amount": 1,
              "unit": "sprig",
              "name": "curry leaves",
              "notes": "Essential aromatic."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "ghee or neutral oil",
              "notes": "For the griddle."
            }
          ],
          "instructions": [
            "Step 1: The Soak. Soak rice and dal separately with fenugreek for 6 hours.",
            "Step 2: The Grind. Grind dal into a fluffy paste, then grind rice into a slightly gritty paste. Combine.",
            "Step 3: The Fermentation. Add salt. Cover and ferment in a warm place for 12 hours until the batter doubles and smells sour.",
            "Step 4: The Masala. Sauté mustard seeds, curry leaves, onions, and turmeric. Add mashed potatoes and salt. Mix well. Set aside.",
            "Step 5: The Dosa. Heat a flat cast-iron griddle. Pour a ladle of batter in the center and spread in a thin spiral motion to the edges.",
            "Step 6: The Crisp. Drizzle ghee around the edges. Cook over medium-high until the bottom is deeply golden and crispy.",
            "Step 7: Assemble. Place a scoop of potato masala in the center. Fold the dosa over and serve immediately with coconut chutney and sambar."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "lunch",
              "dinner",
              "vegan"
            ],
            "cookingMethods": [
              "fermenting",
              "griddling"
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
              "Sun"
            ],
            "signs": [
              "Gemini",
              "Leo"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 9,
            "carbsG": 65,
            "fatG": 14,
            "fiberG": 6,
            "sodiumMg": 550,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C",
              "B Vitamins"
            ],
            "minerals": [
              "Iron",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":3.32,"Essence":3.9,"Matter":4.6,"Substance":4.22},
          thermodynamicProperties: {"heat":0.0611,"entropy":0.3533,"reactivity":1.7666,"gregsEnergy":-0.563,"kalchm":0.0223,"monica":0.4842},
          "substitutions": [
            {
              "originalIngredient": "urad dal",
              "substituteOptions": [
                "moong dal (milder)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Aloo Paratha",
          "description": "The quintessential North Indian breakfast. A whole wheat unleavened dough (atta) is used to encapsulate a heavily spiced, citrusy potato mash. The alchemy involves rolling the two layers together without tearing, ensuring the potato filling reaches the absolute edges of the bread.",
          "details": {
            "cuisine": "Indian (North)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "whole wheat flour (atta)",
              "notes": "Must be finely milled Indian atta."
            },
            {
              "amount": 3,
              "unit": "medium",
              "name": "potatoes",
              "notes": "Boiled, peeled, and mashed smooth."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "amchur (dried mango powder)",
              "notes": "Provides essential sourness."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "roasted cumin powder",
              "notes": "Warmth."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "garam masala",
              "notes": "Complexity."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "green chilies",
              "notes": "Finely minced."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh cilantro",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "ghee or butter",
              "notes": "For roasting on the tawa."
            }
          ],
          "instructions": [
            "Step 1: The Dough. Mix flour, water, and a pinch of salt. Knead into a soft, elastic dough. Rest for 20 minutes.",
            "Step 2: The Filling. Mix mashed potatoes with amchur, cumin, garam masala, chilies, cilantro, and salt. It must be completely smooth.",
            "Step 3: The Stuffing. Take a ball of dough, flatten it. Place a ball of potato filling in the center. Pinch the edges of the dough over the filling to seal it completely.",
            "Step 4: The Roll. Flatten the stuffed ball. Gently roll it out into an 8-inch circle. If the dough tears, use a little dry flour to seal.",
            "Step 5: The Roast. Heat a tawa or skillet. Cook the paratha for 1 minute per side until brown spots appear. Apply ghee generously to both sides and fry until crispy and golden.",
            "Step 6: Serve hot with a massive knob of white butter and spicy mango pickle."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "lunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "kneading",
              "griddling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.1,
            "Earth": 0.6,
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
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 8,
            "carbsG": 62,
            "fatG": 18,
            "fiberG": 8,
            "sodiumMg": 480,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":1.75,"Essence":3.47,"Matter":3.55,"Substance":3.06},
          thermodynamicProperties: {"heat":0.0262,"entropy":0.2093,"reactivity":1.4241,"gregsEnergy":-0.2719,"kalchm":0.0726,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "atta",
              "substituteOptions": [
                "whole wheat pastry flour"
              ]
            },
            {
              "originalIngredient": "ghee",
              "substituteOptions": [
                "neutral oil (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Idli Sambar",
          "description": "A paradigm of South Indian health and fermentation. Idlis are feather-light, steamed fermented cakes of rice and dal, engineered for maximum digestibility. They are paired with Sambar, a complex, tamarind-based vegetable and lentil stew characterized by a unique toasted spice profile.",
          "details": {
            "cuisine": "Indian (South)",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "idli rice",
              "notes": "Short grain, parboiled."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "split skinless urad dal",
              "notes": "Fermentation engine."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "toor dal (pigeon peas)",
              "notes": "For the sambar base."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "sambar powder",
              "notes": "Toasted and ground coriander, fenugreek, and chilies."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "tamarind paste",
              "notes": "Provides the essential tartness."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "mixed vegetables",
              "notes": "Drumstick, carrot, pumpkin, pearl onions."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "mustard seeds",
              "notes": "For tempering."
            },
            {
              "amount": 1,
              "unit": "sprig",
              "name": "curry leaves",
              "notes": "Essential."
            }
          ],
          "instructions": [
            "Step 1: Ferment the Idlis. (Same as Dosa, but grind dal very fluffy and rice into a coarse semolina texture). Steam in idli molds for 10-12 minutes.",
            "Step 2: Cook the lentils. Pressure cook toor dal with turmeric and water until mushy.",
            "Step 3: The Sambar Base. Boil the mixed vegetables in tamarind water with sambar powder and salt until tender.",
            "Step 4: Combine. Add the cooked, mashed dal to the vegetable broth. Simmer for 10 minutes to meld flavors.",
            "Step 5: The Tadka (Tempering). Heat oil, crackle mustard seeds, add dried red chilies and curry leaves. Pour this hot mixture into the sambar. Cover immediately to trap the aromatics.",
            "Step 6: Serve the soft idlis submerged in the hot sambar."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "vegan",
              "vegetarian"
            ],
            "cookingMethods": [
              "fermenting",
              "steaming",
              "boiling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.4,
            "Earth": 0.25,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Jupiter"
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
            "calories": 350,
            "proteinG": 16,
            "carbsG": 62,
            "fatG": 6,
            "fiberG": 12,
            "sodiumMg": 650,
            "sugarG": 4,
            "vitamins": [
              "Folate",
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":3.3,"Essence":2.99,"Matter":3.29,"Substance":3.07},
          thermodynamicProperties: {"heat":0.1049,"entropy":0.4243,"reactivity":2.3523,"gregsEnergy":-0.8932,"kalchm":0.8635,"monica":-0.0754},
          "substitutions": [
            {
              "originalIngredient": "idli rice",
              "substituteOptions": [
                "quinoa (for a modern high-protein version)"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Authentic Poha (Spiced Flattened Rice)",
          "description": "A rapid, light breakfast from Maharashtra. It utilizes flattened parboiled rice (poha) which requires zero boiling; it is hydrated by a brief rinse and then steamed in its own residual moisture alongside a turmeric and mustard seed tempering.",
          "details": {
            "cuisine": "Indian (West)",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 10,
            "baseServingSize": 2,
            "spiceLevel": "Mild-Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "thick flattened rice (poha)",
              "notes": "Must be the thick variety; thin poha will turn to mush."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "onion",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "potato",
              "notes": "Diced into very small 1/4-inch cubes."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "peanuts",
              "notes": "Raw."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "mustard seeds",
              "notes": "For tempering."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "turmeric",
              "notes": "For the brilliant yellow color."
            },
            {
              "amount": 1,
              "unit": "sprig",
              "name": "curry leaves",
              "notes": "Essential."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lemon juice",
              "notes": "Freshly squeezed."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "sugar",
              "notes": "To balance the acidity."
            }
          ],
          "instructions": [
            "Step 1: The Rinse. Place poha in a colander. Rinse under cold water for 30 seconds. Drain and let it sit. Do not soak. It should become soft but remain as individual grains.",
            "Step 2: Tempering. Heat oil in a skillet. Fry peanuts until golden. Add mustard seeds until they pop. Add curry leaves and chilies.",
            "Step 3: Sauté. Add the tiny potato cubes and fry until tender. Add the onions and sauté until translucent.",
            "Step 4: The Color. Stir in the turmeric, salt, and sugar.",
            "Step 5: Combine. Add the hydrated poha to the skillet. Toss gently with a spatula. Cover and cook on the lowest heat for 2 minutes to steam through.",
            "Step 6: Finish. Turn off heat. Stir in the lemon juice and garnish heavily with fresh cilantro and sev (crispy chickpea noodles)."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "vegan",
              "vegetarian"
            ],
            "cookingMethods": [
              "steaming",
              "tempering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.15,
            "Earth": 0.45,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Mercury",
              "Earth"
            ],
            "signs": [
              "Virgo",
              "Gemini"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 310,
            "proteinG": 6,
            "carbsG": 55,
            "fatG": 10,
            "fiberG": 4,
            "sodiumMg": 380,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "B1"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":3.65,"Essence":3.62,"Matter":4.04,"Substance":3.77},
          thermodynamicProperties: {"heat":0.0893,"entropy":0.4048,"reactivity":2.0209,"gregsEnergy":-0.7286,"kalchm":0.2833,"monica":0.0078},
          "substitutions": [
            {
              "originalIngredient": "flattened rice",
              "substituteOptions": [
                "quinoa flakes"
              ]
            }
          ]
        },
      ],
    },
    lunch: {
      all: [
        {
          "name": "Authentic Dal Tadka",
          "description": "A foundational study in pulse preparation and aromatic layering. Yellow lentils are boiled to a smooth, creamy puree, then finished with a 'tadka' (tempering) of whole spices and aromatics sizzled in ghee, which is poured over the dal just before serving to preserve the volatile oils.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "yellow lentils (Toor Dal or Moong Dal)",
              "notes": "Rinsed well."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "turmeric",
              "notes": "Added during boiling."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "ghee",
              "notes": "For the tempering. Essential for authentic flavor."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin seeds",
              "notes": "Whole."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Finely minced."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "dried red chilies",
              "notes": "For the tadka."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "Kashmiri red chili powder",
              "notes": "For the vibrant red oil color."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "asafoetida (hing)",
              "notes": "Aids digestion and adds umami funk."
            }
          ],
          "instructions": [
            "Step 1: Boil. Pressure cook or boil the lentils with turmeric and salt until they are completely soft and mushy. Whisk until smooth.",
            "Step 2: Simmer. Adjust consistency with water and simmer gently while you prepare the tempering.",
            "Step 3: The Tadka. In a small pan, heat the ghee until smoking. Add the cumin seeds; they should sizzle instantly. Add the dried red chilies and garlic. Fry until garlic is golden.",
            "Step 4: The Color. Turn off the heat. Immediately stir in the red chili powder and hing (this prevent them from burning).",
            "Step 5: The Infusion. Pour the hot, sizzling tadka directly into the simmering dal. Cover the pot immediately for 2 minutes to trap the smoke and aromatics. Garnish with cilantro."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "vegetarian"
            ],
            "cookingMethods": [
              "boiling",
              "tempering"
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
              "Sun",
              "Mars"
            ],
            "signs": [
              "Leo",
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 280,
            "proteinG": 14,
            "carbsG": 35,
            "fatG": 12,
            "fiberG": 10,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Folate",
              "Vitamin B1"
            ],
            "minerals": [
              "Iron",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":2.75,"Essence":2.99,"Matter":3.52,"Substance":3.32},
          thermodynamicProperties: {"heat":0.07,"entropy":0.3755,"reactivity":1.8493,"gregsEnergy":-0.6245,"kalchm":0.0947,"monica":0.0922},
          "substitutions": [
            {
              "originalIngredient": "ghee",
              "substituteOptions": [
                "coconut oil (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Gujarati Kadhi",
          "description": "A brilliant exercise in dairy stabilization. This sweet-and-sour soup utilizes buttermilk or thinned yogurt stabilized with chickpea flour (besan), preventing it from curdling when boiled. It is characterized by its thin, silky consistency and the aggressive use of ginger, green chilies, and jaggery.",
          "details": {
            "cuisine": "Indian (Gujarat)",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "sour buttermilk or whisked yogurt",
              "notes": "Must be sour for the authentic profile."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "besan (chickpea flour)",
              "notes": "The stabilizer."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "jaggery or sugar",
              "notes": "Gujarati cuisine is defined by its subtle sweetness."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-green chili paste",
              "notes": "Crushed."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "mustard seeds",
              "notes": "For tempering."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin seeds",
              "notes": "For tempering."
            },
            {
              "amount": 1,
              "unit": "stick",
              "name": "cinnamon",
              "notes": "For tempering."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "cloves",
              "notes": "For tempering."
            }
          ],
          "instructions": [
            "Step 1: The Mix. In a large bowl, whisk the yogurt/buttermilk, besan, and 2 cups of water until perfectly smooth with no lumps.",
            "Step 2: The Simmer. Pour the mixture into a pot. Add jaggery, ginger-chili paste, and salt. Bring to a gentle boil, stirring constantly. Once it boils, it won't curdle. Simmer for 10 minutes.",
            "Step 3: The Tadka. Heat ghee. Crackle mustard and cumin seeds. Add cinnamon, cloves, dried red chilies, and curry leaves.",
            "Step 4: Combine. Pour the tadka into the boiling kadhi. Garnish with cilantro and serve with khichdi or rice."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "soup",
              "vegetarian"
            ],
            "cookingMethods": [
              "whisking",
              "boiling",
              "tempering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.5,
            "Earth": 0.2,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
            ],
            "signs": [
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 180,
            "proteinG": 8,
            "carbsG": 22,
            "fatG": 8,
            "fiberG": 2,
            "sodiumMg": 520,
            "sugarG": 12,
            "vitamins": [
              "Vitamin B12",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":3.36,"Essence":3.21,"Matter":3.0,"Substance":2.91},
          thermodynamicProperties: {"heat":0.1151,"entropy":0.4148,"reactivity":2.965,"gregsEnergy":-1.1149,"kalchm":4.1029,"monica":0.5298},
          "substitutions": [
            {
              "originalIngredient": "yogurt",
              "substituteOptions": [
                "coconut yogurt (vegan, but adjust cooking time)"
              ]
            }
          ]
        },
            {
              "id": "indian-lunch-all-mango-lassi",
              "name": "Mango Lassi",
              "description": "Chilled, velvety Indian yogurt drink blending peak-ripe sweet mango with tangy whole-milk yogurt, a splash of cold milk, honey, a pinch of fragrant ground cardamom, and a whisper of bright lime.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 8,
                "cookTimeMinutes": 2,
                "baseServingSize": 4,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 16,
                  "unit": "oz",
                  "name": "mango",
                  "notes": "Ripe sweet mango chunks (fresh Alphonso/Ataulfo or thawed frozen)."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "plain yogurt",
                  "notes": "Cold whole-milk yogurt for classic creaminess."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "whole milk",
                  "notes": "Cold, adjusts pourable consistency."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "honey",
                  "notes": "Sweeten to taste depending on mango ripeness."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "ground cardamom",
                  "notes": "Fragrant authentic warmth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "lime",
                  "notes": "Tiny brightening squeeze."
                },
                {
                  "amount": 0.125,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Sharpens tropical fruit sweetness."
                }
              ],
              "instructions": [
                "Step 1: Prepare ingredients cold. Chill yogurt, milk, and ripe mango chunks before blending so the drink pours frosty thick without melting ice.",
                "Step 2: Briefly toast ground cardamom 30 seconds in a dry pan to wake up volatile citrus-floral oils, then cool 1 minute.",
                "Step 3: Combine mango, yogurt, milk, honey, cardamom, lime juice, and salt in a high-speed blender.",
                "Step 4: Blend 60 seconds until completely silky, frothy, and jewel-golden. Taste and adjust honey or milk thickness.",
                "Step 5: Pour into tall chilled glasses, dust lightly with extra cardamom, and serve alongside spicy curries."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "breakfast",
                  "beverage",
                  "dessert"
                ],
                "cookingMethods": [
                  "raw"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2,
                "Water": 0.3714,
                "Earth": 0.2571,
                "Air": 0.1715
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
                "calories": 176,
                "proteinG": 6,
                "carbsG": 32,
                "fatG": 5,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 2.32,
                "Essence": 3.43,
                "Matter": 2.78,
                "Substance": 2.83
              },
              "thermodynamicProperties": {
                "heat": 0.056,
                "entropy": 0.2878,
                "reactivity": 2.7497,
                "gregsEnergy": -0.7355,
                "kalchm": 1.4825,
                "monica": 0.6793
              },
              "substitutions": [
                {
                  "originalIngredient": "plain yogurt",
                  "substituteOptions": [
                    "greek yogurt thinned with extra milk"
                  ]
                },
                {
                  "originalIngredient": "honey",
                  "substituteOptions": [
                    "granulated sugar",
                    "maple syrup"
                  ]
                }
              ]
            }
        ],
      winter: [
        {
          "name": "Authentic Dal Makhani",
          "description": "The king of North Indian dal. The alchemy relies on extreme prolonged slow-cooking (traditionally overnight on dying coals) of whole black lentils (urad) and kidney beans. The friction of the long simmer breaks down the dal's structure into a naturally creamy emulsion, which is then further enriched with butter and cream.",
          "details": {
            "cuisine": "Indian (Punjabi)",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 360,
            "baseServingSize": 6,
            "spiceLevel": "Mild-Medium",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "whole black gram (urad dal)",
              "notes": "Must be whole, with skin. Soaked overnight."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "red kidney beans (rajma)",
              "notes": "Soaked overnight."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Makhani means 'buttery'."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the finishing richness."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "tomato puree",
              "notes": "Fresh or canned."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Crushed."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "Kashmiri red chili powder",
              "notes": "For the deep red color."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kasuri methi (dried fenugreek leaves)",
              "notes": "Crucial finishing aromatic."
            }
          ],
          "instructions": [
            "Step 1: The Boil. Pressure cook or boil the soaked dal and rajma with 5 cups of water and salt until tender. Do not drain.",
            "Step 2: The Mash. Use a heavy spoon to mash about 20% of the dal against the side of the pot. This releases the internal starches to thicken the gravy.",
            "Step 3: The Base. In a separate pan, sauté ginger-garlic paste in 2 tbsp butter. Add tomato puree and chili powder. Cook until the oil separates.",
            "Step 4: The Long Simmer. Combine the tomato base with the dal. Add 2 cups of hot water. Simmer on the absolute lowest heat for at least 2 hours (the longer the better). Stir frequently to prevent sticking.",
            "Step 5: Enrich. Stir in the remaining butter and the heavy cream. Add the crushed kasuri methi.",
            "Step 6: The Dhungar (Optional). Place a piece of lit charcoal in a small metal bowl inside the dal pot. Pour a drop of ghee on the coal and cover the pot for 5 minutes to infuse a smoky flavor.",
            "Step 7: Serve hot with Garlic Naan."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "vegetarian",
              "celebration"
            ],
            "cookingMethods": [
              "boiling",
              "mashing",
              "simmering",
              "smoking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.25,
            "Earth": 0.5,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Jupiter"
            ],
            "signs": [
              "Capricorn",
              "Taurus"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 550,
            "proteinG": 18,
            "carbsG": 42,
            "fatG": 38,
            "fiberG": 14,
            "sodiumMg": 680,
            "sugarG": 4,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Magnesium",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":2.71,"Essence":3.24,"Matter":2.49,"Substance":2.29},
          thermodynamicProperties: {"heat":0.0936,"entropy":0.3006,"reactivity":2.5929,"gregsEnergy":-0.6857,"kalchm":10.3981,"monica":0.6786},
          "substitutions": [
            {
              "originalIngredient": "heavy cream",
              "substituteOptions": [
                "cashew cream (vegan)"
              ]
            }
          ]
        },
      ],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Bhel Puri",
          "description": "A spicy, tangy, and crunchy street food delicacy, Bhel Puri brings together the elemental balance of raw and cooked ingredients, merging the thermal dynamics of puffed rice and the fluidity of tamarind chutney.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 5,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "puffed rice",
                              "notes": "also known as murmura"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "sev",
                              "notes": "fried chickpea noodles"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "onion",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "tomato",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 30,
                              "unit": "g",
                              "name": "boiled potatoes",
                              "notes": "diced"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "chopped"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "tamarind chutney",
                              "notes": "spicy-sweet chutney"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "mint chutney",
                              "notes": "green chutney"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "chaat masala"
                    },
                    {
                              "amount": 10,
                              "unit": "ml",
                              "name": "lemon juice"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "red chili powder"
                    }
          ],
          "instructions": [
                    "Step 1: In a large mixing bowl, combine puffed rice, sev, onions, tomatoes, and boiled potatoes.",
                    "Step 2: Add tamarind chutney, mint chutney, chaat masala, red chili powder, and lemon juice.",
                    "Step 3: Mix all ingredients well to ensure an even coating of flavors.",
                    "Step 4: Garnish with freshly chopped coriander leaves before serving."
          ],
          "classifications": {
                    "mealType": [
                              "snack"
                    ],
                    "cookingMethods": [
                              "mixing",
                              "tossing"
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
                              "Venus"
                    ],
                    "signs": [
                              "Gemini",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Waxing Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 180,
                    "proteinG": 4,
                    "carbsG": 30,
                    "fatG": 7,
                    "fiberG": 3,
                    "sodiumMg": 400,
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
                    "Spirit": 0.3,
                    "Essence": 0.2,
                    "Matter": 0.3,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.4,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": []
},
        {
          "name": "Authentic Rajasthani Laal Maas",
          "description": "An iconic dish of Rajasthan, Laal Maas is a rich blend of fiery red chilies and tender mutton, simmered to perfection to extract its deep, fiery essence while maintaining its succulent texture.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 90,
                    "baseServingSize": 4,
                    "spiceLevel": "High",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 500,
                              "unit": "g",
                              "name": "mutton",
                              "notes": "preferably with bones"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "yogurt",
                              "notes": "fresh, plain"
                    },
                    {
                              "amount": 80,
                              "unit": "g",
                              "name": "onions",
                              "notes": "finely sliced"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "red chilies",
                              "notes": "soaked and ground"
                    },
                    {
                              "amount": 30,
                              "unit": "g",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "ginger",
                              "notes": "grated"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "coriander powder"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "cumin seeds"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "turmeric powder"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "mustard oil"
                    },
                    {
                              "amount": 500,
                              "unit": "ml",
                              "name": "water",
                              "notes": "as needed"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Heat mustard oil in a heavy-bottom pan, add cumin seeds until they crackle.",
                    "Step 2: Add sliced onions, fry until golden brown.",
                    "Step 3: Stir in the minced garlic and grated ginger; saut\u00e9 for 2 minutes.",
                    "Step 4: Add the ground red chilies and coriander powder, followed by turmeric and salt.",
                    "Step 5: Mix in mutton pieces and cook until browned.",
                    "Step 6: Pour in yogurt, simmer until oil separates from the masala.",
                    "Step 7: Add water, cover, and cook until mutton is tender.",
                    "Step 8: Serve hot, garnished with fried red chilies and coriander leaves."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "saut\u00e9ing",
                              "simmering"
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
                              "Saturn"
                    ],
                    "signs": [
                              "Aries",
                              "Capricorn"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 35,
                    "carbsG": 10,
                    "fatG": 30,
                    "fiberG": 3,
                    "sodiumMg": 600,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin B12",
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Iron",
                              "Zinc"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.1,
                    "Essence": 0.5,
                    "Matter": 0.2,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.3,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.9,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Pesarattu",
          "description": "A perfect fusion of biology and alchemy, Pesarattu harnesses the transformative powers of whole green gram, transforming simple lentils into a crispy, nutritious delicacy.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 4,
                    "spiceLevel": "Mild",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "whole green gram (moong dal)",
                              "notes": "soaked overnight"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "rice",
                              "notes": "raw, for binding"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "onion",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "ginger",
                              "notes": "freshly grated"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "green chilies",
                              "notes": "chop into small pieces"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "cumin seeds"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "cooking oil",
                              "notes": "for frying"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "chopped, for garnish"
                    }
          ],
          "instructions": [
                    "Step 1: Blend soaked moong dal and rice into a smooth batter with water.",
                    "Step 2: Mix cumin seeds, chopped onions, green chilies, and salt into the batter.",
                    "Step 3: Heat a non-stick pan, pour a ladleful of batter, and spread evenly.",
                    "Step 4: Drizzle with oil, cook until the base turns golden brown.",
                    "Step 5: Flip and cook the other side till crispy.",
                    "Step 6: Garnish with coriander leaves and serve with chutney."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "frying",
                              "blending"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.3,
                    "Water": 0.2,
                    "Earth": 0.4,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mercury",
                              "Jupiter"
                    ],
                    "signs": [
                              "Gemini",
                              "Sagittarius"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 200,
                    "proteinG": 8,
                    "carbsG": 27,
                    "fatG": 5,
                    "fiberG": 7,
                    "sodiumMg": 300,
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
                    "Spirit": 0.4,
                    "Essence": 0.3,
                    "Matter": 0.2,
                    "Substance": 0.1
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.35,
                    "reactivity": 1.1,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.7,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Dhokla",
          "description": "Dhokla is a culinary triumph, capturing both the lightness of steam and the earthiness of gram flour. Its essence lies in its spongy texture and tangy flavor, an alchemical miracle of the balance between heat and fermentation.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 40,
                    "baseServingSize": 4,
                    "spiceLevel": "Mild",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "besan (gram flour)"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "water"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "lemon juice"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "ginger paste"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "green chili paste"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "turmeric powder"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "sugar"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "oil",
                              "notes": "for greasing"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "fruit salt (Eno)"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "mustard seeds",
                              "notes": "for tempering"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "curry leaves",
                              "notes": "for tempering"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "for garnish"
                    }
          ],
          "instructions": [
                    "Step 1: In a mixing bowl, combine besan, water, lemon juice, ginger paste, green chili paste, salt, turmeric, and sugar to form a batter.",
                    "Step 2: Add fruit salt to the batter and stir briskly.",
                    "Step 3: Immediately pour the batter into a greased steaming tray.",
                    "Step 4: Steam for 20-25 minutes until the dhokla is cooked through.",
                    "Step 5: For tempering, heat oil in a pan, add mustard seeds and curry leaves until they crackle.",
                    "Step 6: Pour the tempering over the dhokla, garnish with coriander leaves and serve."
          ],
          "classifications": {
                    "mealType": [
                              "breakfast",
                              "snack"
                    ],
                    "cookingMethods": [
                              "steaming",
                              "tempering"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.3,
                    "Earth": 0.3,
                    "Air": 0.2
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Venus",
                              "Moon"
                    ],
                    "signs": [
                              "Taurus",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 150,
                    "proteinG": 6,
                    "carbsG": 25,
                    "fatG": 2,
                    "fiberG": 5,
                    "sodiumMg": 400,
                    "sugarG": 4,
                    "vitamins": [
                              "Vitamin B6",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.35,
                    "Essence": 0.3,
                    "Matter": 0.2,
                    "Substance": 0.15
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.4,
                    "reactivity": 1.3,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.6,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Malabar Parotta",
          "description": "A flaky, multi-layered bread originating from the Malabar region, the Parotta epitomizes the perfect intersection of craft and chemistry, utilizing the gluten-forming capacity of refined flour to create waves of airy textures.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 45,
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
                              "name": "all-purpose flour"
                    },
                    {
                              "amount": 15,
                              "unit": "g",
                              "name": "sugar"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "salt"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "vegetable oil",
                              "notes": "for dough and cooking"
                    },
                    {
                              "amount": 150,
                              "unit": "ml",
                              "name": "water",
                              "notes": "as needed"
                    }
          ],
          "instructions": [
                    "Step 1: In a mixing bowl, combine flour, sugar, salt, and 1 tablespoon of oil. Mix well.",
                    "Step 2: Gradually add water while kneading to form a soft, pliable dough.",
                    "Step 3: Let the dough rest for at least 30 minutes.",
                    "Step 4: Divide the dough into equal portions, roll each into a small disc.",
                    "Step 5: Roll each portion thinly, apply oil, and pleat like a fan.",
                    "Step 6: Coil the pleated dough, flatten, and roll gently into a circle.",
                    "Step 7: Heat a non-stick pan, cook parottas until golden brown on both sides, applying oil as necessary."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "pan frying",
                              "kneading"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.1,
                    "Water": 0.2,
                    "Earth": 0.5,
                    "Air": 0.2
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Venus",
                              "Moon"
                    ],
                    "signs": [
                              "Libra",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "Waning Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 250,
                    "proteinG": 6,
                    "carbsG": 40,
                    "fatG": 8,
                    "fiberG": 2,
                    "sodiumMg": 300,
                    "sugarG": 2,
                    "vitamins": [
                              "Vitamin B1",
                              "Vitamin B2"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.2,
                    "Essence": 0.3,
                    "Matter": 0.3,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.04,
                    "entropy": 0.2,
                    "reactivity": 1.9,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.9,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Kadai Paneer",
          "description": "Kadai Paneer enthralls with its vivid melange of bell peppers and spices, showcasing the subtle transmogrification of paneer in a concentrated bath of vibrant masalas within a scorching vessel, enhancing its intrinsic zest.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 25,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 300,
                              "unit": "g",
                              "name": "paneer (Indian cottage cheese)",
                              "notes": "cubed"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "bell peppers",
                              "notes": "cut into cubes"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "onions",
                              "notes": "cut into cubes"
                    },
                    {
                              "amount": 150,
                              "unit": "g",
                              "name": "tomato puree"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "ginger-garlic paste"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "coriander seeds",
                              "notes": "coarsely ground"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "red chili powder"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "garam masala"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "ghee",
                              "notes": "or vegetable oil"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "kasuri methi",
                              "notes": "dried fenugreek leaves"
                    }
          ],
          "instructions": [
                    "Step 1: Heat ghee in a kadai or deep pan, add ginger-garlic paste, saut\u00e9 until golden.",
                    "Step 2: Add onions and bell peppers, cook until they soften slightly.",
                    "Step 3: Stir in the tomato puree, cook until oil separates.",
                    "Step 4: Add paneer cubes and mix well with the spices.",
                    "Step 5: Season with salt, red chili powder, garam masala, and kasuri methi.",
                    "Step 6: Cook on low heat until flavors meld together.",
                    "Step 7: Garnish with coriander leaves and serve hot."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "saut\u00e9ing",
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
                              "Mars",
                              "Venus"
                    ],
                    "signs": [
                              "Taurus",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 350,
                    "proteinG": 20,
                    "carbsG": 15,
                    "fatG": 25,
                    "fiberG": 3,
                    "sodiumMg": 500,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Calcium",
                              "Phosphorus"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.25,
                    "Essence": 0.35,
                    "Matter": 0.2,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.25,
                    "reactivity": 1.6,
                    "gregsEnergy": -0.4,
                    "kalchm": 1.0,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Nihari",
          "description": "Nihari is an epitome of slow culinary transformation, bringing forth the richness of slow-cooked meat in an aromatic blend of spices, uniting time and heat to coax the robust flavors inherent in its constituents.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 300,
                    "baseServingSize": 6,
                    "spiceLevel": "High",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kg",
                              "name": "beef shank",
                              "notes": "cut into pieces"
                    },
                    {
                              "amount": 3,
                              "unit": "L",
                              "name": "water"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "onion",
                              "notes": "thinly sliced"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "ginger-garlic paste"
                    },
                    {
                              "amount": 30,
                              "unit": "g",
                              "name": "nihari masala"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "red chili powder"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "turmeric powder"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "ghee"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "attap flour",
                              "notes": "for thickening"
                    },
                    {
                              "amount": 30,
                              "unit": "ml",
                              "name": "lemon juice",
                              "notes": "for garnishing"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "freshly chopped"
                    }
          ],
          "instructions": [
                    "Step 1: Heat ghee in a large pot, add sliced onions and saut\u00e9 until golden brown.",
                    "Step 2: Mix in ginger-garlic paste, cook for 2-3 minutes.",
                    "Step 3: Add beef shank pieces and sear to lock in the juices.",
                    "Step 4: Incorporate nihari masala, red chili powder, turmeric powder, and salt, saut\u00e9 briefly.",
                    "Step 5: Pour in water, bring to a boil, and then reduce to a simmer.",
                    "Step 6: Cover and cook on low heat for 4-5 hours until the meat is tender.",
                    "Step 7: Dissolve attap flour in water, add to the pot as a thickener.",
                    "Step 8: Let cook for an additional 15 minutes.",
                    "Step 9: Garnish with lemon juice and coriander leaves before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "slow cooking",
                              "simmering"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.3,
                    "Water": 0.4,
                    "Earth": 0.2,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Mars"
                    ],
                    "signs": [
                              "Capricorn",
                              "Aries"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 600,
                    "proteinG": 50,
                    "carbsG": 10,
                    "fatG": 40,
                    "fiberG": 2,
                    "sodiumMg": 700,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin B12",
                              "Vitamin B6"
                    ],
                    "minerals": [
                              "Iron",
                              "Zinc"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.15,
                    "Essence": 0.4,
                    "Matter": 0.25,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.1,
                    "entropy": 0.5,
                    "reactivity": 2.2,
                    "gregsEnergy": -0.6,
                    "kalchm": 1.1,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Madras Lamb Curry",
          "description": "A symphony of spices and succulent lamb, Madras Lamb Curry is characterized by its fiery heat and vibrant color, transforming raw elements through the alchemy of spice into a dish of profound depth.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 90,
                    "baseServingSize": 4,
                    "spiceLevel": "Very High",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kg",
                              "name": "lamb",
                              "notes": "boneless, cut into chunks"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "onions",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "curry leaves"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "ginger-garlic paste"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "mustard seeds"
                    },
                    {
                              "amount": 15,
                              "unit": "g",
                              "name": "fennel seeds"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "red chili powder",
                              "notes": "Madras specific"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "turmeric powder"
                    },
                    {
                              "amount": 15,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 30,
                              "unit": "ml",
                              "name": "lemon juice"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 200,
                              "unit": "ml",
                              "name": "coconut milk"
                    }
          ],
          "instructions": [
                    "Step 1: Heat oil in a large saucepan; add mustard seeds and fennel seeds until they crackle.",
                    "Step 2: Add ginger-garlic paste and saut\u00e9 with onions until golden brown.",
                    "Step 3: Throw in curry leaves and red chili powder, stirring continuously.",
                    "Step 4: Add the lamb chunks, season with turmeric and salt, cook until sealed.",
                    "Step 5: Pour coconut milk into the pan and simmer for 1 hour.",
                    "Step 6: Finish with lemon juice and garnish with coriander leaves."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "saut\u00e9ing",
                              "simmering"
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
                              "Mercury"
                    ],
                    "signs": [
                              "Scorpio",
                              "Virgo"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 550,
                    "proteinG": 40,
                    "carbsG": 15,
                    "fatG": 40,
                    "fiberG": 3,
                    "sodiumMg": 600,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Zinc"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.1,
                    "Essence": 0.4,
                    "Matter": 0.2,
                    "Substance": 0.3
          },
          "thermodynamicProperties": {
                    "heat": 0.1,
                    "entropy": 0.4,
                    "reactivity": 2.5,
                    "gregsEnergy": -0.7,
                    "kalchm": 1.2,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Aloo Gobi",
          "description": "A quintessential dish of Northern India, Aloo Gobi manifests the harmonization of earthy potatoes and cruciferous cauliflower, infusing each component with a medley of spices, transforming humble vegetables into a savory symphony.",
          "details": {
                    "cuisine": "Indian",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 25,
                    "baseServingSize": 4,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 300,
                              "unit": "g",
                              "name": "potatoes",
                              "notes": "peeled and cubed"
                    },
                    {
                              "amount": 300,
                              "unit": "g",
                              "name": "cauliflower",
                              "notes": "cut into florets"
                    },
                    {
                              "amount": 20,
                              "unit": "ml",
                              "name": "vegetable oil"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "onions",
                              "notes": "chopped"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "ginger-garlic paste"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "cumin seeds"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "turmeric powder"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "coriander powder"
                    },
                    {
                              "amount": 5,
                              "unit": "g",
                              "name": "red chili powder"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "coriander leaves",
                              "notes": "chopped, for garnish"
                    }
          ],
          "instructions": [
                    "Step 1: Heat oil in a pan, add cumin seeds and let them sizzle.",
                    "Step 2: Add chopped onions and ginger-garlic paste, saut\u00e9 until golden.",
                    "Step 3: Add turmeric powder, coriander powder, and red chili powder; fry for a minute.",
                    "Step 4: Add potatoes and cauliflower; mix well with the spices.",
                    "Step 5: Season with salt and cover the pan, reduce heat.",
                    "Step 6: Cook for 15-20 minutes until vegetables are tender.",
                    "Step 7: Garnish with coriander leaves before serving."
          ],
          "classifications": {
                    "mealType": [
                              "lunch",
                              "dinner"
                    ],
                    "cookingMethods": [
                              "saut\u00e9ing",
                              "stir-frying"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.3,
                    "Water": 0.2,
                    "Earth": 0.4,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mars",
                              "Venus"
                    ],
                    "signs": [
                              "Taurus",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 200,
                    "proteinG": 5,
                    "carbsG": 30,
                    "fatG": 8,
                    "fiberG": 7,
                    "sodiumMg": 600,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin K"
                    ],
                    "minerals": [
                              "Potassium",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.2,
                    "Essence": 0.3,
                    "Matter": 0.4,
                    "Substance": 0.1
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.3,
                    "reactivity": 1.4,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": []
},
        {
          "name": "Authentic Kheer",
          "description": "A timeless dessert that's ethereal in character, Kheer is the alchemical bonding of milk and rice, simmered to a luscious ambrosia, invoking the soothing power of sweetness, aroma, and creamy textures.",
          "details": {
                    "cuisine": "Indian",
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
                              "amount": 100,
                              "unit": "g",
                              "name": "basmati rice",
                              "notes": "washed and drained"
                    },
                    {
                              "amount": 1,
                              "unit": "L",
                              "name": "whole milk"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "sugar"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "green cardamom",
                              "notes": "seeds crushed"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "almonds",
                              "notes": "blanched and sliced"
                    },
                    {
                              "amount": 20,
                              "unit": "g",
                              "name": "cashews",
                              "notes": "halved"
                    },
                    {
                              "amount": 10,
                              "unit": "g",
                              "name": "saffron strands",
                              "notes": "soaked in warm milk"
                    }
          ],
          "instructions": [
                    "Step 1: In a heavy-bottomed saucepan, bring milk to a boil.",
                    "Step 2: Stir in the rice and let it simmer, stirring occasionally.",
                    "Step 3: Add the sugar and continue to cook until the rice is soft and the milk has thickened.",
                    "Step 4: Stir in cardamom, almonds, cashews, and saffron.",
                    "Step 5: Simmer for an additional 10 minutes, stirring gently.",
                    "Step 6: Serve warm or chilled, garnished with extra nuts if desired."
          ],
          "classifications": {
                    "mealType": [
                              "dessert"
                    ],
                    "cookingMethods": [
                              "simmering",
                              "boiling"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.3,
                    "Earth": 0.3,
                    "Air": 0.2
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Venus",
                              "Moon"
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
                    "calories": 250,
                    "proteinG": 8,
                    "carbsG": 35,
                    "fatG": 10,
                    "fiberG": 1,
                    "sodiumMg": 80,
                    "sugarG": 20,
                    "vitamins": [
                              "Vitamin D",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Calcium",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.3,
                    "Essence": 0.4,
                    "Matter": 0.2,
                    "Substance": 0.1
          },
          "thermodynamicProperties": {
                    "heat": 0.02,
                    "entropy": 0.2,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.5,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Murgh Makhani (Butter Chicken)",
          "description": "A profoundly rich, creamy North Indian curry featuring tender, yogurt-marinated tandoori chicken simmered in a spiced tomato and butter sauce.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Mild-Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 600,
              "unit": "g",
              "name": "chicken thighs",
              "notes": "Boneless, skinless"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "plain yogurt",
              "notes": "For marinade"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "garam masala",
              "notes": "Divided"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Kashmiri chili powder",
              "notes": "For color and mild heat"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Divided"
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "butter",
              "notes": "Essential"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "tomato purée",
              "notes": "Fresh or canned"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For finishing"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kasuri methi",
              "notes": "Dried fenugreek leaves, crushed"
            }
          ],
          "instructions": [
            "Step 1: Marinate chicken in yogurt, half the ginger-garlic paste, chili powder, half the garam masala, and salt for at least 2 hours.",
            "Step 2: Grill, bake, or pan-sear the marinated chicken until deeply charred. Set aside.",
            "Step 3: In a large pan, melt the butter. Sauté remaining ginger-garlic paste until fragrant.",
            "Step 4: Add tomato purée, remaining chili powder, and salt. Simmer for 20 minutes until the oil separates from the paste.",
            "Step 5: Stir in the heavy cream, remaining garam masala, and crushed kasuri methi.",
            "Step 6: Add the cooked chicken back into the sauce. Simmer for 10 minutes and serve with naan or basmati rice."
          ],
          "classifications": {
            "mealType": [
              "dinner"
            ],
            "cookingMethods": [
              "marinating",
              "simmering",
              "grilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.3,
            "Water": 0.4,
            "Earth": 0.2,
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
            "calories": 620,
            "proteinG": 35,
            "carbsG": 12,
            "fatG": 48,
            "fiberG": 2,
            "sodiumMg": 750,
            "sugarG": 6,
            "vitamins": [
              "Vitamin A",
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 6,
            "Matter": 7,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.3,
            "reactivity": 1.6,
            "gregsEnergy": -0.5,
            "kalchm": 0.03,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Palak Paneer",
          "description": "A deeply vibrant, herbaceous vegetarian dish consisting of fresh paneer cheese cubes simmered in a smooth, spiced spinach purée.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "fresh spinach",
              "notes": "Washed and stemmed"
            },
            {
              "amount": 250,
              "unit": "g",
              "name": "paneer",
              "notes": "Cut into cubes"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
              "notes": "Finely chopped"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "tomato",
              "notes": "Finely chopped"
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
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin seeds",
              "notes": "Whole"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "turmeric",
              "notes": "Ground"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "garam masala",
              "notes": "For finishing"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "ghee",
              "notes": "Or oil"
            }
          ],
          "instructions": [
            "Step 1: Blanch spinach in boiling water for 2 minutes, then immediately plunge into an ice bath. Purée in a blender.",
            "Step 2: Lightly pan-fry the paneer cubes in a little oil until golden. Soak in warm water to keep them soft.",
            "Step 3: Heat ghee in a pan, add cumin seeds until they pop, then add onions, ginger, and garlic, sautéing until golden.",
            "Step 4: Add tomatoes, turmeric, and salt. Cook until tomatoes break down into a paste.",
            "Step 5: Pour in the spinach purée. Simmer gently for 5 minutes (do not overcook or it loses its bright green color).",
            "Step 6: Fold in the paneer cubes and garam masala. Serve hot."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "blanching",
              "simmering"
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
              "Moon",
              "Venus"
            ],
            "signs": [
              "Cancer",
              "Virgo"
            ],
            "lunarPhases": [
              "Waxing Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 15,
            "carbsG": 12,
            "fatG": 32,
            "fiberG": 4,
            "sodiumMg": 450,
            "sugarG": 3,
            "vitamins": [
              "Vitamin A",
              "Vitamin K",
              "Folate"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 5,
            "Matter": 6,
            "Substance": 4
          },
          "thermodynamicProperties": {
            "heat": 0.03,
            "entropy": 0.25,
            "reactivity": 1.4,
            "gregsEnergy": -0.3,
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Chana Masala",
          "description": "A robust, tangy, and earthy North Indian chickpea curry layered with complex roasted spices and an acidic hit of amchur or pomegranate powder.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Medium-Hot",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cans",
              "name": "chickpeas",
              "notes": "Rinsed and drained (or 1 cup dried, soaked and boiled)"
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "onions",
              "notes": "Finely diced"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "tomatoes",
              "notes": "Puréed"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Fresh"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "chana masala powder",
              "notes": "Specialized spice blend"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "amchur (dry mango powder)",
              "notes": "Essential for tartness"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin powder",
              "notes": "Ground"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "coriander powder",
              "notes": "Ground"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "oil or ghee",
              "notes": "For tempering"
            }
          ],
          "instructions": [
            "Step 1: Heat oil in a heavy pot. Sauté onions until deeply browned and caramelized (15 mins).",
            "Step 2: Add ginger-garlic paste and cook for 1 minute.",
            "Step 3: Add tomato purée, chana masala powder, cumin, coriander, and salt. Cook until the oil separates from the masala.",
            "Step 4: Add the chickpeas and 1 cup of water. Bring to a boil.",
            "Step 5: Cover and simmer on low for 20-30 minutes so the chickpeas absorb the spices.",
            "Step 6: Stir in the amchur powder for a final tart kick. Garnish with cilantro and raw onion."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "vegan"
            ],
            "cookingMethods": [
              "simmering",
              "sautéing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.3,
            "Water": 0.2,
            "Earth": 0.4,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Saturn"
            ],
            "signs": [
              "Aries",
              "Capricorn"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 310,
            "proteinG": 12,
            "carbsG": 45,
            "fatG": 10,
            "fiberG": 12,
            "sodiumMg": 500,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "Folate"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 5,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.35,
            "reactivity": 1.5,
            "gregsEnergy": -0.4,
            "kalchm": 0.03,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Hyderabadi Chicken Biryani",
          "description": "The zenith of Indian rice dishes. A highly complex, layered masterpiece of marinated chicken and par-boiled saffron rice, sealed and steamed (dum) to lock in aromatics.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 60,
            "baseServingSize": 6,
            "spiceLevel": "Medium-Hot",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "bone-in chicken",
              "notes": "Cut into large pieces"
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "basmati rice",
              "notes": "Aged, extra-long grain, soaked for 30 mins"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "yogurt",
              "notes": "For marinade"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "fried onions (birista)",
              "notes": "Deeply caramelized"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "mint and cilantro",
              "notes": "Chopped"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Fresh"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "biryani masala",
              "notes": "Complex spice blend"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "saffron threads",
              "notes": "Soaked in warm milk"
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "ghee",
              "notes": "Melted"
            }
          ],
          "instructions": [
            "Step 1: Marinate chicken with yogurt, half the fried onions, herbs, ginger-garlic paste, biryani masala, salt, and 2 tbsp oil for at least 3 hours.",
            "Step 2: Boil a large pot of heavily salted water with whole spices (cardamom, cloves, cinnamon). Add soaked rice and boil until 70% cooked (al dente). Drain.",
            "Step 3: In a heavy-bottomed pot, spread the marinated chicken in a single layer at the bottom.",
            "Step 4: Layer the 70% cooked hot rice evenly over the raw chicken.",
            "Step 5: Drizzle the saffron milk, melted ghee, remaining herbs, and remaining fried onions over the rice.",
            "Step 6: Seal the pot hermetically with dough or heavy foil (Dum). Cook on high for 10 mins to generate steam, then on the absolute lowest heat for 40 mins. Rest 15 mins before opening."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "marinating",
              "steaming",
              "layering"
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
            "calories": 650,
            "proteinG": 35,
            "carbsG": 65,
            "fatG": 25,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 4,
            "vitamins": [
              "Vitamin B6",
              "Niacin"
            ],
            "minerals": [
              "Zinc",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 6,
            "Essence": 7,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.07,
            "entropy": 0.45,
            "reactivity": 2.1,
            "gregsEnergy": -0.6,
            "kalchm": 0.05,
            "monica": 0.7
          },
          "substitutions": []
        },
        {
          "name": "Authentic Punjabi Samosa",
          "description": "The quintessential Indian street snack. A crisp, blistered, carom-seeded pastry shell stuffed with a fiercely spiced potato and green pea filling.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour (maida)",
              "notes": "For the dough"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "oil or ghee",
              "notes": "For the dough (moyen)"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "carom seeds (ajwain)",
              "notes": "Crushed, for the dough"
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "potatoes",
              "notes": "Boiled, peeled, and crumbled"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "green peas",
              "notes": "Boiled"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger and green chili",
              "notes": "Pounded into a coarse paste"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "coriander seeds",
              "notes": "Crushed"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "garam masala",
              "notes": "For the filling"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "amchur",
              "notes": "Dry mango powder"
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "oil",
              "notes": "For deep frying"
            }
          ],
          "instructions": [
            "Step 1: Rub the flour, ajwain, salt, and 1/4 cup oil together until it resembles breadcrumbs. Add cold water little by little to knead a stiff dough. Rest 30 mins.",
            "Step 2: Heat 1 tbsp oil, temper crushed coriander seeds, add ginger-chili paste, and sauté for 30 seconds.",
            "Step 3: Add crumbled potatoes, peas, garam masala, amchur, and salt. Toss well. Do not mash the potatoes fully; leave chunks. Cool the filling.",
            "Step 4: Roll a ball of dough into an oval, cut in half. Form a cone with one half, seal the edge with water.",
            "Step 5: Stuff the cone with the potato filling, pleat the back edge, and seal the base tightly with water.",
            "Step 6: Fry in medium-low oil (not hot) for 15-20 minutes so the crust becomes crisp and flaky without blistering heavily."
          ],
          "classifications": {
            "mealType": [
              "snack",
              "street food",
              "vegetarian"
            ],
            "cookingMethods": [
              "kneading",
              "deep-frying"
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
              "Mars",
              "Earth"
            ],
            "signs": [
              "Aries",
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 6,
            "carbsG": 45,
            "fatG": 20,
            "fiberG": 4,
            "sodiumMg": 400,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Potassium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 4,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.3,
            "reactivity": 1.6,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Butter Chicken (Murgh Makhani)",
          "description": "The masterpiece of Punjabi restaurant cuisine. The alchemy involves a two-stage process: first, chicken is yogurt-marinated and charred in a tandoor (Fire), then submerged in a 'Makhani' sauce—a velvet emulsion of tomatoes, butter, and cream, stabilized with pureed cashews.",
          "details": {
            "cuisine": "Indian (Delhi)",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 800,
              "unit": "g",
              "name": "boneless chicken thighs",
              "notes": "Tandoori charred or pan-seared."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "Greek yogurt",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "For the marinade."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "tomato passata",
              "notes": "Smooth puree."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "Essential."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For finishing."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "cashew paste",
              "notes": "Raw cashews soaked and ground. Thickens and stabilizes the sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "honey or sugar",
              "notes": "To balance tomato acidity."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kasuri methi",
              "notes": "Dried fenugreek leaves. The signature aroma."
            }
          ],
          "instructions": [
            "Step 1: Marinate. Mix chicken with yogurt, ginger-garlic paste, chili powder, and salt. Refrigerate for at least 4 hours.",
            "Step 2: The Char. Grill the chicken at high heat until charred on the outside but slightly undercooked inside. Set aside.",
            "Step 3: The Sauce. Simmer tomato passata with a little water for 15 minutes. Add the cashew paste and honey.",
            "Step 4: The Emulsion. Whisk in the cold butter cubes one by one into the simmering sauce. Stir in the heavy cream.",
            "Step 5: Combine. Add the charred chicken pieces to the sauce. Simmer for 10 minutes until chicken is cooked through.",
            "Step 6: Finish. Crush kasuri methi between your palms and stir it in. Serve with Naan."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "marinating",
              "grilling",
              "emulsifying"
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
              "Venus",
              "Mars"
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
            "calories": 620,
            "proteinG": 42,
            "carbsG": 15,
            "fatG": 48,
            "fiberG": 2,
            "sodiumMg": 850,
            "sugarG": 10,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":2.95,"Essence":3.68,"Matter":3.89,"Substance":3.53},
          thermodynamicProperties: {"heat":0.0631,"entropy":0.3186,"reactivity":1.9877,"gregsEnergy":-0.57,"kalchm":0.1737,"monica":0.6887},
          "substitutions": [
            {
              "originalIngredient": "chicken",
              "substituteOptions": [
                "paneer (Paneer Makhani)",
                "roasted cauliflower (vegan, use cashew/coconut cream)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Hyderabadi Biryani",
          "description": "The 'Kacchi' method of biryani construction. Raw, marinated meat is layered with 70% cooked long-grain basmati rice in a heavy pot, sealed with a flour dough (Dum), and cooked over slow heat. The meat steams in its own juices while the rice absorbs the rising aromatic steam, creating a perfect vertical stratification of flavor.",
          "details": {
            "cuisine": "Indian (Hyderabad)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 60,
            "baseServingSize": 6,
            "spiceLevel": "Hot",
            "season": [
              "all",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "goat meat or chicken",
              "notes": "Bone-in chunks."
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "extra-long grain basmati rice",
              "notes": "Must be high-quality aged rice."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "fried onions (birista)",
              "notes": "Thinly sliced and deep-fried until dark brown."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "Greek yogurt",
              "notes": "For the meat marinade."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "For the marinade."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "shahi jeera (black cumin)",
              "notes": "For the rice and marinade."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "saffron threads",
              "notes": "Soaked in 1/4 cup warm milk."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh mint and cilantro",
              "notes": "Chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "ghee",
              "notes": "For layering."
            }
          ],
          "instructions": [
            "Step 1: Marinate (Raw). Mix raw meat with yogurt, ginger-garlic paste, birista, mint, cilantro, salt, and spices. Marinate for at least 4 hours (overnight for goat).",
            "Step 2: Parboil Rice. Boil rice in salted water with whole spices until only 70% cooked (grain should have a firm core). Drain.",
            "Step 3: Layering. In a heavy bottomed pot, layer the raw marinated meat at the bottom. Spread the parboiled rice over the meat.",
            "Step 4: Garnish. Drizzle saffron milk and ghee over the rice. Add more mint and birista.",
            "Step 5: The Dum (Seal). Seal the pot lid with a long rope of dough (wheat flour and water).",
            "Step 6: Cook. Cook on high for 15 mins, then place the pot on a tawa (griddle) and cook on lowest heat for 45 mins. The steam trapped inside is the alchemy.",
            "Step 7: Serve. Break the seal. Scoop from the bottom to get both meat and fragrant rice. Serve with Salan and Raita."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "marinating",
              "steaming",
              "dum-cooking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.15,
            "Earth": 0.35,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Jupiter",
              "Mars"
            ],
            "signs": [
              "Sagittarius",
              "Leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 750,
            "proteinG": 38,
            "carbsG": 85,
            "fatG": 32,
            "fiberG": 4,
            "sodiumMg": 950,
            "sugarG": 4,
            "vitamins": [
              "Vitamin B12",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.75,"Essence":3.93,"Matter":3.91,"Substance":3.7},
          thermodynamicProperties: {"heat":0.0965,"entropy":0.4014,"reactivity":2.3909,"gregsEnergy":-0.8633,"kalchm":1.1771,"monica":0.1479},
          "substitutions": [
            {
              "originalIngredient": "goat meat",
              "substituteOptions": [
                "chicken",
                "mixed vegetables (for Veg Biryani - requires pre-cooking the veg slightly)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Palak Paneer",
          "description": "A refined North Indian classic. Fresh spinach is blanched and rapidly cooled to preserve its vibrant green color (chlorophyll protection), then pureed and simmered with a delicate tempering of ginger, garlic, and cumin, providing a verdant, silky bed for cubes of fresh paneer cheese.",
          "details": {
            "cuisine": "Indian (Punjabi)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "Mild-Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "fresh spinach",
              "notes": "Washed and stems removed."
            },
            {
              "amount": 250,
              "unit": "g",
              "name": "paneer cheese",
              "notes": "Cut into 1-inch cubes. Pan-fried if desired."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "onion",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Crushed."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "green chilies",
              "notes": "Slit."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the silky finish."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin seeds",
              "notes": "For tempering."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "garam masala",
              "notes": "Added at the end."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "butter or ghee",
              "notes": "For sautéing."
            }
          ],
          "instructions": [
            "Step 1: Blanch. Boil spinach in water for 2 mins. Immediately plunge into an ice bath. Drain and puree until smooth with green chilies.",
            "Step 2: Sauté. Heat ghee. Sizzle cumin seeds. Add onions and sauté until translucent. Add ginger-garlic paste and fry for 1 min.",
            "Step 3: The Green. Pour in the spinach puree. Add a little water if too thick. Simmer for 5 mins. Season with salt.",
            "Step 4: The Cheese. Gently fold in the paneer cubes. Simmer for 2 mins.",
            "Step 5: Finish. Stir in garam masala and heavy cream. Remove from heat immediately to keep the color bright green."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "blanching",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
            "Earth": 0.4,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
            ],
            "signs": [
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 18,
            "carbsG": 12,
            "fatG": 24,
            "fiberG": 6,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin K",
              "Vitamin A",
              "Folate"
            ],
            "minerals": [
              "Calcium",
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":2.67,"Essence":3.51,"Matter":4.08,"Substance":3.6},
          thermodynamicProperties: {"heat":0.0493,"entropy":0.2893,"reactivity":1.6225,"gregsEnergy":-0.42,"kalchm":0.0362,"monica":-0.0376},
          "substitutions": [
            {
              "originalIngredient": "paneer",
              "substituteOptions": [
                "tofu cubes (vegan)",
                "halloumi (saltier)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Chole Bhature",
          "description": "The ultimate Punjabi street food duo. Chole is a dark, intensely spiced chickpea curry (dyed with black tea), paired with Bhature—large, fermented, deep-fried leavened bread that puffs into a golden balloon.",
          "details": {
            "cuisine": "Indian (Punjabi)",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 60,
            "baseServingSize": 4,
            "spiceLevel": "Hot",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "dried chickpeas (kabuli chana)",
              "notes": "Soaked overnight with a black tea bag for color."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour (maida)",
              "notes": "For the bhature."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "yogurt",
              "notes": "For the bhature dough fermentation."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "baking powder",
              "notes": "For the bhature lift."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "anardana powder (dried pomegranate seeds)",
              "notes": "The secret to the authentic sourness of Chole."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "For the curry."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "tomatoes",
              "notes": "Pureed."
            }
          ],
          "instructions": [
            "Step 1: Boil Chana. Pressure cook soaked chickpeas with a tea bag, salt, and water until tender. Discard tea bag.",
            "Step 2: Bhature Dough. Mix flour, yogurt, baking powder, sugar, salt, and oil. Knead into a soft dough. Let ferment for 4-6 hours.",
            "Step 3: Chole Base. Sauté onions, ginger-garlic paste, and tomato puree. Add Chole Masala and anardana powder. Fry until oil separates.",
            "Step 4: Combine. Add chickpeas to the base with some of their cooking water. Simmer until the gravy is thick and dark.",
            "Step 5: Fry Bhature. Roll dough into large ovals. Deep fry in very hot oil. Press down with a slotted spoon so they puff up like balloons.",
            "Step 6: Serve hot with pickled onions and green chilies."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "brunch",
              "street food",
              "vegetarian"
            ],
            "cookingMethods": [
              "fermenting",
              "boiling",
              "deep-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.45,
            "Water": 0.15,
            "Earth": 0.3,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Jupiter"
            ],
            "signs": [
              "Aries",
              "Sagittarius"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 680,
            "proteinG": 18,
            "carbsG": 85,
            "fatG": 32,
            "fiberG": 12,
            "sodiumMg": 850,
            "sugarG": 4,
            "vitamins": [
              "Vitamin C",
              "Folate"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":2.53,"Essence":3.08,"Matter":2.59,"Substance":2.28},
          thermodynamicProperties: {"heat":0.0914,"entropy":0.3154,"reactivity":2.5527,"gregsEnergy":-0.7136,"kalchm":4.346,"monica":0.4654},
          "substitutions": [
            {
              "originalIngredient": "yogurt (bhature)",
              "substituteOptions": [
                "lemon juice and warm water (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Malai Kofta",
          "description": "The peak of Mughlai luxury. Deep-fried dumplings (koftas) made of paneer and potato are submerged in a 'Malai' sauce—a rich, creamy, and slightly sweet onion-cashew gravy scented with saffron and cardamom.",
          "details": {
            "cuisine": "Indian (Mughlai)",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "winter",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 250,
              "unit": "g",
              "name": "paneer",
              "notes": "Grated."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "potatoes",
              "notes": "Boiled and mashed."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "raisins and cashews",
              "notes": "Finely chopped, for the kofta center."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "cashew paste",
              "notes": "For the gravy base."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the finishing touch."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "onion-tomato puree",
              "notes": "Boiled and ground for a smooth white/gold gravy."
            }
          ],
          "instructions": [
            "Step 1: Make Koftas. Mix paneer, potato, cornstarch, and salt. Form into balls, stuffing the center with chopped raisins/nuts. Deep fry until golden.",
            "Step 2: The Gravy. Sauté whole spices (cardamom, cinnamon). Add the boiled onion-tomato-cashew paste. Simmer until the sauce is velvety.",
            "Step 3: Season. Add salt, a pinch of sugar, and crushed kasuri methi.",
            "Step 4: Finish. Stir in the heavy cream.",
            "Step 5: Assemble. Place the hot koftas in a serving dish and pour the gravy over them right before serving. (If you simmer them in the gravy, they will disintegrate)."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration",
              "vegetarian"
            ],
            "cookingMethods": [
              "deep-frying",
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
            "Earth": 0.35,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
            ],
            "signs": [
              "Libra",
              "Cancer"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 550,
            "proteinG": 14,
            "carbsG": 35,
            "fatG": 42,
            "fiberG": 4,
            "sodiumMg": 520,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":1.28,"Essence":2.61,"Matter":3.2,"Substance":2.89},
          thermodynamicProperties: {"heat":0.0182,"entropy":0.2368,"reactivity":1.3466,"gregsEnergy":-0.3007,"kalchm":0.0189,"monica":0.4188},
          "substitutions": [
            {
              "originalIngredient": "paneer",
              "substituteOptions": [
                "extra firm tofu (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Pani Puri (Golgappa)",
          "description": "The quintessential Indian street food experience. It is an interactive study in flavor and texture explosion: a fragile, crispy semolina sphere (puri) is filled with a cooling potato-chickpea mash and submerged in a 'Pani'—a violently tart, spicy, and herbaceous mint water.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "Hot",
            "season": [
              "summer",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 24,
              "unit": "whole",
              "name": "crispy puris",
              "notes": "Made from semolina and flour."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "fresh mint leaves",
              "notes": "For the spicy water."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh cilantro",
              "notes": "For the spicy water."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "tamarind paste",
              "notes": "For the sweet-sour balance."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "chaat masala",
              "notes": "Essential for the 'zing'."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kala namak (black salt)",
              "notes": "Essential for the authentic sulfuric umami."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "potatoes",
              "notes": "Boiled and mashed for the filling."
            }
          ],
          "instructions": [
            "Step 1: The Pani. Blend mint, cilantro, green chilies, and ginger with a little water. Strain into a large jug. Add 4 cups of chilled water, tamarind, chaat masala, and black salt. Refrigerate.",
            "Step 2: The Filling. Mix mashed potatoes with boiled chickpeas, chili powder, and cumin powder.",
            "Step 3: The Ritual. Gently crack the top of a puri with your thumb. Stuff with a little filling. Dip the entire puri into the chilled spicy water. Consume in one single bite to experience the flavor explosion."
          ],
          "classifications": {
            "mealType": [
              "snack",
              "street food",
              "vegan"
            ],
            "cookingMethods": [
              "blending",
              "assembling"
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
              "Mercury"
            ],
            "signs": [
              "Aries",
              "Gemini"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 250,
            "proteinG": 6,
            "carbsG": 45,
            "fatG": 8,
            "fiberG": 6,
            "sodiumMg": 950,
            "sugarG": 8,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":1.88,"Essence":2.27,"Matter":2.91,"Substance":2.74},
          thermodynamicProperties: {"heat":0.0509,"entropy":0.3475,"reactivity":1.8239,"gregsEnergy":-0.583,"kalchm":0.0595,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "puris",
              "substituteOptions": [
                "no direct substitute"
              ]
            }
          ]
        },
        {
          "name": "Authentic Baingan Bharta",
          "description": "A rustic North Indian dish where the alchemy relies on the direct fire charring of a large eggplant. The skin is carbonized to infuse the flesh with a profound smokiness, then mashed and sautéed with aromatics to create a dense, earthy, and sweet-savory vegetable mash.",
          "details": {
            "cuisine": "Indian (Punjabi)",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "large",
              "name": "globe eggplant",
              "notes": "Roasted over an open flame until collapsed."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "onions",
              "notes": "Finely chopped."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "tomatoes",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ginger-garlic paste",
              "notes": "Crushed."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin seeds",
              "notes": "For tempering."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "red chili powder",
              "notes": "Adjust for heat."
            }
          ],
          "instructions": [
            "Step 1: The Char. Prick eggplant. Roast directly on gas burner until skin is charred and flesh is soft. Steam in a bowl for 10 mins. Peel and mash flesh.",
            "Step 2: Sauté. Heat oil. Crackle cumin. Sauté onions until golden. Add ginger-garlic paste and fry for 1 min.",
            "Step 3: The Base. Add tomatoes and spices. Cook until tomatoes turn mushy and oil separates.",
            "Step 4: Combine. Stir in the smoky mashed eggplant. Cook for 10 minutes on low heat to meld flavors.",
            "Step 5: Finish. Garnish with fresh cilantro and serve with hot Phulkas (rotis)."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "vegan",
              "vegetarian"
            ],
            "cookingMethods": [
              "charring",
              "sautéing",
              "mashing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.45,
            "Water": 0.1,
            "Earth": 0.35,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Saturn"
            ],
            "signs": [
              "Scorpio",
              "Capricorn"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 180,
            "proteinG": 4,
            "carbsG": 22,
            "fatG": 10,
            "fiberG": 8,
            "sodiumMg": 350,
            "sugarG": 8,
            "vitamins": [
              "Vitamin C",
              "Vitamin B6"
            ],
            "minerals": [
              "Potassium",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":2.37,"Essence":2.83,"Matter":2.44,"Substance":2.13},
          thermodynamicProperties: {"heat":0.0921,"entropy":0.3168,"reactivity":2.3619,"gregsEnergy":-0.6563,"kalchm":3.3268,"monica":1.1538},
          "substitutions": [
            {
              "originalIngredient": "eggplant",
              "substituteOptions": [
                "no substitute for this specific smoky profile"
              ]
            }
          ]
        },
            {
              "name": "Authentic Rogan Josh",
              "description": "The crown jewel of Kashmiri cuisine. Tender lamb is slow-braised in a vibrant red sauce, flavored not with tomatoes, but with the essence of dried cockscomb flowers (Ratan Jot) and an intense aromatic matrix of fennel and ginger.",
              "details": {
                "cuisine": "Indian (Kashmiri)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 120,
                "baseServingSize": 4,
                "spiceLevel": "Medium",
                "season": [
                  "winter"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "Lamb shoulder",
                  "notes": "Bone-in, cut into chunks."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Yogurt",
                  "notes": "Whisked, room temperature."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "Kashmiri red chili powder",
                  "notes": "For vibrant color without extreme heat."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "Fennel powder",
                  "notes": "Primary aromatic."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "Ginger powder",
                  "notes": "Sun-dried ginger (Sonth)."
                },
                {
                  "amount": 1,
                  "unit": "pinch",
                  "name": "Asafoetida (Hing)",
                  "notes": "Essential for Kashmiri Pandit style."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "Mustard oil",
                  "notes": "Heated to smoking point to remove bitterness."
                }
              ],
              "instructions": [
                "Step 1: The Oil Prep. Heat mustard oil in a heavy pot until it smokes. Turn off heat, let it cool slightly, then return to medium heat. This removes the harsh raw sulfur smell.",
                "Step 2: The Searing. Add whole spices (cardamom, cloves, bay leaf) and then the lamb chunks. Sear aggressively until deeply browned.",
                "Step 3: The Red Matrix. Whisk the chili powder, fennel, and ginger powder into the yogurt. Pour this mixture over the meat.",
                "Step 4: The Slow Braise. Reduce heat to low. Cover and cook for 1.5 to 2 hours. The meat must cook in its own juices and the yogurt moisture. Do not add water.",
                "Step 5: The Bloom. The dish is ready when the oil (the 'Rogan') separates and floats to the top, reflecting a deep, jewel-like red color. Serve with steamed basmati rice."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "braising",
                  "searing"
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
                  "Mars",
                  "Sun"
                ],
                "signs": [
                  "aries",
                  "scorpio"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 580,
                "proteinG": 45,
                "carbsG": 8,
                "fatG": 42,
                "fiberG": 2,
                "sodiumMg": 850,
                "sugarG": 4,
                "vitamins": [
                  "Vitamin B12",
                  "Iron"
                ],
                "minerals": [
                  "Zinc",
                  "Potassium"
                ]
              },

              alchemicalProperties: {"Spirit":3.1,"Essence":2.74,"Matter":2.94,"Substance":2.85},
              thermodynamicProperties: {"heat":0.1155,"entropy":0.4603,"reactivity":2.3478,"gregsEnergy":-0.9652,"kalchm":1.1205,"monica":0.4842},
              "substitutions": [
                {
                  "originalIngredient": "Lamb shoulder",
                  "substituteOptions": [
                    "Goat meat",
                    "Beef chuck"
                  ]
                }
              ]
            },
            {
              "name": "Authentic Pav Bhaji",
              "description": "The kinetic pulse of Mumbai street food. A thick, spicy vegetable mash (bhaji) is violently crushed on a flat iron griddle, incorporating massive amounts of butter, served with soft, ghee-toasted bread rolls (pav).",
              "details": {
                "cuisine": "Indian (Street)",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 25,
                "baseServingSize": 4,
                "spiceLevel": "High",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "Mixed vegetables",
                  "notes": "Potatoes, cauliflower, peas, carrots - boiled."
                },
                {
                  "amount": 3,
                  "unit": "large",
                  "name": "Tomatoes",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 1,
                  "unit": "large",
                  "name": "Green bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "Pav Bhaji Masala",
                  "notes": "Concentrated spice blend."
                },
                {
                  "amount": 100,
                  "unit": "g",
                  "name": "Salted butter",
                  "notes": "Amul brand is traditional; used at every stage."
                },
                {
                  "amount": 8,
                  "unit": "whole",
                  "name": "Pav rolls",
                  "notes": "Soft white bread rolls."
                }
              ],
              "instructions": [
                "Step 1: The Base Sauté. On a large flat griddle (tawa) or wide pan, sauté onions and bell peppers in a massive knob of butter.",
                "Step 2: The Red Acid. Add tomatoes and cook until they collapse into a pulp. Stir in the Pav Bhaji masala and salt.",
                "Step 3: The Mash. Add the boiled mixed vegetables. Using a flat potato masher, violently crush and mix the vegetables into the tomato-butter matrix directly on the griddle.",
                "Step 4: The Hydration. Add a splash of hot water if the mash is too dry. It should be thick but flowing. Add more butter. Let it sizzle and emulsify.",
                "Step 5: The Toast. Slice the pav rolls horizontally. Toast them on the same griddle with butter and a pinch of spice until golden. Serve the bubbling bhaji with raw onions, lime wedges, and extra butter."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "snack"
                ],
                "cookingMethods": [
                  "mashing",
                  "griddling"
                ]
              },
              "elementalProperties": {
                "Fire": 0.4,
                "Water": 0.15,
                "Earth": 0.35,
                "Air": 0.1
              },
              "astrologicalAffinities": {
                "planets": [
                  "Sun",
                  "Mars"
                ],
                "signs": [
                  "leo",
                  "aries"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 480,
                "proteinG": 12,
                "carbsG": 65,
                "fatG": 28,
                "fiberG": 10,
                "sodiumMg": 1100,
                "sugarG": 12,
                "vitamins": [
                  "Vitamin C",
                  "Vitamin A"
                ],
                "minerals": [
                  "Potassium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":1.75,"Essence":2.9,"Matter":2.53,"Substance":2.25},
              thermodynamicProperties: {"heat":0.047,"entropy":0.2359,"reactivity":2.0167,"gregsEnergy":-0.4287,"kalchm":0.8994,"monica":0.8752},
              "substitutions": [
                {
                  "originalIngredient": "Butter",
                  "substituteOptions": [
                    "Vegan butter (for vegan option)"
                  ]
                }
              ]
            },
            {
              "name": "Authentic Prawn Gassi",
              "description": "A coastal masterpiece from Mangalore. Fresh prawns are submerged in a fiercely orange coconut curry, characterized by the sharp, fruity acidity of tamarind and the deep warmth of roasted Bydagi chilies.",
              "details": {
                "cuisine": "Indian (Mangalorean)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 15,
                "baseServingSize": 2,
                "spiceLevel": "High",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "Tiger prawns",
                  "notes": "Peeled and deveined."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Fresh grated coconut",
                  "notes": "For the ground paste."
                },
                {
                  "amount": 6,
                  "unit": "whole",
                  "name": "Bydagi chilies",
                  "notes": "Roasted until dark and smoky."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "Coriander seeds",
                  "notes": "Roasted."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "Tamarind paste",
                  "notes": "For acidity."
                },
                {
                  "amount": 1,
                  "unit": "sprig",
                  "name": "Curry leaves",
                  "notes": "For tempering."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "Coconut oil",
                  "notes": "For authentic aroma."
                }
              ],
              "instructions": [
                "Step 1: The Gassi Paste. Grind the grated coconut, roasted chilies, coriander seeds, turmeric, and tamarind into an impossibly smooth, vibrant orange paste with a tiny splash of water.",
                "Step 2: The Sizzle. In a pan, heat coconut oil. Add mustard seeds and curry leaves. When they pop, add the coconut-chili paste.",
                "Step 3: The Simmer. Cook the paste for 5 minutes to remove the raw coconut smell. Add half a cup of water to create a thick, pourable curry.",
                "Step 4: The Poach. Add the fresh prawns to the bubbling curry. Cook for exactly 3-4 minutes. Do not overcook; the prawns must be snappy and tender.",
                "Step 5: The Finish. Serve hot with 'Kori Rotti' (crispy rice wafers) or steamed red rice."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch"
                ],
                "cookingMethods": [
                  "simmering",
                  "grinding"
                ]
              },
              "elementalProperties": {
                "Fire": 0.45,
                "Water": 0.35,
                "Earth": 0.15,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Neptune",
                  "Moon"
                ],
                "signs": [
                  "pisces",
                  "cancer"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 380,
                "proteinG": 32,
                "carbsG": 12,
                "fatG": 24,
                "fiberG": 4,
                "sodiumMg": 950,
                "sugarG": 2,
                "vitamins": [
                  "Vitamin B12",
                  "Zinc"
                ],
                "minerals": [
                  "Selenium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":2.78,"Essence":2.95,"Matter":3.12,"Substance":2.95},
              thermodynamicProperties: {"heat":0.0866,"entropy":0.3854,"reactivity":2.3811,"gregsEnergy":-0.8311,"kalchm":0.4928,"monica":0.4188},
              "substitutions": [
                {
                  "originalIngredient": "Prawns",
                  "substituteOptions": [
                    "Fish cubes",
                    "Chicken (for Kori Gassi)"
                  ]
                }
              ]
            },
            {
              "name": "Authentic Aloo Paratha",
              "description": "The heavy, structural breakfast of Punjab. A whole-wheat unleavened dough encapsulates a fiercely spiced potato mash, rolled out and griddled with ghee until the layers fuse and the exterior develops golden brown leopard spots.",
              "details": {
                "cuisine": "Indian (Punjabi)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "Medium",
                "season": [
                  "winter",
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "Atta (Durum whole wheat flour)",
                  "notes": "For the dough."
                },
                {
                  "amount": 2,
                  "unit": "large",
                  "name": "Potatoes",
                  "notes": "Boiled and mashed smooth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "Amchur (Dried mango powder)",
                  "notes": "Essential for sourness."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "Ajwain (Carom seeds)",
                  "notes": "For digestion and aroma."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "Fresh cilantro",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "Ghee",
                  "notes": "For griddling."
                }
              ],
              "instructions": [
                "Step 1: The Dough. Knead the atta with water and a pinch of salt until it is soft and elastic. Let it rest for 20 minutes.",
                "Step 2: The Stuffing. Mix the mashed potatoes with amchur, ajwain, chopped green chilies, cilantro, and salt. Ensure there are no lumps.",
                "Step 3: The Enclosure. Take a ball of dough, flatten it, and place a slightly smaller ball of potato stuffing in the center. Pleat the edges together to seal it completely.",
                "Step 4: The Roll. Gently roll out the stuffed ball into a flat disc. Be careful not to rupture the dough and leak the stuffing.",
                "Step 5: The Fire. Place on a hot tawa (griddle). Cook one side for 30 seconds, flip, and apply a teaspoon of ghee. Flip again and apply ghee. Press down with a spatula until both sides are crisp and golden brown. Serve with a massive dollop of white butter and mango pickle."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch"
                ],
                "cookingMethods": [
                  "kneading",
                  "griddling"
                ]
              },
              "elementalProperties": {
                "Fire": 0.25,
                "Water": 0.1,
                "Earth": 0.55,
                "Air": 0.1
              },
              "astrologicalAffinities": {
                "planets": [
                  "Saturn",
                  "Jupiter"
                ],
                "signs": [
                  "capricorn",
                  "taurus"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 450,
                "proteinG": 10,
                "carbsG": 62,
                "fatG": 22,
                "fiberG": 8,
                "sodiumMg": 650,
                "sugarG": 2,
                "vitamins": [
                  "Vitamin B6",
                  "Niacin"
                ],
                "minerals": [
                  "Magnesium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":1.55,"Essence":2.97,"Matter":2.93,"Substance":2.61},
              thermodynamicProperties: {"heat":0.0287,"entropy":0.2165,"reactivity":1.4961,"gregsEnergy":-0.2951,"kalchm":0.1753,"monica":0.5486},
              "substitutions": [
                {
                  "originalIngredient": "Atta",
                  "substituteOptions": [
                    "Standard whole wheat flour"
                  ]
                }
              ]
            },
            {
              "name": "Authentic Gulab Jamun",
              "description": "The alchemical transformation of milk solids into crystalline luxury. 'Khoya' (reduced milk) is shaped into spheres, deep-fried to a dark mahogany brown, and then submerged in a hot cardamom-rose syrup until they swell into sponges of pure sweetness.",
              "details": {
                "cuisine": "Indian (Dessert)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 30,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "celebration"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Khoya (Mawa)",
                  "notes": "Full-fat milk solids."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "Chenna (Fresh paneer)",
                  "notes": "Crumbled, for texture."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "All-purpose flour",
                  "notes": "For binding."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "Sugar",
                  "notes": "For the syrup."
                },
                {
                  "amount": 1,
                  "unit": "pinch",
                  "name": "Saffron and Cardamom",
                  "notes": "For the syrup."
                },
                {
                  "amount": 4,
                  "unit": "cups",
                  "name": "Ghee",
                  "notes": "For deep frying (traditionally preferred over oil)."
                }
              ],
              "instructions": [
                "Step 1: The Syrup. Boil sugar and water with crushed cardamom and saffron until it reaches a 'half-thread' consistency (slightly sticky). Keep it warm.",
                "Step 2: The Dough. Rub the khoya and chenna together until perfectly smooth. Mix in the flour gently. Knead into a soft, crack-free dough. Do not overwork.",
                "Step 3: The Shape. Form the dough into small, perfectly smooth balls. Any crack will cause them to explode in the hot oil.",
                "Step 4: The Fry. Heat ghee over very low heat. Drop the balls in. They must sink and then slowly rise as the heat penetrates. Fry, constantly rotating the oil, until they are an even, dark golden-brown.",
                "Step 5: The Saturation. Immediately remove from the ghee and drop the hot balls into the warm syrup. Let them soak for at least 2 hours. They will double in size and become incredibly soft. Serve warm."
              ],
              "classifications": {
                "mealType": [
                  "dessert"
                ],
                "cookingMethods": [
                  "deep-frying",
                  "soaking"
                ]
              },
              "elementalProperties": {
                "Fire": 0.15,
                "Water": 0.4,
                "Earth": 0.35,
                "Air": 0.1
              },
              "astrologicalAffinities": {
                "planets": [
                  "Venus",
                  "Moon"
                ],
                "signs": [
                  "taurus",
                  "cancer"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 380,
                "proteinG": 6,
                "carbsG": 55,
                "fatG": 24,
                "fiberG": 0,
                "sodiumMg": 120,
                "sugarG": 48,
                "vitamins": [
                  "Riboflavin",
                  "Vitamin B12"
                ],
                "minerals": [
                  "Calcium",
                  "Phosphorus"
                ]
              },

              alchemicalProperties: {"Spirit":2.41,"Essence":2.68,"Matter":2.53,"Substance":2.4},
              thermodynamicProperties: {"heat":0.0815,"entropy":0.3266,"reactivity":2.2838,"gregsEnergy":-0.6644,"kalchm":1.3667,"monica":0.8752},
              "substitutions": [
                {
                  "originalIngredient": "Khoya",
                  "substituteOptions": [
                    "Milk powder mixed with cream (cheat version)"
                  ]
                }
              ]
            },
            {
              "id": "indian-dinner-all-garlic-butter-naan",
              "name": "Garlic Butter Naan",
              "description": "Blistered, pillowy leavened Indian flatbread enriched with tangy yogurt, seared fast on a screaming-hot cast-iron skillet until charred in spots, then slathered generously with garlic-cilantro melted butter.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 15,
                "baseServingSize": 6,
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
                  "notes": "Plus extra for rolling."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "water",
                  "notes": "Warm (105°F/40°C) for activating yeast."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "active dry yeast",
                  "notes": "Delivers iconic airy chew."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "plain yogurt",
                  "notes": "Whole-milk yogurt tenderizes the dough."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Or ghee, inside the dough."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "granulated sugar",
                  "notes": "Feeds the yeast."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Even dough seasoning."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Melted for brushing the hot naan."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Very finely minced and steeped in warm butter."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Finely chopped, pressed into the butter glaze."
                }
              ],
              "instructions": [
                "Step 1: Proof yeast. Stir yeast and sugar into warm water; let sit 5 minutes until foamy.",
                "Step 2: Mix and knead soft dough. Combine flour and salt in a bowl. Add foamy yeast, plain yogurt, and oil. Knead 6 minutes until soft, smooth, and barely tacky.",
                "Step 3: First rise. Cover in a lightly oiled bowl and let rise 60 minutes until doubled in size.",
                "Step 4: Shape flatbreads. Divide into 6 equal balls. Roll each into a rustic 1/4-inch oval teardrop.",
                "Step 5: Blister on hot cast iron. Heat a dry cast-iron skillet over high heat until lightly smoking. Lay one naan flat; cook 60 to 90 seconds until large puffed bubbles appear, flip, and cook 45 seconds more until lightly charred.",
                "Step 6: Brush hot with garlic butter (melted butter steeped with minced garlic) and scatter with chopped cilantro. Stack wrapped in a clean towel to keep plush."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "side dish"
                ],
                "cookingMethods": [
                  "kneading",
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.203,
                "Water": 0.272,
                "Earth": 0.34,
                "Air": 0.185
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
                "calories": 317,
                "proteinG": 7,
                "carbsG": 43,
                "fatG": 13,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 2.66,
                "Essence": 3.76,
                "Matter": 4.59,
                "Substance": 4.26
              },
              "thermodynamicProperties": {
                "heat": 0.0396,
                "entropy": 0.315,
                "reactivity": 1.6256,
                "gregsEnergy": -0.4724,
                "kalchm": 0.0037,
                "monica": -0.052
              },
              "substitutions": [
                {
                  "originalIngredient": "plain yogurt",
                  "substituteOptions": [
                    "greek yogurt",
                    "buttermilk"
                  ]
                },
                {
                  "originalIngredient": "unsalted butter",
                  "substituteOptions": [
                    "ghee",
                    "olive oil"
                  ]
                }
              ]
            },
            {
              "id": "indian-dinner-all-tandoori-chicken",
              "name": "Tandoori Chicken",
              "description": "Classic clay-oven-inspired roast chicken deeply slashed and marinated in tangy yogurt, lemon, ginger, garlic, garam masala, cumin, coriander, turmeric, and smoky paprika until charred outside and juicy within.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 35,
                "baseServingSize": 4,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "chicken",
                  "notes": "Bone-in skinless thighs and drumsticks slashed deeply so marinade penetrates."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "plain yogurt",
                  "notes": "Whole-milk yogurt tenderizes and chars beautifully."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh lemon juice for bright tang."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "fresh ginger",
                  "notes": "Finely grated."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Finely grated."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "garam masala",
                  "notes": "Warm aromatic spice backbone."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Earthy warmth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "ground coriander",
                  "notes": "Bright citrusy spice."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "paprika",
                  "notes": "Provides rich signature crimson hue."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground turmeric",
                  "notes": "Warm golden undertone."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "cayenne pepper",
                  "notes": "Adjust heat level to preference."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "vegetable oil",
                  "notes": "Helps char evenly."
                },
                {
                  "amount": 1.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Even seasoning."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh garnish."
                }
              ],
              "instructions": [
                "Step 1: Whisk the yogurt marinade. Combine yogurt, lemon juice, ginger, garlic, garam masala, cumin, coriander, paprika, turmeric, cayenne, oil, and salt into a vivid red paste.",
                "Step 2: Marinate deeply. Coat slashed chicken thoroughly, pressing marinade deep into the cuts. Chill at least 4 hours (ideally overnight).",
                "Step 3: Preheat oven to 450°F (230°C) with a wire rack set over a foil-lined rimmed sheet pan.",
                "Step 4: Roast high and hot. Arrange chicken pieces on the rack (spacing apart so air circulates) and roast 25 to 30 minutes until deeply blistered and internal temperature reaches 170°F (77°C) for tender dark meat.",
                "Step 5: Broil 2 to 3 minutes watching closely for signature tandoor char spots. Rest 5 minutes and serve with fresh cilantro, lemon wedges, and red onion."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "marinating",
                  "roasting",
                  "broiling"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.325,
                "Water": 0.1929,
                "Earth": 0.2771,
                "Air": 0.205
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
                "calories": 459,
                "proteinG": 69,
                "carbsG": 11,
                "fatG": 15,
                "fiberG": 3
              },
              "alchemicalProperties": {
                "Spirit": 5.11,
                "Essence": 4.79,
                "Matter": 4.94,
                "Substance": 4.88
              },
              "thermodynamicProperties": {
                "heat": 0.1122,
                "entropy": 0.4813,
                "reactivity": 2.6841,
                "gregsEnergy": -1.1796,
                "kalchm": 1.2369,
                "monica": 2.067
              },
              "substitutions": [
                {
                  "originalIngredient": "plain yogurt",
                  "substituteOptions": [
                    "greek yogurt"
                  ]
                },
                {
                  "originalIngredient": "paprika",
                  "substituteOptions": [
                    "kashmiri red chili powder"
                  ]
                }
              ]
            },
            {
              "id": "indian-dinner-all-chicken-korma",
              "name": "Chicken Korma",
              "description": "Fragrant Mughlai comfort curry braising tender chicken in a lush, velvety golden sauce of caramelized onions, toasted cashews, yogurt, heavy cream, ginger, garlic, coriander, and warm garam masala.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 35,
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
                  "notes": "Boneless skinless chicken thighs cut into 1.5-inch chunks."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "cashews",
                  "notes": "Raw unsalted cashews, soaked in hot water 15 minutes and blended silky."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Thinly sliced and caramelized golden."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "plain yogurt",
                  "notes": "Room temperature so it incorporates smoothly."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Delivers regal velvety texture."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "fresh ginger",
                  "notes": "Grated."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Grated."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground coriander",
                  "notes": "Floral citrus backbone."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Earthy balance."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "garam masala",
                  "notes": "Added near the end for bright perfume."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground turmeric",
                  "notes": "Warm golden tint."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "chicken broth",
                  "notes": "Simmers sauce to silky consistency."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Or ghee."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh garnish."
                }
              ],
              "instructions": [
                "Step 1: Caramelize onions. Melt butter/ghee in a deep skillet over medium heat. Cook sliced onion with a pinch of salt 12 minutes until deep golden brown and sweet.",
                "Step 2: Blend silky base. Cool onions slightly, then blend with soaked drained cashews, ginger, garlic, and 1/3 cup chicken broth until completely velvety.",
                "Step 3: Bloom spices. Return paste to the skillet over medium heat; cook coriander, cumin, and turmeric 2 minutes until oil separates slightly.",
                "Step 4: Simmer chicken. Stir in chicken pieces, remaining broth, yogurt (whisked smooth first), and salt. Cover and simmer gently 15 to 18 minutes until chicken is tender (165°F/74°C).",
                "Step 5: Finish luxuriously. Fold in heavy cream and garam masala, simmering uncovered 3 minutes until glossy. Serve hot garnished with fresh cilantro over basmati rice or naan."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "sautéing",
                  "simmering",
                  "braising"
                ]
              },
              "allergens": [
                "tree nuts",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2786,
                "Water": 0.2393,
                "Earth": 0.3021,
                "Air": 0.18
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
                "calories": 510,
                "proteinG": 55,
                "carbsG": 17,
                "fatG": 25,
                "fiberG": 3
              },
              "alchemicalProperties": {
                "Spirit": 4.82,
                "Essence": 5.58,
                "Matter": 5.67,
                "Substance": 5.38
              },
              "thermodynamicProperties": {
                "heat": 0.0774,
                "entropy": 0.3761,
                "reactivity": 2.3406,
                "gregsEnergy": -0.8028,
                "kalchm": 0.1795,
                "monica": -0.1997
              },
              "substitutions": [
                {
                  "originalIngredient": "cashews",
                  "substituteOptions": [
                    "blanched almonds"
                  ]
                },
                {
                  "originalIngredient": "unsalted butter",
                  "substituteOptions": [
                    "ghee",
                    "olive oil"
                  ]
                }
              ]
            },
            {
              "id": "indian-dinner-all-chicken-vindaloo",
              "name": "Chicken Vindaloo",
              "description": "Bold Goan curry balancing bright tangy vinegar, fiery cayenne and paprika, garlic, ginger, toasted cumin, coriander, and cinnamon in a deeply brick-red slow-simmered sauce over tender chicken and potatoes.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 40,
                "baseServingSize": 4,
                "spiceLevel": "Hot",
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
                  "name": "yukon gold potatoes",
                  "notes": "Cubed into 1-inch chunks."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "apple cider vinegar",
                  "notes": "Signature Goan tang (derived from Portuguese 'vinha d'alhos')."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "tomato paste",
                  "notes": "Deepens the brick-red gravy."
                },
                {
                  "amount": 5,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Grated or crushed into a paste."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "fresh ginger",
                  "notes": "Finely grated."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "paprika",
                  "notes": "Vivid ruby color and sweetness."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "cayenne pepper",
                  "notes": "Fiery Goan heat; adjust to taste."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Warm spice base."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground coriander",
                  "notes": "Citrus lift."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground cinnamon",
                  "notes": "Signature subtle sweet warmth."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground turmeric",
                  "notes": "Earthy gold."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "chicken broth",
                  "notes": "Simmering liquid."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "vegetable oil",
                  "notes": "For sautéing."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh garnish."
                }
              ],
              "instructions": [
                "Step 1: Marinate in spice paste. Whisk vinegar, garlic, ginger, paprika, cayenne, cumin, coriander, cinnamon, turmeric, and salt. Coat chicken well and rest 20 minutes.",
                "Step 2: Brown onions deeply. Heat oil in a heavy pot over medium heat. Cook diced onion 10 to 12 minutes until dark golden brown and sweet.",
                "Step 3: Bloom tomato paste and chicken. Add tomato paste for 2 minutes until rusty, then add marinated chicken with all paste and sear 4 minutes until fragrant.",
                "Step 4: Simmer until lush. Pour in chicken broth and add potato cubes. Bring to a simmer, cover, and cook gently 25 minutes until potatoes are fork-tender, chicken reaches 170°F (77°C), and sauce clings thickly.",
                "Step 5: Taste and balance tang/salt with a tiny splash more vinegar if desired. Serve steaming hot over steamed rice garnished with cilantro."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "marinating",
                  "sautéing",
                  "braising",
                  "simmering"
                ]
              },
              "allergens": [],
              "elementalProperties": {
                "Fire": 0.3,
                "Water": 0.2188,
                "Earth": 0.28,
                "Air": 0.2012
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
                "calories": 452,
                "proteinG": 55,
                "carbsG": 27,
                "fatG": 14,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 5.41,
                "Essence": 5.2,
                "Matter": 6.11,
                "Substance": 5.69
              },
              "thermodynamicProperties": {
                "heat": 0.0937,
                "entropy": 0.443,
                "reactivity": 2.1763,
                "gregsEnergy": -0.8704,
                "kalchm": 0.039,
                "monica": -0.1232
              },
              "substitutions": [
                {
                  "originalIngredient": "chicken",
                  "substituteOptions": [
                    "pork shoulder",
                    "beef chuck"
                  ]
                },
                {
                  "originalIngredient": "apple cider vinegar",
                  "substituteOptions": [
                    "white wine vinegar",
                    "tamarind paste"
                  ]
                }
              ]
            },
            {
              "id": "indian-dinner-all-matar-paneer",
              "name": "Matar Paneer",
              "description": "Beloved North Indian vegetarian staple pairing golden pan-seared cubes of creamy paneer cheese and sweet green peas inside a spiced ginger-garlic onion-tomato gravy finished with garam masala and cilantro.",
              "details": {
                "cuisine": "Indian",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 25,
                "baseServingSize": 4,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 10,
                  "unit": "oz",
                  "name": "paneer",
                  "notes": "Cut into 3/4-inch cubes and soaked briefly in warm water after browning so cubes stay tender."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "peas",
                  "notes": "Sweet green peas (fresh or frozen thawed)."
                },
                {
                  "amount": 14,
                  "unit": "oz",
                  "name": "canned crushed tomatoes",
                  "notes": "Rich bright base."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Finely chopped."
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
                  "notes": "Grated."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Warm earthy note."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground coriander",
                  "notes": "Balanced backbone."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground turmeric",
                  "notes": "Golden warmth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "garam masala",
                  "notes": "Sprinkled at the finish."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "paprika",
                  "notes": "Rich color."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Optional velvety swirl."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Or ghee."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "water",
                  "notes": "Adjusts gravy thickness."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Golden-sear paneer. Melt 1 tbsp butter in a skillet over medium heat. Brown paneer cubes lightly on two sides (3 minutes total); transfer to a bowl of warm lightly salted water to keep plush.",
                "Step 2: Build onion-tomato masala. Melt remaining butter; cook onion 8 minutes until golden. Add ginger and garlic 1 minute, then stir in cumin, coriander, turmeric, and paprika for 30 seconds.",
                "Step 3: Simmer gravy. Pour in crushed tomatoes and cook 6 to 8 minutes until thickened and glossy. Add water and green peas; simmer 5 minutes until peas are bright and tender.",
                "Step 4: Fold in drained paneer cubes gently and simmer 3 minutes to absorb spiced gravy.",
                "Step 5: Finish off heat with garam masala, swirl of heavy cream, and chopped fresh cilantro. Serve warm with garlic butter naan or basmati rice."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "main course"
                ],
                "cookingMethods": [
                  "pan-frying",
                  "sautéing",
                  "simmering"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.28,
                "Water": 0.26,
                "Earth": 0.3,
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
                "calories": 425,
                "proteinG": 20,
                "carbsG": 26,
                "fatG": 28,
                "fiberG": 8
              },
              "alchemicalProperties": {
                "Spirit": 4.9,
                "Essence": 6.02,
                "Matter": 5.9,
                "Substance": 5.24
              },
              "thermodynamicProperties": {
                "heat": 0.0753,
                "entropy": 0.3311,
                "reactivity": 2.2861,
                "gregsEnergy": -0.6816,
                "kalchm": 0.5725,
                "monica": -0.5347
              },
              "substitutions": [
                {
                  "originalIngredient": "paneer",
                  "substituteOptions": [
                    "extra-firm tofu for vegan"
                  ]
                },
                {
                  "originalIngredient": "heavy cream",
                  "substituteOptions": [
                    "cashew cream",
                    "plain yogurt"
                  ]
                }
              ]
            }
        ],
      winter: [
        {
          "name": "Authentic Rogan Josh",
          "description": "The crown jewel of Kashmiri cuisine. It is a brilliant study in the color red, using either Kashmiri red chilies or Ratan Jot (alkanet root) to achieve a deep crimson hue. The alchemy involves a thin, oil-based gravy flavored with fennel and dry ginger (sonth), excluding onions and garlic in its most traditional Brahman form.",
          "details": {
            "cuisine": "Indian (Kashmiri)",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 90,
            "baseServingSize": 4,
            "spiceLevel": "Medium-Hot",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 800,
              "unit": "g",
              "name": "lamb or mutton",
              "notes": "Cut into chunks, bone-in."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "mustard oil",
              "notes": "Essential for authentic Kashmiri flavor. Must be heated to smoking point then cooled slightly."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "Greek yogurt",
              "notes": "Whisked. The primary liquid base."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Kashmiri red chili powder",
              "notes": "Provides intense color with mild-medium heat."
            },
            {
              "amount": 1.5,
              "unit": "tbsp",
              "name": "fennel powder (saunf)",
              "notes": "The dominant aromatic."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dry ginger powder (sonth)",
              "notes": "Essential."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "asafoetida (hing)",
              "notes": "Replaces onions/garlic."
            }
          ],
          "instructions": [
            "Step 1: The Oil. Heat mustard oil to smoking point. Turn off heat, let cool slightly. Add whole spices (cardamom, cloves).",
            "Step 2: Sear. Add lamb pieces and hing. Brown meat thoroughly.",
            "Step 3: The Infusion. Whisk chili powder, fennel, and ginger into the yogurt. Add this mixture to the meat. Stir constantly to prevent curdling.",
            "Step 4: Braise. Add a splash of water. Cover and simmer over lowest heat for 1 to 1.5 hours until the meat is falling off the bone and the oil separates and floats to the top (Rogan).",
            "Step 5: Serve with steamed white rice (Saffron rice)."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "searing",
              "braising"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.15,
            "Earth": 0.35,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Saturn"
            ],
            "signs": [
              "Aries",
              "Scorpio"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 580,
            "proteinG": 42,
            "carbsG": 12,
            "fatG": 40,
            "fiberG": 2,
            "sodiumMg": 620,
            "sugarG": 4,
            "vitamins": [
              "Vitamin B12",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.1,"Essence":2.74,"Matter":2.94,"Substance":2.85},
          thermodynamicProperties: {"heat":0.1172,"entropy":0.4687,"reactivity":2.3496,"gregsEnergy":-0.9842,"kalchm":1.1205,"monica":0.4842},
          "substitutions": [
            {
              "originalIngredient": "lamb",
              "substituteOptions": [
                "beef",
                "jackfruit (requires adjusted cooking time)"
              ]
            }
          ]
        },
        {
          name: "Dal Tadka",
          description: "Dal Tadka is the everyday soul food of the Indian subcontinent - a preparation of split yellow lentils (toor dal) cooked until they dissolve into a thick, golden, mineral-rich liquid, then dramatically elevated by the tadka (tempering) technique: a sizzling ladle of ghee, smoking with whole cumin seeds, dried red chilies, mustard seeds, and curry leaves, is poured directly onto the dal at the table, the fat extracting and concentrating volatile aromatic compounds into an explosive bloom of fragrance that transforms the humble lentil soup into something transcendent.",
          details: {"cuisine":"Indian","prepTimeMinutes":15,"cookTimeMinutes":45,"baseServingSize":4,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":1,"unit":"cup","name":"Toor dal (split yellow pigeon peas)","notes":"Rinsed well."},{"amount":1,"unit":"medium","name":"Tomato","notes":"Finely chopped."},{"amount":1,"unit":"medium","name":"White onion","notes":"Finely diced."},{"amount":1,"unit":"tsp","name":"Ground turmeric","notes":"Essential for color and anti-inflammatory properties."},{"amount":3,"unit":"cloves","name":"Garlic","notes":"Minced."},{"amount":1,"unit":"inch","name":"Fresh ginger","notes":"Grated."},{"amount":3,"unit":"tbsp","name":"Ghee","notes":"Clarified butter - for the tadka. Do not substitute oil for best results."},{"amount":1,"unit":"tsp","name":"Cumin seeds","notes":"Whole, for the tadka."},{"amount":2,"unit":"whole","name":"Dried red chilies","notes":"For the tadka."},{"amount":8,"unit":"leaves","name":"Curry leaves","notes":"Fresh, for the tadka - dried are inferior."}],
          instructions: ["Step 1: Rinse the toor dal in several changes of water until the water runs clear. Combine with 3 cups of water, turmeric, and a pinch of salt in a pressure cooker or heavy pot.","Step 2: If using a pressure cooker, cook for 3 whistles (about 15 minutes). If using a regular pot, cook covered for 45 minutes until the lentils completely dissolve into a smooth, porridge-like consistency. Whisk vigorously to help them break down completely.","Step 3: In a separate pan, heat 1 tablespoon of ghee over medium heat. Fry the onions until deeply golden and caramelized, about 15 minutes. Add garlic and ginger and fry for 2 more minutes. Add tomato and cook until the tomato breaks down and the oil separates to the edges of the pan.","Step 4: Add the cooked lentils to the pan with the onion-tomato base. Add 1 cup of hot water to adjust consistency to a thick, flowing soup. Season generously with salt. Simmer together for 10 minutes.","Step 5: For the tadka, heat the remaining ghee in a small pan over high heat until it shimmers and just begins to smoke. Add the whole cumin seeds - they should spit and sizzle violently. Add dried red chilies and curry leaves (stand back - the curry leaves will explode). Cook for 15 seconds only.","Step 6: Pour the sizzling, smoking tadka directly over the dal. Serve immediately with basmati rice and hot roti."],
          classifications: {"mealType":["lunch","dinner"],"cookingMethods":["pressure-cooking","tempering","simmering"]},
          elementalProperties: {"Fire":0.3,"Water":0.35,"Earth":0.25,"Air":0.1},
          astrologicalAffinities: {"planets":["Saturn","Jupiter","Sun"],"signs":["capricorn","sagittarius","leo"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":4.5,"Essence":4.16,"Matter":4.14,"Substance":3.74},
          thermodynamicProperties: {"heat":0.1253,"entropy":0.4335,"reactivity":2.686,"gregsEnergy":-1.0391,"kalchm":6.576,"monica":0.5298},
          substitutions: [{"originalIngredient":"Toor dal","substituteOptions":["Red lentils (masoor dal)","Chana dal (chickpea lentils)"]},{"originalIngredient":"Ghee","substituteOptions":["Coconut oil","Butter"]}],
            nutritionPerServing: {"calories":72,"proteinG":2,"carbsG":12,"fatG":2,"fiberG":2,"sodiumMg":7,"sugarG":4,"vitamins":["Vitamin C","Vitamin K","Vitamin A","Folate","Vitamin B6","Vitamin E"],"minerals":["Potassium","Manganese","Selenium","Magnesium","Iron","Calcium","Phosphorus"]}
        },
        {
          name: "Palak Paneer",
          description: "Palak Paneer is one of the most celebrated vegetarian dishes in the world - a vividly green spinach gravy of remarkable richness and depth, studded with golden-fried cubes of fresh paneer (Indian cottage cheese) that hold their form while absorbing the spiced spinach sauce around them. The technique requires blanching fresh spinach briefly, then blending it into a smooth vivid puree before combining with a deeply cooked onion-tomato base perfumed with garam masala, ensuring the finished dish retains its vivid chlorophyll color.",
          details: {"cuisine":"Indian","prepTimeMinutes":25,"cookTimeMinutes":30,"baseServingSize":4,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":1,"unit":"lb","name":"Fresh spinach","notes":"Baby or mature leaves, stems removed."},{"amount":0.75,"unit":"lb","name":"Paneer","notes":"Cut into 1-inch cubes and shallow-fried until golden."},{"amount":2,"unit":"medium","name":"Onions","notes":"Finely diced."},{"amount":3,"unit":"medium","name":"Tomatoes","notes":"Pureed or finely chopped."},{"amount":1,"unit":"tbsp","name":"Ginger-garlic paste","notes":"Fresh ginger and garlic blended together."},{"amount":1,"unit":"tsp","name":"Garam masala","notes":"Good quality, added at the end."},{"amount":1,"unit":"tsp","name":"Ground cumin","notes":"For the base."},{"amount":0.5,"unit":"cup","name":"Heavy cream or yogurt","notes":"For richness."},{"amount":3,"unit":"tbsp","name":"Ghee or oil","notes":"For cooking."}],
          instructions: ["Step 1: Blanch the fresh spinach in heavily salted boiling water for just 2 minutes until wilted but still vivid green. Immediately transfer to ice water to stop the cooking and preserve the chlorophyll. Drain and blend into a smooth, bright green puree. Do not cook longer or the puree will turn dull and grey.","Step 2: Cut the paneer into cubes and shallow fry in hot ghee until golden brown on all sides. Remove and set aside on paper towels. (This step prevents the paneer from dissolving in the gravy.)","Step 3: In the same pan, heat ghee over medium-high heat. Add the finely diced onions and cook, stirring frequently, for 20 minutes until deeply caramelized and turning reddish-brown. This foundational stage is non-negotiable.","Step 4: Add the ginger-garlic paste and fry for 2 minutes. Add pureed tomatoes and cook vigorously until the oil completely separates from the masala and pools at the edges - about 15 minutes. This oil separation signals the masala is cooked.","Step 5: Add cumin, coriander powder, and red chili powder. Stir for 1 minute. Fold in the spinach puree. Simmer for 5 minutes.","Step 6: Gently add the fried paneer cubes. Stir in cream and garam masala. Simmer for 3 minutes more. Serve with warm naan or steamed basmati rice, with a drizzle of cream."],
          classifications: {"mealType":["lunch","dinner"],"cookingMethods":["blanching","sauteing","simmering"]},
          elementalProperties: {"Fire":0.25,"Water":0.3,"Earth":0.35,"Air":0.1},
          astrologicalAffinities: {"planets":["Venus","Moon","Jupiter"],"signs":["taurus","cancer","pisces"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":3.02,"Essence":3.93,"Matter":4.08,"Substance":3.68},
          thermodynamicProperties: {"heat":0.0593,"entropy":0.3032,"reactivity":1.9501,"gregsEnergy":-0.5318,"kalchm":0.1628,"monica":0.241},
          substitutions: [{"originalIngredient":"Paneer","substituteOptions":["Extra-firm tofu","Halloumi cheese"]},{"originalIngredient":"Heavy cream","substituteOptions":["Coconut cream","Cashew cream"]}],
            nutritionPerServing: {"calories":59,"proteinG":2,"carbsG":10,"fatG":2,"fiberG":2,"sodiumMg":8,"sugarG":5,"vitamins":["Vitamin K","Vitamin A","Vitamin C","Folate","Vitamin B6"],"minerals":["Iron","Calcium","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Chicken Tikka Masala",
          description: "Chicken Tikka Masala is the product of Indian tandoor cooking meeting a creamy tomato-based sauce that many food historians trace to the post-independence diaspora. Chicken pieces are marinated in spiced yogurt, threaded on skewers, and charred at extreme heat in a clay tandoor oven until they develop a deep char on the exterior while remaining moist within. These charred tikka pieces are then simmered in a velvety, orange-red sauce of tomatoes, cream, butter, and an aromatic spice blend until the flavors integrate completely.",
          details: {"cuisine":"Indian","prepTimeMinutes":45,"cookTimeMinutes":40,"baseServingSize":4,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":1.5,"unit":"lbs","name":"Chicken thighs or breasts","notes":"Cut into 2-inch pieces."},{"amount":0.75,"unit":"cup","name":"Full-fat yogurt","notes":"For the marinade."},{"amount":2,"unit":"tbsp","name":"Tikka masala spice blend","notes":"Or: cumin, coriander, turmeric, paprika, garam masala, ginger."},{"amount":3,"unit":"medium","name":"Tomatoes","notes":"Pureed, or 1 can crushed tomatoes."},{"amount":2,"unit":"medium","name":"Onions","notes":"Finely diced."},{"amount":0.5,"unit":"cup","name":"Heavy cream","notes":"For the sauce richness."},{"amount":2,"unit":"tbsp","name":"Butter","notes":"For the makhani-style richness."},{"amount":1,"unit":"tbsp","name":"Kashmiri red chili powder","notes":"For color without excessive heat."},{"amount":1,"unit":"tsp","name":"Dried fenugreek leaves (kasuri methi)","notes":"The secret ingredient - adds a distinctive bittersweet note."}],
          instructions: ["Step 1: Combine the chicken pieces with yogurt, tikka spice blend, lemon juice, salt, and oil. Marinate for at least 4 hours or overnight in the refrigerator. The yogurt proteins tenderize the meat while the spices penetrate.","Step 2: Grill the marinated chicken on skewers over very high heat - or broil under the highest broiler setting - until deeply charred with black spots on the edges. The exterior should be slightly burnt. Set aside.","Step 3: Heat butter and oil in a heavy pan. Add onions and cook over medium heat for 20 minutes until deeply caramelized and golden brown. Add ginger-garlic paste and fry for 2 minutes.","Step 4: Add Kashmiri chili powder for color, then pureed tomatoes. Cook vigorously, stirring frequently, until the tomatoes reduce to a thick paste and the oil separates - about 20 minutes. The masala is ready when it looks like a dry, fragrant paste.","Step 5: Add 1 cup of water and simmer for 10 minutes. Blend the sauce until completely smooth for a restaurant-style result. Return to the pan.","Step 6: Add the grilled chicken tikka pieces and any resting juices to the sauce. Simmer for 10 minutes. Stir in heavy cream, kasuri methi (crushed between palms), and garam masala. Simmer 5 more minutes. Serve with naan or basmati rice."],
          classifications: {"mealType":["dinner","lunch"],"cookingMethods":["grilling","sauteing","simmering"]},
          elementalProperties: {"Fire":0.35,"Water":0.25,"Earth":0.25,"Air":0.15},
          astrologicalAffinities: {"planets":["Mars","Sun","Jupiter"],"signs":["aries","leo","sagittarius"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":2.9,"Essence":3.69,"Matter":3.69,"Substance":3.47},
          thermodynamicProperties: {"heat":0.0645,"entropy":0.3317,"reactivity":2.2079,"gregsEnergy":-0.6678,"kalchm":0.2924,"monica":0.6974},
          substitutions: [{"originalIngredient":"Chicken thighs","substituteOptions":["Paneer cubes","Cauliflower florets","Shrimp"]},{"originalIngredient":"Heavy cream","substituteOptions":["Coconut cream","Cashew paste"]}],
            nutritionPerServing: {"calories":101,"proteinG":13,"carbsG":9,"fatG":2,"fiberG":2,"sodiumMg":34,"sugarG":5,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin C","Vitamin K","Vitamin A","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Manganese","Iron"]}
        },
        {
          name: "Biryani",
          description: "Biryani is the most celebrated and technically demanding rice dish in South Asian cuisine - a layered masterpiece of the Mughal court that requires separate preparation of the meat and rice, which are then assembled in alternating layers and sealed with dough or cloth before final slow-cooking (dum) in a sealed pot, where the steam from the meat permeates upward through the rice while the rice starches absorb the fragrant meat juices downward, creating a unified yet texturally complex whole.",
          details: {"cuisine":"Indian","prepTimeMinutes":60,"cookTimeMinutes":60,"baseServingSize":6,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":2,"unit":"lbs","name":"Chicken pieces","notes":"Bone-in, skin-on thighs and drumsticks for best flavor."},{"amount":3,"unit":"cups","name":"Aged basmati rice","notes":"Soaked in water for 30 minutes."},{"amount":1,"unit":"cup","name":"Full-fat yogurt","notes":"For marinating the chicken."},{"amount":2,"unit":"large","name":"Onions","notes":"Thinly sliced and fried until deep golden-crispy (birista)."},{"amount":0.5,"unit":"cup","name":"Ghee","notes":"Generously used throughout."},{"amount":1,"unit":"tsp","name":"Saffron threads","notes":"Dissolved in 2 tbsp warm milk."},{"amount":2,"unit":"tbsp","name":"Biryani masala","notes":"Or whole spices: cardamom, cinnamon, cloves, star anise, bay leaf."},{"amount":0.5,"unit":"cup","name":"Fresh mint leaves","notes":"For the layers."},{"amount":0.5,"unit":"cup","name":"Fresh cilantro","notes":"For the layers."}],
          instructions: ["Step 1: Marinate chicken in yogurt, biryani masala, ginger-garlic paste, red chili powder, and salt for minimum 4 hours. Meanwhile, fry sliced onions in ghee over medium heat for 30 minutes until deep golden-brown and crispy (birista). Drain on paper towels.","Step 2: Parboil the soaked basmati rice in heavily salted boiling water with whole spices (bay leaf, cardamom, cloves) until it is exactly 70 percent cooked - the grains should still have a firm, slightly raw center. Drain immediately.","Step 3: Cook the marinated chicken in the remaining ghee with the whole spices until it is about 80 percent cooked - it will finish cooking during the dum steaming stage.","Step 4: In a large heavy-bottomed pot (preferably clay), layer the chicken and its masala on the bottom. Add a generous layer of the parboiled rice. Sprinkle with half the crispy onions, fresh mint, fresh cilantro, and the saffron milk.","Step 5: Add a second layer of remaining rice. Top with remaining crispy onions, herbs, and a drizzle of ghee. Seal the pot airtight with aluminum foil pressed firmly around the rim, then the lid pressed down over it.","Step 6: Cook over very high heat for 5 minutes to build steam inside (you will hear a strong sizzle), then reduce to the absolute lowest heat for 25 minutes. The dum cooking is complete. Let rest sealed for 10 minutes before opening. Serve by scooping through all layers to mix."],
          classifications: {"mealType":["dinner","celebration"],"cookingMethods":["dum-cooking","layering","frying"]},
          elementalProperties: {"Fire":0.3,"Water":0.2,"Earth":0.35,"Air":0.15},
          astrologicalAffinities: {"planets":["Jupiter","Saturn","Sun"],"signs":["sagittarius","capricorn","leo"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.11,"Essence":3.73,"Matter":3.94,"Substance":3.68},
          thermodynamicProperties: {"heat":0.0672,"entropy":0.3452,"reactivity":2.0256,"gregsEnergy":-0.6321,"kalchm":0.1723,"monica":1.3128},
          substitutions: [{"originalIngredient":"Chicken","substituteOptions":["Lamb (raan biryani)","Vegetables and paneer (veg biryani)"]},{"originalIngredient":"Saffron","substituteOptions":["Turmeric for color only (flavor differs)"]}],
            nutritionPerServing: {"calories":94,"proteinG":11,"carbsG":3,"fatG":4,"fiberG":1,"sodiumMg":26,"sugarG":2,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin C","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Manganese","Iron"]}
        },
        {
          name: "Aloo Chaat",
          description: "Aloo Chaat is the quintessential Indian street food experience - a bold, irreverent plate of crispy fried potato cubes tossed with a dizzying complexity of contrasting flavors and textures: the tangy tamarind chutney, the cooling mint-cilantro green chutney, the crunch of papdi (fried wheat crisps) or sev (fried chickpea noodles), the cool shock of yogurt, the sweet complexity of chaat masala, and the heat of fresh chilies all collide on one plate in deliberate, joyful chaos.",
          details: {"cuisine":"Indian","prepTimeMinutes":30,"cookTimeMinutes":20,"baseServingSize":4,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":4,"unit":"medium","name":"Potatoes","notes":"Boiled, peeled, and cut into 1-inch cubes."},{"amount":3,"unit":"tbsp","name":"Oil","notes":"For frying the potato cubes until crispy."},{"amount":2,"unit":"tbsp","name":"Tamarind chutney","notes":"Sweet-sour, store-bought or homemade."},{"amount":3,"unit":"tbsp","name":"Green mint-cilantro chutney","notes":"Blended with garlic, lime, and green chili."},{"amount":0.5,"unit":"cup","name":"Plain yogurt","notes":"Whisked smooth with a pinch of salt."},{"amount":1,"unit":"tsp","name":"Chaat masala","notes":"The defining street food spice blend."},{"amount":0.5,"unit":"tsp","name":"Red chili powder","notes":"For heat."},{"amount":0.5,"unit":"cup","name":"Sev (fried chickpea noodles)","notes":"For the essential crunch."},{"amount":1,"unit":"whole","name":"Red onion","notes":"Finely diced."},{"amount":0.5,"unit":"cup","name":"Fresh pomegranate seeds","notes":"For color and burst of tartness."}],
          instructions: ["Step 1: Boil the potatoes in salted water until completely tender. Cool, peel, and cut into rough 1-inch cubes.","Step 2: Heat oil in a heavy skillet over medium-high heat. Fry the potato cubes in a single layer without stirring for 4 minutes until the bottoms form a golden-brown crust. Flip and fry the other sides. The goal is crispy-edged cubes with a soft interior. Season with salt immediately after frying.","Step 3: Make or prepare the green chutney: blend fresh cilantro, mint leaves, green chilies, garlic, ginger, lime juice, and salt until smooth. Adjust acidity with more lime.","Step 4: Assemble while the potatoes are still warm (or reheat them): place fried potatoes in a bowl or on a plate. Season with chaat masala, red chili powder, and a pinch of cumin powder.","Step 5: Drizzle the tamarind chutney over the potatoes, followed by the green chutney. Add spoonfuls of whisked yogurt. The three sauces should be visible as distinct colors - do not mix them in yet.","Step 6: Top with finely diced red onion, fresh pomegranate seeds, a generous handful of crunchy sev, and fresh cilantro. Serve immediately - the textures degrade quickly as the sev absorbs moisture. The diner mixes everything together at the table."],
          classifications: {"mealType":["snack","appetizer","lunch"],"cookingMethods":["frying","boiling","assembly"]},
          elementalProperties: {"Fire":0.3,"Water":0.2,"Earth":0.35,"Air":0.15},
          astrologicalAffinities: {"planets":["Mars","Mercury","Sun"],"signs":["aries","gemini","leo"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":3.13,"Essence":4.31,"Matter":4.68,"Substance":4.3},
          thermodynamicProperties: {"heat":0.0505,"entropy":0.312,"reactivity":1.8583,"gregsEnergy":-0.5293,"kalchm":0.0266,"monica":0.8564},
          substitutions: [{"originalIngredient":"Sev","substituteOptions":["Crushed papdi","Crushed puffed rice (murmura)"]},{"originalIngredient":"Pomegranate seeds","substituteOptions":["Diced mango","Diced apple"]}],
            nutritionPerServing: {"calories":56,"proteinG":1,"carbsG":14,"fatG":0,"fiberG":2,"sodiumMg":42,"sugarG":10,"vitamins":["Vitamin B1","Vitamin B3","Vitamin C","Vitamin A","Vitamin B6","Folate","Vitamin K"],"minerals":["Potassium","Magnesium","Iron","Manganese"]}
        },
      ],
    },
    dessert: {
      all: [
        {
          "name": "Authentic Gulab Jamun",
          "description": "The quintessential celebratory sweet of the Indian subcontinent.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 30,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 250,
              "unit": "g",
              "name": "Khoya",
              "notes": "Milk solids."
            }
          ],
          "instructions": [
            "Step 1: Knead dough.",
            "Step 2: Fry slowly in ghee.",
            "Step 3: Soak in rose syrup."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.35,
            "Water": 0.35,
            "Earth": 0.2,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus"
            ],
            "signs": [
              "Taurus"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 8,
            "carbsG": 55,
            "fatG": 20,
            "fiberG": 1,
              "sodiumMg": 185,
              "sugarG": 29,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.35,"Essence":0.35,"Matter":0.35,"Substance":0.35},
          thermodynamicProperties: {"heat":0.0848,"entropy":0.2416,"reactivity":2.0579,"gregsEnergy":-0.4124,"kalchm":1.0,"monica":0.4376},
          "substitutions": []
        },
        {
          "name": "Authentic Rasmalai",
          "description": "A sophisticated Bengali sweet. Fresh milk solids are curdled into Chenna (cheese), kneaded into discs, poached in light syrup, and finally submerged in a 'Ras'—a thick, saffron-and-cardamom-infused reduced milk.",
          "details": {
            "cuisine": "Indian (Bengali)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 60,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "liters",
              "name": "whole milk",
              "notes": "Divided use: half for chenna, half for rabri."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "lemon juice",
              "notes": "To curdle the milk."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the poaching syrup."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "sugar",
              "notes": "For the reduced milk (rabri)."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "saffron threads",
              "notes": "For color and aroma."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "cardamom powder",
              "notes": "Aromatic."
            }
          ],
          "instructions": [
            "Step 1: The Chenna. Curdle boiling milk with lemon juice. Strain in cheesecloth, rinse, and hang for 30 mins.",
            "Step 2: Knead. Knead the chenna with the heel of your hand for 10 mins until perfectly smooth. Form into small, flat discs.",
            "Step 3: Poach. Boil discs in a light 1:3 sugar-water syrup for 15 mins until they double in size. Let cool in syrup.",
            "Step 4: The Rabri. Boil the second liter of milk until reduced by half. Add sugar, saffron, and cardamom.",
            "Step 5: The Soak. Gently squeeze the syrup out of the chenna discs and drop them into the hot rabri. Let them soak for 4 hours. Chill and serve."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "sweet",
              "celebration"
            ],
            "cookingMethods": [
              "boiling",
              "kneading",
              "poaching",
              "reducing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.45,
            "Earth": 0.25,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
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
            "calories": 320,
            "proteinG": 12,
            "carbsG": 38,
            "fatG": 14,
            "fiberG": 0,
            "sodiumMg": 120,
            "sugarG": 32,
            "vitamins": [
              "Vitamin D",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":2.68,"Essence":3.25,"Matter":1.68,"Substance":1.63},
          thermodynamicProperties: {"heat":0.1312,"entropy":0.3118,"reactivity":5.5436,"gregsEnergy":-1.5975,"kalchm":122.0778,"monica":-0.0298},
          "substitutions": [
            {
              "originalIngredient": "whole milk",
              "substituteOptions": [
                "store-bought ricotta (for a quick cheat version)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Indian Kulfi",
          "description": "The traditional, unchurned ice cream of the Indian subcontinent. The alchemy relies on extreme, prolonged evaporation of milk (rabri) rather than whipping air into cream. This slow reduction creates intense caramelization, a dense, fudgy texture, and prevents large ice crystals from forming during freezing.",
          "details": {
            "cuisine": "Indian",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 120,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "liters",
              "name": "whole milk",
              "notes": "Must be full-fat. Do not use skim or 2%."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "Added late in the reduction process."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "saffron threads",
              "notes": "Soaked in 1 tbsp of warm milk to extract color and aroma."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "green cardamom powder",
              "notes": "Freshly ground from the pods."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "pistachios",
              "notes": "Unsalted, very finely chopped or ground into a coarse powder."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "almonds",
              "notes": "Unsalted, very finely chopped or ground into a coarse powder."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "rose water",
              "notes": "Optional, added off the heat."
            }
          ],
          "instructions": [
            "Step 1: The Long Boil (Rabri). Pour the milk into a very wide, heavy-bottomed pan or kadhai. Bring to a boil over medium-high heat. Once boiling, reduce the heat to medium-low.",
            "Step 2: Evaporation and Scraping. Simmer the milk continuously for 1.5 to 2 hours. A skin (malai) will form on the surface; push this skin to the sides of the pan. Every few minutes, aggressively scrape the bottom and sides of the pan with a spatula to prevent scorching and reintegrate the caramelized milk solids back into the liquid.",
            "Step 3: The Thickening. Continue this process until the milk has reduced to exactly one-third of its original volume. It should be thick, pale yellow/beige, and coated in tiny granules of milk solids.",
            "Step 4: Flavoring. Stir in the sugar, soaked saffron (with its milk), and cardamom powder. Simmer for 5 more minutes until the sugar is completely dissolved.",
            "Step 5: The Nuts. Turn off the heat. Stir in the finely chopped pistachios, almonds, and rose water (if using). Let the mixture cool completely to room temperature.",
            "Step 6: The Mold. Pour the cooled, thick mixture into traditional conical Kulfi molds, or into small paper cups or popsicle molds.",
            "Step 7: Freeze. Cover tightly with foil (insert a popsicle stick through the foil if not using molds with lids). Freeze for at least 8 hours, preferably overnight, until rock solid.",
            "Step 8: Unmold. To serve, run the outside of the mold briefly under warm water or rub it between your palms to loosen the kulfi, then pull it out."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "sweet",
              "frozen"
            ],
            "cookingMethods": [
              "boiling",
              "reducing",
              "freezing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.3,
            "Water": 0.35,
            "Earth": 0.25,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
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
            "calories": 280,
            "proteinG": 10,
            "carbsG": 25,
            "fatG": 16,
            "fiberG": 1,
            "sodiumMg": 110,
            "sugarG": 22,
            "vitamins": [
              "Vitamin D",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":2.48,"Essence":3.14,"Matter":1.98,"Substance":1.86},
          thermodynamicProperties: {"heat":0.1058,"entropy":0.2968,"reactivity":3.9599,"gregsEnergy":-1.0694,"kalchm":28.1779,"monica":-0.0128},
          "substitutions": [
            {
              "originalIngredient": "whole milk",
              "substituteOptions": [
                "1 can evaporated milk + 1 can sweetened condensed milk + 1 cup heavy cream (for a 'quick', no-cook version)"
              ]
            }
          ]
        },
      ],
      summer: [],
    },
  },
  traditionalSauces: {
    tandoori: {
      name: "Tandoori Marinade",
      description:
        "Yogurt-based marinade with vibrant spices for traditional tandoor cooking",
      base: "yogurt",
      keyIngredients: [
        "yogurt",
        "ginger-garlic paste",
        "red chili powder",
        "garam masala",
        "lemon juice",
      ],
      culinaryUses: [
        "marinating meats",
        "vegetable preparation",
        "flavor base",
        "coloring agent",
      ],
      variants: ["Achari tandoori", "Hariyali tandoori", "Malai tandoori"],
      elementalProperties: {
        Fire: 0.5,
        Earth: 0.2,
        Water: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mars", "Sun", "Aries"],
      seasonality: "all",
      preparationNotes:
        "Allow marination for at least 4 hours, preferably overnight for best flavor",
      technicalTips:
        "For authentic color, use Kashmiri chili powder which adds color without excess heat",
    },
    tikka_masala: {
      name: "Tikka Masala",
      description:
        "Rich tomato-based curry sauce with cream and aromatic spices",
      base: "tomato and cream",
      keyIngredients: [
        "tomatoes",
        "cream",
        "garam masala",
        "fenugreek leaves",
        "butter",
      ],
      culinaryUses: [
        "sauce for grilled meats",
        "vegetable curry base",
        "dipping sauce",
        "rice accompaniment",
      ],
      variants: [
        "Butter masala",
        "Paneer tikka masala",
        "Vegetable tikka masala",
      ],
      elementalProperties: {
        Fire: 0.3,
        Water: 0.3,
        Earth: 0.3,
        Air: 0.1,
      },
      astrologicalInfluences: ["Venus", "Moon", "Taurus"],
      seasonality: "all",
      preparationNotes:
        "Allow the sauce to simmer gently to develop complex flavors",
      technicalTips:
        "Add kasuri methi (dried fenugreek leaves) at the end for authentic aroma",
    },
    raita: {
      name: "Raita",
      description: "Cooling yogurt condiment with vegetables and spices",
      base: "yogurt",
      keyIngredients: ["yogurt", "cucumber", "cumin", "mint", "cilantro"],
      culinaryUses: [
        "cooling accompaniment",
        "side dish",
        "dip",
        "spice balancer",
      ],
      variants: [
        "Boondi raita",
        "Pineapple raita",
        "Spinach raita",
        "Onion raita",
      ],
      elementalProperties: {
        Water: 0.6,
        Earth: 0.2,
        Air: 0.2,
        Fire: 0.0,
      },
      astrologicalInfluences: ["Moon", "Venus", "Cancer"],
      seasonality: "all",
      preparationNotes: "Use thick, strained yogurt for best texture",
      technicalTips: "Salt and drain cucumber to prevent watery raita",
    },
    tamarind_chutney: {
      name: "Tamarind Chutney",
      description:
        "Sweet and sour condiment made from tamarind pulp, jaggery and spices",
      base: "tamarind",
      keyIngredients: [
        "tamarind pulp",
        "jaggery",
        "cumin",
        "ginger",
        "black salt",
      ],
      culinaryUses: [
        "chaat accompaniment",
        "appetizer dip",
        "sandwich spread",
        "glaze",
      ],
      variants: [
        "Date-tamarind chutney",
        "Spicy tamarind chutney",
        "Garlic tamarind chutney",
      ],
      elementalProperties: {
        Water: 0.4,
        Fire: 0.3,
        Earth: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mercury", "Saturn", "Gemini"],
      seasonality: "all",
      preparationNotes: "Balance sweet, sour, and spicy elements carefully",
      technicalTips: "Strain thoroughly for smooth consistency",
    },
    coriander_mint_chutney: {
      name: "Coriander-Mint Chutney",
      description: "Fresh, vibrant green chutney with herbs and green chilies",
      base: "herbs",
      keyIngredients: [
        "cilantro",
        "mint",
        "green chilies",
        "lemon juice",
        "cumin",
      ],
      culinaryUses: [
        "sandwich spread",
        "chaat topping",
        "dipping sauce",
        "marinade component",
      ],
      variants: [
        "Coconut green chutney",
        "Garlic green chutney",
        "Yogurt green chutney",
      ],
      elementalProperties: {
        Air: 0.5,
        Water: 0.3,
        Fire: 0.2,
        Earth: 0.0,
      },
      astrologicalInfluences: ["Mercury", "Moon", "Virgo"],
      seasonality: "all",
      preparationNotes:
        "Use ice water when blending to maintain bright green color",
      technicalTips:
        "Add a small amount of yogurt for creamier texture and longer shelf life",
    },
    coconut_curry: {
      name: "Coconut Curry Sauce",
      description:
        "Creamy, aromatic sauce with coconut milk and south Indian spices",
      base: "coconut milk",
      keyIngredients: [
        "coconut milk",
        "curry leaves",
        "mustard seeds",
        "turmeric",
        "green chilies",
      ],
      culinaryUses: [
        "seafood sauce",
        "vegetable curry base",
        "braising liquid",
        "rice accompaniment",
      ],
      variants: [
        "Kerala-style",
        "Goan curry",
        "Vegetable stew base",
        "Seafood moilee",
      ],
      elementalProperties: {
        Water: 0.5,
        Earth: 0.2,
        Fire: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Moon", "Neptune", "Pisces"],
      seasonality: "all",
      preparationNotes:
        "Temper spices properly to release their flavors into the coconut milk",
      technicalTips:
        "Use full-fat coconut milk for richness, light coconut milk may separate",
    },
    onion_tomato_masala: {
      name: "Onion-Tomato Masala",
      description:
        "Foundational sauce of caramelized onions and tomatoes for North Indian curries",
      base: "onion and tomato",
      keyIngredients: [
        "onions",
        "tomatoes",
        "ginger-garlic paste",
        "cumin",
        "coriander powder",
      ],
      culinaryUses: [
        "curry base",
        "gravy foundation",
        "rice flavoring",
        "legume enhancement",
      ],
      variants: [
        "Bhuna masala",
        "Restaurant-style base",
        "Home-style gravy",
        "Spicy version",
      ],
      elementalProperties: {
        Fire: 0.4,
        Earth: 0.3,
        Water: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mars", "Sun", "Leo"],
      seasonality: "all",
      preparationNotes:
        "Properly caramelizing onions (bhunao) is the key to depth of flavor",
      technicalTips:
        "Prepare in large batches and freeze in portions for quick weeknight cooking",
    },
  },
  sauceRecommender: {
    forProtein: {
      chicken: [
        "tandoori marinade",
        "tikka masala",
        "korma",
        "kadhai masala",
        "coconut curry",
      ],
      lamb: [
        "rogan josh",
        "bhuna masala",
        "achari masala",
        "dopiaza",
        "onion_tomato_masala",
      ],
      fish: [
        "moilee sauce",
        "amritsari masala",
        "mustard sauce",
        "malvani masala",
        "coconut_curry",
      ],
      paneer: [
        "makhani sauce",
        "palak sauce",
        "kadhai masala",
        "shahi sauce",
        "tikka_masala",
      ],
      legumes: [
        "chana masala",
        "dal makhani sauce",
        "sambar",
        "rasam",
        "tadka",
      ],
      goat: [
        "kosha mangsho sauce",
        "kolhapuri rassa",
        "laal maas gravy",
        "saag base",
        "achari masala",
      ],
      eggs: [
        "mughlai gravy",
        "onion_tomato_masala",
        "curry leaf tempering",
        "mirchi ka salan",
        "tomato chutney base",
      ],
    },
    forVegetable: {
      leafy: [
        "palak sauce",
        "methi masala",
        "coconut sauce",
        "mustard paste",
        "sarson ka saag base",
      ],
      root: ["korma", "vindaloo", "do pyaza", "bharta masala", "coconut curry"],
      eggplant: [
        "bharta masala",
        "salan",
        "bagara masala",
        "achari sauce",
        "tamarind base",
      ],
      okra: [
        "bhindi masala",
        "sambhariya masala",
        "achari masala",
        "yogurt sauce",
        "onion_tomato_masala",
      ],
      potato: [
        "aloo dum masala",
        "jeera aloo spice mix",
        "chaat masala",
        "tikki masala",
        "mustard paste",
      ],
      cauliflower: [
        "aloo gobi masala",
        "coconut curry",
        "kasundi paste",
        "achari masala",
        "onion_tomato_masala",
      ],
      gourds: [
        "dahi wali kaddu",
        "lauki chana dal",
        "coconut curry",
        "sambhar base",
        "peanut sauce",
      ],
    },
    forCookingMethod: {
      tandoor: [
        "tandoori marinade",
        "hariyali marinade",
        "malai marinade",
        "achari marinade",
        "yogurt-based marinades",
      ],
      curry: [
        "garam masala base",
        "dhansak sauce",
        "xacuti masala",
        "chettinad sauce",
        "onion_tomato_masala",
      ],
      frying: [
        "pakora batter",
        "kathi masala",
        "besan masala",
        "amritsari masala",
        "ajwain tempering",
      ],
      steaming: [
        "mustard paste",
        "moilee sauce",
        "patrani masala",
        "coconut sauce",
        "coriander_mint_chutney",
      ],
      grilling: [
        "boti kabab marinade",
        "tikka marinade",
        "malai kabab paste",
        "reshmi kabab mixture",
        "hariyali paste",
      ],
      "stir-frying": [
        "kadhai masala",
        "chilli paneer sauce",
        "manchurian sauce",
        "ginger-garlic base",
        "dry mango spice",
      ],
    },
    byAstrological: {
      Fire: [
        "laal maas sauce",
        "vindaloo paste",
        "phaal curry sauce",
        "chettinad masala",
        "achari sauce",
      ],
      Earth: [
        "dal makhani sauce",
        "korma paste",
        "malai sauce",
        "shahi gravy",
        "tempering oil",
      ],
      Air: [
        "raita",
        "green chutney",
        "kadhi sauce",
        "tamarind chutney",
        "coriander_mint_chutney",
      ],
      Water: [
        "coconut curry sauce",
        "moilee gravy",
        "dahi wali gravy",
        "rasam",
        "kadhi",
      ],
    },
    byRegion: {
      north: [
        "makhani sauce",
        "korma",
        "kadhai masala",
        "yakhni",
        "onion_tomato_masala",
      ],
      south: [
        "sambar",
        "rasam",
        "chettinad masala",
        "moilee gravy",
        "coconut_curry",
      ],
      east: [
        "mustard sauce",
        "doi maach sauce",
        "posto paste",
        "panch phoron oil",
        "kalia gravy",
      ],
      west: [
        "malvani masala",
        "goda masala",
        "koli masala",
        "dhansak sauce",
        "kolhapuri masala",
      ],
      central: [
        "bhopali sauce",
        "safed maas gravy",
        "rogan josh",
        "nihari masala",
        "salan",
      ],
      northeast: [
        "bamboo shoot sauce",
        "fermented soybean paste",
        "axone base",
        "bhut jolokia oil",
        "fish sauce",
      ],
    },
    byDietary: {
      vegetarian: [
        "palak sauce",
        "coconut curry",
        "kadhi sauce",
        "sambar",
        "tikka_masala",
      ],
      vegan: [
        "chana masala",
        "tadka dal",
        "bharta masala",
        "amchur sauce",
        "coconut_curry",
      ],
      glutenFree: [
        "rasam",
        "chettinad masala",
        "moilee gravy",
        "dhansak sauce",
        "tamarind_chutney",
      ],
      dairyFree: [
        "tamarind chutney",
        "vindaloo paste",
        "mustard sauce",
        "phaal curry",
        "coconut_curry",
      ],
      jain: [
        "jain masala",
        "no-onion garlic base",
        "raw banana curry",
        "suran masala",
        "arbi gravy",
      ],
    },
    byFlavor: {
      spicy: [
        "vindaloo paste",
        "chettinad masala",
        "phaal curry",
        "kolhapuri rassa",
        "andhra masala",
      ],
      mild: [
        "korma",
        "pasanda sauce",
        "shahi gravy",
        "malai sauce",
        "cashew paste",
      ],
      tangy: [
        "tamarind_chutney",
        "amchur sauce",
        "nimbu-based dressing",
        "tomato salan",
        "imli chutney",
      ],
      sweet: [
        "kashmiri gravy",
        "date chutney",
        "shahi sauce",
        "malai curry",
        "coconut chutney",
      ],
      aromatic: [
        "biryani masala",
        "garam masala oil",
        "pulao spice mix",
        "kewra water",
        "rose essence sauce",
      ],
    },
  } as unknown,
  cookingTechniques: [
    {
      name: "Tadka",
      description: "Tempering spices in hot oil or ghee to release flavors",
      elementalProperties: { Fire: 0.7, Air: 0.2, Earth: 0.1, Water: 0.0 },
      toolsRequired: ["small tadka pan", "spoon", "lid", "ladle"],
      bestFor: [
        "dal preparations",
        "curries",
        "rice dishes",
        "yogurt preparations",
      ],
      difficulty: "medium",
    },
    {
      name: "Dum",
      description:
        "Slow cooking in a sealed vessel to contain flavors and moisture",
      elementalProperties: { Earth: 0.4, Water: 0.3, Fire: 0.2, Air: 0.1 },
      toolsRequired: [
        "heavy-bottomed pot",
        "dough for sealing",
        "tongs",
        "weight",
      ],
      bestFor: ["biryani", "meat curries", "rich vegetable dishes", "kebabs"],
      difficulty: "hard",
    },
    {
      name: "Bhunao",
      description: "Slow sautéing to caramelize and intensify flavors",
      elementalProperties: { Fire: 0.5, Earth: 0.3, Air: 0.1, Water: 0.1 },
      toolsRequired: ["heavy kadhai", "wooden spoon", "tongs", "timer"],
      bestFor: [
        "onion-tomato masala",
        "meat preparations",
        "mixed vegetables",
        "keema",
      ],
      difficulty: "medium",
    },
    {
      name: "Tandoor",
      description: "High-heat clay oven cooking for char and smoky flavor",
      elementalProperties: { Fire: 0.8, Air: 0.1, Earth: 0.1, Water: 0.0 },
      toolsRequired: ["tandoor", "skewers", "brush", "tongs"],
      bestFor: ["breads", "marinated meats", "kebabs", "vegetables"],
      difficulty: "hard",
    },
    {
      name: "Baghar",
      description: "Pouring hot spice-infused oil over finished dishes",
      elementalProperties: { Fire: 0.6, Air: 0.3, Earth: 0.1, Water: 0.0 },
      toolsRequired: ["small pan", "spoon", "heat-proof container", "strainer"],
      bestFor: ["dals", "rice dishes", "raita", "curries"],
      difficulty: "easy",
    },
  ],
  regionalCuisines: {
    punjabi: {
      name: "Punjabi Cuisine",
      description:
        "Hearty, rich cuisine with generous use of dairy, robust spices, and tandoor cooking",
      signature: [
        "butter chicken",
        "dal makhani",
        "amritsari kulcha",
        "sarson da saag",
      ],
      elementalProperties: { Earth: 0.4, Fire: 0.3, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Mars", "Jupiter", "taurus"],
      seasonality: "all",
    },
    bengali: {
      name: "Bengali Cuisine",
      description:
        "Delicate flavors with emphasis on fish, mustard, panch phoron spice blend and sweets",
      signature: ["maacher jhol", "shorshe ilish", "mishti doi", "rasgulla"],
      elementalProperties: { Water: 0.5, Earth: 0.2, Air: 0.2, Fire: 0.1 },
      astrologicalInfluences: ["Venus", "Moon", "cancer"],
      seasonality: "all",
    },
    south_indian: {
      name: "South Indian Cuisine",
      description:
        "Predominantly rice-based with coconut, curry leaves, tamarind and complex spice blends",
      signature: ["dosa", "idli", "sambar", "rasam"],
      elementalProperties: { Water: 0.4, Fire: 0.3, Earth: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Mercury", "Sun", "virgo"],
      seasonality: "all",
    },
    gujarati: {
      name: "Gujarati Cuisine",
      description:
        "Vegetarian cuisine with balance of sweet, salty and spicy flavors",
      signature: ["dhokla", "thepla", "undhiyu", "fafda-jalebi"],
      elementalProperties: { Air: 0.4, Earth: 0.3, Water: 0.2, Fire: 0.1 },
      astrologicalInfluences: ["Jupiter", "Mercury", "gemini"],
      seasonality: "all",
    },
  },
  elementalProperties: derivedProfiles.cuisines.Indian.elementalProperties,
};

export default indian;
