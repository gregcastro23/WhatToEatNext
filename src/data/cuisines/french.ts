// src/data/cuisines/french.ts
import type { Cuisine } from "@/types/cuisine";
import derivedProfiles from "./derivedProfiles.json";

export const french: Cuisine = {
  id: "french",
  name: "French",
  description:
    "Classical French cuisine emphasizing technique, tradition, and refined flavors. From rustic provincial dishes to haute cuisine, French cooking is the foundation of culinary arts.",
  motherSauces: {
    bechamel: {
      name: "Béchamel",
      description: "A white sauce made from milk thickened with a white roux",
      base: "milk",
      thickener: "white roux (butter and flour)",
      keyIngredients: ["milk", "butter", "flour", "nutmeg"],
      culinaryUses: ["lasagna", "croque monsieur", "soufflé", "gratins"],
      derivatives: ["Mornay", "Soubise", "Nantua", "Cream sauce"],
      elementalProperties: {
        Water: 0.5,
        Earth: 0.3,
        Air: 0.1,
        Fire: 0.1,
      },
      astrologicalInfluences: ["Moon", "Cancer", "Venus"],
      seasonality: "all",
      preparationNotes:
        "Heat should be gentle to prevent scorching. Whisk constantly when adding milk to prevent lumps.",
      technicalTips:
        "For a smoother sauce, heat the milk before adding it to the roux.",
      difficulty: "medium",
      storageInstructions:
        "Refrigerate up to 3 days, cover surface with plastic wrap to prevent skin formation",
      yield: "2 cups",
    },
    veloute: {
      name: "Velouté",
      description: "A light stock-based sauce thickened with a blonde roux",
      base: "light stock (chicken, fish, or veal)",
      thickener: "blonde roux (butter and flour)",
      keyIngredients: ["light stock", "butter", "flour"],
      culinaryUses: ["poultry dishes", "fish dishes", "vegetable preparations"],
      derivatives: ["Allemande", "Suprême", "Bercy", "Hungarian"],
      elementalProperties: {
        Water: 0.4,
        Earth: 0.3,
        Air: 0.2,
        Fire: 0.1,
      },
      astrologicalInfluences: ["Jupiter", "Mercury", "Pisces"],
      seasonality: "all",
      preparationNotes:
        "The stock must be relatively clear and the roux cooked to a blonde stage.",
      technicalTips:
        "Choose the stock type based on the protein it will accompany.",
      difficulty: "medium",
      storageInstructions:
        "Refrigerate up to 2 days, reheat gently while whisking",
      yield: "2 cups",
    },
    espagnole: {
      name: "Espagnole (Brown Sauce)",
      description: "A brown stock-based sauce thickened with a brown roux",
      base: "brown stock (traditionally veal)",
      thickener: "brown roux (butter and flour)",
      keyIngredients: [
        "brown stock",
        "mirepoix",
        "tomato paste",
        "butter",
        "flour",
      ],
      culinaryUses: ["red meat dishes", "game", "rich preparations"],
      derivatives: [
        "Demi-glace",
        "Bordelaise",
        "Charcutière",
        "Robert",
        "Chasseur",
      ],
      elementalProperties: {
        Earth: 0.4,
        Fire: 0.3,
        Water: 0.2,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mars", "Saturn", "Scorpio"],
      seasonality: "autumn, winter",
      preparationNotes:
        "The roux must be browned correctly to develop the deep color and flavor.",
      technicalTips: "Skim regularly during simmering to achieve clarity.",
      difficulty: "hard",
      storageInstructions: "Refrigerate up to 4 days, freeze up to 3 months",
      yield: "3 cups",
    },
    hollandaise: {
      name: "Hollandaise",
      description:
        "An emulsion of butter and lemon juice using egg yolks as the emulsifier",
      base: "clarified butter",
      thickener: "egg yolks",
      keyIngredients: [
        "egg yolks",
        "clarified butter",
        "lemon juice",
        "white pepper",
      ],
      culinaryUses: ["eggs benedict", "asparagus", "fish", "vegetables"],
      derivatives: ["Béarnaise", "Maltaise", "Mousseline", "Choron"],
      elementalProperties: {
        Water: 0.2,
        Fire: 0.4,
        Air: 0.3,
        Earth: 0.1,
      },
      astrologicalInfluences: ["Sun", "Mercury", "Leo"],
      seasonality: "spring, summer",
      preparationNotes:
        "Temperature control is critical to prevent curdling or breaking.",
      technicalTips:
        "Use a double boiler or bain-marie and add butter gradually.",
      difficulty: "hard",
      storageInstructions:
        "Best served immediately, can hold warm for up to 1 hour in bain-marie",
      yield: "1 cup",
    },
    tomato: {
      name: "Tomato Sauce",
      description:
        "A sauce based on tomatoes, with aromatic vegetables and stock",
      base: "tomatoes",
      thickener: "tomato reduction and occasionally roux",
      keyIngredients: ["tomatoes", "mirepoix", "garlic", "herbs"],
      culinaryUses: ["pasta", "meat dishes", "fish", "vegetables"],
      derivatives: ["Provençale", "Spanish", "Creole", "Portuguese"],
      elementalProperties: {
        Fire: 0.5,
        Earth: 0.3,
        Water: 0.1,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mars", "Leo", "Aries"],
      seasonality: "summer, autumn",
      preparationNotes:
        "Can be smooth or chunky depending on the preparation method.",
      technicalTips: "For a deeper flavor, roast the tomatoes beforehand.",
      difficulty: "easy",
      storageInstructions: "Refrigerate up to 5 days, freeze up to 6 months",
      yield: "2.5 cups",
    },
  },
  sauceRecommender: {
    forProtein: {
      chicken: ["veloute", "supreme", "allemande"],
      fish: ["hollandaise", "bercy", "normandy"],
      beef: ["espagnole", "bordelaise", "robert"],
      lamb: ["espagnole", "mint", "rosemary jus"],
      pork: ["robert", "charcutiere", "diable"],
      game: ["grand veneur", "poivrade", "chasseur"],
    },
    forVegetable: {
      asparagus: ["hollandaise", "maltaise", "mousseline"],
      potatoes: ["bechamel", "mornay", "cream sauce"],
      mushrooms: ["espagnole", "duxelles", "forestiere"],
      greens: ["vinaigrette", "ravigote", "gribiche"],
    },
    forCookingMethod: {
      roasting: ["jus lie", "demi-glace", "au poivre"],
      poaching: ["veloute", "vin blanc", "nage"],
      grilling: ["bearnaise", "bordelaise", "maitre d'hotel butter"],
      braising: ["espagnole", "romesco", "chasseur"],
    },
    byAstrological: {
      Fire: ["espagnole", "bearnaise", "spicy tomato"],
      Earth: ["bechamel", "mornay", "mushroom"],
      Air: ["vinaigrette", "ravigote", "herb-infused"],
      Water: ["veloute", "hollandaise", "beurre blanc"],
    },
    byDietary: {
      vegetarian: ["bechamel", "tomato", "romesco"],
      vegan: ["tomato", "mushroom", "herb oil"],
      glutenFree: ["hollandaise", "beurre blanc", "herb oil"],
      dairyFree: ["tomato", "herb oils", "jus"],
    },
    byRegion: {
      provence: ["rouille", "pistou", "tapenade"],
      burgundy: ["meurette", "dijon mustard", "red wine"],
      normandy: ["cream", "apple", "calvados"],
      alsace: ["riesling", "beer", "sauerkraut"],
    },
  },
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Parisian Breakfast",
          "description": "An exercise in extreme carbohydrate minimalism and ingredient perfection. A true Parisian breakfast is not a heavy cooked meal; it relies entirely on the structural integrity of freshly baked, laminated butter pastries (viennoiserie), a segment of fresh baguette, high-quality butter, preserves, and the sharp bitterness of espresso or café au lait.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 5,
            "cookTimeMinutes": 0,
            "baseServingSize": 1,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "Croissant au Beurre",
              "notes": "Must be made with pure butter, featuring a shatteringly crisp exterior and a highly aerated, honeycomb interior."
            },
            {
              "amount": 0.25,
              "unit": "loaf",
              "name": "Baguette Tradition",
              "notes": "Freshly baked that morning. Sliced horizontally."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "beurre d'Isigny (cultured butter)",
              "notes": "Slightly salted, cultured butter provides a complex tang."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "Confiture (fruit preserves)",
              "notes": "Strawberry, apricot, or bitter orange."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "Café au Lait or Espresso",
              "notes": "Strong coffee."
            },
            {
              "amount": 1,
              "unit": "glass",
              "name": "fresh orange juice",
              "notes": "Freshly squeezed."
            }
          ],
          "instructions": [
            "Step 1: Procure the items. This meal involves no active cooking, only sourcing. The croissant and baguette must be purchased fresh from a boulangerie that morning.",
            "Step 2: Prepare the Tartine. Slice the baguette segment horizontally. Spread the cultured butter generously on the crumb. Top with a layer of fruit preserves.",
            "Step 3: The Beverage. Prepare a strong espresso or a large bowl of café au lait (equal parts brewed coffee and hot, un-frothed milk).",
            "Step 4: The Ritual. Consume the croissant plain, tearing it gently to appreciate the lamination. Dip the tartine (buttered baguette) directly into the hot coffee. Serve alongside cold orange juice."
          ],
          "classifications": {
            "mealType": [
              "breakfast"
            ],
            "cookingMethods": [
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.2,
            "Earth": 0.45,
            "Air": 0.3
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Sun"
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
            "calories": 520,
            "proteinG": 9,
            "carbsG": 62,
            "fatG": 26,
            "fiberG": 3,
            "sodiumMg": 380,
            "sugarG": 24,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.37,"Essence":3.11,"Matter":2.23,"Substance":2.03},
          thermodynamicProperties: {"heat":0.0812,"entropy":0.274,"reactivity":2.7209,"gregsEnergy":-0.6643,"kalchm":10.4641,"monica":0.4376},
          "substitutions": [
            {
              "originalIngredient": "Croissant",
              "substituteOptions": [
                "Pain au Chocolat"
              ]
            }
          ]
        },
        {
          "name": "Authentic Oeufs en Cocotte (Baked Eggs)",
          "description": "A refined French breakfast technique. Eggs are gently baked in individual ramekins within a water bath (bain-marie) with heavy cream and herbs. The goal is a perfectly set, opaque white with a warm, completely fluid yolk that mixes into the cream to form a rich sauce.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 10,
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
              "name": "eggs",
              "notes": "Must be very fresh."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "crème fraîche or heavy cream",
              "notes": "Divided use: bottom and top."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For greasing the ramekins."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh chives",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh tarragon",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "flaky sea salt",
              "notes": "To taste."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            },
            {
              "amount": 2,
              "unit": "slices",
              "name": "baguette",
              "notes": "Toasted, cut into 'mouillettes' (soldiers) for dipping."
            }
          ],
          "instructions": [
            "Step 1: Prep. Preheat oven to 375°F (190°C). Generously butter two 8-oz ramekins.",
            "Step 2: The Base. Place 1 tablespoon of crème fraîche in the bottom of each ramekin.",
            "Step 3: The Eggs. Carefully crack two eggs into each ramekin, ensuring the yolks remain intact.",
            "Step 4: The Top. Spoon another 1 tablespoon of crème fraîche over the egg whites in each ramekin (try to avoid covering the yolks so they remain visible). Season with salt and pepper.",
            "Step 5: The Bain-Marie. Place the ramekins in a deep baking dish. Pour boiling water into the dish until it reaches halfway up the sides of the ramekins.",
            "Step 6: Bake. Carefully transfer to the oven. Bake for 12-15 minutes. The whites should be just set and slightly jiggly, and the yolks completely runny.",
            "Step 7: Serve. Carefully remove the ramekins from the water bath (they will continue to cook slightly). Garnish generously with chives and tarragon. Serve immediately with toasted baguette soldiers for dipping."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "baking",
              "water bath"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.45,
            "Earth": 0.2,
            "Air": 0.2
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
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 14,
            "carbsG": 15,
            "fatG": 28,
            "fiberG": 1,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin D",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":2.13,"Essence":2.14,"Matter":3.17,"Substance":3.01},
          thermodynamicProperties: {"heat":0.0542,"entropy":0.3845,"reactivity":1.6238,"gregsEnergy":-0.5702,"kalchm":0.0239,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "crème fraîche",
              "substituteOptions": [
                "heavy cream"
              ]
            }
          ]
        },
        {
          "name": "Authentic French Toast",
          "description": "An essential technique for utilizing stale bread. The bread must be sufficiently dehydrated to absorb the egg-and-milk custard without disintegrating, then cooked slowly in butter to create a caramelized, slightly crisp exterior and a molten, custardy interior.",
          "details": {
            "cuisine": "French",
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
              "amount": 4,
              "unit": "slices",
              "name": "stale brioche or challah",
              "notes": "Cut 1-inch thick. If not stale, toast lightly in the oven to dry out."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Room temperature."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "whole milk",
              "notes": "Provides richness."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For a denser custard."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "Aids in caramelization."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Flavor enhancer."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "ground cinnamon",
              "notes": "Aromatic."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "salt",
              "notes": "To balance the sweetness."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For frying."
            }
          ],
          "instructions": [
            "Step 1: The Custard. In a wide, shallow dish, thoroughly whisk the eggs, milk, cream, sugar, vanilla, cinnamon, and salt.",
            "Step 2: The Soak. Place the bread slices in the custard. Let them soak for exactly 1 minute per side. The bread should feel heavy but must not be falling apart.",
            "Step 3: Heat the pan. Melt 1 tbsp of butter in a large skillet over medium-low heat. Do not let the pan get too hot, or the outside will burn before the inside cooks.",
            "Step 4: The Fry. Transfer the soaked bread to the skillet. Cook slowly for 3-4 minutes until deeply golden brown.",
            "Step 5: The Flip. Add the remaining butter to the pan, flip the bread, and cook for another 3-4 minutes. The center should puff up slightly, indicating the eggs are cooked.",
            "Step 6: Serve immediately with powdered sugar and real maple syrup."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "brunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "soaking",
              "pan-frying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.3,
            "Earth": 0.35,
            "Air": 0.15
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
            "calories": 450,
            "proteinG": 12,
            "carbsG": 42,
            "fatG": 26,
            "fiberG": 2,
            "sodiumMg": 380,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Calcium"
            ],
            "minerals": [
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.23,"Essence":3.05,"Matter":3.28,"Substance":2.92},
          thermodynamicProperties: {"heat":0.0496,"entropy":0.2784,"reactivity":1.742,"gregsEnergy":-0.4353,"kalchm":0.1595,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "brioche",
              "substituteOptions": [
                "stale sourdough (for a tangier profile)",
                "gluten-free bread"
              ]
            }
          ]
        },
        {
          "name": "Authentic Quiche Lorraine",
          "description": "The definitive savory tart from the Lorraine region. It eschews cheese entirely in its traditional form, relying instead on a heavily reduced, ultra-rich egg and crème fraîche custard suspended over crisp lardons in a blind-baked shortcrust pastry.",
          "details": {
            "cuisine": "French (Lorraine)",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 45,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "sheet",
              "name": "pâte brisée (shortcrust pastry)",
              "notes": "Blind-baked."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "smoked bacon (lardons)",
              "notes": "Cut into thick matchsticks."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Plus 2 extra yolks for richness."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "crème fraîche or heavy cream",
              "notes": "Must be very high fat."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "whole milk",
              "notes": "To thin the cream slightly."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "freshly grated nutmeg",
              "notes": "Essential aromatic."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Use sparingly depending on bacon saltiness."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "white pepper",
              "notes": "Freshly ground."
            }
          ],
          "instructions": [
            "Step 1: Blind Bake. Preheat oven to 375°F (190°C). Line a tart pan with the pastry. Cover with parchment, fill with pie weights, and bake for 15 mins. Remove weights and bake 5-10 mins more until the bottom is golden and completely dry. Let cool.",
            "Step 2: The Lardons. Blanch the bacon in boiling water for 1 minute to remove harsh smokiness. Drain. In a dry skillet, fry the lardons until just crispy but not hard. Drain on paper towels.",
            "Step 3: The Custard (Migaine). In a large bowl, whisk the eggs, extra yolks, crème fraîche, and milk together gently. Do not over-whisk, or you will create air bubbles that ruin the texture. Stir in the nutmeg, salt, and white pepper.",
            "Step 4: Assemble. Scatter the cooked lardons evenly over the bottom of the blind-baked crust.",
            "Step 5: The Pour. Carefully pour the liquid custard over the lardons until it reaches just below the rim of the crust.",
            "Step 6: Bake. Carefully transfer to the oven. Bake for 30-35 minutes.",
            "Step 7: The Jiggle. The quiche is done when the edges are puffed and set, but the center still jiggles slightly. It will continue to cook as it cools.",
            "Step 8: Rest. Let it cool on a wire rack for at least 30 minutes before slicing. It is traditionally served warm or at room temperature, never piping hot."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "brunch",
              "dinner"
            ],
            "cookingMethods": [
              "baking",
              "whisking"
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
              "Saturn",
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
          "nutritionPerServing": {"calories":570,"proteinG":22,"carbsG":28,"fatG":41,"fiberG":1,"sodiumMg":880,"sugarG":3,"vitamins":["Vitamin A","Vitamin B12","Vitamin D","Riboflavin"],"minerals":["Calcium","Iron","Selenium","Phosphorus"]},

          alchemicalProperties: {"Spirit":2.36,"Essence":2.84,"Matter":3.15,"Substance":3.16},
          thermodynamicProperties: {"heat":0.0559,"entropy":0.3431,"reactivity":1.8866,"gregsEnergy":-0.5914,"kalchm":0.1044,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "bacon",
              "substituteOptions": [
                "sautéed mushrooms and leeks (for a vegetarian Quiche aux Champignons)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Brioche Perdue",
          "description": "The luxurious, dessert-like iteration of French toast. Using enriched brioche bread allows the crumb to absorb an immense amount of a vanilla-heavy custard without disintegrating. It is cooked slowly in clarified butter to develop a deep, resonant caramel crust.",
          "details": {
            "cuisine": "French",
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
              "amount": 8,
              "unit": "slices",
              "name": "stale brioche loaf",
              "notes": "Must be very stale. Cut exactly 1 inch thick."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Room temperature."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "heavy whipping cream",
              "notes": "Essential for the custard density."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "whole milk",
              "notes": "To thin the cream."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the custard."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "pure vanilla extract or paste",
              "notes": "The dominant flavor."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "kosher salt",
              "notes": "Flavor balance."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "clarified butter (ghee)",
              "notes": "Prevents the milk solids from burning during the slow fry."
            }
          ],
          "instructions": [
            "Step 1: Stale the bread. If the brioche is fresh, dry the slices in a 250°F (120°C) oven for 15 minutes. It must be structurally rigid.",
            "Step 2: The Custard. In a wide, shallow dish, whisk the eggs vigorously. Add the cream, milk, sugar, vanilla, and salt. Whisk until the sugar dissolves completely.",
            "Step 3: The Deep Soak. Place the brioche slices in the custard. Let them soak for 2-3 minutes per side. They should be heavy and completely saturated through to the center.",
            "Step 4: Heat the pan. Heat a large skillet over medium-low heat. Add the clarified butter.",
            "Step 5: The Slow Fry. Carefully transfer the soaked slices to the skillet. Cook very slowly (about 4-5 minutes per side). The low heat allows the dense, wet interior to cook into a pudding-like texture before the outside burns.",
            "Step 6: The Caramelization. The exterior should become deeply brown and caramelized. Serve immediately with fresh fruit and chantilly cream."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "brunch"
            ],
            "cookingMethods": [
              "soaking",
              "pan-frying"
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
              "Sun"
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
            "calories": 620,
            "proteinG": 14,
            "carbsG": 55,
            "fatG": 38,
            "fiberG": 2,
            "sodiumMg": 450,
            "sugarG": 22,
            "vitamins": [
              "Vitamin A",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":1.81,"Essence":3.19,"Matter":4.1,"Substance":3.74},
          thermodynamicProperties: {"heat":0.0234,"entropy":0.2676,"reactivity":1.3627,"gregsEnergy":-0.3412,"kalchm":0.0026,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "brioche",
              "substituteOptions": [
                "challah bread"
              ]
            }
          ]
        },
            {
              "id": "french-breakfast-all-french-fine-herbs-omelette",
              "name": "French Fine Herbs Omelette",
              "description": "Classical pale-gold bistro omelette folded seamlessly around a tender custardy center and scented gently with fresh butter, snipped chives, flat-leaf parsley, and crisp sea salt.",
              "details": {
                "cuisine": "French",
                "prepTimeMinutes": 5,
                "cookTimeMinutes": 5,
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
                  "notes": "Very fresh, whisked thoroughly with zero unblended whites."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "2 tbsp for cooking, 1 tbsp rubbed over the warm finished roll."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "chives",
                  "notes": "Very finely snipped."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "parsley",
                  "notes": "Finely chopped flat-leaf parsley."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Whisked into the eggs right before cooking."
                },
                {
                  "amount": 0.125,
                  "unit": "tsp",
                  "name": "white pepper",
                  "notes": "Keeps the exterior immaculate pale gold."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "shallots",
                  "notes": "Optional whisper of finely minced fresh shallot.",
                  "optional": true
                }
              ],
              "instructions": [
                "Step 1: Whisk thoroughly. Beat eggs with salt, white pepper, and half the chopped herbs until completely fluid and smooth.",
                "Step 2: Foam the butter gently. Melt 2 tbsp butter in a smooth 8-inch nonstick skillet over medium heat until sizzling foam subsides — do not let it brown.",
                "Step 3: Stir rapidly for fine curds. Pour in eggs and immediately shake the pan with one hand while stirring swiftly in tight circles with a silicone spatula until creamy soft curds just coat the pan bottom.",
                "Step 4: Set and roll. Stop stirring, smooth evenly with the spatula, sprinkle remaining fresh herbs down the center, and remove from heat while the surface still gleams like custard. Tilt pan and roll neatly into a seamless cigar shape.",
                "Step 5: Slide seam-side down onto warmed plates, brush lightly with cold butter for gloss, and serve right away."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch",
                  "lunch"
                ],
                "cookingMethods": [
                  "pan-frying"
                ]
              },
              "allergens": [
                "egg",
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.25,
                "Water": 0.2429,
                "Earth": 0.31,
                "Air": 0.1971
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
                "calories": 379,
                "proteinG": 19,
                "carbsG": 3,
                "fatG": 32,
                "fiberG": 1
              },
              "alchemicalProperties": {
                "Spirit": 2.74,
                "Essence": 2.99,
                "Matter": 3.02,
                "Substance": 3.13
              },
              "thermodynamicProperties": {
                "heat": 0.0774,
                "entropy": 0.4041,
                "reactivity": 2.3812,
                "gregsEnergy": -0.8849,
                "kalchm": 0.4178,
                "monica": -0.4258
              },
              "substitutions": [
                {
                  "originalIngredient": "parsley",
                  "substituteOptions": [
                    "fresh chervil",
                    "tarragon"
                  ]
                }
              ]
            },
            {
              "id": "french-breakfast-all-croque-madame",
              "name": "Croque Madame",
              "description": "Elevated Parisian café toast layering Dijon-brushed bread, savory ham, and nutty Gruyère cheese drowned in velvety nutmeg béchamel, broiled bubbling brown, and crowned with a runny sunny-side egg.",
              "details": {
                "cuisine": "French",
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
                  "unit": "slices",
                  "name": "white sandwich bread",
                  "notes": "Thick-cut pain de mie or rustic white bread."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "ham",
                  "notes": "Thinly sliced Parisian jambon de Paris."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "gruyere",
                  "notes": "Freshly grated, divided inside and bubbling on top."
                },
                {
                  "amount": 2,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Fried sunny-side up for the iconic hat."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "2 tbsp for béchamel, 1 tbsp for frying eggs."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "all-purpose flour",
                  "notes": "For silky béchamel roux."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "whole milk",
                  "notes": "Warm milk prevents lumps."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Brushed cleanly inside each sandwich."
                },
                {
                  "amount": 0.125,
                  "unit": "tsp",
                  "name": "ground nutmeg",
                  "notes": "Classic aromatic spark in béchamel."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Seasons sauce and egg."
                }
              ],
              "instructions": [
                "Step 1: Whisk nutmeg béchamel. Melt 2 tbsp butter in a small saucepan over medium heat, whisk in flour 90 seconds, then slowly whisk in warm whole milk. Simmer 3 minutes until velvety thick; season with salt, pepper, and nutmeg.",
                "Step 2: Assemble sandwiches. Spread Dijon mustard on inner faces of bread. Layer ham and half the grated Gruyère inside and close.",
                "Step 3: Top and broil. Lay sandwiches on a parchment-lined sheet pan. Spoon generous warm béchamel across the tops and blanket with remaining Gruyère. Broil 3 to 5 minutes until puffed, bubbling, and dappled dark gold.",
                "Step 4: Fry eggs cleanly. Melt remaining 1 tbsp butter over medium-low heat and cook eggs sunny-side up until whites set while yolks stay golden and runny.",
                "Step 5: Crown each sizzling sandwich with a fried egg, crack fresh black pepper over top, and serve hot with a fork and knife."
              ],
              "classifications": {
                "mealType": [
                  "breakfast",
                  "brunch",
                  "lunch"
                ],
                "cookingMethods": [
                  "simmering",
                  "broiling",
                  "pan-frying"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.205,
                "Water": 0.24,
                "Earth": 0.365,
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
                "calories": 752,
                "proteinG": 31,
                "carbsG": 62,
                "fatG": 42,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 2.59,
                "Essence": 3.34,
                "Matter": 4.67,
                "Substance": 4.54
              },
              "thermodynamicProperties": {
                "heat": 0.0379,
                "entropy": 0.3692,
                "reactivity": 1.523,
                "gregsEnergy": -0.5243,
                "kalchm": 0.0005,
                "monica": -0.0455
              },
              "substitutions": [
                {
                  "originalIngredient": "gruyere",
                  "substituteOptions": [
                    "comte",
                    "cheddar cheese"
                  ]
                },
                {
                  "originalIngredient": "white sandwich bread",
                  "substituteOptions": [
                    "sourdough bread",
                    "brioche"
                  ]
                }
              ]
            }
        ],
    },
    lunch: {
      all: [
        {
          "name": "Authentic Croque Monsieur",
          "description": "A structural masterpiece of the Parisian café. It is a pressed sandwich that utilizes a thick béchamel sauce both inside (as moisture) and outside (as a gratin layer), combining with Gruyère cheese and Jambon de Paris to form a molten, savory, crispy brick.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 15,
            "baseServingSize": 2,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "slices",
              "name": "Pain de Mie (white sandwich bread)",
              "notes": "Must be firm enough to hold the béchamel without dissolving."
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "Jambon de Paris (high-quality cooked ham)",
              "notes": "Thinly sliced."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "Gruyère cheese",
              "notes": "Freshly grated. Divided use."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Dijon mustard",
              "notes": "For spreading inside."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For the béchamel."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "For the béchamel."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "whole milk",
              "notes": "Warm, for the béchamel."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "freshly grated nutmeg",
              "notes": "For the béchamel."
            }
          ],
          "instructions": [
            "Step 1: The Béchamel (Mornay). Melt butter in a small saucepan. Whisk in flour and cook for 1 minute. Slowly whisk in the warm milk until smooth. Simmer for 3 minutes until thick. Remove from heat, season with salt, pepper, and nutmeg. Stir in 1/4 cup of the grated Gruyère.",
            "Step 2: Toast the bread. Lightly toast the bread slices in the oven so they are slightly rigid.",
            "Step 3: Assemble the interior. Spread a thin layer of Dijon mustard on the inside of two slices. Top with a layer of the béchamel sauce. Add the ham slices, then a handful of Gruyère cheese.",
            "Step 4: Close the sandwich. Place the top slices of bread on the sandwiches. Press down firmly.",
            "Step 5: The Gratin. Spread a very thick, generous layer of the remaining béchamel over the top of the closed sandwiches. Pile the remaining Gruyère cheese high on top of the sauce.",
            "Step 6: Bake. Place the sandwiches on a parchment-lined baking sheet. Bake at 400°F (200°C) for 10 minutes.",
            "Step 7: Broil. Turn on the broiler. Broil the sandwiches for 2-3 minutes until the cheese is bubbling, completely melted, and has dark, scorched brown spots.",
            "Step 8: Serve immediately. (Top with a fried egg to make it a Croque Madame)."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "sandwich",
              "bistro food"
            ],
            "cookingMethods": [
              "simmering",
              "assembling",
              "baking",
              "broiling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.2,
            "Earth": 0.4,
            "Air": 0.15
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
            "calories": 680,
            "proteinG": 35,
            "carbsG": 45,
            "fatG": 40,
            "fiberG": 2,
            "sodiumMg": 1200,
            "sugarG": 8,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.42,"Essence":2.9,"Matter":2.95,"Substance":2.71},
          thermodynamicProperties: {"heat":0.0683,"entropy":0.3193,"reactivity":1.9368,"gregsEnergy":-0.5502,"kalchm":0.5134,"monica":1.294},
          "substitutions": [
            {
              "originalIngredient": "Gruyère cheese",
              "substituteOptions": [
                "Comté",
                "Emmental"
              ]
            }
          ]
        },
        {
          "name": "Authentic Salade Niçoise",
          "description": "A pristine, composed salad from the French Riviera. The authenticity of this dish is fiercely debated; a traditional Niçoise uses only raw, crisp vegetables (tomatoes, radishes, broad beans), hard-boiled eggs, anchovies, and tuna, dressed solely in olive oil. Cooked potatoes and green beans are technically a Parisian bastardization, though widely accepted today.",
          "details": {
            "cuisine": "French (Provence)",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 10,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 4,
              "unit": "large",
              "name": "vine-ripened tomatoes",
              "notes": "Cut into wedges. The absolute star of the dish."
            },
            {
              "amount": 1,
              "unit": "can (5oz)",
              "name": "high-quality tuna packed in olive oil",
              "notes": "Drained, but reserve the oil for the dressing. (Fresh seared tuna is modern, canned is traditional)."
            },
            {
              "amount": 8,
              "unit": "fillets",
              "name": "anchovies in oil",
              "notes": "Essential for umami."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Hard-boiled, peeled, and quartered."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "Niçoise olives",
              "notes": "Small, black, and briny. Pit-in."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "cucumber",
              "notes": "Peeled and sliced."
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "radishes",
              "notes": "Thinly sliced."
            },
            {
              "amount": 1,
              "unit": "small",
              "name": "red onion or scallions",
              "notes": "Thinly sliced."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "haricots verts (green beans)",
              "notes": "Blanched (Parisian style) or raw broad beans (Traditional Niçoise style)."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "High quality."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "red wine vinegar",
              "notes": "Optional; traditionalists use only the tomato juice and olive oil."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "flaky sea salt",
              "notes": "To taste."
            }
          ],
          "instructions": [
            "Step 1: Prep the vegetables. Arrange the tomato wedges on a large, wide serving platter. Sprinkle them generously with sea salt and let them sit for 5 minutes to release their juices.",
            "Step 2: Architecture. Arrange the cucumbers, radishes, blanched green beans (if using), and onions aesthetically around the tomatoes. Do not toss the salad in a bowl.",
            "Step 3: The Protein. Flake the canned tuna and mound it in the center of the platter. Arrange the quartered hard-boiled eggs around the edges.",
            "Step 4: The Brine. Drape the anchovy fillets over the tomatoes and eggs. Scatter the Niçoise olives across the entire platter.",
            "Step 5: The Dressing. Whisk the reserved tuna oil with the extra virgin olive oil and red wine vinegar. Drizzle this evenly over the composed salad. Season with fresh black pepper.",
            "Step 6: Serve immediately. The diner mixes the salad on their own plate."
          ],
          "classifications": {
            "mealType": [
              "salad",
              "lunch",
              "dinner",
              "low carb"
            ],
            "cookingMethods": [
              "boiling",
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.5,
            "Earth": 0.3,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Neptune"
            ],
            "signs": [
              "Virgo",
              "Pisces"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 22,
            "carbsG": 12,
            "fatG": 32,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "Vitamin K",
              "B Vitamins"
            ],
            "minerals": [
              "Iron",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.75,"Essence":5.2,"Matter":5.34,"Substance":5.11},
          thermodynamicProperties: {"heat":0.051,"entropy":0.3126,"reactivity":2.1217,"gregsEnergy":-0.6122,"kalchm":0.0235,"monica":0.4188},
          "substitutions": [
            {
              "originalIngredient": "canned tuna and anchovies",
              "substituteOptions": [
                "chickpeas and capers (vegan)"
              ]
            },
            {
              "originalIngredient": "Niçoise olives",
              "substituteOptions": [
                "Kalamata olives"
              ]
            }
          ]
        },
        {
          "name": "Authentic Soupe à l'Oignon Gratinée (French Onion Soup)",
          "description": "An exercise in extreme patience and reduction. A mountain of yellow onions is dry-cooked over hours until they collapse into a sweet, dark mahogany paste. This deep caramelization acts as the flavor engine for a rich beef broth, all sealed beneath a crusty bread raft and a violently bubbling mantle of Gruyère cheese.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 120,
            "baseServingSize": 4,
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
              "name": "yellow onions",
              "notes": "Thinly sliced pole-to-pole (not into rings) so they retain structure."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For caramelizing the onions."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "Raises the smoke point of the butter."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "granulated sugar",
              "notes": "Aids the Maillard reaction."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Draws out moisture."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "To slightly thicken the broth."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "dry white wine or dry vermouth",
              "notes": "For deglazing the fond."
            },
            {
              "amount": 6,
              "unit": "cups",
              "name": "beef stock",
              "notes": "Must be high quality, rich, and dark."
            },
            {
              "amount": 2,
              "unit": "sprigs",
              "name": "fresh thyme",
              "notes": "Aromatic."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "bay leaf",
              "notes": "Dried."
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "French baguette",
              "notes": "Toasted until rock hard."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "Gruyère cheese",
              "notes": "Freshly grated."
            }
          ],
          "instructions": [
            "Step 1: The Caramelization (Crucial). In a large, heavy Dutch oven, melt the butter and oil over medium heat. Add the onions and toss to coat. Cover the pot and cook for 15 minutes to let them release their water and collapse.",
            "Step 2: The Maillard Reaction. Remove the lid. Stir in the salt and sugar. Cook over medium-low heat for 45 to 60 minutes, stirring occasionally at first, then frequently as they darken. The onions must turn a deep, dark, rich mahogany brown. If they are blonde, the soup will be weak.",
            "Step 3: The Roux. Once deeply caramelized, sprinkle the flour over the onions. Cook, stirring constantly, for 2 minutes to eliminate the raw flour taste.",
            "Step 4: Deglaze. Pour in the white wine. Scrape up all the deeply browned bits (fond) from the bottom of the pot. Cook until the wine evaporates.",
            "Step 5: The Broth. Pour in the beef stock. Add the thyme and bay leaf. Bring to a simmer, partially cover, and cook for 30-40 minutes to meld the flavors. Discard the herbs. Taste and adjust seasoning with salt and heavy black pepper.",
            "Step 6: The Bread Raft. Lightly toast the baguette slices. Rub them with a raw clove of garlic if desired.",
            "Step 7: The Gratin. Preheat the broiler. Ladle the hot soup into broiler-safe crocks. Place 1-2 slices of toasted baguette onto the surface of the soup (they should float). Pile a massive handful of grated Gruyère cheese over the bread, ensuring it touches the edges of the crock.",
            "Step 8: Broil. Place the crocks under the broiler for 3-5 minutes until the cheese is bubbling, molten, and deeply browned with scorched spots. Serve immediately (carefully, as the bowls are molten hot)."
          ],
          "classifications": {
            "mealType": [
              "soup",
              "dinner",
              "comfort food"
            ],
            "cookingMethods": [
              "caramelizing",
              "simmering",
              "broiling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.45,
            "Earth": 0.25,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Sun"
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
            "calories": 480,
            "proteinG": 22,
            "carbsG": 35,
            "fatG": 26,
            "fiberG": 5,
            "sodiumMg": 950,
            "sugarG": 12,
            "vitamins": [
              "Vitamin C",
              "Vitamin B12"
            ],
            "minerals": [
              "Calcium",
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":3.05,"Essence":3.5,"Matter":5.56,"Substance":5.05},
          thermodynamicProperties: {"heat":0.042,"entropy":0.3659,"reactivity":1.4015,"gregsEnergy":-0.4708,"kalchm":0.0,"monica":0.6974},
          "substitutions": [
            {
              "originalIngredient": "beef stock",
              "substituteOptions": [
                "rich mushroom and kombu broth (for a vegetarian version)"
              ]
            },
            {
              "originalIngredient": "Gruyère cheese",
              "substituteOptions": [
                "Comté",
                "Emmental"
              ]
            }
          ]
        },
        {
          "name": "Authentic Salade Lyonnaise",
          "description": "A robust bistro classic from Lyon. It balances the bitter, sturdy greens of frisée with the intense, fatty richness of crispy pork lardons and a hot, bacon-fat vinaigrette. The dish is crowned with a perfectly poached egg, the yolk of which breaks to create a secondary, rich dressing.",
          "details": {
            "cuisine": "French (Lyon)",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 10,
            "baseServingSize": 2,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "large head",
              "name": "frisée lettuce",
              "notes": "Washed, dried, and torn into bite-sized pieces. Only use the tender, pale yellow/green inner leaves."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "thick-cut smoked bacon (lardons)",
              "notes": "Cut into 1/4-inch matchsticks."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "For poaching. Must be very fresh."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "white vinegar",
              "notes": "For the poaching water."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "Dijon mustard",
              "notes": "For the vinaigrette."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "red wine vinegar",
              "notes": "For the vinaigrette."
            },
            {
              "amount": 1,
              "unit": "small",
              "name": "shallot",
              "notes": "Finely minced."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "extra virgin olive oil",
              "notes": "For the vinaigrette."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "croutons",
              "notes": "Torn country bread, fried in butter or bacon fat."
            }
          ],
          "instructions": [
            "Step 1: The Greens. Place the dry frisée leaves in a large heatproof mixing bowl.",
            "Step 2: The Lardons. In a skillet, fry the bacon matchsticks over medium heat until the fat renders out and they are crispy but still chewy (about 6-8 minutes). Remove the lardons with a slotted spoon and place them on the frisée.",
            "Step 3: The Hot Vinaigrette. Leave exactly 2 tablespoons of hot bacon fat in the skillet. Add the minced shallot and cook for 30 seconds until softened. Remove from heat. Whisk in the Dijon mustard, red wine vinegar, and olive oil. Season with coarse black pepper.",
            "Step 4: Poach the Eggs. Bring a deep pot of water to a gentle simmer. Add 1 tbsp white vinegar. Stir the water to create a gentle vortex. Slip the cracked eggs into the center. Poach for exactly 2.5 to 3 minutes for a fluid yolk. Remove with a slotted spoon and drain on a paper towel.",
            "Step 5: The Toss. Pour the hot vinaigrette directly over the frisée and lardons. Add the croutons. Toss vigorously. The heat of the dressing will slightly wilt the sturdy greens.",
            "Step 6: Assemble. Divide the dressed salad between two plates. Carefully place one warm poached egg on top of each mound. Serve immediately."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "salad",
              "bistro food"
            ],
            "cookingMethods": [
              "frying",
              "poaching",
              "emulsifying"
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
              "Mars",
              "Earth"
            ],
            "signs": [
              "Taurus",
              "Virgo"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 20,
            "carbsG": 18,
            "fatG": 38,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 2,
            "vitamins": [
              "Vitamin A",
              "Folate",
              "Vitamin K"
            ],
            "minerals": [
              "Iron",
              "Selenium"
            ]
          },

          alchemicalProperties: {"Spirit":3.57,"Essence":3.61,"Matter":3.47,"Substance":3.28},
          thermodynamicProperties: {"heat":0.1027,"entropy":0.3998,"reactivity":2.4475,"gregsEnergy":-0.8759,"kalchm":2.6219,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "frisée lettuce",
              "substituteOptions": [
                "escarole",
                "curly endive"
              ]
            },
            {
              "originalIngredient": "bacon",
              "substituteOptions": [
                "smoked duck breast"
              ]
            }
          ]
        },
        {
          "name": "Authentic Crêpes Complètes (Galette Bretonne)",
          "description": "The iconic savory street food of Brittany. True Breton galettes are made exclusively with buckwheat flour and water, creating an earthy, nutty, naturally gluten-free batter. It is cooked on a blazing hot flat griddle (billig) and filled with a 'complète' matrix of ham, Gruyère, and an egg with a runny yolk.",
          "details": {
            "cuisine": "French (Brittany)",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 5,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 250,
              "unit": "g",
              "name": "buckwheat flour (farine de sarrasin)",
              "notes": "Must be 100% buckwheat for authenticity and gluten-free status."
            },
            {
              "amount": 500,
              "unit": "ml",
              "name": "cold water",
              "notes": "To hydrate the batter."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "For the batter (helps bind it since there's no gluten)."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "coarse sea salt (sel de Guérande)",
              "notes": "Essential."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "salted butter",
              "notes": "Melted, for greasing the pan."
            },
            {
              "amount": 4,
              "unit": "slices",
              "name": "jambon blanc (cooked ham)",
              "notes": "High quality."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "Gruyère or Emmental cheese",
              "notes": "Freshly grated."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "For the filling."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            }
          ],
          "instructions": [
            "Step 1: The Batter. In a large bowl, whisk the buckwheat flour and sea salt. Make a well in the center and add the egg. Gradually whisk in the cold water until you have a smooth, thin, fluid batter.",
            "Step 2: Rest (Crucial). Cover the bowl and let the batter rest in the refrigerator for at least 2 hours, or overnight. The buckwheat needs time to hydrate and swell, which creates the lacy texture.",
            "Step 3: Heat the pan. Heat a large crepe pan or a flat cast-iron griddle over medium-high heat. Grease it generously with salted butter using a folded paper towel.",
            "Step 4: Pour and Swirl. Pour a ladle of batter into the center of the pan. Immediately tilt and swirl the pan (or use a crepe spreader) to form a very thin, large circle. Cook for 1 minute until the edges begin to crisp.",
            "Step 5: The Fill. Flip the crepe. Immediately sprinkle a ring of grated cheese around the center. Place a slice of ham over the cheese.",
            "Step 6: The Egg. Carefully crack an egg directly into the center of the ham. Use a spatula to gently spread the egg white out slightly so it cooks, but leave the yolk perfectly intact in the middle.",
            "Step 7: The Fold. Cook until the egg white is opaque and the cheese is melted. Fold the four edges of the circular crepe inward over the filling, creating a square package with the bright yellow yolk exposed in the center.",
            "Step 8: Serve immediately while the edges are crispy and the yolk is fluid. Brush the folded edges with a little extra melted butter."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food",
              "gluten-free"
            ],
            "cookingMethods": [
              "resting",
              "griddling",
              "folding"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.2,
            "Earth": 0.45,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
              "Venus"
            ],
            "signs": [
              "Taurus",
              "Virgo"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 26,
            "carbsG": 45,
            "fatG": 22,
            "fiberG": 6,
            "sodiumMg": 950,
            "sugarG": 2,
            "vitamins": [
              "Vitamin B12",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Magnesium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.38,"Essence":3.16,"Matter":4.07,"Substance":3.77},
          thermodynamicProperties: {"heat":0.041,"entropy":0.3211,"reactivity":1.4667,"gregsEnergy":-0.43,"kalchm":0.0066,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "ham and egg",
              "substituteOptions": [
                "spinach and goat cheese",
                "sautéed mushrooms and onions (vegetarian)"
              ]
            },
            {
              "originalIngredient": "buckwheat flour",
              "substituteOptions": [
                "all-purpose flour (creates a sweet crêpe, not a savory galette)"
              ]
            }
          ]
        },
            {
              "id": "french-lunch-all-potato-leek-soup",
              "name": "Potato Leek Soup",
              "description": "Classic French bistro Potage Parmentier: sweet butter-sweated leeks, garlic, and fragrant thyme simmered gently with creamy Yukon gold potatoes until puréed into satin velvet with chives and cracked pepper.",
              "details": {
                "cuisine": "French",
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
                  "name": "yukon gold potatoes",
                  "notes": "Peeled and diced into 1-inch chunks for naturally buttery texture."
                },
                {
                  "amount": 12,
                  "unit": "oz",
                  "name": "leeks",
                  "notes": "White and pale green parts only, washed thoroughly and sliced thin."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Sweats leeks sweet without browning."
                },
                {
                  "amount": 3,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Smashed."
                },
                {
                  "amount": 4,
                  "unit": "cups",
                  "name": "vegetable broth",
                  "notes": "Or chicken broth, low-sodium."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Swirled in off heat for bistro luxury."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "thyme",
                  "notes": "Fresh thyme leaves."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "chives",
                  "notes": "Finely snipped for garnish."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Adjust to taste."
                },
                {
                  "amount": 0.25,
                  "unit": "tsp",
                  "name": "white pepper",
                  "notes": "Keeps the pale ivory color pristine."
                }
              ],
              "instructions": [
                "Step 1: Sweat leeks patiently. Melt butter in a heavy soup pot over medium-low heat. Add thoroughly rinsed leeks, garlic, thyme, and a pinch of salt. Cover and sweat gently 10 minutes until silky and sweet with zero browning.",
                "Step 2: Simmer potatoes. Add diced Yukon gold potatoes and vegetable broth. Bring to a boil, reduce heat, cover, and simmer 18 to 20 minutes until potatoes fall apart easily.",
                "Step 3: Purée velvety smooth. Remove from heat and blend with an immersion blender until completely smooth and satiny.",
                "Step 4: Enrich gently. Swirl in heavy cream, salt, and white pepper; warm briefly on low without boiling.",
                "Step 5: Ladle into warmed bowls garnished with snipped chives and crusty bread."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "dinner",
                  "soup",
                  "starter"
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
                "Fire": 0.275,
                "Water": 0.19,
                "Earth": 0.34,
                "Air": 0.195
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
                "calories": 492,
                "proteinG": 15,
                "carbsG": 68,
                "fatG": 20,
                "fiberG": 9
              },
              "alchemicalProperties": {
                "Spirit": 3.53,
                "Essence": 3.82,
                "Matter": 4.68,
                "Substance": 4.52
              },
              "thermodynamicProperties": {
                "heat": 0.0664,
                "entropy": 0.4048,
                "reactivity": 1.8902,
                "gregsEnergy": -0.6987,
                "kalchm": 0.0115,
                "monica": -0.0827
              },
              "substitutions": [
                {
                  "originalIngredient": "heavy cream",
                  "substituteOptions": [
                    "whole milk",
                    "olive oil for vegan"
                  ]
                },
                {
                  "originalIngredient": "vegetable broth",
                  "substituteOptions": [
                    "chicken broth"
                  ]
                }
              ]
            }
        ],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Ratatouille",
          "description": "A symphony of summer vegetables, perfectly balanced in sweetness and acidity, showcasing the alchemical transformation of humble vegetables into a harmonious blend of textures and flavors.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 40,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "summer"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "olive oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "eggplant",
                              "notes": "cut into cubes"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "zucchini",
                              "notes": "sliced into rounds"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "red bell pepper",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "yellow bell pepper",
                              "notes": "chopped"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 4,
                              "unit": "large",
                              "name": "tomatoes",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "herbes de Provence",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: In a large skillet, heat olive oil over medium heat.",
                    "Step 2: Add eggplant and cook until soft, about 5 minutes.",
                    "Step 3: Add zucchini and peppers, saut\u00e9 for 5-7 minutes until softened.",
                    "Step 4: Stir in garlic, tomatoes, herbes de Provence, salt, and pepper.",
                    "Step 5: Cook uncovered, stirring occasionally, until vegetables are tender, about 15-20 minutes."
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
                    "Fire": 0.3,
                    "Water": 0.5,
                    "Earth": 0.15,
                    "Air": 0.05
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
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 180,
                    "proteinG": 3,
                    "carbsG": 25,
                    "fatG": 8,
                    "fiberG": 5,
                    "sodiumMg": 300,
                    "sugarG": 10,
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
                    "Spirit": 8,
                    "Essence": 6,
                    "Matter": 5,
                    "Substance": 7
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.2,
                    "reactivity": 0.7,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.8,
                    "monica": 0.5
          },
          "substitutions": []
},
        {
          "name": "Authentic Escargots de Bourgogne",
          "description": "A quintessential delicacy from the bounty of Burgundy, transforming the humble snail into a garlicky, herbaceous marvel of texture and flavor contrasts, illustrating the pinnacle of alchemical metamorphosis through French culinary tradition.",
          "details": {
                    "cuisine": "French",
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
                              "amount": 1,
                              "unit": "dozen",
                              "name": "escargots",
                              "notes": "shelled"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "butter",
                              "notes": "softened"
                    },
                    {
                              "amount": 3,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "parsley",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "shallots",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": ""
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 375\u00b0F (190\u00b0C).",
                    "Step 2: In a bowl, combine butter, garlic, parsley, shallots, salt, and pepper.",
                    "Step 3: Fill each shell with a little of the butter mixture, place an escargot, and seal with more butter.",
                    "Step 4: Place the escargots in the oven and bake for 10-15 minutes until the butter is bubbling.",
                    "Step 5: Serve warm and enjoy with crusty bread."
          ],
          "classifications": {
                    "mealType": [
                              "starter"
                    ],
                    "cookingMethods": [
                              "baking"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.2,
                    "Water": 0.4,
                    "Earth": 0.3,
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
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 200,
                    "proteinG": 8,
                    "carbsG": 2,
                    "fatG": 18,
                    "fiberG": 0,
                    "sodiumMg": 150,
                    "sugarG": 0,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 5,
                    "Essence": 6,
                    "Matter": 4,
                    "Substance": 9
          },
          "thermodynamicProperties": {
                    "heat": 0.03,
                    "entropy": 0.25,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.9,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Duck \u00e0 l'Orange",
          "description": "An aristocratic symphony of citrus and savory notes, embodying the perfect marriage of sweet and sour elements, which transcend into a harmonious gastronomy narrative of seasons through alchemical essences.",
          "details": {
                    "cuisine": "French",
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
                              "unit": "whole",
                              "name": "duck",
                              "notes": "cleaned and prepared"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "orange juice",
                              "notes": "freshly squeezed"
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "orange zest",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "chicken stock",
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
                              "name": "white wine vinegar",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "butter",
                              "notes": "cold"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 375\u00b0F (190\u00b0C).",
                    "Step 2: Poke the duck skin with a fork, season with salt and pepper.",
                    "Step 3: Roast duck in oven for 1 to 1.5 hours until golden and crispy.",
                    "Step 4: In a saucepan, combine sugar and vinegar, heat until caramelized.",
                    "Step 5: Add orange juice, zest, and stock to the caramel and simmer.",
                    "Step 6: Stir in cold butter until sauce is smooth, adjust seasoning.",
                    "Step 7: Serve duck with the orange sauce drizzled over."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "roasting",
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
                              "Sun",
                              "Jupiter"
                    ],
                    "signs": [
                              "Leo",
                              "Sagittarius"
                    ],
                    "lunarPhases": [
                              "Waning Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 750,
                    "proteinG": 35,
                    "carbsG": 30,
                    "fatG": 55,
                    "fiberG": 1,
                    "sodiumMg": 500,
                    "sugarG": 20,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin K"
                    ],
                    "minerals": [
                              "Iron",
                              "Zinc"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 7,
                    "Essence": 8,
                    "Matter": 9,
                    "Substance": 6
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.28,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.4,
                    "kalchm": 1.0,
                    "monica": 0.7
          },
          "substitutions": []
},
        {
          "name": "Authentic Boeuf Bourguignon",
          "description": "An immortal icon of French culinary mastery, where the robustness of beef melds with the deep, rich earthiness of red wine and aromatic herbs, slowly transformed into an alchemical fusion of taste and warmth.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 180,
                    "baseServingSize": 6,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kilogram",
                              "name": "beef chuck",
                              "notes": "cut into cubes"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "bacon",
                              "notes": "diced"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "red wine",
                              "notes": "Burgundy or Pinot Noir"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "beef stock",
                              "notes": ""
                    },
                    {
                              "amount": 4,
                              "unit": "large",
                              "name": "carrots",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "onion",
                              "notes": "chopped"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "all-purpose flour",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "butter",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "tomato paste",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "bouquet",
                              "name": "garni",
                              "notes": ""
                    },
                    {
                              "amount": 300,
                              "unit": "grams",
                              "name": "button mushrooms",
                              "notes": "halved"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 325\u00b0F (160\u00b0C).",
                    "Step 2: In a Dutch oven, cook bacon over medium heat, remove and set aside.",
                    "Step 3: Brown beef in batches, remove and set aside.",
                    "Step 4: In the same pot, add butter, onion, and carrots, cook until softened.",
                    "Step 5: Stir in flour, cook for 1 minute, then add tomato paste, cook for another minute.",
                    "Step 6: Add wine and stock, bring to a simmer.",
                    "Step 7: Return beef and bacon, add bouquet garni, cover and place in oven.",
                    "Step 8: Cook for 2 hours, then add mushrooms, cook for another hour.",
                    "Step 9: Adjust seasoning and serve hot."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "braising",
                              "baking"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.35,
                    "Water": 0.3,
                    "Earth": 0.25,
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
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 600,
                    "proteinG": 40,
                    "carbsG": 15,
                    "fatG": 40,
                    "fiberG": 3,
                    "sodiumMg": 900,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Iron",
                              "Potassium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 8,
                    "Essence": 9,
                    "Matter": 7,
                    "Substance": 5
          },
          "thermodynamicProperties": {
                    "heat": 0.09,
                    "entropy": 0.35,
                    "reactivity": 2.5,
                    "gregsEnergy": -0.6,
                    "kalchm": 1.2,
                    "monica": 0.85
          },
          "substitutions": []
},
        {
          "name": "Authentic Salade Ni\u00e7oise",
          "description": "A vibrant and refreshing expression of the Mediterranean landscape, combining the salinity of the sea with the fertility of Provence, creating a nutritional balance through the vibrant hues representing the alchemical quintessence.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 10,
                    "baseServingSize": 2,
                    "spiceLevel": "None",
                    "season": [
                              "summer"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 200,
                              "unit": "grams",
                              "name": "green beans",
                              "notes": "trimmed"
                    },
                    {
                              "amount": 150,
                              "unit": "grams",
                              "name": "cherry tomatoes",
                              "notes": "halved"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "red bell pepper",
                              "notes": "julienned"
                    },
                    {
                              "amount": 1,
                              "unit": "medium",
                              "name": "cucumber",
                              "notes": "sliced"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "Ni\u00e7oise olives",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "large",
                              "name": "eggs",
                              "notes": "hard-boiled and quartered"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "canned tuna",
                              "notes": "drained"
                    },
                    {
                              "amount": 100,
                              "unit": "grams",
                              "name": "boiled potatoes",
                              "notes": "cut into disks"
                    },
                    {
                              "amount": 3,
                              "unit": "tablespoons",
                              "name": "olive oil",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "tablespoon",
                              "name": "red wine vinegar",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "Dijon mustard",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "capers",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Blanch green beans in boiling water for 2 minutes, then transfer to ice water.",
                    "Step 2: In a salad bowl, combine tomatoes, pepper, cucumber, olives, eggs, tuna, and potatoes.",
                    "Step 3: In a small bowl, whisk together olive oil, vinegar, mustard, capers, salt, and pepper.",
                    "Step 4: Drizzle dressing over salad and gently toss to combine.",
                    "Step 5: Serve chilled or at room temperature."
          ],
          "classifications": {
                    "mealType": [
                              "lunch",
                              "starter"
                    ],
                    "cookingMethods": [
                              "boiling",
                              "whisking"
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
                              "Venus",
                              "Mars"
                    ],
                    "signs": [
                              "Virgo",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 400,
                    "proteinG": 25,
                    "carbsG": 30,
                    "fatG": 22,
                    "fiberG": 5,
                    "sodiumMg": 800,
                    "sugarG": 6,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin K"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 6,
                    "Essence": 7,
                    "Matter": 5,
                    "Substance": 8
          },
          "thermodynamicProperties": {
                    "heat": 0.03,
                    "entropy": 0.3,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.3,
                    "kalchm": 1.1,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Tarte Frangipane",
          "description": "A lustrous manifestation of the French patisserie, where the delicate sweetness of almond flour meets the graceful embrace of sugar and butter, creating an ethereal, golden-brown harmony capturing the quintessence of French baking artistry.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 25,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 6,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "disk",
                              "name": "sweet pastry dough",
                              "notes": ""
                    },
                    {
                              "amount": 150,
                              "unit": "grams",
                              "name": "unsalted butter",
                              "notes": "softened"
                    },
                    {
                              "amount": 150,
                              "unit": "grams",
                              "name": "caster sugar",
                              "notes": ""
                    },
                    {
                              "amount": 150,
                              "unit": "grams",
                              "name": "ground almonds",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "large",
                              "name": "eggs",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "almond extract",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "apricot jam",
                              "notes": "optional for glaze"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 350\u00b0F (175\u00b0C). Roll out the pastry dough and line a tart pan.",
                    "Step 2: In a mixing bowl, cream butter and sugar until light and fluffy.",
                    "Step 3: Add eggs one at a time, beating well after each addition.",
                    "Step 4: Stir in the ground almonds, almond extract, and salt until combined.",
                    "Step 5: Pour the frangipane mixture into the prepared tart shell.",
                    "Step 6: Bake for 30 minutes or until golden brown. If desired, brush with apricot jam while warm.",
                    "Step 7: Allow to cool before serving."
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
                    "Fire": 0.2,
                    "Water": 0.1,
                    "Earth": 0.5,
                    "Air": 0.2
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Jupiter",
                              "Mercury"
                    ],
                    "signs": [
                              "Sagittarius",
                              "Gemini"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 8,
                    "carbsG": 50,
                    "fatG": 25,
                    "fiberG": 2,
                    "sodiumMg": 150,
                    "sugarG": 25,
                    "vitamins": [
                              "Vitamin E"
                    ],
                    "minerals": [
                              "Iron",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 7,
                    "Essence": 8,
                    "Matter": 6,
                    "Substance": 5
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.35,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.95,
                    "monica": 0.65
          },
          "substitutions": []
},
        {
          "name": "Authentic Sole Meuni\u00e8re",
          "description": "A delicate dance of Dover sole with butter and lemon, quintessentially representing the finesse and refinement of French gastronomy, where minimalism meets elegance in a culinary alchemical transformation.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 10,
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
                              "unit": "fillets",
                              "name": "Dover sole",
                              "notes": "scaled and skin removed"
                    },
                    {
                              "amount": 4,
                              "unit": "tablespoons",
                              "name": "unsalted butter",
                              "notes": "divided"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "all-purpose flour",
                              "notes": "for dredging"
                    },
                    {
                              "amount": 1,
                              "unit": "lemon",
                              "name": "lemon",
                              "notes": "juiced"
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "fresh parsley",
                              "notes": "chopped"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Season the sole fillets with salt and pepper and dredge in flour.",
                    "Step 2: Heat 2 tablespoons of butter in a skillet over medium-high heat.",
                    "Step 3: Add fillets and cook for 3 minutes per side until golden brown.",
                    "Step 4: Remove fish and keep warm, add remaining butter to skillet.",
                    "Step 5: Once butter browns, add lemon juice, swirl and pour over fish.",
                    "Step 6: Garnish with fresh parsley and serve immediately."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "saut\u00e9ing"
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
                              "Neptune",
                              "Venus"
                    ],
                    "signs": [
                              "Pisces",
                              "Taurus"
                    ],
                    "lunarPhases": [
                              "Waning Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 400,
                    "proteinG": 25,
                    "carbsG": 8,
                    "fatG": 35,
                    "fiberG": 1,
                    "sodiumMg": 300,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin B12",
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Calcium",
                              "Potassium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 6,
                    "Essence": 8,
                    "Matter": 7,
                    "Substance": 4
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.3,
                    "reactivity": 0.8,
                    "gregsEnergy": -0.4,
                    "kalchm": 0.85,
                    "monica": 0.55
          },
          "substitutions": []
},
        {
          "name": "Authentic Gratin Dauphinois",
          "description": "A creamy, harmonious melody of sliced potatoes baked in a rich dance of cream and garlic, slowly infusing and transforming into a golden, tender alchemical symphony synonymous with comfort and tradition.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 70,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1.5,
                              "unit": "kilograms",
                              "name": "potatoes",
                              "notes": "peeled and thinly sliced"
                    },
                    {
                              "amount": 2,
                              "unit": "cups",
                              "name": "heavy cream",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "whole milk",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "crushed"
                    },
                    {
                              "amount": 50,
                              "unit": "grams",
                              "name": "butter",
                              "notes": "for greasing"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "nutmeg",
                              "notes": "freshly grated"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 375\u00b0F (190\u00b0C). Grease a baking dish with butter.",
                    "Step 2: In a saucepan, heat cream, milk, garlic, nutmeg, salt, and pepper, then let cool.",
                    "Step 3: Place a layer of potato slices in the dish, season, and repeat until all are used.",
                    "Step 4: Pour the cream mixture over the potatoes, cover with foil.",
                    "Step 5: Bake in oven for 45 minutes, remove foil and bake for additional 20 minutes until golden."
          ],
          "classifications": {
                    "mealType": [
                              "side"
                    ],
                    "cookingMethods": [
                              "baking"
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
                              "Saturn",
                              "Moon"
                    ],
                    "signs": [
                              "Virgo",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 450,
                    "proteinG": 8,
                    "carbsG": 50,
                    "fatG": 25,
                    "fiberG": 5,
                    "sodiumMg": 350,
                    "sugarG": 5,
                    "vitamins": [
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Potassium",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 6,
                    "Essence": 8,
                    "Matter": 10,
                    "Substance": 7
          },
          "thermodynamicProperties": {
                    "heat": 0.04,
                    "entropy": 0.4,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.9,
                    "monica": 0.6
          },
          "substitutions": []
},
        {
          "name": "Authentic Choucroute Garnie",
          "description": "An Alsatian classic with its roots in the earth, this dish combines fermented cabbage with cured meats, offering an alchemical dance between savory pork notes and the tang of pickled ingredients, harmonizing the five elements.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 120,
                    "baseServingSize": 6,
                    "spiceLevel": "None",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 2,
                              "unit": "kilograms",
                              "name": "sauerkraut",
                              "notes": "rinsed and drained"
                    },
                    {
                              "amount": 1,
                              "unit": "cup",
                              "name": "white wine",
                              "notes": "dry"
                    },
                    {
                              "amount": 200,
                              "unit": "grams",
                              "name": "bacon",
                              "notes": "thick-cut"
                    },
                    {
                              "amount": 1,
                              "unit": "kilogram",
                              "name": "sausages",
                              "notes": "Frankfurter or Bratwurst"
                    },
                    {
                              "amount": 600,
                              "unit": "grams",
                              "name": "pork shoulder",
                              "notes": "cut into chunks"
                    },
                    {
                              "amount": 2,
                              "unit": "large",
                              "name": "onions",
                              "notes": "sliced"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "bouquet",
                              "name": "garni",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "juniper berries",
                              "notes": ""
                    },
                    {
                              "amount": 2,
                              "unit": "tablespoons",
                              "name": "duck fat",
                              "notes": "or pork fat"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 325\u00b0F (160\u00b0C).",
                    "Step 2: Heat duck fat in large Dutch oven, brown bacon and pork shoulder.",
                    "Step 3: Add onions and garlic, cook until softened.",
                    "Step 4: Add sauerkraut, wine, bouquet garni, and juniper berries.",
                    "Step 5: Nestle sausages into pot, cover, and place in oven.",
                    "Step 6: Bake for 2 hours, adjusting seasoning to taste, and serve."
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
                    "Fire": 0.2,
                    "Water": 0.3,
                    "Earth": 0.4,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Mars"
                    ],
                    "signs": [
                              "Capricorn",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "Waning Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 750,
                    "proteinG": 45,
                    "carbsG": 30,
                    "fatG": 50,
                    "fiberG": 8,
                    "sodiumMg": 1400,
                    "sugarG": 6,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin K"
                    ],
                    "minerals": [
                              "Iron",
                              "Zinc"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 9,
                    "Essence": 5,
                    "Matter": 10,
                    "Substance": 7
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.32,
                    "reactivity": 1.8,
                    "gregsEnergy": -0.6,
                    "kalchm": 1.2,
                    "monica": 0.8
          },
          "substitutions": []
},
        {
          "name": "Authentic Pot-au-Feu",
          "description": "The soul of French cooking, a rustic cauldron of simmered beef, root vegetables, and aromatic herbs, exemplifying the transformation of base matter into a nourishing and alchemically balanced ambrosia of simplicity and depth.",
          "details": {
                    "cuisine": "French",
                    "prepTimeMinutes": 25,
                    "cookTimeMinutes": 150,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1.5,
                              "unit": "kilograms",
                              "name": "beef brisket",
                              "notes": "cubed"
                    },
                    {
                              "amount": 1,
                              "unit": "bone",
                              "name": "marrow bone",
                              "notes": "for broth"
                    },
                    {
                              "amount": 4,
                              "unit": "large",
                              "name": "carrots",
                              "notes": "chunked"
                    },
                    {
                              "amount": 4,
                              "unit": "large",
                              "name": "potatoes",
                              "notes": "chunked"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "leek",
                              "notes": "cut into lengths"
                    },
                    {
                              "amount": 2,
                              "unit": "sticks",
                              "name": "celery",
                              "notes": "chunked"
                    },
                    {
                              "amount": 2,
                              "unit": "large",
                              "name": "onions",
                              "notes": "peel and leave whole"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "crushed"
                    },
                    {
                              "amount": 1,
                              "unit": "bouquet",
                              "name": "garni",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "teaspoon",
                              "name": "black peppercorns",
                              "notes": ""
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "salt",
                              "notes": "to taste"
                    }
          ],
          "instructions": [
                    "Step 1: In a large pot, cover beef and marrow bones with water, bring to a boil, skimming impurities.",
                    "Step 2: Reduce to simmer, add bouquet garni, black peppercorns, and salt.",
                    "Step 3: Cover and simmer for 1.5 hours.",
                    "Step 4: Add vegetables and continue to simmer until tender, about 1 hour.",
                    "Step 5: Adjust seasoning and serve meat and vegetables with broth."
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
                    "Fire": 0.25,
                    "Water": 0.4,
                    "Earth": 0.3,
                    "Air": 0.05
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Saturn",
                              "Moon"
                    ],
                    "signs": [
                              "Taurus",
                              "Cancer"
                    ],
                    "lunarPhases": [
                              "Waning Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 800,
                    "proteinG": 55,
                    "carbsG": 45,
                    "fatG": 45,
                    "fiberG": 10,
                    "sodiumMg": 1000,
                    "sugarG": 10,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Iron",
                              "Calcium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 10,
                    "Essence": 6,
                    "Matter": 6,
                    "Substance": 8
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.36,
                    "reactivity": 2.0,
                    "gregsEnergy": -0.7,
                    "kalchm": 1.5,
                    "monica": 0.9
          },
          "substitutions": []
},
        {
          "name": "Authentic Coq au Vin",
          "description": "A timeless French classic consisting of chicken slowly braised in red Burgundy wine with pearl onions, mushrooms, and lardons.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 120,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "chicken",
              "notes": "Cut into 8 pieces"
            },
            {
              "amount": 1,
              "unit": "bottle",
              "name": "red wine",
              "notes": "Burgundy or Pinot Noir"
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "slab bacon or lardons",
              "notes": "Cut into thick strips"
            },
            {
              "amount": 250,
              "unit": "g",
              "name": "cremini mushrooms",
              "notes": "Quartered"
            },
            {
              "amount": 20,
              "unit": "whole",
              "name": "pearl onions",
              "notes": "Peeled"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "butter",
              "notes": "For finishing"
            },
            {
              "amount": 1,
              "unit": "bouquet",
              "name": "garni",
              "notes": "Thyme, bay leaf, parsley"
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Smashed"
            }
          ],
          "instructions": [
            "Step 1: Marinate the chicken pieces in the red wine with the bouquet garni and garlic overnight.",
            "Step 2: In a heavy Dutch oven, fry the lardons until crisp. Remove and set aside.",
            "Step 3: Remove the chicken from the wine, pat dry, and sear in the bacon fat until deeply browned.",
            "Step 4: Pour the wine marinade over the chicken, bring to a boil, then reduce to a simmer. Cover and braise for 1.5 hours.",
            "Step 5: While the chicken cooks, sauté the pearl onions and mushrooms in butter until golden.",
            "Step 6: Add the onions, mushrooms, and lardons to the pot in the last 15 minutes. Thicken the sauce with a beurre manié if needed."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stew"
            ],
            "cookingMethods": [
              "braising",
              "sautéing"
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
              "Jupiter",
              "Venus"
            ],
            "signs": [
              "Taurus",
              "Pisces"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 45,
            "carbsG": 15,
            "fatG": 38,
            "fiberG": 3,
            "sodiumMg": 550,
            "sugarG": 6,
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
            "Essence": 6,
            "Matter": 5,
            "Substance": 6
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.3,
            "reactivity": 1.5,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Beef Bourguignon",
          "description": "The crown jewel of French stews, featuring tender beef chunks simmered slowly in rich red wine, aromatics, and beef stock.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 40,
            "cookTimeMinutes": 180,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "beef chuck",
              "notes": "Cut into 2-inch cubes"
            },
            {
              "amount": 1,
              "unit": "bottle",
              "name": "red wine",
              "notes": "Dry, like Pinot Noir"
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "bacon",
              "notes": "Diced"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "beef stock",
              "notes": "High quality"
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "carrots",
              "notes": "Sliced"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
              "notes": "Sliced"
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "flour",
              "notes": "To coat the beef"
            },
            {
              "amount": 300,
              "unit": "g",
              "name": "mushrooms",
              "notes": "For garnish"
            }
          ],
          "instructions": [
            "Step 1: Fry the bacon in a large casserole until crisp. Remove.",
            "Step 2: Dry the beef cubes, toss them in flour, and sear them in the hot bacon fat in batches until deeply crusted.",
            "Step 3: Sauté the carrots and onion in the remaining fat.",
            "Step 4: Return the beef and bacon to the pot. Pour in the wine and beef stock. Add thyme and bay leaf.",
            "Step 5: Simmer gently on the stovetop or in a 300°F (150°C) oven for 2.5 to 3 hours until the meat is fork-tender.",
            "Step 6: Sauté mushrooms separately in butter and stir them into the stew right before serving."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stew"
            ],
            "cookingMethods": [
              "slow-cooking",
              "braising"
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
              "Jupiter",
              "Saturn"
            ],
            "signs": [
              "Capricorn",
              "Taurus"
            ],
            "lunarPhases": [
              "Waning Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 720,
            "proteinG": 55,
            "carbsG": 20,
            "fatG": 42,
            "fiberG": 4,
            "sodiumMg": 650,
            "sugarG": 5,
            "vitamins": [
              "Vitamin B12",
              "Iron"
            ],
            "minerals": [
              "Zinc",
              "Potassium"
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
            "reactivity": 1.6,
            "gregsEnergy": -0.5,
            "kalchm": 0.03,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Bouillabaisse",
          "description": "A complex, rustic Provençal fish stew originating from Marseille, flavored heavily with saffron, fennel, and orange zest.",
          "details": {
            "cuisine": "French (Provençal)",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 60,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "kg",
              "name": "mixed firm and flaky fish",
              "notes": "Monkfish, red snapper, sea bass"
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "shellfish",
              "notes": "Mussels, clams, or crab"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "fennel bulb",
              "notes": "Sliced"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "tomatoes",
              "notes": "Peeled and chopped"
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "saffron threads",
              "notes": "Crucial for flavor and color"
            },
            {
              "amount": 1,
              "unit": "strip",
              "name": "orange zest",
              "notes": "For aromatics"
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "fish stock",
              "notes": "Rich and clear"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "olive oil",
              "notes": "High quality"
            }
          ],
          "instructions": [
            "Step 1: In a large pot, sweat the fennel, onions, and garlic in olive oil until soft.",
            "Step 2: Add the tomatoes, orange zest, and saffron. Cook for 5 minutes.",
            "Step 3: Pour in the fish stock and bring to a rolling boil.",
            "Step 4: Add the firmest fish first and boil aggressively for 5 minutes (the fast boil emulsifies the oil and water).",
            "Step 5: Add the delicate fish and shellfish, cooking for another 5 minutes until the shells open.",
            "Step 6: Serve the broth poured over crusty bread smeared with Rouille (garlic saffron mayonnaise), with the fish presented on a separate platter."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "soup"
            ],
            "cookingMethods": [
              "boiling",
              "poaching"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.5,
            "Earth": 0.1,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Neptune",
              "Venus"
            ],
            "signs": [
              "Pisces",
              "Cancer"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 48,
            "carbsG": 12,
            "fatG": 22,
            "fiberG": 3,
            "sodiumMg": 750,
            "sugarG": 4,
            "vitamins": [
              "Vitamin D",
              "Vitamin B12"
            ],
            "minerals": [
              "Iodine",
              "Selenium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 5,
            "Essence": 7,
            "Matter": 4,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.25,
            "reactivity": 1.8,
            "gregsEnergy": -0.3,
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Cassoulet",
          "description": "A profoundly rich, slow-baked bean casserole from the South of France, containing confit duck, sausages, and pork.",
          "details": {
            "cuisine": "French (Languedoc)",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 300,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "white haricot beans",
              "notes": "Soaked overnight"
            },
            {
              "amount": 4,
              "unit": "legs",
              "name": "duck confit",
              "notes": "Preserved in fat"
            },
            {
              "amount": 4,
              "unit": "links",
              "name": "Toulouse sausage",
              "notes": "Garlicky pork sausage"
            },
            {
              "amount": 300,
              "unit": "g",
              "name": "pork belly or shoulder",
              "notes": "Cubed"
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "bouquet garni",
              "notes": "Herb bundle"
            },
            {
              "amount": 1,
              "unit": "head",
              "name": "garlic",
              "notes": "Whole"
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "pork or chicken stock",
              "notes": "Gelatinous"
            }
          ],
          "instructions": [
            "Step 1: Boil the soaked beans with the pork belly, garlic head, and bouquet garni for 1 hour until tender.",
            "Step 2: Brown the sausages in a skillet. In the same skillet, gently warm the duck confit to melt the fat.",
            "Step 3: In a large, deep earthenware pot (a cassole), layer the beans, pork belly, sausages, and duck legs.",
            "Step 4: Pour the rich stock over the mixture until it barely covers the beans.",
            "Step 5: Bake at 300°F (150°C) for 3-4 hours. A crust will form on top. Break the crust every hour and let it reform.",
            "Step 6: Serve bubbling hot straight from the oven."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "casserole"
            ],
            "cookingMethods": [
              "slow-baking",
              "simmering"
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
            "calories": 850,
            "proteinG": 45,
            "carbsG": 55,
            "fatG": 48,
            "fiberG": 18,
            "sodiumMg": 950,
            "sugarG": 4,
            "vitamins": [
              "Vitamin B",
              "Iron"
            ],
            "minerals": [
              "Magnesium",
              "Zinc"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 3,
            "Essence": 5,
            "Matter": 8,
            "Substance": 7
          },
          "thermodynamicProperties": {
            "heat": 0.03,
            "entropy": 0.2,
            "reactivity": 1.2,
            "gregsEnergy": -0.6,
            "kalchm": 0.04,
            "monica": 0.3
          },
          "substitutions": []
        },
        {
          "name": "Authentic Quiche Lorraine",
          "description": "A classic savory tart featuring a buttery, flaky pastry crust filled with a rich custard of cream, eggs, and crisp lardons.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 45,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "shortcrust pastry",
              "notes": "Blind baked"
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "smoked bacon or lardons",
              "notes": "Diced"
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Plus 1 egg yolk"
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "crème fraîche or heavy cream",
              "notes": "Essential for texture"
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "nutmeg",
              "notes": "Freshly grated"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "salt",
              "notes": "To taste"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground"
            }
          ],
          "instructions": [
            "Step 1: Blind bake the pastry crust in a 9-inch tart pan until golden and sealed.",
            "Step 2: Fry the lardons in a skillet until crisp, then drain on paper towels.",
            "Step 3: In a bowl, vigorously whisk the eggs, egg yolk, cream, nutmeg, salt, and pepper to create a smooth custard.",
            "Step 4: Scatter the crisp lardons evenly over the bottom of the baked crust.",
            "Step 5: Pour the egg and cream custard over the lardons.",
            "Step 6: Bake at 350°F (175°C) for 30-35 minutes until the custard is set and slightly puffed. Serve warm or at room temperature."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "brunch",
              "dinner"
            ],
            "cookingMethods": [
              "baking",
              "whisking"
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
            "calories": 480,
            "proteinG": 14,
            "carbsG": 22,
            "fatG": 38,
            "fiberG": 1,
            "sodiumMg": 600,
            "sugarG": 2,
            "vitamins": [
              "Vitamin A",
              "Vitamin D"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 4,
            "Essence": 5,
            "Matter": 5,
            "Substance": 4
          },
          "thermodynamicProperties": {
            "heat": 0.04,
            "entropy": 0.3,
            "reactivity": 1.4,
            "gregsEnergy": -0.3,
            "kalchm": 0.01,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Coq au Vin",
          "description": "A classic rustic French braise from Burgundy. Originally designed to tenderize a tough, old rooster (coq), modern recipes use chicken, relying on a prolonged marination and braising in red Burgundy wine to transform the flesh to a deep purple, infused with the earthy funk of bacon, mushrooms, and pearl onions.",
          "details": {
            "cuisine": "French (Burgundy)",
            "prepTimeMinutes": 1440,
            "cookTimeMinutes": 90,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "whole",
              "name": "chicken (or rooster if available)",
              "notes": "Cut into 8 pieces, skin on, bone-in."
            },
            {
              "amount": 1,
              "unit": "bottle (750ml)",
              "name": "red wine (Burgundy/Pinot Noir)",
              "notes": "For the marinade and braise. Must be a wine you would drink."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "slab bacon (lardons)",
              "notes": "Cut into matchsticks."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "chicken stock",
              "notes": "For the braise."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Chopped, for the base."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "carrots",
              "notes": "Chopped, for the base."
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
              "notes": "For depth."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "all-purpose flour",
              "notes": "For thickening."
            },
            {
              "amount": 1,
              "unit": "bouquet",
              "name": "garni (thyme, bay leaf, parsley)",
              "notes": "Aromatic bundle."
            },
            {
              "amount": 20,
              "unit": "whole",
              "name": "pearl onions",
              "notes": "Peeled, braised separately."
            },
            {
              "amount": 250,
              "unit": "g",
              "name": "button mushrooms",
              "notes": "Quartered, sautéed separately."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "For cooking the garnish."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "Cognac or Brandy",
              "notes": "Optional, for flambéing the chicken."
            }
          ],
          "instructions": [
            "Step 1: The Marinade. Place the chicken pieces, chopped onion, carrots, garlic, and bouquet garni in a large bowl. Pour the entire bottle of red wine over it. Cover and refrigerate for 12-24 hours. This dyes the meat purple and tenderizes it.",
            "Step 2: Dry the meat. Remove the chicken from the marinade (reserve the wine and veg). Pat the chicken pieces completely dry with paper towels (crucial for a good sear).",
            "Step 3: Render the Lardons. In a large Dutch oven, fry the bacon lardons until crisp. Remove with a slotted spoon.",
            "Step 4: The Sear. In the bacon fat, aggressively brown the chicken pieces on all sides over medium-high heat. Remove the chicken.",
            "Step 5: The Base. Add the marinated vegetables (strained from the wine) to the pot. Sauté for 5 mins. Stir in the tomato paste and flour, cooking for 2 mins.",
            "Step 6: Flambé and Deglaze. (Optional) Pour in the Cognac and ignite it to burn off alcohol. Pour in the reserved red wine marinade. Bring to a boil, scraping the bottom.",
            "Step 7: The Braise. Return the chicken and lardons to the pot. Add the chicken stock. Cover and simmer over low heat (or in a 325°F oven) for 45-60 minutes until the chicken is tender.",
            "Step 8: The Garnish. While braising, brown the pearl onions and mushrooms in butter in a separate skillet until deeply caramelized.",
            "Step 9: Finish. Remove the chicken from the pot. Strain the sauce into a saucepan, discarding the mushy braising vegetables. Boil the sauce until it reduces and thickens enough to coat a spoon. Pour the glossy sauce over the chicken and top with the caramelized pearl onions and mushrooms."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "stew",
              "poultry"
            ],
            "cookingMethods": [
              "marinating",
              "searing",
              "braising",
              "reducing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.4,
            "Earth": 0.35,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Pluto"
            ],
            "signs": [
              "scorpio",
              "capricorn"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 45,
            "carbsG": 18,
            "fatG": 38,
            "fiberG": 3,
            "sodiumMg": 750,
            "sugarG": 8,
            "vitamins": [
              "Vitamin A",
              "Vitamin B6",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":5.03,"Essence":5.5,"Matter":6.14,"Substance":5.56},
          thermodynamicProperties: {"heat":0.0782,"entropy":0.3665,"reactivity":2.0576,"gregsEnergy":-0.6758,"kalchm":0.0416,"monica":0.1945},
          "substitutions": [
            {
              "originalIngredient": "chicken",
              "substituteOptions": [
                "beef chuck (to make Boeuf Bourguignon)"
              ]
            },
            {
              "originalIngredient": "red wine",
              "substituteOptions": [
                "white wine (for Coq au Riesling)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Sole Meunière",
          "description": "A classic of French coastal cuisine. The alchemy lies in the 'Meunière' (miller's wife) style: dredging delicate flatfish in flour and frying it in 'beurre noisette' (brown butter). The nutty, toasted milk solids of the butter are instantly brightened by a final splash of lemon juice, creating a sophisticated yet simple emulsion.",
          "details": {
            "cuisine": "French",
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
              "amount": 2,
              "unit": "whole",
              "name": "Dover sole fillets",
              "notes": "Skin removed, patted completely dry."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "For dredging."
            },
            {
              "amount": 4,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "To be browned."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "neutral oil",
              "notes": "Prevents butter from burning too quickly."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "lemon",
              "notes": "Half juiced, half sliced into rounds for garnish."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "fresh parsley",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            }
          ],
          "instructions": [
            "Step 1: Prep the fish. Season the sole fillets with salt and pepper. Dredge them in flour, shaking off all excess until only a translucent film remains.",
            "Step 2: Heat the pan. In a large skillet, heat the oil and 1 tbsp of butter over medium-high heat until the butter foam subsides.",
            "Step 3: Sauté. Place the fish in the pan. Cook for 2-3 minutes per side until the edges are golden and the flesh is just opaque. Remove fish to warm plates.",
            "Step 4: The Beurre Noisette. Wipe the pan clean. Add the remaining 3 tbsp of butter. Cook over medium heat, swirling constantly. The butter will foam, then the foam will subside, and the milk solids will turn a toasted hazelnut brown and smell nutty.",
            "Step 5: The Emulsion. Immediately remove the pan from the heat. Whisk in the lemon juice and parsley. It will sizzle and foam.",
            "Step 6: Finish. Pour the hot brown butter sauce directly over the fish. Garnish with lemon slices and serve immediately."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "seafood"
            ],
            "cookingMethods": [
              "dredging",
              "pan-frying",
              "browning"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.4,
            "Earth": 0.15,
            "Air": 0.25
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
              "Venus"
            ],
            "signs": [
              "Pisces",
              "Libra"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 350,
            "proteinG": 28,
            "carbsG": 12,
            "fatG": 22,
            "fiberG": 1,
            "sodiumMg": 450,
            "sugarG": 1,
            "vitamins": [
              "Vitamin B12",
              "Selenium"
            ],
            "minerals": [
              "Iodine",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":2.02,"Essence":2.54,"Matter":3.19,"Substance":2.96},
          thermodynamicProperties: {"heat":0.0458,"entropy":0.3282,"reactivity":1.753,"gregsEnergy":-0.5296,"kalchm":0.044,"monica":1.3128},
          "substitutions": [
            {
              "originalIngredient": "Dover sole",
              "substituteOptions": [
                "flounder",
                "lemon sole",
                "cod (texture will be flakier)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Bœuf Bourguignon",
          "description": "The quintessential French agrarian stew, elevated to high culinary art. It is an alchemical masterpiece where tough, earth-bound cuts of beef are slowly transmuted into yielding tenderness via the fiery acidity and fruit notes of Burgundy wine.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 180,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 170,
              "unit": "g",
              "name": "slab bacon (lardons)",
              "notes": "Cut into matchsticks."
            },
            {
              "amount": 1.5,
              "unit": "kg",
              "name": "beef chuck",
              "notes": "Cut into 2-inch cubes."
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "red wine",
              "notes": "Burgundy"
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "beef stock",
              "notes": "Concentrated."
            },
            {
              "amount": 18,
              "unit": "whole",
              "name": "pearl onions",
              "notes": "Braised separately."
            },
            {
              "amount": 450,
              "unit": "g",
              "name": "mushrooms",
              "notes": "Sautéed separately."
            }
          ],
          "instructions": [
            "Step 1: Simmer lardons, drain.",
            "Step 2: Sauté lardons in oil, set aside.",
            "Step 3: Sear dry beef cubes in bacon fat.",
            "Step 4: Sauté carrots and onions.",
            "Step 5: Toss beef with flour, bake 4 mins.",
            "Step 6: Add wine, stock, aromatics. Braise 3 hours.",
            "Step 7: Prepare pearl onions and mushrooms separately.",
            "Step 8: Combine and reduce sauce."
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
            "Fire": 0.2,
            "Water": 0.4,
            "Earth": 0.35,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn"
            ],
            "signs": [
              "Capricorn"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 45,
            "carbsG": 15,
            "fatG": 38,
            "fiberG": 3,
              "sodiumMg": 526,
              "sugarG": 4,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":1.72,"Essence":2.48,"Matter":3.22,"Substance":2.93},
          thermodynamicProperties: {"heat":0.0337,"entropy":0.2785,"reactivity":1.4042,"gregsEnergy":-0.3573,"kalchm":0.024,"monica":0.4842},
          "substitutions": [
            {
              "originalIngredient": "slab bacon",
              "substituteOptions": [
                "pancetta"
              ]
            }
          ]
        },
        {
          "name": "Authentic Duck Confit (Confit de Canard)",
          "description": "An ancient Gascon method of preservation transformed into a luxury staple. Duck legs are cured in salt and aromatics to remove moisture, then submerged in rendered duck fat and 'poached' at a sub-simmering temperature for hours. This creates meat that is meltingly tender, which is then pan-seared to achieve a shatteringly crisp skin.",
          "details": {
            "cuisine": "French (Gascony)",
            "prepTimeMinutes": 1440,
            "cookTimeMinutes": 180,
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
              "unit": "whole",
              "name": "duck legs",
              "notes": "Thigh and drumstick attached."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "kosher salt",
              "notes": "For the dry cure."
            },
            {
              "amount": 4,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Smashed, for the cure."
            },
            {
              "amount": 4,
              "unit": "sprigs",
              "name": "fresh thyme",
              "notes": "For the cure."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black peppercorns",
              "notes": "Crushed."
            },
            {
              "amount": 1,
              "unit": "kg",
              "name": "rendered duck fat",
              "notes": "Must be enough to completely submerge the legs."
            }
          ],
          "instructions": [
            "Step 1: The Cure. Toss the duck legs with salt, garlic, thyme, and pepper. Arrange in a dish, cover, and refrigerate for 24 hours. The salt draws out moisture, intensifying the flavor and firming the meat.",
            "Step 2: Rinse. Rinse the legs thoroughly under cold water to remove all salt. Pat them completely dry with paper towels.",
            "Step 3: The Melt. In a heavy Dutch oven, melt the duck fat over low heat until liquid.",
            "Step 4: The Confit. Submerge the duck legs in the fat. Place in a 225°F (110°C) oven. The fat should never boil; it should only show the occasional bubble. Cook for 3 hours until the meat is extremely tender and pulling away from the bone.",
            "Step 5: Storage (Optional). For maximum flavor, store the duck legs submerged in their fat in the fridge for at least 3 days before eating.",
            "Step 6: The Crisp. To serve, remove legs from the fat. Place skin-side down in a cold skillet. Turn heat to medium. Fry until the fat renders out and the skin becomes deeply golden and incredibly crispy (about 10 mins). Do not flip. Serve hot."
          ],
          "classifications": {
            "mealType": [
              "dinner"
            ],
            "cookingMethods": [
              "curing",
              "confit",
              "searing"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.1,
            "Earth": 0.6,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Mars"
            ],
            "signs": [
              "Capricorn",
              "Scorpio"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 32,
            "carbsG": 0,
            "fatG": 58,
            "fiberG": 0,
            "sodiumMg": 920,
            "sugarG": 0,
            "vitamins": [
              "Vitamin B12",
              "Iron"
            ],
            "minerals": [
              "Zinc",
              "Selenium"
            ]
          },

          alchemicalProperties: {"Spirit":2.42,"Essence":2.32,"Matter":3.25,"Substance":3.14},
          thermodynamicProperties: {"heat":0.0643,"entropy":0.4009,"reactivity":1.4271,"gregsEnergy":-0.5078,"kalchm":0.0357,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "rendered duck fat",
              "substituteOptions": [
                "rendered pork lard (authentic but changes flavor profile)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Cassoulet de Castelnaudary",
          "description": "The 'God of French stews'. A slow-baked masterpiece involving white beans, duck confit, pork sausage, and pork skin. The alchemy lies in the repeated breaking of the 'crust' (the skin that forms on top) during the long bake, folding it back into the stew to create a profound, gelatinous depth of flavor.",
          "details": {
            "cuisine": "French (Occitanie)",
            "prepTimeMinutes": 1440,
            "cookTimeMinutes": 360,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "dried white Tarbais beans",
              "notes": "Must be Tarbais for their thin skin and creamy interior. Soaked overnight."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "fresh pork skin",
              "notes": "Boiled and lined at the bottom of the pot for gelatin."
            },
            {
              "amount": 4,
              "unit": "pieces",
              "name": "duck confit legs",
              "notes": "Home-made preferred."
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "Toulouse sausage",
              "notes": "Garlic pork sausage."
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "pork shoulder",
              "notes": "Cut into chunks."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Studded with 2 cloves."
            },
            {
              "amount": 1,
              "unit": "head",
              "name": "garlic",
              "notes": "Peeled."
            },
            {
              "amount": 1,
              "unit": "bouquet",
              "name": "garni",
              "notes": "Thyme, bay leaf."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "tomato paste",
              "notes": "Minimal, for depth."
            }
          ],
          "instructions": [
            "Step 1: The Beans. Boil the soaked beans with the pork skin, onion, and bouquet garni for 1 hour until just tender. Drain, reserving the liquid. Discard the onion and herbs.",
            "Step 2: The Meat. Brown the pork shoulder and sausages in a pan. Slice sausages into chunks.",
            "Step 3: The Setup. Line the bottom of a heavy earthenware pot (cassole) with the cooked pork skin. Add a layer of beans, then nestle the pork shoulder and sausages inside.",
            "Step 4: The Top. Cover with the remaining beans. Place the duck confit legs on the very top.",
            "Step 5: The Liquid. Mix tomato paste with the bean cooking liquid and pour over the dish until beans are just covered.",
            "Step 6: The Long Bake. Bake at 300°F (150°C) for 4 to 5 hours.",
            "Step 7: Break the Crust. Every hour, a brown skin will form on top. Use a spoon to break this crust and push it back into the beans. Traditionally, this is done seven times. This incorporates the Maillard products into the sauce.",
            "Step 8: Serve bubbling hot. The beans should be creamy, the meat falling apart, and the liquid reduced to a thick, savory glaze."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "celebration"
            ],
            "cookingMethods": [
              "boiling",
              "searing",
              "braising",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.25,
            "Earth": 0.55,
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
            "calories": 850,
            "proteinG": 52,
            "carbsG": 45,
            "fatG": 48,
            "fiberG": 12,
            "sodiumMg": 1100,
            "sugarG": 4,
            "vitamins": [
              "Vitamin B12",
              "Folate"
            ],
            "minerals": [
              "Iron",
              "Zinc",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":3.25,"Essence":3.96,"Matter":4.98,"Substance":4.49},
          thermodynamicProperties: {"heat":0.0519,"entropy":0.3241,"reactivity":1.5203,"gregsEnergy":-0.4408,"kalchm":0.0043,"monica":0.903},
          "substitutions": [
            {
              "originalIngredient": "Tarbais beans",
              "substituteOptions": [
                "Cannellini beans",
                "Great Northern beans"
              ]
            }
          ]
        },
            {
              "name": "Authentic Beef Bourguignon",
              "description": "The definitive French stew. Beef is slow-braised in a full-bodied Burgundy wine, transforming tough fibers into melting tenderness, enriched with pearl onions, mushrooms, and lardons.",
              "details": {
                "cuisine": "French (Burgundy)",
                "prepTimeMinutes": 30,
                "cookTimeMinutes": 180,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "winter"
                ]
              },
              "ingredients": [
                {
                  "amount": 3,
                  "unit": "lbs",
                  "name": "Beef chuck",
                  "notes": "Cut into large cubes."
                },
                {
                  "amount": 1,
                  "unit": "bottle",
                  "name": "Red Burgundy wine",
                  "notes": "Pinot Noir."
                }
              ],
              "instructions": [
                "Step 1: Fry lardons until crisp; reserve fat.",
                "Step 2: Sear beef cubes in lardon fat.",
                "Step 3: Sauté aromatics; add flour to create a roux.",
                "Step 4: Pour in wine and stock; return beef.",
                "Step 5: Simmer for 3 hours; add mushrooms and onions at the end."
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
                "Water": 0.35,
                "Earth": 0.45,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Saturn"
                ],
                "signs": [
                  "capricorn"
                ],
                "lunarPhases": [
                  "Waning Gibbous"
                ]
              },
              "nutritionPerServing": {
                "calories": 620,
                "proteinG": 48,
                "carbsG": 15,
                "fatG": 38,
                "fiberG": 3,
                "sodiumMg": 850,
                "sugarG": 4,
                "vitamins": [
                  "Vitamin B12"
                ],
                "minerals": [
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.45,"Essence":0.68,"Matter":1.04,"Substance":1.03},
              thermodynamicProperties: {"heat":0.0174,"entropy":0.2029,"reactivity":0.8438,"gregsEnergy":-0.1538,"kalchm":0.5002,"monica":0.0466},
              "substitutions": []
            },
            {
              name: "Bouillabaisse",
              description: "The defining dish of Marseille, a Provencal fisherman's stew built in two distinct stages: first a concentrated fish stock made from bony rockfish and aromatics, then the poaching of premium fish portions in that same broth. The dish is governed by the Charter of Bouillabaisse requiring at least four specific Mediterranean species including rascasse. Saffron, fennel, and orange zest provide the hallmark aromatic signature. It is served deconstructed: the broth ladled over rouille-spread croutons, with the fish presented separately.",
              details: {"cuisine":"French","prepTimeMinutes":45,"cookTimeMinutes":60,"baseServingSize":4,"spiceLevel":"Mild","season":["all"]},
              ingredients: [{"amount":1,"unit":"kg","name":"Mixed firm white fish fillets","notes":"Such as monkfish, sea bass, or red mullet, cut into large pieces."},{"amount":500,"unit":"g","name":"Small bony fish for stock","notes":"Such as rascasse, gurnard, or sea robin, gutted and cleaned."},{"amount":500,"unit":"g","name":"Shellfish","notes":"Mussels and clams, scrubbed clean."},{"amount":1,"unit":"large","name":"Fennel bulb","notes":"Thinly sliced, fronds reserved."},{"amount":1,"unit":"large","name":"White onion","notes":"Diced."},{"amount":4,"unit":"cloves","name":"Garlic","notes":"Smashed, for the broth."},{"amount":400,"unit":"g","name":"Canned whole tomatoes","notes":"Crushed by hand."},{"amount":1,"unit":"generous pinch","name":"Saffron threads","notes":"Steeped in 2 tbsp warm water for 10 minutes before use."},{"amount":1,"unit":"strip","name":"Orange zest","notes":"About 5cm long, dried or fresh."},{"amount":3,"unit":"tbsp","name":"Extra virgin olive oil","notes":"For building the base."},{"amount":4,"unit":"thick slices","name":"Baguette","notes":"Toasted, for serving."},{"amount":4,"unit":"tbsp","name":"Rouille","notes":"Saffron and garlic mayonnaise, spread on the toasted croutons."}],
              instructions: ["Step 1: Build the stock base. Heat olive oil in a large, heavy pot over medium-high heat. Add the sliced fennel and onion and cook, stirring often, for 8 minutes until softened and beginning to caramelize. Add the garlic and cook for 1 minute. Add the small bony fish and stir well, breaking them apart slightly with a spoon.","Step 2: Add the crushed tomatoes, orange zest, steeped saffron with its water, and enough cold water to cover everything by about 5cm (approximately 1.5 liters). Bring to a vigorous boil and cook on high heat for 20 minutes, skimming any foam that rises to the surface. The aggressive boil emulsifies the olive oil into the broth, creating its characteristic rich consistency.","Step 3: Strain the stock through a fine-mesh sieve or food mill, pressing hard on all the solids to extract maximum flavor. Discard the solids. Return the strained broth to the pot. Taste and season aggressively with salt and pepper. The broth should be intensely flavored.","Step 4: Bring the strained broth back to a simmer. Add the shellfish first and cook for 3 minutes until they begin to open. Add the firm fish fillet pieces and poach gently for 5 to 8 minutes until just cooked through. Do not stir; use a spoon to submerge the fish gently. Discard any shellfish that have not opened.","Step 5: To serve, place 1 to 2 rouille-spread croutons in each warmed soup bowl. Ladle the fragrant saffron broth over the croutons first, then carefully transfer the poached fish and shellfish pieces alongside. Garnish with reserved fennel fronds and serve immediately."],
              classifications: {"mealType":["dinner"],"cookingMethods":["simmering","poaching","straining"]},
              elementalProperties: {"Fire":0.20,"Water":0.50,"Earth":0.20,"Air":0.10},
              astrologicalAffinities: {"planets":["Neptune","Moon"],"signs":["pisces","cancer"],"lunarPhases":["Full Moon","Waxing Gibbous"]},

              alchemicalProperties: {"Spirit":5.0,"Essence":5.7,"Matter":4.18,"Substance":3.83},
              thermodynamicProperties: {"heat":0.1189,"entropy":0.3548,"reactivity":3.777,"gregsEnergy":-1.2213,"kalchm":940.0881,"monica":-0.3001},
              substitutions: [{"originalIngredient":"Fresh shellfish","substituteOptions":["Frozen mussels (thawed)","Shrimp"]},{"originalIngredient":"Rascasse or bony stock fish","substituteOptions":["Fish stock made from store-bought fish stock base"]}],
                nutritionPerServing: {"calories":69,"proteinG":2,"carbsG":13,"fatG":2,"fiberG":3,"sodiumMg":9,"sugarG":7,"vitamins":["Vitamin C","Vitamin B6","Folate","Vitamin K","Vitamin A","Vitamin E"],"minerals":["Potassium","Manganese","Selenium","Iron"]}
            },
            {
              name: "Quiche Lorraine",
              description: "The definitive savory tart from the Lorraine region of northeastern France. The classic preparation strictly omits cheese, relying instead on the richness of a heavily fatted egg and cream custard called the migaine. The custard is suspended over a base of lardons in a blind-baked shortcrust shell. The chemistry of the dish centers on egg protein coagulation: the high fat content of the cream inhibits coagulation, keeping the set silky rather than rubbery. The quiche is correctly served warm or at room temperature, never hot.",
              details: {"cuisine":"French","prepTimeMinutes":60,"cookTimeMinutes":45,"baseServingSize":6,"spiceLevel":"None","season":["all"]},
              ingredients: [{"amount":1,"unit":"sheet","name":"Pate brisee shortcrust pastry","notes":"Chilled, rolled to 3mm thickness. Blind-baked before filling."},{"amount":200,"unit":"g","name":"Smoked bacon lardons","notes":"Thick-cut slab bacon, cut into matchsticks. Blanched and then fried."},{"amount":3,"unit":"large","name":"Eggs","notes":"Room temperature."},{"amount":2,"unit":"large","name":"Egg yolks","notes":"Extra yolks for added richness and a silkier set."},{"amount":300,"unit":"ml","name":"Creme fraiche or heavy cream","notes":"Must be 35 percent fat or higher for correct texture."},{"amount":100,"unit":"ml","name":"Whole milk","notes":"To lighten the custard slightly."},{"amount":0.25,"unit":"tsp","name":"Freshly grated nutmeg","notes":"Essential aromatic for the migaine."},{"amount":0.5,"unit":"tsp","name":"White pepper","notes":"Freshly ground, milder than black pepper."},{"amount":0.5,"unit":"tsp","name":"Fine sea salt","notes":"Adjusted based on the saltiness of the bacon."}, {"amount":1,"unit":"tbsp","name":"Unsalted butter","notes":"For greasing the tart pan."}],
              instructions: ["Step 1: Preheat the oven to 190C (375F). Line a 23cm tart tin with the chilled shortcrust pastry, pressing it into the base and sides without stretching. Trim the excess. Line with parchment paper, fill with ceramic baking beans or dried rice, and blind bake for 15 minutes. Remove the weights and parchment and bake for a further 8 to 10 minutes until the base is dry and faintly golden. Let cool slightly.","Step 2: Blanch the lardons in boiling water for 1 minute to reduce harsh smokiness, then drain thoroughly. In a dry skillet, fry the blanched lardons over medium heat until the fat has rendered and they are just beginning to crisp, about 5 to 6 minutes. Remove with a slotted spoon and drain on paper towels.","Step 3: Prepare the migaine custard. In a large bowl, whisk together the whole eggs, egg yolks, creme fraiche, and whole milk until just combined. Do not whisk vigorously, as incorporated air bubbles will cause an uneven texture. Season with the salt, white pepper, and freshly grated nutmeg.","Step 4: Scatter the cooked lardons evenly over the base of the warm blind-baked pastry shell. Set the tart tin on the oven rack, then carefully pour the migaine custard over the lardons until it reaches just below the top of the pastry rim. This in-oven pouring method prevents spillage.","Step 5: Bake at 180C (350F) for 28 to 35 minutes. The quiche is correctly done when the outer edge is fully puffed and set but the center still has a distinct wobble when the tin is gently shaken. It will continue to set as it cools. Rest on a wire rack for at least 20 minutes before unmolding and slicing. Serve warm or at room temperature."],
              classifications: {"mealType":["lunch","dinner","brunch"],"cookingMethods":["baking","blind-baking","whisking"]},
              elementalProperties: {"Fire":0.15,"Water":0.35,"Earth":0.35,"Air":0.15},
              astrologicalAffinities: {"planets":["Saturn","Moon"],"signs":["taurus","cancer"],"lunarPhases":["Full Moon","Waxing Gibbous"]},

              alchemicalProperties: {"Spirit":2.88,"Essence":3.41,"Matter":3.94,"Substance":3.8},
              thermodynamicProperties: {"heat":0.0578,"entropy":0.3515,"reactivity":1.8762,"gregsEnergy":-0.6018,"kalchm":0.0389,"monica":1.3128},
              substitutions: [{"originalIngredient":"Smoked bacon lardons","substituteOptions":["Sauteed mushrooms and leeks for a vegetarian version","Ham (cooked, diced)"]},{"originalIngredient":"Creme fraiche","substituteOptions":["Heavy whipping cream","Sour cream mixed with cream"]}],
                nutritionPerServing: {"calories":1,"proteinG":0,"carbsG":0,"fatG":0,"fiberG":0,"sodiumMg":194,"sugarG":0,"vitamins":["Vitamin A"],"minerals":["Manganese","Copper","Magnesium","Iron","Calcium"]}
            },
            {
              "name": "Authentic Ratatouille (Confit Byaldi)",
              "description": "The refined, structural version of the Provencal stew. Paper-thin rounds of summer vegetables are layered in an infinite spiral over a 'piperade' base, slow-roasted until their flavors unify into a sweet, concentrated essence.",
              "details": {
                "cuisine": "French (Provence)",
                "prepTimeMinutes": 45,
                "cookTimeMinutes": 90,
                "baseServingSize": 4,
                "spiceLevel": "None",
                "season": [
                  "summer"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "whole",
                  "name": "Zucchini/Eggplant",
                  "notes": "Sliced into 1mm rounds."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Piperade",
                  "notes": "Roasted pepper and tomato sauce."
                }
              ],
              "instructions": [
                "Step 1: Create a thick piperade base in a round dish.",
                "Step 2: Slice vegetables with a mandoline for precision.",
                "Step 3: Layer vegetables in an overlapping spiral.",
                "Step 4: Top with parchment paper to steam-roast.",
                "Step 5: Bake at 300°F for 90 minutes."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "side",
                  "vegan"
                ],
                "cookingMethods": [
                  "roasting"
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
                  "Sun"
                ],
                "signs": [
                  "leo"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 220,
                "proteinG": 6,
                "carbsG": 28,
                "fatG": 8,
                "fiberG": 12,
                "sodiumMg": 450,
                "sugarG": 14,
                "vitamins": [
                  "Vitamin C",
                  "Vitamin A"
                ],
                "minerals": [
                  "Potassium"
                ]
              },

              alchemicalProperties: {"Spirit":0.45,"Essence":0.73,"Matter":0.63,"Substance":0.59},
              thermodynamicProperties: {"heat":0.0262,"entropy":0.1223,"reactivity":1.191,"gregsEnergy":-0.1195,"kalchm":1.0134,"monica":0.4376},
              "substitutions": []
            },
            {
              "name": "Authentic Soufflé au Chocolat",
              "description": "The most fragile structure in French pastry. A rich chocolate base is lightened with an intense volume of whipped egg whites, relying on the physical expansion of trapped air to rise high above the ramekin.",
              "details": {
                "cuisine": "French",
                "prepTimeMinutes": 20,
                "cookTimeMinutes": 15,
                "baseServingSize": 2,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 100,
                  "unit": "g",
                  "name": "Dark chocolate",
                  "notes": "70% cocoa."
                },
                {
                  "amount": 3,
                  "unit": "large",
                  "name": "Egg whites",
                  "notes": "Whipped to stiff peaks."
                }
              ],
              "instructions": [
                "Step 1: Melt chocolate with butter; stir in yolks.",
                "Step 2: Whip egg whites with sugar until glossy.",
                "Step 3: Fold whites into chocolate matrix in thirds.",
                "Step 4: Butter and sugar ramekins; pour in batter.",
                "Step 5: Bake at 400°F; do not open the door."
              ],
              "classifications": {
                "mealType": [
                  "dessert"
                ],
                "cookingMethods": [
                  "baking",
                  "whipping"
                ]
              },
              "elementalProperties": {
                "Fire": 0.15,
                "Water": 0.1,
                "Earth": 0.25,
                "Air": 0.5
              },
              "astrologicalAffinities": {
                "planets": [
                  "Mercury"
                ],
                "signs": [
                  "gemini"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 350,
                "proteinG": 12,
                "carbsG": 32,
                "fatG": 22,
                "fiberG": 4,
                "sodiumMg": 110,
                "sugarG": 24,
                "vitamins": [
                  "Magnesium"
                ],
                "minerals": [
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.7,"Essence":0.7,"Matter":0.7,"Substance":0.7},
              thermodynamicProperties: {"heat":0.0589,"entropy":0.409,"reactivity":1.9418,"gregsEnergy":-0.7353,"kalchm":1.0,"monica":0.3344},
              "substitutions": []
            },
            {
              "id": "french-dinner-all-steak-frites",
              "name": "Steak Frites",
              "description": "Quintessential Parisian brasserie plate pairing a crusted garlic-thyme butter-basted steak alongside crisp golden twice-fried hand-cut russet frites and fresh parsley.",
              "details": {
                "cuisine": "French",
                "prepTimeMinutes": 20,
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
                  "name": "beef",
                  "notes": "Bavette, flank, or New York strip steaks, brought to room temp and patted bone dry."
                },
                {
                  "amount": 1.5,
                  "unit": "lbs",
                  "name": "russet potatoes",
                  "notes": "Cut into neat 1/3-inch shoestring batons, rinsed, and thoroughly dried."
                },
                {
                  "amount": 4,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "For aromatic basting and finishing herb butter."
                },
                {
                  "amount": 4,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Smashed lightly in skin for basting."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "thyme",
                  "notes": "Fresh thyme sprigs."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "parsley",
                  "notes": "Finely chopped."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "shallots",
                  "notes": "Finely minced for pan glaze."
                },
                {
                  "amount": 0.25,
                  "unit": "cup",
                  "name": "vegetable oil",
                  "notes": "For double-frying crisp frites plus 1 tbsp for searing steak."
                },
                {
                  "amount": 1.25,
                  "unit": "tsp",
                  "name": "sea salt",
                  "notes": "Coarse flaky salt for steak and fries."
                }
              ],
              "instructions": [
                "Step 1: First fry for frites. Heat vegetable oil to 325°F (165°C). Fry dried potato batons 5 minutes until pale and tender inside; drain on a rack.",
                "Step 2: Sear steaks deeply. Season steaks generously with sea salt and cracked black pepper. Heat 1 tbsp oil in a heavy cast-iron skillet over high heat until smoking; sear steaks 3 to 4 minutes per side until dark Mahogany crust forms.",
                "Step 3: Butter-baste (arroser). Lower heat to medium, add butter, smashed garlic, and thyme sprigs. Tilt skillet and continuously spoon foaming herb butter over steaks 90 seconds until center hits 130°F (54°C) medium-rare. Rest on a board 8 minutes.",
                "Step 4: Crisp the frites. Refry potatoes at 375°F (190°C) for 2 to 3 minutes until deeply golden and shatteringly crisp. Toss straight away with flaky sea salt and half the parsley.",
                "Step 5: Slice steak thinly against the grain, spoon warm herb pan butter and minced shallots over top, and serve beside a generous mound of hot frites."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "searing",
                  "pan-frying",
                  "deep-frying"
                ]
              },
              "allergens": [
                "dairy"
              ],
              "elementalProperties": {
                "Fire": 0.3111,
                "Water": 0.2278,
                "Earth": 0.2911,
                "Air": 0.17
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
                "calories": 823,
                "proteinG": 49,
                "carbsG": 40,
                "fatG": 51,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 2.63,
                "Essence": 3.34,
                "Matter": 4.34,
                "Substance": 4.03
              },
              "thermodynamicProperties": {
                "heat": 0.0456,
                "entropy": 0.3464,
                "reactivity": 1.6082,
                "gregsEnergy": -0.5114,
                "kalchm": 0.0044,
                "monica": -0.0587
              },
              "substitutions": [
                {
                  "originalIngredient": "beef",
                  "substituteOptions": [
                    "ribeye",
                    "hanger steak"
                  ]
                }
              ]
            },
            {
              "id": "french-dinner-all-chicken-cordon-bleu",
              "name": "Chicken Cordon Bleu",
              "description": "Golden crisp panko-breaded chicken breasts rolled snugly around savory Parisian ham and molten nutty Gruyère cheese, baked tender and draped in silky Dijon-lemon cream sauce.",
              "details": {
                "cuisine": "French",
                "prepTimeMinutes": 25,
                "cookTimeMinutes": 30,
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
                  "name": "chicken breast",
                  "notes": "4 boneless breasts butterflied open and pounded gently to 1/4-inch thickness."
                },
                {
                  "amount": 4,
                  "unit": "slices",
                  "name": "ham",
                  "notes": "Thinly sliced savory deli ham."
                },
                {
                  "amount": 4,
                  "unit": "oz",
                  "name": "gruyere",
                  "notes": "Thinly sliced (or Swiss cheese)."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "panko breadcrumbs",
                  "notes": "Gives crisp golden bakery crunch."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "all-purpose flour",
                  "notes": "For dredging."
                },
                {
                  "amount": 2,
                  "unit": "large",
                  "name": "egg",
                  "notes": "Lightly beaten."
                },
                {
                  "amount": 3,
                  "unit": "tbsp",
                  "name": "unsalted butter",
                  "notes": "Divided for drizzling panko and building Dijon sauce."
                },
                {
                  "amount": 0.75,
                  "unit": "cup",
                  "name": "heavy cream",
                  "notes": "Base for silky Dijon pan sauce."
                },
                {
                  "amount": 1.5,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Bright classic French lift."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "lemon",
                  "notes": "Small squeeze balances the cream sauce."
                },
                {
                  "amount": 0.75,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Seasons chicken and coating."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "parsley",
                  "notes": "Chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 400°F (205°C). Line a rimmed baking sheet with parchment and lightly mist with oil.",
                "Step 2: Roll tightly. Season flattened chicken breasts with salt and pepper. Lay 1 slice ham and 1 oz Gruyère across each, leaving borders clear. Roll snugly into tight logs, tucking ends in, and secure with toothpicks.",
                "Step 3: Bread evenly. Dredge each roll in flour, dip in beaten egg, and press firmly into panko breadcrumbs. Drizzle tops lightly with 1 tbsp melted butter.",
                "Step 4: Bake crisp. Bake seam-side down 25 to 28 minutes until deeply golden brown and internal chicken temp reaches 165°F (74°C). Rest 5 minutes before removing toothpicks.",
                "Step 5: Whisk Dijon sauce. Gently simmer remaining 2 tbsp butter, heavy cream, Dijon mustard, lemon juice, and a pinch of salt 3 minutes until glossy. Slice chicken rolls diagonally into pinwheels and drape with warm sauce and parsley."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "main course"
                ],
                "cookingMethods": [
                  "baking",
                  "simmering"
                ]
              },
              "allergens": [
                "wheat",
                "dairy",
                "egg"
              ],
              "elementalProperties": {
                "Fire": 0.1875,
                "Water": 0.2708,
                "Earth": 0.3308,
                "Air": 0.2109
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
                "calories": 930,
                "proteinG": 70,
                "carbsG": 65,
                "fatG": 42,
                "fiberG": 4
              },
              "alchemicalProperties": {
                "Spirit": 3.27,
                "Essence": 4.65,
                "Matter": 5.64,
                "Substance": 5.45
              },
              "thermodynamicProperties": {
                "heat": 0.0392,
                "entropy": 0.3412,
                "reactivity": 1.7439,
                "gregsEnergy": -0.5559,
                "kalchm": 0.0003,
                "monica": -0.04
              },
              "substitutions": [
                {
                  "originalIngredient": "gruyere",
                  "substituteOptions": [
                    "swiss cheese",
                    "provolone cheese"
                  ]
                },
                {
                  "originalIngredient": "panko breadcrumbs",
                  "substituteOptions": [
                    "regular breadcrumbs"
                  ]
                }
              ]
            }
        ],
    },
    dessert: {
      all: [
        {
          "name": "Authentic Crème Brûlée",
          "description": "A paradigm of French pastry physics. The base is a heavy-fat custard (crème liquide and egg yolks) baked at a very low temperature to ensure a perfectly smooth, non-porous set. The dish is defined by the final alchemical transformation: the rapid pyrolysis of sugar into a thin, brittle glass sheet using extreme heat.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 45,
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
              "name": "heavy cream (35%+ fat)",
              "notes": "Must be high fat for the correct silky mouthfeel."
            },
            {
              "amount": 5,
              "unit": "large",
              "name": "egg yolks",
              "notes": "No whites; whites would make the custard too firm and rubbery."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "Divided use: custard and topping."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "vanilla bean",
              "notes": "Scraped. Do not use extract if possible."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "kosher salt",
              "notes": "Enhances the vanilla."
            }
          ],
          "instructions": [
            "Step 1: Infuse. In a saucepan, combine cream and the scraped vanilla bean seeds and pod. Heat until it just begins to simmer. Remove from heat and let sit for 15 minutes. Discard the pod.",
            "Step 2: Whisk. In a bowl, whisk the egg yolks and 1/4 cup sugar until pale and slightly thickened. Do not whisk in air; keep the whisk submerged.",
            "Step 3: Temper. Slowly drizzle the warm cream into the egg yolks while whisking constantly. This prevents the eggs from scrambling.",
            "Step 4: The Strain. Pass the mixture through a fine-mesh sieve to remove any bubbles or solids. Let it sit for 10 minutes and skim any foam from the top. A smooth top is essential.",
            "Step 5: Bake. Preheat oven to 300°F (150°C). Place ramekins in a baking dish. Fill ramekins with custard. Pour boiling water into the dish halfway up the sides of the ramekins.",
            "Step 6: The Set. Bake for 30-40 minutes until the edges are set but the center still jiggles like gelatin. Do not overbake.",
            "Step 7: Chill. Remove from water bath, let cool, then refrigerate for at least 4 hours, preferably overnight.",
            "Step 8: The Brûlée. Just before serving, sprinkle a thin, even layer of sugar over the top. Use a blowtorch to melt the sugar until it bubbles and turns a dark amber glass. Let it sit for 2 minutes to harden before serving."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "infusing",
              "baking",
              "torching"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.35,
            "Earth": 0.2,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Moon"
            ],
            "signs": [
              "taurus",
              "leo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 6,
            "carbsG": 28,
            "fatG": 35,
            "fiberG": 0,
            "sodiumMg": 85,
            "sugarG": 24,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus"
            ]
          },

          alchemicalProperties: {"Spirit":1.18,"Essence":1.44,"Matter":2.27,"Substance":2.29},
          thermodynamicProperties: {"heat":0.0319,"entropy":0.3713,"reactivity":1.4646,"gregsEnergy":-0.5119,"kalchm":0.0479,"monica":0.6887},
          "substitutions": [
            {
              "originalIngredient": "heavy cream",
              "substituteOptions": [
                "coconut cream (for a vegan version, requires cornstarch or agar agar to set)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Tarte Tatin",
          "description": "An accidental masterpiece of upside-down baking. Apples are violently caramelized in butter and sugar directly in a pan before being capped with pastry and baked. The alchemy involves the high-heat reduction of apple juices into a thick, sticky toffee that glazes the fruit when inverted.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 45,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "autumn",
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 6,
              "unit": "large",
              "name": "firm cooking apples (Braeburn or Cox)",
              "notes": "Must hold their shape. Peeled, cored, and halved."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "High quality."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "granulated sugar",
              "notes": "For the caramel."
            },
            {
              "amount": 1,
              "unit": "sheet",
              "name": "puff pastry or shortcrust pastry",
              "notes": "Rolled into a circle slightly larger than your pan."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "vanilla bean paste",
              "notes": "Optional."
            }
          ],
          "instructions": [
            "Step 1: The Caramel. In a heavy, oven-safe skillet, melt the butter and sugar over medium heat. Cook without stirring until it turns a deep, golden amber caramel. Do not let it burn.",
            "Step 2: The Fruit. Carefully arrange the apple halves in the hot caramel, rounded side down. Pack them very tightly together; they will shrink as they cook. Cook on the stovetop for 10-15 minutes until the apples soften slightly and the juices reduce to a thick syrup.",
            "Step 3: The Cap. Preheat oven to 400°F (200°C). Drape the pastry over the apples. Use a spoon to tuck the edges of the pastry down into the sides of the pan.",
            "Step 4: Bake. Prick a few holes in the pastry for steam. Bake for 25-30 minutes until the pastry is puffed and deeply golden brown.",
            "Step 5: The Rest (Crucial). Remove from oven and let sit for exactly 5 minutes. If you flip too soon, the caramel will run everywhere; if too late, the caramel will stick to the pan.",
            "Step 6: The Inversion. Place a large plate over the pan. In one quick, confident motion, flip the pan and plate together. Lift the pan to reveal the caramelized apple dome. Serve warm with crème fraîche."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "caramelizing",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.35,
            "Water": 0.15,
            "Earth": 0.4,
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
            "calories": 380,
            "proteinG": 3,
            "carbsG": 48,
            "fatG": 22,
            "fiberG": 4,
            "sodiumMg": 150,
            "sugarG": 32,
            "vitamins": [
              "Vitamin C"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":1.45,"Essence":2.02,"Matter":2.24,"Substance":1.89},
          thermodynamicProperties: {"heat":0.0481,"entropy":0.251,"reactivity":1.4219,"gregsEnergy":-0.3088,"kalchm":0.3497,"monica":0.7162},
          "substitutions": [
            {
              "originalIngredient": "apples",
              "substituteOptions": [
                "firm pears",
                "quinces"
              ]
            }
          ]
        },
        {
          "name": "Authentic Chocolate Profiteroles",
          "description": "An exercise in steam-based leavening. The choux pastry (pâte à choux) is cooked twice: once on the stove to gelatinize the starches so they can trap steam, and once in the oven where the moisture explodes, hollowing out the interior to create a light, airy shell for vanilla cream and bitter chocolate.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 30,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "cup",
              "name": "water or whole milk",
              "notes": "For the choux."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "For the choux."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "For the choux."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "For the choux. Added one at a time."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "crème pâtissière or whipped cream",
              "notes": "For the filling."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "dark chocolate",
              "notes": "For the sauce."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "heavy cream",
              "notes": "For the sauce."
            }
          ],
          "instructions": [
            "Step 1: The Panade. Boil water/milk and butter in a saucepan. Dump in all the flour at once. Stir vigorously until it forms a dough that pulls away from the sides. Cook for 2 mins to dry the starch.",
            "Step 2: The Eggs. Transfer dough to a mixer. Add eggs one at a time, beating until the dough is glossy and falls in a 'V' shape from the paddle. It must be thick enough to hold its shape.",
            "Step 3: Pipe. Pipe 2-inch mounds onto a baking sheet. Flick water over the sheet (creates steam).",
            "Step 4: Bake. Bake at 400°F (200°C) for 15 mins, then reduce to 350°F (175°C) for 15 mins. Do not open the door! Once done, pierce each puff with a knife to let steam escape. Let cool.",
            "Step 5: Fill. Inject the puffs with cold cream.",
            "Step 6: The Ganache. Melt chocolate with hot cream until glossy. Pour generously over the puffs before serving."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "boiling",
              "whisking",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.25,
            "Earth": 0.2,
            "Air": 0.35
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Mercury"
            ],
            "signs": [
              "Libra",
              "Gemini"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 420,
            "proteinG": 8,
            "carbsG": 35,
            "fatG": 28,
            "fiberG": 2,
            "sodiumMg": 180,
            "sugarG": 18,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":1.48,"Essence":2.46,"Matter":2.56,"Substance":2.34},
          thermodynamicProperties: {"heat":0.0335,"entropy":0.2616,"reactivity":1.8303,"gregsEnergy":-0.4454,"kalchm":0.2017,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "no easy substitute for choux expansion"
              ]
            }
          ]
        },
        {
          "name": "Authentic Mousse au Chocolat",
          "description": "A study in structural aeration. True French mousse contains no cream in the base; it relies on the physical emulsion of chocolate and egg yolks, lightened by the mechanical folding of air trapped within stiff-peaked egg whites. The texture must be both rich and impossibly light.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 0,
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
              "name": "dark chocolate (70%+)",
              "notes": "Must be high quality."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Separated. Whites must be at room temperature for maximum volume."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "granulated sugar",
              "notes": "To stabilize the egg whites."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "unsalted butter",
              "notes": "Optional, for extra shine."
            },
            {
              "amount": 1,
              "unit": "pinch",
              "name": "kosher salt",
              "notes": "Essential contrast."
            }
          ],
          "instructions": [
            "Step 1: Melt. Gently melt the chocolate and butter in a double boiler. Let it cool slightly (it must be warm, but not hot enough to cook the yolks).",
            "Step 2: Emulsify. Whisk the egg yolks into the melted chocolate one by one until smooth and glossy.",
            "Step 3: The Meringue. In a clean bowl, whisk the egg whites with a pinch of salt until soft peaks form. Gradually add the sugar and whisk until stiff, glossy peaks form.",
            "Step 4: The Fold. Gently fold one-third of the egg whites into the chocolate mixture to lighten it. Then, using a rubber spatula, very carefully fold in the remaining whites until just combined. Do not over-mix, or you will deflate the air.",
            "Step 5: Chill. Spoon into glasses. Refrigerate for at least 4 hours to allow the chocolate to set and the texture to stabilize."
          ],
          "classifications": {
            "mealType": [
              "dessert"
            ],
            "cookingMethods": [
              "melting",
              "whisking",
              "folding",
              "chilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.2,
            "Earth": 0.25,
            "Air": 0.5
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Pluto"
            ],
            "signs": [
              "Libra",
              "Scorpio"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 320,
            "proteinG": 9,
            "carbsG": 18,
            "fatG": 24,
            "fiberG": 4,
            "sodiumMg": 120,
            "sugarG": 12,
            "vitamins": [
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":1.23,"Essence":1.25,"Matter":2.41,"Substance":2.29},
          thermodynamicProperties: {"heat":0.0318,"entropy":0.415,"reactivity":1.2171,"gregsEnergy":-0.4732,"kalchm":0.0307,"monica":1.0954},
          "substitutions": [
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "whipped aquafaba (chickpea water) for a vegan version"
              ]
            }
          ]
        },
        {
          "name": "Authentic Mille-Feuille",
          "description": "The 'thousand-layer' pastry. It is a mathematical exercise in pastry crispness and custard stability. Three layers of intensely caramelized, compressed puff pastry are sandwiched with two layers of dense, vanilla-scented pastry cream (crème pâtissière), topped with iconic fondant marbling.",
          "details": {
            "cuisine": "French",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 30,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "sheet",
              "name": "all-butter puff pastry",
              "notes": "Must be high quality."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "whole milk",
              "notes": "For the custard."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "egg yolks",
              "notes": "For the custard."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the custard."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "cornstarch",
              "notes": "For the custard."
            },
            {
              "amount": 1,
              "unit": "whole",
              "name": "vanilla bean",
              "notes": "For the custard."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fondant or powdered sugar",
              "notes": "For the glaze."
            }
          ],
          "instructions": [
            "Step 1: The Pastry. Roll the puff pastry flat. Place on a baking sheet, cover with another sheet of parchment and a second baking sheet (to weigh it down). Bake at 400°F (200°C) for 20 mins. This prevents it from rising too high and makes it dense and crisp.",
            "Step 2: Caramelize. Remove the top sheet. Dust the pastry with powdered sugar and bake for 5 mins until it melts into a glassy, brown caramel. Let cool and cut into three equal rectangles.",
            "Step 3: The Custard. Make a thick crème pâtissière by boiling milk with vanilla, then whisking into yolks/sugar/cornstarch. Chill until very firm.",
            "Step 4: Assemble. Pipe thick dots of custard over the first pastry layer. Place second layer on top. Repeat. Top with third layer.",
            "Step 5: Glaze. Decorate the top with white fondant and draw lines of chocolate to create the classic chevron pattern. Serve immediately while pastry is shatteringly crisp."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "pastry"
            ],
            "cookingMethods": [
              "baking",
              "whisking",
              "piping"
            ]
          },
          "elementalProperties": {
            "Fire": 0.15,
            "Water": 0.2,
            "Earth": 0.25,
            "Air": 0.4
          },
          "astrologicalAffinities": {
            "planets": [
              "Venus",
              "Mercury"
            ],
            "signs": [
              "Libra",
              "Gemini"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 7,
            "carbsG": 52,
            "fatG": 28,
            "fiberG": 1,
            "sodiumMg": 210,
            "sugarG": 28,
            "vitamins": [
              "Vitamin A"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":1.98,"Essence":3.0,"Matter":2.88,"Substance":2.65},
          thermodynamicProperties: {"heat":0.0448,"entropy":0.2777,"reactivity":2.0583,"gregsEnergy":-0.5267,"kalchm":0.3751,"monica":1.3128},
          "substitutions": [
            {
              "originalIngredient": "egg yolks",
              "substituteOptions": [
                "custard powder (not authentic)"
              ]
            }
          ]
        },
      ],
    },
  },
  cookingTechniques: [
    {
      name: "Sauté",
      description: "Quick cooking in a small amount of fat over high heat",
      elementalProperties: { Fire: 0.7, Air: 0.2, Earth: 0.1, Water: 0 },
      toolsRequired: ["sauté pan", "wooden spoon", "tongs"],
      bestFor: ["vegetables", "tender cuts of meat", "fish fillets"],
      difficulty: "easy",
    },
    {
      name: "Braise",
      description: "Slow cooking in liquid after browning, usually covered",
      elementalProperties: { Water: 0.5, Earth: 0.3, Fire: 0.2, Air: 0 },
      toolsRequired: ["Dutch oven", "tongs", "wooden spoon"],
      bestFor: ["tough cuts of meat", "root vegetables", "legumes"],
      difficulty: "medium",
    },
    {
      name: "Flambé",
      description: "Igniting food with alcohol for flavor and visual effect",
      elementalProperties: { Fire: 0.8, Air: 0.1, Earth: 0.1, Water: 0 },
      toolsRequired: [
        "skillet",
        "long match or lighter",
        "long-handled utensils",
      ],
      bestFor: ["desserts", "proteins", "sauces"],
      difficulty: "hard",
    },
    {
      name: "En Papillote",
      description: "Cooking in a sealed parchment paper packet",
      elementalProperties: { Water: 0.4, Air: 0.4, Earth: 0.1, Fire: 0.1 },
      toolsRequired: ["parchment paper", "baking sheet", "scissors"],
      bestFor: ["fish", "vegetables", "delicate proteins"],
      difficulty: "medium",
    },
    {
      name: "Sous Vide",
      description:
        "Cooking vacuum-sealed food in a temperature-controlled water bath",
      elementalProperties: { Water: 0.7, Air: 0.1, Earth: 0.1, Fire: 0.1 },
      toolsRequired: [
        "sous vide immersion circulator",
        "vacuum sealer",
        "container",
      ],
      bestFor: ["proteins", "eggs", "vegetables"],
      difficulty: "hard",
    },
  ],
  regionalCuisines: {
    provence: {
      name: "Provençal Cuisine",
      description:
        "Mediterranean-influenced cuisine from Southern France, featuring olive oil, herbs, tomatoes, and seafood",
      signature: ["bouillabaisse", "ratatouille", "tapenade", "aioli"],
      elementalProperties: { Fire: 0.3, Earth: 0.3, Water: 0.3, Air: 0.1 },
      astrologicalInfluences: ["Sun", "Mercury", "Venus"],
      seasonality: "summer",
    },
    normandy: {
      name: "Norman Cuisine",
      description:
        "Butter and cream-based cuisine from Northern France, featuring apples, dairy, and seafood",
      signature: [
        "calvados",
        "camembert",
        "tarte aux pommes",
        "tripes à la mode de Caen",
      ],
      elementalProperties: { Water: 0.4, Earth: 0.4, Fire: 0.1, Air: 0.1 },
      astrologicalInfluences: ["Moon", "Venus", "Neptune"],
      seasonality: "autumn",
    },
    burgundy: {
      name: "Burgundian Cuisine",
      description:
        "Wine-centric cuisine known for slow-cooked dishes, mustard, and escargot",
      signature: [
        "beef bourguignon",
        "coq au vin",
        "escargots de Bourgogne",
        "jambon persillé",
      ],
      elementalProperties: { Earth: 0.5, Fire: 0.2, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Saturn", "Mars", "Pluto"],
      seasonality: "winter",
    },
    alsace: {
      name: "Alsatian Cuisine",
      description:
        "German-influenced cuisine featuring charcuterie, sauerkraut, and white wines",
      signature: [
        "choucroute garnie",
        "tarte flambée",
        "baeckeoffe",
        "kugelhopf",
      ],
      elementalProperties: { Earth: 0.4, Fire: 0.3, Air: 0.2, Water: 0.1 },
      astrologicalInfluences: ["Jupiter", "Saturn", "Uranus"],
      seasonality: "autumn, winter",
    },
  },
  elementalProperties: derivedProfiles.cuisines.French.elementalProperties,
  astrologicalInfluences: [
    "Venus - Governs the sensual, pleasure-seeking aspects of French cuisine",
    "Jupiter - Influences the celebratory and abundant nature of French dining",
    "Mercury - Shapes the precise techniques and articulate presentation",
  ],
};

export default french;
