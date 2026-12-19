// src/data/cuisines/mexican.ts
import derivedProfiles from "./derivedProfiles.json";

export const mexican = {
  name: "Mexican",
  description:
    "Traditional Mexican cuisine featuring regional specialties, corn-based dishes, and diverse moles and salsas",
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Huevos Rancheros",
          "description": "A robust, deeply flavorful Mexican breakfast historically served to rural farm workers (rancheros). It features lightly fried corn tortillas layered with refried black beans, sunny-side-up eggs, and smothered in a vibrant, slightly spicy roasted tomato and chili salsa. It perfectly balances the elemental fire of the salsa with the earthy sustenance of corn and beans.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 25,
            "baseServingSize": 2,
            "spiceLevel": "Medium",
            "season": [
              "summer",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "medium",
              "name": "Roma tomatoes",
              "notes": "Core removed, left whole for roasting or boiling for the ranchero sauce."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "jalapeño or serrano pepper",
              "notes": "Stem removed. Seeded if less heat is desired."
            },
            {
              "amount": 0.5,
              "unit": "medium",
              "name": "white onion",
              "notes": "Roughly chopped for the sauce."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Peeled."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "refried black beans (frijoles refritos)",
              "notes": "Preferably cooked with epazote and a touch of lard or oil for authenticity."
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "corn tortillas",
              "notes": "Day-old tortillas work best as they absorb less oil."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Ideally farm-fresh for vibrant, rich yolks."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "neutral oil or pork lard",
              "notes": "Divided use: for frying tortillas, eggs, and sautéing the sauce."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Divided to taste."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "queso fresco or cotija cheese",
              "notes": "Crumbled for garnish."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh cilantro",
              "notes": "Roughly chopped for garnish."
            },
            {
              "amount": 0.5,
              "unit": "whole",
              "name": "ripe avocado",
              "notes": "Sliced for garnish."
            }
          ],
          "instructions": [
            "Step 1: Prepare the Ranchero Sauce (Salsa Ranchera). Heat a dry cast-iron skillet or comal over medium-high heat. Char the tomatoes, jalapeño, onion, and garlic until blistered and blackened in spots. Alternatively, boil them in water for 10 minutes until soft.",
            "Step 2: Transfer the charred or boiled vegetables to a blender. Blend until smooth but retaining slightly rustic texture. Season with salt.",
            "Step 3: In a medium saucepan, heat 1 tablespoon of oil or lard over medium heat. Carefully pour in the blended salsa (it will splatter). Reduce heat and simmer for 10 minutes until the sauce deepens in color and thickens. Keep warm.",
            "Step 4: In a separate small saucepan, gently warm the refried black beans. Stir in a splash of water if they are too thick to spread easily. Keep warm.",
            "Step 5: Heat 2 tablespoons of oil in a large skillet over medium-high heat. Briefly fry the corn tortillas one by one, about 10-15 seconds per side. They should become pliable and slightly blistered, but not crispy like a tostada. Drain on paper towels.",
            "Step 6: In the same skillet, add a little more oil if needed. Fry the eggs sunny-side up (or to your preference), occasionally basting the whites with the hot oil to set them while keeping the yolks runny.",
            "Step 7: Assemble the dish. Place two fried tortillas on each warm serving plate. Spread a generous layer of warm refried beans over each tortilla.",
            "Step 8: Carefully transfer one fried egg onto each bean-coated tortilla.",
            "Step 9: Ladle the hot Ranchero sauce generously over the egg whites, leaving the bright yellow yolk exposed.",
            "Step 10: Garnish immediately with crumbled queso fresco, chopped cilantro, and slices of avocado. Serve hot."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch"
            ],
            "cookingMethods": [
              "simmering",
              "frying",
              "blending",
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.45,
            "Water": 0.15,
            "Earth": 0.35,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars",
              "Sun"
            ],
            "signs": [
              "Aries",
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter",
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 20,
            "carbsG": 42,
            "fatG": 28,
            "fiberG": 12,
              "sodiumMg": 576,
              "sugarG": 4,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":3.16,"Essence":5.24,"Matter":6.36,"Substance":5.82},
          thermodynamicProperties: {"heat":0.0315,"entropy":0.301,"reactivity":1.589,"gregsEnergy":-0.4467,"kalchm":0.0001,"monica":0.9674},
          "substitutions": [
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "tofu scramble (vegan)",
                "just egg"
              ]
            },
            {
              "originalIngredient": "refried black beans",
              "substituteOptions": [
                "refried pinto beans",
                "whole black beans"
              ]
            },
            {
              "originalIngredient": "queso fresco",
              "substituteOptions": [
                "mild feta cheese",
                "vegan cashew cheese crumbles"
              ]
            },
            {
              "originalIngredient": "pork lard / neutral oil",
              "substituteOptions": [
                "avocado oil",
                "canola oil"
              ]
            }
          ]
        },
        {
          "name": "Authentic Chilaquiles Verdes",
          "description": "A masterclass in textural transformation and zero-waste agrarian cooking.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 25,
            "baseServingSize": 4,
            "spiceLevel": "Hot",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 12,
              "unit": "whole",
              "name": "stale corn tortillas",
              "notes": "Cut into wedges."
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "tomatillos",
              "notes": "Husks removed."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "epazote",
              "notes": "Fresh leaves."
            }
          ],
          "instructions": [
            "Step 1: Fry tortillas until rigid.",
            "Step 2: Boil tomatillos and serranos.",
            "Step 3: Blend salsa.",
            "Step 4: Fry salsa in hot oil, simmer.",
            "Step 5: Fold chips into simmering salsa for 1-2 minutes until al dente.",
            "Step 6: Serve with eggs, crema, and cheese."
          ],
          "classifications": {
            "mealType": [
              "breakfast"
            ],
            "cookingMethods": [
              "frying",
              "simmering"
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
              "Sun"
            ],
            "signs": [
              "Leo"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 14,
            "carbsG": 45,
            "fatG": 26,
            "fiberG": 6,
              "sodiumMg": 677,
              "sugarG": 7,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.84,"Essence":0.92,"Matter":1.04,"Substance":1.0},
          thermodynamicProperties: {"heat":0.0635,"entropy":0.2918,"reactivity":1.4101,"gregsEnergy":-0.3479,"kalchm":0.768,"monica":0.4188},
          "substitutions": [
            {
              "originalIngredient": "stale tortillas",
              "substituteOptions": [
                "thick tortilla chips"
              ]
            }
          ]
        },
        {
          name: "Molletes",
          description: "The structural brilliance of a Mexican open-faced sandwich. Bolillos are split, hollowed slightly, thickly plastered with refried beans, crowned with cheese, and broiled until the cheese bubbles fiercely and the edges of the bread become a shatteringly crisp barrier, topped with bright Pico de Gallo.",
          details: {"cuisine":"Mexican","prepTimeMinutes":10,"cookTimeMinutes":10,"baseServingSize":2,"spiceLevel":"Mild","season":["all"]},
          ingredients: [{"amount":2,"unit":"whole","name":"Bolillo rolls","notes":"Or French bread; crusty exterior, soft interior."},{"amount":1,"unit":"cup","name":"Refried beans","notes":"Black or pinto, heated until highly spreadable."},{"amount":1.5,"unit":"cups","name":"Oaxaca or Monterey Jack cheese","notes":"Freshly grated; must melt exceptionally well."},{"amount":2,"unit":"tbsp","name":"Butter","notes":"Softened, for toasting."},{"amount":1,"unit":"cup","name":"Pico de Gallo","notes":"Freshly made: tomatoes, onion, cilantro, jalapeño, lime juice."}],
          instructions: ["Step 1: The Foundation. Slice the bolillo rolls completely in half horizontally. Scoop out a small trench of the soft interior crumb to create a structural 'boat' for the heavy toppings.","Step 2: The Toast. Spread the cut sides lightly with softened butter. Place under a broiler for 2-3 minutes until the surface is lightly toasted and rigid. This prevents the wet beans from making the bread soggy.","Step 3: The Plaster. Remove from the oven. Spread a thick, generous layer of the hot refried beans over the toasted surface, pushing it all the way to the crust edges.","Step 4: The Melt. Heap the grated cheese massively over the beans. Return to the broiler. Watch closely. Broil until the cheese is completely melted, bubbling violently, and developing spotty brown caramelization.","Step 5: The Contrast. Remove from the broiler. While the cheese is still molten, spoon the cold, highly acidic, and crunchy Pico de Gallo directly on top. The contrast of hot, fatty, and crunchy against cold, acidic, and fresh is the core identity of the dish."],
          classifications: {"mealType":["breakfast","lunch","snack"],"cookingMethods":["broiling","baking"]},
          elementalProperties: {"Fire":0.35,"Water":0.1,"Earth":0.4,"Air":0.15},
          astrologicalAffinities: {"planets":["Sun","Venus"],"signs":["leo","taurus"],"lunarPhases":["First Quarter"]},

          alchemicalProperties: {"Spirit":1.11,"Essence":1.68,"Matter":2.11,"Substance":1.93},
          thermodynamicProperties: {"heat":0.0334,"entropy":0.2772,"reactivity":1.2594,"gregsEnergy":-0.3158,"kalchm":0.1561,"monica":0.8752},
          substitutions: [{"originalIngredient":"Bolillo rolls","substituteOptions":["Baguette","Ciabatta"]}],
            nutritionPerServing: {"calories":0,"proteinG":0,"carbsG":0,"fatG":0,"fiberG":0,"sodiumMg":0,"sugarG":0,"vitamins":[],"minerals":[]}
        },
        {
          name: "Enfrijoladas",
          description: "Corn tortillas submerged and softened in a rich, silken black bean purée, creating a structural fusion of earth and heat, crowned with sharp crema and crumbly cheese.",
          details: {"cuisine":"Mexican","prepTimeMinutes":10,"cookTimeMinutes":15,"baseServingSize":2,"spiceLevel":"Mild","season":["all"]},
          ingredients: [{"amount":6,"unit":"whole","name":"Corn tortillas","notes":"Slightly stale is best, lightly fried before dipping."},{"amount":2,"unit":"cups","name":"Black bean purée","notes":"Blended with onion, garlic, and epazote."},{"amount":0.5,"unit":"cup","name":"Queso fresco","notes":"Crumbled."},{"amount":0.25,"unit":"cup","name":"Crema Mexicana","notes":"Drizzled over the top."},{"amount":0.25,"unit":"cup","name":"White onion","notes":"Finely diced."}],
          instructions: ["Step 1: The Bean Matrix. In a deep skillet, simmer the black bean purée until it achieves a velvety, coats-the-spoon consistency.","Step 2: The Tortilla Prep. Briefly pass each corn tortilla through hot oil (just 5 seconds per side) to make them pliable but resistant to dissolving.","Step 3: The Submersion. Using tongs, submerge each tortilla entirely into the simmering bean purée.","Step 4: The Fold. Place the coated tortilla on a warm plate, fold it in half or into quarters.","Step 5: The Garnish. Pour extra bean purée over the top. Generously scatter the crumbled cheese, diced onion, and drizzle heavily with crema."],
          classifications: {"mealType":["breakfast","lunch"],"cookingMethods":["simmering","frying"]},
          elementalProperties: {"Fire":0.2,"Water":0.3,"Earth":0.4,"Air":0.1},
          astrologicalAffinities: {"planets":["Saturn","Moon"],"signs":["capricorn","cancer"],"lunarPhases":["First Quarter"]},

          alchemicalProperties: {"Spirit":1.69,"Essence":1.66,"Matter":1.79,"Substance":1.71},
          thermodynamicProperties: {"heat":0.0815,"entropy":0.3385,"reactivity":1.8089,"gregsEnergy":-0.5308,"kalchm":0.7934,"monica":0.4188},
          substitutions: [{"originalIngredient":"Black bean purée","substituteOptions":["Pinto bean purée"]}],
            nutritionPerServing: {"calories":13,"proteinG":0,"carbsG":3,"fatG":0,"fiberG":1,"sodiumMg":1,"sugarG":1,"vitamins":["Vitamin C","Vitamin B6","Folate"],"minerals":["Potassium","Manganese"]}
        },
        {
          name: "Huevos Motuleños",
          description: "A towering, complex breakfast structure from the Yucatán. Crispy tortillas host perfectly fried eggs, bathed in a fiery tomato-habanero chiltomate sauce, contrasting with sweet plantains and savory ham.",
          details: {"cuisine":"Mexican","prepTimeMinutes":20,"cookTimeMinutes":20,"baseServingSize":2,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":4,"unit":"whole","name":"Corn tortillas","notes":"Fried until crisp (tostadas)."},{"amount":4,"unit":"large","name":"Eggs","notes":"Fried sunny-side up."},{"amount":1.5,"unit":"cups","name":"Chiltomate sauce","notes":"Roasted tomatoes, onions, and habanero."},{"amount":0.5,"unit":"cup","name":"Refried black beans","notes":"For spreading."},{"amount":0.5,"unit":"cup","name":"Cooked ham","notes":"Diced."},{"amount":0.5,"unit":"cup","name":"Peas","notes":"Cooked."},{"amount":1,"unit":"whole","name":"Plantain","notes":"Fried until caramelized and sweet."},{"amount":0.25,"unit":"cup","name":"Queso fresco","notes":"Crumbled."}],
          instructions: ["Step 1: The Foundation. Spread a thick layer of hot refried black beans over two crispy tostadas per plate.","Step 2: The Eggs. Fry the eggs in hot oil until the whites are blistering and crisp, but the yolks remain liquid. Place one egg on each bean-coated tostada.","Step 3: The Bath. Pour the fiercely hot chiltomate sauce directly over the eggs, partially cooking the yolks with residual heat.","Step 4: The Inclusions. Scatter the diced ham and peas over the sauced eggs.","Step 5: The Contrast. Frame the plate with sweet, deeply caramelized fried plantains and top the eggs with crumbled queso fresco."],
          classifications: {"mealType":["breakfast","brunch"],"cookingMethods":["frying","simmering"]},
          elementalProperties: {"Fire":0.4,"Water":0.2,"Earth":0.3,"Air":0.1},
          astrologicalAffinities: {"planets":["Sun","Mars"],"signs":["leo","aries"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":1.81,"Essence":2.79,"Matter":3.65,"Substance":3.35},
          thermodynamicProperties: {"heat":0.0318,"entropy":0.3046,"reactivity":1.4416,"gregsEnergy":-0.4072,"kalchm":0.0079,"monica":0.4188},
          substitutions: [{"originalIngredient":"Cooked ham","substituteOptions":["Roasted turkey","Omit for vegetarian"]}],
            nutritionPerServing: {"calories":109,"proteinG":1,"carbsG":29,"fatG":0,"fiberG":2,"sodiumMg":4,"sugarG":14,"vitamins":["Vitamin C","Vitamin B6","Vitamin A"],"minerals":["Potassium","Magnesium"]}
        },
            {
              "id": "mexican-breakfast-all-breakfast-burrito",
              "name": "Breakfast Burrito",
              "description": "Warm griddled tortilla packed generously with fluffy scrambled eggs, crispy chorizo or bacon, golden diced potatoes, black beans, melted cheddar, creamy avocado, and tangy salsa verde.",
              "details": {
                "cuisine": "Mexican",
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
                  "unit": "large",
                  "name": "egg",
                  "notes": "Whisked softly for creamy curds."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "chorizo",
                  "notes": "Fresh Mexican chorizo, casings removed."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "yukon gold potatoes",
                  "notes": "Finely diced into 1/2-inch cubes for crisp hash."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "black beans",
                  "notes": "Drained, rinsed, and warmed."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Freshly grated."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Sliced or lightly mashed with lime."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "salsa verde",
                  "notes": "Bright roasted tomatillo salsa."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "flour tortillas",
                  "notes": "4 large 10-inch flour burrito tortillas, warmed."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "For softly scrambling eggs."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For crisping potatoes."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh leaves."
                }
              ],
              "instructions": [
                "Step 1: Crisp the potatoes. Heat olive oil in a large skillet over medium-high heat. Cook diced potatoes with salt 8 to 10 minutes until golden and tender; transfer out.",
                "Step 2: Brown chorizo. In the same skillet over medium heat, crumble and cook chorizo 6 minutes until deeply browned and crisp; drain excess oil and transfer out.",
                "Step 3: Soft-scramble eggs. Wipe skillet lightly, melt butter over medium-low heat, add eggs, and fold slowly into plush tender curds just before fully dry.",
                "Step 4: Warm tortillas so they fold without tearing. Layer cheddar cheese, crispy potatoes, black beans, chorizo, scrambled eggs, avocado, cilantro, and salsa verde across the lower center.",
                "Step 5: Tuck sides tightly, roll into snug burritos, and sear seam-side down on the dry hot skillet 60 seconds per side until lightly golden and sealed. Slice in half and serve."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch",
                  "lunch"
                ],
                "cookingMethods": [
                  "pan-frying",
                  "sautéing"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.1982,
                "Water": 0.2791,
                "Earth": 0.3364,
                "Air": 0.1864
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
                "calories": 897,
                "proteinG": 46,
                "carbsG": 75,
                "fatG": 48,
                "fiberG": 12
              },
              "alchemicalProperties": {
                "Spirit": 2.42,
                "Essence": 4.21,
                "Matter": 5.74,
                "Substance": 5.42
              },
              "thermodynamicProperties": {
                "heat": 0.0225,
                "entropy": 0.3163,
                "reactivity": 1.4384,
                "gregsEnergy": -0.4324,
                "kalchm": 0,
                "monica": -0.0273
              },
              "substitutions": [
                {
                  "originalIngredient": "chorizo",
                  "substituteOptions": [
                    "bacon",
                    "sautéed bell peppers and onions"
                  ]
                },
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "oaxaca cheese",
                    "monterey jack"
                  ]
                }
              ]
            }
        ],
      summer: [
        {
          name: "Licuado de Frutas",
          description: "An aerated, frothy, violently blended Mexican fruit smoothie. The inclusion of milk and oats turns it into a substantial, highly kinetic morning elixir.",
          details: {"cuisine":"Mexican","prepTimeMinutes":5,"cookTimeMinutes":0,"baseServingSize":2,"spiceLevel":"None","season":["summer","spring"]},
          ingredients: [{"amount":2,"unit":"cups","name":"Cold milk","notes":"Whole milk for richness."},{"amount":1,"unit":"cup","name":"Fresh fruit","notes":"Banana, strawberry, or papaya."},{"amount":2,"unit":"tbsp","name":"Rolled oats","notes":"Provides thickness and sustained energy."},{"amount":1,"unit":"tbsp","name":"Honey or sugar","notes":"Adjust to fruit sweetness."},{"amount":1,"unit":"dash","name":"Vanilla extract","notes":"Aromatic enhancement."},{"amount":0.5,"unit":"cup","name":"Ice","notes":"Crucial for frothing."}],
          instructions: ["Step 1: The Chamber. Place the cold milk, chosen fruit, oats, honey, vanilla, and ice into a high-powered blender.","Step 2: The Vortex. Blend on the highest possible speed for 60-90 seconds. The extended blending time is required to pulverize the oats and incorporate a massive volume of air.","Step 3: The Pour. Serve immediately into tall chilled glasses. The drink should possess a thick, stable foam head."],
          classifications: {"mealType":["breakfast","beverage"],"cookingMethods":["blending"]},
          elementalProperties: {"Fire":0.05,"Water":0.5,"Earth":0.15,"Air":0.3},
          astrologicalAffinities: {"planets":["Moon","Mercury"],"signs":["cancer","gemini"],"lunarPhases":["New Moon"]},

          alchemicalProperties: {"Spirit":1.35,"Essence":2.0,"Matter":1.97,"Substance":1.88},
          thermodynamicProperties: {"heat":0.0395,"entropy":0.2553,"reactivity":2.1581,"gregsEnergy":-0.5115,"kalchm":0.4814,"monica":0.111},
          substitutions: [{"originalIngredient":"Whole milk","substituteOptions":["Almond milk","Oat milk"]}],
            nutritionPerServing: {"calories":0,"proteinG":0,"carbsG":0,"fatG":0,"fiberG":0,"sodiumMg":0,"sugarG":0,"vitamins":[],"minerals":[]}
        },
      ],
    },
    lunch: {
      all: [
        {
          name: "Caldo de Pollo",
          description: "A deeply restorative, crystal-clear chicken soup that extracts the absolute essence of the bird through slow simmering, fortified with large chunks of root vegetables, corn, and bright lime acid.",
          details: {"cuisine":"Mexican","prepTimeMinutes":15,"cookTimeMinutes":90,"baseServingSize":4,"spiceLevel":"None","season":["winter","autumn"]},
          ingredients: [{"amount":1,"unit":"whole","name":"Chicken","notes":"Cut into parts, bone-in, skin-on for gelatin extraction."},{"amount":10,"unit":"cups","name":"Water","notes":"Cold, to draw out impurities."},{"amount":2,"unit":"whole","name":"Carrots","notes":"Cut into massive chunks."},{"amount":2,"unit":"whole","name":"Potatoes","notes":"Cut into massive chunks."},{"amount":2,"unit":"ears","name":"Corn","notes":"Cut into 2-inch rounds."},{"amount":0.5,"unit":"head","name":"Cabbage","notes":"Cut into wedges."},{"amount":1,"unit":"bunch","name":"Cilantro","notes":"Stems and all."},{"amount":2,"unit":"whole","name":"Limes","notes":"For serving."}],
          instructions: ["Step 1: The Extraction. Place the chicken pieces in a massive pot and cover with cold water. Bring to a boil over medium heat, systematically skimming the albuminous scum that rises to the surface to ensure a crystal-clear broth.","Step 2: The Aromatic Base. Once skimmed, add half an onion, a head of garlic (halved), and salt. Reduce to a bare simmer. Cook for 45 minutes.","Step 3: The Root Matrix. Add the carrots and corn rounds. Simmer for 15 minutes.","Step 4: The Soft Additions. Add the potatoes and cabbage wedges. Simmer until the potatoes are tender but not dissolving (about 15 more minutes). Throw in the cilantro bunch in the last 5 minutes.","Step 5: The Serve. Serve in massive bowls, ensuring each person gets a piece of chicken, vegetables, and a piece of corn. Must be eaten with copious amounts of fresh lime juice squeezed in, raw chopped onion, and warm tortillas."],
          classifications: {"mealType":["dinner","lunch"],"cookingMethods":["simmering"]},
          elementalProperties: {"Fire":0.15,"Water":0.6,"Earth":0.2,"Air":0.05},
          astrologicalAffinities: {"planets":["Moon","Ceres"],"signs":["cancer","virgo"],"lunarPhases":["Waning Crescent"]},

          alchemicalProperties: {"Spirit":2.34,"Essence":3.13,"Matter":3.1,"Substance":2.94},
          thermodynamicProperties: {"heat":0.0548,"entropy":0.2862,"reactivity":2.2315,"gregsEnergy":-0.5839,"kalchm":0.3272,"monica":-0.0188},
          substitutions: [{"originalIngredient":"Whole chicken","substituteOptions":["Beef shank (for Caldo de Res)"]}],
            nutritionPerServing: {"calories":67,"proteinG":8,"carbsG":7,"fatG":1,"fiberG":2,"sodiumMg":29,"sugarG":2,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin A","Vitamin K","Vitamin C","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Manganese"]}
        },
            {
              "id": "mexican-lunch-all-chicken-quesadillas",
              "name": "Chicken Quesadillas",
              "description": "Crisp butter-griddled tortillas stuffed with juicy chili-cumin chicken, sautéed peppers and onions, sweet corn, and double-layered melted cheddar and Oaxaca cheese served with bright lime and cilantro.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 15,
                "baseServingSize": 4,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "chicken breast",
                  "notes": "Diced small or shredded."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "flour tortillas",
                  "notes": "4 large 10-inch flour tortillas."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Freshly grated."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "oaxaca cheese",
                  "notes": "Shredded for signature silky stretch."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "red bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "red onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "sweet corn",
                  "notes": "Charred briefly in the skillet."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Seasons chicken."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Warm earthy backbone."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "For golden crisp griddling."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For cooking chicken and vegetables."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Chopped inside."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh wedges for squeezing."
                }
              ],
              "instructions": [
                "Step 1: Cook spiced chicken. Toss chicken with chili powder, cumin, and salt. Sauté in olive oil over medium-high heat 5 minutes until golden and cooked through; transfer out.",
                "Step 2: Sauté vegetables. In the same pan cook bell pepper, red onion, and sweet corn 3 minutes until slightly blistered and sweet; combine with chicken and chopped cilantro.",
                "Step 3: Assemble quesadillas. Sprinkle blended cheddar and Oaxaca cheese over one half of each tortilla, mound chicken-vegetable filling over the cheese, scatter more cheese on top, and fold closed.",
                "Step 4: Griddle until golden and crisp. Melt butter lightly in a wide skillet over medium heat. Toast quesadillas 2 to 3 minutes per side until blistered golden brown and cheese oozes cleanly.",
                "Step 5: Rest 1 minute, slice into crisp wedges, and serve immediately with fresh lime, salsa, and sour cream."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "snack"
                ],
                "cookingMethods": [
                  "sautéing",
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2385,
                "Water": 0.2731,
                "Earth": 0.2985,
                "Air": 0.19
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
                "calories": 717,
                "proteinG": 49,
                "carbsG": 42,
                "fatG": 40,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 3.79,
                "Essence": 5.54,
                "Matter": 5.64,
                "Substance": 5.15
              },
              "thermodynamicProperties": {
                "heat": 0.0494,
                "entropy": 0.2967,
                "reactivity": 2.0344,
                "gregsEnergy": -0.5543,
                "kalchm": 0.0256,
                "monica": -0.0744
              },
              "substitutions": [
                {
                  "originalIngredient": "oaxaca cheese",
                  "substituteOptions": [
                    "monterey jack",
                    "mozzarella"
                  ]
                },
                {
                  "originalIngredient": "chicken breast",
                  "substituteOptions": [
                    "black beans",
                    "sautéed mushrooms"
                  ]
                }
              ]
            },
            {
              "id": "mexican-lunch-all-chicken-tortilla-soup",
              "name": "Chicken Tortilla Soup",
              "description": "Vibrant smoky-lime Mexican soup (Sopa Azteca) brimming with shredded chicken, sweet corn, black beans, jalapeño, and roasted tomato broth crowned with crisp fried corn tortilla strips, avocado, and cotija.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 30,
                "baseServingSize": 6,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1.25,
                  "unit": "lbs",
                  "name": "chicken breast",
                  "notes": "Poached in the spiced broth and shredded."
                },
                {
                  "amount": 6,
                  "unit": "cups",
                  "name": "chicken broth",
                  "notes": "Low-sodium."
                },
                {
                  "amount": 14,
                  "unit": "oz",
                  "name": "canned crushed tomatoes",
                  "notes": "Rich tomato base."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "sweet corn",
                  "notes": "Fresh or frozen kernels."
                },
                {
                  "amount": 15,
                  "unit": "oz",
                  "name": "black beans",
                  "notes": "Drained and rinsed."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Diced."
                },
                {
                  "amount": 3,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 1,
                  "unit": "oz",
                  "name": "jalapeno",
                  "notes": "About 1 medium pepper, seeded and minced."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "Sliced into crisp ribbons and pan-toasted."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Diced for topping."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "cotija cheese",
                  "notes": "Crumbled garnish."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Freshly squeezed right before serving."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Warm depth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Classic smoky note."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Divided for sweating aromatics and crisping tortilla strips."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Crisp tortilla strips. Toss corn tortilla ribbons with 1 tbsp olive oil and salt; bake or pan-fry at 375°F (190°C) 8 to 10 minutes until crunchy and golden.",
                "Step 2: Sauté base aromatics. Warm remaining oil in a large pot over medium heat. Cook onion and jalapeño 5 minutes; add garlic, cumin, and chili powder for 1 minute.",
                "Step 3: Simmer soup and poach chicken. Add crushed tomatoes, chicken broth, whole chicken breasts, corn, and black beans. Bring to a boil, reduce heat, and simmer 16 to 18 minutes until chicken reaches 165°F (74°C).",
                "Step 4: Shred chicken and return to pot. Stir in fresh lime juice and half the cilantro; adjust salt to taste.",
                "Step 5: Ladle hot into bowls and heap with crisp tortilla strips, diced avocado, crumbled cotija cheese, and remaining cilantro."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "soup"
                ],
                "cookingMethods": [
                  "sautéing",
                  "simmering",
                  "baking"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2313,
                "Water": 0.2938,
                "Earth": 0.2894,
                "Air": 0.1855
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
                "calories": 534,
                "proteinG": 47,
                "carbsG": 51,
                "fatG": 18,
                "fiberG": 11
              },
              "alchemicalProperties": {
                "Spirit": 4.81,
                "Essence": 6.08,
                "Matter": 6.2,
                "Substance": 5.78
              },
              "thermodynamicProperties": {
                "heat": 0.0654,
                "entropy": 0.3423,
                "reactivity": 2.2246,
                "gregsEnergy": -0.696,
                "kalchm": 0.0538,
                "monica": -0.107
              },
              "substitutions": [
                {
                  "originalIngredient": "cotija cheese",
                  "substituteOptions": [
                    "feta cheese",
                    "cheddar cheese"
                  ]
                },
                {
                  "originalIngredient": "chicken breast",
                  "substituteOptions": [
                    "rotisserie chicken"
                  ]
                }
              ]
            },
            {
              "id": "mexican-lunch-all-loaded-beef-nachos",
              "name": "Loaded Beef Nachos",
              "description": "Layered sheet-pan fiesta of crisp corn tortilla chips shingled with seasoned ground beef, black beans, sweet corn, jalapeños, and melted cheddar-Oaxaca cheese, finished cold with avocado, tomatoes, cilantro, and sour cream.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 15,
                "baseServingSize": 6,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 10,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "Cut into wedges and crisped (or sturdy restaurant tortilla chips)."
                },
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "ground beef",
                  "notes": "85/15 ground beef."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "black beans",
                  "notes": "Drained and rinsed."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "sweet corn",
                  "notes": "Drained kernels."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, freshly grated for superior melt."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "oaxaca cheese",
                  "notes": "Grated."
                },
                {
                  "amount": 1,
                  "unit": "oz",
                  "name": "jalapeno",
                  "notes": "Freshly sliced rings."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "roma tomatoes",
                  "notes": "Seeded and diced fresh."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Diced."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "sour cream",
                  "notes": "Cool creamy drizzle."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "red onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Seasons beef."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Earthy warmth."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Bright squeeze over fresh toppings."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 400°F (205°C) and line a large rimmed baking sheet with parchment.",
                "Step 2: Brown spiced beef. Cook ground beef in a skillet over medium-high heat 6 minutes until browned. Drain excess fat; stir in chili powder, cumin, salt, and 1/4 cup water, simmering 2 minutes until glossy.",
                "Step 3: Build double layers (no naked chips!). Spread half the crisp chips on the sheet pan, top with half the seasoned beef, black beans, corn, jalapeño, and grated cheddar/Oaxaca blend. Repeat with remaining chips and toppings.",
                "Step 4: Bake 8 to 10 minutes until cheese bubbles vigorously and chip edges turn golden brown.",
                "Step 5: Scatter cold fresh toppings over hot nachos: diced Roma tomatoes, red onion, avocado, cilantro, lime juice, and dollops of sour cream. Serve straight off the sheet pan."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "appetizer",
                  "snack",
                  "dinner"
                ],
                "cookingMethods": [
                  "sautéing",
                  "baking"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2367,
                "Water": 0.2933,
                "Earth": 0.3087,
                "Air": 0.1613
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
                "calories": 714,
                "proteinG": 44,
                "carbsG": 46,
                "fatG": 40,
                "fiberG": 8
              },
              "alchemicalProperties": {
                "Spirit": 4.03,
                "Essence": 5.66,
                "Matter": 6.35,
                "Substance": 5.85
              },
              "thermodynamicProperties": {
                "heat": 0.047,
                "entropy": 0.3178,
                "reactivity": 1.8645,
                "gregsEnergy": -0.5455,
                "kalchm": 0.0013,
                "monica": -0.044
              },
              "substitutions": [
                {
                  "originalIngredient": "ground beef",
                  "substituteOptions": [
                    "shredded chicken",
                    "additional black beans"
                  ]
                },
                {
                  "originalIngredient": "oaxaca cheese",
                  "substituteOptions": [
                    "monterey jack"
                  ]
                }
              ]
            },
            {
              "id": "mexican-lunch-all-queso-fundido-with-chorizo",
              "name": "Queso Fundido with Chorizo",
              "description": "Bubbling cast-iron Mexican tavern dip of irresistibly stretchy melted Oaxaca and cheddar cheese studded with spicy rendered chorizo, charred jalapeño, garlic, white onion, and fresh cilantro.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 15,
                "baseServingSize": 4,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 10,
                  "unit": "oz",
                  "name": "oaxaca cheese",
                  "notes": "Shredded for dramatic golden stretch."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar for rich tangy depth."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "chorizo",
                  "notes": "Fresh Mexican chorizo, casings removed."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "white onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 1,
                  "unit": "oz",
                  "name": "jalapeno",
                  "notes": "Seeded and finely minced."
                },
                {
                  "amount": 2,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped garnish."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "Warmed for scooping or broken into chips."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh squeeze over top cuts the richness."
                }
              ],
              "instructions": [
                "Step 1: Preheat broiler (or 425°F/220°C oven).",
                "Step 2: Render chorizo. Cook crumbled Mexican chorizo in an 8-inch cast-iron skillet over medium heat 5 to 6 minutes until browned and crisp. Transfer chorizo out with a slotted spoon, leaving 1 tbsp spiced paprika oil.",
                "Step 3: Soften aromatics. Sauté white onion and minced jalapeño in the chorizo oil 3 minutes until soft; add garlic 30 seconds.",
                "Step 4: Layer and melt. Scatter blended Oaxaca and cheddar cheeses evenly across the warm aromatics in the skillet, top with most of the crispy chorizo, and bake/broil 5 to 7 minutes until violently bubbling and bronzed in spots.",
                "Step 5: Finish with remaining chorizo, fresh cilantro, and a bright squeeze of lime. Serve bubbling hot with warm corn tortillas."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "appetizer",
                  "snack"
                ],
                "cookingMethods": [
                  "sautéing",
                  "broiling"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2422,
                "Water": 0.2467,
                "Earth": 0.3278,
                "Air": 0.1833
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
                "calories": 701,
                "proteinG": 41,
                "carbsG": 36,
                "fatG": 44,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 3.22,
                "Essence": 3.41,
                "Matter": 3.57,
                "Substance": 3.15
              },
              "thermodynamicProperties": {
                "heat": 0.088,
                "entropy": 0.3572,
                "reactivity": 2.111,
                "gregsEnergy": -0.666,
                "kalchm": 0.8115,
                "monica": -1.5104
              },
              "substitutions": [
                {
                  "originalIngredient": "oaxaca cheese",
                  "substituteOptions": [
                    "monterey jack",
                    "mozzarella"
                  ]
                },
                {
                  "originalIngredient": "chorizo",
                  "substituteOptions": [
                    "sautéed mushrooms and poblano for vegetarian"
                  ]
                }
              ]
            }
        ],
      summer: [
        {
          name: "Aguachile",
          description: "The chemical triumph of raw seafood 'cooked' instantaneously in an intensely acidic, viciously spicy purée of lime juice, fresh chilies, and cilantro. It is electric, cold, and immediate.",
          details: {"cuisine":"Mexican","prepTimeMinutes":15,"cookTimeMinutes":0,"baseServingSize":2,"spiceLevel":"High","season":["summer"]},
          ingredients: [{"amount":1,"unit":"lb","name":"Raw shrimp","notes":"Highest possible quality, peeled, deveined, and butterflied (mariposa)."},{"amount":1,"unit":"cup","name":"Fresh lime juice","notes":"Freshly squeezed, never bottled."},{"amount":3,"unit":"whole","name":"Serrano chilies","notes":"Adjust for terror level."},{"amount":1,"unit":"bunch","name":"Cilantro","notes":"Leaves and tender stems."},{"amount":0.5,"unit":"whole","name":"Red onion","notes":"Sliced paper-thin (julienne)."},{"amount":1,"unit":"whole","name":"Cucumber","notes":"Peeled, seeded, and cut into half-moons."},{"amount":1,"unit":"pinch","name":"Sea salt","notes":"Coarse."}],
          instructions: ["Step 1: The Acid Bath. Arrange the butterflied raw shrimp in a single layer on a shallow platter. Season aggressively with coarse sea salt.","Step 2: The Elixir. In a blender, combine the fresh lime juice, serrano chilies, and cilantro. Blend until completely smooth and fiercely green.","Step 3: The Denaturation. Pour the electric green chili-lime elixir directly over the raw shrimp. The acid will instantly begin denaturing the proteins, turning the shrimp opaque.","Step 4: The Geometry. Immediately scatter the paper-thin red onion and cucumber half-moons over the shrimp.","Step 5: The Rush. Do not let it sit like traditional ceviche. Aguachile is meant to be eaten immediately while the center of the shrimp is still slightly raw and snappy. Serve with crisp tostadas."],
          classifications: {"mealType":["appetizer","lunch"],"cookingMethods":["chemical denaturation"]},
          elementalProperties: {"Fire":0.5,"Water":0.4,"Earth":0.05,"Air":0.05},
          astrologicalAffinities: {"planets":["Mars","Uranus"],"signs":["aries","aquarius"],"lunarPhases":["New Moon"]},

          alchemicalProperties: {"Spirit":2.44,"Essence":3.13,"Matter":2.72,"Substance":2.68},
          thermodynamicProperties: {"heat":0.0761,"entropy":0.3373,"reactivity":3.0426,"gregsEnergy":-0.9503,"kalchm":1.4684,"monica":0.4376},
          substitutions: [{"originalIngredient":"Raw shrimp","substituteOptions":["Scallops","Cauliflower (for vegan)"]}],
            nutritionPerServing: {"calories":64,"proteinG":11,"carbsG":5,"fatG":1,"fiberG":1,"sodiumMg":1310,"sugarG":2,"vitamins":["Vitamin B12","Niacin","Vitamin C","Vitamin B6","Folate"],"minerals":["Selenium","Phosphorus","Potassium","Manganese","Magnesium","Calcium"]}
        },
      ],
      winter: [
        {
          "name": "Authentic Pozole Rojo",
          "description": "A pre-Columbian ceremonial stew rooted in the deep earthiness of nixtamalized corn.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 180,
            "baseServingSize": 8,
            "spiceLevel": "Medium-Hot",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "pork shoulder",
              "notes": "For broth."
            }
          ],
          "instructions": [
            "Step 1: Simmer pork.",
            "Step 2: Blend and fry chiles.",
            "Step 3: Combine with hominy."
          ],
          "classifications": {
            "mealType": [
              "soup"
            ],
            "cookingMethods": [
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.35,
            "Water": 0.35,
            "Earth": 0.25,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Mars"
            ],
            "signs": [
              "Scorpio"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 520,
            "proteinG": 38,
            "carbsG": 45,
            "fatG": 20,
            "fiberG": 8,
              "sodiumMg": 521,
              "sugarG": 10,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.2,"Essence":0.5,"Matter":0.75,"Substance":0.7},
          thermodynamicProperties: {"heat":0.024,"entropy":0.1914,"reactivity":1.0275,"gregsEnergy":-0.1726,"kalchm":0.8163,"monica":-0.0188},
          "substitutions": []
        },
      ],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Tlayudas",
          "description": "Tlayudas, the Oaxacan pizza, is a harmonious blend of fire-roasted flavors and robust masa base, reflecting the inner alchemy of Mexican street cuisine.",
          "details": {
                    "cuisine": "Mexican",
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
                              "amount": 4,
                              "unit": "large",
                              "name": "tlayudas",
                              "notes": "large Oaxacan tortillas"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "cooked black beans",
                              "notes": "mashed"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "Oaxaca cheese",
                              "notes": "shredded"
                    },
                    {
                              "amount": 250,
                              "unit": "g",
                              "name": "chorizo",
                              "notes": "cooked and crumbled"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "cabbage",
                              "notes": "shredded"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "avocado",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "lard",
                              "notes": "or vegetable oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Warm the tlayudas on a comal over medium heat until pliable.",
                    "Step 2: Spread a thin layer of mashed black beans onto each tlayuda.",
                    "Step 3: Sprinkle the crumbled chorizo over the beans.",
                    "Step 4: Distribute shredded Oaxaca cheese evenly on top.",
                    "Step 5: Heat until the cheese melts, then top with cabbage and avocado.",
                    "Step 6: Fold the tlayuda in half and serve warm."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "griddling"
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
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 600,
                    "proteinG": 20,
                    "carbsG": 50,
                    "fatG": 40,
                    "fiberG": 10,
                    "sodiumMg": 1200,
                    "sugarG": 3,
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
                    "Essence": 0.7,
                    "Matter": 0.8,
                    "Substance": 0.5
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.3,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": []
},
        {
          "name": "Authentic Sopes",
          "description": "Sopes offer a quintessential journey into Mexico's culinary landscapes, showcasing the tactile interplay between masa and richly spiced toppings.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 25,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 6,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "masa harina",
                              "notes": ""
                    },
                    {
                              "amount": 1.5,
                              "unit": "cups",
                              "name": "water",
                              "notes": "warm"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "refried black beans",
                              "notes": ""
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "queso fresco",
                              "notes": "crumbled"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "lettuce",
                              "notes": "shredded"
                    },
                    {
                              "amount": 2,
                              "unit": "tomatoes",
                              "name": "Roma",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "avocado",
                              "name": "Hass",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "salsa roja",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Mix masa harina with warm water and salt, kneading to form a smooth dough.",
                    "Step 2: Divide the dough into small balls, flatten them into discs with slightly raised edges.",
                    "Step 3: Cook on a hot griddle until slightly crisped.",
                    "Step 4: Spread refried beans on each sope.",
                    "Step 5: Top with lettuce, diced tomatoes, queso fresco, and avocado.",
                    "Step 6: Drizzle with salsa roja and serve."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "griddling"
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
                              "Mercury"
                    ],
                    "signs": [
                              "Cancer",
                              "Gemini"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 400,
                    "proteinG": 10,
                    "carbsG": 60,
                    "fatG": 15,
                    "fiberG": 8,
                    "sodiumMg": 600,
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
                    "Spirit": 0.4,
                    "Essence": 0.5,
                    "Matter": 0.6,
                    "Substance": 0.3
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.25,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.7,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Nopales Salad",
          "description": "Embark on a verdant journey through the cactus fields of Mexico with this vibrant salad, where nopales add a unique, earthy texture meeting the alchemical balance with fresh vegetables and tangy dressing.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 5,
                    "baseServingSize": 4,
                    "spiceLevel": "Mild",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "nopales",
                              "notes": "cleaned and diced"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "tomato",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "small",
                              "name": "onion",
                              "notes": "thinly sliced"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "fresh cilantro",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "lime juice",
                              "notes": "fresh"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "olive oil",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Boil the diced nopales in salted water for 3-5 minutes until tender; drain and rinse with cold water.",
                    "Step 2: In a bowl, combine the cooked nopales, tomato, onion, and cilantro.",
                    "Step 3: Dress with lime juice, salt, and olive oil; mix thoroughly.",
                    "Step 4: Chill for at least 10 minutes before serving to meld flavors."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "mixing"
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
                              "Venus",
                              "Neptune"
                    ],
                    "signs": [
                              "Pisces",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 80,
                    "proteinG": 2,
                    "carbsG": 10,
                    "fatG": 3,
                    "fiberG": 5,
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
                    "Spirit": 0.3,
                    "Essence": 0.4,
                    "Matter": 0.5,
                    "Substance": 0.2
          },
          "thermodynamicProperties": {
                    "heat": 0.02,
                    "entropy": 0.12,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.1,
                    "kalchm": 0.3,
                    "monica": 0.2
          },
          "substitutions": []
},
        {
          "name": "Authentic Elote",
          "description": "Elote, a street food icon, embodies the fiery spirit of Mexican markets through its charred, sweet corn nucleus dressed in a creamy, tangy cloak.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 4,
                    "spiceLevel": "Mild",
                    "season": [
                              "summer",
                              "fall"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 4,
                              "unit": "ears",
                              "name": "corn",
                              "notes": "husks removed"
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "mayonnaise",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "cotija cheese",
                              "notes": "crumbled"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "chile powder",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "lime juice",
                              "notes": "fresh"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Grill the corn on a hot grill until charred on all sides.",
                    "Step 2: Spread mayonnaise evenly over each cob.",
                    "Step 3: Sprinkle generously with cotija cheese.",
                    "Step 4: Dust with chile powder and squeeze lime juice over the top.",
                    "Step 5: Serve immediately with a sprinkle of salt."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "grilling"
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
                              "Sun",
                              "Jupiter"
                    ],
                    "signs": [
                              "Leo",
                              "Sagittarius"
                    ],
                    "lunarPhases": [
                              "Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 250,
                    "proteinG": 6,
                    "carbsG": 30,
                    "fatG": 12,
                    "fiberG": 4,
                    "sodiumMg": 450,
                    "sugarG": 8,
                    "vitamins": [
                              "Vitamin B6",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.5,
                    "Essence": 0.6,
                    "Matter": 0.7,
                    "Substance": 0.4
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.25,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.7,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Caldo de Res",
          "description": "Caldo de Res is a soul-warming broth, aligning the elements through slow-simmered richness and earthy vitality with bones, vegetables, and love.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 120,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "lbs",
                              "name": "beef shank",
                              "notes": "bone-in"
                    },
                    {
                              "amount": 4,
                              "unit": "carrots",
                              "name": "",
                              "notes": "sliced"
                    },
                    {
                              "amount": 2,
                              "unit": "ears",
                              "name": "corn",
                              "notes": "halved"
                    },
                    {
                              "amount": 3,
                              "unit": "potatoes",
                              "name": "",
                              "notes": "quartered"
                    },
                    {
                              "amount": 1,
                              "unit": "onion",
                              "name": "",
                              "notes": "quartered"
                    },
                    {
                              "amount": 1,
                              "unit": "bunch",
                              "name": "cilantro",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "black pepper",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: In a large pot, submerge beef shank in water and bring to a boil.",
                    "Step 2: Skim off any foam, then add salt and pepper.",
                    "Step 3: Simmer for 1.5 hours, adding carrots, corn, potatoes, and onion.",
                    "Step 4: Cook for an additional 30 minutes until vegetables are tender.",
                    "Step 5: Add cilantro before serving hot."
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
                    "Fire": 0.1,
                    "Water": 0.5,
                    "Earth": 0.3,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Moon"
                    ],
                    "signs": [
                              "Capricorn",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "Waning"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 350,
                    "proteinG": 25,
                    "carbsG": 40,
                    "fatG": 15,
                    "fiberG": 6,
                    "sodiumMg": 600,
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
                    "Spirit": 0.5,
                    "Essence": 0.6,
                    "Matter": 0.8,
                    "Substance": 0.7
          },
          "thermodynamicProperties": {
                    "heat": 0.04,
                    "entropy": 0.15,
                    "reactivity": 0.8,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.4,
                    "monica": 0.2
          },
          "substitutions": []
},
        {
          "name": "Authentic Ceviche de Pescado",
          "description": "A refreshing portal to Mexican coastal allure, this ceviche captures the aqueous essence of the ocean combined with citrus vitality and a hint of spice.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 6,
                    "spiceLevel": "Mild",
                    "season": [
                              "summer"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "lb",
                              "name": "white fish fillets",
                              "notes": "cubed"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "lime juice",
                              "notes": "fresh"
                    },
                    {
                              "amount": 2,
                              "unit": "medium",
                              "name": "tomatoes",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "red",
                              "name": "onion",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "cilantro",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "jalape\u00f1o",
                              "name": "pepper",
                              "notes": "seeded and minced"
                    }
          ],
          "instructions": [
                    "Step 1: Place fish in a glass bowl; pour lime juice over and let marinate for 30 minutes until opaque.",
                    "Step 2: Stir in tomatoes, onion, cilantro, jalape\u00f1o, and salt.",
                    "Step 3: Chill for an additional 15 minutes before serving to allow flavors to meld."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "marinating"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.1,
                    "Water": 0.6,
                    "Earth": 0.2,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Mercury",
                              "Neptune"
                    ],
                    "signs": [
                              "Pisces",
                              "Gemini"
                    ],
                    "lunarPhases": [
                              "Waning Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 210,
                    "proteinG": 20,
                    "carbsG": 8,
                    "fatG": 10,
                    "fiberG": 2,
                    "sodiumMg": 300,
                    "sugarG": 3,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin B6"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.7,
                    "Essence": 0.9,
                    "Matter": 0.5,
                    "Substance": 0.4
          },
          "thermodynamicProperties": {
                    "heat": 0.01,
                    "entropy": 0.2,
                    "reactivity": 1.3,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.5,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Gorditas",
          "description": "Gorditas invite you to explore a world of filled masa pockets where the alchemical dance of heat and spicing crafts a deeply satisfying experience.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 6,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "masa harina",
                              "notes": ""
                    },
                    {
                              "amount": 1.5,
                              "unit": "cups",
                              "name": "water",
                              "notes": "warm"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "pork carnitas",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "queso fresco",
                              "notes": "crumbled"
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "sour cream",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "lettuce",
                              "notes": "shredded"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "vegetable oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Combine masa harina, water, and salt to make dough.",
                    "Step 2: Divide dough into balls; shape each into a thick, small disc.",
                    "Step 3: Cook on a griddle with a bit of oil until each side is golden.",
                    "Step 4: Slice them open and fill with carnitas, cheese, lettuce, and sour cream."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "griddling"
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
                              "Mars",
                              "Venus"
                    ],
                    "signs": [
                              "Aries",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 15,
                    "carbsG": 55,
                    "fatG": 20,
                    "fiberG": 5,
                    "sodiumMg": 800,
                    "sugarG": 5,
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
                    "Spirit": 0.5,
                    "Essence": 0.6,
                    "Matter": 0.8,
                    "Substance": 0.3
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.3,
                    "reactivity": 1.4,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.8,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Cochinita Pibil",
          "description": "Cochinita Pibil encapsulates the depth of Yucat\u00e1n's culinary soul, with pork marinated in citrusy achiote, slow-cooked in banana leaves, unraveling an alchemy of flavors.",
          "details": {
                    "cuisine": "Mexican",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 240,
                    "baseServingSize": 8,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "kg",
                              "name": "pork shoulder",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "achiote paste",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "orange juice",
                              "notes": "fresh"
                    },
                    {
                              "amount": 1,
                              "unit": "lime",
                              "name": "juice",
                              "notes": "fresh"
                    },
                    {
                              "amount": 2,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 6,
                              "unit": "banana leaves",
                              "name": "",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: In a blender, combine achiote paste, orange juice, lime juice, garlic, and salt.",
                    "Step 2: Marinate pork in the mixture for at least 4 hours, preferably overnight.",
                    "Step 3: Preheat oven to 325\u00b0F (160\u00b0C).",
                    "Step 4: Wrap the marinated pork in banana leaves and place in a covered roasting pan.",
                    "Step 5: Roast for 4 hours until tender, then shred and serve."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "roasting"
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
                              "Jupiter",
                              "Mars"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Aries"
                    ],
                    "lunarPhases": [
                              "Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 600,
                    "proteinG": 35,
                    "carbsG": 20,
                    "fatG": 45,
                    "fiberG": 3,
                    "sodiumMg": 900,
                    "sugarG": 6,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 0.7,
                    "Essence": 0.8,
                    "Matter": 1.0,
                    "Substance": 0.9
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.35,
                    "reactivity": 1.8,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.9,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Sopa de Fideo",
          "description": "A staple in Mexican family kitchens, Sopa de Fideo harmonizes the lightness of angel hair pasta with the depth of tomato broth.",
          "details": {
                    "cuisine": "Mexican",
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
                              "amount": 200,
                              "unit": "g",
                              "name": "fideo pasta",
                              "notes": "angel hair or thin spaghetti"
                    },
                    {
                              "amount": 3,
                              "unit": "cups",
                              "name": "chicken broth",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "medium",
                              "name": "tomatoes",
                              "notes": "pureed"
                    },
                    {
                              "amount": 1,
                              "unit": "small",
                              "name": "onion",
                              "notes": "diced"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "vegetable oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "tsp",
                              "name": "cumin",
                              "notes": "ground"
                    }
          ],
          "instructions": [
                    "Step 1: Heat oil in a pan over medium heat; fry the fideo until golden brown.",
                    "Step 2: Add diced onions and saut\u00e9 until translucent.",
                    "Step 3: Pour in tomato puree and cook for another 5 minutes.",
                    "Step 4: Add chicken broth, salt, and cumin; bring to a boil.",
                    "Step 5: Reduce heat and simmer for 10 minutes until pasta is tender."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "simmering"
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
                              "Mercury",
                              "Venus"
                    ],
                    "signs": [
                              "Gemini",
                              "Taurus"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 250,
                    "proteinG": 7,
                    "carbsG": 40,
                    "fatG": 8,
                    "fiberG": 3,
                    "sodiumMg": 600,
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
                    "Spirit": 0.5,
                    "Essence": 0.6,
                    "Matter": 0.8,
                    "Substance": 0.3
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.2,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.6,
                    "monica": 0.2
          },
          "substitutions": []
},
        {
          "name": "Authentic Tacos al Pastor",
          "description": "The crown jewel of Mexican street food. Deeply marinated pork layered onto a vertical trompo (spit), roasted over fire, and sliced thinly onto corn tortillas with pineapple.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "pork shoulder",
              "notes": "Sliced into 1/4-inch steaks"
            },
            {
              "amount": 3,
              "unit": "whole",
              "name": "guajillo chiles",
              "notes": "Toasted, soaked, and seeded"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "ancho chiles",
              "notes": "Toasted, soaked, and seeded"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "achiote paste",
              "notes": "For earthiness and deep red color"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "pineapple juice",
              "notes": "Tenderizes the meat"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "white vinegar",
              "notes": "For tang"
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Whole"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "oregano",
              "notes": "Mexican oregano"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "fresh pineapple",
              "notes": "Diced, for serving"
            },
            {
              "amount": 12,
              "unit": "whole",
              "name": "corn tortillas",
              "notes": "Warmed"
            }
          ],
          "instructions": [
            "Step 1: Blend the soaked chiles, achiote, pineapple juice, vinegar, garlic, oregano, and salt until completely smooth to make the adobo.",
            "Step 2: Smear the adobo generously over every slice of pork. Marinate for at least 4 hours (or overnight).",
            "Step 3: To simulate a trompo at home, stack the pork slices tightly on a skewer stuck into a pineapple base.",
            "Step 4: Roast the stack in a 400°F (200°C) oven or grill indirectly until the edges are crispy and charred.",
            "Step 5: Slice the meat thinly off the stack as it cooks.",
            "Step 6: Serve the charred meat on warm corn tortillas topped with diced pineapple, raw onion, and cilantro."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "street food"
            ],
            "cookingMethods": [
              "roasting",
              "marinating"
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
              "Aries",
              "Leo"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 550,
            "proteinG": 45,
            "carbsG": 40,
            "fatG": 22,
            "fiberG": 5,
            "sodiumMg": 750,
            "sugarG": 12,
            "vitamins": [
              "Vitamin C",
              "Vitamin A"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 5,
            "Essence": 5,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.06,
            "entropy": 0.35,
            "reactivity": 1.8,
            "gregsEnergy": -0.5,
            "kalchm": 0.03,
            "monica": 0.6
          },
          "substitutions": []
        },
        {
          "name": "Authentic Mole Poblano",
          "description": "The summit of Mexican culinary complexity. A dark, thick, glossy sauce made from over 20 ingredients including toasted chiles, nuts, seeds, spices, and Mexican chocolate, draped over poultry.",
          "details": {
            "cuisine": "Mexican (Puebla)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 180,
            "baseServingSize": 8,
            "spiceLevel": "Medium",
            "season": [
              "all",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "chicken or turkey",
              "notes": "Poached, stock reserved"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "mulato chiles",
              "notes": "Toasted and seeded"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "ancho chiles",
              "notes": "Toasted and seeded"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "pasilla chiles",
              "notes": "Toasted and seeded"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "almonds and pecans",
              "notes": "Toasted"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "sesame seeds",
              "notes": "Toasted"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "plantain or ripe banana",
              "notes": "Fried"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "corn tortilla",
              "notes": "Burnt black"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "cinnamon, cloves, anise",
              "notes": "Toasted and ground"
            },
            {
              "amount": 50,
              "unit": "g",
              "name": "Mexican chocolate",
              "notes": "For finishing"
            }
          ],
          "instructions": [
            "Step 1: Toast the dried chiles in a dry pan until fragrant, then soak them in hot chicken stock until soft.",
            "Step 2: In a skillet with lard, fry the nuts, seeds, raisins, plantain, burnt tortilla, and spices one by one.",
            "Step 3: Blend the soaked chiles and the fried ingredients with enough stock to form a completely smooth, thick paste.",
            "Step 4: Push the paste through a fine-mesh sieve for a silky texture.",
            "Step 5: Heat lard in a large cazuela (clay pot). Add the mole paste and fry it vigorously for 15 minutes to intensify the flavors.",
            "Step 6: Whisk in 4 cups of chicken stock and the Mexican chocolate. Simmer for 2 hours. Serve ladled heavily over the poached poultry."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "toasting",
              "blending",
              "simmering"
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
              "Pluto",
              "Sun"
            ],
            "signs": [
              "Scorpio",
              "Taurus"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 680,
            "proteinG": 38,
            "carbsG": 45,
            "fatG": 42,
            "fiberG": 12,
            "sodiumMg": 600,
            "sugarG": 15,
            "vitamins": [
              "Vitamin A",
              "Niacin"
            ],
            "minerals": [
              "Magnesium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 7,
            "Essence": 6,
            "Matter": 8,
            "Substance": 6
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.5,
            "reactivity": 2.2,
            "gregsEnergy": -0.7,
            "kalchm": 0.06,
            "monica": 0.8
          },
          "substitutions": []
        },
        {
          "name": "Authentic Enchiladas Verdes",
          "description": "Corn tortillas briefly fried to prevent disintegration, rolled around shredded chicken, and submerged in a bright, acidic, and spicy roasted tomatillo salsa.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 40,
            "baseServingSize": 4,
            "spiceLevel": "Medium-Hot",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 12,
              "unit": "whole",
              "name": "corn tortillas",
              "notes": "Essential; do not use flour"
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "cooked chicken",
              "notes": "Shredded"
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "tomatillos",
              "notes": "Husked and rinsed"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "jalapeños or serranos",
              "notes": "Stems removed"
            },
            {
              "amount": 0.5,
              "unit": "whole",
              "name": "onion",
              "notes": "Quartered"
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Whole"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "cilantro",
              "notes": "Fresh"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "crema Mexicana",
              "notes": "For drizzling"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "queso fresco",
              "notes": "Crumbled"
            }
          ],
          "instructions": [
            "Step 1: Boil or roast the tomatillos, jalapeños, onion, and garlic until the tomatillos soften and change color (about 10 mins).",
            "Step 2: Blend the cooked vegetables with fresh cilantro and salt into a smooth salsa verde.",
            "Step 3: Heat 1 tbsp oil in a saucepan. Pour in the salsa verde and 'fry' the sauce for 5 minutes to intensify it.",
            "Step 4: Flash-fry each corn tortilla in hot oil for 5 seconds per side just to make them pliable and waterproof.",
            "Step 5: Dip a tortilla in the hot salsa, place shredded chicken inside, and roll it tightly. Place seam-side down in a dish.",
            "Step 6: Pour the remaining salsa over the rolled enchiladas. Drizzle heavily with crema, queso fresco, and sliced raw onions."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch"
            ],
            "cookingMethods": [
              "blending",
              "frying",
              "rolling"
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
              "Moon"
            ],
            "signs": [
              "Cancer",
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 520,
            "proteinG": 32,
            "carbsG": 45,
            "fatG": 24,
            "fiberG": 6,
            "sodiumMg": 750,
            "sugarG": 5,
            "vitamins": [
              "Vitamin C",
              "Vitamin K"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 5,
            "Matter": 5,
            "Substance": 4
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
          "name": "Authentic Pozole Rojo",
          "description": "An ancient, culturally monumental Mexican soup centered around thoroughly bloomed hominy (nixtamalized corn) and tender pork, bathed in a deep red chile broth.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 180,
            "baseServingSize": 8,
            "spiceLevel": "Medium",
            "season": [
              "winter",
              "celebration"
            ]
          },
          "ingredients": [
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "pork shoulder and trotter",
              "notes": "For gelatinous broth"
            },
            {
              "amount": 800,
              "unit": "g",
              "name": "canned white hominy (maiz mote)",
              "notes": "Rinsed well"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "guajillo chiles",
              "notes": "Toasted and soaked"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "ancho chiles",
              "notes": "Toasted and soaked"
            },
            {
              "amount": 1,
              "unit": "head",
              "name": "garlic",
              "notes": "Whole"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "onion",
              "notes": "Halved"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "shredded cabbage or lettuce",
              "notes": "For garnish"
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "radishes",
              "notes": "Sliced thin"
            }
          ],
          "instructions": [
            "Step 1: Place the pork, onion head, and garlic head in a massive pot. Cover with water and simmer for 2 hours, skimming the scum, until the meat is extremely tender.",
            "Step 2: Remove the pork, shred it, and return to the broth. Discard the onion and garlic.",
            "Step 3: Blend the soaked red chiles with a little broth until perfectly smooth. Strain this red adobo directly into the simmering soup.",
            "Step 4: Add the rinsed hominy to the pot.",
            "Step 5: Simmer everything together for another hour until the hominy 'blooms' (opens up like a flower).",
            "Step 6: Serve the soup hot. Diners customize their bowls heavily with shredded cabbage, radishes, diced onion, dried oregano, and lime juice."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "soup",
              "celebration"
            ],
            "cookingMethods": [
              "simmering",
              "blending"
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
              "Jupiter",
              "Moon"
            ],
            "signs": [
              "Sagittarius",
              "Cancer"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 35,
            "carbsG": 30,
            "fatG": 22,
            "fiberG": 8,
            "sodiumMg": 850,
            "sugarG": 4,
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
            "Spirit": 5,
            "Essence": 6,
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.35,
            "reactivity": 1.5,
            "gregsEnergy": -0.4,
            "kalchm": 0.03,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Guacamole en Molcajete",
          "description": "The true Mexican avocado dip, made not by stirring, but by crushing aromatics in a volcanic stone mortar (molcajete) before gently folding in perfectly ripe avocados.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 0,
            "baseServingSize": 4,
            "spiceLevel": "Mild-Medium",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 3,
              "unit": "large",
              "name": "Hass avocados",
              "notes": "Perfectly ripe"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "white onion",
              "notes": "Finely minced"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "serrano chiles",
              "notes": "Finely minced"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "cilantro",
              "notes": "Freshly chopped"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lime juice",
              "notes": "Freshly squeezed"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "coarse sea salt",
              "notes": "Essential for grinding"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "Roma tomato",
              "notes": "Seeded and diced (optional)"
            }
          ],
          "instructions": [
            "Step 1: In a molcajete (or mortar), combine half the onion, half the serrano chiles, half the cilantro, and the coarse sea salt.",
            "Step 2: Grind these ingredients with the pestle (tejolote) until they break down into a fragrant, wet green paste.",
            "Step 3: Halve the avocados, remove the pits, and score the flesh in a grid pattern. Scoop the chunks into the molcajete.",
            "Step 4: Using a spoon (not the pestle), gently fold the avocado chunks into the aromatic paste. Do not mash it into a smooth purée; it must remain chunky.",
            "Step 5: Fold in the remaining onion, serrano, cilantro, and the diced tomato if using.",
            "Step 6: Squeeze the lime juice over the top, fold once more, and serve immediately with tortilla chips."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "dip",
              "vegan"
            ],
            "cookingMethods": [
              "mashing",
              "folding"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.2,
            "Earth": 0.6,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Earth"
            ],
            "signs": [
              "Taurus",
              "Virgo"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 250,
            "proteinG": 3,
            "carbsG": 12,
            "fatG": 22,
            "fiberG": 10,
            "sodiumMg": 350,
            "sugarG": 1,
            "vitamins": [
              "Vitamin K",
              "Folate"
            ],
            "minerals": [
              "Potassium",
              "Magnesium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 5,
            "Matter": 7,
            "Substance": 4
          },
          "thermodynamicProperties": {
            "heat": 0.02,
            "entropy": 0.2,
            "reactivity": 1.2,
            "gregsEnergy": -0.2,
            "kalchm": 0.01,
            "monica": 0.3
          },
          "substitutions": []
        },
        {
          name: "Mole Poblano",
          description: "The zenith of Mexican alchemical cooking. A sauce containing over twenty ingredients—dried chilies, nuts, seeds, spices, and chocolate—each individually toasted, fried, and ground, before being stewed into a thick, impossibly complex dark matter.",
          details: {"cuisine":"Mexican","prepTimeMinutes":120,"cookTimeMinutes":180,"baseServingSize":8,"spiceLevel":"Medium","season":["winter","autumn"]},
          ingredients: [{"amount":6,"unit":"whole","name":"Ancho chilies","notes":"Stemmed and seeded."},{"amount":4,"unit":"whole","name":"Pasilla chilies","notes":"Stemmed and seeded."},{"amount":4,"unit":"whole","name":"Mulato chilies","notes":"Stemmed and seeded."},{"amount":0.5,"unit":"cup","name":"Almonds, pecans, and sesame seeds","notes":"Mixed."},{"amount":0.25,"unit":"cup","name":"Raisins","notes":"Plumped."},{"amount":1,"unit":"whole","name":"Plantain","notes":"Fried."},{"amount":2,"unit":"whole","name":"Tomatoes","notes":"Roasted."},{"amount":1,"unit":"tablet","name":"Mexican chocolate","notes":"Such as Ibarra or Abuelita."},{"amount":1,"unit":"pinch","name":"Cinnamon, clove, anise, coriander","notes":"Whole, toasted."},{"amount":6,"unit":"cups","name":"Rich chicken broth","notes":"For thinning."},{"amount":1,"unit":"whole","name":"Poached chicken or turkey","notes":"For serving."}],
          instructions: ["Step 1: The Chili Roasting. Briefly fry the dried chilies in hot lard or oil for just seconds until fragrant but not burnt. Transfer to a bowl of hot water to rehydrate for 30 minutes.","Step 2: The Searing of the Earth. In the same fat, individually fry the nuts, seeds, raisins, plantains, onions, garlic, and tortilla/bread (for thickening) until deeply golden. Remove each ingredient as it finishes.","Step 3: The Grind. Grind the toasted spices. In a powerful blender, blend the rehydrated chilies, the fried nuts/fruit/bread mixture, and the roasted tomatoes with enough chicken broth to form a thick, smooth paste.","Step 4: The Crucible. Heat a heavy cazuela or pot. Pour the massive volume of purée into the hot pot (it will sizzle and spit violently). Stir constantly, frying the paste until it darkens significantly and reduces (about 30 mins).","Step 5: The Synthesis. Gradually whisk in the remaining chicken broth until it reaches a velvety, flowing consistency. Add the Mexican chocolate and simmer on lowest heat for at least 2 hours, allowing the harsh edges of the chilies and spices to round off into a singular, unified profile. Serve over poached chicken with sesame seeds."],
          classifications: {"mealType":["dinner","celebration"],"cookingMethods":["toasting","frying","blending","stewing"]},
          elementalProperties: {"Fire":0.3,"Water":0.2,"Earth":0.4,"Air":0.1},
          astrologicalAffinities: {"planets":["Pluto","Saturn"],"signs":["scorpio","capricorn"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.43,"Essence":4.47,"Matter":4.88,"Substance":4.69},
          thermodynamicProperties: {"heat":0.0546,"entropy":0.342,"reactivity":1.9327,"gregsEnergy":-0.6065,"kalchm":0.0172,"monica":1.0328},
          substitutions: [{"originalIngredient":"Poached chicken","substituteOptions":["Turkey","Enchilada filling"]}],
            nutritionPerServing: {"calories":176,"proteinG":27,"carbsG":8,"fatG":3,"fiberG":1,"sodiumMg":66,"sugarG":4,"vitamins":["Vitamin C","Vitamin B6","Vitamin A","Vitamin K","Folate","Niacin","Vitamin B12"],"minerals":["Potassium","Magnesium","Manganese","Selenium","Phosphorus","Zinc"]}
        },
        {
          name: "Chiles en Nogada",
          description: "A triumph of Mexican independence and visual aesthetics. Roasted poblano peppers stuffed with a complex sweet-and-savory pork picadillo, smothered in an ivory walnut cream sauce, and jeweled with ruby pomegranate seeds.",
          details: {"cuisine":"Mexican","prepTimeMinutes":90,"cookTimeMinutes":60,"baseServingSize":4,"spiceLevel":"Mild","season":["autumn"]},
          ingredients: [{"amount":4,"unit":"whole","name":"Poblano peppers","notes":"Large, roasted, peeled, and deseeded."},{"amount":1,"unit":"lb","name":"Ground pork and beef","notes":"Mixed."},{"amount":0.5,"unit":"cup","name":"Apples, peaches, and pears","notes":"Diced."},{"amount":0.25,"unit":"cup","name":"Raisins and almonds","notes":"Chopped."},{"amount":1.5,"unit":"cups","name":"Fresh walnuts","notes":"Peeled (the papery skin removed to prevent bitterness)."},{"amount":0.5,"unit":"cup","name":"Crema or milk","notes":"For the sauce."},{"amount":0.25,"unit":"cup","name":"Goat cheese or queso fresco","notes":"For the sauce."},{"amount":1,"unit":"whole","name":"Pomegranate","notes":"Arils extracted."},{"amount":0.5,"unit":"cup","name":"Parsley","notes":"Chopped."}],
          instructions: ["Step 1: The Picadillo. Sauté the ground meat with onions and garlic. Add the diced fruits, raisins, almonds, and warm spices (cinnamon, clove). Simmer until the meat is browned and the fruit has softened, creating a dense, sweet-savory matrix.","Step 2: The Nogada (Walnut Sauce). In a blender, combine the peeled fresh walnuts, crema, cheese, a pinch of sugar, and a splash of sherry or milk. Blend until flawlessly smooth and ivory white. The sauce must be served at room temperature or slightly chilled.","Step 3: The Stuffing. Carefully stuff the roasted, peeled poblano peppers to the absolute brim with the warm picadillo. The peppers should look plump and structural.","Step 4: The Cloak. Place the stuffed peppers on a plate. Pour the thick walnut sauce entirely over the peppers, hiding the green beneath the white.","Step 5: The Flag. Garnish dramatically with the vibrant red pomegranate seeds and bright green parsley, completing the colors of the Mexican flag. Serve immediately."],
          classifications: {"mealType":["dinner","celebration"],"cookingMethods":["roasting","sautéing","blending"]},
          elementalProperties: {"Fire":0.15,"Water":0.25,"Earth":0.4,"Air":0.2},
          astrologicalAffinities: {"planets":["Venus","Jupiter"],"signs":["libra","taurus"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":2.42,"Essence":4.31,"Matter":3.55,"Substance":3.34},
          thermodynamicProperties: {"heat":0.0405,"entropy":0.2358,"reactivity":2.2889,"gregsEnergy":-0.4992,"kalchm":0.9137,"monica":0.8272},
          substitutions: [{"originalIngredient":"Ground pork/beef","substituteOptions":["Lentils and mushrooms (vegetarian)"]}],
            nutritionPerServing: {"calories":100,"proteinG":6,"carbsG":12,"fatG":4,"fiberG":2,"sodiumMg":16,"sugarG":9,"vitamins":["Vitamin B12","Vitamin B6","Niacin","Riboflavin","Thiamin","Vitamin C","Vitamin K","Folate"],"minerals":["Zinc","Iron","Phosphorus","Selenium","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Cochinita Pibil",
          description: "The primal, slow-roasted masterpiece of the Yucatán. Pork shoulder marinated in highly acidic sour orange juice and earthy achiote paste, wrapped tightly in banana leaves, and cooked until it structurally collapses into brilliant red, hyper-tender shreds.",
          details: {"cuisine":"Mexican","prepTimeMinutes":30,"cookTimeMinutes":240,"baseServingSize":6,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":3,"unit":"lbs","name":"Pork shoulder","notes":"Cut into massive chunks."},{"amount":100,"unit":"g","name":"Achiote paste","notes":"Annatto seed paste; provides the deep red color."},{"amount":1,"unit":"cup","name":"Sour orange juice","notes":"Or a mix of orange, lime, and grapefruit juice."},{"amount":1,"unit":"tsp","name":"Allspice, clove, cumin","notes":"Ground."},{"amount":1,"unit":"package","name":"Banana leaves","notes":"Passed over an open flame to become pliable."},{"amount":1,"unit":"cup","name":"Pickled red onions","notes":"Thinly sliced, cured in lime juice and habanero."}],
          instructions: ["Step 1: The Blood Red Marinade. Dissolve the dense achiote paste in the sour orange juice. Add the ground spices, garlic, and a heavy dose of salt. Massage this vibrant red liquid aggressively into the pork chunks. Marinate overnight.","Step 2: The Leaf Matrix. Line a heavy roasting pan or Dutch oven completely with the softened banana leaves, leaving plenty of overhang to fold over the top.","Step 3: The Burial. Place the marinated pork and all the liquid into the banana leaf-lined pot. Fold the leaves over the top to completely seal the meat, trapping all moisture and infusing the pork with the tea-like aroma of the leaves.","Step 4: The Slow Fire. Cover tightly with a lid or foil. Bake at 325°F (165°C) for 3.5 to 4 hours. The connective tissues must completely dissolve.","Step 5: The Pull. Open the leaves. The pork should be fiercely red and fall apart at the touch. Shred it directly in its own juices. Serve immediately on tortillas, topped exclusively with the sharp, fiery pickled red onions."],
          classifications: {"mealType":["dinner","lunch"],"cookingMethods":["marinating","slow-roasting"]},
          elementalProperties: {"Fire":0.35,"Water":0.2,"Earth":0.4,"Air":0.05},
          astrologicalAffinities: {"planets":["Pluto","Sun"],"signs":["scorpio","leo"],"lunarPhases":["Waning Gibbous"]},

          alchemicalProperties: {"Spirit":2.63,"Essence":2.88,"Matter":2.82,"Substance":2.5},
          thermodynamicProperties: {"heat":0.0899,"entropy":0.3349,"reactivity":2.0858,"gregsEnergy":-0.6086,"kalchm":1.4554,"monica":0.2511},
          substitutions: [{"originalIngredient":"Pork shoulder","substituteOptions":["Chicken (Pollo Pibil)","Jackfruit"]}],
            nutritionPerServing: {"calories":163,"proteinG":13,"carbsG":15,"fatG":6,"fiberG":3,"sodiumMg":26,"sugarG":9,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C","Folate","Vitamin A"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Calcium","Magnesium","Manganese"]}
        },
        {
          name: "Birria",
          description: "An intense, fatty, deeply spiced meat stew originating from Jalisco. traditionally goat or beef is braised for hours in a dark red chili broth (consomé), the rendered fat of which is then used to violently fry the tortillas for the accompanying tacos.",
          details: {"cuisine":"Mexican","prepTimeMinutes":30,"cookTimeMinutes":240,"baseServingSize":6,"spiceLevel":"High","season":["winter","all"]},
          ingredients: [{"amount":3,"unit":"lbs","name":"Beef chuck and short ribs","notes":"Or goat. Bone-in for the broth."},{"amount":5,"unit":"whole","name":"Guajillo chilies","notes":"Rehydrated."},{"amount":3,"unit":"whole","name":"Ancho chilies","notes":"Rehydrated."},{"amount":2,"unit":"whole","name":"Cascabel chilies","notes":"Rehydrated."},{"amount":1,"unit":"tsp","name":"Cinnamon, clove, cumin, oregano","notes":"Spices."},{"amount":0.5,"unit":"cup","name":"Apple cider vinegar","notes":"To break down the meat."},{"amount":1,"unit":"bunch","name":"Cilantro and diced onions","notes":"For garnish."},{"amount":12,"unit":"whole","name":"Corn tortillas","notes":"For dipping and frying."}],
          instructions: ["Step 1: The Adobo. Blend the rehydrated chilies, spices, vinegar, roasted tomatoes, garlic, and onion into a smooth, thick red paste.","Step 2: The Sear. Aggressively sear the massive cuts of meat in a heavy pot until deeply browned.","Step 3: The Braise. Pour the red adobo over the meat, cover with water or broth, and bring to a simmer. Cover and braise on low heat for 3-4 hours until the meat is entirely structurally compromised and floating in a rich, fat-capped broth (the consomé).","Step 4: The Extraction. Remove the meat and chop it. Crucially, skim the deeply red, chili-infused fat from the top of the simmering broth and reserve it.","Step 5: The Taco Assembly. Dip corn tortillas directly into the reserved red fat, place them on a blazing hot griddle, fill with chopped meat (and Oaxaca cheese for 'Quesabirria'), fold, and fry until shatteringly crisp. Serve with a cup of the boiling hot consomé for dipping."],
          classifications: {"mealType":["dinner","comfort"],"cookingMethods":["braising","frying"]},
          elementalProperties: {"Fire":0.45,"Water":0.35,"Earth":0.15,"Air":0.05},
          astrologicalAffinities: {"planets":["Mars","Pluto"],"signs":["aries","scorpio"],"lunarPhases":["Last Quarter"]},

          alchemicalProperties: {"Spirit":2.81,"Essence":3.17,"Matter":3.34,"Substance":3.15},
          thermodynamicProperties: {"heat":0.0777,"entropy":0.3668,"reactivity":2.3148,"gregsEnergy":-0.7713,"kalchm":0.339,"monica":0.4842},
          substitutions: [{"originalIngredient":"Beef chuck","substituteOptions":["Goat","Lamb"]}],
            nutritionPerServing: {"calories":133,"proteinG":11,"carbsG":7,"fatG":7,"fiberG":1,"sodiumMg":31,"sugarG":5,"vitamins":["Vitamin B12","Vitamin B6","Niacin","Riboflavin","Thiamin","Vitamin C","Vitamin K","Folate"],"minerals":["Zinc","Iron","Phosphorus","Selenium","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Tamales Verdes",
          description: "The triumph of mesoamerican engineering. Nicxtamalized corn dough (masa), made extraordinarily light through the rigorous whipping of lard, encapsulates shredded chicken and bright green tomatillo salsa, all steamed inside a protective corn husk.",
          details: {"cuisine":"Mexican","prepTimeMinutes":60,"cookTimeMinutes":90,"baseServingSize":12,"spiceLevel":"Medium","season":["celebration","all"]},
          ingredients: [{"amount":4,"unit":"cups","name":"Masa harina","notes":"Nixtamalized corn flour."},{"amount":1.5,"unit":"cups","name":"Pork lard","notes":"Must be whipped; provides the fluffy texture."},{"amount":3,"unit":"cups","name":"Chicken broth","notes":"Warm, to hydrate the masa."},{"amount":1,"unit":"tsp","name":"Baking powder","notes":"For lift."},{"amount":2,"unit":"cups","name":"Shredded chicken","notes":"Cooked."},{"amount":2,"unit":"cups","name":"Salsa Verde","notes":"Tomatillo, jalapeño, cilantro purée."},{"amount":1,"unit":"package","name":"Dried corn husks","notes":"Soaked in hot water for 1 hour."}],
          instructions: ["Step 1: The Flotation Test. In a large bowl, violently whip the lard until it is aerated, white, and resembles buttercream. Slowly incorporate the masa harina, baking powder, and warm chicken broth. Beat continuously for 10-15 minutes. The masa is ready when a small ball dropped in water floats to the surface.","Step 2: The Filling. Toss the shredded cooked chicken in the vibrant, acidic salsa verde.","Step 3: The Smear. Take a soaked, pliable corn husk. Using the back of a spoon, spread a thin, even rectangle of the aerated masa onto the smooth side of the husk.","Step 4: The Core. Place a generous line of the chicken-salsa mixture down the center of the masa.","Step 5: The Fold and Steam. Fold the edges of the husk together so the masa completely encases the filling. Fold the narrow bottom tail up. Stand the tamales vertically, open-end up, in a massive steamer. Steam aggressively for 1.5 hours until the masa separates easily from the husk."],
          classifications: {"mealType":["breakfast","dinner","celebration"],"cookingMethods":["whipping","steaming"]},
          elementalProperties: {"Fire":0.1,"Water":0.3,"Earth":0.4,"Air":0.2},
          astrologicalAffinities: {"planets":["Ceres","Jupiter"],"signs":["virgo","cancer"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":1.44,"Essence":2.39,"Matter":3.48,"Substance":3.34},
          thermodynamicProperties: {"heat":0.0204,"entropy":0.3076,"reactivity":1.2675,"gregsEnergy":-0.3695,"kalchm":0.0032,"monica":-0.2064},
          substitutions: [{"originalIngredient":"Pork lard","substituteOptions":["Vegetable shortening (for vegan)"]}],
            nutritionPerServing: {"calories":95,"proteinG":16,"carbsG":0,"fatG":3,"fiberG":0,"sodiumMg":37,"sugarG":0,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium"]}
        },
            {
              "name": "Authentic Pozole Rojo",
              "description": "A pre-Hispanic, ceremonial soup. Massive kernels of nixtamalized corn (hominy) are exploded in a rich pork broth tinted blood-red by guajillo and ancho chilies, creating a structural and energetic triumph of ancient Mexican cooking.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 30,
                "cookTimeMinutes": 180,
                "baseServingSize": 8,
                "spiceLevel": "Medium",
                "season": [
                  "winter",
                  "celebration"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "Pork shoulder/trotters",
                  "notes": "For gelatinous depth."
                },
                {
                  "amount": 1,
                  "unit": "can (massive)",
                  "name": "Hominy",
                  "notes": "White nixtamalized corn."
                }
              ],
              "instructions": [
                "Step 1: Simmer pork with aromatics until meat falls apart.",
                "Step 2: Rehydrate and blend dried chilies into a smooth paste.",
                "Step 3: Fry chili paste in oil; add to pork broth.",
                "Step 4: Add hominy; simmer until kernels blossom like flowers.",
                "Step 5: Serve with radish, oregano, lime, and tostadas."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "celebration"
                ],
                "cookingMethods": [
                  "simmering",
                  "stewing"
                ]
              },
              "elementalProperties": {
                "Fire": 0.3,
                "Water": 0.45,
                "Earth": 0.2,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Pluto",
                  "Sun"
                ],
                "signs": [
                  "scorpio",
                  "leo"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 450,
                "proteinG": 35,
                "carbsG": 42,
                "fatG": 18,
                "fiberG": 8,
                "sodiumMg": 1200,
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

              alchemicalProperties: {"Spirit":0.55,"Essence":0.85,"Matter":1.1,"Substance":1.05},
              thermodynamicProperties: {"heat":0.0287,"entropy":0.2215,"reactivity":1.4334,"gregsEnergy":-0.2889,"kalchm":0.5363,"monica":0.0278},
              "substitutions": []
            },
            {
              "name": "Authentic Carnitas",
              "description": "The alchemical reduction of pork in its own fat. Massive chunks of pork shoulder are slow-simmered in lard with citrus and aromatics until the exterior is dark and crispy while the interior is structurally compromised and meltingly tender.",
              "details": {
                "cuisine": "Mexican (Michoacán)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 180,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 3,
                  "unit": "lbs",
                  "name": "Pork shoulder",
                  "notes": "Skin-on if possible."
                },
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "Lard",
                  "notes": "Must be submerged in fat."
                }
              ],
              "instructions": [
                "Step 1: Cut pork into large cubes.",
                "Step 2: Submerge in hot lard with orange juice, milk, and salt.",
                "Step 3: Simmer at 250°F for 2.5 hours.",
                "Step 4: Increase heat to 350°F; fry until exterior is dark and crisp.",
                "Step 5: Drain fat and shred meat into large chunks."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner"
                ],
                "cookingMethods": [
                  "confit",
                  "frying"
                ]
              },
              "elementalProperties": {
                "Fire": 0.4,
                "Water": 0.05,
                "Earth": 0.5,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Saturn",
                  "Mars"
                ],
                "signs": [
                  "capricorn",
                  "aries"
                ],
                "lunarPhases": [
                  "Waning Gibbous"
                ]
              },
              "nutritionPerServing": {
                "calories": 750,
                "proteinG": 48,
                "carbsG": 2,
                "fatG": 62,
                "fiberG": 0,
                "sodiumMg": 850,
                "sugarG": 1,
                "vitamins": [
                  "Thiamin",
                  "Zinc"
                ],
                "minerals": [
                  "Iron",
                  "Selenium"
                ]
              },

              alchemicalProperties: {"Spirit":0.55,"Essence":0.85,"Matter":1.1,"Substance":1.05},
              thermodynamicProperties: {"heat":0.0357,"entropy":0.2508,"reactivity":0.8955,"gregsEnergy":-0.1889,"kalchm":0.5363,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Chiles Rellenos",
              "description": "A structural feat of egg aeration. Large poblano peppers are roasted, stuffed with a savory pork picadillo, and encased in a massive, puffy cloud of whipped egg whites, fried to a golden finish and served in a light tomato broth.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 60,
                "cookTimeMinutes": 20,
                "baseServingSize": 4,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 4,
                  "unit": "whole",
                  "name": "Poblano peppers",
                  "notes": "Roasted and peeled."
                },
                {
                  "amount": 4,
                  "unit": "large",
                  "name": "Egg whites",
                  "notes": "Whipped to stiff peaks."
                }
              ],
              "instructions": [
                "Step 1: Roast and peel poblanos; stuff with cheese or meat.",
                "Step 2: Whip egg whites until stiff; fold in yolks gently.",
                "Step 3: Dredge peppers in flour, then submerge in egg cloud.",
                "Step 4: Fry in hot oil until the egg structure is set and golden.",
                "Step 5: Serve in a pool of hot, thin tomato caldillo."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "roasting",
                  "whipping",
                  "frying"
                ]
              },
              "elementalProperties": {
                "Fire": 0.35,
                "Water": 0.2,
                "Earth": 0.25,
                "Air": 0.2
              },
              "astrologicalAffinities": {
                "planets": [
                  "Sun",
                  "Mercury"
                ],
                "signs": [
                  "leo",
                  "gemini"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 480,
                "proteinG": 22,
                "carbsG": 18,
                "fatG": 34,
                "fiberG": 4,
                "sodiumMg": 750,
                "sugarG": 6,
                "vitamins": [
                  "Vitamin C",
                  "Vitamin A"
                ],
                "minerals": [
                  "Calcium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.57,"Essence":0.97,"Matter":0.7,"Substance":0.65},
              thermodynamicProperties: {"heat":0.0507,"entropy":0.2025,"reactivity":2.0951,"gregsEnergy":-0.3734,"kalchm":1.1969,"monica":0.772},
              "substitutions": []
            },
            {
              "name": "Authentic Sopa de Lima",
              "description": "The electric, aromatic chicken soup of the Yucatán. It relies on the distinct, bitter-sweet acidity of the Yucatecan lime (Lima Agria), balanced by fried tortilla strips and shredded chicken in a crystal-clear broth.",
              "details": {
                "cuisine": "Mexican (Yucatán)",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 45,
                "baseServingSize": 4,
                "spiceLevel": "Mild",
                "season": [
                  "summer",
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "whole",
                  "name": "Chicken",
                  "notes": "Poached for broth."
                },
                {
                  "amount": 4,
                  "unit": "whole",
                  "name": "Yucatecan Limes",
                  "notes": "Or Key Limes as substitute."
                }
              ],
              "instructions": [
                "Step 1: Prepare a clear chicken broth with charred onions.",
                "Step 2: Shred the chicken meat; set aside.",
                "Step 3: Fry corn tortilla strips until deeply crisp.",
                "Step 4: Add lime slices and juice to the hot broth (do not boil).",
                "Step 5: Assemble: chicken and broth topped with hot tortilla strips."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "soup"
                ],
                "cookingMethods": [
                  "simmering",
                  "frying"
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
                  "Neptune",
                  "Moon"
                ],
                "signs": [
                  "pisces",
                  "cancer"
                ],
                "lunarPhases": [
                  "New Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 350,
                "proteinG": 32,
                "carbsG": 25,
                "fatG": 14,
                "fiberG": 4,
                "sodiumMg": 850,
                "sugarG": 4,
                "vitamins": [
                  "Vitamin C",
                  "Vitamin B12"
                ],
                "minerals": [
                  "Potassium",
                  "Phosphorus"
                ]
              },

              alchemicalProperties: {"Spirit":0.83,"Essence":1.17,"Matter":0.78,"Substance":0.8},
              thermodynamicProperties: {"heat":0.0549,"entropy":0.1867,"reactivity":3.573,"gregsEnergy":-0.6124,"kalchm":1.4938,"monica":0.4188},
              "substitutions": []
            },
            {
              "name": "Authentic Churros",
              "description": "A high-kinetic, extruded pastry. A dense, boiled dough (pâte à choux style) is forced through a star-shaped nozzle into smoking oil, creating massive surface area for a shatteringly crisp exterior and a soft, steamy interior.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 10,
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
                  "name": "All-purpose flour",
                  "notes": "Boiled dough."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "Cinnamon sugar",
                  "notes": "For coating."
                }
              ],
              "instructions": [
                "Step 1: Boil water, butter, and salt; stir in flour to form a ball.",
                "Step 2: Transfer dough to a pastry bag with a star tip.",
                "Step 3: Extrude directly into 375°F oil in 6-inch lengths.",
                "Step 4: Fry until golden brown and rigid.",
                "Step 5: Toss immediately in cinnamon sugar while hot."
              ],
              "classifications": {
                "mealType": [
                  "snack",
                  "dessert"
                ],
                "cookingMethods": [
                  "boiling",
                  "frying"
                ]
              },
              "elementalProperties": {
                "Fire": 0.4,
                "Water": 0.05,
                "Earth": 0.35,
                "Air": 0.2
              },
              "astrologicalAffinities": {
                "planets": [
                  "Sun",
                  "Venus"
                ],
                "signs": [
                  "leo",
                  "taurus"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 380,
                "proteinG": 4,
                "carbsG": 48,
                "fatG": 18,
                "fiberG": 2,
                "sodiumMg": 350,
                "sugarG": 22,
                "vitamins": [
                  "Iron"
                ],
                "minerals": [
                  "Manganese"
                ]
              },

              alchemicalProperties: {"Spirit":0.7,"Essence":0.7,"Matter":0.7,"Substance":0.7},
              thermodynamicProperties: {"heat":0.0892,"entropy":0.3642,"reactivity":1.517,"gregsEnergy":-0.4633,"kalchm":1.0,"monica":0.4188},
              "substitutions": []
            },
            {
              "id": "mexican-dinner-all-sizzling-chicken-fajitas",
              "name": "Sizzling Chicken Fajitas",
              "description": "Smoky lime-cumin-chili marinated chicken seared hard over roaring cast-iron heat alongside blistered red and green bell peppers and sweet charred onions, served with warm tortillas and fresh cilantro.",
              "details": {
                "cuisine": "Mexican",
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
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "chicken breast",
                  "notes": "Sliced into even 1/2-inch strips."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "red bell pepper",
                  "notes": "Thinly sliced into strips."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "green bell pepper",
                  "notes": "Thinly sliced into strips."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Sliced into thick petals."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh lime juice for marinade and finishing."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Divided between marinade and sizzling skillet."
                },
                {
                  "amount": 3,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Warm earthy base."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Signature Tex-Mex fragrance."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "smoked paprika",
                  "notes": "Deep charred grill note."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Mexican oregano preferred."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "flour tortillas",
                  "notes": "8 warm flour tortillas (or corn tortillas)."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh leaves for topping."
                }
              ],
              "instructions": [
                "Step 1: Marinate chicken. Whisk 2 tbsp olive oil, 2 tbsp lime juice, garlic, chili powder, cumin, smoked paprika, oregano, salt, and black pepper. Toss chicken strips well and marinate 20 minutes.",
                "Step 2: Sear chicken hot. Heat remaining 1 tbsp oil in a wide cast-iron skillet over high heat until smoking. Spread chicken in a single layer; sear 2 to 3 minutes undisturbed for char, then toss 2 minutes until cooked through (165°F/74°C). Transfer out.",
                "Step 3: Blister peppers and onions. Add bell peppers and onion to the blazing hot skillet. Sear undisturbed 2 minutes, then toss 3 minutes until edges char and vegetables stay crisp-tender.",
                "Step 4: Warm tortillas on a dry comal or wrapped in foil in a low oven.",
                "Step 5: Return chicken to the skillet, splash with remaining lime juice and cilantro, and serve sizzling hot with warm tortillas and toppings."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "marinating",
                  "searing",
                  "stir-frying"
                ]
              },
              "allergens": [
                "wheat"
              ],
              "elementalProperties": {
                "Fire": 0.3154,
                "Water": 0.2154,
                "Earth": 0.2523,
                "Air": 0.2169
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
                "calories": 593,
                "proteinG": 57,
                "carbsG": 45,
                "fatG": 21,
                "fiberG": 7
              },
              "alchemicalProperties": {
                "Spirit": 4.88,
                "Essence": 5.51,
                "Matter": 4.72,
                "Substance": 4.29
              },
              "thermodynamicProperties": {
                "heat": 0.1034,
                "entropy": 0.3702,
                "reactivity": 2.9434,
                "gregsEnergy": -0.9862,
                "kalchm": 35.3986,
                "monica": 0.0939
              },
              "substitutions": [
                {
                  "originalIngredient": "chicken breast",
                  "substituteOptions": [
                    "beef flank steak",
                    "shrimp"
                  ]
                },
                {
                  "originalIngredient": "flatbread",
                  "substituteOptions": [
                    "corn tortillas"
                  ]
                }
              ]
            },
            {
              "id": "mexican-dinner-all-red-chile-beef-enchiladas",
              "name": "Red Chile Beef Enchiladas",
              "description": "Corn tortillas dipped into velvety homemade chili-cumin-tomato red enchilada sauce, rolled tight around spiced ground beef and cheese, then baked bubbling beneath melted cheddar and fresh cilantro.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 30,
                "baseServingSize": 6,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "ground beef",
                  "notes": "85/15 chuck."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "12 standard 6-inch tortillas, warmed briefly so they roll cleanly."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "enchilada sauce",
                  "notes": "Rich red chile enchilada sauce, warmed before dipping tortillas."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "beef broth",
                  "notes": "Thins sauce to silky pouring consistency."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "chili powder",
                  "notes": "Classic warm red chile flavor."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Aromatic depth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Mexican oregano."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Diced, divided between filling and garnish."
                },
                {
                  "amount": 3,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Freshly grated, divided inside and bubbling on top."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For sauce and beef."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Simmer red enchilada sauce. Warm 1 tbsp oil in a saucepan, toast chili powder, half the cumin, oregano, and 1 clove garlic 30 seconds. Whisk in tomato sauce and beef broth; simmer 10 minutes until glossy.",
                "Step 2: Cook beef filling. Heat remaining oil in a skillet over medium-high heat. Brown ground beef with most of the diced onion 7 minutes. Stir in remaining garlic, cumin, salt, and 1/3 cup red sauce.",
                "Step 3: Preheat oven to 375°F (190°C) and coat the bottom of a 9x13-inch baking dish with 1/2 cup enchilada sauce.",
                "Step 4: Dip and roll. Soften corn tortillas briefly in warm sauce, spoon generous beef filling and a pinch of cheese down the center, roll snugly, and arrange seam-side down in the dish.",
                "Step 5: Bake until bubbling. Pour remaining red sauce over all rolled tortillas, scatter remaining cheddar across top, and bake 20 minutes until deeply bubbling and browned. Rest 5 minutes and top with cilantro and remaining onion."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course",
                  "casserole"
                ],
                "cookingMethods": [
                  "simmering",
                  "sautéing",
                  "baking"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.35,
                "Water": 0.1792,
                "Earth": 0.2942,
                "Air": 0.1767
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
                "calories": 704,
                "proteinG": 46,
                "carbsG": 42,
                "fatG": 39,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 4.23,
                "Essence": 4.4,
                "Matter": 5.02,
                "Substance": 4.75
              },
              "thermodynamicProperties": {
                "heat": 0.082,
                "entropy": 0.4149,
                "reactivity": 2.1246,
                "gregsEnergy": -0.7995,
                "kalchm": 0.0561,
                "monica": -0.1306
              },
              "substitutions": [
                {
                  "originalIngredient": "ground beef",
                  "substituteOptions": [
                    "shredded chicken",
                    "black beans"
                  ]
                },
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "oaxaca cheese",
                    "monterey jack"
                  ]
                }
              ]
            },
            {
              "id": "mexican-dinner-all-carne-asada-tacos",
              "name": "Carne Asada Tacos",
              "description": "Citrus-marinated skirt/flank steak seared smoky and blistered over high heat, chopped finely and piled into charred warm corn tortillas with crisp diced white onion, cilantro, avocado, and lime.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 30,
                "cookTimeMinutes": 10,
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
                  "name": "beef",
                  "notes": "Skirt steak or flank steak, patted dry."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "orange",
                  "notes": "Fresh orange juice (about 1/2 cup) tenderizes and caramelizes."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh lime juice plus wedges for serving."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Plus light brushing for skillet."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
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
                  "name": "chili powder",
                  "notes": "Balanced smoky edge."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Mexican oregano."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "12 small street-taco corn tortillas."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "white onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Sliced cleanly."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "For crusting the steak."
                }
              ],
              "instructions": [
                "Step 1: Whisk citrus marinade. Combine orange juice, 2 tbsp lime juice, olive oil, minced garlic, cumin, chili powder, oregano, and salt.",
                "Step 2: Marinate steak. Coat steak thoroughly and chill 30 minutes to 4 hours (avoid overnight so citrus never turns meat mushy).",
                "Step 3: Sear smoky-charred. Pat steak surface dry, then sear on a blazing hot grill or cast-iron pan 3 to 4 minutes per side until dark crusted edges form and center reads 130°F (54°C) medium-rare.",
                "Step 4: Rest 8 minutes so juices settle, then slice thinly against the grain and chop into tender street-taco dice.",
                "Step 5: Char corn tortillas briefly on a dry griddle. Fill with warm carne asada, diced white onion, cilantro, avocado slices, and fresh lime wedges."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "main course"
                ],
                "cookingMethods": [
                  "marinating",
                  "grilling",
                  "searing"
                ]
              },
              "allergens": [],
              "elementalProperties": {
                "Fire": 0.3269,
                "Water": 0.2077,
                "Earth": 0.2715,
                "Air": 0.1939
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
                "calories": 850,
                "proteinG": 54,
                "carbsG": 57,
                "fatG": 45,
                "fiberG": 7
              },
              "alchemicalProperties": {
                "Spirit": 4.67,
                "Essence": 5.05,
                "Matter": 5.27,
                "Substance": 4.9
              },
              "thermodynamicProperties": {
                "heat": 0.0868,
                "entropy": 0.3941,
                "reactivity": 2.3287,
                "gregsEnergy": -0.831,
                "kalchm": 0.31,
                "monica": -0.3047
              },
              "substitutions": [
                {
                  "originalIngredient": "beef",
                  "substituteOptions": [
                    "sirloin steak",
                    "portobello mushrooms"
                  ]
                }
              ]
            },
            {
              "id": "mexican-dinner-all-pork-carnitas-tacos",
              "name": "Pork Carnitas Tacos",
              "description": "Crispy-edged, juicy Michoacán-style slow-braised pork shoulder infused with fresh orange, lime, garlic, oregano, and cumin, broiled golden and piled into warm corn tortillas with white onion, cilantro, and salsa verde.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 180,
                "baseServingSize": 6,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2.5,
                  "unit": "lbs",
                  "name": "pork",
                  "notes": "Boneless pork shoulder cut into 2-inch cubes."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "orange",
                  "notes": "Juice of 1 large orange (about 3/4 cup) plus peel strips for braising."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh lime juice, divided between braise and serving."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Quartered for the braising pot."
                },
                {
                  "amount": 5,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Smashed."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Earthy warmth."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Mexican oregano preferred."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "chicken broth",
                  "notes": "Helps braise the pork gently."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Or traditional pork lard for crisping."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "12 small street-taco corn tortillas."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "white onion",
                  "notes": "Finely diced for garnish."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh chopped garnish."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "salsa verde",
                  "notes": "Bright roasted tomatillo salsa."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Even seasoning."
                }
              ],
              "instructions": [
                "Step 1: Season and braise. Toss pork cubes with salt, cumin, oregano, and olive oil in a Dutch oven. Add quartered onion, smashed garlic, orange juice, half the lime juice, and chicken broth.",
                "Step 2: Slow-cook tender. Cover tightly and simmer over low heat (or 300°F/150°C oven) for 2.5 hours until pork pulls apart effortlessly with forks.",
                "Step 3: Reduce juices. Uncover, lift pork into a bowl, shred into generous chunks, and simmer braising liquid 10 minutes until syrupy.",
                "Step 4: Broil crisp edges. Spread shredded pork on a foil-lined sheet pan, drizzle with reduced citrus juices, and broil 5 to 7 minutes until darkly golden and crackling crisp at the tips.",
                "Step 5: Assemble tacos. Char corn tortillas briefly on a dry griddle. Pile high with crispy carnitas, diced white onion, cilantro, salsa verde, and remaining fresh lime wedges."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "main course"
                ],
                "cookingMethods": [
                  "braising",
                  "slow-cooking",
                  "broiling"
                ]
              },
              "allergens": [],
              "elementalProperties": {
                "Fire": 0.2643,
                "Water": 0.2607,
                "Earth": 0.295,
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
                "calories": 744,
                "proteinG": 60,
                "carbsG": 46,
                "fatG": 35,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 4.97,
                "Essence": 5.63,
                "Matter": 5.99,
                "Substance": 5.46
              },
              "thermodynamicProperties": {
                "heat": 0.078,
                "entropy": 0.3684,
                "reactivity": 2.1868,
                "gregsEnergy": -0.7276,
                "kalchm": 0.101,
                "monica": -0.1451
              },
              "substitutions": [
                {
                  "originalIngredient": "olive oil",
                  "substituteOptions": [
                    "pork lard"
                  ]
                },
                {
                  "originalIngredient": "salsa verde",
                  "substituteOptions": [
                    "pico de gallo",
                    "pickled red onions"
                  ]
                }
              ]
            },
            {
              "id": "mexican-dinner-all-baja-fish-tacos",
              "name": "Baja Fish Tacos",
              "description": "Ensenada coastal classic featuring crisp golden battered white cod tucked into warm corn tortillas beneath crunchy lime-dressed cabbage slaw, cool crema, fresh cilantro, and sliced avocado.",
              "details": {
                "cuisine": "Mexican",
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
                  "name": "cod",
                  "notes": "Firm white fish cut into 1-inch wide strips and patted dry."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "Batter base."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cornstarch",
                  "notes": "Adds light shattering crunch."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "baking powder",
                  "notes": "Puffs the golden coating."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "lager beer",
                  "notes": "Ice-cold pale lager beer for crisp, airy batter lift."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Seasons batter."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "cabbage",
                  "notes": "Thinly shredded green cabbage for crunch."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "sour cream",
                  "notes": "Stirred with lime juice for quick crema."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Rounds out the taco crema."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Divided between crema, slaw, and serving."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "corn tortillas",
                  "notes": "8 warm corn tortillas."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Thinly sliced."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Fresh leaves."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "vegetable oil",
                  "notes": "For shallow-frying fish."
                }
              ],
              "instructions": [
                "Step 1: Make lime crema and slaw. Whisk sour cream, mayonnaise, 1.5 tbsp lime juice, and a pinch of salt. Toss shredded cabbage with remaining lime juice and half the cilantro.",
                "Step 2: Whisk cold batter. Combine flour, cornstarch, baking powder, chili powder, and 1/2 tsp salt. Stir in ice-cold lager beer just before frying until barely smooth.",
                "Step 3: Fry fish strips crisp. Heat oil to 360°F (182°C). Dip seasoned cod strips into batter and fry in batches 3 to 4 minutes until puffed, deeply golden, and flaky inside (145°F/63°C). Drain on a rack.",
                "Step 4: Warm corn tortillas cleanly on a hot dry skillet.",
                "Step 5: Assemble tacos with crunchy lime cabbage, golden fish, avocado slices, a drizzle of crema, and fresh cilantro leaves. Serve immediately with extra lime."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "seafood"
                ],
                "cookingMethods": [
                  "deep-frying"
                ]
              },
              "allergens": [
                "fish",
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.1907,
                "Water": 0.3079,
                "Earth": 0.2736,
                "Air": 0.2279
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
                "calories": 747,
                "proteinG": 37,
                "carbsG": 77,
                "fatG": 32,
                "fiberG": 9
              },
              "alchemicalProperties": {
                "Spirit": 3.83,
                "Essence": 4.41,
                "Matter": 4.26,
                "Substance": 4.22
              },
              "thermodynamicProperties": {
                "heat": 0.0784,
                "entropy": 0.3805,
                "reactivity": 2.5353,
                "gregsEnergy": -0.8863,
                "kalchm": 0.5695,
                "monica": -0.621
              },
              "substitutions": [
                {
                  "originalIngredient": "cod",
                  "substituteOptions": [
                    "mahi mahi",
                    "halibut",
                    "tilapia"
                  ]
                },
                {
                  "originalIngredient": "lager beer",
                  "substituteOptions": [
                    "ice-cold sparkling water"
                  ]
                }
              ]
            },
            {
              "id": "mexican-dinner-all-chicken-burrito",
              "name": "Chicken Burrito",
              "description": "Hearty Mission-style griddled tortilla packed with smoky lime-cumin chicken, fluffy seasoned jasmine rice, black beans, sweet corn, melted cheddar-Oaxaca cheese, avocado, and salsa verde.",
              "details": {
                "cuisine": "Mexican",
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
                  "amount": 1.25,
                  "unit": "lbs",
                  "name": "chicken",
                  "notes": "Boneless skinless chicken thighs, diced into bite-sized pieces."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "flour tortillas",
                  "notes": "4 extra-large 12-inch flour burrito tortillas."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "jasmine rice",
                  "notes": "Cooked warm and tossed with lime juice and cilantro."
                },
                {
                  "amount": 1.25,
                  "unit": "cups",
                  "name": "black beans",
                  "notes": "Warm, drained, and seasoned with cumin."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "sweet corn",
                  "notes": "Warm kernels."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Freshly grated."
                },
                {
                  "amount": 5,
                  "unit": "oz",
                  "name": "avocado",
                  "notes": "Sliced or mashed with lime."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "salsa verde",
                  "notes": "Tangy tomatillo salsa."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "sour cream",
                  "notes": "Creamy cool contrast."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cilantro",
                  "notes": "Chopped fresh leaves."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "lime",
                  "notes": "Fresh juice."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "chili powder",
                  "notes": "Seasons chicken."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Warm seasoning."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For searing chicken."
                }
              ],
              "instructions": [
                "Step 1: Cook spiced chicken. Toss diced chicken with chili powder, 1 tsp cumin, salt, and half the lime juice. Sear in olive oil over medium-high heat 6 to 7 minutes until browned and cooked through (165°F/74°C).",
                "Step 2: Season rice and beans. Fold remaining lime juice and half the cilantro into warm rice. Warm black beans with remaining cumin and corn.",
                "Step 3: Soften tortillas briefly on a warm skillet so they roll tightly without splitting.",
                "Step 4: Build burritos. Layer cheese, cilantro-lime rice, seasoned black beans, corn, smoky chicken, avocado, sour cream, and salsa verde across the lower center.",
                "Step 5: Fold sides inward, roll tightly away from you, and sear seam-side down in a hot dry skillet 60 seconds per side until crisp and golden. Cut diagonally and serve hot."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "main course"
                ],
                "cookingMethods": [
                  "sautéing",
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2214,
                "Water": 0.2607,
                "Earth": 0.3164,
                "Air": 0.2014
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
                "calories": 1294,
                "proteinG": 77,
                "carbsG": 163,
                "fatG": 39,
                "fiberG": 15
              },
              "alchemicalProperties": {
                "Spirit": 3.7,
                "Essence": 5.12,
                "Matter": 6.01,
                "Substance": 5.62
              },
              "thermodynamicProperties": {
                "heat": 0.0447,
                "entropy": 0.331,
                "reactivity": 1.7901,
                "gregsEnergy": -0.5478,
                "kalchm": 0.0007,
                "monica": -0.042
              },
              "substitutions": [
                {
                  "originalIngredient": "chicken",
                  "substituteOptions": [
                    "carne asada",
                    "pork carnitas"
                  ]
                },
                {
                  "originalIngredient": "black beans",
                  "substituteOptions": [
                    "pinto beans"
                  ]
                }
              ]
            }
        ],
      winter: [
        {
          name: "Cochinita Pibil",
          description: "The primal, slow-roasted masterpiece of the Yucatán. Pork shoulder marinated in highly acidic sour orange juice and earthy achiote paste, wrapped tightly in banana leaves, and cooked until it structurally collapses into brilliant red, hyper-tender shreds.",
          details: {"cuisine":"Mexican","prepTimeMinutes":30,"cookTimeMinutes":240,"baseServingSize":6,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":3,"unit":"lbs","name":"Pork shoulder","notes":"Cut into massive chunks."},{"amount":100,"unit":"g","name":"Achiote paste","notes":"Annatto seed paste; provides the deep red color."},{"amount":1,"unit":"cup","name":"Sour orange juice","notes":"Or a mix of orange, lime, and grapefruit juice."},{"amount":1,"unit":"tsp","name":"Allspice, clove, cumin","notes":"Ground."},{"amount":1,"unit":"package","name":"Banana leaves","notes":"Passed over an open flame to become pliable."},{"amount":1,"unit":"cup","name":"Pickled red onions","notes":"Thinly sliced, cured in lime juice and habanero."}],
          instructions: ["Step 1: The Blood Red Marinade. Dissolve the dense achiote paste in the sour orange juice. Add the ground spices, garlic, and a heavy dose of salt. Massage this vibrant red liquid aggressively into the pork chunks. Marinate overnight.","Step 2: The Leaf Matrix. Line a heavy roasting pan or Dutch oven completely with the softened banana leaves, leaving plenty of overhang to fold over the top.","Step 3: The Burial. Place the marinated pork and all the liquid into the banana leaf-lined pot. Fold the leaves over the top to completely seal the meat, trapping all moisture and infusing the pork with the tea-like aroma of the leaves.","Step 4: The Slow Fire. Cover tightly with a lid or foil. Bake at 325°F (165°C) for 3.5 to 4 hours. The connective tissues must completely dissolve.","Step 5: The Pull. Open the leaves. The pork should be fiercely red and fall apart at the touch. Shred it directly in its own juices. Serve immediately on tortillas, topped exclusively with the sharp, fiery pickled red onions."],
          classifications: {"mealType":["dinner","lunch"],"cookingMethods":["marinating","slow-roasting"]},
          elementalProperties: {"Fire":0.35,"Water":0.2,"Earth":0.4,"Air":0.05},
          astrologicalAffinities: {"planets":["Pluto","Sun"],"signs":["scorpio","leo"],"lunarPhases":["Waning Gibbous"]},

          alchemicalProperties: {"Spirit":2.63,"Essence":2.88,"Matter":2.82,"Substance":2.5},
          thermodynamicProperties: {"heat":0.0899,"entropy":0.3349,"reactivity":2.0858,"gregsEnergy":-0.6086,"kalchm":1.4554,"monica":0.2511},
          substitutions: [{"originalIngredient":"Pork shoulder","substituteOptions":["Chicken (Pollo Pibil)","Jackfruit"]}],
            nutritionPerServing: {"calories":163,"proteinG":13,"carbsG":15,"fatG":6,"fiberG":3,"sodiumMg":26,"sugarG":9,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C","Folate","Vitamin A"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Calcium","Magnesium","Manganese"]}
        },
        {
          name: "Mole Negro",
          description: "The most profound and complex sauce in Mexican cuisine, originating from Oaxaca. Mole Negro is built on a foundation of charred chilhuacle negro, mulato, and pasilla chilies that are blackened until nearly carbonized, lending the sauce its characteristic inky darkness. This deliberate charring creates bitter polycyclic compounds that marry with roasted chocolate, plantain, and over twenty spices into a sauce of extraordinary depth and geological complexity.",
          details: {"cuisine":"Mexican","prepTimeMinutes":90,"cookTimeMinutes":240,"baseServingSize":8,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":6,"unit":"whole","name":"Chilhuacle negro chilies","notes":"Stemmed, seeded, veins removed."},{"amount":4,"unit":"whole","name":"Mulato chilies","notes":"Stemmed and seeded."},{"amount":3,"unit":"whole","name":"Pasilla chilies","notes":"Stemmed and seeded."},{"amount":1,"unit":"tablet","name":"Mexican chocolate","notes":"Such as Abuelita or Ibarra brand."},{"amount":0.5,"unit":"ripe","name":"Plantain","notes":"Fried until deeply golden."},{"amount":0.25,"unit":"cup","name":"Mixed nuts and seeds","notes":"Almonds, sesame seeds, pepitas - toasted."},{"amount":1,"unit":"whole","name":"Charred white onion half","notes":"Blackened directly on flame."},{"amount":4,"unit":"cloves","name":"Garlic","notes":"Charred in skin."},{"amount":1,"unit":"whole","name":"Chicken","notes":"Cut into pieces for serving."},{"amount":8,"unit":"cups","name":"Chicken broth","notes":"Rich, homemade preferred."}],
          instructions: ["Step 1: Char the chilies directly over an open flame until the skins are blackened and nearly completely carbonized - this controlled burning is intentional and defines Mole Negro from all other moles. Soak in hot water for 30 minutes, then drain, reserving liquid.","Step 2: Toast all nuts, seeds, and whole spices (cinnamon stick, cumin, black pepper, cloves, thyme) individually in a dry comal until fragrant. Set aside.","Step 3: Char the onion half and garlic directly on the comal until blackened on all sides. Fry the plantain in oil until deeply golden. Fry a stale tortilla until dark.","Step 4: Blend the rehydrated blackened chilies, charred vegetables, fried plantain, toasted nuts and spices, and fried tortilla with enough chicken broth to form an extremely thick, almost black paste.","Step 5: Heat lard or oil in a heavy cazuela until smoking. Add the mole paste all at once - it will spit and roar. Fry the paste, stirring constantly, for 20 minutes until it darkens further and releases its oils.","Step 6: Gradually whisk in remaining chicken broth. Add the broken chocolate. Simmer over lowest heat for 2 to 3 hours, stirring frequently, until the mole is glossy, thick, and perfectly unified. Serve over braised chicken pieces."],
          classifications: {"mealType":["dinner","celebration"],"cookingMethods":["charring","toasting","blending","stewing"]},
          elementalProperties: {"Fire":0.35,"Water":0.2,"Earth":0.35,"Air":0.1},
          astrologicalAffinities: {"planets":["Pluto","Saturn","Mars"],"signs":["scorpio","capricorn","aries"],"lunarPhases":["New Moon"]},

          alchemicalProperties: {"Spirit":3.5,"Essence":4.1,"Matter":4.67,"Substance":4.5},
          thermodynamicProperties: {"heat":0.0639,"entropy":0.3757,"reactivity":1.9636,"gregsEnergy":-0.6738,"kalchm":0.0225,"monica":1.0328},
          substitutions: [{"originalIngredient":"Chicken","substituteOptions":["Turkey","Duck"]},{"originalIngredient":"Mexican chocolate","substituteOptions":["Dark chocolate plus cinnamon"]}],
            nutritionPerServing: {"calories":211,"proteinG":35,"carbsG":6,"fatG":4,"fiberG":1,"sodiumMg":85,"sugarG":3,"vitamins":["Vitamin C","Vitamin B6","Vitamin A","Folate","Niacin","Vitamin B12"],"minerals":["Potassium","Magnesium","Manganese","Selenium","Phosphorus","Zinc"]}
        },
        {
          name: "Birria de Res",
          description: "Originally from Jalisco, Birria de Res is a deeply aromatic beef stew of extraordinary complexity, built on a foundation of dried ancho, guajillo, and pasilla chilies rehydrated and blended with roasted tomatoes, charred onion, vinegar, and an intricate spice blend including cinnamon, cloves, cumin, and thyme. The beef is marinated overnight and then slow-braised until it falls apart into rich, chile-soaked shreds, served in its own consomme broth.",
          details: {"cuisine":"Mexican","prepTimeMinutes":60,"cookTimeMinutes":300,"baseServingSize":6,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":3,"unit":"lbs","name":"Beef chuck or short ribs","notes":"Bone-in preferred for richness."},{"amount":4,"unit":"whole","name":"Ancho chilies","notes":"Stemmed, seeded, toasted and rehydrated."},{"amount":3,"unit":"whole","name":"Guajillo chilies","notes":"Stemmed, seeded, toasted and rehydrated."},{"amount":2,"unit":"whole","name":"Pasilla chilies","notes":"Stemmed, seeded, toasted and rehydrated."},{"amount":3,"unit":"whole","name":"Roma tomatoes","notes":"Roasted on comal until charred."},{"amount":1,"unit":"whole","name":"White onion","notes":"Halved and charred."},{"amount":6,"unit":"cloves","name":"Garlic","notes":"Charred in skin."},{"amount":1,"unit":"tbsp","name":"Apple cider vinegar","notes":"For the marinade."},{"amount":1,"unit":"tsp","name":"Ground cinnamon","notes":"Mexican Ceylon cinnamon."},{"amount":8,"unit":"cups","name":"Beef broth","notes":"For braising."}],
          instructions: ["Step 1: Toast the dried chilies in a dry comal over medium heat for about 30 seconds per side until they blister and become fragrant. Immediately transfer to a bowl and cover with boiling water. Soak for 25 minutes.","Step 2: Char the tomatoes, onion halves, and unpeeled garlic directly on the comal until blackened on all sides.","Step 3: Blend the soaked chilies (drained), charred vegetables (peeled garlic), vinegar, cinnamon, cumin, cloves, black pepper, thyme, and oregano with 1 cup of broth until completely smooth. Strain through a fine-mesh sieve.","Step 4: Season the beef generously with salt and coat with half of the chile marinade. Refrigerate for at least 4 hours or overnight.","Step 5: In a large heavy pot or Dutch oven, sear the marinated beef in hot oil on all sides until deeply browned. Add the remaining chile sauce and enough beef broth to cover the meat completely.","Step 6: Bring to a boil, skim the foam, reduce heat, cover tightly and braise for 3 to 4 hours until the beef is completely tender and falling from the bone. Shred the beef and serve in warm bowls with the consomme broth, garnished with white onion, cilantro, and lime."],
          classifications: {"mealType":["dinner","lunch","celebration"],"cookingMethods":["braising","slow-cooking","searing"]},
          elementalProperties: {"Fire":0.3,"Water":0.35,"Earth":0.25,"Air":0.1},
          astrologicalAffinities: {"planets":["Mars","Saturn","Jupiter"],"signs":["aries","capricorn","sagittarius"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":3.55,"Essence":4.65,"Matter":4.85,"Substance":4.5},
          thermodynamicProperties: {"heat":0.0587,"entropy":0.323,"reactivity":2.1029,"gregsEnergy":-0.6206,"kalchm":0.0619,"monica":0.5308},
          substitutions: [{"originalIngredient":"Beef chuck","substituteOptions":["Lamb shoulder","Goat meat"]},{"originalIngredient":"Ancho chilies","substituteOptions":["Poblano dried","Dried New Mexico chilies"]}],
            nutritionPerServing: {"calories":424,"proteinG":42,"carbsG":8,"fatG":24,"fiberG":1,"sodiumMg":116,"sugarG":5,"vitamins":["Vitamin B12","Vitamin B6","Niacin","Riboflavin","Thiamin","Vitamin C","Vitamin K","Vitamin A","Folate"],"minerals":["Zinc","Iron","Phosphorus","Selenium","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Pozole Rojo",
          description: "One of the most ancient dishes in the Mexican culinary canon, Pozole Rojo is a ceremonial hominy soup that dates to pre-Columbian times when it held profound ritual significance. Giant bloomed hominy kernels (maize nixtamalized to become cacahuazintle corn) float in a brick-red broth built from ancho and guajillo chilies, simmered with pork shoulder and head until the collagen renders into a silky, deeply savory mineral broth.",
          details: {"cuisine":"Mexican","prepTimeMinutes":45,"cookTimeMinutes":180,"baseServingSize":8,"spiceLevel":"Medium","season":["all"]},
          ingredients: [{"amount":2,"unit":"lbs","name":"Pork shoulder","notes":"Cut into large chunks."},{"amount":1,"unit":"lb","name":"Pork trotters or neck bones","notes":"For collagen richness in broth."},{"amount":2,"unit":"cans","name":"Hominy","notes":"29 oz cans, drained and rinsed. Or use dried prepared hominy."},{"amount":5,"unit":"whole","name":"Ancho chilies","notes":"Stemmed, seeded, toasted and soaked."},{"amount":3,"unit":"whole","name":"Guajillo chilies","notes":"Stemmed, seeded, toasted and soaked."},{"amount":1,"unit":"whole","name":"White onion","notes":"Quartered."},{"amount":6,"unit":"cloves","name":"Garlic","notes":"Whole."},{"amount":1,"unit":"tsp","name":"Mexican oregano","notes":"Dried, crumbled."},{"amount":8,"unit":"cups","name":"Water or pork broth","notes":"For cooking."}],
          instructions: ["Step 1: Place pork shoulder and trotters in a large stockpot with the quartered onion, garlic cloves, and salt. Cover with water and bring to a boil. Skim the foam thoroughly for the first 20 minutes, then reduce heat and simmer for 90 minutes until the pork is very tender.","Step 2: While the pork cooks, toast the ancho and guajillo chilies briefly on a dry comal, then soak in boiling water for 25 minutes until completely softened.","Step 3: Blend the soaked chilies with 2 cups of the pork cooking broth, the soaked garlic (removed from the pot), and Mexican oregano until completely smooth. Strain through a fine-mesh sieve, pressing firmly.","Step 4: Remove the cooked pork from the broth. Discard the trotters after straining all gelatin from the broth. Shred the pork shoulder into large pieces.","Step 5: Pour the chile sauce into the broth through the sieve. Add the drained hominy. Simmer together for 30 minutes until the hominy has absorbed the chile broth.","Step 6: Return the shredded pork to the pot. Adjust seasoning. Serve in deep bowls with tostadas on the side and a garnish station of shredded cabbage, sliced radishes, dried oregano, lime wedges, and diced white onion."],
          classifications: {"mealType":["dinner","lunch","celebration"],"cookingMethods":["simmering","slow-cooking","blending"]},
          elementalProperties: {"Fire":0.3,"Water":0.35,"Earth":0.3,"Air":0.05},
          astrologicalAffinities: {"planets":["Saturn","Moon","Jupiter"],"signs":["capricorn","cancer","sagittarius"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.56,"Essence":3.86,"Matter":4.01,"Substance":3.69},
          thermodynamicProperties: {"heat":0.0849,"entropy":0.3634,"reactivity":2.2289,"gregsEnergy":-0.7252,"kalchm":0.5205,"monica":0.1388},
          substitutions: [{"originalIngredient":"Pork shoulder","substituteOptions":["Chicken thighs","Beef chuck"]},{"originalIngredient":"Hominy","substituteOptions":["Canned white corn (texture differs)"]}],
            nutritionPerServing: {"calories":299,"proteinG":32,"carbsG":4,"fatG":17,"fiberG":0,"sodiumMg":68,"sugarG":2,"vitamins":["Thiamin","Vitamin B6","Niacin","Vitamin B12","Riboflavin","Vitamin C","Folate"],"minerals":["Selenium","Zinc","Phosphorus","Iron","Potassium","Manganese"]}
        },
        {
          name: "Chiles Rellenos",
          description: "Whole poblano peppers are charred directly over an open flame until the skins blister and blacken, then peeled to reveal the sweet, smoky flesh beneath. Each pepper is stuffed with either picadillo (spiced ground meat with raisins and olives) or Oaxacan cheese, then dipped in a billowing egg white batter and fried until golden and puffed - creating a dramatic textural contrast between the crispy egg exterior, the soft smoky chile wall, and the molten interior.",
          details: {"cuisine":"Mexican","prepTimeMinutes":45,"cookTimeMinutes":30,"baseServingSize":4,"spiceLevel":"Mild","season":["summer","autumn"]},
          ingredients: [{"amount":8,"unit":"whole","name":"Poblano peppers","notes":"Large, firm, and unblemished."},{"amount":0.5,"unit":"lb","name":"Oaxacan string cheese or Monterey Jack","notes":"Torn into strips for filling."},{"amount":3,"unit":"large","name":"Eggs","notes":"Separated, whites beaten to stiff peaks."},{"amount":3,"unit":"tbsp","name":"All-purpose flour","notes":"For dredging the peppers."},{"amount":1,"unit":"cup","name":"Vegetable oil","notes":"For frying."},{"amount":3,"unit":"whole","name":"Roma tomatoes","notes":"For the salsa ranchera sauce."},{"amount":0.5,"unit":"whole","name":"White onion","notes":"For the sauce."},{"amount":2,"unit":"cloves","name":"Garlic","notes":"For the sauce."}],
          instructions: ["Step 1: Char the poblano peppers directly over a gas flame or under a broiler, turning with tongs, until the skin is completely blackened on all sides. Place in a plastic bag for 15 minutes to steam. Peel off all the charred skin under running water - do not rinse the pepper flesh.","Step 2: Make a careful slit along one side of each pepper, leaving the stem intact. Remove the seed pod and any remaining seeds with your fingers. Pat dry thoroughly.","Step 3: Stuff each pepper with strips of cheese, pressing gently to reshape the pepper around the filling. Secure with a toothpick if needed. Dredge lightly in flour, tapping off any excess.","Step 4: Beat the egg whites with a pinch of salt to stiff, glossy peaks. Beat the yolks briefly and fold gently into the whites to create a light batter.","Step 5: Dip each stuffed pepper into the egg batter, coating completely. Lower carefully into 350F oil and fry for 3 to 4 minutes per side until deeply golden and puffed.","Step 6: For the salsa ranchera, blend roasted tomatoes, onion, and garlic then fry in a little oil until thickened. Serve the chiles rellenos resting in a shallow pool of the warm tomato sauce."],
          classifications: {"mealType":["dinner","lunch"],"cookingMethods":["charring","frying","roasting"]},
          elementalProperties: {"Fire":0.35,"Water":0.2,"Earth":0.3,"Air":0.15},
          astrologicalAffinities: {"planets":["Mars","Sun","Venus"],"signs":["aries","leo","taurus"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":2.9,"Essence":3.55,"Matter":2.96,"Substance":2.78},
          thermodynamicProperties: {"heat":0.0864,"entropy":0.3314,"reactivity":2.7218,"gregsEnergy":-0.8155,"kalchm":4.6216,"monica":1.3128},
          substitutions: [{"originalIngredient":"Oaxacan cheese","substituteOptions":["Mozzarella","Monterey Jack","Chihuahua cheese"]},{"originalIngredient":"Poblano peppers","substituteOptions":["Anaheim peppers (milder)"]}],
            nutritionPerServing: {"calories":101,"proteinG":1,"carbsG":6,"fatG":8,"fiberG":1,"sodiumMg":6,"sugarG":4,"vitamins":["Vitamin C","Vitamin K","Vitamin A","Folate","Vitamin B6"],"minerals":["Potassium","Manganese","Selenium"]}
        },
        {
          name: "Enfrijoladas",
          description: "A humble but profoundly satisfying dish from the Mexican heartland, Enfrijoladas are corn tortillas dipped in a thick, velvety sauce made by blending refried black or pinto beans with chicken broth, garlic, and epazote into a smooth, deeply savory liquid. The tortillas are briefly fried, dipped in the warm bean sauce until completely saturated, folded into quarters, and topped with crumbled queso fresco, sliced onion, and Mexican crema.",
          details: {"cuisine":"Mexican","prepTimeMinutes":20,"cookTimeMinutes":25,"baseServingSize":4,"spiceLevel":"Mild","season":["all"]},
          ingredients: [{"amount":12,"unit":"whole","name":"Corn tortillas","notes":"Day-old tortillas work best."},{"amount":2,"unit":"cups","name":"Cooked black beans","notes":"With their cooking liquid."},{"amount":2,"unit":"cups","name":"Chicken or vegetable broth","notes":"For thinning the bean sauce."},{"amount":3,"unit":"cloves","name":"Garlic","notes":"Minced."},{"amount":3,"unit":"sprigs","name":"Fresh epazote","notes":"Or substitute Mexican oregano."},{"amount":0.5,"unit":"cup","name":"Queso fresco","notes":"Crumbled for topping."},{"amount":0.25,"unit":"cup","name":"Mexican crema","notes":"For drizzling."},{"amount":0.5,"unit":"whole","name":"White onion","notes":"Thinly sliced for garnish."},{"amount":2,"unit":"tbsp","name":"Vegetable oil","notes":"For frying tortillas and cooking sauce."}],
          instructions: ["Step 1: Blend the cooked black beans with their liquid, chicken broth, garlic, and epazote until completely smooth. The sauce should be about the consistency of a thin cream soup.","Step 2: Heat a tablespoon of oil in a saucepan over medium heat. Pour in the blended bean sauce - it will sizzle and foam. Cook, stirring, for 8 to 10 minutes until the sauce thickens slightly and the raw garlic flavor mellows. Season generously with salt.","Step 3: In a separate skillet, heat 1 cm of oil over medium-high heat. Quickly pass each corn tortilla through the hot oil for 15 seconds per side - just enough to soften and warm them without making them crispy.","Step 4: Working quickly while the tortillas are warm and pliable, dip each one into the warm bean sauce, coating both sides completely.","Step 5: Fold each sauced tortilla into quarters and arrange three per plate, overlapping slightly.","Step 6: Top generously with crumbled queso fresco, thin rings of raw white onion, a drizzle of Mexican crema, and a final spoonful of the warm bean sauce. Serve immediately."],
          classifications: {"mealType":["breakfast","lunch","dinner"],"cookingMethods":["frying","blending","simmering"]},
          elementalProperties: {"Fire":0.15,"Water":0.3,"Earth":0.45,"Air":0.1},
          astrologicalAffinities: {"planets":["Saturn","Moon","Venus"],"signs":["capricorn","cancer","taurus"],"lunarPhases":["Waning Crescent"]},

          alchemicalProperties: {"Spirit":2.8,"Essence":3.27,"Matter":4.02,"Substance":3.81},
          thermodynamicProperties: {"heat":0.0551,"entropy":0.3463,"reactivity":1.6602,"gregsEnergy":-0.5199,"kalchm":0.0196,"monica":0.5298},
          substitutions: [{"originalIngredient":"Black beans","substituteOptions":["Pinto beans","Bayo beans"]},{"originalIngredient":"Queso fresco","substituteOptions":["Cotija","Feta cheese"]}],
            nutritionPerServing: {"calories":13,"proteinG":0,"carbsG":3,"fatG":0,"fiberG":1,"sodiumMg":1,"sugarG":1,"vitamins":["Vitamin C","Vitamin B6","Folate"],"minerals":["Potassium","Manganese"]}
        },
        {
          name: "Agua de Horchata",
          description: "The quintessential Mexican agua fresca, Horchata is a milky, ice-cold beverage made from long-soaked raw rice blended with blanched almonds, Ceylon cinnamon, and vanilla, then strained through muslin into a sweet, refreshing liquid that is at once creamy, aromatic, and cooling. It is the perfect elemental counterbalance to the fiery heat of chiles, offering the sweet earthiness of rice and the floral warmth of cinnamon as counterweight.",
          details: {"cuisine":"Mexican","prepTimeMinutes":20,"cookTimeMinutes":0,"baseServingSize":8,"spiceLevel":"None","season":["summer","spring"]},
          ingredients: [{"amount":1,"unit":"cup","name":"Long-grain white rice","notes":"Raw, rinsed."},{"amount":0.5,"unit":"cup","name":"Blanched almonds","notes":"Raw, unsalted."},{"amount":2,"unit":"sticks","name":"Ceylon cinnamon","notes":"True cinnamon, not cassia."},{"amount":4,"unit":"cups","name":"Warm water","notes":"For soaking."},{"amount":4,"unit":"cups","name":"Cold water","notes":"For blending and diluting."},{"amount":0.5,"unit":"cup","name":"Granulated sugar","notes":"Adjusted to taste."},{"amount":1,"unit":"tsp","name":"Pure vanilla extract","notes":"Or 1 whole vanilla bean."},{"amount":1,"unit":"cup","name":"Whole milk","notes":"Optional, for a creamier texture."}],
          instructions: ["Step 1: Combine the raw rice, blanched almonds, and cinnamon sticks in a large bowl. Pour in the warm water and soak for a minimum of 4 hours, or overnight in the refrigerator. The water will turn milky and the cinnamon will perfume the soaking liquid.","Step 2: Pour the entire soaking mixture, including the cinnamon sticks, into a blender. Blend on the highest speed for 3 full minutes until the mixture is as smooth as the blender can achieve.","Step 3: Set a fine-mesh strainer lined with two layers of cheesecloth over a large pitcher. Pour the blended mixture through the cloth, pressing firmly with a spoon to extract every drop of liquid. Discard the solids.","Step 4: Add the remaining cold water to the strained liquid. Stir in the sugar until completely dissolved. Add vanilla extract and milk if using.","Step 5: Taste and adjust sweetness or cinnamon intensity. Refrigerate until very cold.","Step 6: Serve over a generous amount of ice in tall glasses. Stir well before each serving as the rice starch will settle. Garnish with a dusting of ground cinnamon."],
          classifications: {"mealType":["drink","snack"],"cookingMethods":["blending","soaking","straining"]},
          elementalProperties: {"Fire":0.1,"Water":0.4,"Earth":0.4,"Air":0.1},
          astrologicalAffinities: {"planets":["Moon","Venus","Jupiter"],"signs":["cancer","taurus","pisces"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":1.86,"Essence":3.38,"Matter":2.59,"Substance":2.25},
          thermodynamicProperties: {"heat":0.0417,"entropy":0.1864,"reactivity":2.2513,"gregsEnergy":-0.3779,"kalchm":2.6679,"monica":0.2861},
          substitutions: [{"originalIngredient":"Almonds","substituteOptions":["Cashews","Tiger nuts (authentic Mexican variation)"]},{"originalIngredient":"Dairy milk","substituteOptions":["Oat milk","Coconut milk"]}],
            nutritionPerServing: {"calories":180,"proteinG":3,"carbsG":38,"fatG":3,"fiberG":1,"sodiumMg":90,"sugarG":32,"vitamins":["Vitamin D"],"minerals":["Calcium","Manganese"]}
        },
        {
          name: "Sopa de Lima",
          description: "A signature dish of the Yucatan Peninsula, Sopa de Lima is a bright, aromatic chicken soup that uses the distinctive Yucatecan lima agria - a local variety of bitter lime with a floral, almost bergamot-like perfume - as its defining flavor. Shredded chicken floats in a clear golden broth perfumed with the local lime, habanero, and the herb epazote, topped with crispy fried tortilla strips that soften at the edges while remaining crunchy at their centers.",
          details: {"cuisine":"Mexican","prepTimeMinutes":30,"cookTimeMinutes":60,"baseServingSize":6,"spiceLevel":"Mild","season":["all"]},
          ingredients: [{"amount":1,"unit":"whole","name":"Chicken (3-4 lbs)","notes":"Cut into pieces or use bone-in breasts and thighs."},{"amount":3,"unit":"whole","name":"Limes","notes":"Yucatecan lima if available, otherwise key limes plus regular lime."},{"amount":1,"unit":"whole","name":"White onion","notes":"Quartered, plus extra thinly sliced for garnish."},{"amount":1,"unit":"whole","name":"Tomato","notes":"Roasted or charred."},{"amount":0.5,"unit":"whole","name":"Habanero pepper","notes":"Whole, for aromatics - remove before serving for mild heat."},{"amount":4,"unit":"sprigs","name":"Fresh epazote","notes":"Or substitute a small handful of flat-leaf parsley."},{"amount":4,"unit":"whole","name":"Corn tortillas","notes":"Cut in thin strips and fried until crispy."},{"amount":8,"unit":"cups","name":"Water","notes":"For making the broth."},{"amount":2,"unit":"tbsp","name":"Vegetable oil","notes":"For frying tortillas and sauteing vegetables."}],
          instructions: ["Step 1: Place the chicken pieces in a large pot with the quartered onion, whole garlic cloves, epazote sprigs, half habanero, and water. Bring to a boil, skim foam thoroughly, then reduce heat and simmer for 45 minutes until the chicken is completely cooked and the broth is richly flavored.","Step 2: Remove the chicken from the broth. Allow to cool enough to handle, then shred the meat, discarding skin and bones. Strain the broth through a fine-mesh sieve, discarding the solids. Reserve 8 cups of clear broth.","Step 3: In a medium skillet, char the tomato and a slice of onion directly on the comal or dry pan until blackened. Finely chop and add to the strained broth.","Step 4: Return the broth to medium heat. Squeeze the juice of the limes into the broth and add the squeezed lime halves as well - the oils in the peel add significant aroma. Simmer for 10 minutes. Remove the lime halves.","Step 5: Cut the corn tortillas into thin strips. Fry in a centimeter of hot oil until golden and crispy. Drain on paper towels and salt immediately.","Step 6: Add the shredded chicken back to the warm lime broth. Season with salt. Ladle into bowls over the crispy tortilla strips. Garnish with thinly sliced raw onion and fresh lime wedges."],
          classifications: {"mealType":["lunch","dinner"],"cookingMethods":["simmering","frying","charring"]},
          elementalProperties: {"Fire":0.2,"Water":0.45,"Earth":0.2,"Air":0.15},
          astrologicalAffinities: {"planets":["Sun","Mercury","Moon"],"signs":["leo","gemini","cancer"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":2.47,"Essence":4.2,"Matter":3.26,"Substance":2.9},
          thermodynamicProperties: {"heat":0.0493,"entropy":0.2216,"reactivity":2.7077,"gregsEnergy":-0.5507,"kalchm":3.746,"monica":0.8564},
          substitutions: [{"originalIngredient":"Yucatecan lima","substituteOptions":["Key limes","Regular limes plus a strip of bergamot zest"]},{"originalIngredient":"Habanero","substituteOptions":["Scotch bonnet","Serrano pepper"]}],
            nutritionPerServing: {"calories":55,"proteinG":6,"carbsG":6,"fatG":1,"fiberG":2,"sodiumMg":15,"sugarG":2,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin C","Folate","Vitamin K","Vitamin A"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Manganese"]}
        },
      ],
    },
    dessert: {
      all: [
        {
          name: "Flan",
          description: "A flawless, dense custard locked in a state of suspended animation, capped with a layer of aggressively caramelized sugar. It relies on the absolute precision of a water bath to prevent the eggs from boiling and scrambling.",
          details: {"cuisine":"Mexican","prepTimeMinutes":15,"cookTimeMinutes":60,"baseServingSize":8,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":1,"unit":"cup","name":"Granulated sugar","notes":"For the caramel."},{"amount":1,"unit":"can","name":"Evaporated milk","notes":"Provides density."},{"amount":1,"unit":"can","name":"Sweetened condensed milk","notes":"Provides sweetness and viscosity."},{"amount":5,"unit":"large","name":"Eggs","notes":"Whole."},{"amount":1,"unit":"tbsp","name":"Vanilla extract","notes":"High quality."}],
          instructions: ["Step 1: The Caramel. Place the granulated sugar in a dry saucepan over medium heat. Do not stir, but swirl the pan, until it melts into a dark, amber liquid. Immediately pour this liquid fire into the bottom of a round baking dish (flanera), swirling to coat the bottom. Work fast before it solidifies into glass.","Step 2: The Custard Base. In a blender, combine the evaporated milk, condensed milk, eggs, and vanilla. Blend on low speed just until homogenized. Avoid incorporating too much air to prevent bubbles in the final structure.","Step 3: The Pour. Pour the egg mixture directly over the hardened caramel in the baking dish.","Step 4: The Baño María (Water Bath). Cover the dish tightly with foil. Place it inside a larger roasting pan. Pour boiling water into the roasting pan until it reaches halfway up the sides of the flan dish. This moderates the heat.","Step 5: The Bake and Chill. Bake at 350°F (175°C) for 50-60 minutes until the edges are set but the center still jiggles slightly. Remove from the water bath and chill in the refrigerator for at least 4 hours. To serve, invert onto a plate; the caramel will have liquefied, creating a dark sauce."],
          classifications: {"mealType":["dessert"],"cookingMethods":["caramelizing","baking","water bath"]},
          elementalProperties: {"Fire":0.15,"Water":0.4,"Earth":0.35,"Air":0.1},
          astrologicalAffinities: {"planets":["Venus","Moon"],"signs":["taurus","cancer"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":1.21,"Essence":1.69,"Matter":1.67,"Substance":1.63},
          thermodynamicProperties: {"heat":0.0436,"entropy":0.2459,"reactivity":1.7571,"gregsEnergy":-0.3885,"kalchm":0.5855,"monica":1.1538},
          substitutions: [{"originalIngredient":"Evaporated milk","substituteOptions":["Heavy cream","Coconut milk"]}],
            nutritionPerServing: {"calories":0,"proteinG":0,"carbsG":0,"fatG":0,"fiberG":0,"sodiumMg":0,"sugarG":0,"vitamins":[],"minerals":[]}
        },
        {
          "name": "Authentic Churros",
          "description": "A study in structural pastry tension.",
          "details": {
            "cuisine": "Mexican",
            "prepTimeMinutes": 15,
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
              "unit": "cup",
              "name": "flour",
              "notes": "Sifted."
            }
          ],
          "instructions": [
            "Step 1: Scald water and add flour.",
            "Step 2: Pipe stars into hot oil.",
            "Step 3: Coat in cinnamon sugar."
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
            "Fire": 0.45,
            "Water": 0.15,
            "Earth": 0.3,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus"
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
            "proteinG": 4,
            "carbsG": 42,
            "fatG": 15,
            "fiberG": 1,
              "sodiumMg": 83,
              "sugarG": 26,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.35,"Essence":0.35,"Matter":0.35,"Substance":0.35},
          thermodynamicProperties: {"heat":0.127,"entropy":0.3459,"reactivity":1.426,"gregsEnergy":-0.3664,"kalchm":1.0,"monica":0.4376},
          "substitutions": []
        },
            {
              "id": "mexican-dessert-all-tres-leches-cake",
              "name": "Tres Leches Cake",
              "description": "Cloud-soft Latin American sponge cake pierced all over and drenched in a sweet trio of evaporated milk, sweetened condensed milk, and heavy cream, crowned with pillowy vanilla whipped cream and warm cinnamon.",
              "details": {
                "cuisine": "Mexican",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 30,
                "baseServingSize": 8,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "Sifted for delicate sponge."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "baking powder",
                  "notes": "Gives open airy crumb to absorb milk."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Balances sweetness."
                },
                {
                  "amount": 5,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Separated into yolks and whites (whip whites stiff)."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "granulated sugar",
                  "notes": "Divided between sponge batter and whipped cream topping."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "whole milk",
                  "notes": "For sponge batter."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "evaporated milk",
                  "notes": "Provides rich caramelized dairy depth in the soak."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "sweetened condensed milk",
                  "notes": "Adds signature syrupy sweetness and silky body to the three-milk soak."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "heavy cream",
                  "notes": "1/2 cup in milk soak; 1 cup whipped for topping."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "vanilla extract",
                  "notes": "Divided between cake, milk soak, and whipped topping."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "ground cinnamon",
                  "notes": "Light dusting right before serving."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 350°F (175°C) and grease a 9x13-inch baking dish. Whisk flour, baking powder, and salt.",
                "Step 2: Build sponge batter. Beat egg yolks with 1/2 cup sugar until thick and pale lemon. Stir in 1/3 cup whole milk and 1 tsp vanilla. Fold in flour mixture gently.",
                "Step 3: Whip egg whites to stiff glossy peaks in a clean bowl; fold gently into batter in two additions.",
                "Step 4: Bake 25 to 30 minutes until lightly golden and a toothpick exits clean. Cool completely, then poke holes densely across the entire cake with a skewer or fork.",
                "Step 5: Mix milk soak. Whisk evaporated milk, sweetened condensed milk, 1/2 cup heavy cream, and 1/2 tsp vanilla. Slowly drizzle evenly across the poked cake; chill at least 4 hours (or overnight) until lushly soaked.",
                "Step 6: Whip remaining 1 cup heavy cream with remaining sugar and vanilla to soft peaks, spread over chilled cake, and dust delicately with ground cinnamon."
              ],
              "classifications": {
                "mealType": [
                  "dessert"
                ],
                "cookingMethods": [
                  "baking"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.1991,
                "Water": 0.2855,
                "Earth": 0.3618,
                "Air": 0.1536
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
                "calories": 400,
                "proteinG": 10,
                "carbsG": 38,
                "fatG": 23,
                "fiberG": 1
              },
              "alchemicalProperties": {
                "Spirit": 2.39,
                "Essence": 4.27,
                "Matter": 5.08,
                "Substance": 5.18
              },
              "thermodynamicProperties": {
                "heat": 0.0245,
                "entropy": 0.3263,
                "reactivity": 1.7196,
                "gregsEnergy": -0.5365,
                "kalchm": 0.0002,
                "monica": -0.0367
              },
              "substitutions": [
                {
                  "originalIngredient": "sweetened condensed milk",
                  "substituteOptions": [
                    "evaporated milk simmered gently with sugar"
                  ]
                }
              ]
            }
        ],
      summer: [
        {
          name: "Paletas",
          description: "Mexican fruit ice pops sold by paleteros pushing insulated carts through neighborhoods - available in two fundamental styles: agua (water-based, intensely fruity and crystalline) and leche (cream-based, rich and dairy-smooth). The best paletas prioritize authentic fruit chunks suspended in the base, not artificial flavoring. Classic summer flavors include mango con chile (ripe mango with chili and lime), tamarindo (tart and complex), Jamaica (hibiscus), and pepino (cucumber). The agua style with spicy-sour flavors is distinctly Mexican with no equivalent elsewhere.",
          details: {"cuisine":"Mexican","prepTimeMinutes":20,"cookTimeMinutes":0,"baseServingSize":8,"spiceLevel":"Low","season":["summer"]},
          ingredients: [{"amount":3,"unit":"cups","name":"fresh mango, diced","notes":"From about 3 ripe Ataulfo or Manila mangoes. Over-ripe mangoes produce the most intensely flavored paletas."},{"amount":0.5,"unit":"cup","name":"fresh lime juice","notes":"From about 4 to 5 limes. The tartness is essential to balance the mango sweetness."},{"amount":0.33,"unit":"cup","name":"sugar","notes":"Dissolved in a small amount of warm water to make a simple syrup before mixing, ensuring even sweetness throughout."},{"amount":0.5,"unit":"cup","name":"water","notes":"For the simple syrup and to thin the base if needed."},{"amount":1,"unit":"tsp","name":"Tajin or ancho chile powder","notes":"Mixed into the base for the mango con chile style. Adjust heat level to taste."},{"amount":0.5,"unit":"tsp","name":"fine sea salt","notes":"A pinch enhances the fruit flavor dramatically and is traditional in Mexican sweets."},{"amount":1,"unit":"tbsp","name":"chamoy sauce","notes":"Optional. Drizzled inside the mold before adding the fruit mixture for swirled, salty-sweet pops."}],
          instructions: ["Step 1: Make a simple syrup by dissolving the sugar in 0.5 cup warm water. Stir until completely clear and let cool.","Step 2: Blend two-thirds of the diced mango with the lime juice, cooled simple syrup, chile powder, and salt until smooth. Taste and adjust - the base should be slightly sweeter and more intensely flavored than you want the final pop to taste, as freezing dulls sweetness and intensity.","Step 3: Fold in the remaining diced mango pieces by hand so that chunks will be visible and provide textural contrast in the finished paletas.","Step 4: If using chamoy, drizzle a thin spiral of chamoy inside each ice pop mold. Carefully pour or ladle the mango mixture into the molds, filling to about 5mm below the rim (the mixture expands when it freezes).","Step 5: Insert wooden sticks and freeze for at least 6 hours, or overnight until completely solid. To unmold, run warm water over the outside of the mold for 10 to 15 seconds then pull gently. Serve immediately, optionally dipped in additional Tajin and drizzled with chamoy."],
          classifications: {"mealType":["dessert","snack"],"cookingMethods":["freezing","blending"]},
          elementalProperties: {"Fire":0.2,"Water":0.45,"Earth":0.2,"Air":0.15},
          astrologicalAffinities: {"planets":["Sun","Mercury"],"signs":["gemini","leo"],"lunarPhases":["Waxing Crescent","First Quarter"]},

          alchemicalProperties: {"Spirit":2.3,"Essence":3.46,"Matter":2.81,"Substance":2.56},
          thermodynamicProperties: {"heat":0.0575,"entropy":0.2486,"reactivity":2.6578,"gregsEnergy":-0.6033,"kalchm":2.4616,"monica":0.2202},
          substitutions: [{"originalIngredient":"mango","substituteOptions":["fresh tamarind paste with piloncillo (for tamarindo paletas)","fresh hibiscus flowers steeped in water (for Jamaica paletas)","cucumber and lime with chile (pepino con chile)"]},{"originalIngredient":"Tajin","substituteOptions":["ancho chile powder mixed with salt","smoked paprika with sea salt"]}],
            nutritionPerServing: {"calories":38,"proteinG":1,"carbsG":9,"fatG":0,"fiberG":1,"sodiumMg":145,"sugarG":0,"vitamins":["Vitamin C","Vitamin A","Vitamin B6"],"minerals":["Copper","Potassium","Magnesium","Calcium"]}
        },
      ],
    },
  },
  soups: {
    all: [
      {
        name: "Caldo de Pollo",
        description: "A deeply restorative, crystal-clear chicken soup that extracts the absolute essence of the bird through slow simmering, fortified with large chunks of root vegetables, corn, and bright lime acid.",
        details: {"cuisine":"Mexican","prepTimeMinutes":15,"cookTimeMinutes":90,"baseServingSize":4,"spiceLevel":"None","season":["winter","autumn"]},
        ingredients: [{"amount":1,"unit":"whole","name":"Chicken","notes":"Cut into parts, bone-in, skin-on for gelatin extraction."},{"amount":10,"unit":"cups","name":"Water","notes":"Cold, to draw out impurities."},{"amount":2,"unit":"whole","name":"Carrots","notes":"Cut into massive chunks."},{"amount":2,"unit":"whole","name":"Potatoes","notes":"Cut into massive chunks."},{"amount":2,"unit":"ears","name":"Corn","notes":"Cut into 2-inch rounds."},{"amount":0.5,"unit":"head","name":"Cabbage","notes":"Cut into wedges."},{"amount":1,"unit":"bunch","name":"Cilantro","notes":"Stems and all."},{"amount":2,"unit":"whole","name":"Limes","notes":"For serving."}],
        instructions: ["Step 1: The Extraction. Place the chicken pieces in a massive pot and cover with cold water. Bring to a boil over medium heat, systematically skimming the albuminous scum that rises to the surface to ensure a crystal-clear broth.","Step 2: The Aromatic Base. Once skimmed, add half an onion, a head of garlic (halved), and salt. Reduce to a bare simmer. Cook for 45 minutes.","Step 3: The Root Matrix. Add the carrots and corn rounds. Simmer for 15 minutes.","Step 4: The Soft Additions. Add the potatoes and cabbage wedges. Simmer until the potatoes are tender but not dissolving (about 15 more minutes). Throw in the cilantro bunch in the last 5 minutes.","Step 5: The Serve. Serve in massive bowls, ensuring each person gets a piece of chicken, vegetables, and a piece of corn. Must be eaten with copious amounts of fresh lime juice squeezed in, raw chopped onion, and warm tortillas."],
        classifications: {"mealType":["dinner","lunch"],"cookingMethods":["simmering"]},
        elementalProperties: {"Fire":0.15,"Water":0.6,"Earth":0.2,"Air":0.05},
        astrologicalAffinities: {"planets":["Moon","Ceres"],"signs":["cancer","virgo"],"lunarPhases":["Waning Crescent"]},

        alchemicalProperties: {"Spirit":2.34,"Essence":3.13,"Matter":3.1,"Substance":2.94},
        thermodynamicProperties: {"heat":0.0548,"entropy":0.2862,"reactivity":2.2315,"gregsEnergy":-0.5839,"kalchm":0.3272,"monica":-0.0188},
        substitutions: [{"originalIngredient":"Whole chicken","substituteOptions":["Beef shank (for Caldo de Res)"]}],
          nutritionPerServing: {"calories":67,"proteinG":8,"carbsG":7,"fatG":1,"fiberG":2,"sodiumMg":29,"sugarG":2,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin A","Vitamin K","Vitamin C","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Manganese"]}
    },
      {
        name: "Elote",
        description: "Mexican street corn - ears of corn roasted or grilled over charcoal until charred and sweet, then slathered with a creamy, tangy mixture of mayonnaise and crema, rolled in crumbled cotija cheese, dusted with chile powder and Tajin, and finished with a generous squeeze of lime. The combination of sweet corn, salty cheese, rich cream, tart lime, and smoky heat is one of Mexico's most brilliant flavor combinations. Sold on sticks as elote (whole ear) or in cups as esquites (cut off the cob and mixed).",
        details: {"cuisine":"Mexican","prepTimeMinutes":10,"cookTimeMinutes":15,"baseServingSize":4,"spiceLevel":"Medium","season":["summer"]},
        ingredients: [{"amount":4,"unit":"ears","name":"fresh corn on the cob, husked","notes":"The freshest, sweetest corn produces the best result. Roast directly over the grill flame until charred in spots."},{"amount":0.33,"unit":"cup","name":"Mexican crema","notes":"Full-fat. Thinner and tangier than sour cream. If unavailable, mix sour cream with a little lime juice and thin with milk."},{"amount":3,"unit":"tbsp","name":"mayonnaise","notes":"Mixed with the crema to create the binding paste. Duke's or Hellmann's work well."},{"amount":0.75,"unit":"cup","name":"cotija cheese, crumbled","notes":"The salty, dry, crumbly cow's milk cheese is non-negotiable for authentic elote. Finely crumble it in a bowl and roll the corn in it."},{"amount":2,"unit":"tsp","name":"Tajin or chile-lime powder","notes":"Dusted over the cheese for heat and additional tartness."},{"amount":1,"unit":"tsp","name":"ancho or guajillo chile powder","notes":"For deeper red chile flavor and color."},{"amount":2,"unit":"whole","name":"limes","notes":"Cut into wedges for squeezing over at the last moment. The acidity is essential."},{"amount":2,"unit":"cloves","name":"garlic","notes":"Optional. A clove of garlic pressed into the crema-mayo mixture adds depth."},{"amount":2,"unit":"tbsp","name":"fresh cilantro, chopped","notes":"Optional garnish for freshness."}],
        instructions: ["Step 1: Prepare a grill or gas stovetop burner. For the grill, get charcoal to high heat. For stovetop, place a grill pan over high heat or roast the corn directly over the gas flame using tongs.","Step 2: Mix the crema and mayonnaise together in a shallow bowl wide enough to roll a corn cob in. Season with a small pinch of salt and the garlic if using. Have the cotija cheese crumbled in another shallow bowl. Prepare all toppings within reach - this goes fast.","Step 3: Roast the corn ears over high heat, turning every 2 to 3 minutes with tongs, until they are charred in multiple spots and the kernels are cooked through. This takes 10 to 12 minutes total and should leave visible blackened patches - this char is not a mistake, it is the point.","Step 4: While the corn is still very hot, brush or roll each ear generously in the crema-mayo mixture, coating all sides. Immediately roll the coated ear in the crumbled cotija cheese. The warmth helps the cheese adhere.","Step 5: Dust each elote with chile powder and Tajin. Squeeze a lime wedge over the entire ear. Garnish with chopped cilantro if desired. Serve immediately on a stick or wrapped in a piece of foil to catch drips. The entire operation from grill to table should take under 2 minutes."],
        classifications: {"mealType":["snack","side","street food"],"cookingMethods":["grilling","roasting"]},
        elementalProperties: {"Fire":0.4,"Water":0.2,"Earth":0.3,"Air":0.1},
        astrologicalAffinities: {"planets":["Sun","Mars"],"signs":["leo","aries"],"lunarPhases":["Full Moon","First Quarter"]},
        nutritionPerServing: {"calories":280,"proteinG":8,"carbsG":32,"fatG":15,"fiberG":3,"sodiumMg":480,"sugarG":8,"vitamins":["Vitamin C","Folate","Vitamin A"],"minerals":["Potassium","Magnesium","Phosphorus"]},

        alchemicalProperties: {"Spirit":3.57,"Essence":4.0,"Matter":3.08,"Substance":2.79},
        thermodynamicProperties: {"heat":0.1177,"entropy":0.3603,"reactivity":3.2158,"gregsEnergy":-1.0408,"kalchm":42.9827,"monica":0.8752},
        substitutions: [{"originalIngredient":"cotija cheese","substituteOptions":["feta cheese (salty and crumbly)","Parmesan (sharper but effective)","vegan Parmesan for dairy-free"]},{"originalIngredient":"Mexican crema","substituteOptions":["full-fat sour cream thinned with lime juice","creme fraiche"]}]
      },
    ],
  },
  traditionalSauces: {
    mole: {
      name: "Mole",
      description:
        "Complex sauce combining chiles, spices, nuts, and chocolate",
      base: "dried chiles and toasted ingredients",
      keyIngredients: [
        "dried chiles",
        "chocolate",
        "nuts",
        "spices",
        "bread or tortillas",
      ],
      culinaryUses: [
        "sauce for poultry",
        "special occasion dishes",
        "enchilada topping",
        "flavor base",
      ],
      variants: [
        "Mole Poblano",
        "Mole Negro",
        "Mole Verde",
        "Mole Amarillo",
        "Mole Coloradito",
      ],
      elementalProperties: {
        Earth: 0.4,
        Fire: 0.3,
        Water: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["pluto", "mars", "scorpio"],
      seasonality: "all",
      preparationNotes:
        "Traditionally prepared over multiple days for celebrations and special occasions",
      technicalTips:
        "Toast ingredients separately to develop maximum flavor complexity",
    },
    salsaVerde: {
      name: "Salsa Verde",
      description: "Tangy green sauce made from tomatillos, chiles, and herbs",
      base: "tomatillo",
      keyIngredients: [
        "tomatillos",
        "serrano chiles",
        "cilantro",
        "onion",
        "garlic",
      ],
      culinaryUses: [
        "taco topping",
        "enchilada sauce",
        "marinade",
        "flavor enhancer",
      ],
      variants: [
        "Cruda (raw)",
        "Cocida (cooked)",
        "Asada (roasted)",
        "Cremosa (creamy with avocado)",
      ],
      elementalProperties: {
        Water: 0.4,
        Fire: 0.3,
        Air: 0.2,
        Earth: 0.1,
      },
      astrologicalInfluences: ["venus", "mercury", "gemini"],
      seasonality: "spring, summer",
      preparationNotes:
        "Can be served raw or cooked depending on desired flavor profile",
      technicalTips: "Roasting ingredients before blending adds smoky depth",
    },
    salsaRoja: {
      name: "Salsa Roja",
      description: "Rich red sauce made from tomatoes and dried chiles",
      base: "tomato and dried chiles",
      keyIngredients: ["tomatoes", "dried chiles", "garlic", "onion", "cumin"],
      culinaryUses: [
        "taco dressing",
        "enchilada sauce",
        "flavor base",
        "marinade",
      ],
      variants: [
        "Asada (roasted)",
        "Cruda (raw)",
        "Molcajeteada (stone-ground)",
        "Chile de Árbol",
      ],
      elementalProperties: {
        Fire: 0.5,
        Earth: 0.3,
        Water: 0.1,
        Air: 0.1,
      },
      astrologicalInfluences: ["mars", "sun", "aries"],
      seasonality: "summer, autumn",
      preparationNotes:
        "Most traditional version uses dried chiles rehydrated and blended with tomatoes",
      technicalTips: "Straining after blending creates a smoother texture",
    },
    adobo: {
      name: "Adobo",
      description: "Chile-based marinade with vinegar and spices",
      base: "dried chiles and vinegar",
      keyIngredients: [
        "guajillo chiles",
        "ancho chiles",
        "vinegar",
        "oregano",
        "cumin",
        "garlic",
      ],
      culinaryUses: [
        "meat marinade",
        "flavor base",
        "preservation method",
        "stew seasoning",
      ],
      variants: [
        "Rojo (red)",
        "Norteño (northern style)",
        "Húmedo (wet)",
        "Seco (dry rub)",
      ],
      elementalProperties: {
        Fire: 0.4,
        Air: 0.3,
        Earth: 0.2,
        Water: 0.1,
      },
      astrologicalInfluences: ["mars", "mercury", "sagittarius"],
      seasonality: "all",
      preparationNotes:
        "Originally used as a preservation technique, now primarily for flavor",
      technicalTips:
        "Longer marinating creates deeper flavor, but can break down delicate proteins",
    },
    pipian: {
      name: "Pipián",
      description: "Pre-Hispanic sauce based on ground pumpkin seeds",
      base: "pumpkin seeds",
      keyIngredients: [
        "pepitas (pumpkin seeds)",
        "tomatillos",
        "chiles",
        "spices",
        "herbs",
      ],
      culinaryUses: [
        "sauce for poultry",
        "vegetable topping",
        "enchilada sauce",
        "special dishes",
      ],
      variants: [
        "Verde (green)",
        "Rojo (red)",
        "Oaxaqueño (Oaxacan style)",
        "Blanco (white)",
      ],
      elementalProperties: {
        Earth: 0.5,
        Water: 0.2,
        Air: 0.2,
        Fire: 0.1,
      },
      astrologicalInfluences: ["saturn", "moon", "capricorn"],
      seasonality: "autumn, winter",
      preparationNotes:
        "Pre-Hispanic sauce that predates European influence in Mexican cuisine",
      technicalTips:
        "Toast seeds until fragrant but not burnt for optimal flavor",
    },
  },
  sauceRecommender: {
    forProtein: {
      chicken: [
        "mole poblano",
        "pipián verde",
        "salsa verde",
        "adobo",
        "tinga sauce",
      ],
      beef: [
        "salsa roja",
        "chile colorado",
        "adobo",
        "salsa macha",
        "borracha sauce",
      ],
      pork: [
        "adobada",
        "salsa verde",
        "recado negro",
        "achiote paste",
        "pibil marinade",
      ],
      seafood: [
        "salsa veracruzana",
        "salsa verde cruda",
        "mojo de ajo",
        "salsa diabla",
        "aguachile dressing",
      ],
      vegetables: [
        "pipián",
        "salsa ranchera",
        "mole verde",
        "chipotle cream",
        "salsa de semillas",
      ],
    },
    forVegetable: {
      root: [
        "mole colorado",
        "pipián",
        "chile colorado",
        "adobo",
        "salsa macha",
      ],
      leafy: [
        "salsa verde",
        "pepita dressing",
        "avocado crema",
        "lime dressing",
        "cilantro sauce",
      ],
      squash: [
        "mole amarillo",
        "pipián",
        "salsa de pepitas",
        "chipotle butter",
        "crema poblana",
      ],
      cactus: [
        "salsa cruda",
        "chile lime dressing",
        "salsa mexicana",
        "adobo",
        "tomatillo dressing",
      ],
      corn: [
        "crema mexicana",
        "chile lime butter",
        "cotija cream",
        "salsa macha",
        "epazote butter",
      ],
    },
    forCookingMethod: {
      grilling: [
        "salsa roja asada",
        "chimichurri mexicano",
        "adobo",
        "mojo de ajo",
        "salsa borracha",
      ],
      simmering: [
        "mole",
        "tinga sauce",
        "chile colorado",
        "salsa verde cocida",
        "guisado base",
      ],
      frying: [
        "salsa mexicana",
        "chipotle mayonnaise",
        "crema ácida",
        "valentina cream",
        "habanero sauce",
      ],
      steaming: [
        "salsa verde",
        "chimichurri",
        "lime-cilantro sauce",
        "salsa marisquera",
        "mojo de ajo",
      ],
      raw: [
        "aguachile",
        "leche de tigre mexicana",
        "salsa bandera",
        "pico de gallo",
        "salsa cruda",
      ],
    },
    byAstrological: {
      Fire: [
        "salsa macha",
        "habanero-based sauces",
        "chile de árbol salsa",
        "adobo picante",
        "chipotle salsas",
      ],
      Earth: [
        "mole poblano",
        "pipián",
        "salsa de cacahuate",
        "recado negro",
        "adobo seco",
      ],
      Water: [
        "aguachile",
        "salsa verde",
        "avocado crema",
        "salsa veracruzana",
        "mole verde",
      ],
      Air: [
        "pico de gallo",
        "salsa bandera",
        "lime-cilantro dressing",
        "chimichurri mexicano",
        "citrus salsas",
      ],
    },
    byRegion: {
      oaxaca: [
        "mole negro",
        "mole coloradito",
        "salsa de chicatana",
        "chile pasilla mixe",
        "chilhuacle sauce",
      ],
      yucatan: [
        "recado rojo",
        "xnipec",
        "chiltomate",
        "habanero salsas",
        "recado negro",
      ],
      north: [
        "salsa roja norteña",
        "machaca sauce",
        "chile colorado",
        "chimichurri norteño",
        "salsa tatemada",
      ],
      centralMexico: [
        "borracha sauce",
        "salsa de pulque",
        "adobo de Toluca",
        "mole verde",
        "salsa ranchera",
      ],
      pacific: [
        "salsa huichol",
        "chamoy",
        "salsa negra",
        "salsa de mariscos",
        "aguachile",
      ],
    },
    byDietary: {
      vegetarian: [
        "salsa verde",
        "guacamole",
        "pico de gallo",
        "pipián verde",
        "mole verde",
      ],
      vegan: [
        "salsa roja",
        "salsa cruda",
        "salsa macha",
        "chimichurri mexicano",
        "salsa bandera",
      ],
      glutenFree: [
        "all traditional salsas",
        "mojo de ajo",
        "salsa macha",
        "adobo",
        "aguachile",
      ],
      dairyFree: [
        "salsa verde",
        "salsa roja",
        "pico de gallo",
        "salsa macha",
        "mole negro",
      ],
    },
  },
  cookingTechniques: [
    {
      name: "Nixtamalización",
      description:
        "Ancient process of treating corn with calcium hydroxide to enhance nutritional value and flavor",
      elementalProperties: { Earth: 0.5, Water: 0.3, Fire: 0.1, Air: 0.1 },
      toolsRequired: [
        "large pot",
        "calcium hydroxide (cal)",
        "wooden spoon",
        "grinding stone or mill",
      ],
      bestFor: [
        "corn masa preparation",
        "tortillas",
        "tamales",
        "atole",
        "pozole",
      ],
    },
    {
      name: "Asado",
      description:
        "Open-fire grilling technique creating distinctive smoky flavors",
      elementalProperties: { Fire: 0.7, Air: 0.2, Earth: 0.1, Water: 0.0 },
      toolsRequired: ["grill", "mesquite wood", "tongs", "comal"],
      bestFor: ["meats", "nopal cactus", "vegetables", "salsas", "chiles"],
    },
    {
      name: "Guisado",
      description: "Slow-simmered stew technique for developing deep flavors",
      elementalProperties: { Water: 0.4, Earth: 0.3, Fire: 0.2, Air: 0.1 },
      toolsRequired: [
        "clay pot",
        "cazuela",
        "wooden spoon",
        "steady heat source",
      ],
      bestFor: [
        "meat stews",
        "vegetable medleys",
        "taco fillings",
        "breakfast dishes",
      ],
    },
    {
      name: "Tatemado",
      description:
        "Charring technique for vegetables and chiles to develop smoky depth",
      elementalProperties: { Fire: 0.6, Earth: 0.2, Air: 0.1, Water: 0.1 },
      toolsRequired: ["comal", "direct flame", "tongs", "roasting basket"],
      bestFor: ["chiles", "tomatoes", "tomatillos", "onions", "salsas"],
    },
    {
      name: "Ahumado",
      description: "Smoking technique using various woods for distinct flavors",
      elementalProperties: { Air: 0.4, Fire: 0.3, Earth: 0.2, Water: 0.1 },
      toolsRequired: [
        "smoking chamber",
        "various woods",
        "temperature control",
        "hooks or racks",
      ],
      bestFor: ["meats", "chiles", "salt", "cheese", "seafood"],
    },
  ],
  regionalCuisines: {
    oaxaca: {
      name: "Oaxacan Cuisine",
      description:
        "Known as the 'land of seven moles' with rich indigenous culinary traditions",
      signature: [
        "mole negro",
        "tlayudas",
        "chapulines",
        "quesillo",
        "tamales oaxaqueños",
      ],
      elementalProperties: { Earth: 0.5, Fire: 0.2, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["moon", "saturn", "taurus"],
      seasonality: "highly seasonal with ceremonial dishes",
    },
    yucatan: {
      name: "Yucatecan Cuisine",
      description:
        "Maya-influenced cuisine with distinctive achiote and citrus flavors",
      signature: [
        "cochinita pibil",
        "papadzules",
        "sopa de lima",
        "poc chuc",
        "panuchos",
      ],
      elementalProperties: { Water: 0.4, Earth: 0.3, Fire: 0.2, Air: 0.1 },
      astrologicalInfluences: ["venus", "mercury", "gemini"],
      seasonality: "tropical seasonal patterns",
    },
    northern: {
      name: "Northern Cuisine",
      description:
        "Meat-focused cuisine with flour tortillas and grilled specialties",
      signature: [
        "carne asada",
        "machaca",
        "flour tortillas",
        "chihuahua cheese",
        "burritos",
      ],
      elementalProperties: { Fire: 0.5, Earth: 0.3, Air: 0.1, Water: 0.1 },
      astrologicalInfluences: ["mars", "sun", "aries"],
      seasonality: "desert and ranching seasonal patterns",
    },
    centralMexico: {
      name: "Central Mexican Cuisine",
      description:
        "Home to Mexico City with ancient Aztec influences and modern street food",
      signature: [
        "tacos al pastor",
        "pozole",
        "chiles en nogada",
        "mole poblano",
        "street corn",
      ],
      elementalProperties: { Earth: 0.4, Fire: 0.3, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["jupiter", "mercury", "virgo"],
      seasonality: "highland seasonal patterns with ceremonial dishes",
    },
    pacific: {
      name: "Pacific Coast Cuisine",
      description:
        "Seafood-forward cuisine with tropical fruits and fresh preparations",
      signature: [
        "pescado a la talla",
        "aguachile",
        "ceviche",
        "zarandeado",
        "camarones",
      ],
      elementalProperties: { Water: 0.5, Air: 0.2, Fire: 0.2, Earth: 0.1 },
      astrologicalInfluences: ["neptune", "venus", "pisces"],
      seasonality: "coastal seasonal patterns with monsoon influence",
    },
  },
  elementalProperties: derivedProfiles.cuisines.Mexican.elementalProperties,
};

export default mexican;
