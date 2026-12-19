import type { /* _ , */} from "@/types/alchemy";
import type { Cuisine } from "@/types/cuisine";
import derivedProfiles from "./derivedProfiles.json";

export const american: Cuisine = {
  id: "american",
  name: "American",
  description:
    "A diverse and evolving cuisine reflecting regional traditions, immigrant influences, and innovative culinary trends throughout the United States.",
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Buttermilk Pancakes",
          "description": "The quintessential American diner breakfast. The chemical interaction between acidic buttermilk and alkaline baking soda creates violent carbon dioxide expansion when hitting a hot griddle, resulting in a soaring, fluffy structure with a deeply browned, slightly crisp edge.",
          "details": {
            "cuisine": "American",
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
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Sifted."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "Aids in browning."
            },
            {
              "amount": 2,
              "unit": "tsp",
              "name": "baking powder",
              "notes": "Primary leavening."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "Secondary leavening, reacts with the buttermilk."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Balances the sweetness."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "buttermilk",
              "notes": "Must be thick, whole milk buttermilk. If unavailable, the recipe fundamentally changes."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Melted and cooled, plus extra for the griddle."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "vanilla extract",
              "notes": "Flavor enhancer."
            }
          ],
          "instructions": [
            "Step 1: Dry ingredients. In a large bowl, whisk together the flour, sugar, baking powder, baking soda, and salt.",
            "Step 2: Wet ingredients. In a separate bowl, whisk together the buttermilk, eggs, melted butter, and vanilla.",
            "Step 3: The Mix (Crucial). Pour the wet ingredients into the dry ingredients. Use a spatula to fold them together gently. Stop when the flour is just barely moistened. The batter MUST be lumpy. Overmixing develops gluten and deflates the bubbles, resulting in flat, rubbery discs.",
            "Step 4: Rest. Let the batter sit undisturbed for 5 minutes. You will see bubbles forming and the batter rising in the bowl.",
            "Step 5: Heat the griddle. Heat a flat cast-iron griddle or large skillet over medium heat (about 350°F/175°C). Melt a small pat of butter or use clarified butter to coat the surface.",
            "Step 6: Pour. Gently ladle 1/3 cup portions of the batter onto the hot griddle without pressing them down.",
            "Step 7: The Flip. Cook until bubbles form on the surface, pop, and stay open (about 2-3 minutes). The edges should look dry. Flip carefully with a wide spatula. Cook for 1-2 minutes on the second side until golden brown.",
            "Step 8: Serve immediately on warm plates, drenched in real maple syrup and butter."
          ],
          "classifications": {
            "mealType": [
              "breakfast"
            ],
            "cookingMethods": [
              "mixing",
              "griddling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.2,
            "Earth": 0.35,
            "Air": 0.25
          },
          "astrologicalAffinities": {
            "planets": [
              "Sun",
              "Venus"
            ],
            "signs": [
              "Leo",
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 12,
            "carbsG": 55,
            "fatG": 18,
            "fiberG": 2,
            "sodiumMg": 650,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Calcium"
            ],
            "minerals": [
              "Iron",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":2.04,"Essence":2.14,"Matter":3.92,"Substance":3.48},
          thermodynamicProperties: {"heat":0.0393,"entropy":0.3748,"reactivity":1.1514,"gregsEnergy":-0.3922,"kalchm":0.0013,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "buttermilk",
              "substituteOptions": [
                "2 cups whole milk + 2 tbsp white vinegar (rest 5 mins)"
              ]
            },
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "flax eggs (texture will be much denser)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Avocado Toast with Poached Eggs",
          "description": "A modern Californian staple. The key is structural integrity: thick-cut, heavily toasted sourdough provides the rigid foundation for the rich, high-fat avocado mash and the unctuous, liquid gold of a perfectly poached egg.",
          "details": {
            "cuisine": "American (Californian)",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 5,
            "baseServingSize": 2,
            "spiceLevel": "Mild",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "slices",
              "name": "sourdough bread",
              "notes": "Thickly sliced (3/4 inch)."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "Hass avocado",
              "notes": "Perfectly ripe."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lemon or lime juice",
              "notes": "Freshly squeezed."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Very fresh for tight whites when poaching."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "white vinegar",
              "notes": "Added to the poaching water."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "flaky sea salt",
              "notes": "Maldon or similar for finishing."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "red pepper flakes",
              "notes": "For garnish."
            }
          ],
          "instructions": [
            "Step 1: Toast the sourdough. It must be heavily toasted and sturdy enough to support the toppings without becoming soggy.",
            "Step 2: Prepare the mash. Halve the avocado, remove the pit, and scoop the flesh into a bowl. Add the citrus juice and a pinch of salt. Coarsely mash with a fork, retaining some chunky texture.",
            "Step 3: Poach the eggs. Bring a deep saucepan of water to a gentle simmer. Add the vinegar. Create a gentle whirlpool with a spoon and slide the cracked eggs into the center. Poach for exactly 3 minutes for liquid yolks.",
            "Step 4: Drain the eggs. Remove with a slotted spoon and dab the bottom of the spoon on a paper towel to remove excess water.",
            "Step 5: Assemble. Spread the avocado mash thickly over the toast. Place one poached egg on top of each slice.",
            "Step 6: Garnish immediately with flaky sea salt, black pepper, and red pepper flakes. Serve immediately."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch"
            ],
            "cookingMethods": [
              "toasting",
              "poaching"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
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
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 14,
            "carbsG": 32,
            "fatG": 24,
            "fiberG": 8,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C",
              "Folate"
            ],
            "minerals": [
              "Potassium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.24,"Essence":2.77,"Matter":2.82,"Substance":2.87},
          thermodynamicProperties: {"heat":0.0581,"entropy":0.342,"reactivity":2.1688,"gregsEnergy":-0.6836,"kalchm":0.2669,"monica":0.4188},
          "substitutions": [
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "marinated tofu slices (vegan)",
                "smoked salmon"
              ]
            },
            {
              "originalIngredient": "sourdough bread",
              "substituteOptions": [
                "gluten-free bread",
                "sweet potato toast"
              ]
            }
          ]
        },
        {
          "name": "Authentic Southern Buttermilk Biscuits",
          "description": "The pinnacle of Southern American baking alchemy.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 15,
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
              "notes": "Low-protein preferred."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "unsalted butter",
              "notes": "Frozen and grated."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "buttermilk",
              "notes": "Ice cold."
            }
          ],
          "instructions": [
            "Step 1: Whisk dry ingredients in a chilled bowl.",
            "Step 2: Grate frozen butter into flour, toss gently.",
            "Step 3: Add buttermilk, mix just until shaggy.",
            "Step 4: Fold dough over itself 3 times to create layers.",
            "Step 5: Cut with biscuit cutter (don't twist).",
            "Step 6: Bake at 425F for 12-15 mins."
          ],
          "classifications": {
            "mealType": [
              "breakfast"
            ],
            "cookingMethods": [
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.1,
            "Earth": 0.45,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon"
            ],
            "signs": [
              "Cancer"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 280,
            "proteinG": 5,
            "carbsG": 32,
            "fatG": 15,
            "fiberG": 1,
              "sodiumMg": 259,
              "sugarG": 11,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.68,"Essence":0.79,"Matter":1.05,"Substance":0.88},
          thermodynamicProperties: {"heat":0.0436,"entropy":0.2345,"reactivity":0.8771,"gregsEnergy":-0.1621,"kalchm":0.679,"monica":0.4376},
          "substitutions": [
            {
              "originalIngredient": "buttermilk",
              "substituteOptions": [
                "milk with vinegar"
              ]
            }
          ]
        },
            {
              "id": "american-breakfast-all-eggs-benedict",
              "name": "Eggs Benedict",
              "description": "Show-stopping brunch classic layering crisp toasted bread, seared smoky ham, tender poached eggs with molten golden yolks, and warm velvety lemon-butter hollandaise sauce.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 15,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 4,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Cold fresh eggs for tidy poaching."
                },
                {
                  "amount": 51,
                  "unit": "g",
                  "name": "egg yolks",
                  "notes": "About 3 large egg yolks, for emulsifying the hollandaise sauce."
                },
                {
                  "amount": 6,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Melted and gently warm for hollandaise."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "ham",
                  "notes": "Canadian bacon or thick-cut smoky ham, lightly seared."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "brioche",
                  "notes": "Or 2 split toasted English muffins."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh lemon juice brightens the hollandaise."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "white wine vinegar",
                  "notes": "Added to poaching water to help whites set neatly."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "cayenne pepper",
                  "notes": "Tiny warming pinch in the sauce."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "chives",
                  "notes": "Finely snipped for garnish."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Seasons hollandaise."
                }
              ],
              "instructions": [
                "Step 1: Whisk warm hollandaise. Place egg yolks and lemon juice in a heatproof bowl over barely simmering water (do not touch water). Whisk constantly until thickened and pale yellow, then slowly stream in warm melted butter while whisking until velvety. Season with salt and cayenne; keep warm off heat.",
                "Step 2: Sear ham and toast bread. Brown ham slices 1 minute per side in a lightly oiled skillet. Toast split brioche/muffins until crisp golden.",
                "Step 3: Simmer poaching water. Bring 3 inches of water with white wine vinegar to a gentle bare simmer (tiny lazy bubbles, not rolling boil).",
                "Step 4: Poach eggs. Crack each egg into a ramekin, slip gently into the water, and poach 3 minutes until whites set firmly while yolks stay fluid. Lift out with a slotted spoon and blot gently on towels.",
                "Step 5: Assemble and serve immediately. Top each toasted half with warm ham and a poached egg, drape lavishly with glossy hollandaise, and scatter with snipped chives."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch"
                ],
                "cookingMethods": [
                  "poaching",
                  "emulsify",
                  "pan-frying"
                ]
              },
              "allergens": [
                "egg",
                "dairy",
                "wheat"
              ],
              "elementalProperties": {
                "Fire": 0.24,
                "Water": 0.285,
                "Earth": 0.275,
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
                "calories": 903,
                "proteinG": 35,
                "carbsG": 30,
                "fatG": 72,
                "fiberG": 1
              },
              "alchemicalProperties": {
                "Spirit": 3.37,
                "Essence": 4.3,
                "Matter": 3.89,
                "Substance": 3.95
              },
              "thermodynamicProperties": {
                "heat": 0.0686,
                "entropy": 0.3534,
                "reactivity": 2.6303,
                "gregsEnergy": -0.8609,
                "kalchm": 0.7089,
                "monica": -0.9513
              },
              "substitutions": [
                {
                  "originalIngredient": "ham",
                  "substituteOptions": [
                    "smoked salmon for Eggs Royale",
                    "wilted spinach for Eggs Florentine"
                  ]
                },
                {
                  "originalIngredient": "brioche",
                  "substituteOptions": [
                    "split toasted english muffins"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-denver-omelette",
              "name": "Denver Omelette",
              "description": "Hearty classic diner (Western) omelette folded over sweet sautéed onions, crisp red and green bell peppers, savory diced ham, and melted sharp cheddar cheese.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 6,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Beaten until smooth and airy."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "ham",
                  "notes": "Diced into neat 1/3-inch cubes."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "green bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "red bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "yellow onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, freshly grated."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Divided for cooking filling and eggs."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "whole milk",
                  "notes": "Lightens the egg texture."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Plus freshly cracked black pepper."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "chives",
                  "notes": "Finely snipped garnish."
                }
              ],
              "instructions": [
                "Step 1: Sauté filling. Melt 1 tbsp butter in a 10-inch nonstick skillet over medium heat. Cook ham, bell peppers, and onion 4 to 5 minutes until ham browns lightly and vegetables soften. Transfer to a bowl.",
                "Step 2: Whisk eggs. Beat eggs with milk, salt, and black pepper until thoroughly homogenized.",
                "Step 3: Cook omelette sheet. Melt remaining 1 tbsp butter over medium-low heat. Pour in eggs; gently push cooked edges inward while tilting raw egg toward the pan sides until softly set on the bottom and lightly moist on top (about 2 minutes).",
                "Step 4: Fill and fold. Scatter cooked ham-pepper filling and grated cheddar across half the omelette. Cover 30 seconds so cheese begins melting, then fold cleanly into a crescent.",
                "Step 5: Slide onto warm plates, scatter with chives, and serve with buttered toast."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch"
                ],
                "cookingMethods": [
                  "sautéing",
                  "pan-frying"
                ]
              },
              "allergens": [
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.22,
                "Water": 0.31,
                "Earth": 0.32,
                "Air": 0.15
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
                "calories": 609,
                "proteinG": 38,
                "carbsG": 9,
                "fatG": 47,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 3.03,
                "Essence": 5.06,
                "Matter": 4.96,
                "Substance": 4.85
              },
              "thermodynamicProperties": {
                "heat": 0.0377,
                "entropy": 0.289,
                "reactivity": 2.0975,
                "gregsEnergy": -0.5684,
                "kalchm": 0.0176,
                "monica": -0.0671
              },
              "substitutions": [
                {
                  "originalIngredient": "ham",
                  "substituteOptions": [
                    "cooked bacon",
                    "sautéed mushrooms"
                  ]
                },
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "american cheese",
                    "monterey jack"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-crispy-belgian-waffles",
              "name": "Crispy Belgian Waffles",
              "description": "Deep-pocketed brunch waffles made shatteringly crisp outside and cloud-light inside by folding whipped egg whites into tangy buttermilk batter enriched with melted butter and vanilla.",
              "details": {
                "cuisine": "American",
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
                  "amount": 2,
                  "unit": "cups",
                  "name": "all-purpose flour",
                  "notes": "Sifted for light batter."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "cornstarch",
                  "notes": "Secret to long-lasting crisp waffle exterior."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "baking powder",
                  "notes": "Primary leavening."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "baking soda",
                  "notes": "Reacts with buttermilk for loft."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Balances sweetness."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "granulated sugar",
                  "notes": "Helps golden caramelization."
                },
                {
                  "amount": 1.75,
                  "unit": "cups",
                  "name": "buttermilk",
                  "notes": "Room temperature."
                },
                {
                  "amount": 2,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Separated into yolks and whites (whip whites to stiff peaks)."
                },
                {
                  "amount": 6,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Melted and cooled slightly."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "vanilla extract",
                  "notes": "Pure vanilla."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "maple syrup",
                  "notes": "Warm pure maple syrup for serving."
                }
              ],
              "instructions": [
                "Step 1: Preheat waffle iron to medium-high heat so grids are evenly piping hot.",
                "Step 2: Whisk dry ingredients. Combine flour, cornstarch, baking powder, baking soda, salt, and sugar in a large bowl.",
                "Step 3: Combine wet base. Whisk buttermilk, egg yolks, melted butter, and vanilla together. Pour into dry ingredients and stir just until combined with small lumps intact.",
                "Step 4: Whip and fold egg whites. Beat egg whites with a whisk or mixer to glossy stiff peaks. Gently fold whites into the batter in two additions to preserve airy volume.",
                "Step 5: Bake until crisp. Lightly grease the hot waffle iron, pour in batter to fill grids cleanly, close lid, and cook 4 to 5 minutes until steam slows and waffles release deeply golden and crisp. Serve straight away with butter and warm maple syrup."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch"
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
                "Fire": 0.1809,
                "Water": 0.2627,
                "Earth": 0.3982,
                "Air": 0.1582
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
                "calories": 606,
                "proteinG": 13,
                "carbsG": 89,
                "fatG": 22,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 2.27,
                "Essence": 3.13,
                "Matter": 4.84,
                "Substance": 4.62
              },
              "thermodynamicProperties": {
                "heat": 0.0288,
                "entropy": 0.3565,
                "reactivity": 1.3274,
                "gregsEnergy": -0.4443,
                "kalchm": 0.0001,
                "monica": -0.0361
              },
              "substitutions": [
                {
                  "originalIngredient": "buttermilk",
                  "substituteOptions": [
                    "whole milk mixed with 1.5 tbsp lemon juice"
                  ]
                },
                {
                  "originalIngredient": "maple syrup",
                  "substituteOptions": [
                    "honey",
                    "berry compote"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-bacon-egg-and-cheese-biscuit",
              "name": "Bacon, Egg, and Cheese Biscuit",
              "description": "Handheld Southern diner staple tucking smoky crisp bacon, a plush folded butter-cooked egg, and melted sharp cheddar inside a flaky golden homemade buttermilk biscuit.",
              "details": {
                "cuisine": "American",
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
                  "amount": 2,
                  "unit": "cups",
                  "name": "all-purpose flour",
                  "notes": "Chilled briefly for extra-flaky biscuit layers."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "baking powder",
                  "notes": "Delivers dramatic biscuit rise."
                },
                {
                  "amount": 0.75,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Even seasoning."
                },
                {
                  "amount": 7,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "6 tbsp cold cubed for biscuits, 1 tbsp for folding eggs."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "buttermilk",
                  "notes": "Ice cold."
                },
                {
                  "amount": 8,
                  "unit": "slices",
                  "name": "bacon",
                  "notes": "Thick-cut bacon cooked crisp."
                },
                {
                  "amount": 4,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Whisked lightly for soft folded squares."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, sliced."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "black pepper",
                  "notes": "Freshly cracked."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 425°F (220°C). Whisk flour, baking powder, and salt. Cut 6 tbsp cold cubed butter into the flour until pea-sized flakes form.",
                "Step 2: Mix and fold biscuits. Stir in cold buttermilk gently just until cohesive. Pat into a rectangle, fold in thirds twice for flaky layers, pat 3/4 inch thick, and cut 4 large rounds.",
                "Step 3: Bake biscuits on a parchment-lined sheet 12 to 15 minutes until tall and golden brown.",
                "Step 4: Crisp bacon in a skillet over medium heat 8 minutes; drain flat. Wipe skillet, melt 1 tbsp butter over medium-low heat, and cook seasoned egg into 4 neat folded pillows.",
                "Step 5: Split warm biscuits, lay sharp cheddar directly on hot bottoms to melt, stack folded egg and crisscrossed crispy bacon on top, cap, and serve hot."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "sandwich"
                ],
                "cookingMethods": [
                  "baking",
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.2656,
                "Water": 0.2378,
                "Earth": 0.3367,
                "Air": 0.1599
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
                "calories": 903,
                "proteinG": 42,
                "carbsG": 54,
                "fatG": 57,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 2.82,
                "Essence": 3.27,
                "Matter": 4.11,
                "Substance": 4.15
              },
              "thermodynamicProperties": {
                "heat": 0.0533,
                "entropy": 0.3994,
                "reactivity": 1.8217,
                "gregsEnergy": -0.6742,
                "kalchm": 0.0073,
                "monica": -0.0753
              },
              "substitutions": [
                {
                  "originalIngredient": "bacon",
                  "substituteOptions": [
                    "pork sausage patties",
                    "sliced ham"
                  ]
                },
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "american cheese"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-corned-beef-hash-and-eggs",
              "name": "Corned Beef Hash and Eggs",
              "description": "Crispy-crusted cast-iron diner breakfast marrying browned diced corned beef, golden Yukon gold potatoes, sweet onion, bell pepper, garlic, thyme, and runny sunny-side eggs.",
              "details": {
                "cuisine": "American",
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
                  "amount": 12,
                  "unit": "oz",
                  "name": "beef",
                  "notes": "Cooked corned beef brisket, finely diced into 1/2-inch cubes."
                },
                {
                  "amount": 1.25,
                  "unit": "lbs",
                  "name": "yukon gold potatoes",
                  "notes": "Finely diced into 1/2-inch cubes and par-steamed or microwaved 4 minutes for fast crisping."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "red bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 4,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Cooked sunny-side up or over-easy right on top."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Helps form an unbeatable brown crust."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Prevents scorching."
                },
                {
                  "amount": 2,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "thyme",
                  "notes": "Fresh leaves."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "worcestershire sauce",
                  "notes": "Savory diner glaze."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "paprika",
                  "notes": "Warm color."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "parsley",
                  "notes": "Chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Crisp the potatoes. Warm olive oil and butter in a wide cast-iron skillet over medium-high heat. Add par-cooked potato cubes in an even layer and cook undisturbed 5 minutes until golden brown underneath.",
                "Step 2: Add aromatics and corned beef. Toss in onion, red bell pepper, paprika, and thyme; cook 4 minutes until tender. Add garlic and diced corned beef, splashing with Worcestershire sauce.",
                "Step 3: Press and crust. Flatten the hash firmly into a cake with a spatula and let sear untouched 5 minutes until a rich crunchy bottom crust develops; flip sections to crisp throughout.",
                "Step 4: Nest eggs on top. Make 4 shallow wells in the hash, crack an egg into each, cover skillet briefly, and cook 3 to 4 minutes until whites set while yolks stay silky and runny.",
                "Step 5: Season generously with cracked black pepper and chopped parsley; serve straight from the skillet."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch"
                ],
                "cookingMethods": [
                  "pan-frying",
                  "searing"
                ]
              },
              "allergens": [
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.3042,
                "Water": 0.2417,
                "Earth": 0.2725,
                "Air": 0.1816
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
                "calories": 540,
                "proteinG": 33,
                "carbsG": 37,
                "fatG": 29,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 3.86,
                "Essence": 5.13,
                "Matter": 5.62,
                "Substance": 5.29
              },
              "thermodynamicProperties": {
                "heat": 0.0535,
                "entropy": 0.339,
                "reactivity": 1.9983,
                "gregsEnergy": -0.6238,
                "kalchm": 0.0074,
                "monica": -0.0635
              },
              "substitutions": [
                {
                  "originalIngredient": "beef",
                  "substituteOptions": [
                    "leftover roast beef",
                    "diced ham"
                  ]
                },
                {
                  "originalIngredient": "yukon gold potatoes",
                  "substituteOptions": [
                    "russet potatoes"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-homemade-cinnamon-rolls",
              "name": "Homemade Cinnamon Rolls",
              "description": "Pillowy enriched brioche-style yeast dough swirled generously with dark brown sugar, warm cinnamon, and soft butter, baked tender golden and blanketed in tangy vanilla cream cheese frosting.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 35,
                "cookTimeMinutes": 25,
                "baseServingSize": 8,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 3,
                  "unit": "cups",
                  "name": "all-purpose flour",
                  "notes": "Plus light dusting for rolling."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "whole milk",
                  "notes": "Warmed gently to 105°F (40°C)."
                },
                {
                  "amount": 2.25,
                  "unit": "tsp",
                  "name": "active dry yeast",
                  "notes": "One standard packet."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "granulated sugar",
                  "notes": "Sweetens dough gently."
                },
                {
                  "amount": 1,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Room temperature, enriches crumb."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "unsalted butter",
                  "notes": "Softened, divided: 4 tbsp dough, 3 tbsp filling, 1 tbsp frosting."
                },
                {
                  "amount": 0.67,
                  "unit": "cup",
                  "name": "brown sugar",
                  "notes": "Dark brown sugar for gooey swirl."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "ground cinnamon",
                  "notes": "Generous fragrant warmth."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cream cheese",
                  "notes": "Softened for classic tangy frosting."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "powdered sugar",
                  "notes": "Whisked into frosting until glossy."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "vanilla extract",
                  "notes": "Pure vanilla."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Sharpens sweetness."
                }
              ],
              "instructions": [
                "Step 1: Proof yeast and mix dough. Bloom yeast with 1 tsp sugar in warm milk 5 minutes until foamy. Beat in remaining sugar, egg, and 4 tbsp softened butter. Mix in flour and salt, then knead 6 minutes until supple and elastic.",
                "Step 2: First rise. Cover dough in a greased bowl and let rise in a warm spot 60 minutes until doubled.",
                "Step 3: Roll and fill. Roll dough on a lightly floured surface into a 12x18-inch rectangle. Spread 3 tbsp softened butter evenly across the surface, leaving a 1/2-inch top edge. Mix brown sugar and cinnamon and pat evenly over the butter.",
                "Step 4: Shape and second rise. Roll tightly from the long side into a snug log; pinch seam closed. Slice cleanly into 8 thick rolls using unflavored dental floss or a serrated knife. Arrange in a buttered 9x13-inch dish and rise covered 30 minutes until puffy.",
                "Step 5: Bake at 350°F (175°C) for 22 to 26 minutes until lightly golden and centers bounce softly.",
                "Step 6: Beat softened cream cheese, 1 tbsp butter, powdered sugar, and vanilla until fluffy. Spread lavishly over warm rolls so it melts into every swirl and serve immediately."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch",
                  "dessert"
                ],
                "cookingMethods": [
                  "kneading",
                  "baking"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.2167,
                "Water": 0.25,
                "Earth": 0.3875,
                "Air": 0.1458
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
                "calories": 504,
                "proteinG": 7,
                "carbsG": 85,
                "fatG": 14,
                "fiberG": 3
              },
              "alchemicalProperties": {
                "Spirit": 2.54,
                "Essence": 3.51,
                "Matter": 5.14,
                "Substance": 5
              },
              "thermodynamicProperties": {
                "heat": 0.0312,
                "entropy": 0.3654,
                "reactivity": 1.4369,
                "gregsEnergy": -0.4939,
                "kalchm": 0.0001,
                "monica": -0.0355
              },
              "substitutions": [
                {
                  "originalIngredient": "brown sugar",
                  "substituteOptions": [
                    "dark muscovado sugar"
                  ]
                },
                {
                  "originalIngredient": "cream cheese",
                  "substituteOptions": [
                    "mascarpone"
                  ]
                }
              ]
            },
            {
              "id": "american-breakfast-all-bagel-with-lox-and-cream-cheese",
              "name": "Bagel with Lox and Cream Cheese",
              "description": "Classic New York appetizing counter breakfast pairing chewy toasted bread/bagel halves slathered thickly with whipped cream cheese, silky cold-smoked salmon, briny capers, red onion, tomato, lemon, and fresh dill.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 4,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "white bread",
                  "notes": "Use 2 chewy New York bagels split horizontally (toasted lightly)."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "smoked salmon",
                  "notes": "Silky cold-smoked Nova lox slices."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cream cheese",
                  "notes": "Softened full-fat schmear."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "tomato",
                  "notes": "Thin ripe slices."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "red onion",
                  "notes": "Paper-thin shaved rings."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "capers",
                  "notes": "Drained."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "dill",
                  "notes": "Fresh feathery fronds."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Squeezed lightly over the salmon."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "black pepper",
                  "notes": "Freshly cracked."
                }
              ],
              "instructions": [
                "Step 1: Slice bagels (or thick white rounds) cleanly in half horizontally.",
                "Step 2: Toast lightly until edges turn crisp golden while centers stay pillowy warm.",
                "Step 3: Whip softened cream cheese briefly with a fork so it spreads generously without tearing.",
                "Step 4: Layer generously. Spread a thick schmear over each warm cut face. Shingle silky smoked salmon ribbons across the cheese, followed by tomato slices, shaved red onion rings, and scattered capers.",
                "Step 5: Brighten with a quick squeeze of fresh lemon juice, cracked black pepper, and fresh dill fronds. Serve open-faced immediately."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch",
                  "lunch"
                ],
                "cookingMethods": [
                  "raw"
                ]
              },
              "allergens": [
                "fish",
                "dairy",
                "wheat"
              ],
              "elementalProperties": {
                "Fire": 0.2333,
                "Water": 0.3,
                "Earth": 0.2778,
                "Air": 0.1889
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
                "calories": 628,
                "proteinG": 28,
                "carbsG": 74,
                "fatG": 14,
                "fiberG": 6
              },
              "alchemicalProperties": {
                "Spirit": 3.26,
                "Essence": 3.88,
                "Matter": 3.15,
                "Substance": 2.91
              },
              "thermodynamicProperties": {
                "heat": 0.0932,
                "entropy": 0.3315,
                "reactivity": 2.9218,
                "gregsEnergy": -0.8753,
                "kalchm": 10.9182,
                "monica": 0.1253
              },
              "substitutions": [
                {
                  "originalIngredient": "cream cheese",
                  "substituteOptions": [
                    "labneh",
                    "goat cheese"
                  ]
                },
                {
                  "originalIngredient": "dill",
                  "substituteOptions": [
                    "chives"
                  ]
                }
              ]
            }
        ],
      spring: [
        {
          "name": "Authentic Spring Vegetable Frittata",
          "description": "A structurally sound, baked Italian-American egg dish. The key is to pre-cook the water-heavy spring vegetables to prevent a soggy frittata, then bake it gently so the eggs form a tender, custardy matrix rather than a rubbery sponge.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 8,
              "unit": "large",
              "name": "eggs",
              "notes": "Ideally farm-fresh."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "heavy cream or whole milk",
              "notes": "Provides a softer curd."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "asparagus",
              "notes": "Cut into 1-inch pieces."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "leeks",
              "notes": "White and light green parts only, washed thoroughly and sliced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh peas",
              "notes": "Shelled."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fontina or gruyere cheese",
              "notes": "Grated. Good melting cheese."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "For sautéing."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "fresh chives",
              "notes": "Chopped."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            }
          ],
          "instructions": [
            "Step 1: Preheat oven to 375°F (190°C).",
            "Step 2: Prepare the egg base. In a large bowl, whisk the eggs, cream, salt, pepper, and half of the grated cheese until frothy. Set aside.",
            "Step 3: Sauté the vegetables. In a 10-inch oven-safe skillet (cast iron or non-stick), heat the olive oil over medium heat. Add the leeks and sauté until soft (4 mins). Add the asparagus and peas, cooking for another 3 minutes until bright green but still crisp.",
            "Step 4: Combine. Pour the egg mixture evenly over the vegetables in the skillet. Do not stir. Let it cook undisturbed on the stovetop for 3-4 minutes until the edges just begin to pull away from the pan.",
            "Step 5: Top and Bake. Sprinkle the remaining cheese and the fresh chives over the top. Transfer the entire skillet to the preheated oven.",
            "Step 6: Bake for 12-15 minutes, or until the center is just barely set and the top is slightly puffed and golden. It should not jiggle as liquid, but it should not be rock hard.",
            "Step 7: Serve warm or at room temperature. Slide a spatula around the edges to release it, then cut into wedges."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch",
              "lunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "sautéing",
              "baking"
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
              "Sun"
            ],
            "signs": [
              "Taurus",
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 18,
            "carbsG": 8,
            "fatG": 24,
            "fiberG": 2,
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

          alchemicalProperties: {"Spirit":1.73,"Essence":2.79,"Matter":3.72,"Substance":3.69},
          thermodynamicProperties: {"heat":0.0251,"entropy":0.3301,"reactivity":1.52,"gregsEnergy":-0.4767,"kalchm":0.0028,"monica":0.7162},
          "substitutions": [
            {
              "originalIngredient": "fontina cheese",
              "substituteOptions": [
                "cheddar",
                "goat cheese crumbles"
              ]
            },
            {
              "originalIngredient": "heavy cream",
              "substituteOptions": [
                "unsweetened almond milk (will be slightly less rich)"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Berry Breakfast Smoothie Bowl",
          "description": "A modern, nutrient-dense breakfast utilizing high-speed mechanical blending to emulsify frozen fruit into a thick, ice-cream-like suspension. The alchemy here is purely physical, focusing on low water content to maintain structural viscosity, topped with varied textural crunch.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 0,
            "baseServingSize": 1,
            "spiceLevel": "None",
            "season": [
              "summer",
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "frozen mixed berries",
              "notes": "Must be completely frozen for the thick texture."
            },
            {
              "amount": 0.5,
              "unit": "whole",
              "name": "banana",
              "notes": "Sliced and frozen. Provides the creamy emulsion base."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "almond milk or oat milk",
              "notes": "Use the absolute minimum required to get the blender blades spinning."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "chia seeds",
              "notes": "Blended in for thickening and omega-3s."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "granola",
              "notes": "For topping."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "fresh berries",
              "notes": "For topping."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "coconut flakes",
              "notes": "Unsweetened, for topping."
            }
          ],
          "instructions": [
            "Step 1: Chill the bowl. Place your serving bowl in the freezer for 5 minutes.",
            "Step 2: Load the blender. Place the frozen berries, frozen banana, and chia seeds into a high-powered blender.",
            "Step 3: The Blend. Add only 2 tablespoons of the milk to start. Begin blending on a low speed, using a tamper tool to push the fruit down into the blades.",
            "Step 4: Adjust consistency. Gradually increase the speed, adding tiny splashes of milk only if the blades stall completely. The goal is a thick, sorbet-like consistency, not a drinkable liquid.",
            "Step 5: Assemble. Scrape the thick smoothie into the chilled bowl.",
            "Step 6: Garnish. Immediately arrange the granola, fresh berries, and coconut flakes in neat lines across the top. Serve immediately before it melts."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "snack",
              "vegan",
              "raw"
            ],
            "cookingMethods": [
              "blending"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.6,
            "Earth": 0.2,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Mercury"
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
            "calories": 350,
            "proteinG": 8,
            "carbsG": 55,
            "fatG": 12,
            "fiberG": 14,
            "sodiumMg": 85,
            "sugarG": 28,
            "vitamins": [
              "Vitamin C",
              "Antioxidants"
            ],
            "minerals": [
              "Manganese",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":1.7,"Essence":2.46,"Matter":2.6,"Substance":2.49},
          thermodynamicProperties: {"heat":0.04,"entropy":0.2654,"reactivity":1.9804,"gregsEnergy":-0.4857,"kalchm":0.1941,"monica":0.111},
          "substitutions": [
            {
              "originalIngredient": "banana",
              "substituteOptions": [
                "frozen mango",
                "frozen avocado chunks (for lower sugar)"
              ]
            },
            {
              "originalIngredient": "almond milk",
              "substituteOptions": [
                "coconut water",
                "regular milk"
              ]
            }
          ]
        },
      ],
      autumn: [
        {
          "name": "Pumpkin Spice Oatmeal",
          "description": "A rapid, warming autumnal breakfast. It leverages the gelatinous properties of rolled oats cooked in milk, enriched with pumpkin puree and the classic American spice blend, providing sustained, grounding energy.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 5,
            "cookTimeMinutes": 10,
            "baseServingSize": 2,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "old-fashioned rolled oats",
              "notes": "Do not use quick oats, they turn to mush."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "whole milk or almond milk",
              "notes": "For a creamier texture than water."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "pure pumpkin puree",
              "notes": "Stirred in during cooking."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "maple syrup",
              "notes": "Adjust to taste."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "pumpkin pie spice",
              "notes": "A blend of cinnamon, ginger, nutmeg, and cloves."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "vanilla extract",
              "notes": "For aroma."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "salt",
              "notes": "Essential to make the oats taste savory, not flat."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "chopped pecans or walnuts",
              "notes": "For garnish."
            }
          ],
          "instructions": [
            "Step 1: Combine liquids. In a medium saucepan, combine the milk, pumpkin puree, maple syrup, pumpkin pie spice, vanilla, and salt. Whisk until the pumpkin is dissolved.",
            "Step 2: Add oats. Stir in the rolled oats.",
            "Step 3: Simmer. Place the saucepan over medium heat and bring to a gentle boil.",
            "Step 4: Cook. Reduce the heat to low and simmer, stirring frequently, for 5-7 minutes. The starches will release, and the mixture will become thick and creamy.",
            "Step 5: Rest. Remove from heat, cover, and let sit for 2 minutes to allow the oats to absorb the remaining liquid.",
            "Step 6: Serve hot, topped with chopped nuts, an extra drizzle of maple syrup, and a splash of cold milk if desired."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "vegetarian"
            ],
            "cookingMethods": [
              "simmering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.4,
            "Earth": 0.4,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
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
            "calories": 280,
            "proteinG": 9,
            "carbsG": 42,
            "fatG": 8,
            "fiberG": 6,
            "sodiumMg": 150,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Vitamin B1"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":1.81,"Essence":2.8,"Matter":3.61,"Substance":3.28},
          thermodynamicProperties: {"heat":0.0293,"entropy":0.2704,"reactivity":1.3715,"gregsEnergy":-0.3415,"kalchm":0.0103,"monica":-0.0188},
          "substitutions": [
            {
              "originalIngredient": "old-fashioned rolled oats",
              "substituteOptions": [
                "steel-cut oats (require longer cooking time)",
                "quinoa flakes"
              ]
            },
            {
              "originalIngredient": "whole milk",
              "substituteOptions": [
                "oat milk",
                "water (less creamy)"
              ]
            }
          ]
        },
      ],
      winter: [
        {
          "name": "Cranberry Orange Breakfast Bread",
          "description": "A sweet, tart, quick bread relying on the chemical leavening of baking powder and baking soda, balanced by the acidity of fresh cranberries and orange juice. The structural matrix is a simple muffin method.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 55,
            "baseServingSize": 10,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Sifted."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For structure and sweetness."
            },
            {
              "amount": 1.5,
              "unit": "tsp",
              "name": "baking powder",
              "notes": "Primary leavening."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "Secondary leavening."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Enhances flavor."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "orange juice",
              "notes": "Freshly squeezed."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "orange zest",
              "notes": "Essential for the citrus aroma."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "neutral oil",
              "notes": "Provides a moist crumb."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "Binder."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "fresh cranberries",
              "notes": "Coarsely chopped."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "chopped pecans",
              "notes": "Optional, for crunch."
            }
          ],
          "instructions": [
            "Step 1: Preheat oven to 350°F (175°C). Grease a 9x5 inch loaf pan.",
            "Step 2: In a large bowl, whisk together the flour, sugar, baking powder, baking soda, and salt.",
            "Step 3: In a separate bowl, whisk together the orange juice, orange zest, oil, and egg until smooth.",
            "Step 4: Pour the wet ingredients into the dry ingredients. Stir with a spatula just until moistened. Do not overmix.",
            "Step 5: Gently fold in the cranberries and pecans.",
            "Step 6: Pour the batter into the prepared loaf pan.",
            "Step 7: Bake for 55-60 minutes, or until a toothpick inserted into the center comes out clean.",
            "Step 8: Cool in the pan for 10 minutes before transferring to a wire rack to cool completely."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "snack",
              "baking"
            ],
            "cookingMethods": [
              "baking",
              "mixing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.2,
            "Earth": 0.4,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Sun",
              "Mercury"
            ],
            "signs": [
              "Leo",
              "Sagittarius"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 240,
            "proteinG": 3,
            "carbsG": 38,
            "fatG": 8,
            "fiberG": 2,
            "sodiumMg": 210,
            "sugarG": 20,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":2.85,"Essence":4.25,"Matter":4.85,"Substance":4.24},
          thermodynamicProperties: {"heat":0.0408,"entropy":0.2782,"reactivity":1.6066,"gregsEnergy":-0.4062,"kalchm":0.0096,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "cranberries",
              "substituteOptions": [
                "blueberries",
                "tart cherries"
              ]
            },
            {
              "originalIngredient": "pecans",
              "substituteOptions": [
                "walnuts",
                "pumpkin seeds"
              ]
            }
          ]
        },
      ],
    },
    lunch: {
      all: [
        {
          "name": "Authentic Classic Cheeseburger",
          "description": "The masterpiece of American fast-casual gastronomy. It relies on the 'smash' technique: aggressively pressing a high-fat ground beef puck onto a screaming hot steel griddle to maximize the Maillard reaction, sealing the juices under a crusted, lacquered surface, topped with hyper-melting American cheese.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 6,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer",
              "spring",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 600,
              "unit": "g",
              "name": "ground beef (80/20 chuck)",
              "notes": "Must be at least 20% fat. Do not use lean beef. Formed into 4 loose, 150g balls. Kept cold."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kosher salt",
              "notes": "Applied right before smashing, never mixed into the meat."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Coarsely ground."
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "American cheese",
              "notes": "Essential for its emulsifying salts and perfect melt."
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "soft hamburger buns",
              "notes": "Potato or brioche rolls, buttered and toasted."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For toasting the buns."
            },
            {
              "amount": 4,
              "unit": "leaves",
              "name": "iceberg lettuce",
              "notes": "For structural crunch."
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "beefsteak tomato",
              "notes": "Thickly sliced."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "mayonnaise",
              "notes": "For the base sauce."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "ketchup",
              "notes": "For the base sauce."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "sweet pickle relish",
              "notes": "For the base sauce."
            }
          ],
          "instructions": [
            "Step 1: Prep the sauce. Mix the mayonnaise, ketchup, and pickle relish to create the 'secret sauce'.",
            "Step 2: Toast the buns. Butter the cut sides of the buns. Toast them on a hot skillet until golden brown and crispy. Set aside.",
            "Step 3: Heat the griddle. Heat a cast-iron skillet or griddle over medium-high until it is smoking hot. Do not add oil; the fat in the meat is enough.",
            "Step 4: The Smash. Place a loose ball of cold ground beef onto the dry, hot griddle. Immediately press it down violently with a heavy, stiff spatula until it is a flat, 1/3-inch thick patty. Use a rolling pin handle on top of the spatula for extra leverage if needed.",
            "Step 5: Season. Liberally season the raw, smashed top side with salt and pepper.",
            "Step 6: The Sear. Let it cook undisturbed for exactly 2 to 2.5 minutes. You should see a dark, crusty lace forming around the edges.",
            "Step 7: The Flip & Cheese. Use a sharp metal spatula to forcefully scrape underneath the patty, ensuring you retain the crust. Flip it. Immediately place a slice of American cheese on the hot crust.",
            "Step 8: Melt. Cook for 1 more minute until the cheese sags and melts. Remove from heat.",
            "Step 9: Assemble. Spread the sauce on the bottom bun. Add the lettuce, then the tomato. Place the hot, cheesy patty on top. Crown with the top bun and serve immediately."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "bbq",
              "fast food"
            ],
            "cookingMethods": [
              "searing",
              "smashing"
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
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 680,
            "proteinG": 32,
            "carbsG": 35,
            "fatG": 45,
            "fiberG": 2,
            "sodiumMg": 1100,
            "sugarG": 8,
            "vitamins": [
              "Vitamin B12",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":3.1,"Essence":3.77,"Matter":5.0,"Substance":4.69},
          thermodynamicProperties: {"heat":0.0506,"entropy":0.379,"reactivity":1.6408,"gregsEnergy":-0.5712,"kalchm":0.0011,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "ground beef (80/20)",
              "substituteOptions": [
                "ground turkey (requires added fat)",
                "Beyond/Impossible meat (vegan)"
              ]
            },
            {
              "originalIngredient": "American cheese",
              "substituteOptions": [
                "Cheddar cheese",
                "Pepper Jack",
                "vegan cheese slice"
              ]
            }
          ]
        },
        {
          "name": "Authentic Cobb Salad",
          "description": "An organized, high-protein American culinary invention from the Brown Derby in Hollywood. The defining characteristic is its presentation: ingredients are chopped into uniform, bite-sized pieces and arranged in distinct, meticulous rows over a bed of crisp greens, mixed only at the moment of dining.",
          "details": {
            "cuisine": "American (Californian)",
            "prepTimeMinutes": 25,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "spring",
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "head",
              "name": "iceberg lettuce",
              "notes": "Chopped."
            },
            {
              "amount": 1,
              "unit": "head",
              "name": "romaine lettuce",
              "notes": "Chopped."
            },
            {
              "amount": 0.5,
              "unit": "bunch",
              "name": "watercress",
              "notes": "Chopped. Essential for a peppery bite."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "roasted chicken breast",
              "notes": "Cold, diced into 1/2-inch cubes."
            },
            {
              "amount": 6,
              "unit": "slices",
              "name": "bacon",
              "notes": "Fried until crispy, crumbled."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Hard-boiled, peeled, and chopped."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "tomatoes",
              "notes": "Seeded and diced."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "Hass avocado",
              "notes": "Peeled and diced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "Roquefort or blue cheese",
              "notes": "Crumbled."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "red wine vinegar",
              "notes": "For the dressing."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Dijon mustard",
              "notes": "For the dressing."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "For the dressing."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "Worcestershire sauce",
              "notes": "For the dressing."
            },
            {
              "amount": 1,
              "unit": "clove",
              "name": "garlic",
              "notes": "Minced, for the dressing."
            }
          ],
          "instructions": [
            "Step 1: Make the vinaigrette. In a jar, combine the red wine vinegar, Dijon mustard, Worcestershire sauce, minced garlic, a pinch of salt, and pepper. Shake well. Add the olive oil and shake violently to emulsify. Set aside.",
            "Step 2: Prepare the base. Mix the chopped iceberg, romaine, and watercress together. Lay this green foundation flat on a very large, wide serving platter.",
            "Step 3: The Architecture. Arrange the remaining ingredients on top of the greens in tight, distinct, parallel stripes across the platter. A traditional order is: Tomatoes, Chicken, Bacon, Avocado, Hard-boiled Eggs, and Roquefort cheese.",
            "Step 4: Presentation. Serve the platter to the table fully composed to showcase the architecture.",
            "Step 5: The Toss. Just before eating, drizzle the dressing generously over the top and use salad tongs to vigorously toss and combine all the ingredients together."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "salad",
              "low carb"
            ],
            "cookingMethods": [
              "chopping",
              "boiling",
              "frying",
              "emulsifying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.4,
            "Earth": 0.35,
            "Air": 0.15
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
            "calories": 580,
            "proteinG": 35,
            "carbsG": 12,
            "fatG": 45,
            "fiberG": 5,
            "sodiumMg": 850,
            "sugarG": 4,
            "vitamins": [
              "Vitamin A",
              "Vitamin K",
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":4.64,"Essence":6.64,"Matter":6.08,"Substance":5.57},
          thermodynamicProperties: {"heat":0.0585,"entropy":0.2898,"reactivity":2.3422,"gregsEnergy":-0.6203,"kalchm":0.4279,"monica":1.294},
          "substitutions": [
            {
              "originalIngredient": "roasted chicken breast",
              "substituteOptions": [
                "turkey breast",
                "chickpeas (vegan)"
              ]
            },
            {
              "originalIngredient": "Roquefort cheese",
              "substituteOptions": [
                "feta cheese",
                "vegan blue cheese crumble"
              ]
            },
            {
              "originalIngredient": "bacon",
              "substituteOptions": [
                "turkey bacon",
                "coconut bacon (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic New England Clam Chowder",
          "description": "A restorative, elemental stew born of the harsh North Atlantic coast.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 45,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "kg",
              "name": "clams",
              "notes": "Steamed."
            }
          ],
          "instructions": [
            "Step 1: Steam clams.",
            "Step 2: Render salt pork.",
            "Step 3: Sauté aromatics.",
            "Step 4: Simmer potatoes in clam broth.",
            "Step 5: Add dairy off heat."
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
            "Fire": 0.1,
            "Water": 0.5,
            "Earth": 0.35,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon"
            ],
            "signs": [
              "Cancer"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 22,
            "carbsG": 34,
            "fatG": 30,
            "fiberG": 4,
              "sodiumMg": 676,
              "sugarG": 11,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.35,"Essence":0.35,"Matter":0.35,"Substance":0.35},
          thermodynamicProperties: {"heat":0.0348,"entropy":0.1072,"reactivity":1.2857,"gregsEnergy":-0.103,"kalchm":1.0,"monica":-0.0188},
          "substitutions": []
        },
            {
              "id": "american-lunch-all-classic-grilled-cheese",
              "name": "Classic Grilled Cheese",
              "description": "The diner gold standard: golden butter-toasted sourdough crisped slowly over gentle heat around an irresistibly stretchy dual-cheese melt of sharp cheddar and creamy American cheese.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 5,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "sourdough bread",
                  "notes": "Cut 1/2 inch thick so crust crunches without crushing."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, freshly grated for even melting."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "american cheese",
                  "notes": "Delivers iconic smooth diner pull."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Softened for spreading edge-to-edge on the exterior."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Optional thin inside/outside smear for crisp golden crust."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "garlic",
                  "notes": "Tiny pinch minced inside or garlic powder optional.",
                  "optional": true
                }
              ],
              "instructions": [
                "Step 1: Butter the bread. Spread softened butter evenly right to the crust on one side of all 4 slices (optionally smear a whisper of mayonnaise on the opposite sides for extra diner richness).",
                "Step 2: Layer the cheeses. Lay 2 slices butter-side down on the board; layer American cheese and grated sharp cheddar evenly over both, then cap with remaining slices butter-side up.",
                "Step 3: Toast low and slow. Heat a heavy skillet or griddle over medium-low heat. Place sandwiches in the pan, press lightly with a spatula, and cook covered 3 to 4 minutes until deeply golden brown and cheese begins slumping.",
                "Step 4: Flip and finish. Flip carefully, uncover, and toast 2 to 3 minutes more until both sides shatter crisply and cheese melts seamlessly to the edges.",
                "Step 5: Rest 1 minute on a board, slice diagonally, and serve piping hot alongside tomato soup."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.2417,
                "Water": 0.2333,
                "Earth": 0.4,
                "Air": 0.125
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
                "calories": 554,
                "proteinG": 20,
                "carbsG": 34,
                "fatG": 38,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 1.73,
                "Essence": 2.36,
                "Matter": 3,
                "Substance": 2.7
              },
              "thermodynamicProperties": {
                "heat": 0.0392,
                "entropy": 0.2883,
                "reactivity": 1.3824,
                "gregsEnergy": -0.3594,
                "kalchm": 0.0496,
                "monica": -0.0866
              },
              "substitutions": [
                {
                  "originalIngredient": "sourdough bread",
                  "substituteOptions": [
                    "white sandwich bread",
                    "rye bread"
                  ]
                },
                {
                  "originalIngredient": "american cheese",
                  "substituteOptions": [
                    "gruyere",
                    "provolone cheese"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-chicken-noodle-soup",
              "name": "Chicken Noodle Soup",
              "description": "Restorative American kitchen staple of golden thyme-and-bay chicken broth packed with tender shredded chicken, sweet carrots, celery, onions, silky egg noodles, and bright fresh parsley and dill.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 30,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "chicken breast",
                  "notes": "Or boneless thighs, poached directly in the broth."
                },
                {
                  "amount": 8,
                  "unit": "cups",
                  "name": "chicken broth",
                  "notes": "Rich low-sodium broth."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "fresh wheat noodles",
                  "notes": "Wide egg noodles, cooked right in the simmering broth."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "carrots",
                  "notes": "Peeled and sliced into coins."
                },
                {
                  "amount": 1.25,
                  "unit": "cups",
                  "name": "celery",
                  "notes": "Sliced diagonally."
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
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Gives classic golden broth sheen."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "thyme",
                  "notes": "Fresh leaves or 1/2 tsp dried."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "parsley",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "dill",
                  "notes": "Fresh chopped dill lifts the broth brightly."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Bright finishing squeeze."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust to taste."
                }
              ],
              "instructions": [
                "Step 1: Sweat aromatics. Melt butter in a large soup pot over medium heat. Cook onion, carrots, and celery 6 to 7 minutes until lightly softened and sweet. Stir in garlic and thyme for 1 minute.",
                "Step 2: Poach chicken gently. Pour in chicken broth and salt; add whole chicken breasts. Bring to a gentle simmer (do not boil hard) and poach 15 minutes until internal temperature reaches 165°F (74°C).",
                "Step 3: Shred chicken. Transfer chicken to a bowl and shred into bite-sized ribbons using two forks.",
                "Step 4: Cook noodles. Return pot to a lively simmer, add wheat egg noodles, and cook 6 to 8 minutes until tender.",
                "Step 5: Finish and brighten. Return shredded chicken to the pot, turn off heat, and fold in fresh parsley, dill, lemon juice, and cracked black pepper. Serve steaming hot."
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
                  "poaching"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2115,
                "Water": 0.2615,
                "Earth": 0.3092,
                "Air": 0.2178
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
                "calories": 430,
                "proteinG": 45,
                "carbsG": 40,
                "fatG": 10,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 3.91,
                "Essence": 4.62,
                "Matter": 5.35,
                "Substance": 5.07
              },
              "thermodynamicProperties": {
                "heat": 0.0612,
                "entropy": 0.3698,
                "reactivity": 1.9514,
                "gregsEnergy": -0.6604,
                "kalchm": 0.0082,
                "monica": -0.0705
              },
              "substitutions": [
                {
                  "originalIngredient": "fresh wheat noodles",
                  "substituteOptions": [
                    "dried egg noodles",
                    "orzo pasta"
                  ]
                },
                {
                  "originalIngredient": "unsalted butter",
                  "substituteOptions": [
                    "olive oil"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-blt-sandwich",
              "name": "BLT Sandwich",
              "description": "The timeless triple-threat sandwich: thick-cut crispy bacon, ripe salted tomatoes, crisp cold lettuce, and creamy black-pepper mayonnaise stacked cleanly between golden toasted bread.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 8,
                  "unit": "slices",
                  "name": "bacon",
                  "notes": "Thick-cut smoked bacon cooked crisp and flat."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "white sandwich bread",
                  "notes": "Lightly toasted until crisp outside and soft inside."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "tomato",
                  "notes": "Thick ripe heirloom or beefsteak slices, salted lightly right before stacking."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "romaine lettuce",
                  "notes": "Crisp cold leaves patted completely dry."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Spread generously on both toasted inner faces."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "black pepper",
                  "notes": "Freshly cracked directly over the tomatoes."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "sea salt",
                  "notes": "Flaky salt wakes up tomato sweetness."
                }
              ],
              "instructions": [
                "Step 1: Crisp the bacon. Arrange bacon slices in a cold skillet and cook over medium heat 8 to 10 minutes, turning once, until deeply browned and crisp. Drain flat on paper towels.",
                "Step 2: Toast bread evenly. Toast slices to light golden brown so they stay crunchy without cutting the roof of your mouth.",
                "Step 3: Season the tomatoes. Slice tomatoes 1/4-inch thick, blot lightly on a towel, and sprinkle with flaky sea salt and cracked black pepper.",
                "Step 4: Layer cleanly. Spread mayonnaise edge-to-edge on all 4 warm slices (acts as a moisture barrier). Lay crisp dry lettuce on bottom slices, top with seasoned tomatoes, then shingle crispy bacon strips snugly on top.",
                "Step 5: Cap, press gently, slice diagonally into halves, and serve immediately."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.2714,
                "Water": 0.2571,
                "Earth": 0.3143,
                "Air": 0.1572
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
                "calories": 922,
                "proteinG": 48,
                "carbsG": 38,
                "fatG": 63,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 2.04,
                "Essence": 2.15,
                "Matter": 2.25,
                "Substance": 2.09
              },
              "thermodynamicProperties": {
                "heat": 0.0813,
                "entropy": 0.3491,
                "reactivity": 2.0252,
                "gregsEnergy": -0.6257,
                "kalchm": 0.7671,
                "monica": -1.1655
              },
              "substitutions": [
                {
                  "originalIngredient": "white sandwich bread",
                  "substituteOptions": [
                    "sourdough bread",
                    "whole grain bread"
                  ]
                },
                {
                  "originalIngredient": "romaine lettuce",
                  "substituteOptions": [
                    "iceberg lettuce"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-patty-melt",
              "name": "Patty Melt",
              "description": "Classic retro diner melt uniting a seared crispy-edged beef patty, jammy caramelized onions, and melted gruyere/Swiss cheese griddled inside golden buttered sandwich bread.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 25,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 10,
                  "unit": "oz",
                  "name": "ground beef",
                  "notes": "80/20 chuck, divided into two oval patties matching bread shape."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Thinly sliced into half-moons."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "sourdough bread",
                  "notes": "Marbled rye traditionally; sturdy sourdough works cleanly."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "gruyere",
                  "notes": "Sliced (or Swiss cheese)."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "1 tbsp for onions, 2 tbsp for griddling the melt."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Mixed with a splash of ketchup or mustard optional."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "worcestershire sauce",
                  "notes": "Savory glaze for the caramelized onions."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Seasons beef and onions."
                }
              ],
              "instructions": [
                "Step 1: Caramelize onions. Melt 1 tbsp butter in a skillet over medium-low heat. Cook sliced onions with a pinch of salt 15 to 18 minutes, stirring occasionally, until jammy and deep mahogany; splash with Worcestershire sauce and set aside.",
                "Step 2: Sear oval patties. Season beef patties with salt and pepper. Sear in the hot skillet over medium-high heat 2.5 minutes per side until well-crusted and just cooked through; transfer out and wipe skillet.",
                "Step 3: Assemble the melts. Butter the outer faces of all 4 bread slices. Stack cheese, warm seared patty, pile of caramelized onions, and more cheese between slices.",
                "Step 4: Griddle until crisp and molten. Cook sandwiches over medium-low heat 3 minutes per side until bread is deeply toasted and cheese melts richly around the patty.",
                "Step 5: Slice cleanly in half and serve hot with pickles."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying",
                  "searing"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.225,
                "Water": 0.225,
                "Earth": 0.4125,
                "Air": 0.1375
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
                "calories": 903,
                "proteinG": 46,
                "carbsG": 51,
                "fatG": 56,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 1.64,
                "Essence": 2.34,
                "Matter": 4.46,
                "Substance": 4.11
              },
              "thermodynamicProperties": {
                "heat": 0.0201,
                "entropy": 0.3553,
                "reactivity": 1.0605,
                "gregsEnergy": -0.3567,
                "kalchm": 0.0001,
                "monica": -0.0348
              },
              "substitutions": [
                {
                  "originalIngredient": "gruyere",
                  "substituteOptions": [
                    "provolone cheese",
                    "cheddar cheese"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-tuna-melt",
              "name": "Tuna Melt",
              "description": "Crisp golden diner classic pairing bright lemon-celery-dill tuna salad with juicy tomato slices and sharp bubbling cheddar toasted inside buttered sourdough bread.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 10,
                  "unit": "oz",
                  "name": "canned tuna",
                  "notes": "Albacore tuna in water or oil, drained very thoroughly."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "sourdough bread",
                  "notes": "Thick-cut diner sourdough."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, sliced or grated."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Creamy binder."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "celery",
                  "notes": "Very finely diced for crunch."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "red onion",
                  "notes": "Finely minced."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh lemon juice brightens the tuna."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Classic savory snap."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dill",
                  "notes": "Fresh chopped dill."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "tomato",
                  "notes": "Thinly sliced."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Softened for toasting bread."
                }
              ],
              "instructions": [
                "Step 1: Mix bright tuna salad. Flake drained tuna with a fork and gently fold in mayonnaise, diced celery, minced red onion, Dijon mustard, lemon juice, chopped dill, salt, and cracked black pepper.",
                "Step 2: Build sandwiches. Butter outside faces of sourdough slices. Mound half the tuna salad onto 2 slices, lay thin tomato slices over top, and blanket generously with cheddar cheese before capping with remaining bread.",
                "Step 3: Toast gently until golden. Cook sandwiches in a heavy skillet over medium-low heat 3 to 4 minutes per side (cover loosely for the first side so warmth melts the cheese evenly).",
                "Step 4: Flip carefully once golden and finish toasting until shattering crisp on both faces.",
                "Step 5: Slice diagonally and serve warm with crisp potato chips or pickles."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "fish",
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.2364,
                "Water": 0.2864,
                "Earth": 0.2909,
                "Air": 0.1863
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
                "calories": 938,
                "proteinG": 74,
                "carbsG": 40,
                "fatG": 53,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 3.7,
                "Essence": 5.1,
                "Matter": 4.95,
                "Substance": 4.5
              },
              "thermodynamicProperties": {
                "heat": 0.0586,
                "entropy": 0.3013,
                "reactivity": 2.1889,
                "gregsEnergy": -0.6009,
                "kalchm": 0.2154,
                "monica": -0.1788
              },
              "substitutions": [
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "provolone cheese",
                    "gruyere"
                  ]
                },
                {
                  "originalIngredient": "mayonnaise",
                  "substituteOptions": [
                    "greek yogurt"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-club-sandwich",
              "name": "Club Sandwich",
              "description": "Classic double-decker diner triumph stacking toasted white bread with tender sliced chicken, smoky crispy bacon, sharp cheddar, ripe tomato, crisp lettuce, and creamy mayonnaise secured into neat quarters.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 10,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 6,
                  "unit": "slices",
                  "name": "white sandwich bread",
                  "notes": "Three toasted slices per club sandwich."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "chicken breast",
                  "notes": "Cooked, chilled, and thinly sliced."
                },
                {
                  "amount": 6,
                  "unit": "slices",
                  "name": "bacon",
                  "notes": "Cooked crisp."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Thinly sliced."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "tomato",
                  "notes": "Ripe thick slices, blotted dry."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "romaine lettuce",
                  "notes": "Crisp cold leaves."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Spread thinly on inner faces of every slice."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "black pepper",
                  "notes": "Freshly cracked."
                }
              ],
              "instructions": [
                "Step 1: Crisp the bacon. Pan-fry bacon over medium heat 8 minutes until deeply crisp and flat; drain on paper towels.",
                "Step 2: Toast bread slices. Toast all 6 slices until evenly golden so the center tier stays crisp.",
                "Step 3: Build first layer. Spread mayonnaise on top of 2 bottom slices. Layer crisp lettuce, seasoned sliced chicken breast, and cheddar cheese.",
                "Step 4: Build second layer. Spread mayonnaise on both sides of the middle toast slices and lay over the cheese. Top with tomato slices seasoned with pepper, crispy bacon, and extra lettuce. Cap with remaining mayo-spread toast.",
                "Step 5: Secure and quarter. Insert four toothpicks near each side, press gently, slice cleanly corner-to-corner into four crisp triangles, and serve immediately."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2875,
                "Water": 0.25,
                "Earth": 0.2875,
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
                "calories": 1201,
                "proteinG": 80,
                "carbsG": 52,
                "fatG": 72,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 2.39,
                "Essence": 2.95,
                "Matter": 3.11,
                "Substance": 3.01
              },
              "thermodynamicProperties": {
                "heat": 0.0606,
                "entropy": 0.342,
                "reactivity": 2.0489,
                "gregsEnergy": -0.6401,
                "kalchm": 0.2077,
                "monica": -0.1988
              },
              "substitutions": [
                {
                  "originalIngredient": "chicken breast",
                  "substituteOptions": [
                    "roasted turkey breast",
                    "sliced ham"
                  ]
                },
                {
                  "originalIngredient": "cheddar cheese",
                  "substituteOptions": [
                    "provolone cheese",
                    "swiss cheese"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-corned-beef-reuben-sandwich",
              "name": "Corned Beef Reuben Sandwich",
              "description": "Iconic delicatessen hot-pressed sandwich piling savory thinly sliced corned beef, tangy drained sauerkraut, nutty melted Gruyère/Swiss cheese, and zesty Russian dressing between crisp butter-griddled bread.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 12,
                "baseServingSize": 2,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "beef",
                  "notes": "Thinly sliced deli corned beef brisket."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "sourdough bread",
                  "notes": "Use seeded marbled rye bread when available."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "gruyere",
                  "notes": "Sliced (or classic Swiss cheese)."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "sauerkraut",
                  "notes": "Thoroughly drained and squeezed dry so bread stays crisp."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "mayonnaise",
                  "notes": "Base for homemade Russian dressing."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "ketchup",
                  "notes": "Stirred into dressing."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "worcestershire sauce",
                  "notes": "Savory deli depth for dressing."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "hot sauce",
                  "notes": "Optional tang."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Softened for griddling the crust."
                }
              ],
              "instructions": [
                "Step 1: Whisk Russian dressing. Combine mayonnaise, ketchup, Worcestershire sauce, hot sauce, and black pepper until smooth.",
                "Step 2: Dry the sauerkraut. Press drained sauerkraut firmly between paper towels so excess brine cannot soak the bread.",
                "Step 3: Warm meat and kraut. Briefly sear folded corned beef and squeezed sauerkraut together on a hot griddle 2 minutes until steaming.",
                "Step 4: Assemble sandwiches. Butter outside faces of bread. Spread dressing generously inside. Layer cheese, hot corned beef, warm sauerkraut, and a second layer of cheese; cap tightly.",
                "Step 5: Griddle weighted. Toast over medium-low heat 3 to 4 minutes per side, pressing down lightly with a spatula until crust is golden crisp and cheese melts cleanly. Slice diagonally and serve warm."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "sandwich"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.25,
                "Water": 0.2222,
                "Earth": 0.3722,
                "Air": 0.1556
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
                "calories": 851,
                "proteinG": 40,
                "carbsG": 55,
                "fatG": 52,
                "fiberG": 6
              },
              "alchemicalProperties": {
                "Spirit": 1.7,
                "Essence": 2.48,
                "Matter": 3.92,
                "Substance": 3.57
              },
              "thermodynamicProperties": {
                "heat": 0.0257,
                "entropy": 0.3214,
                "reactivity": 1.1899,
                "gregsEnergy": -0.3567,
                "kalchm": 0.0012,
                "monica": -0.0445
              },
              "substitutions": [
                {
                  "originalIngredient": "beef",
                  "substituteOptions": [
                    "pastrami",
                    "smoked turkey for a Rachel"
                  ]
                },
                {
                  "originalIngredient": "sauerkraut",
                  "substituteOptions": [
                    "tangy coleslaw"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-creamy-tomato-basil-soup",
              "name": "Creamy Tomato Basil Soup",
              "description": "Velvety, restaurant-caliber tomato soup built from butter-sweated onions, sweet carrots, garlic, rich crushed tomatoes, aromatic fresh basil, and a ribbon of heavy cream.",
              "details": {
                "cuisine": "American",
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
                  "amount": 28,
                  "unit": "oz",
                  "name": "canned crushed tomatoes",
                  "notes": "San Marzano or sweet plum tomatoes."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "vegetable broth",
                  "notes": "Low-sodium."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Roughly chopped."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "carrots",
                  "notes": "Coarsely chopped; adds natural sweetness without excess sugar."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Smashed."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Softens aromatics into silky body."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Prevents butter browning too fast."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Swirled in after blending."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "basil",
                  "notes": "Packed fresh leaves, plus extra ribbons for garnish."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "granulated sugar",
                  "notes": "Optional pinch if tomatoes are sharp."
                },
                {
                  "amount": 0.75,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust to taste."
                }
              ],
              "instructions": [
                "Step 1: Sweat the aromatics. Melt butter with olive oil in a heavy pot over medium heat. Cook onion and carrots 8 to 10 minutes until tender and sweet without heavy browning. Add garlic 1 minute.",
                "Step 2: Simmer tomatoes. Pour in crushed tomatoes, vegetable broth, salt, and sugar. Bring to a boil, reduce heat, and simmer 18 to 20 minutes until carrots are completely soft.",
                "Step 3: Blend velvety smooth. Turn off heat, drop in packed fresh basil leaves, and purée thoroughly with an immersion blender (or carefully in batches in a countertop blender) until silky.",
                "Step 4: Enrich with cream. Return to very low heat, swirl in heavy cream, and season with cracked black pepper. Do not boil after adding cream.",
                "Step 5: Ladle hot into bowls with a swirl of cream, basil ribbons, and crisp grilled cheese dippers."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "soup"
                ],
                "cookingMethods": [
                  "sautéing",
                  "simmering"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2427,
                "Water": 0.2518,
                "Earth": 0.3618,
                "Air": 0.1437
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
                "calories": 475,
                "proteinG": 13,
                "carbsG": 47,
                "fatG": 29,
                "fiberG": 8
              },
              "alchemicalProperties": {
                "Spirit": 3.33,
                "Essence": 4.61,
                "Matter": 5.47,
                "Substance": 5.02
              },
              "thermodynamicProperties": {
                "heat": 0.0443,
                "entropy": 0.318,
                "reactivity": 1.6961,
                "gregsEnergy": -0.4951,
                "kalchm": 0.0018,
                "monica": -0.046
              },
              "substitutions": [
                {
                  "originalIngredient": "heavy cream",
                  "substituteOptions": [
                    "coconut milk for vegan"
                  ]
                },
                {
                  "originalIngredient": "unsalted butter",
                  "substituteOptions": [
                    "olive oil"
                  ]
                }
              ]
            },
            {
              "id": "american-lunch-all-chicken-salad-sandwich",
              "name": "Chicken Salad Sandwich",
              "description": "Crisp, creamy deli classic combining tender poached chicken, crunchy diced celery, sweet red onion, fresh dill and parsley, bright lemon juice, and tangy Dijon mayonnaise tucked into toasted bread.",
              "details": {
                "cuisine": "American",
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
                  "notes": "Poached gently, cooled, and neatly diced into 1/2-inch cubes."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "mayonnaise",
                  "notes": "Rich creamy base."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "greek yogurt",
                  "notes": "Lightens and adds subtle deli tang."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "celery",
                  "notes": "Finely diced for signature snap."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "red onion",
                  "notes": "Finely minced."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Savory zip."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh squeezed juice."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "dill",
                  "notes": "Freshly chopped."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "parsley",
                  "notes": "Freshly chopped."
                },
                {
                  "amount": 8,
                  "unit": "slices",
                  "name": "whole grain bread",
                  "notes": "Lightly toasted."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "romaine lettuce",
                  "notes": "Crisp leaves for layering."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Plus freshly cracked black pepper."
                }
              ],
              "instructions": [
                "Step 1: Poach the chicken. Place chicken breasts in a saucepan, cover with cold salted water by 1 inch, bring to a bare simmer, and poach gently 12 to 15 minutes until internal temp reads 165°F (74°C). Cool completely and dice cleanly.",
                "Step 2: Whisk creamy dressing. Combine mayonnaise, Greek yogurt, Dijon mustard, lemon juice, dill, parsley, salt, and black pepper.",
                "Step 3: Fold salad together. Toss diced chicken, celery, and red onion gently into the dressing until evenly coated. Chill 15 minutes if time permits so flavors marry.",
                "Step 4: Toast whole grain bread lightly so sandwiches hold their structure.",
                "Step 5: Lay crisp lettuce on bottom slices, mound chicken salad generously, cap with remaining bread, slice diagonally, and serve."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "sandwich"
                ],
                "cookingMethods": [
                  "poaching"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.1833,
                "Water": 0.3,
                "Earth": 0.2892,
                "Air": 0.2275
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
                "calories": 616,
                "proteinG": 49,
                "carbsG": 31,
                "fatG": 31,
                "fiberG": 6
              },
              "alchemicalProperties": {
                "Spirit": 3.33,
                "Essence": 4.11,
                "Matter": 4.87,
                "Substance": 4.67
              },
              "thermodynamicProperties": {
                "heat": 0.0531,
                "entropy": 0.3602,
                "reactivity": 1.8772,
                "gregsEnergy": -0.623,
                "kalchm": 0.0061,
                "monica": -0.0652
              },
              "substitutions": [
                {
                  "originalIngredient": "greek yogurt",
                  "substituteOptions": [
                    "additional mayonnaise",
                    "sour cream"
                  ]
                },
                {
                  "originalIngredient": "whole grain bread",
                  "substituteOptions": [
                    "brioche",
                    "croissant"
                  ]
                }
              ]
            }
        ],
      spring: [
        {
          "name": "Asparagus and Goat Cheese Tart",
          "description": "A vibrant celebration of early spring. This tart contrasts the sharp, lactic tang of fresh goat cheese with the grassy, verdant notes of asparagus, bound together by a delicate puff pastry shell.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 25,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "sheet",
              "name": "puff pastry",
              "notes": "Thawed, all-butter preferred."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "goat cheese (chèvre)",
              "notes": "Softened at room temperature."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "heavy cream",
              "notes": "To whip with the goat cheese."
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "fresh asparagus",
              "notes": "Woody ends snapped off."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "For tossing the asparagus."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "lemon zest",
              "notes": "Freshly grated."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "Beaten, for egg wash."
            }
          ],
          "instructions": [
            "Step 1: Preheat oven to 400°F (200°C). Unroll puff pastry onto a parchment-lined baking sheet.",
            "Step 2: Score a 1-inch border around the edge of the pastry with a sharp knife (do not cut all the way through). Prick the center area all over with a fork.",
            "Step 3: Whip the softened goat cheese with heavy cream, lemon zest, salt, and pepper until spreadable.",
            "Step 4: Spread the cheese mixture evenly inside the scored border.",
            "Step 5: Toss asparagus spears with olive oil, salt, and pepper. Arrange them neatly over the cheese in a single layer.",
            "Step 6: Brush the pastry border with the beaten egg wash.",
            "Step 7: Bake for 20-25 minutes until the pastry is puffed and golden and the asparagus is tender.",
            "Step 8: Serve warm or at room temperature."
          ],
          "classifications": {
            "mealType": [
              "brunch",
              "lunch",
              "appetizer",
              "vegetarian"
            ],
            "cookingMethods": [
              "baking",
              "whisking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.2,
            "Earth": 0.3,
            "Air": 0.3
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Mercury"
            ],
            "signs": [
              "Taurus",
              "Gemini"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 10,
            "carbsG": 24,
            "fatG": 22,
            "fiberG": 2,
            "sodiumMg": 280,
            "sugarG": 3,
            "vitamins": [
              "Vitamin K",
              "Vitamin A",
              "Folate"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":2.13,"Essence":3.32,"Matter":2.81,"Substance":2.54},
          thermodynamicProperties: {"heat":0.051,"entropy":0.2529,"reactivity":2.2933,"gregsEnergy":-0.529,"kalchm":1.3819,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "goat cheese",
              "substituteOptions": [
                "ricotta cheese mixed with a splash of lemon",
                "vegan cashew spread"
              ]
            },
            {
              "originalIngredient": "puff pastry",
              "substituteOptions": [
                "gluten-free puff pastry",
                "shortcrust pastry"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Authentic New England Lobster Roll",
          "description": "An exercise in extreme restraint. A true Maine lobster roll highlights the sweet, delicate brine of the meat with only a microscopic coating of mayonnaise, served chilled inside a warm, butter-drenched, top-split hot dog bun. The temperature and texture contrast is paramount.",
          "details": {
            "cuisine": "American (New England)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 5,
            "baseServingSize": 2,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 400,
              "unit": "g",
              "name": "cooked lobster meat",
              "notes": "From claws and knuckles, roughly chopped into large, distinct chunks. Must be chilled."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "mayonnaise",
              "notes": "A very light coating; the meat should not be swimming in sauce."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "fresh lemon juice",
              "notes": "Just a squeeze to cut the richness."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "celery",
              "notes": "Extremely finely minced. Optional, but traditional for a slight crunch."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "white pepper",
              "notes": "Freshly ground."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "top-split hot dog buns",
              "notes": "New England style (flat sides). Standard buns will not grill correctly."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Softened, for heavily grilling the buns."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "fresh chives",
              "notes": "Finely snipped, for garnish."
            }
          ],
          "instructions": [
            "Step 1: Prep the meat. Ensure the cooked lobster meat is completely dry. If it is wet, the mayonnaise will turn watery and ruin the roll. Chop it into large, recognizable chunks.",
            "Step 2: The dressing. In a medium bowl, whisk together the mayonnaise, lemon juice, finely minced celery, salt, and white pepper.",
            "Step 3: Toss. Add the chilled lobster meat to the bowl and toss very gently with a rubber spatula just until the meat is lightly glazed. Cover and keep in the refrigerator until the exact moment of assembly.",
            "Step 4: Grill the buns. This is essential. Heat a large skillet over medium heat. Generously butter the flat, exposed sides of the top-split buns. Place them in the skillet and toast until deeply golden brown and crispy on both sides (about 2 minutes per side). The inside of the bun should be warm and soft.",
            "Step 5: Assemble. Open the warm, toasted buns. Generously pile the chilled lobster salad into the split tops. Do not pack it down tightly.",
            "Step 6: Finish. Garnish with a tiny sprinkle of fresh chives. Serve immediately. The contrast between the cold, sweet lobster and the hot, buttery, crispy bun must be experienced instantly."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "sandwich",
              "seafood"
            ],
            "cookingMethods": [
              "toasting",
              "mixing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.5,
            "Earth": 0.15,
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
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 38,
            "carbsG": 26,
            "fatG": 18,
            "fiberG": 1,
            "sodiumMg": 850,
            "sugarG": 3,
            "vitamins": [
              "Vitamin B12",
              "Selenium"
            ],
            "minerals": [
              "Zinc",
              "Copper"
            ]
          },

          alchemicalProperties: {"Spirit":2.82,"Essence":3.19,"Matter":3.58,"Substance":3.44},
          thermodynamicProperties: {"heat":0.0652,"entropy":0.3605,"reactivity":2.176,"gregsEnergy":-0.7193,"kalchm":0.1117,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "lobster meat",
              "substituteOptions": [
                "crab meat",
                "shrimp",
                "hearts of palm (vegan)"
              ]
            },
            {
              "originalIngredient": "mayonnaise",
              "substituteOptions": [
                "melted butter (for a Connecticut-style hot roll)"
              ]
            }
          ]
        },
      ],
      autumn: [
        {
          "name": "Authentic Turkey and Cranberry Sandwich",
          "description": "The iconic post-Thanksgiving reconstruction. It is an exercise in textural and flavor contrast: savory, dense turkey meat layered with tart, gelatinous cranberry sauce, bound by mayonnaise and structurally supported by hearty, toasted bread.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 0,
            "baseServingSize": 1,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "slices",
              "name": "thick-cut sourdough or multigrain bread",
              "notes": "Sturdy enough to hold wet ingredients."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "leftover roast turkey",
              "notes": "Carved into thick slices or chunks."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "cranberry sauce",
              "notes": "Whole berry or jellied, spread thickly."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "mayonnaise",
              "notes": "Provides fat and moisture to balance the lean turkey."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "leftover stuffing",
              "notes": "Optional, but highly recommended for the 'Moist Maker' layer."
            },
            {
              "amount": 1,
              "unit": "leaf",
              "name": "butter lettuce or romaine",
              "notes": "For fresh crunch."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "black pepper",
              "notes": "Freshly ground."
            }
          ],
          "instructions": [
            "Step 1: Toast the bread. Lightly toast the bread slices. They must be rigid enough to prevent the sandwich from collapsing into mush.",
            "Step 2: The Base. Spread an even layer of mayonnaise on the inside of both slices of bread. This creates a hydrophobic barrier that prevents the cranberry juices from soaking into the bread immediately.",
            "Step 3: Layering. On the bottom slice, arrange the thick pieces of roast turkey. Season the turkey lightly with black pepper.",
            "Step 4: The 'Moist Maker' (Optional). If using leftover stuffing, press a thin layer evenly over the turkey.",
            "Step 5: The Acid. Spread the cranberry sauce generously over the turkey (or stuffing).",
            "Step 6: The Crunch. Place the crisp lettuce leaf on top of the cranberry sauce.",
            "Step 7: Cap and cut. Place the top piece of bread on the sandwich. Press down firmly with the palm of your hand to compress the layers. Cut diagonally and serve immediately."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "sandwich"
            ],
            "cookingMethods": [
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.25,
            "Earth": 0.5,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
              "Mercury"
            ],
            "signs": [
              "Virgo",
              "Gemini"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 520,
            "proteinG": 38,
            "carbsG": 55,
            "fatG": 16,
            "fiberG": 5,
            "sodiumMg": 680,
            "sugarG": 18,
            "vitamins": [
              "Vitamin B3",
              "Vitamin C"
            ],
            "minerals": [
              "Selenium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.45,"Essence":2.85,"Matter":3.03,"Substance":2.9},
          thermodynamicProperties: {"heat":0.0634,"entropy":0.3288,"reactivity":1.8169,"gregsEnergy":-0.534,"kalchm":0.2819,"monica":0.4376},
          "substitutions": [
            {
              "originalIngredient": "roast turkey",
              "substituteOptions": [
                "roasted chicken breast",
                "sliced seitan (vegan)"
              ]
            },
            {
              "originalIngredient": "mayonnaise",
              "substituteOptions": [
                "cream cheese",
                "vegan mayo"
              ]
            }
          ]
        },
      ],
      winter: [
        {
          "name": "Authentic Loaded Baked Potato Soup",
          "description": "A dense, comforting emulsion relying on the starch of baked Russet potatoes suspended in a roux-thickened dairy base, engineered to deliver the exact flavor profile of a fully loaded steakhouse baked potato.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 30,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "large",
              "name": "Russet potatoes",
              "notes": "Baked, not boiled, for maximum fluffy texture and roasted flavor."
            },
            {
              "amount": 6,
              "unit": "slices",
              "name": "thick-cut bacon",
              "notes": "Cut into pieces and rendered."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For the roux."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "yellow onion",
              "notes": "Finely diced."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "Thickener."
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "whole milk",
              "notes": "Warmed."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "Warmed."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "chicken broth",
              "notes": "For depth of flavor."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "sharp cheddar cheese",
              "notes": "Freshly grated; pre-shredded will not melt properly into the soup."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "sour cream",
              "notes": "Stirred in at the very end."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "chives or green onions",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Coarsely ground."
            }
          ],
          "instructions": [
            "Step 1: Bake the potatoes. Pierce the potatoes with a fork, wrap tightly in foil, and bake at 400°F (200°C) for 1 hour until completely soft. Let cool slightly, peel, and roughly chop the flesh.",
            "Step 2: Render the bacon. In a large Dutch oven, cook the bacon pieces over medium heat until crisp. Remove with a slotted spoon to a paper towel. Drain all but 1 tablespoon of the bacon fat.",
            "Step 3: Build the roux. Add the butter to the pot and melt it over medium heat. Add the diced onion and cook until soft and translucent (about 5 minutes). Sprinkle the flour over the onions and stir constantly for 2 minutes to cook out the raw flour taste.",
            "Step 4: Create the base. Slowly whisk in the warmed milk, heavy cream, and chicken broth, ensuring no lumps form. Bring the mixture to a gentle simmer and let it thicken slightly (about 5 minutes).",
            "Step 5: Incorporate the potatoes. Stir the baked, chopped potatoes into the soup. Use a potato masher to roughly mash some of the potatoes directly in the pot, leaving a mixture of smooth base and large chunks.",
            "Step 6: The Melt. Reduce the heat to the lowest setting. Gradually whisk in 1 cup of the cheddar cheese until melted and smooth. Stir in the sour cream, salt, and pepper. Do not let the soup boil after adding the cheese or sour cream, or it will curdle.",
            "Step 7: Serve immediately, ladled into warm bowls. Top each serving with the remaining cheddar cheese, crispy bacon bits, and chopped chives."
          ],
          "classifications": {
            "mealType": [
              "soup",
              "dinner",
              "comfort food"
            ],
            "cookingMethods": [
              "baking",
              "rendering",
              "simmering"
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
              "Moon",
              "Saturn"
            ],
            "signs": [
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 620,
            "proteinG": 18,
            "carbsG": 45,
            "fatG": 42,
            "fiberG": 4,
            "sodiumMg": 950,
            "sugarG": 8,
            "vitamins": [
              "Vitamin A",
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.68,"Essence":4.97,"Matter":6.74,"Substance":6.25},
          thermodynamicProperties: {"heat":0.0383,"entropy":0.339,"reactivity":1.5417,"gregsEnergy":-0.4844,"kalchm":0.0,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "bacon",
              "substituteOptions": [
                "smoked tempeh strips (vegan)",
                "omit entirely"
              ]
            },
            {
              "originalIngredient": "chicken broth",
              "substituteOptions": [
                "vegetable broth (vegetarian)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Classic French Onion Dip",
          "description": "An iconic mid-century American tavern and party masterpiece born from slow culinary alchemy. Mountains of thinly sliced yellow onions are patiently coaxed over gentle heat with butter and olive oil until the sugars break down into sweet, deeply browned, jammy Maillard complexity. Folded into cold, tangy cultured sour cream, rich mayonnaise, umami-laden Worcestershire sauce, and sharp fresh chives, the dip delivers an exquisite thermal and textural contrast between warm caramelized alliums and chilled velvety dairy.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 45,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "large",
              "name": "yellow onions",
              "notes": "Thinly sliced pole-to-pole (about 1.5 lbs / 700g) for even melting and caramelization."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Melted in the pan to infuse caramelized milk solids into the alliums."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "Elevates the smoke point to prevent scorching during the extended Maillard transformation."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Draws out moisture to accelerate osmotic breakdown of the onion cellular matrix."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Finely minced, added in the final 2 minutes of sautéing to avoid bitterness."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Worcestershire sauce",
              "notes": "Injects fermented tamarind, anchovy umami, and balancing savory acid."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "sour cream",
              "notes": "Full-fat cultured sour cream for the definitive cooling lactic tang."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "mayonnaise",
              "notes": "High-quality egg-emulsion matrix providing silky stability and rich mouthfeel."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "fresh chives",
              "notes": "Finely minced for vibrant green color and sharp fresh allium top-notes."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "onion powder",
              "notes": "Reinforces foundational toasted onion aromatics throughout the dairy base."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "garlic powder",
              "notes": "Underpins the savory allium baseline."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly cracked for mild piperine warmth."
            }
          ],
          "instructions": [
            "Step 1: The Initial Sweat. Melt the unsalted butter and olive oil together in a heavy-bottomed skillet or Dutch oven over medium heat. Add the sliced yellow onions and kosher salt. Toss to coat evenly, cover with a tight lid, and sweat undisturbed for 10 minutes until the onions release their water, collapse, and turn translucent.",
            "Step 2: The Maillard Caramelization (Crucial). Remove the lid and reduce the heat to medium-low. Cook the onions slowly for 35 to 40 minutes, stirring every few minutes. As golden fond accumulates on the bottom of the pan, deglaze with a tablespoon of water or broth to lift the caramelized sugars back into the onions. Continue until the onions collapse into a luscious, sweet, dark golden-mahogany jam.",
            "Step 3: The Aromatic Bloom. Stir in the minced garlic and cook for 1 to 2 minutes until fragrant and softened without browning. Remove the pan from heat, splash in the Worcestershire sauce to deglaze the final fond, and transfer the caramelized onions to a shallow plate to cool completely to room temperature.",
            "Step 4: The Emulsion Matrix. In a large mixing bowl, whisk together the cold sour cream, mayonnaise, onion powder, garlic powder, and freshly ground black pepper until completely smooth and emulsified.",
            "Step 5: The Fold. Once the onions are thoroughly cooled (warm onions will melt and split the sour cream), fold them and the finely minced fresh chives into the creamy base until evenly distributed, reserving a pinch of chives for garnish.",
            "Step 6: The Alchemical Maturation. Cover the bowl tightly and refrigerate for at least 2 hours (preferably overnight). This resting period allows the fat-soluble onion aromatics to infuse deeply into the dairy lipid matrix and firm the dip's structure.",
            "Step 7: The Presentation. Transfer to a chilled serving bowl, sprinkle the reserved fresh chives over the top, and serve alongside thick-ridged potato chips, salted pretzels, or fresh crisp crudités."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "snack"
            ],
            "cookingMethods": [
              "sautéing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.32,
            "Water": 0.2,
            "Earth": 0.32,
            "Air": 0.16
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Venus",
              "Saturn"
            ],
            "signs": [
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "Waxing Gibbous",
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 230,
            "proteinG": 2,
            "carbsG": 6,
            "fatG": 22,
            "fiberG": 1,
            "sodiumMg": 310,
            "sugarG": 3,
            "vitamins": [
              "Vitamin A",
              "Vitamin C",
              "Vitamin K"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },
          alchemicalProperties: {"Spirit":5.56,"Essence":5.46,"Matter":5.71,"Substance":5.35},
          thermodynamicProperties: {"heat":0.1048,"entropy":0.4366,"reactivity":2.4619,"gregsEnergy":-0.97,"kalchm":0.8925,"monica":-3.4645},
          "substitutions": [
            {
              "originalIngredient": "sour cream",
              "substituteOptions": [
                "plain whole-milk Greek yogurt (for a high-protein, tangier profile)",
                "crema Mexicana"
              ]
            },
            {
              "originalIngredient": "mayonnaise",
              "substituteOptions": [
                "labneh (for a rich, strained-yogurt texture)",
                "avocado oil mayonnaise"
              ]
            },
            {
              "originalIngredient": "Worcestershire sauce",
              "substituteOptions": [
                "tamari with a splash of apple cider vinegar (vegetarian / gluten-free)",
                "coconut aminos"
              ]
            }
          ]
        },
      ],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Boston Baked Beans",
          "description": "Evoking the deep historical roots of American cooking, these beans simmer in a crockery pot, transforming dark molasses and salt pork into a warm and comforting embrace, a testament to the alchemy of time and heat.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 240,
                    "baseServingSize": 6,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "pound",
                              "name": "dried navy beans",
                              "notes": "soaked overnight"
                    },
                    {
                              "amount": 6,
                              "unit": "oz",
                              "name": "salt pork",
                              "notes": "cut into cubes"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "onion",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "molasses",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "dry mustard",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "kosher salt",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "tsp",
                              "name": "black pepper",
                              "notes": "freshly ground"
                    },
                    {
                              "amount": 3,
                              "unit": "cups",
                              "name": "water",
                              "notes": "or as needed to cover"
                    }
          ],
          "instructions": [
                    "Step 1: Rinse the soaked navy beans and place in a large ovenproof pot.",
                    "Step 2: Add the salt pork, onion, molasses, dry mustard, salt, and pepper.",
                    "Step 3: Cover with water and bring to a simmer over medium heat.",
                    "Step 4: Transfer the pot to a preheated oven at 300\u00b0F (150\u00b0C).",
                    "Step 5: Bake for about 4 hours, checking occasionally, adding water if necessary, until beans are tender."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "baking"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.5,
                    "Earth": 0.3,
                    "Air": 0.0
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
                              "Waning Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 320,
                    "proteinG": 15,
                    "carbsG": 58,
                    "fatG": 8,
                    "fiberG": 12,
                    "sodiumMg": 740,
                    "sugarG": 20,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 3,
                    "Essence": 2,
                    "Matter": 8,
                    "Substance": 1
          },
          "thermodynamicProperties": {
                    "heat": 0.3,
                    "entropy": 0.3,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": []
},
        {
          "name": "Authentic Chicken Fried Steak",
          "description": "A fusion of European techniques adapted to the American frontier, this dish transforms inexpensive cuts of beef into a crispy, golden treasure, exemplifying the art of breading and frying.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 4,
                              "unit": "pieces",
                              "name": "cube steak",
                              "notes": "about 4 oz each"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "flour",
                              "notes": "for dredging"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "buttermilk",
                              "notes": "for soaking"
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
                              "notes": "freshly ground"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "vegetable oil",
                              "notes": "for frying"
                    }
          ],
          "instructions": [
                    "Step 1: Soak cube steaks in buttermilk for at least 1 hour.",
                    "Step 2: Season flour with salt and pepper.",
                    "Step 3: Dredge soaked steaks in the seasoned flour until well coated.",
                    "Step 4: Heat oil in a skillet over medium-high heat.",
                    "Step 5: Fry steaks until golden brown on both sides, about 3-4 minutes per side.",
                    "Step 6: Remove steaks and drain on paper towels before serving."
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
                    "Water": 0.2,
                    "Earth": 0.3,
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
                    "calories": 600,
                    "proteinG": 35,
                    "carbsG": 50,
                    "fatG": 25,
                    "fiberG": 3,
                    "sodiumMg": 900,
                    "sugarG": 4,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 4,
                    "Essence": 3,
                    "Matter": 7,
                    "Substance": 4
          },
          "thermodynamicProperties": {
                    "heat": 0.6,
                    "entropy": 0.4,
                    "reactivity": 2.3,
                    "gregsEnergy": -0.4,
                    "kalchm": 1.2,
                    "monica": 0.7
          },
          "substitutions": []
},
        {
          "name": "Authentic Jambalaya",
          "description": "An emblem of creole fusion, this vibrant dish synthesizes the flavors of sausages, shrimp, and fragrant spices through the magical unification of ingredients within a single pot.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 35,
                    "baseServingSize": 6,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "lb",
                              "name": "smoked andouille sausage",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "lb",
                              "name": "shrimp",
                              "notes": "peeled and deveined"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "olive oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "bell pepper",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "onion",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "celery stalk",
                              "notes": "sliced"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "long-grain white rice",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "cups",
                              "name": "chicken broth",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tsp",
                              "name": "creole seasoning",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "thyme",
                              "notes": "dried"
                    },
                    {
                              "amount": 1,
                              "unit": "can",
                              "name": "diced tomatoes",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Heat olive oil in a large pot over medium heat. Add sausage, brown for 5 minutes.",
                    "Step 2: Add bell pepper, onion, and celery; saut\u00e9 until softened.",
                    "Step 3: Stir in rice, tomatoes, seasoning, and thyme; cook for another 2 minutes.",
                    "Step 4: Pour in chicken broth. Bring to a boil, reduce heat, cover and simmer for 20 minutes.",
                    "Step 5: Stir in shrimp and cook until pink and cooked through, about 5\u20138 minutes."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "stewing"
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
                              "Jupiter",
                              "Mars"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "Waxing Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 30,
                    "carbsG": 60,
                    "fatG": 15,
                    "fiberG": 4,
                    "sodiumMg": 1200,
                    "sugarG": 6,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 3,
                    "Essence": 2,
                    "Matter": 6,
                    "Substance": 2
          },
          "thermodynamicProperties": {
                    "heat": 0.5,
                    "entropy": 0.4,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.3,
                    "kalchm": 1.0,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Cornbread",
          "description": "This simple yet profound creation harnesses the transformative power of baking to turn cornmeal, a fundamental grain of the Americas, into a golden, sustaining delight.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 25,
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
                              "name": "cornmeal",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "whole milk",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "all-purpose flour",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "baking powder",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "egg",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "sugar",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "unsalted butter",
                              "notes": "melted"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 400\u00b0F (205\u00b0C) and grease a 9-inch round cake pan.",
                    "Step 2: In a bowl, whisk together cornmeal, flour, baking powder, and salt.",
                    "Step 3: In a separate bowl, beat the egg with sugar, then stir in milk and melted butter.",
                    "Step 4: Combine wet and dry ingredients, pour the batter into the prepared pan.",
                    "Step 5: Bake for 25 minutes or until golden and a toothpick inserted comes out clean."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "baking"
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
                              "Venus"
                    ],
                    "signs": [
                              "Leo",
                              "Taurus"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 220,
                    "proteinG": 4,
                    "carbsG": 35,
                    "fatG": 8,
                    "fiberG": 1,
                    "sodiumMg": 320,
                    "sugarG": 12,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 2,
                    "Essence": 2,
                    "Matter": 5,
                    "Substance": 1
          },
          "thermodynamicProperties": {
                    "heat": 0.2,
                    "entropy": 0.2,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.1,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": []
},
        {
          "name": "Authentic Gumbo",
          "description": "Originating from the multicultural tapestry of Louisiana, this stew celebrates the symphony of flavors created by an exotically spiced roux, shrimp, chicken, and the holy trinity of vegetables.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 120,
                    "baseServingSize": 8,
                    "spiceLevel": "Medium",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "vegetable oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "flour",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "onion",
                              "notes": "diced"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "bell pepper",
                              "notes": "diced"
                    },
                    {
                              "amount": 2,
                              "unit": "lbs",
                              "name": "chicken thighs",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "lb",
                              "name": "andouille sausage",
                              "notes": "sliced"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "okra",
                              "notes": "sliced"
                    },
                    {
                              "amount": 4,
                              "unit": "cups",
                              "name": "chicken stock",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "lb",
                              "name": "shrimp",
                              "notes": "peeled and deveined"
                    },
                    {
                              "amount": 3,
                              "unit": "tbsp",
                              "name": "creole seasoning",
                              "notes": ""
                    },
                    {
                              "amount": 3,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "cayenne pepper",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "rice",
                              "notes": "cooked"
                    }
          ],
          "instructions": [
                    "Step 1: Heat oil in a large pot over medium heat. Add flour slowly, stirring constantly to make a roux.",
                    "Step 2: Once roux is a rich brown, add onion, bell pepper, and garlic; saut\u00e9 until vegetables are soft.",
                    "Step 3: Stir in chicken pieces, followed by sausage and okra.",
                    "Step 4: Add chicken stock, seasoning, and cayenne pepper; bring to a boil.",
                    "Step 5: Reduce heat to low and simmer for 1.5 hours, stirring occasionally.",
                    "Step 6: Add shrimp and cook for an additional 5\u201310 minutes until shrimp are cooked through.",
                    "Step 7: Serve over cooked rice."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "stewing"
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
                              "Jupiter",
                              "Mars"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 500,
                    "proteinG": 35,
                    "carbsG": 45,
                    "fatG": 20,
                    "fiberG": 5,
                    "sodiumMg": 1500,
                    "sugarG": 6,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 4,
                    "Essence": 3,
                    "Matter": 7,
                    "Substance": 3
          },
          "thermodynamicProperties": {
                    "heat": 0.5,
                    "entropy": 0.3,
                    "reactivity": 2.2,
                    "gregsEnergy": -0.2,
                    "kalchm": 1.1,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Key Lime Pie",
          "description": "Native to the Florida Keys, this pie distills the essence of tart and sweet into a creamy custard, enveloped by a buttery, crumbly crust, celebrating the alchemical balance of citric zest and creamy textures.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "summer"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1.5,
                              "unit": "cups",
                              "name": "graham cracker crumbs",
                              "notes": ""
                    },
                    {
                              "amount": 6,
                              "unit": "tbsp",
                              "name": "unsalted butter",
                              "notes": "melted"
                    },
                    {
                              "amount": 1,
                              "unit": "can",
                              "name": "sweetened condensed milk",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "key lime juice",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "large",
                              "name": "egg yolks",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "lime zest",
                              "notes": "freshly grated"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "heavy cream",
                              "notes": "whipped for topping"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 350\u00b0F (175\u00b0C).",
                    "Step 2: Mix graham cracker crumbs with melted butter. Press mixture onto the bottom of a pie pan.",
                    "Step 3: Bake crust for 10 minutes, then remove and cool.",
                    "Step 4: Beat egg yolks and lime zest in a bowl until creamy.",
                    "Step 5: Gradually add condensed milk, continuing to beat until smooth.",
                    "Step 6: Stir in lime juice, then pour mixture into the baked crust.",
                    "Step 7: Bake for 15 minutes. Let cool completely, then refrigerate until cold.",
                    "Step 8: Garnish with whipped cream before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dessert"
                    ],
                    "cookingMethods": [
                              "baking"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.1,
                    "Water": 0.2,
                    "Earth": 0.4,
                    "Air": 0.3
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
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 6,
                    "carbsG": 55,
                    "fatG": 23,
                    "fiberG": 2,
                    "sodiumMg": 300,
                    "sugarG": 40,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 2,
                    "Essence": 1,
                    "Matter": 5,
                    "Substance": 2
          },
          "thermodynamicProperties": {
                    "heat": 0.1,
                    "entropy": 0.2,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.1,
                    "kalchm": 0.9,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic NY Buffalo Wings",
          "description": "These iconic wings capture the fiery essence of a bustling New York bar, combining high heat with a tangy, buttery sauce to compose a culinary symphony of crispy intensity.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 10,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 6,
                    "spiceLevel": "High",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "lbs",
                              "name": "chicken wings",
                              "notes": "separated into drums and flats"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "hot sauce",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "unsalted butter",
                              "notes": "melted"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "white vinegar",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "Worcestershire sauce",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "cornstarch",
                              "notes": "for dusting"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "garlic powder",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 400\u00b0F (205\u00b0C) and line a baking sheet with parchment paper.",
                    "Step 2: Dust the wings with cornstarch and garlic powder evenly.",
                    "Step 3: Arrange wings on the prepared baking sheet and bake for 20 minutes until crispy.",
                    "Step 4: Melt butter in a saucepan, add hot sauce, vinegar, and Worcestershire sauce; simmer.",
                    "Step 5: Toss baked wings in the hot sauce mixture before serving."
          ],
          "classifications": {
                    "mealType": [
                              "appetizer"
                    ],
                    "cookingMethods": [
                              "baking",
                              "simmering"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.5,
                    "Water": 0.2,
                    "Earth": 0.2,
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
                              "Waning Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 400,
                    "proteinG": 22,
                    "carbsG": 5,
                    "fatG": 35,
                    "fiberG": 1,
                    "sodiumMg": 1200,
                    "sugarG": 2,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 2,
                    "Essence": 3,
                    "Matter": 4,
                    "Substance": 1
          },
          "thermodynamicProperties": {
                    "heat": 0.6,
                    "entropy": 0.3,
                    "reactivity": 2.5,
                    "gregsEnergy": -0.4,
                    "kalchm": 1.3,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Philly Soft Pretzels",
          "description": "A handheld marvel of alchemy, these pretzels undergo a transformative dance of boiling and baking, achieving a tender-yet-chewy interior encased in a deeply browned, salted crust.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 15,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1.5,
                              "unit": "cups",
                              "name": "warm water",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "packet",
                              "name": "active dry yeast",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "sugar",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "cups",
                              "name": "all-purpose flour",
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
                              "unit": "cup",
                              "name": "baking soda",
                              "notes": "for boiling"
                    },
                    {
                              "amount": 8,
                              "unit": "cups",
                              "name": "water",
                              "notes": "for boiling"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "coarse sea salt",
                              "notes": "for topping"
                    }
          ],
          "instructions": [
                    "Step 1: Dissolve yeast and sugar in warm water; set aside until foamy.",
                    "Step 2: Mix flour and salt in a bowl; add yeast mixture and knead until dough is smooth.",
                    "Step 3: Let dough rise covered in a greased bowl until doubled, about 1 hour.",
                    "Step 4: Preheat oven to 450\u00b0F (230\u00b0C). Boil water and baking soda in a large pot.",
                    "Step 5: Divide dough into 8 pieces, shape each into a pretzel.",
                    "Step 6: Boil each pretzel for 30 seconds, place on a baking sheet.",
                    "Step 7: Sprinkle with coarse salt and bake for 12\u201315 minutes until golden brown."
          ],
          "classifications": {
                    "mealType": [
                              "snack"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "baking"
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
                              "Saturn"
                    ],
                    "signs": [
                              "Taurus",
                              "Capricorn"
                    ],
                    "lunarPhases": [
                              "Waning Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 200,
                    "proteinG": 6,
                    "carbsG": 40,
                    "fatG": 1,
                    "fiberG": 2,
                    "sodiumMg": 700,
                    "sugarG": 4,
                    "vitamins": [
                              "Vitamin B"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 3,
                    "Essence": 1,
                    "Matter": 6,
                    "Substance": 2
          },
          "thermodynamicProperties": {
                    "heat": 0.3,
                    "entropy": 0.2,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.7,
                    "monica": 0.3
          },
          "substitutions": []
},
        {
          "name": "Authentic Chicago Deep-Dish Pizza",
          "description": "This culinary icon elevates the humble pie into a towering bake of molten cheese and chunky tomato sauce, invoking the primal joy of earth and fire in a doughy fortress.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 40,
                    "baseServingSize": 8,
                    "spiceLevel": "Mild",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "packet",
                              "name": "active dry yeast",
                              "notes": ""
                    },
                    {
                              "amount": 1.25,
                              "unit": "cups",
                              "name": "warm water",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "sugar",
                              "notes": ""
                    },
                    {
                              "amount": 3,
                              "unit": "cups",
                              "name": "all-purpose flour",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "cornmeal",
                              "notes": ""
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "olive oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "shredded mozzarella cheese",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "Italian sausage",
                              "notes": "cooked and crumbled"
                    },
                    {
                              "amount": 1,
                              "unit": "can",
                              "name": "crushed tomatoes",
                              "notes": "15 oz"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "dried oregano",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Dissolve yeast and sugar in warm water; set aside until foamy.",
                    "Step 2: Combine flour, cornmeal, olive oil, salt, and yeast mixture; knead into a dough.",
                    "Step 3: Let dough rise in a greased bowl until doubled, about 1 hour.",
                    "Step 4: Preheat oven to 425\u00b0F (220\u00b0C). Roll dough into a 12-inch circle.",
                    "Step 5: Press dough into a deep-dish pizza pan, forming a crust.",
                    "Step 6: Layer cheese, sausage, and crushed tomatoes on top.",
                    "Step 7: Sprinkle with oregano and bake for 30\u201340 minutes until crust is golden."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "baking"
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
                    "calories": 500,
                    "proteinG": 25,
                    "carbsG": 55,
                    "fatG": 22,
                    "fiberG": 5,
                    "sodiumMg": 900,
                    "sugarG": 8,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 5,
                    "Essence": 4,
                    "Matter": 6,
                    "Substance": 3
          },
          "thermodynamicProperties": {
                    "heat": 0.4,
                    "entropy": 0.3,
                    "reactivity": 1.8,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.9,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Southern Shrimp and Grits",
          "description": "Harnessing the marine bounty and earth's humble corn, this dish is a testament to Southern ingenuity, where succulent shrimp meets creamy grits in a flavorful harmony.",
          "details": {
                    "cuisine": "American",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 4,
                    "spiceLevel": "Mild",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "stone-ground grits",
                              "notes": ""
                    },
                    {
                              "amount": 3,
                              "unit": "cups",
                              "name": "water",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "sharp cheddar cheese",
                              "notes": "shredded"
                    },
                    {
                              "amount": 0.5,
                              "unit": "cup",
                              "name": "unsalted butter",
                              "notes": "divided"
                    },
                    {
                              "amount": 1,
                              "unit": "pound",
                              "name": "large shrimp",
                              "notes": "peeled and deveined"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "hot sauce",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "slices",
                              "name": "bacon",
                              "notes": "chopped"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "lemon juice",
                              "notes": "fresh squeezed"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    }
          ],
          "instructions": [
                    "Step 1: Boil water in a pot, then stir in grits and a pinch of salt. Cook until thickened.",
                    "Step 2: Stir in 0.25 cup butter and cheese, cover, and keep warm.",
                    "Step 3: In a skillet, cook bacon until crispy, remove and set aside.",
                    "Step 4: In the bacon fat, cook shrimp until pink. Stir in garlic, cooked bacon, and lemon juice.",
                    "Step 5: Add remaining butter and hot sauce to shrimp.",
                    "Step 6: Serve shrimp mixture over creamy grits."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "saut\u00e9ing"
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
                              "Moon",
                              "Venus"
                    ],
                    "signs": [
                              "Cancer",
                              "Pisces"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 25,
                    "carbsG": 30,
                    "fatG": 30,
                    "fiberG": 2,
                    "sodiumMg": 750,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin A"
                    ],
                    "minerals": [
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 4,
                    "Essence": 3,
                    "Matter": 6,
                    "Substance": 2
          },
          "thermodynamicProperties": {
                    "heat": 0.4,
                    "entropy": 0.3,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.2,
                    "kalchm": 0.6,
                    "monica": 0.7
          },
          "substitutions": []
},
        {
          "name": "Classic American Cheeseburger",
          "description": "The quintessential American sandwich, featuring a smashed and seared beef patty, melted cheese, and fresh toppings on a toasted bun.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 600,
              "unit": "g",
              "name": "ground beef (80/20)",
              "notes": "Formed into 4 loose balls"
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "American cheese",
              "notes": "Essential for melting"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "hamburger buns",
              "notes": "Brioche or potato, buttered and toasted"
            },
            {
              "amount": 4,
              "unit": "leaves",
              "name": "iceberg lettuce",
              "notes": "Crisp"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "tomato",
              "notes": "Thickly sliced"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "mayonnaise",
              "notes": "For spreading"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground"
            }
          ],
          "instructions": [
            "Step 1: Preheat a cast-iron skillet or griddle over high heat until smoking.",
            "Step 2: Place the beef balls onto the griddle and immediately smash them flat with a sturdy spatula.",
            "Step 3: Season generously with salt and pepper. Cook undisturbed for 2-3 minutes to form a dark crust.",
            "Step 4: Flip the patties, top each with a slice of American cheese, and cook for 1 more minute.",
            "Step 5: Toast the buns on the griddle until golden.",
            "Step 6: Assemble the burgers with mayonnaise, lettuce, tomato, and the hot patty."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "bbq"
            ],
            "cookingMethods": [
              "grilling",
              "searing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.4,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Sun",
              "Mars"
            ],
            "signs": [
              "Leo",
              "Taurus"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 550,
            "proteinG": 32,
            "carbsG": 28,
            "fatG": 35,
            "fiberG": 2,
            "sodiumMg": 750,
            "sugarG": 5,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 5,
            "Matter": 7,
            "Substance": 6
          },
          "thermodynamicProperties": {
            "heat": 0.06,
            "entropy": 0.4,
            "reactivity": 1.8,
            "gregsEnergy": -0.5,
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Classic New England Clam Chowder",
          "description": "A thick, creamy, historically rich maritime soup loaded with tender clams, salt pork or bacon, and potatoes.",
          "details": {
            "cuisine": "American (New England)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 40,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "cups",
              "name": "chopped clams",
              "notes": "With their juice reserved"
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "bacon",
              "notes": "Diced"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
              "notes": "Finely diced"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "For thickening"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "potatoes",
              "notes": "Peeled and cubed"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "heavy cream",
              "notes": "Provides the rich base"
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "milk",
              "notes": "To thin out if necessary"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground"
            }
          ],
          "instructions": [
            "Step 1: In a large heavy pot, fry the diced bacon until crisp. Remove bacon but leave the fat.",
            "Step 2: Sauté the onions in the bacon fat until soft and translucent.",
            "Step 3: Whisk in the flour to create a blonde roux, cooking for 2 minutes.",
            "Step 4: Gradually whisk in the reserved clam juice to avoid lumps.",
            "Step 5: Add the potatoes and simmer for 15-20 minutes until tender.",
            "Step 6: Stir in the clams, heavy cream, milk, and black pepper. Heat gently but do not let it boil. Serve with oyster crackers."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "soup"
            ],
            "cookingMethods": [
              "simmering",
              "sautéing"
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
              "Moon",
              "Neptune"
            ],
            "signs": [
              "Cancer",
              "Pisces"
            ],
            "lunarPhases": [
              "Waxing Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 22,
            "carbsG": 30,
            "fatG": 32,
            "fiberG": 3,
            "sodiumMg": 600,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "Vitamin B12"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 6,
            "Matter": 5,
            "Substance": 6
          },
          "thermodynamicProperties": {
            "heat": 0.03,
            "entropy": 0.2,
            "reactivity": 1.1,
            "gregsEnergy": -0.3,
            "kalchm": 0.01,
            "monica": 0.2
          },
          "substitutions": []
        },
        {
          "name": "Southern Biscuits and Sausage Gravy",
          "description": "The pinnacle of Appalachian comfort food. Flaky, buttery buttermilk biscuits drenched in a thick, peppery pork sausage gravy.",
          "details": {
            "cuisine": "American (Southern)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 25,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "winter",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "whole",
              "name": "buttermilk biscuits",
              "notes": "Freshly baked"
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "bulk pork breakfast sausage",
              "notes": "Mild or sage flavored"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "For the gravy"
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "whole milk",
              "notes": "Cold"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Heavily applied"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "salt",
              "notes": "To taste"
            }
          ],
          "instructions": [
            "Step 1: Crumble the pork sausage into a large cast-iron skillet over medium-high heat.",
            "Step 2: Cook until thoroughly browned, leaving the rendered fat in the pan.",
            "Step 3: Sprinkle the flour evenly over the sausage and fat. Stir and cook for 2 minutes to eliminate raw flour taste.",
            "Step 4: Slowly whisk in the cold milk, stirring constantly to prevent lumps.",
            "Step 5: Bring the mixture to a simmer, allowing it to thicken into a rich gravy (about 5-8 minutes).",
            "Step 6: Season heavily with black pepper and salt. Serve immediately over split open biscuits."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch"
            ],
            "cookingMethods": [
              "simmering",
              "frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.2,
            "Earth": 0.5,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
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
            "calories": 650,
            "proteinG": 20,
            "carbsG": 45,
            "fatG": 42,
            "fiberG": 2,
            "sodiumMg": 1100,
            "sugarG": 10,
            "vitamins": [
              "Vitamin D",
              "Calcium"
            ],
            "minerals": [
              "Iron",
              "Phosphorus"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 2,
            "Essence": 5,
            "Matter": 8,
            "Substance": 7
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.25,
            "reactivity": 1.3,
            "gregsEnergy": -0.5,
            "kalchm": 0.02,
            "monica": 0.3
          },
          "substitutions": []
        },
        {
          "name": "Classic Philadelphia Cheesesteak",
          "description": "An iconic urban sandwich featuring paper-thin sliced ribeye steak, caramelized onions, and melted cheese on a long hoagie roll.",
          "details": {
            "cuisine": "American",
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
              "amount": 600,
              "unit": "g",
              "name": "ribeye steak",
              "notes": "Thinly shaved"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
              "notes": "Thinly sliced"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "hoagie rolls",
              "notes": "Split"
            },
            {
              "amount": 8,
              "unit": "slices",
              "name": "provolone cheese",
              "notes": "Or Cheez Whiz"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "vegetable oil",
              "notes": "For the griddle"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "salt",
              "notes": "To taste"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "To taste"
            }
          ],
          "instructions": [
            "Step 1: Heat oil on a flat-top griddle or large skillet over medium-high heat.",
            "Step 2: Add onions and cook until deeply caramelized and sweet.",
            "Step 3: Push onions aside and add the shaved ribeye, chopping it with spatulas as it cooks.",
            "Step 4: Season with salt and pepper, then mix the caramelized onions into the cooked meat.",
            "Step 5: Divide the meat mixture into 4 portions on the griddle. Lay 2 slices of provolone over each portion to melt.",
            "Step 6: Place a split hoagie roll upside down over the melted cheese and meat. Use a spatula to scoop the entire assembly, flipping it over."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food"
            ],
            "cookingMethods": [
              "griddling",
              "searing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.4,
            "Air": 0.1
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
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 720,
            "proteinG": 45,
            "carbsG": 45,
            "fatG": 38,
            "fiberG": 3,
            "sodiumMg": 950,
            "sugarG": 5,
            "vitamins": [
              "Vitamin B12",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 5,
            "Matter": 7,
            "Substance": 6
          },
          "thermodynamicProperties": {
            "heat": 0.05,
            "entropy": 0.35,
            "reactivity": 1.7,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Classic American Apple Pie",
          "description": "A profound symbol of American baking tradition. A flaky, buttery double crust enveloping tart, cinnamon-spiced apples baked until bubbling and syrupy.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "crusts",
              "name": "pie dough",
              "notes": "For top and bottom"
            },
            {
              "amount": 6,
              "unit": "cups",
              "name": "Granny Smith apples",
              "notes": "Peeled, cored, and sliced"
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For sweetness"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cinnamon",
              "notes": "Ground"
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "nutmeg",
              "notes": "Ground"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "To thicken the juices"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lemon juice",
              "notes": "To brighten flavors"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "butter",
              "notes": "Dotted over filling"
            }
          ],
          "instructions": [
            "Step 1: Preheat oven to 425°F (220°C).",
            "Step 2: In a large bowl, toss the sliced apples with sugar, cinnamon, nutmeg, flour, and lemon juice until well coated.",
            "Step 3: Roll out the bottom pie crust and place it into a 9-inch pie dish.",
            "Step 4: Pour the apple filling into the crust, mounding it slightly in the center. Dot the top with small pieces of butter.",
            "Step 5: Cover with the top pie crust. Crimp the edges to seal and cut slits in the top to vent steam.",
            "Step 6: Bake for 45-60 minutes until the crust is golden brown and the filling is visibly bubbling."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "baking"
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
              "Venus",
              "Sun"
            ],
            "signs": [
              "Libra",
              "Taurus"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 3,
            "carbsG": 55,
            "fatG": 18,
            "fiberG": 4,
            "sodiumMg": 220,
            "sugarG": 30,
            "vitamins": [
              "Vitamin C",
              "Vitamin A"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 5,
            "Essence": 6,
            "Matter": 4,
            "Substance": 4
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.25,
            "reactivity": 1.4,
            "gregsEnergy": -0.3,
            "kalchm": 0.01,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Southern BBQ Ribs",
          "description": "A masterclass in low-and-slow wood smoking. These ribs rely on the '3-2-1 method': 3 hours of open smoking for bark formation, 2 hours wrapped in foil with liquid for tenderization, and 1 hour unwrapped and basted to caramelize the sauce. The result is a deep, elemental fusion of wood smoke, rendered pork fat, and sweet-tart spices.",
          "details": {
            "cuisine": "American (Southern)",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 360,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "summer",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "racks",
              "name": "pork spare ribs",
              "notes": "Membrane removed from the back."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "brown sugar",
              "notes": "Base of the dry rub."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "smoked paprika",
              "notes": "For color and smoky depth."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "black pepper",
              "notes": "Coarse ground."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kosher salt",
              "notes": "Essential for dry brining."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "garlic powder",
              "notes": "Aromatic base."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "onion powder",
              "notes": "Aromatic base."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "apple cider",
              "notes": "For wrapping (adds moisture and acidity)."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "BBQ sauce",
              "notes": "Tomato and vinegar-based (e.g., Kansas City style)."
            }
          ],
          "instructions": [
            "Step 1: Prep the meat. Remove the thin, papery membrane from the bone side of the ribs (use a butter knife to pry it up, then grip with a paper towel and pull).",
            "Step 2: The Rub. Mix the brown sugar, paprika, salt, pepper, garlic powder, and onion powder. Coat the ribs heavily on both sides. Let sit at room temperature for 30 minutes, or overnight in the fridge.",
            "Step 3: Smoke (The '3'). Prepare a smoker or grill for indirect heat at 225°F (105°C) using hickory or apple wood. Smoke the ribs bone-side down for 3 hours undisturbed. This creates the 'bark'.",
            "Step 4: Wrap (The '2'). Remove the ribs. Lay out heavy-duty aluminum foil. Place the ribs meat-side down on the foil. Pour the apple cider into the foil packet. Seal tightly. Return to the smoker for 2 hours to steam and break down connective tissue.",
            "Step 5: Glaze (The '1'). Unpack the ribs carefully (they will be very tender). Place them back on the smoker meat-side up. Baste heavily with the BBQ sauce. Smoke for 1 more hour until the sauce is tacky, sticky, and caramelized.",
            "Step 6: Rest. Let the ribs rest for 15 minutes before slicing between the bones. They should bite cleanly off the bone, not fall off entirely."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "bbq"
            ],
            "cookingMethods": [
              "smoking",
              "braising",
              "glazing"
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
              "Sun"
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
            "proteinG": 45,
            "carbsG": 35,
            "fatG": 60,
            "fiberG": 1,
            "sodiumMg": 1200,
            "sugarG": 28,
            "vitamins": [
              "Vitamin B6",
              "Vitamin B12"
            ],
            "minerals": [
              "Zinc",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":3.52,"Essence":3.72,"Matter":4.33,"Substance":3.99},
          thermodynamicProperties: {"heat":0.0804,"entropy":0.4001,"reactivity":2.0228,"gregsEnergy":-0.729,"kalchm":0.0781,"monica":0.7628},
          "substitutions": [
            {
              "originalIngredient": "pork spare ribs",
              "substituteOptions": [
                "beef ribs",
                "jackfruit (for a completely different vegan BBQ application)"
              ]
            },
            {
              "originalIngredient": "apple cider",
              "substituteOptions": [
                "apple cider vinegar mixed with water",
                "beer"
              ]
            }
          ]
        },
        {
          "name": "Authentic Meatloaf with Mashed Potatoes",
          "description": "A classic American diner staple. The structural integrity relies on a 'panade' (milk-soaked breadcrumbs) to retain moisture, while a three-meat blend (beef, pork, veal) provides complex flavor. The iconic ketchup glaze caramelizes in the oven, creating a sweet-tart crust.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 60,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "panko breadcrumbs",
              "notes": "For the panade."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "whole milk",
              "notes": "To soak the breadcrumbs."
            },
            {
              "amount": 1,
              "unit": "lb",
              "name": "ground beef (80/20)",
              "notes": "The base."
            },
            {
              "amount": 0.5,
              "unit": "lb",
              "name": "ground pork",
              "notes": "Adds fat and sweetness."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Finely grated or minced."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten. Acts as the binder."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Worcestershire sauce",
              "notes": "For umami."
            },
            {
              "amount": 1.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Seasoning."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Seasoning."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "ketchup",
              "notes": "For the glaze. Mixed with 1 tbsp brown sugar and 1 tsp vinegar."
            },
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "Russet potatoes",
              "notes": "Peeled and boiled for mashing."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the potatoes."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For the potatoes."
            }
          ],
          "instructions": [
            "Step 1: The Panade. In a large bowl, mix the panko and milk. Let it sit for 5 minutes to hydrate. This prevents a dry meatloaf.",
            "Step 2: The Mix. Add the ground beef, ground pork, grated onion, garlic, eggs, Worcestershire sauce, salt, and pepper to the panade.",
            "Step 3: The Knead. Using your hands, gently mix all the ingredients together. Do not squeeze or overwork the meat, or it will become dense and tough.",
            "Step 4: Shape. Preheat oven to 375°F (190°C). Transfer the meat mixture to a foil-lined baking sheet. Gently shape it into a free-form 9x5 inch loaf. (A free-form loaf on a sheet pan develops a better crust than one baked inside a loaf pan).",
            "Step 5: The Glaze. Whisk the ketchup, brown sugar, and vinegar together. Spread exactly half of this glaze evenly over the top and sides of the raw meatloaf.",
            "Step 6: Bake. Bake for 45 minutes.",
            "Step 7: Second Glaze. Remove from oven, spread the remaining glaze over the top, and bake for another 10-15 minutes, or until the internal temperature reaches 160°F (71°C).",
            "Step 8: Mash. While baking, boil the potatoes until tender. Drain, return to the hot pot to dry slightly, then mash thoroughly with the warmed cream, butter, and salt.",
            "Step 9: Rest. Let the meatloaf rest for 10 minutes before slicing to allow the juices to redistribute. Serve thick slices alongside the mashed potatoes."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "comfort food"
            ],
            "cookingMethods": [
              "baking",
              "mixing",
              "boiling",
              "mashing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.25,
            "Earth": 0.4,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Earth"
            ],
            "signs": [
              "Taurus",
              "Capricorn"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 38,
            "carbsG": 45,
            "fatG": 35,
            "fiberG": 4,
            "sodiumMg": 920,
            "sugarG": 12,
            "vitamins": [
              "Vitamin B12",
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":4.29,"Essence":5.42,"Matter":7.09,"Substance":6.6},
          thermodynamicProperties: {"heat":0.0468,"entropy":0.3582,"reactivity":1.6306,"gregsEnergy":-0.5373,"kalchm":0.0,"monica":0.9674},
          "substitutions": [
            {
              "originalIngredient": "ground pork",
              "substituteOptions": [
                "ground veal",
                "all ground beef"
              ]
            },
            {
              "originalIngredient": "panko breadcrumbs",
              "substituteOptions": [
                "crushed saltine crackers",
                "quick oats"
              ]
            }
          ]
        },
        {
          "name": "Fried Chicken with Buttermilk Biscuits",
          "description": "The masterpiece of Southern American frying alchemy. A buttermilk brine tenderizes the meat via lactic acid, while a seasoned flour dredge creates an intensely shaggy, crisp crust through rapid moisture evaporation in hot oil. Paired with cloud-like layered biscuits.",
          "details": {
            "cuisine": "American (Southern)",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 30,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "chicken",
              "notes": "Cut into 8 pieces."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "buttermilk",
              "notes": "For the brine."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "hot sauce",
              "notes": "For the brine."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "For the dredge."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kosher salt",
              "notes": "For the dredge."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "black pepper",
              "notes": "For the dredge."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "paprika",
              "notes": "For the dredge."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "garlic powder",
              "notes": "For the dredge."
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "peanut oil or shortening",
              "notes": "For deep frying."
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "buttermilk biscuits",
              "notes": "Baked fresh."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "honey",
              "notes": "For drizzling."
            }
          ],
          "instructions": [
            "Step 1: The Brine. In a large bowl, whisk the buttermilk and hot sauce. Add the chicken pieces, ensuring they are submerged. Cover and refrigerate for at least 4 hours, up to 24 hours.",
            "Step 2: The Dredge. In a wide, shallow dish, whisk together the flour, salt, pepper, paprika, and garlic powder.",
            "Step 3: Coating. Remove a piece of chicken from the buttermilk, letting excess drip off. Drop it into the flour mixture, pressing the flour firmly into the meat to create flakes. Shake off excess.",
            "Step 4: Rest. Place the breaded chicken on a wire rack for 15 minutes. This hydrates the flour and helps the crust stick.",
            "Step 5: Heat the oil. Heat the oil in a heavy Dutch oven or cast-iron skillet to 350°F (175°C).",
            "Step 6: Fry. Carefully slide the chicken into the oil, skin side down. Fry in batches (do not crowd). Cook for 12-15 minutes, turning occasionally, until deeply golden brown and the internal temperature reaches 165°F (74°C).",
            "Step 7: Drain on a clean wire rack over paper towels.",
            "Step 8: Serve hot alongside freshly baked buttermilk biscuits, drizzled with honey."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "comfort food"
            ],
            "cookingMethods": [
              "brining",
              "deep-frying"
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
              "Venus"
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
            "calories": 850,
            "proteinG": 42,
            "carbsG": 55,
            "fatG": 45,
            "fiberG": 3,
            "sodiumMg": 1400,
            "sugarG": 18,
            "vitamins": [
              "Niacin",
              "Vitamin B6"
            ],
            "minerals": [
              "Iron",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":3.48,"Essence":4.63,"Matter":4.55,"Substance":4.45},
          thermodynamicProperties: {"heat":0.0606,"entropy":0.3424,"reactivity":2.277,"gregsEnergy":-0.719,"kalchm":0.1222,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "chicken",
              "substituteOptions": [
                "oyster mushrooms (for vegan fried 'chicken')",
                "cauliflower blossoms"
              ]
            },
            {
              "originalIngredient": "buttermilk",
              "substituteOptions": [
                "kefir",
                "milk mixed with lemon juice"
              ]
            }
          ]
        },
            {
              "id": "american-dinner-all-sloppy-joes",
              "name": "Sloppy Joes",
              "description": "Saucy, tangy-sweet American diner favorite of browned ground beef simmered with diced bell pepper and onion in rich tomato sauce, ketchup, brown sugar, mustard, and Worcestershire sauce piled onto toasted brioche buns.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 10,
                "cookTimeMinutes": 25,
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
                  "name": "ground beef",
                  "notes": "85/15 ground beef for hearty texture without excess grease."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Finely diced."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "green bell pepper",
                  "notes": "Finely diced."
                },
                {
                  "amount": 2,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "tomato sauce",
                  "notes": "Savory base."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "ketchup",
                  "notes": "Classic sweet diner tang."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "brown sugar",
                  "notes": "Balances acidity."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "worcestershire sauce",
                  "notes": "Deep umami backbone."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Sharp tang to cut richness."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "apple cider vinegar",
                  "notes": "Bright lift."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "smoked paprika",
                  "notes": "Subtle warmth."
                },
                {
                  "amount": 8,
                  "unit": "oz",
                  "name": "brioche",
                  "notes": "4 soft hamburger buns, lightly toasted."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For softening aromatics."
                }
              ],
              "instructions": [
                "Step 1: Brown the beef. Heat oil in a large skillet over medium-high heat. Add ground beef and cook 6 minutes, breaking into fine crumbles until deeply browned. Drain excess fat if needed.",
                "Step 2: Soften vegetables. Add diced onion and green bell pepper; sauté 5 minutes until tender. Stir in minced garlic and smoked paprika for 30 seconds.",
                "Step 3: Simmer the tangy sauce. Pour in tomato sauce, ketchup, brown sugar, Worcestershire sauce, Dijon mustard, apple cider vinegar, and 1/4 cup water. Stir well.",
                "Step 4: Reduce until spoon-thick. Simmer uncovered over medium-low heat 10 to 12 minutes, stirring occasionally, until thick, glossy, and richly saucy (not watery).",
                "Step 5: Toast brioche buns cut-side down and pile generously with hot Sloppy Joe mixture."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "sandwich"
                ],
                "cookingMethods": [
                  "sautéing",
                  "simmering"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.3308,
                "Water": 0.2115,
                "Earth": 0.2962,
                "Air": 0.1615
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
                "calories": 687,
                "proteinG": 45,
                "carbsG": 50,
                "fatG": 34,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 4.52,
                "Essence": 5.14,
                "Matter": 5.54,
                "Substance": 5
              },
              "thermodynamicProperties": {
                "heat": 0.0768,
                "entropy": 0.364,
                "reactivity": 2.1147,
                "gregsEnergy": -0.693,
                "kalchm": 0.1004,
                "monica": -0.1426
              },
              "substitutions": [
                {
                  "originalIngredient": "ground beef",
                  "substituteOptions": [
                    "ground turkey",
                    "brown lentils for vegetarian"
                  ]
                },
                {
                  "originalIngredient": "dijon mustard",
                  "substituteOptions": [
                    "yellow mustard"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-southern-chicken-and-dumplings",
              "name": "Southern Chicken and Dumplings",
              "description": "Velvety, thyme-scented Southern comfort stew loaded with tender shredded chicken, carrots, celery, and sweet peas topped with fluffy pillowy buttermilk drop dumplings steamed right in the pot.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 35,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "chicken",
                  "notes": "Boneless skinless chicken thighs, trimmed."
                },
                {
                  "amount": 5,
                  "unit": "cups",
                  "name": "chicken broth",
                  "notes": "Rich low-sodium broth."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Creates classic silky gravy consistency."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "carrots",
                  "notes": "Sliced into thick coins."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "celery",
                  "notes": "Sliced."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Diced."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "peas",
                  "notes": "Frozen green peas, folded in near the end."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "all-purpose flour",
                  "notes": "For fluffy dumplings, plus 3 tbsp for thickening the stew."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "baking powder",
                  "notes": "Lifts the drop dumplings."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "buttermilk",
                  "notes": "Cold, gives tender tangy dumplings."
                },
                {
                  "amount": 5,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "3 tbsp for stew roux, 2 tbsp melted for dumpling dough."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "thyme",
                  "notes": "Fresh thyme leaves."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Divided between stew and dumplings."
                }
              ],
              "instructions": [
                "Step 1: Brown chicken briefly. Melt 3 tbsp butter in a Dutch oven over medium-high heat. Sear chicken lightly 3 minutes per side for fond; transfer out.",
                "Step 2: Build creamy stew base. Sauté onion, carrots, and celery 5 minutes. Sprinkle in 3 tbsp flour and thyme; stir 90 seconds to cook out raw flour taste. Slowly whisk in chicken broth and return chicken.",
                "Step 3: Simmer until tender. Simmer gently 15 minutes until chicken hits 165°F (74°C). Remove chicken, shred into generous chunks, return to pot with heavy cream and peas.",
                "Step 4: Mix drop dumplings. Whisk remaining 1.5 cups flour, baking powder, and 1/2 tsp salt. Stir in cold buttermilk and 2 tbsp melted butter just until a shaggy soft dough forms (do not overmix).",
                "Step 5: Steam dumplings. Drop rounded tablespoonfuls of dough over the gently simmering stew. Cover tightly with a lid and simmer untouched on low 14 to 15 minutes until dumplings puff and a toothpick comes out clean. Serve piping hot with cracked black pepper."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course",
                  "stew"
                ],
                "cookingMethods": [
                  "simmering",
                  "steaming",
                  "sautéing"
                ]
              },
              "allergens": [
                "wheat",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.1685,
                "Water": 0.3031,
                "Earth": 0.3408,
                "Air": 0.1876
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
                "calories": 567,
                "proteinG": 44,
                "carbsG": 38,
                "fatG": 26,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 2.87,
                "Essence": 4.51,
                "Matter": 5.85,
                "Substance": 5.61
              },
              "thermodynamicProperties": {
                "heat": 0.0293,
                "entropy": 0.3285,
                "reactivity": 1.5709,
                "gregsEnergy": -0.4867,
                "kalchm": 0,
                "monica": -0.0304
              },
              "substitutions": [
                {
                  "originalIngredient": "buttermilk",
                  "substituteOptions": [
                    "whole milk plus 2 tsp lemon juice"
                  ]
                },
                {
                  "originalIngredient": "heavy cream",
                  "substituteOptions": [
                    "evaporated milk"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-baked-macaroni-and-cheese",
              "name": "Baked Macaroni and Cheese",
              "description": "Ultra-creamy Southern-style oven macaroni baked inside a silky sharp cheddar, Gruyère, and Dijon-kissed béchamel crowned with crunchy golden buttered panko breadcrumbs.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 25,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 16,
                  "unit": "oz",
                  "name": "macaroni",
                  "notes": "Elbow macaroni, boiled 2 minutes shy of al dente."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Sharp cheddar, freshly grated off the block for silky melting."
                },
                {
                  "amount": 6,
                  "unit": "oz",
                  "name": "gruyere",
                  "notes": "Freshly grated, adds nutty depth."
                },
                {
                  "amount": 2,
                  "unit": "oz",
                  "name": "parmesan",
                  "notes": "Grated, divided between sauce and breadcrumb crust."
                },
                {
                  "amount": 5,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "4 tbsp for roux, 1 tbsp melted for topping."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "Creates classic stable cheese sauce."
                },
                {
                  "amount": 2.5,
                  "unit": "cups",
                  "name": "whole milk",
                  "notes": "Warmed gently before whisking into roux."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Prevents baked sauce from splitting."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "dijon mustard",
                  "notes": "Brightens and amplifies cheddar sharpness."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "smoked paprika",
                  "notes": "Warm golden hue and subtle smoke."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "panko breadcrumbs",
                  "notes": "Tossed with melted butter for shattering top."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust to taste."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 375°F (190°C) and butter a 9x13-inch baking dish. Boil elbow macaroni 2 minutes shy of package time in salted water; drain.",
                "Step 2: Cook blond roux. Melt 4 tbsp butter in a large saucepan over medium heat. Whisk in flour and cook 2 minutes until pale and nutty.",
                "Step 3: Build béchamel. Slowly whisk in warm whole milk and heavy cream. Simmer gently 4 to 5 minutes until thickened enough to coat the back of a spoon.",
                "Step 4: Melt cheeses off heat. Remove saucepan from burner and whisk in Dijon mustard, smoked paprika, salt, black pepper, and two-thirds of the grated cheddar, Gruyère, and half the Parmesan until satin smooth.",
                "Step 5: Assemble and top. Fold drained macaroni into the cheese sauce, pour half into the dish, scatter remaining cheddar/Gruyère, then add remaining pasta. Mix panko with 1 tbsp melted butter and remaining Parmesan and scatter across top.",
                "Step 6: Bake uncovered 20 to 25 minutes until golden brown and bubbling gently at the edges. Rest 10 minutes before scooping."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "side dish",
                  "casserole"
                ],
                "cookingMethods": [
                  "boiling",
                  "simmering",
                  "baking"
                ]
              },
              "allergens": [
                "wheat",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.225,
                "Water": 0.2208,
                "Earth": 0.4,
                "Air": 0.1542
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
                "calories": 774,
                "proteinG": 31,
                "carbsG": 59,
                "fatG": 47,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 3.12,
                "Essence": 4.58,
                "Matter": 6.44,
                "Substance": 6.04
              },
              "thermodynamicProperties": {
                "heat": 0.0308,
                "entropy": 0.3416,
                "reactivity": 1.4388,
                "gregsEnergy": -0.4607,
                "kalchm": 0,
                "monica": -0.026
              },
              "substitutions": [
                {
                  "originalIngredient": "gruyere",
                  "substituteOptions": [
                    "monterey jack",
                    "fontina"
                  ]
                },
                {
                  "originalIngredient": "panko breadcrumbs",
                  "substituteOptions": [
                    "regular breadcrumbs"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-bbq-pulled-pork",
              "name": "BBQ Pulled Pork",
              "description": "Slow-braised pork shoulder coated in a smoky paprika-brown-sugar dry rub until fork-shreddable, then tossed with tangy apple cider vinegar and rich barbecue sauce piled onto toasted brioche buns.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 240,
                "baseServingSize": 8,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 3.5,
                  "unit": "lbs",
                  "name": "pork",
                  "notes": "Boneless pork shoulder (Boston butt), trimmed of excess hard fat."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "brown sugar",
                  "notes": "Forms a sweet caramelized bark."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "smoked paprika",
                  "notes": "Delivers classic backyard smoke note indoors."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "chili powder",
                  "notes": "Adds gentle warmth."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "ground cumin",
                  "notes": "Earthy balance."
                },
                {
                  "amount": 2,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Even deep seasoning."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "black pepper",
                  "notes": "Coarsely ground."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Thickly sliced as a braising bed."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Smashed."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "chicken broth",
                  "notes": "Braising liquid."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "apple cider vinegar",
                  "notes": "Brightens the rich shredded pork."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "bbq sauce",
                  "notes": "Classic tomato-molasses barbecue sauce."
                },
                {
                  "amount": 16,
                  "unit": "oz",
                  "name": "brioche",
                  "notes": "8 toasted hamburger buns for serving."
                }
              ],
              "instructions": [
                "Step 1: Rub the pork. Whisk brown sugar, smoked paprika, chili powder, cumin, salt, and black pepper. Massage generously all over the pork shoulder.",
                "Step 2: Sear for bark. Preheat oven to 300°F (150°C). In a heavy Dutch oven over medium-high heat, sear pork briefly on top and bottom (2 minutes per side) until caramelized; transfer out.",
                "Step 3: Build braising bed. Scatter sliced onion and smashed garlic across the pot bottom. Pour in chicken broth and half the apple cider vinegar, scraping up fond. Nestle pork back in, fat-cap up.",
                "Step 4: Slow-roast covered. Cover tightly with a lid and roast 3.5 to 4 hours until internal temperature reaches 200°F to 205°F (93°C to 96°C) and meat shreds effortlessly with forks.",
                "Step 5: Shred and dress. Transfer pork to a large bowl, discard excess fat, and shred into juicy strands. Stir in remaining cider vinegar, 1/2 cup strained braising juices, and barbecue sauce. Pile hot onto toasted brioche buns."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "main course"
                ],
                "cookingMethods": [
                  "braising",
                  "roasting",
                  "slow-cooking"
                ]
              },
              "allergens": [
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.3438,
                "Water": 0.2062,
                "Earth": 0.2985,
                "Air": 0.1515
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
                "calories": 778,
                "proteinG": 61,
                "carbsG": 48,
                "fatG": 37,
                "fiberG": 3
              },
              "alchemicalProperties": {
                "Spirit": 4.53,
                "Essence": 3.86,
                "Matter": 4.97,
                "Substance": 4.79
              },
              "thermodynamicProperties": {
                "heat": 0.1013,
                "entropy": 0.5004,
                "reactivity": 2.1093,
                "gregsEnergy": -0.9543,
                "kalchm": 0.0329,
                "monica": -0.1325
              },
              "substitutions": [
                {
                  "originalIngredient": "brioche",
                  "substituteOptions": [
                    "potato rolls",
                    "cornbread"
                  ]
                },
                {
                  "originalIngredient": "bbq sauce",
                  "substituteOptions": [
                    "tangy cider vinegar mop sauce"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-beef-chili-con-carne",
              "name": "Beef Chili con Carne",
              "description": "Rich, deeply spiced pot of browned chuck beef simmered with chili powder, cumin, smoked paprika, fire-crushed tomatoes, kidney beans, onions, and bell pepper until velvety and ladle-thick.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 60,
                "baseServingSize": 6,
                "spiceLevel": "Medium",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "ground beef",
                  "notes": "Coarse-ground 80/20 chuck."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Diced."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "red bell pepper",
                  "notes": "Diced."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "chili powder",
                  "notes": "Rich dried-chile blend."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "ground cumin",
                  "notes": "Warm earthy backbone."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "smoked paprika",
                  "notes": "Deepens smokiness."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Dried oregano."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "tomato paste",
                  "notes": "Caramelized with the spices."
                },
                {
                  "amount": 28,
                  "unit": "oz",
                  "name": "canned crushed tomatoes",
                  "notes": "Hearty body."
                },
                {
                  "amount": 15,
                  "unit": "oz",
                  "name": "kidney beans",
                  "notes": "Drained and rinsed."
                },
                {
                  "amount": 1.5,
                  "unit": "cups",
                  "name": "beef broth",
                  "notes": "Rich simmering base."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For sautéing."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust to taste."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "cheddar cheese",
                  "notes": "Shredded, for serving.",
                  "optional": true
                }
              ],
              "instructions": [
                "Step 1: Brown beef deeply. Heat olive oil in a Dutch oven over medium-high heat. Brown ground beef in two batches until well-seared (8 minutes total); spoon off excess grease if desired.",
                "Step 2: Soften vegetables. Add onion and red bell pepper; sauté 6 minutes until soft and slightly caramelized. Add garlic, chili powder, cumin, smoked paprika, oregano, and tomato paste; stir 2 minutes until deeply fragrant.",
                "Step 3: Simmer slowly. Pour in crushed tomatoes, beef broth, kidney beans, and salt. Bring to a boil, reduce heat to low, and simmer partially covered 45 minutes, stirring every 10 minutes so the bottom never catches.",
                "Step 4: Adjust thickness and seasoning. Simmer uncovered the last 10 minutes for thick spoon-coating body. Taste and balance salt or heat.",
                "Step 5: Ladle into warmed bowls and top with shredded cheddar cheese, scallions, or sour cream."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "stew"
                ],
                "cookingMethods": [
                  "sautéing",
                  "simmering"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.3347,
                "Water": 0.212,
                "Earth": 0.312,
                "Air": 0.1413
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
                "calories": 643,
                "proteinG": 54,
                "carbsG": 32,
                "fatG": 34,
                "fiberG": 11
              },
              "alchemicalProperties": {
                "Spirit": 4.87,
                "Essence": 6.05,
                "Matter": 7.42,
                "Substance": 6.8
              },
              "thermodynamicProperties": {
                "heat": 0.0544,
                "entropy": 0.3579,
                "reactivity": 1.7854,
                "gregsEnergy": -0.5846,
                "kalchm": 0.0001,
                "monica": -0.0352
              },
              "substitutions": [
                {
                  "originalIngredient": "kidney beans",
                  "substituteOptions": [
                    "black beans",
                    "pinto beans"
                  ]
                },
                {
                  "originalIngredient": "ground beef",
                  "substituteOptions": [
                    "cubed beef chuck",
                    "ground turkey"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-classic-beef-stew",
              "name": "Classic Beef Stew",
              "description": "Deeply comforting slow-braised chuck beef seared dark brown and simmered with red wine, rich beef broth, tomato paste, garlic, thyme, sweet carrots, celery, and tender Yukon gold potatoes.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 120,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2.25,
                  "unit": "lbs",
                  "name": "beef",
                  "notes": "Beef chuck roast, cut into 1.5-inch cubes and patted thoroughly dry."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "Lightly dusts the beef to thicken the gravy naturally."
                },
                {
                  "amount": 1.25,
                  "unit": "lbs",
                  "name": "yukon gold potatoes",
                  "notes": "Cut into 1.5-inch chunks."
                },
                {
                  "amount": 2,
                  "unit": "cups",
                  "name": "carrots",
                  "notes": "Cut into thick 1-inch diagonal chunks."
                },
                {
                  "amount": 1.25,
                  "unit": "cups",
                  "name": "celery",
                  "notes": "Cut into 1-inch pieces."
                },
                {
                  "amount": 1,
                  "unit": "medium",
                  "name": "yellow onion",
                  "notes": "Roughly diced."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Minced."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "tomato paste",
                  "notes": "Adds mahogany umami."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "dry red wine",
                  "notes": "Cabernet or Merlot for rich fond deglaze."
                },
                {
                  "amount": 3,
                  "unit": "cups",
                  "name": "beef broth",
                  "notes": "Low-sodium."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "worcestershire sauce",
                  "notes": "Deepens savory aroma."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "peas",
                  "notes": "Frozen green peas, folded in at the end."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "For hard searing."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "thyme",
                  "notes": "Fresh thyme leaves."
                },
                {
                  "amount": 1.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust as stew reduces."
                }
              ],
              "instructions": [
                "Step 1: Brown the beef properly. Season dry chuck cubes with salt and pepper and toss lightly in flour. Heat oil in a Dutch oven over medium-high heat. Sear beef in two uncrowded batches until deeply browned on all sides (6 to 8 minutes total); transfer out.",
                "Step 2: Cook aromatics. Sauté onion, celery, and half the carrots 5 minutes. Stir in garlic, thyme, and tomato paste for 2 minutes until darkened.",
                "Step 3: Deglaze and braise. Pour in red wine, scraping up all browned bits from the pot bottom, and simmer 3 minutes until reduced slightly. Add beef broth, Worcestershire sauce, and browned beef.",
                "Step 4: Slow simmer. Bring to a bare simmer, cover tightly, and cook on lowest heat (or 325°F/165°C oven) for 75 minutes until beef starts yielding.",
                "Step 5: Add root vegetables. Stir in potatoes and remaining carrots; cover and simmer 30 to 35 minutes more until both beef and potatoes are fork-tender and gravy is glossy. Fold in peas for 2 minutes and serve hot."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "stew",
                  "main course"
                ],
                "cookingMethods": [
                  "searing",
                  "braising",
                  "simmering"
                ]
              },
              "allergens": [
                "wheat"
              ],
              "elementalProperties": {
                "Fire": 0.2467,
                "Water": 0.2367,
                "Earth": 0.34,
                "Air": 0.1766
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
                "calories": 695,
                "proteinG": 51,
                "carbsG": 39,
                "fatG": 31,
                "fiberG": 6
              },
              "alchemicalProperties": {
                "Spirit": 4.11,
                "Essence": 4.77,
                "Matter": 7.28,
                "Substance": 6.56
              },
              "thermodynamicProperties": {
                "heat": 0.0452,
                "entropy": 0.3764,
                "reactivity": 1.4265,
                "gregsEnergy": -0.4918,
                "kalchm": 0,
                "monica": -0.0255
              },
              "substitutions": [
                {
                  "originalIngredient": "dry red wine",
                  "substituteOptions": [
                    "extra beef broth plus 1 tbsp balsamic vinegar"
                  ]
                },
                {
                  "originalIngredient": "yukon gold potatoes",
                  "substituteOptions": [
                    "russet potatoes"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-maryland-crab-cakes",
              "name": "Maryland Crab Cakes",
              "description": "Delicate Chesapeake-style cakes packed almost entirely with sweet lump crab meat held by just enough mayonnaise, egg, Dijon, Worcestershire, parsley, lemon, and crushed panko crusted golden.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 10,
                "baseServingSize": 4,
                "spiceLevel": "Mild",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 16,
                  "unit": "oz",
                  "name": "crab",
                  "notes": "Jumbo lump or backfin crab meat, carefully picked for shells."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "panko breadcrumbs",
                  "notes": "Light minimal binder so crab remains the star."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "mayonnaise",
                  "notes": "Rich cohesive binder."
                },
                {
                  "amount": 1,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Lightly beaten."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Bright warmth."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "worcestershire sauce",
                  "notes": "Classic savory backbone."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh juice plus wedges for serving."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "paprika",
                  "notes": "Echoes Chesapeake seasoning blend."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "cayenne pepper",
                  "notes": "Subtle tingle."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "parsley",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Blended with oil for golden sear."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "olive oil",
                  "notes": "Raises butter smoke point."
                }
              ],
              "instructions": [
                "Step 1: Whisk the binder. In a large bowl combine mayonnaise, egg, Dijon mustard, Worcestershire sauce, lemon juice, paprika, cayenne, parsley, and a pinch of salt and pepper.",
                "Step 2: Fold crab gently. Add crab meat and panko; fold softly with a rubber spatula just to combine while keeping big crab lumps intact.",
                "Step 3: Shape and chill. Gently form 8 plump 1-inch-thick patties on a parchment-lined tray. Refrigerate 20 to 30 minutes so they hold firmly while searing.",
                "Step 4: Pan-sear golden. Warm olive oil and butter in a nonstick or cast-iron skillet over medium heat. Fry cakes 3 to 4 minutes per side until deeply browned, crisp, and heated through (165°F/74°C internal).",
                "Step 5: Transfer to warmed plates and serve right away with fresh lemon wedges and tartar or remoulade sauce."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "seafood",
                  "appetizer"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "shellfish",
                "wheat",
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.2458,
                "Water": 0.275,
                "Earth": 0.2725,
                "Air": 0.2067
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
                "calories": 473,
                "proteinG": 28,
                "carbsG": 24,
                "fatG": 30,
                "fiberG": 2
              },
              "alchemicalProperties": {
                "Spirit": 3.93,
                "Essence": 5.11,
                "Matter": 4.53,
                "Substance": 4.46
              },
              "thermodynamicProperties": {
                "heat": 0.0703,
                "entropy": 0.3415,
                "reactivity": 2.672,
                "gregsEnergy": -0.8421,
                "kalchm": 1.2242,
                "monica": 1.5583
              },
              "substitutions": [
                {
                  "originalIngredient": "panko breadcrumbs",
                  "substituteOptions": [
                    "crushed saltine crackers"
                  ]
                },
                {
                  "originalIngredient": "unsalted butter",
                  "substituteOptions": [
                    "olive oil"
                  ]
                }
              ]
            },
            {
              "id": "american-dinner-all-beer-battered-fish-and-chips",
              "name": "Beer-Battered Fish and Chips",
              "description": "Pub-style flaky white cod cloaked in an airy, shattering cornstarch-and-flour batter (traditionally brewed with cold lager or sparkling water) fried golden alongside double-cooked crispy hand-cut russet fries.",
              "details": {
                "cuisine": "American",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 25,
                "baseServingSize": 4,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "cod",
                  "notes": "Thick loin fillets cut into 4 large pieces and patted bone dry."
                },
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "russet potatoes",
                  "notes": "Cut into 1/2-inch batons, soaked in cold water, and patted dry."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "Plus 1/4 cup extra for dusting the dry fish."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "cornstarch",
                  "notes": "Delivers extra glassy crispness."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "baking powder",
                  "notes": "Creates bubbly pub-style puff."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "water",
                  "notes": "Ice-cold sparkling water or light lager beer for maximum lift."
                },
                {
                  "amount": 0.5,
                  "unit": "tsp",
                  "name": "paprika",
                  "notes": "Warm golden crust color."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Divided between batter, fish, and hot fries."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "vegetable oil",
                  "notes": "For deep-frying fish and chips (about 2-inch depth)."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Fresh wedges for squeezing over the hot crust."
                }
              ],
              "instructions": [
                "Step 1: Par-fry the chips. Heat oil to 325°F (165°C). Fry dried russet potato batons 5 to 6 minutes until soft inside and pale; drain on a wire rack.",
                "Step 2: Whisk cold batter right before frying. Combine 1 cup flour, cornstarch, baking powder, paprika, and 1/2 tsp salt. Whisk in ice-cold water (or cold lager beer) just until barely smooth with a few tiny lumps.",
                "Step 3: Dredge and batter fish. Season cod lightly with salt, dust in extra flour (shaking off excess), then dip into cold batter letting excess drip briefly.",
                "Step 4: Fry fish crisp. Raise oil to 365°F (185°C). Lower battered fillets slowly away from you; fry 5 to 6 minutes turning once until deeply golden, puffed, and 145°F (63°C) flaky inside. Drain on a rack and sprinkle with salt.",
                "Step 5: Crisp the chips. Refry potatoes at 375°F (190°C) for 2 to 3 minutes until shatteringly crisp and golden. Toss with salt and serve straight away with fish, lemon wedges, and malt vinegar or tartar sauce."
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
                "wheat"
              ],
              "elementalProperties": {
                "Fire": 0.179,
                "Water": 0.319,
                "Earth": 0.308,
                "Air": 0.194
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
                "calories": 655,
                "proteinG": 39,
                "carbsG": 81,
                "fatG": 19,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 2.02,
                "Essence": 3.09,
                "Matter": 4.3,
                "Substance": 4.01
              },
              "thermodynamicProperties": {
                "heat": 0.0275,
                "entropy": 0.3148,
                "reactivity": 1.4072,
                "gregsEnergy": -0.4154,
                "kalchm": 0.001,
                "monica": -0.0426
              },
              "substitutions": [
                {
                  "originalIngredient": "cod",
                  "substituteOptions": [
                    "haddock",
                    "halibut"
                  ]
                },
                {
                  "originalIngredient": "water",
                  "substituteOptions": [
                    "cold pale lager beer",
                    "club soda"
                  ]
                }
              ]
            }
        ],
      spring: [
        {
          "name": "Spring Pea Risotto with Grilled Lamb Chops",
          "description": "An elegant integration of Italian technique and American spring ingredients. The risotto utilizes continuous agitation to release arborio starches, creating a creamy emulsion without heavy cream. It serves as a verdant, earthy bed for aggressively charred, medium-rare lamb.",
          "details": {
            "cuisine": "American (New American)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "Arborio or Carnaroli rice",
              "notes": "Never rinse the rice."
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "chicken or vegetable stock",
              "notes": "Must be kept hot in a separate pot."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "dry white wine",
              "notes": "For deglazing."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "shallot",
              "notes": "Finely minced."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "fresh or frozen peas",
              "notes": "Thawed if frozen. Half pureed, half left whole."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "Parmigiano-Reggiano",
              "notes": "Freshly grated."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Cold, for finishing (mantecatura)."
            },
            {
              "amount": 8,
              "unit": "whole",
              "name": "lamb rib chops",
              "notes": "Frenched."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "For the lamb and risotto base."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh mint",
              "notes": "Finely chopped, for garnish."
            }
          ],
          "instructions": [
            "Step 1: Prep the peas. Blanch the peas in boiling water for 2 minutes. Transfer half to a blender with a splash of water and puree until smooth. Set both the puree and whole peas aside.",
            "Step 2: Prep the lamb. Rub the lamb chops with olive oil, salt, and pepper. Let them sit at room temperature while making the risotto.",
            "Step 3: Start the Risotto. In a wide, heavy-bottomed pan, heat 1 tbsp olive oil over medium heat. Add the minced shallot and cook until translucent (3 minutes).",
            "Step 4: Toast the rice. Add the Arborio rice to the pan. Stir constantly for 2 minutes until the edges of the grains become translucent (tostatura).",
            "Step 5: Deglaze. Pour in the white wine. Stir until the liquid is almost completely absorbed.",
            "Step 6: The Ladle and Stir. Add the hot stock one ladleful (about 1/2 cup) at a time. Stir continuously and vigorously. Wait until the liquid is mostly absorbed before adding the next ladle. This process takes exactly 18-20 minutes.",
            "Step 7: Grill the lamb. While the risotto is in its final 5 minutes, heat a grill pan over high heat. Sear the lamb chops for exactly 2-3 minutes per side for a perfect medium-rare. Let them rest.",
            "Step 8: Finish the Risotto (Mantecatura). When the rice is al dente, remove from heat. Vigorously stir in the pea puree, whole peas, cold butter, and Parmigiano-Reggiano until it becomes violently creamy.",
            "Step 9: Serve immediately. The risotto should spread slightly on the plate. Top with the rested lamb chops and a sprinkle of fresh mint."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "fine dining"
            ],
            "cookingMethods": [
              "simmering",
              "stirring",
              "grilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.35,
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
              "Aries"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 38,
            "carbsG": 48,
            "fatG": 32,
            "fiberG": 6,
            "sodiumMg": 600,
            "sugarG": 5,
            "vitamins": [
              "Vitamin K",
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":2.59,"Essence":3.73,"Matter":4.76,"Substance":4.3},
          thermodynamicProperties: {"heat":0.0369,"entropy":0.3025,"reactivity":1.5352,"gregsEnergy":-0.4275,"kalchm":0.0018,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "lamb chops",
              "substituteOptions": [
                "scallops",
                "grilled king oyster mushrooms (vegan)"
              ]
            },
            {
              "originalIngredient": "Arborio rice",
              "substituteOptions": [
                "Carnaroli rice",
                "Vialone Nano"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Grilled Cedar Plank Salmon with Summer Vegetables",
          "description": "A Native American-inspired grilling technique from the Pacific Northwest. The wet cedar plank acts as a buffer against direct flame, allowing the salmon to gently roast/steam while infusing the flesh with a profound, aromatic wood smoke.",
          "details": {
            "cuisine": "American (Pacific Northwest)",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 20,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "cedar grilling plank",
              "notes": "Must be untreated, food-grade cedar. Soaked in water for at least 2 hours."
            },
            {
              "amount": 1,
              "unit": "side",
              "name": "salmon fillet (about 1.5 lbs)",
              "notes": "Skin on, pin bones removed."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "For brushing the fish."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Dijon mustard",
              "notes": "For the glaze."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "maple syrup",
              "notes": "For the glaze."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "fresh dill",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "lemon",
              "notes": "Sliced into thin rounds."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "summer squash (zucchini/yellow squash)",
              "notes": "Sliced, tossed with oil and grilled alongside."
            }
          ],
          "instructions": [
            "Step 1: Soak the plank. Submerge the cedar plank in water (weigh it down with a bowl) for at least 2 hours. This prevents it from catching fire on the grill.",
            "Step 2: Prepare the glaze. In a small bowl, whisk together the olive oil, Dijon mustard, maple syrup, chopped dill, salt, and pepper.",
            "Step 3: Prep the salmon. Pat the salmon skin completely dry. Place it skin-side down on the soaked cedar plank.",
            "Step 4: Glaze. Brush the mustard-maple glaze evenly over the flesh of the salmon. Arrange the thin lemon slices in a line down the center of the fish.",
            "Step 5: Heat the grill. Prepare a grill for medium-high heat (about 400°F).",
            "Step 6: Grill the plank. Place the plank directly on the grill grates over direct heat. Close the grill lid. The wood will begin to smoke and smolder. Keep a spray bottle of water nearby in case the edges of the plank catch actual fire.",
            "Step 7: Cook. Grill with the lid closed for 15-20 minutes, depending on the thickness of the fish. It is done when the flesh flakes easily with a fork and is slightly translucent in the center (internal temp 135°F).",
            "Step 8: Grill veggies. During the last 10 minutes, grill the oiled summer squash directly on the grates.",
            "Step 9: Serve the salmon directly from the smoking plank at the table."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "bbq"
            ],
            "cookingMethods": [
              "grilling",
              "smoking",
              "glazing"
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
              "Neptune",
              "Sun"
            ],
            "signs": [
              "Pisces",
              "Leo"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 35,
            "carbsG": 12,
            "fatG": 25,
            "fiberG": 3,
            "sodiumMg": 450,
            "sugarG": 6,
            "vitamins": [
              "Vitamin D",
              "Vitamin B12"
            ],
            "minerals": [
              "Selenium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.72,"Essence":4.4,"Matter":4.31,"Substance":4.23},
          thermodynamicProperties: {"heat":0.0764,"entropy":0.3761,"reactivity":2.5246,"gregsEnergy":-0.8731,"kalchm":0.3712,"monica":1.1538},
          "substitutions": [
            {
              "originalIngredient": "salmon fillet",
              "substituteOptions": [
                "arctic char",
                "steelhead trout"
              ]
            },
            {
              "originalIngredient": "maple syrup",
              "substituteOptions": [
                "honey",
                "brown sugar"
              ]
            }
          ]
        },
      ],
      autumn: [
        {
          "name": "Authentic Beef Pot Roast with Root Vegetables",
          "description": "The quintessential Sunday dinner. An exercise in prolonged, gentle heat that transforms a tough, heavily exercised cut of beef (chuck) into yielding, gelatinous perfection. The vegetables are added late in the braise to retain structural integrity while absorbing the profound, meaty essence of the broth.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 25,
            "cookTimeMinutes": 180,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "beef chuck roast",
              "notes": "Tied with twine if necessary to hold its shape."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "vegetable oil",
              "notes": "For the initial high-heat sear."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Cut into thick wedges."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "carrots",
              "notes": "Peeled and cut into 2-inch chunks."
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "small potatoes",
              "notes": "Halved."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Smashed."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "tomato paste",
              "notes": "Fried to provide umami depth."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "dry red wine",
              "notes": "For deglazing."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "beef broth",
              "notes": "Low sodium preferred."
            },
            {
              "amount": 3,
              "unit": "sprigs",
              "name": "fresh rosemary",
              "notes": "Aromatic."
            },
            {
              "amount": 3,
              "unit": "sprigs",
              "name": "fresh thyme",
              "notes": "Aromatic."
            }
          ],
          "instructions": [
            "Step 1: Prep and Sear. Pat the chuck roast completely dry. Season heavily with salt and pepper. Heat oil in a large Dutch oven over medium-high heat. Sear the meat until a dark, hard crust forms on all sides (about 10 mins). Remove the meat.",
            "Step 2: Sauté Aromatics. Reduce heat to medium. Add the onions and garlic, cooking until slightly browned. Add tomato paste and cook for 1 minute until brick red.",
            "Step 3: Deglaze. Pour in the red wine, scraping the bottom of the pot to release the fond (browned bits). Simmer until the wine is reduced by half.",
            "Step 4: The Braise. Return the beef to the pot. Add the beef broth, rosemary, and thyme. Bring to a simmer, cover tightly, and transfer to a 300°F (150°C) oven.",
            "Step 5: Cook low and slow. Braise for 2 hours.",
            "Step 6: Add Vegetables. Remove the pot from the oven. Arrange the carrots and potatoes around the meat. Cover and return to the oven for another 45-60 minutes.",
            "Step 7: Finish. The roast is done when a fork slides into the meat with zero resistance. Transfer meat and vegetables to a platter. Skim fat from the pan juices and serve the juices as an au jus or thicken with cornstarch for a gravy."
          ],
          "classifications": {
            "mealType": [
              "dinner"
            ],
            "cookingMethods": [
              "searing",
              "braising"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
            "Earth": 0.45,
            "Air": 0.05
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
            "calories": 520,
            "proteinG": 42,
            "carbsG": 28,
            "fatG": 24,
            "fiberG": 4,
            "sodiumMg": 680,
            "sugarG": 5,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.27,"Essence":4.0,"Matter":5.73,"Substance":5.18},
          thermodynamicProperties: {"heat":0.0431,"entropy":0.3387,"reactivity":1.4053,"gregsEnergy":-0.4328,"kalchm":0.0001,"monica":0.4842},
          "substitutions": [
            {
              "originalIngredient": "beef chuck roast",
              "substituteOptions": [
                "brisket",
                "portobello mushrooms and whole roasted celery root (vegan)"
              ]
            },
            {
              "originalIngredient": "red wine",
              "substituteOptions": [
                "additional beef broth and 1 tbsp balsamic vinegar"
              ]
            }
          ]
        },
      ],
      winter: [
        {
          "name": "Authentic Roast Turkey with Cranberry Sauce",
          "description": "The centerpiece of the American Thanksgiving table. Success relies on a wet brine to ensure moisture retention and a slow, low-temperature roast to perfectly cook both the delicate breast meat and the tougher dark meat.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 240,
            "baseServingSize": 12,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "turkey (14-16 lbs)",
              "notes": "Thawed completely. Giblets removed."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "kosher salt",
              "notes": "For the brine."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "brown sugar",
              "notes": "For the brine."
            },
            {
              "amount": 1,
              "unit": "gallon",
              "name": "vegetable broth or water",
              "notes": "For the brine."
            },
            {
              "amount": 1,
              "unit": "stick (1/2 cup)",
              "name": "unsalted butter",
              "notes": "Softened, mixed with herbs."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "fresh sage",
              "notes": "Chopped."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Quartered, for stuffing the cavity."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "lemon",
              "notes": "Quartered, for stuffing the cavity."
            },
            {
              "amount": 1,
              "unit": "bag (12 oz)",
              "name": "fresh cranberries",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "orange juice",
              "notes": "For the sauce."
            }
          ],
          "instructions": [
            "Step 1: The Brine. In a large pot or bucket, dissolve salt and brown sugar in the broth/water. Submerge the turkey. Refrigerate for 12-18 hours.",
            "Step 2: Prep the Bird. Remove turkey from brine, rinse thoroughly, and pat completely dry with paper towels (crucial for crispy skin). Let it sit at room temperature for 1 hour.",
            "Step 3: Herb Butter. Mix softened butter with chopped sage, salt, and pepper. Gently loosen the skin over the turkey breasts and rub half the butter directly on the meat. Rub the rest over the outside skin.",
            "Step 4: Stuff and Truss. Stuff the cavity with the quartered onion and lemon. Tie the legs together with kitchen twine.",
            "Step 5: Roast. Preheat oven to 325°F (160°C). Place turkey on a rack in a roasting pan. Roast for 3.5 to 4 hours, basting every 45 minutes with pan juices.",
            "Step 6: The Temperature Check. The turkey is done when a meat thermometer inserted into the thickest part of the thigh registers 165°F (74°C). The juices should run clear.",
            "Step 7: Rest. This is mandatory. Tent the turkey loosely with foil and let it rest for at least 30-45 minutes before carving to allow juices to redistribute.",
            "Step 8: Make the Sauce. While resting, combine cranberries, sugar, and orange juice in a saucepan. Simmer for 10-15 minutes until the berries burst and the sauce thickens. Serve alongside the carved turkey."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "holiday"
            ],
            "cookingMethods": [
              "brining",
              "roasting",
              "simmering"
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
              "Sun"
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
            "calories": 550,
            "proteinG": 65,
            "carbsG": 25,
            "fatG": 22,
            "fiberG": 2,
            "sodiumMg": 850,
            "sugarG": 20,
            "vitamins": [
              "Vitamin B6",
              "Vitamin C"
            ],
            "minerals": [
              "Zinc",
              "Selenium"
            ]
          },

          alchemicalProperties: {"Spirit":2.88,"Essence":4.04,"Matter":4.69,"Substance":4.13},
          thermodynamicProperties: {"heat":0.0456,"entropy":0.2924,"reactivity":1.6139,"gregsEnergy":-0.4263,"kalchm":0.0121,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "turkey",
              "substituteOptions": [
                "large roasting chicken",
                "tofurkey roast (vegan)"
              ]
            },
            {
              "originalIngredient": "cranberries",
              "substituteOptions": [
                "tart cherries"
              ]
            }
          ]
        },
      ],
    },
    dessert: {
      all: [
        {
          "name": "Authentic American Apple Pie",
          "description": "The quintessential American harvest dessert. An exercise in mastering the all-butter flaky pie crust (pâte brisée) and balancing the tartness of Granny Smith apples with the warm, elemental grounding of cinnamon and nutmeg. It uses a precooked filling method to ensure a structurally sound, gap-free pie.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 2.5,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Chilled."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "unsalted butter",
              "notes": "Ice cold, cubed."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "ice water",
              "notes": "Used sparingly to bind the dough."
            },
            {
              "amount": 6,
              "unit": "large",
              "name": "Granny Smith apples",
              "notes": "Peeled, cored, sliced 1/4-inch thick."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "Adjust based on apple tartness."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "ground cinnamon",
              "notes": "Warm aromatic."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "ground nutmeg",
              "notes": "Freshly grated."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "cornstarch",
              "notes": "To thicken the apple juices."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "lemon juice",
              "notes": "Prevents browning and balances sweetness."
            }
          ],
          "instructions": [
            "Step 1: Make the crust. Cut ice-cold butter into the flour until it resembles coarse meal. Drizzle ice water and pulse until it just holds together. Form two discs, wrap, and chill for 1 hour.",
            "Step 2: Prepare the filling. Toss sliced apples with lemon juice, sugar, cinnamon, nutmeg, and cornstarch.",
            "Step 3: Pre-cook the filling (optional but recommended). Cook the apple mixture over medium heat for 10 minutes until slightly softened and juices thicken. Cool completely.",
            "Step 4: Roll the dough. Roll out the bottom crust and place in a 9-inch pie dish. Add the cooled filling.",
            "Step 5: Top the pie. Roll the second crust, place over the filling. Crimp edges to seal and cut vents for steam.",
            "Step 6: Bake. Bake at 400°F (200°C) for 20 minutes, then reduce to 375°F (190°C) for 40 minutes until golden and bubbling.",
            "Step 7: Cool completely before slicing to let the pectin set."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "baking",
              "laminating"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.15,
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
              "Virgo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 410,
            "proteinG": 3,
            "carbsG": 52,
            "fatG": 22,
            "fiberG": 4,
            "sodiumMg": 120,
            "sugarG": 25,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.79,"Essence":3.78,"Matter":3.1,"Substance":2.76},
          thermodynamicProperties: {"heat":0.0727,"entropy":0.2729,"reactivity":2.2982,"gregsEnergy":-0.5545,"kalchm":4.8532,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "Granny Smith apples",
              "substituteOptions": [
                "Honeycrisp apples",
                "Braeburn apples",
                "Bosc apples"
              ]
            },
            {
              "originalIngredient": "unsalted butter",
              "substituteOptions": [
                "vegetable shortening",
                "vegan butter block"
              ]
            }
          ]
        },
        {
          "name": "Authentic Chocolate Chip Cookies",
          "description": "The quintessential American drop cookie. It relies on the Maillard reaction and the precise ratio of brown sugar (for moisture and chew) to white sugar (for crisp edges). Resting the dough hydrates the starches and intensifies the caramel flavors.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 12,
            "baseServingSize": 24,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2.25,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Spoon and leveled."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "For lift and browning."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Essential to balance the sugar."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "unsalted butter",
              "notes": "Softened to room temperature (65°F), but not melted."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "granulated white sugar",
              "notes": "Creates crispy edges."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "packed dark brown sugar",
              "notes": "The molasses provides a chewy center."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Room temperature."
            },
            {
              "amount": 2,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Flavor enhancer."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "semi-sweet chocolate chips",
              "notes": "Or a mix of dark chocolate chunks and chips."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "flaky sea salt",
              "notes": "For finishing."
            }
          ],
          "instructions": [
            "Step 1: Dry ingredients. Whisk the flour, baking soda, and salt together in a medium bowl.",
            "Step 2: Cream the fats. In a stand mixer fitted with the paddle attachment, beat the softened butter, white sugar, and brown sugar on medium-high speed for 2 minutes until smooth and slightly pale.",
            "Step 3: Add liquids. Beat in the eggs one at a time, followed by the vanilla extract. Scrape down the sides of the bowl.",
            "Step 4: Combine. Turn the mixer to low. Gradually add the dry ingredients, mixing just until the flour disappears. Do not overmix.",
            "Step 5: Add chocolate. Fold in the chocolate chips using a sturdy wooden spoon or spatula.",
            "Step 6: Rest the dough (Critical). Cover the bowl tightly and refrigerate the dough for at least 2 hours, preferably 24 hours. This hydrates the flour and concentrates the flavors.",
            "Step 7: Prep. Preheat the oven to 375°F (190°C). Line two baking sheets with parchment paper.",
            "Step 8: Scoop. Scoop 2-tablespoon-sized balls of chilled dough onto the baking sheets, spaced 2 inches apart.",
            "Step 9: Bake. Bake for 10-12 minutes until the edges are golden brown but the centers still look soft and slightly underbaked. They will continue to cook on the hot pan.",
            "Step 10: Finish. Immediately sprinkle lightly with flaky sea salt. Let cool on the pan for 5 minutes before transferring to a wire rack."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "snack",
              "baking"
            ],
            "cookingMethods": [
              "creaming",
              "baking",
              "chilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.1,
            "Earth": 0.5,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Earth"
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
            "calories": 190,
            "proteinG": 2,
            "carbsG": 25,
            "fatG": 10,
            "fiberG": 1,
            "sodiumMg": 120,
            "sugarG": 16,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":2.33,"Essence":2.34,"Matter":4.71,"Substance":4.3},
          thermodynamicProperties: {"heat":0.037,"entropy":0.4101,"reactivity":1.0862,"gregsEnergy":-0.4084,"kalchm":0.0001,"monica":0.9844},
          "substitutions": [
            {
              "originalIngredient": "semi-sweet chocolate chips",
              "substituteOptions": [
                "dark chocolate chunks",
                "butterscotch chips",
                "raisins (controversial)"
              ]
            },
            {
              "originalIngredient": "butter",
              "substituteOptions": [
                "margarine (will change texture and flavor significantly)",
                "coconut oil (solid)"
              ]
            }
          ]
        },
        {
          "name": "Authentic New York Cheesecake",
          "description": "The titan of American desserts. A true New York cheesecake is exceptionally dense, rich, and tall. It eschews light, aerated textures in favor of a heavy cream cheese and sour cream emulsion, baked very slowly in a water bath to prevent cracking and ensure a perfectly smooth, velvety custard.",
          "details": {
            "cuisine": "American (New York)",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 90,
            "baseServingSize": 12,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "graham cracker crumbs",
              "notes": "For the crust."
            },
            {
              "amount": 6,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Melted, to bind the crust."
            },
            {
              "amount": 4,
              "unit": "blocks (8oz each)",
              "name": "cream cheese",
              "notes": "Must be full-fat, brick-style, and softened completely to room temperature."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "granulated sugar",
              "notes": "For the filling."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "sour cream",
              "notes": "Room temperature. Adds tang and breaks up the heavy cream cheese texture."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Flavor enhancer."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Room temperature. Beaten in one at a time."
            }
          ],
          "instructions": [
            "Step 1: The Crust. Preheat oven to 350°F (175°C). Mix graham cracker crumbs with melted butter. Press the mixture firmly into the bottom and slightly up the sides of a 9-inch springform pan. Bake for 10 minutes to set. Let cool completely.",
            "Step 2: Water Bath Prep. Wrap the outside of the cooled springform pan tightly with three layers of heavy-duty aluminum foil to prevent water seepage. Reduce oven temp to 325°F (160°C).",
            "Step 3: The Emulsion. In a stand mixer fitted with the paddle attachment, beat the softened cream cheese on medium-low speed until completely smooth and creamy (no lumps!). Do not beat on high, or you will incorporate air, which causes cracking.",
            "Step 4: Additions. Gradually add the sugar, beating until combined. Scrape down the sides. Add the sour cream and vanilla, mixing on low speed.",
            "Step 5: The Eggs (Crucial). With the mixer on the lowest speed, add the eggs one at a time, mixing just until the yolk disappears. Stop the mixer immediately. Overmixing at this stage is the primary cause of ruined cheesecakes.",
            "Step 6: Assemble. Pour the filling into the cooled crust.",
            "Step 7: The Bain-Marie. Place the wrapped springform pan into a large roasting pan. Pour boiling water into the roasting pan until it reaches halfway up the side of the springform pan.",
            "Step 8: Bake. Bake for 1 hour and 15 minutes to 1 hour and 30 minutes. The edges should be set, but the very center (about 2 inches) should still jiggle slightly when you tap the pan.",
            "Step 9: The Cool Down. Turn the oven off. Crack the oven door open slightly and leave the cheesecake inside for 1 hour. This slow cooling prevents sudden temperature shock and cracking.",
            "Step 10: Chill. Remove from the water bath, remove the foil, and chill in the refrigerator uncovered for at least 6 hours, preferably overnight, before slicing with a hot knife."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "baking"
            ],
            "cookingMethods": [
              "mixing",
              "baking",
              "water bath"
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
              "Taurus",
              "Cancer"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 8,
            "carbsG": 42,
            "fatG": 34,
            "fiberG": 1,
            "sodiumMg": 320,
            "sugarG": 32,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":1.75,"Essence":2.57,"Matter":2.89,"Substance":2.54},
          thermodynamicProperties: {"heat":0.0394,"entropy":0.2476,"reactivity":1.5538,"gregsEnergy":-0.3453,"kalchm":0.1314,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "graham cracker crumbs",
              "substituteOptions": [
                "crushed digestive biscuits",
                "crushed ginger snaps"
              ]
            },
            {
              "originalIngredient": "sour cream",
              "substituteOptions": [
                "heavy cream",
                "full-fat plain yogurt"
              ]
            }
          ]
        },
      ],
      spring: [
        {
          "name": "Authentic Strawberry Shortcake",
          "description": "A classic American early-summer dessert. It demands a structurally dense, slightly salty biscuit (not sponge cake) to absorb the macerated strawberry juices without disintegrating. The heavy cream must be softly whipped, maintaining a fluid, cloud-like texture.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 15,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "spring",
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "lb",
              "name": "fresh strawberries",
              "notes": "Hulled and sliced."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "For macerating the strawberries."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "For the biscuits."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "baking powder",
              "notes": "Leavening."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "For the biscuit dough."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Crucial for flavor balance."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "unsalted butter",
              "notes": "Very cold, cubed."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the biscuit dough."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "heavy whipping cream",
              "notes": "Cold, for the topping."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "vanilla extract",
              "notes": "For the whipped cream."
            }
          ],
          "instructions": [
            "Step 1: Macerate the berries. Toss the sliced strawberries with 3 tbsp sugar in a bowl. Let sit at room temperature for at least 30 minutes. The sugar draws out the water, creating a natural ruby syrup.",
            "Step 2: Preheat oven to 400°F (200°C). Line a baking sheet with parchment.",
            "Step 3: Make the biscuit dough. Whisk flour, baking powder, 3 tbsp sugar, and salt together. Cut the cold butter into the dry ingredients using a pastry blender or your fingers until it resembles coarse crumbs.",
            "Step 4: Bind the dough. Stir in the 3/4 cup heavy cream just until the dough comes together. Turn out onto a floured surface and gently pat to 1-inch thickness. Do not knead.",
            "Step 5: Cut and Bake. Use a 2.5-inch round cutter to stamp out biscuits. Place on the baking sheet and bake for 12-15 minutes until golden brown. Let cool slightly.",
            "Step 6: Whip the cream. In a cold bowl, whisk the 1 cup heavy cream and vanilla until soft, billowy peaks form. Do not over-whip into stiff, buttery peaks.",
            "Step 7: Assemble. Split a warm biscuit in half horizontally. Spoon a generous amount of macerated strawberries and their syrup over the bottom half. Dollop with soft whipped cream. Cap with the top half of the biscuit and serve immediately."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "baking"
            ],
            "cookingMethods": [
              "macerating",
              "baking",
              "whipping"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.35,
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
            "calories": 480,
            "proteinG": 6,
            "carbsG": 45,
            "fatG": 32,
            "fiberG": 3,
            "sodiumMg": 380,
            "sugarG": 18,
            "vitamins": [
              "Vitamin C",
              "Vitamin A"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":2.06,"Essence":2.57,"Matter":4.14,"Substance":3.81},
          thermodynamicProperties: {"heat":0.033,"entropy":0.3475,"reactivity":1.296,"gregsEnergy":-0.4173,"kalchm":0.0009,"monica":0.772},
          "substitutions": [
            {
              "originalIngredient": "strawberries",
              "substituteOptions": [
                "peaches",
                "mixed berries"
              ]
            },
            {
              "originalIngredient": "heavy cream (topping)",
              "substituteOptions": [
                "whipped coconut cream (vegan)"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "S'mores Ice Cream Pie",
          "description": "A modern American frozen dessert layering the distinct components of a campfire s'more into a structured pie. It relies on a compacted graham cracker crust, a dense chocolate ganache barrier to prevent sogginess, packed marshmallow ice cream, and a scorched meringue/marshmallow crown.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 240,
            "cookTimeMinutes": 10,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "graham cracker crumbs",
              "notes": "The foundation."
            },
            {
              "amount": 6,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Melted, to bind the crust."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the ganache layer."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "semi-sweet chocolate chips",
              "notes": "For the ganache layer."
            },
            {
              "amount": 1.5,
              "unit": "quarts",
              "name": "marshmallow or vanilla ice cream",
              "notes": "Softened slightly to spread."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "egg whites",
              "notes": "For the meringue topping."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the meringue topping."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "cream of tartar",
              "notes": "Stabilizes the egg whites."
            }
          ],
          "instructions": [
            "Step 1: The Crust. Mix graham crumbs and melted butter. Press firmly into a 9-inch pie dish. Bake at 350°F (175°C) for 10 minutes to set. Cool completely.",
            "Step 2: The Ganache Barrier. Heat the heavy cream until steaming. Pour over the chocolate chips. Let sit for 5 minutes, then whisk until smooth. Pour a thin layer over the bottom of the cooled crust. Freeze for 20 minutes to set.",
            "Step 3: The Ice Cream Layer. Spread the slightly softened ice cream smoothly over the ganache layer. Freeze until rock solid (at least 4 hours).",
            "Step 4: The Meringue. In a heatproof bowl set over a pot of simmering water (double boiler), whisk the egg whites, sugar, and cream of tartar constantly until the sugar dissolves and the mixture is warm to the touch (160°F).",
            "Step 5: Whip. Remove from heat and whip with an electric mixer on high speed until stiff, glossy peaks form (about 5-7 minutes).",
            "Step 6: The Crown. Spread the meringue thickly over the frozen ice cream pie, using the back of a spoon to create dramatic swoops and peaks. Ensure the meringue seals all the way to the crust edges.",
            "Step 7: The Torch. Use a kitchen blowtorch to deeply scorch the meringue peaks until they look like toasted marshmallows. Serve immediately, or freeze until ready to serve."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "frozen"
            ],
            "cookingMethods": [
              "baking",
              "freezing",
              "whipping",
              "torching"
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
              "Moon",
              "Sun"
            ],
            "signs": [
              "Cancer",
              "Leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 520,
            "proteinG": 6,
            "carbsG": 65,
            "fatG": 28,
            "fiberG": 2,
            "sodiumMg": 280,
            "sugarG": 45,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":1.85,"Essence":2.45,"Matter":2.74,"Substance":2.56},
          thermodynamicProperties: {"heat":0.0474,"entropy":0.3,"reactivity":1.7474,"gregsEnergy":-0.4768,"kalchm":0.1597,"monica":0.8812},
          "substitutions": [
            {
              "originalIngredient": "meringue topping",
              "substituteOptions": [
                "marshmallow fluff (torched)"
              ]
            }
          ]
        },
      ],
      autumn: [
        {
          "name": "Authentic Pumpkin Pie",
          "description": "An iconic American Thanksgiving custard. The alchemy lies in the suspension of rich pumpkin puree and aromatic baking spices within an egg-and-dairy matrix, baked gently in a flaky crust to achieve a smooth, slightly trembling set without curdling.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 55,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "single",
              "name": "unbaked pie crust",
              "notes": "Fitted into a 9-inch pie dish and crimped."
            },
            {
              "amount": 1,
              "unit": "can (15oz)",
              "name": "pure pumpkin puree",
              "notes": "Not pumpkin pie filling."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Room temperature."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "packed brown sugar",
              "notes": "For deep caramel flavor."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "cornstarch",
              "notes": "To help stabilize the custard."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Essential."
            },
            {
              "amount": 1.5,
              "unit": "tsp",
              "name": "ground cinnamon",
              "notes": "Primary spice."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "ground ginger",
              "notes": "Warmth."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "ground nutmeg",
              "notes": "Aromatic."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "ground cloves",
              "notes": "Pungent."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "Provides luxurious texture."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "whole milk",
              "notes": "To thin the cream slightly."
            }
          ],
          "instructions": [
            "Step 1: Blind bake the crust (Optional but recommended). Line the unbaked crust with parchment and fill with pie weights. Bake at 400°F (200°C) for 15 mins. Remove weights and bake 5 more mins. Cool.",
            "Step 2: Prepare the custard. In a large bowl, vigorously whisk the eggs and brown sugar until smooth and slightly lightened.",
            "Step 3: Spice infusion. Whisk in the pumpkin puree, cornstarch, salt, cinnamon, ginger, nutmeg, and cloves until completely homogenous.",
            "Step 4: The Dairy. Slowly pour in the heavy cream and milk, whisking gently to combine without creating too many air bubbles on the surface.",
            "Step 5: Assemble. Pour the liquid custard into the prepared pie crust. If the crust is unbaked, ensure it is cold before pouring.",
            "Step 6: Bake. Bake at 425°F (220°C) for 15 minutes. Then, reduce the temperature to 350°F (175°C) and bake for another 35-40 minutes.",
            "Step 7: The Jiggle Test. The pie is done when the edges are puffed and slightly cracked, but the center (about 2 inches) still jiggles like gelatin when the pan is tapped. Do not bake until the center is completely firm, or it will crack and become rubbery as it cools.",
            "Step 8: Cool. Transfer to a wire rack and cool completely (at least 3 hours) to allow the custard to set firmly before slicing."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "holiday"
            ],
            "cookingMethods": [
              "whisking",
              "baking"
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
              "Earth"
            ],
            "signs": [
              "Virgo",
              "Libra"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 5,
            "carbsG": 35,
            "fatG": 18,
            "fiberG": 2,
            "sodiumMg": 210,
            "sugarG": 18,
            "vitamins": [
              "Vitamin A",
              "Vitamin K"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":3.52,"Essence":4.41,"Matter":5.18,"Substance":4.88},
          thermodynamicProperties: {"heat":0.0529,"entropy":0.3389,"reactivity":1.7924,"gregsEnergy":-0.5546,"kalchm":0.0051,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "pumpkin puree",
              "substituteOptions": [
                "roasted and mashed butternut squash",
                "sweet potato puree"
              ]
            },
            {
              "originalIngredient": "heavy cream",
              "substituteOptions": [
                "evaporated milk",
                "coconut cream (vegan)"
              ]
            }
          ]
        },
      ],
      winter: [
        {
          "name": "Authentic Gingerbread Cookies",
          "description": "A dense, deeply spiced holiday classic. The structural alchemy relies on molasses, which acts as a humectant to keep the cookies slightly chewy, while providing a profound, slightly bitter caramel depth that balances the aggressive ginger bite.",
          "details": {
            "cuisine": "American",
            "prepTimeMinutes": 180,
            "cookTimeMinutes": 10,
            "baseServingSize": 24,
            "spiceLevel": "Mild",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 3,
              "unit": "cups",
              "name": "all-purpose flour",
              "notes": "Spoon and leveled."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ground ginger",
              "notes": "The primary spice."
            },
            {
              "amount": 2,
              "unit": "tsp",
              "name": "ground cinnamon",
              "notes": "Warm aromatic."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "ground cloves",
              "notes": "Pungent depth."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "ground nutmeg",
              "notes": "Freshly grated."
            },
            {
              "amount": 0.75,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "For a slight lift."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Flavor balance."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "unsalted butter",
              "notes": "Softened to room temperature."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "packed dark brown sugar",
              "notes": "For chewiness."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "unsulphured molasses",
              "notes": "Essential for authentic texture and color."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "Binder."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Flavor enhancer."
            }
          ],
          "instructions": [
            "Step 1: Whisk the dry ingredients (flour, ginger, cinnamon, cloves, nutmeg, baking soda, salt) in a large bowl.",
            "Step 2: Cream the butter and brown sugar in a stand mixer on medium-high speed until light and fluffy (2 minutes).",
            "Step 3: Beat in the molasses, egg, and vanilla extract until well combined. Scrape down the bowl.",
            "Step 4: Gradually add the dry ingredients on low speed, mixing just until the flour is incorporated. The dough will be very thick and slightly sticky.",
            "Step 5: Divide the dough in half. Pat each half into a flat disc, wrap tightly in plastic wrap, and chill in the refrigerator for at least 3 hours (crucial for rolling).",
            "Step 6: Preheat oven to 350°F (175°C). Line baking sheets with parchment paper.",
            "Step 7: On a generously floured surface, roll one disc of dough out to 1/4-inch thickness.",
            "Step 8: Cut out shapes using cookie cutters. Transfer to the prepared baking sheets.",
            "Step 9: Bake for 9-10 minutes. They should look slightly puffed and soft in the center; they will firm up as they cool.",
            "Step 10: Cool on the baking sheet for 5 minutes before transferring to a wire rack. Decorate with royal icing when completely cool."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "baking",
              "holiday"
            ],
            "cookingMethods": [
              "creaming",
              "rolling",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.1,
            "Earth": 0.55,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Jupiter"
            ],
            "signs": [
              "Capricorn",
              "Sagittarius"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 140,
            "proteinG": 2,
            "carbsG": 22,
            "fatG": 6,
            "fiberG": 1,
            "sodiumMg": 85,
            "sugarG": 9,
            "vitamins": [
              "Iron"
            ],
            "minerals": [
              "Calcium",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":3.63,"Essence":3.58,"Matter":5.22,"Substance":4.63},
          thermodynamicProperties: {"heat":0.0647,"entropy":0.3883,"reactivity":1.4268,"gregsEnergy":-0.4893,"kalchm":0.0015,"monica":1.3128},
          "substitutions": [
            {
              "originalIngredient": "unsulphured molasses",
              "substituteOptions": [
                "dark corn syrup (will be sweeter and lack the bitter depth)"
              ]
            },
            {
              "originalIngredient": "butter",
              "substituteOptions": [
                "vegan butter block (must be cold and firm)"
              ]
            }
          ]
        },
      ],
    },
  },
  traditionalSauces: {
    bbqSauce: {
      name: "BBQ Sauce",
      description:
        "Sweet, tangy, and smoky tomato-based sauce for grilled and smoked meats",
      base: "tomato",
      keyIngredients: [
        "tomato paste",
        "vinegar",
        "molasses",
        "brown sugar",
        "smoke flavor",
        "spices",
      ],
      culinaryUses: [
        "marinade",
        "basting sauce",
        "dipping sauce",
        "flavor base",
      ],
      variants: [
        "Kansas City (sweet)",
        "Carolina (vinegar-based)",
        "Texas (spicy)",
        "Alabama (white)",
      ],
      elementalProperties: {
        Fire: 0.5,
        Earth: 0.3,
        Water: 0.2,
        Air: 0.0,
      },
      astrologicalInfluences: ["Mars", "Sun", "Aries"],
      seasonality: "summer",
      preparationNotes:
        "Traditionally simmered slowly to develop deep flavor and thicken",
      technicalTips:
        "Balance acid, sweetness, and spice to complement the meat it will accompany",
    },
    ranchDressing: {
      name: "Ranch Dressing",
      description:
        "Creamy, herb-flecked dressing with buttermilk and garlic notes",
      base: "buttermilk and mayonnaise",
      keyIngredients: [
        "buttermilk",
        "mayonnaise",
        "sour cream",
        "dill",
        "parsley",
        "garlic",
      ],
      culinaryUses: [
        "salad dressing",
        "dipping sauce",
        "sandwich spread",
        "vegetable dip",
      ],
      variants: ["Classic", "Spicy", "Avocado", "Chipotle"],
      elementalProperties: {
        Fire: 0.0,
        Earth: 0.2,
        Water: 0.6,
        Air: 0.2,
      },
      astrologicalInfluences: ["Venus", "Moon", "Taurus"],
      seasonality: "all",
      preparationNotes:
        "Best when made fresh and allowed to rest for flavors to meld",
      technicalTips: "Use fresh herbs when possible for brightest flavor",
    },
    frenchOnionDip: {
      name: "French Onion Dip",
      description:
        "Classic American tavern and party dip of slow-caramelized onions folded into tangy sour cream and mayonnaise",
      base: "sour cream and mayonnaise",
      keyIngredients: [
        "caramelized yellow onions",
        "sour cream",
        "mayonnaise",
        "garlic",
        "Worcestershire sauce",
        "fresh chives",
      ],
      culinaryUses: [
        "vegetable dip",
        "chip dip",
        "sandwich spread",
        "baked potato topping",
      ],
      variants: ["Classic", "Greek Yogurt (High-Protein)", "Smoked Garlic", "Shallot & Chive"],
      elementalProperties: {
        Fire: 0.32,
        Earth: 0.32,
        Water: 0.2,
        Air: 0.16,
      },
      astrologicalInfluences: ["Moon", "Venus", "Saturn", "Taurus", "Cancer"],
      seasonality: "all",
      preparationNotes:
        "Cool caramelized onions completely before folding into dairy to prevent thermal splitting",
      technicalTips:
        "Refrigerate for at least 2 hours before serving for flavor infusion and ideal dip viscosity",
    },
    hotSauce: {
      name: "Hot Sauce",
      description: "Fiery, vinegar-based sauce with chili peppers for heat",
      base: "chili peppers and vinegar",
      keyIngredients: ["chili peppers", "vinegar", "salt", "garlic", "spices"],
      culinaryUses: [
        "condiment",
        "marinade component",
        "flavor enhancer",
        "heat source",
      ],
      variants: [
        "Louisiana-style",
        "Sriracha-inspired",
        "Habanero",
        "Smoky Chipotle",
      ],
      elementalProperties: {
        Fire: 0.9,
        Earth: 0.0,
        Water: 0.1,
        Air: 0.0,
      },
      astrologicalInfluences: ["Mars", "Pluto", "Aries"],
      seasonality: "all",
      preparationNotes:
        "Can be fermented for complex flavor or used fresh for bright heat",
      technicalTips:
        "Control heat level by adjusting pepper types and quantity",
    },
    gravySauce: {
      name: "Gravy",
      description:
        "Rich, savory sauce made from meat drippings and thickened with flour",
      base: "meat drippings",
      keyIngredients: [
        "meat drippings",
        "flour",
        "stock",
        "herbs",
        "seasonings",
      ],
      culinaryUses: [
        "sauce for meats",
        "topping for potatoes",
        "biscuit accompaniment",
        "casserole base",
      ],
      variants: [
        "Brown Gravy",
        "Country Gravy",
        "Mushroom Gravy",
        "Turkey Gravy",
      ],
      elementalProperties: {
        Fire: 0.2,
        Earth: 0.5,
        Water: 0.3,
        Air: 0.0,
      },
      astrologicalInfluences: ["Saturn", "Jupiter", "Taurus"],
      seasonality: "autumn and winter",
      preparationNotes:
        "Must be made while cooking protein for authentic flavor from drippings",
      technicalTips:
        "Use a whisk to prevent lumps and incorporate flour smoothly",
    },
    mapleGlaze: {
      name: "Maple Glaze",
      description:
        "Sweet and rich syrup reduction for breakfast items and desserts",
      base: "maple syrup",
      keyIngredients: ["maple syrup", "butter", "vanilla", "cinnamon"],
      culinaryUses: [
        "topping for pancakes",
        "glaze for ham",
        "dessert sauce",
        "marinade component",
      ],
      variants: ["Traditional", "Bourbon-infused", "Spiced", "Savory"],
      elementalProperties: {
        Fire: 0.1,
        Earth: 0.4,
        Water: 0.5,
        Air: 0.0,
      },
      astrologicalInfluences: ["Venus", "Jupiter", "Libra"],
      seasonality: "autumn and winter",
      preparationNotes:
        "Grade B maple syrup offers more robust flavor for cooking",
      technicalTips: "Reduce slowly to prevent burning the sugars",
    },
  },
  sauceRecommender: {
    forProtein: {
      beef: ["bbqSauce", "gravySauce", "steak sauce", "horseradish sauce"],
      chicken: ["bbqSauce", "ranchDressing", "honey mustard", "buffalo sauce"],
      pork: ["bbqSauce", "mapleGlaze", "apple sauce", "mustard sauce"],
      seafood: ["tartar sauce", "cocktail sauce", "lemon butter", "remoulade"],
      turkey: ["gravySauce", "cranberry sauce", "mapleGlaze", "herb butter"],
    },
    forVegetable: {
      greens: [
        "ranchDressing",
        "balsamic vinaigrette",
        "blue cheese dressing",
        "lemon vinaigrette",
      ],
      roots: ["bbqSauce", "honey glaze", "gravySauce", "herb butter"],
      nightshades: ["ranchDressing", "hotSauce", "aioli", "chipotle mayo"],
      cruciferous: [
        "cheese sauce",
        "ranchDressing",
        "lemon butter",
        "hollandaise",
      ],
      alliums: ["bbqSauce", "gravySauce", "butter sauce", "balsamic glaze"],
    },
    forCookingMethod: {
      grilling: ["bbqSauce", "chimichurri", "herb butter", "hotSauce"],
      frying: ["ranchDressing", "aioli", "hotSauce", "ketchup"],
      baking: ["gravySauce", "cheese sauce", "herb butter", "honey glaze"],
      roasting: ["gravySauce", "mapleGlaze", "herb oil", "pan sauce"],
      steaming: ["lemon butter", "hollandaise", "herb oil", "remoulade"],
    },
    byAstrological: {
      Fire: ["hotSauce", "bbqSauce", "spicy aioli", "chipotle sauce"],
      Earth: ["gravySauce", "mushroom sauce", "herb butter", "cheese sauce"],
      Air: ["light vinaigrettes", "herb oils", "lemon butter", "citrus sauce"],
      Water: ["ranchDressing", "cream sauces", "tartar sauce", "remoulade"],
    },
    byRegion: {
      southern: ["bbqSauce", "gravySauce", "hot sauce", "remoulade"],
      newEngland: [
        "tartar sauce",
        "clam sauce",
        "maple syrup",
        "cranberry sauce",
      ],
      southwest: ["hotSauce", "salsa", "chipotle sauce", "queso"],
      midwest: ["ranchDressing", "gravySauce", "cheese sauce", "steak sauce"],
      westCoast: [
        "avocado sauce",
        "citrus vinaigrette",
        "herb oils",
        "fresh salsa",
      ],
    },
    byDietary: {
      vegan: [
        "cashew cream",
        "avocado sauce",
        "olive oil",
        "nutritional yeast sauce",
      ],
      keto: [
        "butter sauces",
        "mayonnaise-based",
        "oil-based vinaigrettes",
        "alfredo sauce",
      ],
      glutenFree: [
        "corn-thickened sauces",
        "reduction sauces",
        "pureed vegetable sauces",
        "egg-based sauces",
      ],
      dairyFree: [
        "oil-based",
        "vinaigrettes",
        "nut creams",
        "coconut-based sauces",
      ],
      lowSodium: [
        "herb oils",
        "fruit reductions",
        "vinegar-based",
        "spice blends",
      ],
    },
  },
  cookingTechniques: [
    {
      name: "Barbecuing",
      description:
        "Slow cooking with smoke over indirect heat for extended periods",
      elementalProperties: { Fire: 0.6, Earth: 0.3, Air: 0.1, Water: 0.0 },
      toolsRequired: ["smoker", "wood chips", "temperature probe", "drip pan"],
      bestFor: [
        "pork ribs",
        "brisket",
        "pork shoulder",
        "whole chicken",
        "beef ribs",
      ],
      difficulty: "hard",
    },
    {
      name: "Grilling",
      description:
        "Cooking over direct high heat for short periods, creating caramelization",
      elementalProperties: { Fire: 0.8, Earth: 0.1, Air: 0.1, Water: 0.0 },
      toolsRequired: ["grill", "tongs", "spatula", "brush", "thermometer"],
      bestFor: ["steaks", "burgers", "hot dogs", "vegetables", "fish fillets"],
      difficulty: "medium",
    },
    {
      name: "Deep Frying",
      description:
        "Submerging food in hot oil for crispy exterior and tender interior",
      elementalProperties: { Fire: 0.6, Earth: 0.0, Water: 0.0, Air: 0.4 },
      toolsRequired: [
        "deep fryer",
        "thermometer",
        "spider or slotted spoon",
        "paper towels",
      ],
      bestFor: ["chicken", "french fries", "donuts", "fish", "appetizers"],
      difficulty: "medium",
    },
    {
      name: "Casserole Baking",
      description:
        "Combining ingredients in a dish and baking with even, enclosed heat",
      elementalProperties: { Fire: 0.2, Earth: 0.5, Water: 0.3, Air: 0.0 },
      toolsRequired: [
        "casserole dish",
        "oven",
        "mixing bowls",
        "measuring cups",
      ],
      bestFor: [
        "mac and cheese",
        "green bean casserole",
        "tuna noodle casserole",
        "shepherd's pie",
      ],
      difficulty: "easy",
    },
    {
      name: "Pie Making",
      description:
        "Creating flaky pastry crusts filled with sweet or savory fillings",
      elementalProperties: { Fire: 0.1, Earth: 0.6, Water: 0.1, Air: 0.2 },
      toolsRequired: [
        "rolling pin",
        "pie dish",
        "pastry cutter",
        "food processor",
      ],
      bestFor: ["fruit pies", "cream pies", "pot pies", "quiches", "tarts"],
      difficulty: "hard",
    },
    {
      name: "Slow Cooking",
      description:
        "Low-temperature cooking for extended periods, often in a covered pot",
      elementalProperties: { Fire: 0.2, Earth: 0.3, Water: 0.5, Air: 0.0 },
      toolsRequired: ["slow cooker", "dutch oven", "ladle", "timer"],
      bestFor: ["stews", "chili", "pot roast", "pulled pork", "soups"],
      difficulty: "easy",
    },
  ],
  regionalCuisines: {
    southern: {
      name: "Southern Cuisine",
      description:
        "Soul-warming food with African, European and Native American influences",
      signature: [
        "fried chicken",
        "collard greens",
        "cornbread",
        "biscuits and gravy",
        "peach cobbler",
      ],
      elementalProperties: { Fire: 0.3, Earth: 0.4, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Venus", "Jupiter", "Taurus"],
      seasonality: "year-round with seasonal ingredients",
    },
    newEngland: {
      name: "New England Cuisine",
      description:
        "Seafood-forward cuisine with British colonial roots and seasonal emphasis",
      signature: [
        "clam chowder",
        "lobster rolls",
        "baked beans",
        "cranberry sauce",
        "apple pie",
      ],
      elementalProperties: { Fire: 0.1, Earth: 0.3, Water: 0.5, Air: 0.1 },
      astrologicalInfluences: ["Moon", "Neptune", "Cancer"],
      seasonality: "highly seasonal",
    },
    southwest: {
      name: "Southwestern Cuisine",
      description:
        "Bold flavors influenced by Mexican, Spanish, and Native American traditions",
      signature: [
        "chili con carne",
        "tex-mex",
        "barbecue",
        "corn dishes",
        "pecan pie",
      ],
      elementalProperties: { Fire: 0.6, Earth: 0.3, Water: 0.0, Air: 0.1 },
      astrologicalInfluences: ["Mars", "Sun", "Aries"],
      seasonality: "desert adaptations with seasonal celebrations",
    },
    midwest: {
      name: "Midwestern Cuisine",
      description:
        "Hearty comfort food emphasizing locally grown ingredients and German influence",
      signature: [
        "casseroles",
        "corn on the cob",
        "meat and potatoes",
        "wild rice dishes",
        "fruit pies",
      ],
      elementalProperties: { Fire: 0.2, Earth: 0.6, Water: 0.1, Air: 0.1 },
      astrologicalInfluences: ["Saturn", "Venus", "Capricorn"],
      seasonality: "strongly seasonal with preservation techniques",
    },
    california: {
      name: "California Cuisine",
      description:
        "Fresh, produce-forward cooking with Mediterranean and Asian influences",
      signature: [
        "farm-to-table",
        "avocado toast",
        "fish tacos",
        "sourdough bread",
        "wine country cuisine",
      ],
      elementalProperties: { Fire: 0.2, Earth: 0.3, Water: 0.2, Air: 0.3 },
      astrologicalInfluences: ["Mercury", "Uranus", "Gemini"],
      seasonality: "year-round fresh ingredients",
    },
  },
  // Enhanced elemental properties with more balanced distribution
  elementalProperties: derivedProfiles.cuisines.American.elementalProperties,
  // Added astrological influences
  astrologicalInfluences: [
    "Jupiter", // Abundance and generosity in portions
    "Mars", // Bold flavors and cooking techniques
    "Venus", // Comfort foods and indulgent desserts
  ],
};

export default american;
