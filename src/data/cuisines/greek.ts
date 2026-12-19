// src/data/cuisines/greek.ts
import type { Cuisine } from "@/types/cuisine";
import derivedProfiles from "./derivedProfiles.json";

export const greek: Cuisine = {
  id: "greek",
  name: "Greek",
  description:
    "Traditional Greek cuisine emphasizing fresh ingredients, olive oil, herbs, and regional specialties from mainland to islands",
  dishes: {
    breakfast: {
      all: [
        {
          "name": "Authentic Greek Bougatsa",
          "description": "A Northern Greek breakfast icon from Thessaloniki. It consists of multiple layers of ultra-thin phyllo pastry wrapping a warm, creamy semolina custard. It is defined by its presentation: cut into small bite-sized squares and heavily dusted with powdered sugar and cinnamon while still hot.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 30,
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
              "unit": "package",
              "name": "phyllo dough",
              "notes": "Must be very fresh."
            },
            {
              "amount": 1,
              "unit": "liter",
              "name": "whole milk",
              "notes": "For the custard."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fine semolina",
              "notes": "For the custard."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For the custard."
            },
            {
              "amount": 150,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "Melted, for brushing."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "vanilla extract",
              "notes": "Aromatic."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "powdered sugar",
              "notes": "For heavy dusting."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ground cinnamon",
              "notes": "For heavy dusting."
            }
          ],
          "instructions": [
            "Step 1: The Custard. Whisk semolina, sugar, and milk in a saucepan. Cook over medium heat until thick like porridge. Stir in vanilla and 1 tbsp butter. Let cool slightly.",
            "Step 2: The Wrap. Butter two sheets of phyllo. Place a large spoonful of custard in the center. Fold the phyllo over the custard to create a large rectangular envelope. Wrap this envelope in another 2 buttered sheets of phyllo to ensure strength.",
            "Step 3: Bake. Place seam-side down on a baking sheet. Bake at 375°F (190°C) for 20-25 mins until deeply golden and crisp.",
            "Step 4: Finish. While hot, use a pizza cutter to chop into 1-inch squares. Heavily dust with powdered sugar and cinnamon. Serve immediately."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "snack"
            ],
            "cookingMethods": [
              "whisking",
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
            "calories": 380,
            "proteinG": 8,
            "carbsG": 48,
            "fatG": 18,
            "fiberG": 1,
            "sodiumMg": 150,
            "sugarG": 22,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":2.33,"Essence":2.97,"Matter":2.89,"Substance":2.69},
          thermodynamicProperties: {"heat":0.0626,"entropy":0.3054,"reactivity":2.1281,"gregsEnergy":-0.5874,"kalchm":0.5916,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "semolina custard",
              "substituteOptions": [
                "savory spiced meat (for savory Bougatsa)",
                "feta cheese"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Yogurt with Honey and Walnuts",
          "description": "The simplest and purest expression of Greek dairy and apiary. It relies entirely on the quality of three raw ingredients. The yogurt must be authentic, full-fat, sheep or goat's milk yogurt (strained/straggisto) to provide a tart, thick, spackle-like base for the floral sweetness of raw thyme honey and the bitter tannin of walnuts.",
          "details": {
            "cuisine": "Greek",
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
              "unit": "cup",
              "name": "authentic Greek strained yogurt",
              "notes": "Full-fat (5-10%). Sheep's milk is traditional and preferred for its slight tang."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "raw Greek honey",
              "notes": "Thyme honey or pine honey is traditional. It should be thick and intensely floral."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "walnuts",
              "notes": "Roughly chopped. Briefly toasted if desired, but raw is common."
            }
          ],
          "instructions": [
            "Step 1: Chill the serving bowl. The yogurt must be served very cold.",
            "Step 2: Spoon the thick, strained yogurt into the bowl. Do not stir or whip it; keep the dense, spackle-like texture intact.",
            "Step 3: Generously drizzle the raw honey over the top. The honey should sit heavily on the surface.",
            "Step 4: Scatter the chopped walnuts over the honey.",
            "Step 5: Serve immediately. The diner should dig through the layers to get a combination of tart, sweet, and crunch in every bite."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "dessert",
              "snack",
              "raw"
            ],
            "cookingMethods": [
              "assembling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.05,
            "Water": 0.4,
            "Earth": 0.4,
            "Air": 0.15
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
            "calories": 350,
            "proteinG": 20,
            "carbsG": 38,
            "fatG": 16,
            "fiberG": 2,
            "sodiumMg": 85,
            "sugarG": 35,
            "vitamins": [
              "Riboflavin",
              "Vitamin B12"
            ],
            "minerals": [
              "Calcium",
              "Phosphorus",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":1.05,"Essence":1.05,"Matter":1.05,"Substance":1.05},
          thermodynamicProperties: {"heat":0.0657,"entropy":0.2652,"reactivity":1.6611,"gregsEnergy":-0.3747,"kalchm":1.0,"monica":0.4376},
          "substitutions": [
            {
              "originalIngredient": "Greek yogurt",
              "substituteOptions": [
                "coconut or almond milk thick yogurt (vegan)"
              ]
            },
            {
              "originalIngredient": "walnuts",
              "substituteOptions": [
                "pistachios",
                "almonds"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Strapatsada",
          "description": "The quintessential Greek island summer breakfast. It is an alchemical emulsion of ripe, summer tomato water and eggs. The secret is to grate the tomatoes and boil them until their water is almost completely gone, concentrating the lycopene and sweetness before the eggs are added.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 10,
            "cookTimeMinutes": 15,
            "baseServingSize": 2,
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
              "notes": "Grated on a box grater, skin discarded."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "High quality."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "Greek feta cheese",
              "notes": "Crumbled."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "dried oregano",
              "notes": "Rigani."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            }
          ],
          "instructions": [
            "Step 1: The Reduction. Place the grated tomato pulp and olive oil in a skillet over medium-high heat. Simmer for 10-12 minutes, stirring occasionally, until all the watery juice has evaporated and you are left with a thick, fragrant tomato jam.",
            "Step 2: The Eggs. Lower the heat to medium. Pour the beaten eggs into the tomato reduction.",
            "Step 3: The Scramble. Stir continuously for 2-3 minutes. You want the eggs to remain soft and custardy, infused with the red oil of the tomatoes.",
            "Step 4: The Cheese. Just before the eggs are fully set, stir in the crumbled feta and oregano. Cook for 30 more seconds so the cheese softens but doesn't melt completely.",
            "Step 5: Serve hot over toasted country bread with a final drizzle of raw olive oil."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "lunch",
              "vegetarian"
            ],
            "cookingMethods": [
              "simmering",
              "scrambling"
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
            "calories": 350,
            "proteinG": 18,
            "carbsG": 12,
            "fatG": 26,
            "fiberG": 3,
            "sodiumMg": 520,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "Vitamin A",
              "Lycopene"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":2.9,"Essence":2.93,"Matter":3.12,"Substance":3.1},
          thermodynamicProperties: {"heat":0.0864,"entropy":0.403,"reactivity":2.2913,"gregsEnergy":-0.837,"kalchm":0.4404,"monica":0.4188},
          "substitutions": [
            {
              "originalIngredient": "eggs",
              "substituteOptions": [
                "tofu scramble (vegan)"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Authentic Paximadia (Greek Barley Rusks)",
          "description": "An ancient Greek survival bread. These twice-baked barley rusks are intensely hard and dehydrated, designed to last for months. The alchemy lies in the fermentation of barley and whole wheat, followed by a slow drying process that creates a rigid, crystalline starch structure that must be briefly rehydrated in water or tomato juice to be eaten.",
          "details": {
            "cuisine": "Greek (Crete)",
            "prepTimeMinutes": 180,
            "cookTimeMinutes": 120,
            "baseServingSize": 12,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "barley flour",
              "notes": "Must be high-quality whole grain barley."
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "whole wheat flour",
              "notes": "For structural strength."
            },
            {
              "amount": 2,
              "unit": "tsp",
              "name": "active dry yeast",
              "notes": "Leavening."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Flavor."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "Shortens the gluten for a crumbly interior."
            },
            {
              "amount": 2,
              "unit": "cups",
              "name": "lukewarm water",
              "notes": "Hydration."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "anise seeds",
              "notes": "Optional aromatic."
            }
          ],
          "instructions": [
            "Step 1: The Dough. Mix yeast in warm water. Combine flours and salt. Add olive oil and water. Knead for 10 minutes until a very stiff, dense dough forms.",
            "Step 2: First Rise. Let rise in a warm place for 2 hours. It will not double in size due to the heavy barley.",
            "Step 3: Shaping. Shape into thick, elongated loaves (like a large biscotti log). Score the top deeply with a knife into 1-inch thick slices, but do not cut all the way through.",
            "Step 4: First Bake. Bake at 375°F (190°C) for 1 hour until hard.",
            "Step 5: The Slicing. Remove from oven. While still warm, cut all the way through the pre-scored slices.",
            "Step 6: The Second Bake (Paximadi). Lower oven to 250°F (120°C). Lay the slices flat on the oven rack. Bake for 2-3 hours until they are completely dehydrated and rock hard. Let cool completely in the oven.",
            "Step 7: To serve, briefly dip in water or top with grated tomato and feta (Dakos)."
          ],
          "classifications": {
            "mealType": [
              "breakfast",
              "snack"
            ],
            "cookingMethods": [
              "kneading",
              "baking",
              "dehydrating"
            ]
          },
          "elementalProperties": {
            "Fire": 0.25,
            "Water": 0.05,
            "Earth": 0.6,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Saturn",
              "Earth"
            ],
            "signs": [
              "Capricorn",
              "Taurus"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 280,
            "proteinG": 8,
            "carbsG": 52,
            "fatG": 8,
            "fiberG": 12,
            "sodiumMg": 320,
            "sugarG": 1,
            "vitamins": [
              "B Vitamins"
            ],
            "minerals": [
              "Iron",
              "Magnesium"
            ]
          },

          alchemicalProperties: {"Spirit":1.51,"Essence":2.82,"Matter":2.98,"Substance":2.7},
          thermodynamicProperties: {"heat":0.0274,"entropy":0.2318,"reactivity":1.373,"gregsEnergy":-0.2909,"kalchm":0.0916,"monica":0.9862},
          "substitutions": [
            {
              "originalIngredient": "barley flour",
              "substituteOptions": [
                "rye flour"
              ]
            }
          ]
        },
      ],
    },
    lunch: {
      all: [
        {
          "name": "Authentic Greek Souvlaki (Pork Skewers)",
          "description": "The quintessential Greek street food. Success relies on selecting a cut of pork with sufficient intramuscular fat (neck or shoulder) and marinating it heavily in an acidic, herbaceous lemon-oregano bath to tenderize the meat before subjecting it to aggressive, high-heat charcoal grilling.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 120,
            "cookTimeMinutes": 15,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer",
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 800,
              "unit": "g",
              "name": "pork neck or shoulder (butt)",
              "notes": "Cut into uniform 1-inch cubes. Do not use lean pork tenderloin or loin; they will dry out."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "For the marinade."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh lemon juice",
              "notes": "For the marinade. The acid tenderizes the meat."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced or pressed."
            },
            {
              "amount": 1.5,
              "unit": "tbsp",
              "name": "dried Greek oregano (rigani)",
              "notes": "Must be dried, not fresh."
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
              "amount": 8,
              "unit": "whole",
              "name": "wooden skewers",
              "notes": "Soaked in water for 30 minutes to prevent burning."
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "Greek pita bread",
              "notes": "Thick and pocketless, grilled with olive oil."
            }
          ],
          "instructions": [
            "Step 1: The Marinade. In a large bowl, whisk together the olive oil, lemon juice, minced garlic, oregano, salt, and pepper.",
            "Step 2: Marinate the meat. Add the pork cubes to the bowl and toss thoroughly with your hands, massaging the liquid into the meat. Cover and refrigerate for at least 2 hours (up to 12 hours max; beyond that, the lemon juice turns the meat mushy).",
            "Step 3: Skewer. Thread the pork cubes tightly onto the soaked wooden skewers, leaving about an inch bare at the bottom for handling.",
            "Step 4: Heat the grill. Prepare a charcoal grill for high, direct heat (or use a heavy cast-iron grill pan).",
            "Step 5: Grill the Souvlaki. Place the skewers directly over the high heat. Grill for 10-12 minutes, turning every 2-3 minutes, until all sides are deeply browned, slightly charred on the edges, and the pork is cooked through.",
            "Step 6: Grill the pita. Lightly brush the pita breads with olive oil and grill them for 1 minute per side until warm and pliable.",
            "Step 7: Serve immediately. Traditionally served either on the stick with a squeeze of fresh lemon, or wrapped inside the grilled pita with tzatziki, tomatoes, red onions, and french fries."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food",
              "bbq"
            ],
            "cookingMethods": [
              "marinating",
              "grilling"
            ]
          },
          "elementalProperties": {
            "Fire": 0.5,
            "Water": 0.1,
            "Earth": 0.2,
            "Air": 0.2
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
            "calories": 480,
            "proteinG": 35,
            "carbsG": 28,
            "fatG": 26,
            "fiberG": 2,
            "sodiumMg": 650,
            "sugarG": 3,
            "vitamins": [
              "Vitamin C",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":4.3,"Essence":3.88,"Matter":3.92,"Substance":3.88},
          thermodynamicProperties: {"heat":0.1263,"entropy":0.5157,"reactivity":2.8807,"gregsEnergy":-1.3592,"kalchm":2.5017,"monica":0.2511},
          "substitutions": [
            {
              "originalIngredient": "pork neck",
              "substituteOptions": [
                "chicken thighs (for Souvlaki Kotopoulo)",
                "lamb shoulder",
                "firm tofu chunks (vegan)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Horiatiki (Greek Village Salad)",
          "description": "The quintessential Greek summer salad. 'Horiatiki' means 'village style'. It is defined by what it lacks: there is absolutely no lettuce. It is a crude, rustic amalgamation of sun-ripened tomatoes, crisp cucumbers, and pungent onions, crowned with a massive, unbroken slab of feta and drowned in robust extra virgin olive oil.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 0,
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
              "notes": "Core removed, cut into large, irregular wedges."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "cucumber",
              "notes": "Partially peeled (striped), cut into thick half-moons."
            },
            {
              "amount": 1,
              "unit": "medium",
              "name": "red onion",
              "notes": "Very thinly sliced into rings."
            },
            {
              "amount": 1,
              "unit": "small",
              "name": "green bell pepper",
              "notes": "Cored and sliced into rings."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "Kalamata olives",
              "notes": "Whole, unpitted (traditional, prevents them from becoming mushy)."
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "Greek feta cheese",
              "notes": "Served as one or two large rectangular slabs laid on top, NEVER crumbled."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dried Greek oregano (rigani)",
              "notes": "Must be dried on the branch, rubbed between palms to release oils."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "High quality, robust. Poured generously over the top."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "red wine vinegar",
              "notes": "A very light splash; the tomato juices provide the primary acid."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "sea salt",
              "notes": "Added to the vegetables, but not the feta."
            }
          ],
          "instructions": [
            "Step 1: The Base. In a large, shallow bowl, combine the tomato wedges, cucumber half-moons, green pepper rings, and red onion rings.",
            "Step 2: Season the vegetables. Sprinkle the sea salt over the vegetables. Toss them gently with your hands. Let them sit for 5 minutes so the salt draws out the tomato juices, creating the 'zoumi' (the highly prized liquid at the bottom of the bowl).",
            "Step 3: Add olives. Scatter the whole Kalamata olives over the salad.",
            "Step 4: The Dressing. Drizzle the red wine vinegar over the vegetables.",
            "Step 5: The Crown. Place the large, unbroken slab(s) of feta cheese directly on top of the salad.",
            "Step 6: The Emulsion. Pour the extra virgin olive oil generously over everything, ensuring the feta is coated.",
            "Step 7: The Finish. Rub the dried oregano between your palms directly over the salad, letting it fall heavily on the feta and oil.",
            "Step 8: Serve immediately. Do not toss before serving. It must be served with thick slices of crusty country bread to mop up the oil and tomato juices (papara)."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "salad",
              "appetizer",
              "vegetarian"
            ],
            "cookingMethods": [
              "assembling"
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
              "Sun",
              "Venus"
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
            "calories": 320,
            "proteinG": 8,
            "carbsG": 12,
            "fatG": 28,
            "fiberG": 4,
            "sodiumMg": 750,
            "sugarG": 6,
            "vitamins": [
              "Vitamin C",
              "Vitamin K"
            ],
            "minerals": [
              "Calcium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.22,"Essence":4.56,"Matter":4.34,"Substance":4.01},
          thermodynamicProperties: {"heat":0.0544,"entropy":0.2813,"reactivity":2.2068,"gregsEnergy":-0.5664,"kalchm":0.285,"monica":0.4376},
          "substitutions": [
            {
              "originalIngredient": "feta cheese",
              "substituteOptions": [
                "firm tofu marinated in olive oil, lemon, and oregano (vegan)"
              ]
            },
            {
              "originalIngredient": "Kalamata olives",
              "substituteOptions": [
                "Throubes (wrinkled black olives)",
                "green olives"
              ]
            }
          ]
        },
      ],
      summer: [
        {
          "name": "Authentic Greek Gemista",
          "description": "The art of summer vegetable stuffing. Firm tomatoes and bell peppers are hollowed out, their flesh pureed and combined with short-grain rice and an abundance of fresh herbs. They are then baked slowly until the rice absorbs the vegetable juices and the shells collapse into sweet, caramelized submission.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 75,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "summer"
            ]
          },
          "ingredients": [
            {
              "amount": 6,
              "unit": "large",
              "name": "firm beefsteak tomatoes",
              "notes": "Tops sliced off (reserved), flesh scooped out and reserved."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "bell peppers",
              "notes": "Tops sliced off (reserved), seeds removed."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "short-grain rice (Carolina or Arborio)",
              "notes": "Rinsed well."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "Divided use. High quality is essential."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Finely minced."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh parsley",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh mint",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "tomato paste",
              "notes": "For depth."
            },
            {
              "amount": 1.5,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            },
            {
              "amount": 2,
              "unit": "medium",
              "name": "potatoes",
              "notes": "Peeled and cut into thick wedges, to fill the gaps in the baking pan."
            }
          ],
          "instructions": [
            "Step 1: Hollow the vegetables. Cut the tops off the tomatoes and peppers. Set the caps aside. Use a spoon to carefully hollow out the tomatoes. Place the tomato flesh in a blender and puree it.",
            "Step 2: Prepare the base. Arrange the empty tomatoes and peppers in a large, deep baking dish. Fill any large empty spaces between them with the potato wedges.",
            "Step 3: The Filling. In a large skillet, heat half the olive oil over medium heat. Sauté the onions and garlic until soft. Add the rinsed rice and toast for 1 minute.",
            "Step 4: Incorporate the liquids. Pour half of the reserved tomato puree into the skillet. Add the tomato paste, parsley, mint, salt, and pepper. Simmer for 5 minutes until the liquid is slightly absorbed. The rice will only be partially cooked.",
            "Step 5: Stuff. Spoon the rice mixture loosely into the hollowed vegetables, filling them only 3/4 of the way to the top (the rice will expand significantly). Place the reserved caps back on top.",
            "Step 6: The Bath. Pour the remaining tomato puree and the remaining olive oil over the top of all the vegetables and the potatoes. Add 1/2 cup of water to the bottom of the pan.",
            "Step 7: Bake. Preheat oven to 375°F (190°C). Cover the pan tightly with aluminum foil. Bake for 45 minutes.",
            "Step 8: Caramelize. Remove the foil and bake for another 30 minutes. The vegetables should look wrinkled, slightly charred on the edges, and the potatoes should be tender and golden.",
            "Step 9: Rest. Let them rest at room temperature for at least 30 minutes before serving. They are often eaten lukewarm or cold."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "vegan",
              "vegetarian"
            ],
            "cookingMethods": [
              "hollowing",
              "simmering",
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
              "Sun",
              "Venus"
            ],
            "signs": [
              "Leo",
              "Cancer"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 350,
            "proteinG": 6,
            "carbsG": 48,
            "fatG": 16,
            "fiberG": 8,
            "sodiumMg": 620,
            "sugarG": 10,
            "vitamins": [
              "Vitamin C",
              "Vitamin A",
              "Potassium"
            ],
            "minerals": [
              "Iron",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":4.01,"Essence":5.13,"Matter":6.18,"Substance":5.63},
          thermodynamicProperties: {"heat":0.0512,"entropy":0.3316,"reactivity":1.7695,"gregsEnergy":-0.5355,"kalchm":0.0009,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "short-grain rice",
              "substituteOptions": [
                "quinoa",
                "bulgur wheat"
              ]
            },
            {
              "originalIngredient": "potatoes",
              "substituteOptions": [
                "zucchini wedges"
              ]
            }
          ]
        },
      ],
    },
    dinner: {
      all: [
        {
          "name": "Authentic Greek Tiropita",
          "description": "Tiropita is a golden, flaky pastry filled with a creamy blend of Greek cheeses. The alchemy of crispy phyllo and the thermodynamics of melting cheese make it an iconic Greek appetizer, offering a balance of warmth and richness.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 45,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 500,
                              "unit": "g",
                              "name": "phyllo dough",
                              "notes": "thawed if frozen"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "feta cheese",
                              "notes": "crumbled"
                    },
                    {
                              "amount": 150,
                              "unit": "g",
                              "name": "ricotta cheese"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "kefalotyri cheese",
                              "notes": "grated"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "eggs",
                              "notes": "beaten"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "butter",
                              "notes": "melted"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "black pepper"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 180\u00b0C (355\u00b0F).",
                    "Step 2: Mix feta, ricotta, kefalotyri, eggs, and pepper in a bowl until well combined.",
                    "Step 3: Grease a baking dish with melted butter.",
                    "Step 4: Layer phyllo sheets in the dish, brushing each with butter, using half of the phyllo.",
                    "Step 5: Spread the cheese mixture over the phyllo layers.",
                    "Step 6: Top with the remaining phyllo sheets, brushing each with butter.",
                    "Step 7: Score the top layers of phyllo to form squares.",
                    "Step 8: Bake for 45 minutes or until golden brown.",
                    "Step 9: Let cool slightly before cutting and serving."
          ],
          "classifications": {
                    "mealType": [
                              "lunch",
                              "appetizer"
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
                              "Venus",
                              "Jupiter"
                    ],
                    "signs": [
                              "Taurus",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Waxing Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 350,
                    "proteinG": 12,
                    "carbsG": 34,
                    "fatG": 20,
                    "fiberG": 2,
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
                    "Spirit": 60,
                    "Essence": 70,
                    "Matter": 140,
                    "Substance": 110
          },
          "thermodynamicProperties": {
                    "heat": 0.02,
                    "entropy": 0.4,
                    "reactivity": 0.8,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.7,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "kefalotyri cheese",
                              "substitute": "parmesan cheese"
                    },
                    {
                              "ingredient": "butter",
                              "substitute": "olive oil"
                    }
          ]
},
        {
          "name": "Authentic Kleftiko",
          "description": "Once a meal of rebels, Kleftiko is a slow-cooked lamb dish imbued with deep flavors and rich history. Slow cooking allows the heat to permeate the juicy lamb, unlocking its full alchemical potential.",
          "details": {
                    "cuisine": "Greek",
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
                              "amount": 1.5,
                              "unit": "kg",
                              "name": "lamb shoulder",
                              "notes": "bone-in"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "sliced"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "dried oregano"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "lemons",
                              "notes": "juiced"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "olive oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "sea salt"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "black pepper"
                    },
                    {
                              "amount": 3,
                              "unit": "whole",
                              "name": "bay leaves"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 160\u00b0C (320\u00b0F).",
                    "Step 2: In a bowl, mix olive oil, lemon juice, garlic, oregano, salt, and pepper.",
                    "Step 3: Place lamb in a baking dish and rub with the marinade.",
                    "Step 4: Add bay leaves to the dish.",
                    "Step 5: Cover with foil and bake for 3.5 hours, basting occasionally.",
                    "Step 6: Remove foil, increase the temperature to 200\u00b0C (390\u00b0F), and roast for another 30 minutes until the meat is brown and tender.",
                    "Step 7: Let the meat rest before carving and serving."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "roasting",
                              "baking"
                    ]
          },
          "elementalProperties": {
                    "Fire": 0.5,
                    "Water": 0.3,
                    "Earth": 0.1,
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
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 570,
                    "proteinG": 45,
                    "carbsG": 3,
                    "fatG": 42,
                    "fiberG": 1,
                    "sodiumMg": 800,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin B6",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Zinc",
                              "Iron"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 80,
                    "Essence": 100,
                    "Matter": 180,
                    "Substance": 140
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.3,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.3,
                    "kalchm": 0.5,
                    "monica": 0.6
          },
          "substitutions": [
                    {
                              "ingredient": "lamb shoulder",
                              "substitute": "beef chuck"
                    }
          ]
},
        {
          "name": "Authentic Greek Fakes (Lentil Soup)",
          "description": "Fakes is a rustic blend of lentils, vegetables, and herbs, a humble yet satisfying staple of Greek cuisine. The interplay of heat softening the lentils adds a warming earthiness to this nutritious dish.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 50,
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
                              "name": "brown lentils"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "onion",
                              "notes": "chopped"
                    },
                    {
                              "amount": 2,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 1,
                              "unit": "large",
                              "name": "carrot",
                              "notes": "diced"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "tomato paste"
                    },
                    {
                              "amount": 3,
                              "unit": "tbsp",
                              "name": "extra virgin olive oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "red wine vinegar"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "dried oregano"
                    },
                    {
                              "amount": 1,
                              "unit": "l",
                              "name": "vegetable broth"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "fine sea salt"
                    }
          ],
          "instructions": [
                    "Step 1: Rinse the lentils thoroughly in cold water.",
                    "Step 2: In a large pot, heat olive oil over medium heat.",
                    "Step 3: Saut\u00e9 onion and garlic until soft and fragrant.",
                    "Step 4: Stir in the carrots and cook for another 5 minutes.",
                    "Step 5: Add tomato paste, vinegar, oregano, and cook for 2 minutes.",
                    "Step 6: Add lentils, vegetable broth, and salt; bring to a boil.",
                    "Step 7: Reduce heat to a simmer, cover, and cook for 40 minutes or until lentils are tender.",
                    "Step 8: Adjust seasoning and serve hot."
          ],
          "classifications": {
                    "mealType": [
                              "lunch",
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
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
                              "Virgo",
                              "Taurus"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {"calories":240,"proteinG":14,"carbsG":38,"fatG":4,"fiberG":11,"sodiumMg":540,"sugarG":4,"vitamins":["Vitamin B6","Folate","Vitamin C"],"minerals":["Iron","Potassium","Magnesium","Phosphorus"]},
          "alchemicalProperties": {
                    "Spirit": 70,
                    "Essence": 90,
                    "Matter": 130,
                    "Substance": 110
          },
          "thermodynamicProperties": {
                    "heat": 0.03,
                    "entropy": 0.3,
                    "reactivity": 1.0,
                    "gregsEnergy": -0.8,
                    "kalchm": 0.6,
                    "monica": 0.4
          },
          "substitutions": [
                    {
                              "ingredient": "vegetable broth",
                              "substitute": "chicken broth"
                    },
                    {
                              "ingredient": "red wine vinegar",
                              "substitute": "balsamic vinegar"
                    }
          ]
},
        {
          "name": "Authentic Greek Baklava",
          "description": "Baklava is an exquisite pastry layered with nuts and sweetness, a culinary alchemy that offers a symphony of crunchy and tender textures enveloped in an aromatic spice profile.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 60,
                    "baseServingSize": 24,
                    "spiceLevel": "None",
                    "season": [
                              "all"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 500,
                              "unit": "g",
                              "name": "phyllo dough",
                              "notes": "thawed if frozen"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "walnuts",
                              "notes": "chopped"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "pistachios",
                              "notes": "chopped"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "butter",
                              "notes": "melted"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "sugar",
                              "notes": "granulated"
                    },
                    {
                              "amount": 2,
                              "unit": "tsp",
                              "name": "ground cinnamon"
                    },
                    {
                              "amount": 250,
                              "unit": "ml",
                              "name": "honey"
                    },
                    {
                              "amount": 200,
                              "unit": "ml",
                              "name": "water"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "cloves"
                    },
                    {
                              "amount": 1,
                              "unit": "strip",
                              "name": "lemon peel"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat oven to 180\u00b0C (355\u00b0F).",
                    "Step 2: Combine nuts, sugar, and cinnamon in a bowl.",
                    "Step 3: Brush a baking dish with melted butter.",
                    "Step 4: Layer half of the phyllo sheets, brushing each with butter.",
                    "Step 5: Spread nut mixture evenly over phyllo layers.",
                    "Step 6: Layer remaining phyllo sheets, brushing each with butter.",
                    "Step 7: Score the top layers of phyllo to form diamond shapes.",
                    "Step 8: Bake for 60 minutes until golden.",
                    "Step 9: Boil honey, water, cloves, and lemon peel for syrup; remove cloves and peel.",
                    "Step 10: Pour hot syrup over warm baklava and let cool before serving."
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
                    "Water": 0.2,
                    "Earth": 0.4,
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
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {"calories":330,"proteinG":5,"carbsG":36,"fatG":20,"fiberG":2,"sodiumMg":110,"sugarG":22,"vitamins":["Vitamin E"],"minerals":["Magnesium","Phosphorus","Manganese","Copper"]},
          "alchemicalProperties": {
                    "Spirit": 50,
                    "Essence": 80,
                    "Matter": 120,
                    "Substance": 110
          },
          "thermodynamicProperties": {
                    "heat": 0.05,
                    "entropy": 0.4,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.7,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "pistachios",
                              "substitute": "almonds"
                    }
          ]
},
        {
          "name": "Authentic Greek Saganaki",
          "description": "Saganaki, the dramatic pan-fried cheese, is a Greek appetizer that illustrates the transformation of solid into a melty delight under the alchemical influence of heat.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 5,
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
                              "name": "kefalograviera cheese",
                              "notes": "or kasseri"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "all-purpose flour"
                    },
                    {
                              "amount": 3,
                              "unit": "tbsp",
                              "name": "olive oil"
                    },
                    {
                              "amount": 1,
                              "unit": "slice",
                              "name": "lemon",
                              "notes": "for serving"
                    }
          ],
          "instructions": [
                    "Step 1: Cut the cheese into 1 cm thick slices.",
                    "Step 2: Heat olive oil in a frying pan over medium-high heat.",
                    "Step 3: Dredge cheese slices in flour, shaking off excess.",
                    "Step 4: Fry until golden brown on both sides, about 3-4 minutes per side.",
                    "Step 5: Remove from pan, serve immediately with a squeeze of lemon."
          ],
          "classifications": {
                    "mealType": [
                              "appetizer"
                    ],
                    "cookingMethods": [
                              "frying"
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
                              "Venus"
                    ],
                    "signs": [
                              "Aries",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "First Quarter"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 220,
                    "proteinG": 12,
                    "carbsG": 8,
                    "fatG": 16,
                    "fiberG": 0,
                    "sodiumMg": 500,
                    "sugarG": 0,
                    "vitamins": [
                              "Vitamin A",
                              "Calcium"
                    ],
                    "minerals": [
                              "Phosphorus",
                              "Sodium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 45,
                    "Essence": 60,
                    "Matter": 110,
                    "Substance": 85
          },
          "thermodynamicProperties": {
                    "heat": 0.08,
                    "entropy": 0.3,
                    "reactivity": 1.5,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.6,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "kefalograviera cheese",
                              "substitute": "halloumi cheese"
                    }
          ]
},
        {
          "name": "Authentic Greek Stifado",
          "description": "Stifado is a rich, aromatic beef stew slowly crafted with onions and a marriage of spices, illustrating the Greek mastery of melding bold and subtle flavors under a patient heat.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 150,
                    "baseServingSize": 6,
                    "spiceLevel": "Mild",
                    "season": [
                              "autumn",
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "kg",
                              "name": "beef chuck",
                              "notes": "cut into chunks"
                    },
                    {
                              "amount": 500,
                              "unit": "g",
                              "name": "baby onions",
                              "notes": "peeled"
                    },
                    {
                              "amount": 4,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "tomato paste"
                    },
                    {
                              "amount": 200,
                              "unit": "ml",
                              "name": "red wine"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "ground cinnamon"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "bay leaves"
                    },
                    {
                              "amount": 1,
                              "unit": "tbsp",
                              "name": "red wine vinegar"
                    },
                    {
                              "amount": 5,
                              "unit": "tbsp",
                              "name": "olive oil"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "sea salt"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "black pepper"
                    }
          ],
          "instructions": [
                    "Step 1: Heat olive oil in a large pot over medium heat. Brown beef chunks on all sides, then remove and set aside.",
                    "Step 2: Add onions and saut\u00e9 until golden. Add garlic and cook for another minute.",
                    "Step 3: Stir in tomato paste, vinegar, cinnamon, salt, and pepper.",
                    "Step 4: Return beef to the pot, adding wine and bay leaves.",
                    "Step 5: Cover with water, bring to simmer, and reduce heat. Stew gently for 2-2.5 hours until meat is tender.",
                    "Step 6: Adjust seasoning before serving hot."
          ],
          "classifications": {
                    "mealType": [
                              "dinner"
                    ],
                    "cookingMethods": [
                              "simmering",
                              "stewing"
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
                    "calories": 450,
                    "proteinG": 30,
                    "carbsG": 15,
                    "fatG": 30,
                    "fiberG": 3,
                    "sodiumMg": 800,
                    "sugarG": 8,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin B12"
                    ],
                    "minerals": [
                              "Iron",
                              "Potassium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 85,
                    "Essence": 100,
                    "Matter": 160,
                    "Substance": 130
          },
          "thermodynamicProperties": {
                    "heat": 0.06,
                    "entropy": 0.4,
                    "reactivity": 1.8,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.8,
                    "monica": 0.4
          },
          "substitutions": [
                    {
                              "ingredient": "beef chuck",
                              "substitute": "lamb leg"
                    }
          ]
},
        {
          "name": "Authentic Greek Kourabiedes",
          "description": "Kourabiedes are festive shortbread cookies showered with powdered sugar, embodying a harmonious balance of sweetness and almond-infused richness, perfected with a gentle baking warmth.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 20,
                    "cookTimeMinutes": 30,
                    "baseServingSize": 24,
                    "spiceLevel": "None",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 250,
                              "unit": "g",
                              "name": "butter",
                              "notes": "softened"
                    },
                    {
                              "amount": 60,
                              "unit": "g",
                              "name": "caster sugar"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "vanilla extract"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "almonds",
                              "notes": "finely chopped"
                    },
                    {
                              "amount": 300,
                              "unit": "g",
                              "name": "all-purpose flour"
                    },
                    {
                              "amount": 200,
                              "unit": "g",
                              "name": "powdered sugar",
                              "notes": "for dusting"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 180\u00b0C (355\u00b0F).",
                    "Step 2: Cream butter and caster sugar together until light and fluffy.",
                    "Step 3: Stir in vanilla and chopped almonds.",
                    "Step 4: Fold in the flour gradually, mixing until a dough forms.",
                    "Step 5: Shape dough into small balls and flatten slightly.",
                    "Step 6: Place on a lined baking tray and bake for 15-20 minutes until light golden.",
                    "Step 7: Cool briefly, then coat generously with powdered sugar."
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
                    "Earth": 0.6,
                    "Air": 0.1
          },
          "astrologicalAffinities": {
                    "planets": [
                              "Venus",
                              "Moon"
                    ],
                    "signs": [
                              "Pisces",
                              "Taurus"
                    ],
                    "lunarPhases": [
                              "Waning Crescent"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 150,
                    "proteinG": 2,
                    "carbsG": 18,
                    "fatG": 8,
                    "fiberG": 1,
                    "sodiumMg": 50,
                    "sugarG": 8,
                    "vitamins": [
                              "Vitamin E",
                              "Vitamin D"
                    ],
                    "minerals": [
                              "Calcium",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 45,
                    "Essence": 75,
                    "Matter": 130,
                    "Substance": 95
          },
          "thermodynamicProperties": {
                    "heat": 0.04,
                    "entropy": 0.3,
                    "reactivity": 1.2,
                    "gregsEnergy": -0.6,
                    "kalchm": 0.7,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "almonds",
                              "substitute": "walnuts"
                    }
          ]
},
        {
          "name": "Authentic Greek Avgolemono Soup",
          "description": "Avgolemono, a velvety chicken soup enriched with eggs and lemon, demonstrates the Greek culinary craft of transforming simple ingredients into a glossy, warming elixir of nourishment.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 45,
                    "baseServingSize": 6,
                    "spiceLevel": "None",
                    "season": [
                              "winter"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "l",
                              "name": "chicken broth"
                    },
                    {
                              "amount": 150,
                              "unit": "g",
                              "name": "orzo pasta"
                    },
                    {
                              "amount": 3,
                              "unit": "whole",
                              "name": "eggs"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "lemons",
                              "notes": "juiced"
                    },
                    {
                              "amount": 250,
                              "unit": "g",
                              "name": "cooked chicken",
                              "notes": "shredded"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "sea salt"
                    },
                    {
                              "amount": 1,
                              "unit": "pinch",
                              "name": "black pepper"
                    }
          ],
          "instructions": [
                    "Step 1: Bring the chicken broth to boil and add orzo; cook until al dente.",
                    "Step 2: In a bowl, beat the eggs and add lemon juice gradually while whisking.",
                    "Step 3: Temper the egg mixture by adding a ladle of hot broth slowly while stirring.",
                    "Step 4: Pour the tempered eggs into the pot and stir to thicken without boiling.",
                    "Step 5: Add shredded chicken, salt, and pepper; simmer gently for 10 minutes.",
                    "Step 6: Serve hot, garnished with lemon slices if desired."
          ],
          "classifications": {
                    "mealType": [
                              "lunch",
                              "dinner"
                    ],
                    "cookingMethods": [
                              "boiling",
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
                              "Mercury",
                              "Jupiter"
                    ],
                    "signs": [
                              "Gemini",
                              "Sagittarius"
                    ],
                    "lunarPhases": [
                              "Full Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 200,
                    "proteinG": 18,
                    "carbsG": 20,
                    "fatG": 7,
                    "fiberG": 1,
                    "sodiumMg": 700,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin C",
                              "Vitamin B6"
                    ],
                    "minerals": [
                              "Iron",
                              "Phosphorus"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 65,
                    "Essence": 85,
                    "Matter": 125,
                    "Substance": 105
          },
          "thermodynamicProperties": {
                    "heat": 0.03,
                    "entropy": 0.35,
                    "reactivity": 0.9,
                    "gregsEnergy": -0.7,
                    "kalchm": 0.6,
                    "monica": 0.4
          },
          "substitutions": [
                    {
                              "ingredient": "orzo pasta",
                              "substitute": "rice"
                    }
          ]
},
        {
          "name": "Authentic Greek Bakaliaros Skordalia",
          "description": "This dish pairs crispy fried salted cod with a pungent garlic dip, a classic Greek juxtaposition of texture and flavor that represents a balance in gustatory alchemy.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 30,
                    "cookTimeMinutes": 20,
                    "baseServingSize": 4,
                    "spiceLevel": "None",
                    "season": [
                              "spring"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 500,
                              "unit": "g",
                              "name": "salt cod",
                              "notes": "soaked overnight"
                    },
                    {
                              "amount": 150,
                              "unit": "g",
                              "name": "all-purpose flour"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "eggs",
                              "notes": "beaten"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "olive oil",
                              "notes": "for frying"
                    },
                    {
                              "amount": 3,
                              "unit": "cloves",
                              "name": "garlic",
                              "notes": "minced"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "extra virgin olive oil"
                    },
                    {
                              "amount": 100,
                              "unit": "ml",
                              "name": "whole milk"
                    },
                    {
                              "amount": 3,
                              "unit": "slices",
                              "name": "stale bread",
                              "notes": "soaked in water and squeezed dry"
                    },
                    {
                              "amount": 2,
                              "unit": "tbsp",
                              "name": "red wine vinegar"
                    }
          ],
          "instructions": [
                    "Step 1: Pat cod dry, dredge in flour, then dip in beaten eggs.",
                    "Step 2: Heat olive oil in a pan and fry cod pieces until golden brown on both sides.",
                    "Step 3: To make Skordalia, blend garlic with bread, slowly adding olive oil, milk, and vinegar until smooth.",
                    "Step 4: Serve fried cod with Skordalia on the side."
          ],
          "classifications": {
                    "mealType": [
                              "dinner",
                              "appetizer"
                    ],
                    "cookingMethods": [
                              "frying",
                              "blending"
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
                              "Neptune",
                              "Mars"
                    ],
                    "signs": [
                              "Pisces",
                              "Scorpio"
                    ],
                    "lunarPhases": [
                              "New Moon"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 350,
                    "proteinG": 25,
                    "carbsG": 28,
                    "fatG": 16,
                    "fiberG": 2,
                    "sodiumMg": 900,
                    "sugarG": 1,
                    "vitamins": [
                              "Vitamin D",
                              "Vitamin C"
                    ],
                    "minerals": [
                              "Calcium",
                              "Magnesium"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 60,
                    "Essence": 90,
                    "Matter": 140,
                    "Substance": 110
          },
          "thermodynamicProperties": {
                    "heat": 0.07,
                    "entropy": 0.3,
                    "reactivity": 1.4,
                    "gregsEnergy": -0.5,
                    "kalchm": 0.75,
                    "monica": 0.55
          },
          "substitutions": [
                    {
                              "ingredient": "salt cod",
                              "substitute": "fresh cod"
                    },
                    {
                              "ingredient": "red wine vinegar",
                              "substitute": "apple cider vinegar"
                    }
          ]
},
        {
          "name": "Authentic Greek Galatopita",
          "description": "Galatopita is a rustic milk pie, a comforting custard creation that highlights the transformative processes of gentle heat melding dairy and grains into a velvety confection.",
          "details": {
                    "cuisine": "Greek",
                    "prepTimeMinutes": 15,
                    "cookTimeMinutes": 50,
                    "baseServingSize": 8,
                    "spiceLevel": "None",
                    "season": [
                              "spring",
                              "summer"
                    ]
          },
          "ingredients": [
                    {
                              "amount": 1,
                              "unit": "l",
                              "name": "whole milk"
                    },
                    {
                              "amount": 100,
                              "unit": "g",
                              "name": "fine semolina"
                    },
                    {
                              "amount": 150,
                              "unit": "g",
                              "name": "sugar"
                    },
                    {
                              "amount": 2,
                              "unit": "whole",
                              "name": "eggs",
                              "notes": "lightly beaten"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "vanilla extract"
                    },
                    {
                              "amount": 50,
                              "unit": "g",
                              "name": "butter",
                              "notes": "melted"
                    },
                    {
                              "amount": 1,
                              "unit": "tsp",
                              "name": "ground cinnamon",
                              "notes": "for dusting"
                    }
          ],
          "instructions": [
                    "Step 1: Preheat the oven to 180\u00b0C (355\u00b0F).",
                    "Step 2: In a pot, heat milk and sugar until steaming.",
                    "Step 3: Gradually whisk in semolina; keep stirring until thickened.",
                    "Step 4: Remove from heat, stir in vanilla and eggs.",
                    "Step 5: Pour the mixture into a greased baking dish.",
                    "Step 6: Bake for 40 minutes until set and golden.",
                    "Step 7: Allow to cool slightly; dust with cinnamon before serving."
          ],
          "classifications": {
                    "mealType": [
                              "dessert"
                    ],
                    "cookingMethods": [
                              "baking",
                              "stove"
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
                              "Venus"
                    ],
                    "signs": [
                              "Cancer",
                              "Libra"
                    ],
                    "lunarPhases": [
                              "Waxing Gibbous"
                    ]
          },
          "nutritionPerServing": {
                    "calories": 220,
                    "proteinG": 6,
                    "carbsG": 36,
                    "fatG": 7,
                    "fiberG": 1,
                    "sodiumMg": 60,
                    "sugarG": 22,
                    "vitamins": [
                              "Vitamin A",
                              "Vitamin B2"
                    ],
                    "minerals": [
                              "Calcium",
                              "Phosphorus"
                    ]
          },
          "alchemicalProperties": {
                    "Spirit": 65,
                    "Essence": 75,
                    "Matter": 120,
                    "Substance": 95
          },
          "thermodynamicProperties": {
                    "heat": 0.02,
                    "entropy": 0.4,
                    "reactivity": 0.9,
                    "gregsEnergy": -0.8,
                    "kalchm": 0.6,
                    "monica": 0.5
          },
          "substitutions": [
                    {
                              "ingredient": "whole milk",
                              "substitute": "evaporated milk"
                    }
          ]
},
        {
          "name": "Authentic Moussaka",
          "description": "The iconic Greek casserole consisting of layered roasted eggplant, a rich spiced meat sauce, and a thick, golden béchamel topping.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 3,
              "unit": "large",
              "name": "eggplants",
              "notes": "Sliced into rounds"
            },
            {
              "amount": 500,
              "unit": "g",
              "name": "ground beef or lamb",
              "notes": "For the meat sauce"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "onion",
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
              "unit": "can (14oz)",
              "name": "crushed tomatoes",
              "notes": "For the sauce"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cinnamon",
              "notes": "Ground, essential for flavor"
            },
            {
              "amount": 3,
              "unit": "cups",
              "name": "milk",
              "notes": "For the béchamel"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "butter",
              "notes": "For the béchamel"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "flour",
              "notes": "For the béchamel"
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "egg yolks",
              "notes": "For enriching the béchamel"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "kefalotyri or parmesan cheese",
              "notes": "Grated"
            }
          ],
          "instructions": [
            "Step 1: Salt the eggplant slices and let sit for 30 mins. Rinse, dry, and roast or pan-fry until golden.",
            "Step 2: Brown the meat with onions and garlic. Add tomatoes, cinnamon, salt, and pepper. Simmer for 30 minutes until thick.",
            "Step 3: Melt butter in a saucepan, whisk in flour for 1 minute. Gradually add milk, whisking until thickened into a béchamel. Off heat, temper in egg yolks and half the cheese.",
            "Step 4: Layer the bottom of a 9x13 baking dish with the roasted eggplant slices.",
            "Step 5: Spread the meat sauce evenly over the eggplant. Top with the béchamel sauce.",
            "Step 6: Sprinkle with remaining cheese. Bake at 375°F (190°C) for 45 minutes until golden brown."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "casserole"
            ],
            "cookingMethods": [
              "layering",
              "baking"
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
            "calories": 550,
            "proteinG": 28,
            "carbsG": 35,
            "fatG": 36,
            "fiberG": 8,
            "sodiumMg": 650,
            "sugarG": 12,
            "vitamins": [
              "Vitamin A",
              "Calcium"
            ],
            "minerals": [
              "Iron",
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
            "entropy": 0.25,
            "reactivity": 1.3,
            "gregsEnergy": -0.4,
            "kalchm": 0.02,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Chicken Souvlaki",
          "description": "Classic Greek street food of tender, lemon-oregano marinated chicken chunks skewered and grilled over an open flame.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 15,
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
              "name": "chicken breast or thighs",
              "notes": "Cut into 1-inch cubes"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "olive oil",
              "notes": "Extra virgin"
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "lemon juice",
              "notes": "Freshly squeezed"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dried oregano",
              "notes": "Greek oregano preferred"
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced"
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
              "notes": "Freshly ground"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "pita breads",
              "notes": "For serving"
            }
          ],
          "instructions": [
            "Step 1: Whisk together the olive oil, lemon juice, oregano, garlic, salt, and pepper in a large bowl.",
            "Step 2: Add the chicken cubes and toss to coat completely. Marinate in the refrigerator for 1-2 hours.",
            "Step 3: Thread the marinated chicken tightly onto wooden or metal skewers.",
            "Step 4: Preheat a grill or grill pan over medium-high heat.",
            "Step 5: Grill the skewers for 10-12 minutes, turning occasionally, until charred and cooked through.",
            "Step 6: Serve hot inside warm pita bread with tzatziki, tomatoes, and onions."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food"
            ],
            "cookingMethods": [
              "grilling",
              "skewering"
            ]
          },
          "elementalProperties": {
            "Fire": 0.5,
            "Water": 0.1,
            "Earth": 0.2,
            "Air": 0.2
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
            "calories": 420,
            "proteinG": 35,
            "carbsG": 22,
            "fatG": 20,
            "fiberG": 2,
            "sodiumMg": 650,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C",
              "Niacin"
            ],
            "minerals": [
              "Iron",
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
            "heat": 0.07,
            "entropy": 0.35,
            "reactivity": 1.8,
            "gregsEnergy": -0.4,
            "kalchm": 0.03,
            "monica": 0.6
          },
          "substitutions": []
        },
        {
          "name": "Authentic Spanakopita",
          "description": "A savory Greek pastry made of impossibly flaky phyllo dough encasing a rich, herbaceous filling of spinach, feta cheese, and dill.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 45,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "spring",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "fresh spinach",
              "notes": "Washed and roughly chopped"
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "scallions",
              "notes": "Finely chopped"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh dill",
              "notes": "Chopped"
            },
            {
              "amount": 200,
              "unit": "g",
              "name": "feta cheese",
              "notes": "Crumbled"
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten"
            },
            {
              "amount": 1,
              "unit": "pack",
              "name": "phyllo dough",
              "notes": "Thawed"
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "olive oil or melted butter",
              "notes": "For brushing"
            }
          ],
          "instructions": [
            "Step 1: Sauté the scallions and spinach until wilted. Drain excess liquid thoroughly by squeezing in a towel.",
            "Step 2: In a large bowl, combine the dry spinach mixture with the feta, dill, and eggs. Mix well.",
            "Step 3: Brush a 9x13 baking dish with oil. Layer half of the phyllo sheets in the bottom, brushing each individual sheet with oil.",
            "Step 4: Spread the spinach filling evenly over the phyllo base.",
            "Step 5: Top with the remaining phyllo sheets, again brushing each layer with oil.",
            "Step 6: Score the top layers into squares and bake at 350°F (175°C) for 45 minutes until golden and crisp."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "appetizer",
              "vegetarian"
            ],
            "cookingMethods": [
              "baking",
              "layering"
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
              "Venus",
              "Moon"
            ],
            "signs": [
              "Taurus",
              "Virgo"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {"calories":340,"proteinG":13,"carbsG":24,"fatG":22,"fiberG":3,"sodiumMg":590,"sugarG":2,"vitamins":["Vitamin A","Vitamin K","Vitamin C","Folate"],"minerals":["Calcium","Iron","Magnesium"]},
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
            "kalchm": 0.02,
            "monica": 0.4
          },
          "substitutions": []
        },
        {
          "name": "Authentic Tzatziki",
          "description": "The classic, refreshing Greek yogurt dip made with grated cucumber, garlic, and fresh herbs.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 0,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "summer",
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "cups",
              "name": "Greek yogurt",
              "notes": "Full fat"
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "cucumber",
              "notes": "Grated"
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "Extra virgin"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "white vinegar or lemon juice",
              "notes": "For acidity"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "fresh dill",
              "notes": "Finely chopped"
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "salt",
              "notes": "To taste"
            }
          ],
          "instructions": [
            "Step 1: Grate the cucumber and place it in a fine-mesh sieve. Salt lightly and let drain for 15 minutes.",
            "Step 2: Squeeze the grated cucumber vigorously to remove as much water as possible.",
            "Step 3: In a medium bowl, combine the strained cucumber with the Greek yogurt, minced garlic, olive oil, vinegar, and dill.",
            "Step 4: Stir until completely mixed.",
            "Step 5: Cover and refrigerate for at least 1 hour to allow the garlic flavor to mellow and permeate the yogurt.",
            "Step 6: Serve chilled as a dip with pita or as a sauce for grilled meats."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "sauce",
              "vegetarian"
            ],
            "cookingMethods": [
              "mixing"
            ]
          },
          "elementalProperties": {
            "Fire": 0,
            "Water": 0.6,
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
              "Taurus"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 90,
            "proteinG": 6,
            "carbsG": 5,
            "fatG": 6,
            "fiberG": 1,
            "sodiumMg": 200,
            "sugarG": 3,
            "vitamins": [
              "Calcium",
              "Vitamin C"
            ],
            "minerals": [
              "Potassium"
            ]
          },
          "alchemicalProperties": {
            "Spirit": 2,
            "Essence": 6,
            "Matter": 4,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.01,
            "entropy": 0.15,
            "reactivity": 1,
            "gregsEnergy": -0.2,
            "kalchm": 0.01,
            "monica": 0.1
          },
          "substitutions": []
        },
        {
          "name": "Authentic Gyro (Pork or Chicken)",
          "description": "Iconic Greek sandwich featuring thinly sliced, heavily seasoned meat roasted on a vertical spit, served in a warm pita.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "Mild",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 800,
              "unit": "g",
              "name": "pork shoulder or chicken thighs",
              "notes": "Thinly sliced"
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced"
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dried oregano",
              "notes": "Crushed"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "paprika",
              "notes": "For color"
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "cumin",
              "notes": "Ground"
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "For marinating"
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "lemon juice",
              "notes": "For marinating"
            },
            {
              "amount": 4,
              "unit": "whole",
              "name": "pita breads",
              "notes": "For wrapping"
            }
          ],
          "instructions": [
            "Step 1: In a large bowl, whisk the garlic, oregano, paprika, cumin, olive oil, lemon juice, salt, and pepper.",
            "Step 2: Add the thinly sliced meat and toss well. Marinate for at least 2 hours.",
            "Step 3: Preheat oven to 400°F (200°C) or heat a heavy skillet.",
            "Step 4: If using an oven, thread meat tightly onto skewers and roast until edges are crispy. If using a skillet, sear the meat over high heat until browned and cooked through.",
            "Step 5: Warm the pita breads on a dry pan.",
            "Step 6: Assemble the gyro by placing the hot meat on the pita, topping with tzatziki, tomatoes, red onion, and a few French fries."
          ],
          "classifications": {
            "mealType": [
              "lunch",
              "dinner",
              "street food"
            ],
            "cookingMethods": [
              "roasting",
              "searing"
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
            "calories": 650,
            "proteinG": 40,
            "carbsG": 45,
            "fatG": 32,
            "fiberG": 4,
            "sodiumMg": 850,
            "sugarG": 4,
            "vitamins": [
              "Vitamin C",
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
            "Matter": 6,
            "Substance": 5
          },
          "thermodynamicProperties": {
            "heat": 0.06,
            "entropy": 0.35,
            "reactivity": 1.7,
            "gregsEnergy": -0.4,
            "kalchm": 0.03,
            "monica": 0.5
          },
          "substitutions": []
        },
        {
          "name": "Authentic Greek Moussaka",
          "description": "A structurally complex casserole relying on precise layering and moisture control.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 3,
              "unit": "large",
              "name": "eggplants",
              "notes": "Salted and dried."
            }
          ],
          "instructions": [
            "Step 1: Fry vegetables.",
            "Step 2: Make meat sauce.",
            "Step 3: Make béchamel.",
            "Step 4: Layer and bake.",
            "Step 5: Rest before cutting."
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
            "Water": 0.2,
            "Earth": 0.45,
            "Air": 0.15
          },
          "astrologicalAffinities": {
            "planets": [
              "Jupiter"
            ],
            "signs": [
              "Taurus"
            ],
            "lunarPhases": [
              "Full Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 650,
            "proteinG": 32,
            "carbsG": 35,
            "fatG": 42,
            "fiberG": 6,
              "sodiumMg": 269,
              "sugarG": 10,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.1,"Essence":0.45,"Matter":0.55,"Substance":0.4},
          thermodynamicProperties: {"heat":0.0103,"entropy":0.0854,"reactivity":0.475,"gregsEnergy":-0.0302,"kalchm":1.1115,"monica":0.4376},
          "substitutions": []
        },
        {
          "name": "Authentic Spanakopita",
          "description": "An ancient, herbaceous pie balancing wild greens and feta.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "spring"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "spinach",
              "notes": "Massaged to remove water."
            }
          ],
          "instructions": [
            "Step 1: Massage spinach.",
            "Step 2: Mix filling.",
            "Step 3: Layer phyllo with butter/oil.",
            "Step 4: Bake until crispy."
          ],
          "classifications": {
            "mealType": [
              "lunch"
            ],
            "cookingMethods": [
              "baking"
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
              "Venus"
            ],
            "signs": [
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 14,
            "carbsG": 28,
            "fatG": 26,
            "fiberG": 4,
              "sodiumMg": 363,
              "sugarG": 13,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.35,"Essence":0.35,"Matter":0.35,"Substance":0.35},
          thermodynamicProperties: {"heat":0.0475,"entropy":0.2224,"reactivity":1.0408,"gregsEnergy":-0.184,"kalchm":1.0,"monica":0.4376},
          "substitutions": []
        },
        {
          "name": "Authentic Greek Pastitsio",
          "description": "The majestic cousin of Moussaka. A highly architectural baked pasta dish featuring three distinct layers: a thick base of tubular pasta bound with egg and cheese, a fiercely spiced, cinnamon-heavy meat ragù, and a towering, cloud-like crown of nutmeg-scented béchamel sauce.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 45,
            "cookTimeMinutes": 60,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "Pastitsio pasta (Misko No. 2) or Ziti",
              "notes": "Long, thick, tubular pasta. Do not use penne if you want the authentic structural cut."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten. Used to bind the pasta layer."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "Kefalotyri or Parmesan cheese",
              "notes": "Grated. Divided across all layers."
            },
            {
              "amount": 750,
              "unit": "g",
              "name": "ground beef or lamb",
              "notes": "For the meat sauce."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Finely diced."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "dry red wine",
              "notes": "For deglazing."
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "crushed tomatoes",
              "notes": "For the sauce."
            },
            {
              "amount": 1,
              "unit": "stick",
              "name": "cinnamon",
              "notes": "Essential."
            },
            {
              "amount": 0.25,
              "unit": "tsp",
              "name": "ground cloves",
              "notes": "Essential aromatic warmth."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "For the béchamel."
            },
            {
              "amount": 100,
              "unit": "g",
              "name": "all-purpose flour",
              "notes": "For the béchamel."
            },
            {
              "amount": 1,
              "unit": "liter",
              "name": "whole milk",
              "notes": "Warm, for the béchamel."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "egg yolks",
              "notes": "To enrich the béchamel."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "freshly grated nutmeg",
              "notes": "For the béchamel."
            }
          ],
          "instructions": [
            "Step 1: The Meat Sauce. Brown the meat, onions, and garlic in olive oil. Deglaze with red wine. Add tomatoes, cinnamon stick, cloves, salt, and pepper. Simmer for 45 minutes until very thick and dry. Remove cinnamon stick.",
            "Step 2: The Pasta. Boil the pasta in salted water until just al dente. Drain well. Return to the pot and quickly toss with 2 lightly beaten eggs, 1/3 cup of the grated cheese, and a knob of butter. This binds the base layer so it slices cleanly.",
            "Step 3: The Béchamel. Melt butter, whisk in flour, cook 2 mins. Slowly whisk in warm milk until thick. Remove from heat. Whisk in nutmeg, salt, 1/3 cup cheese, and rapidly whisk in the 2 egg yolks.",
            "Step 4: Assemble Layer 1. Preheat oven to 350°F (175°C). Butter a deep 9x13-inch baking dish. Lay the dressed pasta in the bottom, arranging the tubes so they all point in the same direction (for aesthetic slicing).",
            "Step 5: Assemble Layer 2. Spread the thick meat sauce evenly over the pasta.",
            "Step 6: Assemble Layer 3. Pour the thick béchamel over the meat, spreading it to the edges. Sprinkle the remaining 1/3 cup of cheese over the top.",
            "Step 7: Bake. Bake for 45-60 minutes until the top is puffed and deeply golden brown.",
            "Step 8: Rest. Crucial step. The Pastitsio MUST rest at room temperature for at least 45 minutes before slicing, or the layers will slide apart."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "casserole"
            ],
            "cookingMethods": [
              "simmering",
              "boiling",
              "whisking",
              "baking"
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
            "calories": 720,
            "proteinG": 38,
            "carbsG": 58,
            "fatG": 36,
            "fiberG": 4,
            "sodiumMg": 820,
            "sugarG": 9,
            "vitamins": [
              "Vitamin A",
              "Riboflavin"
            ],
            "minerals": [
              "Calcium",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":4.97,"Essence":5.86,"Matter":5.98,"Substance":5.55},
          thermodynamicProperties: {"heat":0.0748,"entropy":0.3562,"reactivity":2.1755,"gregsEnergy":-0.7001,"kalchm":0.1532,"monica":0.8376},
          "substitutions": [
            {
              "originalIngredient": "ground beef",
              "substituteOptions": [
                "lentil and walnut ragù (vegetarian)"
              ]
            },
            {
              "originalIngredient": "Kefalotyri cheese",
              "substituteOptions": [
                "Parmigiano-Reggiano",
                "Pecorino Romano"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Dolmades",
          "description": "An ancient Mediterranean art form of encasing a heavily herbed, pine-nut and currant-studded rice filling within slightly bitter, brined grape leaves. The bundles are then tightly packed and steamed in an olive oil and lemon emulsion, creating tender, self-contained flavor capsules.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 60,
            "cookTimeMinutes": 45,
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
              "unit": "jar (about 60 leaves)",
              "name": "grape leaves in brine",
              "notes": "Carefully unrolled, rinsed, and stems snipped off."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "short-grain rice (e.g., Arborio or Carolina)",
              "notes": "Rinsed well."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "Divided; half for the filling, half for the cooking liquid."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Finely minced."
            },
            {
              "amount": 1,
              "unit": "bunch",
              "name": "fresh dill",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.5,
              "unit": "bunch",
              "name": "fresh mint",
              "notes": "Finely chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "pine nuts",
              "notes": "Lightly toasted."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "dried currants",
              "notes": "For a subtle sweetness."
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
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh lemon juice",
              "notes": "Crucial for the cooking broth."
            },
            {
              "amount": 1.5,
              "unit": "cups",
              "name": "hot water or vegetable broth",
              "notes": "For steaming."
            }
          ],
          "instructions": [
            "Step 1: Prep the leaves. Bring a large pot of water to a boil. Blanch the rinsed grape leaves in batches for 2 minutes to soften them further. Drain and set aside.",
            "Step 2: The Filling. In a skillet, heat 1/4 cup of olive oil. Sauté the minced onions until soft. Remove from heat. Stir in the raw rinsed rice, dill, mint, pine nuts, currants, salt, and pepper. Mix thoroughly.",
            "Step 3: Rolling. Lay a grape leaf flat on a cutting board, shiny side down, vein side up. Place 1 heaping teaspoon of the rice mixture near the stem end. Fold the bottom two lobes up over the filling. Fold the sides inward tightly. Roll tightly toward the tip of the leaf, like a small cigar. Repeat until filling is gone.",
            "Step 4: The Base. Line the bottom of a wide, heavy pot or Dutch oven with any torn or unused grape leaves. This prevents the dolmades from burning.",
            "Step 5: Pack the pot. Arrange the rolled dolmades seam-side down in the pot, packing them very tightly together in concentric circles. Create a second layer if necessary.",
            "Step 6: The Emulsion. Pour the remaining 1/4 cup olive oil, the lemon juice, and the hot water over the dolmades. The liquid should just barely cover the top layer.",
            "Step 7: The Weight. Place an inverted, heat-proof dinner plate directly on top of the dolmades to weigh them down and prevent them from unrolling during cooking.",
            "Step 8: Cook. Bring the liquid to a gentle simmer over medium heat. Reduce heat to low, cover the pot, and simmer for 40-45 minutes until the rice is completely tender and has absorbed the liquid.",
            "Step 9: Cool. Remove from heat and let them cool completely in the pot. Dolmades are traditionally served at room temperature or chilled."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "meze",
              "vegan"
            ],
            "cookingMethods": [
              "blanching",
              "rolling",
              "steaming"
            ]
          },
          "elementalProperties": {
            "Fire": 0.1,
            "Water": 0.3,
            "Earth": 0.4,
            "Air": 0.2
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth",
              "Venus"
            ],
            "signs": [
              "Virgo",
              "Taurus"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 280,
            "proteinG": 4,
            "carbsG": 32,
            "fatG": 16,
            "fiberG": 5,
            "sodiumMg": 580,
            "sugarG": 6,
            "vitamins": [
              "Vitamin A",
              "Vitamin C",
              "Folate"
            ],
            "minerals": [
              "Manganese",
              "Iron"
            ]
          },

          alchemicalProperties: {"Spirit":3.73,"Essence":4.95,"Matter":4.97,"Substance":4.56},
          thermodynamicProperties: {"heat":0.0589,"entropy":0.3082,"reactivity":2.0581,"gregsEnergy":-0.5754,"kalchm":0.1273,"monica":0.3156},
          "substitutions": [
            {
              "originalIngredient": "grape leaves",
              "substituteOptions": [
                "blanched cabbage leaves",
                "Swiss chard leaves"
              ]
            },
            {
              "originalIngredient": "pine nuts and currants",
              "substituteOptions": [
                "ground lamb or beef (for a meat version, omit currants)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Galaktoboureko",
          "description": "A masterpiece of Hellenic pastry alchemy.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 30,
            "cookTimeMinutes": 50,
            "baseServingSize": 12,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "package",
              "name": "phyllo dough",
              "notes": "Thawed."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "fine semolina flour",
              "notes": "For custard base."
            }
          ],
          "instructions": [
            "Step 1: Prepare and cool syrup.",
            "Step 2: Make semolina custard.",
            "Step 3: Layer phyllo.",
            "Step 4: Bake.",
            "Step 5: Pour cold syrup over hot pastry."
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
            "Fire": 0.25,
            "Water": 0.3,
            "Earth": 0.3,
            "Air": 0.15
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
            "calories": 480,
            "proteinG": 9,
            "carbsG": 65,
            "fatG": 22,
            "fiberG": 1,
              "sodiumMg": 111,
              "sugarG": 24,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.7,"Essence":0.7,"Matter":0.7,"Substance":0.7},
          thermodynamicProperties: {"heat":0.068,"entropy":0.2662,"reactivity":1.645,"gregsEnergy":-0.37,"kalchm":1.0,"monica":0.4376},
          "substitutions": []
        },
        {
          "name": "Authentic Fasolada",
          "description": "Considered the national dish of Greece.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 120,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "white beans",
              "notes": "Soaked."
            }
          ],
          "instructions": [
            "Step 1: Boil beans.",
            "Step 2: Simmer with vegetables.",
            "Step 3: Emulsify with olive oil at the end."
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
            "Water": 0.4,
            "Earth": 0.45,
            "Air": 0.05
          },
          "astrologicalAffinities": {
            "planets": [
              "Earth"
            ],
            "signs": [
              "Taurus"
            ],
            "lunarPhases": [
              "Waning Crescent"
            ]
          },
          "nutritionPerServing": {
            "calories": 410,
            "proteinG": 14,
            "carbsG": 45,
            "fatG": 20,
            "fiberG": 12,
              "sodiumMg": 391,
              "sugarG": 8,
              "vitamins": ["Vitamin C","Vitamin A"],
              "minerals": ["Iron","Calcium"]
        },

          alchemicalProperties: {"Spirit":0.3,"Essence":0.31,"Matter":0.22,"Substance":0.17},
          thermodynamicProperties: {"heat":0.0391,"entropy":0.069,"reactivity":0.8632,"gregsEnergy":-0.0205,"kalchm":0.914,"monica":-0.0188},
          "substitutions": []
        },
        {
          "name": "Authentic Greek Youvetsi",
          "description": "A profound, slow-baked, one-pot Sunday staple. It involves braising bone-in meat (usually beef or lamb) in a spiced tomato sauce until meltingly tender, then adding kritharaki (orzo) directly into the boiling meat juices in the oven. The pasta absorbs all the fat and liquid, swelling into a dense, savory, almost risotto-like mass.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 20,
            "cookTimeMinutes": 150,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "kg",
              "name": "beef chuck or lamb shoulder",
              "notes": "Cut into large 2-inch chunks, bone-in preferred for depth of flavor."
            },
            {
              "amount": 0.33,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "For searing the meat and sautéing aromatics."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "yellow onion",
              "notes": "Finely chopped."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "dry red wine",
              "notes": "For deglazing."
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "crushed tomatoes",
              "notes": "Fresh or canned."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "tomato paste",
              "notes": "For concentrated flavor."
            },
            {
              "amount": 1,
              "unit": "stick",
              "name": "cinnamon",
              "notes": "The defining aromatic profile of the dish."
            },
            {
              "amount": 3,
              "unit": "whole",
              "name": "allspice berries",
              "notes": "Or 1/4 tsp ground allspice."
            },
            {
              "amount": 4,
              "unit": "cups",
              "name": "beef or vegetable broth",
              "notes": "Kept hot. Needed to cook the pasta."
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "kritharaki (Greek orzo pasta)",
              "notes": "Toasted briefly in butter or oil before baking."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "Kefalotyri or Mizithra cheese",
              "notes": "Hard, salty sheep's milk cheese, grated heavily over the top."
            }
          ],
          "instructions": [
            "Step 1: Sear the meat. In a heavy oven-safe pot or Dutch oven, heat the olive oil over high heat. Brown the meat chunks aggressively on all sides. Remove meat and set aside.",
            "Step 2: Sauté Aromatics. Reduce heat to medium. Add the chopped onions to the fat and sauté until soft (5 mins). Add the garlic and tomato paste, cooking for 1 minute until the paste darkens.",
            "Step 3: Deglaze. Pour in the red wine and scrape up all the browned bits from the bottom. Let the alcohol boil off.",
            "Step 4: The Braise. Return the meat to the pot. Add the crushed tomatoes, cinnamon stick, allspice, salt, pepper, and 1 cup of the broth. Bring to a boil, cover, and reduce heat to low. Simmer on the stove for 1.5 to 2 hours until the meat is very tender.",
            "Step 5: Toast the pasta (Optional but recommended). In a separate dry skillet, toast the dry orzo for 2-3 minutes until slightly golden. This prevents it from turning to mush when baked.",
            "Step 6: Assemble for baking. Preheat oven to 375°F (190°C). Remove the pot from the stove. Pour the remaining 3 cups of hot broth into the pot with the meat. Stir in the toasted orzo.",
            "Step 7: The Bake. Place the uncovered pot into the oven. Bake for 25-30 minutes. Stir it gently exactly once halfway through to prevent the pasta from sticking to the bottom. It is done when the orzo is tender and has absorbed most of the liquid (it should still be slightly saucy, not completely dry).",
            "Step 8: The Finish. Remove from the oven and immediately cover it with a towel for 10 minutes. The pasta will continue to absorb liquid. Serve hot, buried under a mountain of grated Kefalotyri cheese."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "casserole"
            ],
            "cookingMethods": [
              "searing",
              "braising",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.25,
            "Earth": 0.45,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Jupiter",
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
            "calories": 680,
            "proteinG": 42,
            "carbsG": 55,
            "fatG": 32,
            "fiberG": 5,
            "sodiumMg": 950,
            "sugarG": 8,
            "vitamins": [
              "Vitamin A",
              "Vitamin B12"
            ],
            "minerals": [
              "Iron",
              "Zinc",
              "Calcium"
            ]
          },

          alchemicalProperties: {"Spirit":4.15,"Essence":5.51,"Matter":6.17,"Substance":5.53},
          thermodynamicProperties: {"heat":0.0532,"entropy":0.3122,"reactivity":1.7861,"gregsEnergy":-0.5045,"kalchm":0.0046,"monica":0.9218},
          "substitutions": [
            {
              "originalIngredient": "beef chuck",
              "substituteOptions": [
                "lamb shoulder",
                "whole chicken legs (requires less braising time)"
              ]
            },
            {
              "originalIngredient": "Kefalotyri cheese",
              "substituteOptions": [
                "Pecorino Romano",
                "Parmigiano-Reggiano"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Revithia (Chickpea Stew)",
          "description": "A humble, slow-cooked agrarian stew primarily consumed on the island of Sifnos. It relies on the prolonged baking of soaked chickpeas in a clay pot (skepastaria) with massive quantities of onions and olive oil, resulting in a sweet, starchy, golden emulsion.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 720,
            "cookTimeMinutes": 240,
            "baseServingSize": 6,
            "spiceLevel": "None",
            "season": [
              "winter"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "dried chickpeas",
              "notes": "Must be dried. Soaked overnight with baking soda."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "baking soda",
              "notes": "Added to the soaking water to soften the skins."
            },
            {
              "amount": 4,
              "unit": "large",
              "name": "yellow onions",
              "notes": "Finely chopped. The volume of onions creates the sweet, thick base."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "High quality. Do not reduce the amount; it emulsifies the stew."
            },
            {
              "amount": 2,
              "unit": "whole",
              "name": "bay leaves",
              "notes": "Dried."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh lemon juice",
              "notes": "Stirred in at the very end to cut the richness."
            }
          ],
          "instructions": [
            "Step 1: The Soak. Place the chickpeas in a large bowl. Dissolve the baking soda in cold water and cover the chickpeas by 3 inches. Soak for 12-24 hours. Drain and rub the chickpeas vigorously in a towel to remove as many loose skins as possible. Rinse thoroughly.",
            "Step 2: Preheat oven. Preheat oven to 300°F (150°C). Use a heavy Dutch oven or a traditional clay pot with a lid.",
            "Step 3: Assemble. Place the drained chickpeas, chopped onions, bay leaves, salt, and pepper into the pot.",
            "Step 4: The Liquids. Pour the olive oil over the chickpeas. Add enough cold water to just cover the chickpeas by about 1 inch.",
            "Step 5: Seal the pot. Cover the pot tightly with the lid. Traditionally, a flour-water paste is used to seal the lid to the pot to prevent any steam from escaping.",
            "Step 6: The Long Bake. Bake undisturbed for 4 to 5 hours. Check once at the 3-hour mark to ensure they haven't dried out (add boiling water if necessary).",
            "Step 7: The Finish. The stew is done when the chickpeas melt on your tongue and the liquid has reduced to a thick, golden, oily gravy. Remove from the oven.",
            "Step 8: Emulsify. Stir vigorously with a wooden spoon for 1 minute; this mashes some of the chickpeas and emulsifies the oil with the starches.",
            "Step 9: Add the lemon juice off the heat. Serve hot with rustic bread and olives."
          ],
          "classifications": {
            "mealType": [
              "soup",
              "stew",
              "vegan",
              "dinner"
            ],
            "cookingMethods": [
              "soaking",
              "baking",
              "emulsifying"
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
              "Earth",
              "Saturn"
            ],
            "signs": [
              "Capricorn",
              "Taurus"
            ],
            "lunarPhases": [
              "New Moon"
            ]
          },
          "nutritionPerServing": {
            "calories": 480,
            "proteinG": 14,
            "carbsG": 45,
            "fatG": 28,
            "fiberG": 12,
            "sodiumMg": 550,
            "sugarG": 6,
            "vitamins": [
              "Folate",
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Manganese",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.35,"Essence":2.85,"Matter":3.47,"Substance":3.22},
          thermodynamicProperties: {"heat":0.1042,"entropy":0.4264,"reactivity":1.9433,"gregsEnergy":-0.7244,"kalchm":0.3507,"monica":1.3128},
          "substitutions": [
            {
              "originalIngredient": "dried chickpeas",
              "substituteOptions": [
                "no direct substitute for this specific textural breakdown"
              ]
            },
            {
              "originalIngredient": "yellow onions",
              "substituteOptions": [
                "white onions"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Gigantes Plaki",
          "description": "A slow-baked, magnificent agrarian dish utilizing giant white beans (Gigantes or Corona). The beans are first boiled until tender, then transferred to a pan and baked slowly in a rich, olive-oil-heavy tomato and herb sauce until the sauce caramelizes and the top layer of beans becomes crusty and slightly charred.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 720,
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
              "amount": 500,
              "unit": "g",
              "name": "dried Gigantes beans or large Lima/Corona beans",
              "notes": "Must be soaked overnight."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "Divided use. High quality."
            },
            {
              "amount": 2,
              "unit": "large",
              "name": "red onions",
              "notes": "Thinly sliced."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 400,
              "unit": "g",
              "name": "crushed tomatoes",
              "notes": "Canned or fresh."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "tomato paste",
              "notes": "For depth."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh parsley",
              "notes": "Roughly chopped."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh dill",
              "notes": "Roughly chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "honey or sugar",
              "notes": "To balance the acidity of the tomatoes."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "Added late."
            },
            {
              "amount": 0.5,
              "unit": "tsp",
              "name": "black pepper",
              "notes": "Freshly ground."
            }
          ],
          "instructions": [
            "Step 1: Soak. Soak the dried beans in plenty of cold water overnight (12-24 hours). Drain and rinse.",
            "Step 2: Boil. Place the beans in a large pot, cover with fresh water by 2 inches. Bring to a boil, skim the foam, reduce heat, and simmer until they are just tender but still hold their shape completely (about 45-60 mins). Drain, reserving 1 cup of the cooking water.",
            "Step 3: The Sauce. In a skillet, heat half the olive oil over medium heat. Sauté the sliced onions until deeply softened and golden (10 mins). Add the garlic and tomato paste, cooking for 1 minute.",
            "Step 4: Combine. Add the crushed tomatoes, honey, parsley, dill, salt, and pepper to the skillet. Simmer for 5 minutes.",
            "Step 5: Assemble for baking. Preheat oven to 375°F (190°C). Transfer the boiled beans to a 9x13-inch baking dish. Pour the tomato/onion sauce evenly over the beans. Add the reserved 1 cup of bean cooking water. Drizzle the remaining 1/4 cup of olive oil over the top.",
            "Step 6: Bake (Plaki). Bake uncovered for 1 hour to 1 hour and 15 minutes. The liquid should reduce to a thick, oily glaze, and the beans on the top layer should develop a darkened, crusty exterior. Do not stir them while baking.",
            "Step 7: Serve warm or at room temperature. It is essential to serve with crusty bread to mop up the seasoned olive oil."
          ],
          "classifications": {
            "mealType": [
              "dinner",
              "lunch",
              "vegan",
              "vegetarian"
            ],
            "cookingMethods": [
              "boiling",
              "baking",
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
              "Earth",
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
            "calories": 420,
            "proteinG": 18,
            "carbsG": 52,
            "fatG": 18,
            "fiberG": 14,
            "sodiumMg": 480,
            "sugarG": 9,
            "vitamins": [
              "Folate",
              "Vitamin C"
            ],
            "minerals": [
              "Iron",
              "Magnesium",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":4.06,"Essence":4.42,"Matter":5.05,"Substance":4.6},
          thermodynamicProperties: {"heat":0.0747,"entropy":0.3644,"reactivity":1.9298,"gregsEnergy":-0.6286,"kalchm":0.0529,"monica":0.4},
          "substitutions": [
            {
              "originalIngredient": "Gigantes beans",
              "substituteOptions": [
                "butter beans",
                "large lima beans"
              ]
            },
            {
              "originalIngredient": "honey",
              "substituteOptions": [
                "maple syrup (vegan)",
                "granulated sugar"
              ]
            }
          ]
        },
        {
          "name": "Authentic Keftedes (Greek Meatballs)",
          "description": "Crispy, intensely aromatic Greek meatballs. The alchemy lies in the heavy hydration of the meat with grated onions and soaked bread (panade), combined with an aggressive amount of fresh mint and oregano. They are pan-fried in olive oil to create a deeply crusted, rigid exterior that shatters to reveal a light, steaming interior.",
          "details": {
            "cuisine": "Greek",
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
              "amount": 500,
              "unit": "g",
              "name": "ground beef or a mix of beef and pork",
              "notes": "At least 20% fat."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "red onion",
              "notes": "Grated on the large holes of a box grater. Retain all the juices."
            },
            {
              "amount": 2,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Minced."
            },
            {
              "amount": 2,
              "unit": "slices",
              "name": "stale white bread",
              "notes": "Crusts removed, soaked in water and squeezed completely dry."
            },
            {
              "amount": 1,
              "unit": "large",
              "name": "egg",
              "notes": "Lightly beaten."
            },
            {
              "amount": 0.5,
              "unit": "cup",
              "name": "fresh mint",
              "notes": "Finely chopped. The dominant flavor profile."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh parsley",
              "notes": "Finely chopped."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "dried oregano",
              "notes": "Greek rigani."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "red wine vinegar",
              "notes": "Tenderizes the meat."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "olive oil",
              "notes": "Added directly into the meat mixture for moisture."
            },
            {
              "amount": 1.5,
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
              "amount": 0.5,
              "unit": "cup",
              "name": "all-purpose flour",
              "notes": "For dredging the meatballs before frying."
            },
            {
              "amount": 1,
              "unit": "cup",
              "name": "olive oil or neutral oil",
              "notes": "For shallow frying."
            }
          ],
          "instructions": [
            "Step 1: The Mix. In a large bowl, combine the ground meat, grated onion (with its juices), squeezed-dry bread, egg, mint, parsley, oregano, vinegar, 2 tbsp olive oil, salt, and pepper.",
            "Step 2: The Knead. Use your hands to knead the mixture vigorously for 3-5 minutes. The mixture should become sticky and pale. This develops the myosin proteins, ensuring the meatballs hold together without being dense.",
            "Step 3: The Rest. Cover the bowl and refrigerate for at least 1 hour. This hydrates the bread and allows the mint and onion flavors to permeate the fat.",
            "Step 4: Form. Scoop out about 1.5 tablespoons of the mixture and roll it into a smooth ball. Slightly flatten it into a thick medallion.",
            "Step 5: Dredge. Place the flour on a plate. Roll each meatball in the flour to coat completely, then gently shake off the excess. This flour barrier creates the crispy crust.",
            "Step 6: Heat oil. Heat 1/2 inch of oil in a large, heavy skillet over medium-high heat. The oil is ready when a pinch of flour sizzles instantly.",
            "Step 7: Fry. Carefully place the meatballs in the hot oil. Do not crowd the pan. Fry for 3-4 minutes per side until deeply browned and crusty.",
            "Step 8: Drain. Remove to a paper towel-lined plate to drain. Serve hot or at room temperature with tzatziki and pita."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "meze",
              "dinner"
            ],
            "cookingMethods": [
              "kneading",
              "shallow-frying"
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
              "Taurus"
            ],
            "lunarPhases": [
              "First Quarter"
            ]
          },
          "nutritionPerServing": {
            "calories": 450,
            "proteinG": 24,
            "carbsG": 18,
            "fatG": 32,
            "fiberG": 2,
            "sodiumMg": 680,
            "sugarG": 2,
            "vitamins": [
              "Vitamin B12",
              "Niacin"
            ],
            "minerals": [
              "Iron",
              "Zinc"
            ]
          },

          alchemicalProperties: {"Spirit":5.1,"Essence":5.37,"Matter":6.24,"Substance":5.75},
          thermodynamicProperties: {"heat":0.0811,"entropy":0.404,"reactivity":2.0602,"gregsEnergy":-0.7511,"kalchm":0.0158,"monica":0.5486},
          "substitutions": [
            {
              "originalIngredient": "ground beef",
              "substituteOptions": [
                "ground lamb",
                "lentil and mushroom mix (vegan)"
              ]
            },
            {
              "originalIngredient": "stale bread",
              "substituteOptions": [
                "panko breadcrumbs",
                "gluten-free bread"
              ]
            }
          ]
        },
        {
          "name": "Authentic Galatopita",
          "description": "A rustic, crustless Greek milk pie. It is an exercise in simple agrarian alchemy: milk is thickened with semolina into a dense custard, enriched with eggs and butter, and baked until the top forms a naturally scorched, caramelized skin, requiring no phyllo pastry.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 50,
            "baseServingSize": 8,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 1,
              "unit": "liter",
              "name": "whole milk",
              "notes": "Must be whole milk for proper texture."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "fine semolina flour",
              "notes": "The primary thickener."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "granulated sugar",
              "notes": "For sweetness and caramelization."
            },
            {
              "amount": 3,
              "unit": "large",
              "name": "eggs",
              "notes": "Lightly beaten."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "pure vanilla extract",
              "notes": "Aromatic."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "lemon zest",
              "notes": "Freshly grated."
            },
            {
              "amount": 50,
              "unit": "g",
              "name": "unsalted butter",
              "notes": "Stirred into the hot custard."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "butter",
              "notes": "For heavily greasing the baking pan."
            },
            {
              "amount": 1,
              "unit": "tbsp",
              "name": "ground cinnamon",
              "notes": "For heavy dusting before serving."
            }
          ],
          "instructions": [
            "Step 1: Preheat oven to 350°F (175°C). Heavily butter a 9-inch round or square baking dish.",
            "Step 2: Heat the milk. In a medium saucepan, warm the milk over medium heat until it begins to steam (do not boil).",
            "Step 3: Thicken. Slowly whisk in the semolina and sugar in a steady stream. Continue whisking constantly for 5-8 minutes until the mixture thickens into a heavy porridge. Remove from heat.",
            "Step 4: Enrich. Immediately stir in the 50g of butter, vanilla extract, and lemon zest until the butter melts completely.",
            "Step 5: Temper the eggs. In a small bowl, have the beaten eggs ready. Slowly whisk about 1/2 cup of the hot semolina mixture into the eggs to temper them. Then, rapidly whisk the egg mixture back into the main saucepan until completely smooth.",
            "Step 6: Bake. Pour the custard into the prepared baking dish. Smooth the top with a spatula.",
            "Step 7: The Crust. Bake for 45-50 minutes. The pie will puff up significantly and the top must become deeply golden brown with dark, almost burnt-looking patches. This scorched skin is the signature of the dish.",
            "Step 8: Cool. Remove from the oven. It will deflate as it cools. You must let it cool completely to room temperature (at least 2 hours) so the semolina sets firmly enough to slice.",
            "Step 9: Garnish. Dust generously with ground cinnamon before cutting into squares or wedges."
          ],
          "classifications": {
            "mealType": [
              "dessert",
              "snack"
            ],
            "cookingMethods": [
              "whisking",
              "baking"
            ]
          },
          "elementalProperties": {
            "Fire": 0.2,
            "Water": 0.35,
            "Earth": 0.35,
            "Air": 0.1
          },
          "astrologicalAffinities": {
            "planets": [
              "Moon",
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
            "calories": 250,
            "proteinG": 8,
            "carbsG": 35,
            "fatG": 9,
            "fiberG": 1,
            "sodiumMg": 85,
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

          alchemicalProperties: {"Spirit":2.78,"Essence":3.87,"Matter":3.52,"Substance":3.12},
          thermodynamicProperties: {"heat":0.0607,"entropy":0.2676,"reactivity":2.1775,"gregsEnergy":-0.5219,"kalchm":1.1048,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "semolina flour",
              "substituteOptions": [
                "farina (Cream of Wheat)"
              ]
            },
            {
              "originalIngredient": "whole milk",
              "substituteOptions": [
                "oat milk (will be less rich and may require slightly more semolina)"
              ]
            }
          ]
        },
        {
          "name": "Authentic Greek Skordalia",
          "description": "A fiercely pungent, elemental Greek garlic dip. It relies on the mechanical emulsification of raw garlic, starches (either potatoes or stale bread), and high-quality olive oil. The result is a dense, creamy, heavily aerated paste that bites aggressively and is traditionally served alongside fried salt cod (Bakalarios) or boiled beets.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 25,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "all"
            ]
          },
          "ingredients": [
            {
              "amount": 500,
              "unit": "g",
              "name": "Russet or Yukon Gold potatoes",
              "notes": "Peeled and cut into chunks. Must be a starchy potato, not waxy."
            },
            {
              "amount": 6,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Peeled. Adjust down to 4 if you prefer less intense heat."
            },
            {
              "amount": 0.75,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "Must be very high quality, as it is the primary flavor carrier."
            },
            {
              "amount": 3,
              "unit": "tbsp",
              "name": "white wine vinegar or fresh lemon juice",
              "notes": "Vinegar is more traditional in some regions, lemon in others."
            },
            {
              "amount": 1,
              "unit": "tsp",
              "name": "kosher salt",
              "notes": "To taste."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "almonds or walnuts",
              "notes": "Finely crushed. Optional, but adds textural complexity and helps stabilize the emulsion."
            }
          ],
          "instructions": [
            "Step 1: Boil potatoes. Boil the potato chunks in salted water until completely fork-tender (about 20 mins). Drain well and return them to the hot, empty pot for 1 minute to evaporate excess moisture. They must be dry to emulsify properly.",
            "Step 2: The Garlic Paste. While the potatoes cook, place the raw garlic cloves and the 1 tsp of salt in a mortar and pestle. Pound violently until it becomes a completely smooth, sticky, translucent paste.",
            "Step 3: Mash the potatoes. Transfer the hot, dry potatoes to a large bowl. Mash them thoroughly until completely smooth. Do NOT use a blender or food processor for the potatoes, or they will turn into glue.",
            "Step 4: Combine base. Stir the garlic paste (and crushed nuts, if using) into the hot mashed potatoes.",
            "Step 5: The Emulsion (Crucial). While stirring the potato mixture continuously and vigorously with a wooden spoon or whisk, slowly drizzle in the olive oil in a thin, steady stream. The starch will absorb the oil.",
            "Step 6: The Acid. Alternate drizzling the oil with splashes of the vinegar/lemon juice until the mixture becomes pale, light, and almost fluffy.",
            "Step 7: Serve at room temperature or slightly chilled, heavily drizzled with more olive oil."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "meze",
              "dip",
              "vegan"
            ],
            "cookingMethods": [
              "boiling",
              "mashing",
              "emulsifying"
            ]
          },
          "elementalProperties": {
            "Fire": 0.4,
            "Water": 0.1,
            "Earth": 0.35,
            "Air": 0.15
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
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 380,
            "proteinG": 3,
            "carbsG": 25,
            "fatG": 32,
            "fiberG": 3,
            "sodiumMg": 450,
            "sugarG": 2,
            "vitamins": [
              "Vitamin C",
              "Vitamin B6"
            ],
            "minerals": [
              "Potassium",
              "Manganese"
            ]
          },

          alchemicalProperties: {"Spirit":2.23,"Essence":2.68,"Matter":3.37,"Substance":3.23},
          thermodynamicProperties: {"heat":0.0526,"entropy":0.369,"reactivity":1.6462,"gregsEnergy":-0.5548,"kalchm":0.0317,"monica":0.8564},
          "substitutions": [
            {
              "originalIngredient": "potatoes",
              "substituteOptions": [
                "3 thick slices of stale country bread (crusts removed, soaked in water, and squeezed dry)"
              ]
            },
            {
              "originalIngredient": "white wine vinegar",
              "substituteOptions": [
                "red wine vinegar",
                "fresh lemon juice"
              ]
            }
          ]
        },
        {
          "name": "Authentic Melitzanosalata (Greek Eggplant Dip)",
          "description": "A rustic, elemental dip. Unlike the smooth, tahini-heavy Baba Ganoush of the Levant, Greek Melitzanosalata is coarse, chunky, and relies entirely on the aggressive char of the eggplant skin to infuse the flesh with smoke. It is heavily acidulated with vinegar or lemon and bound with raw garlic and olive oil.",
          "details": {
            "cuisine": "Greek",
            "prepTimeMinutes": 15,
            "cookTimeMinutes": 45,
            "baseServingSize": 4,
            "spiceLevel": "None",
            "season": [
              "summer",
              "autumn"
            ]
          },
          "ingredients": [
            {
              "amount": 2,
              "unit": "large",
              "name": "globe eggplants (aubergines)",
              "notes": "Must be firm and shiny."
            },
            {
              "amount": 3,
              "unit": "cloves",
              "name": "garlic",
              "notes": "Finely minced or mashed into a paste."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "extra virgin olive oil",
              "notes": "High quality, robust."
            },
            {
              "amount": 2,
              "unit": "tbsp",
              "name": "red wine vinegar",
              "notes": "Traditional, provides a sharper bite than lemon juice."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "red onion",
              "notes": "Very finely minced."
            },
            {
              "amount": 0.25,
              "unit": "cup",
              "name": "fresh flat-leaf parsley",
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
              "amount": 2,
              "unit": "tbsp",
              "name": "walnuts",
              "notes": "Finely crushed. Optional, but adds textural contrast."
            }
          ],
          "instructions": [
            "Step 1: Char the eggplants. Prick the eggplants a few times with a fork. Roast them directly over an open gas flame, turning with tongs until the skin is completely blackened, blistered, and the flesh has collapsed (about 15-20 minutes). Alternatively, broil them in the oven, turning occasionally.",
            "Step 2: Steam and cool. Place the charred eggplants in a bowl and cover tightly with plastic wrap for 10 minutes. The trapped steam will loosen the skin.",
            "Step 3: Extract the flesh. Carefully peel away and discard the blackened skin. Remove the stem. Do not rinse the flesh, or you will lose the smoky flavor.",
            "Step 4: Drain. Place the naked eggplant flesh in a fine-mesh sieve over a bowl. Let it drain for 15 minutes to remove excess bitter liquid.",
            "Step 5: The Mash. Transfer the drained flesh to a mixing bowl. Use a fork to roughly mash it. Do not use a food processor; the texture must be chunky and fibrous.",
            "Step 6: Build the dip. Stir the minced garlic, red onion, parsley, salt, and pepper into the mashed eggplant.",
            "Step 7: The Emulsion. While stirring constantly, slowly drizzle in the red wine vinegar, followed by the olive oil. The mixture will slightly emulsify but remain rustic.",
            "Step 8: Rest. Cover and refrigerate for at least 1 hour before serving to allow the raw garlic and onion to mellow and the flavors to meld. Garnish with crushed walnuts and a drizzle of olive oil."
          ],
          "classifications": {
            "mealType": [
              "appetizer",
              "meze",
              "vegan",
              "dip"
            ],
            "cookingMethods": [
              "charring",
              "mashing"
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
              "Mars"
            ],
            "signs": [
              "Scorpio",
              "Aries"
            ],
            "lunarPhases": [
              "Waning Gibbous"
            ]
          },
          "nutritionPerServing": {
            "calories": 180,
            "proteinG": 2,
            "carbsG": 12,
            "fatG": 15,
            "fiberG": 5,
            "sodiumMg": 320,
            "sugarG": 4,
            "vitamins": [
              "Vitamin C",
              "Folate"
            ],
            "minerals": [
              "Manganese",
              "Potassium"
            ]
          },

          alchemicalProperties: {"Spirit":3.44,"Essence":3.47,"Matter":4.09,"Substance":3.74},
          thermodynamicProperties: {"heat":0.0847,"entropy":0.4001,"reactivity":1.9755,"gregsEnergy":-0.7057,"kalchm":0.1192,"monica":0.8752},
          "substitutions": [
            {
              "originalIngredient": "red wine vinegar",
              "substituteOptions": [
                "fresh lemon juice"
              ]
            },
            {
              "originalIngredient": "walnuts",
              "substituteOptions": [
                "pine nuts",
                "omit entirely"
              ]
            }
          ]
        },
            {
              "name": "Authentic Moussaka",
              "description": "The architectural giant of Greek cuisine. Layers of fried eggplant and spiced lamb ragu are topped with a massive, 2-inch thick layer of stiff Greek béchamel, baked until the surface forms a dark, scorched crust.",
              "details": {
                "cuisine": "Greek",
                "prepTimeMinutes": 60,
                "cookTimeMinutes": 60,
                "baseServingSize": 8,
                "spiceLevel": "Mild",
                "season": [
                  "autumn",
                  "winter"
                ]
              },
              "ingredients": [
                {
                  "amount": 2,
                  "unit": "large",
                  "name": "Eggplants",
                  "notes": "Sliced and fried."
                },
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "Ground lamb",
                  "notes": "Spiced with cinnamon."
                }
              ],
              "instructions": [
                "Step 1: Fry eggplant slices until golden.",
                "Step 2: Prepare a thick lamb ragu with tomato and wine.",
                "Step 3: Make a stiff béchamel enriched with egg yolks.",
                "Step 4: Layer eggplant, then meat, then béchamel.",
                "Step 5: Bake at 375°F until the top is deeply browned."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "layering",
                  "baking"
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
                  "Saturn"
                ],
                "signs": [
                  "capricorn"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 680,
                "proteinG": 32,
                "carbsG": 45,
                "fatG": 48,
                "fiberG": 8,
                "sodiumMg": 850,
                "sugarG": 10,
                "vitamins": [
                  "Vitamin A",
                  "Vitamin K"
                ],
                "minerals": [
                  "Potassium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.45,"Essence":0.9,"Matter":1.35,"Substance":1.15},
              thermodynamicProperties: {"heat":0.0137,"entropy":0.181,"reactivity":0.7085,"gregsEnergy":-0.1145,"kalchm":0.3606,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Spanakopita",
              "description": "A study in paper-thin stratification. Dozens of layers of buttered phyllo pastry encapsulate a moisture-controlled filling of spinach, feta, and dill, baked until the exterior shatters at the touch.",
              "details": {
                "cuisine": "Greek",
                "prepTimeMinutes": 45,
                "cookTimeMinutes": 45,
                "baseServingSize": 8,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "Phyllo pastry",
                  "notes": "Defrosted."
                },
                {
                  "amount": 2,
                  "unit": "lbs",
                  "name": "Fresh spinach",
                  "notes": "Wilted and squeezed completely dry."
                }
              ],
              "instructions": [
                "Step 1: Wring spinach until zero water remains.",
                "Step 2: Mix with feta, eggs, and massive amounts of dill.",
                "Step 3: Layer 10 sheets of phyllo, brushing each with butter.",
                "Step 4: Spread filling; top with 10 more buttered sheets.",
                "Step 5: Score top layers; bake until golden and crisp."
              ],
              "classifications": {
                "mealType": [
                  "lunch",
                  "appetizer"
                ],
                "cookingMethods": [
                  "baking",
                  "layering"
                ]
              },
              "elementalProperties": {
                "Fire": 0.25,
                "Water": 0.1,
                "Earth": 0.35,
                "Air": 0.3
              },
              "astrologicalAffinities": {
                "planets": [
                  "Venus"
                ],
                "signs": [
                  "libra"
                ],
                "lunarPhases": [
                  "First Quarter"
                ]
              },
              "nutritionPerServing": {
                "calories": 420,
                "proteinG": 14,
                "carbsG": 38,
                "fatG": 28,
                "fiberG": 6,
                "sodiumMg": 950,
                "sugarG": 2,
                "vitamins": [
                  "Vitamin K",
                  "Vitamin A"
                ],
                "minerals": [
                  "Calcium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.49,"Essence":0.59,"Matter":0.68,"Substance":0.64},
              thermodynamicProperties: {"heat":0.0428,"entropy":0.2712,"reactivity":1.0937,"gregsEnergy":-0.2538,"kalchm":0.8932,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Pastitsio",
              "description": "The Greek pasta bake. Tubular pasta is aligned horizontally, bonded by egg and cheese, topped with a rich meat sauce and a dense, structural layer of béchamel, creating a perfect cross-section when sliced.",
              "details": {
                "cuisine": "Greek",
                "prepTimeMinutes": 45,
                "cookTimeMinutes": 60,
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
                  "name": "Pastitsio pasta",
                  "notes": "Long tubes (No. 2)."
                },
                {
                  "amount": 1,
                  "unit": "lb",
                  "name": "Ground beef",
                  "notes": "Spiced with cloves and cinnamon."
                }
              ],
              "instructions": [
                "Step 1: Boil pasta; toss with egg whites and kefalotyri.",
                "Step 2: Prepare meat sauce with tomato and warm spices.",
                "Step 3: Align pasta tubes in a deep baking dish.",
                "Step 4: Layer meat sauce, then a thick béchamel.",
                "Step 5: Bake at 350°F until the surface is rigid and golden."
              ],
              "classifications": {
                "mealType": [
                  "dinner"
                ],
                "cookingMethods": [
                  "baking",
                  "layering"
                ]
              },
              "elementalProperties": {
                "Fire": 0.2,
                "Water": 0.2,
                "Earth": 0.55,
                "Air": 0.05
              },
              "astrologicalAffinities": {
                "planets": [
                  "Jupiter"
                ],
                "signs": [
                  "sagittarius"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 720,
                "proteinG": 38,
                "carbsG": 75,
                "fatG": 42,
                "fiberG": 4,
                "sodiumMg": 1100,
                "sugarG": 8,
                "vitamins": [
                  "Vitamin B12"
                ],
                "minerals": [
                  "Calcium",
                  "Iron"
                ]
              },

              alchemicalProperties: {"Spirit":0.5,"Essence":0.75,"Matter":1.2,"Substance":1.15},
              thermodynamicProperties: {"heat":0.0191,"entropy":0.2215,"reactivity":0.7241,"gregsEnergy":-0.1413,"kalchm":0.3899,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Gemista",
              "description": "Vegetables filled with the essence of summer. Tomatoes and peppers are hollowed and stuffed with a kinetic mixture of rice, herbs, and the vegetable's own pulp, then slow-roasted until the skins collapse and caramelize.",
              "details": {
                "cuisine": "Greek",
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
                  "amount": 8,
                  "unit": "whole",
                  "name": "Tomatoes/Bell Peppers",
                  "notes": "Large and firm."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Short-grain rice",
                  "notes": "Raw."
                }
              ],
              "instructions": [
                "Step 1: Hollow out vegetables; reserve the pulp.",
                "Step 2: Sauté onion, garlic, and rice; add vegetable pulp.",
                "Step 3: Fold in massive amounts of parsley and mint.",
                "Step 4: Stuff vegetables 3/4 full (rice will expand).",
                "Step 5: Bake with potatoes in a lake of olive oil."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "lunch",
                  "vegan"
                ],
                "cookingMethods": [
                  "roasting",
                  "stuffing"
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
                "calories": 450,
                "proteinG": 8,
                "carbsG": 62,
                "fatG": 22,
                "fiberG": 8,
                "sodiumMg": 550,
                "sugarG": 12,
                "vitamins": [
                  "Vitamin C",
                  "Vitamin A"
                ],
                "minerals": [
                  "Potassium"
                ]
              },

              alchemicalProperties: {"Spirit":0.48,"Essence":1.12,"Matter":0.95,"Substance":0.85},
              thermodynamicProperties: {"heat":0.0178,"entropy":0.1187,"reactivity":1.2014,"gregsEnergy":-0.1248,"kalchm":0.9622,"monica":0.8752},
              "substitutions": []
            },
            {
              "name": "Authentic Galaktoboureko",
              "description": "The supreme Greek dessert. A thick semolina custard is encased in buttered phyllo, baked until golden, and then drowned in a cold lemon-scented syrup, resulting in a dual texture of shattering pastry and silken cream.",
              "details": {
                "cuisine": "Greek",
                "prepTimeMinutes": 30,
                "cookTimeMinutes": 45,
                "baseServingSize": 12,
                "spiceLevel": "None",
                "season": [
                  "celebration"
                ]
              },
              "ingredients": [
                {
                  "amount": 1,
                  "unit": "quart",
                  "name": "Whole milk",
                  "notes": "For the custard."
                },
                {
                  "amount": 1,
                  "unit": "cup",
                  "name": "Fine semolina",
                  "notes": "Thickener."
                }
              ],
              "instructions": [
                "Step 1: Cook milk, sugar, and semolina until very thick.",
                "Step 2: Temper in egg yolks and butter.",
                "Step 3: Line dish with buttered phyllo; pour in custard.",
                "Step 4: Cover with more phyllo; bake until dark golden.",
                "Step 5: Pour cold lemon syrup over the bubbling hot pastry."
              ],
              "classifications": {
                "mealType": [
                  "dessert"
                ],
                "cookingMethods": [
                  "boiling",
                  "baking",
                  "syrup-saturation"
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
                  "Venus"
                ],
                "signs": [
                  "taurus"
                ],
                "lunarPhases": [
                  "Full Moon"
                ]
              },
              "nutritionPerServing": {
                "calories": 420,
                "proteinG": 10,
                "carbsG": 65,
                "fatG": 18,
                "fiberG": 1,
                "sodiumMg": 180,
                "sugarG": 45,
                "vitamins": [
                  "Riboflavin"
                ],
                "minerals": [
                  "Calcium"
                ]
              },

              alchemicalProperties: {"Spirit":0.43,"Essence":1.1,"Matter":0.7,"Substance":0.65},
              thermodynamicProperties: {"heat":0.019,"entropy":0.0984,"reactivity":1.823,"gregsEnergy":-0.1604,"kalchm":1.3121,"monica":0.8564},
              "substitutions": []
            }
        ,
        {
          name: "Spanakopita",
          description: "The definitive Greek savory pastry, Spanakopita is a masterclass in contrasting textures and flavors. Dozens of paper-thin phyllo sheets, each individually brushed with golden olive oil or clarified butter, are layered to create a shatteringly crisp pastry shell that encases a dense, rich filling of wilted spinach, creamy feta cheese, eggs, fresh dill, and green onions. The salt of the feta penetrates the spinach while the eggs bind everything into a cohesive, custardy interior.",
          details: {"cuisine":"Greek","prepTimeMinutes":45,"cookTimeMinutes":50,"baseServingSize":8,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":2,"unit":"lbs","name":"Fresh spinach","notes":"Or 20 oz frozen spinach, thawed and squeezed completely dry."},{"amount":0.75,"unit":"lb","name":"Feta cheese","notes":"High-quality Greek PDO feta, crumbled."},{"amount":4,"unit":"large","name":"Eggs","notes":"Lightly beaten."},{"amount":1,"unit":"bunch","name":"Green onions","notes":"Finely sliced."},{"amount":0.5,"unit":"cup","name":"Fresh dill","notes":"Finely chopped. This is non-negotiable."},{"amount":1,"unit":"lb","name":"Phyllo dough","notes":"Thawed if frozen, kept covered with a damp towel."},{"amount":0.75,"unit":"cup","name":"Olive oil or melted butter","notes":"For brushing each phyllo layer."}],
          instructions: ["Step 1: If using fresh spinach, blanch briefly in boiling water, then drain and squeeze until completely dry in a clean kitchen towel. The spinach must be as dry as possible or the filling will be watery and the phyllo will become soggy. Chop roughly.","Step 2: Combine the squeezed spinach with crumbled feta, beaten eggs, sliced green onions, fresh dill, and black pepper in a large bowl. Mix well. Taste - the feta is salty, so add salt only if needed.","Step 3: Unroll the phyllo dough. Keep it covered with a barely damp towel at all times to prevent it from drying and cracking.","Step 4: Brush a 13x9 inch baking pan with olive oil. Lay one phyllo sheet in the pan and brush it generously with olive oil. Continue layering and brushing for 10 to 12 sheets, building the base.","Step 5: Spread the entire spinach and feta filling evenly over the phyllo base. Continue layering the remaining phyllo sheets on top, brushing each one with oil, for another 10 to 12 sheets. Tuck in any overhanging edges.","Step 6: With a sharp knife, score the top layers of phyllo into serving portions before baking - this prevents cracking. Bake at 375F for 45 to 50 minutes until deep golden brown and shatteringly crisp. Allow to cool for 15 minutes before serving."],
          classifications: {"mealType":["lunch","dinner","snack","appetizer"],"cookingMethods":["baking","layering"]},
          elementalProperties: {"Fire":0.15,"Water":0.2,"Earth":0.5,"Air":0.15},
          astrologicalAffinities: {"planets":["Venus","Moon","Mercury"],"signs":["taurus","cancer","virgo"],"lunarPhases":["Waxing Gibbous"]},

          alchemicalProperties: {"Spirit":1.78,"Essence":2.83,"Matter":2.99,"Substance":2.73},
          thermodynamicProperties: {"heat":0.0361,"entropy":0.2509,"reactivity":1.5365,"gregsEnergy":-0.3494,"kalchm":0.1292,"monica":0.8752},
          substitutions: [{"originalIngredient":"Feta cheese","substituteOptions":["Ricotta plus salt","Goat cheese"]},{"originalIngredient":"Phyllo dough","substituteOptions":["Puff pastry (different texture)"]}],
            nutritionPerServing: {"calories":34,"proteinG":0,"carbsG":2,"fatG":3,"fiberG":0,"sodiumMg":1,"sugarG":1,"vitamins":["Vitamin K","Vitamin A","Vitamin C","Folate","Vitamin B6","Vitamin E"],"minerals":["Iron","Calcium","Magnesium","Potassium","Manganese"]}
        },
        {
          name: "Dolmades",
          description: "Dolmades - stuffed grape leaves - represent one of the most ancient and meditative preparations in Greek cuisine. Each tender, slightly tart brined grape leaf is individually filled with a mixture of short-grain rice, pine nuts, currants, fresh herbs, and lemon zest, then rolled into a precise cylinder, packed tightly in a pot, and steamed under pressure in a bath of olive oil and lemon juice until the rice cooks from the steam and the flavors meld into a remarkably complex, lemony, herbal whole.",
          details: {"cuisine":"Greek","prepTimeMinutes":60,"cookTimeMinutes":45,"baseServingSize":6,"spiceLevel":"None","season":["spring","summer"]},
          ingredients: [{"amount":40,"unit":"whole","name":"Brined grape leaves","notes":"Rinsed well to remove excess salt, stems trimmed."},{"amount":1.5,"unit":"cups","name":"Short-grain rice","notes":"Arborio or similar - not rinsed."},{"amount":0.25,"unit":"cup","name":"Pine nuts","notes":"Lightly toasted."},{"amount":0.25,"unit":"cup","name":"Currants or raisins","notes":"For sweetness contrast."},{"amount":0.5,"unit":"bunch","name":"Fresh flat-leaf parsley","notes":"Finely chopped."},{"amount":0.25,"unit":"cup","name":"Fresh dill","notes":"Finely chopped."},{"amount":2,"unit":"whole","name":"Lemons","notes":"Juice and zest for filling and cooking."},{"amount":0.75,"unit":"cup","name":"Extra virgin olive oil","notes":"Generously used - this is not a low-fat dish."},{"amount":1,"unit":"whole","name":"White onion","notes":"Very finely diced."}],
          instructions: ["Step 1: Combine the raw rice, toasted pine nuts, currants, finely chopped parsley, dill, lemon zest, grated onion, a generous pour of olive oil, and salt and pepper. Mix well. The filling should be fragrant and well-seasoned.","Step 2: Lay a grape leaf flat on a work surface, smooth side down. Place a generous teaspoon of rice filling at the stem end. Fold the stem end up over the filling, fold in the sides, then roll tightly away from you into a compact cylinder. The roll should be snug but not so tight that the rice cannot expand during cooking.","Step 3: Line the bottom of a wide, heavy pot with a single layer of unstuffed grape leaves (this prevents the dolmades from burning).","Step 4: Pack the dolmades tightly in the pot in layers, seam side down. They should be packed so they support each other and do not unroll during cooking.","Step 5: Mix together the remaining olive oil, fresh lemon juice, and enough water to just cover the dolmades. Pour over the packed rolls.","Step 6: Place a heavy plate directly on top of the dolmades to weigh them down and keep them submerged. Cover the pot tightly and cook over medium-low heat for 45 minutes. The steam inside the pot cooks the rice. Allow to cool completely before serving - they are traditionally served at room temperature with lemon wedges and thick yogurt."],
          classifications: {"mealType":["appetizer","lunch","snack"],"cookingMethods":["steaming","simmering"]},
          elementalProperties: {"Fire":0.1,"Water":0.3,"Earth":0.45,"Air":0.15},
          astrologicalAffinities: {"planets":["Moon","Venus","Jupiter"],"signs":["cancer","taurus","pisces"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.06,"Essence":4.25,"Matter":3.56,"Substance":3.23},
          thermodynamicProperties: {"heat":0.0658,"entropy":0.2706,"reactivity":2.362,"gregsEnergy":-0.5734,"kalchm":3.5406,"monica":-0.122},
          substitutions: [{"originalIngredient":"Brined grape leaves","substituteOptions":["Blanched cabbage leaves","Chard leaves"]},{"originalIngredient":"Currants","substituteOptions":["Raisins","Dried cranberries"]}],
            nutritionPerServing: {"calories":135,"proteinG":11,"carbsG":17,"fatG":6,"fiberG":11,"sodiumMg":21,"sugarG":3,"vitamins":["Vitamin A","Vitamin K","Vitamin C","Folate","Vitamin B6","Vitamin E"],"minerals":["Calcium","Iron","Potassium","Manganese"]}
        },
        {
          name: "Avgolemono",
          description: "Avgolemono - egg-lemon - is both a sauce and a soup, and the technique defines a cornerstone of Greek cooking. In its soup form, a rich chicken broth is tempered with a stabilizing emulsion of beaten eggs and fresh lemon juice that is whisked together and then slowly introduced to the hot broth, transforming it from a clear consomme into a silky, cloud-like, pale golden elixir of remarkable gentleness. The science lies in the egg proteins denaturing gradually in the hot broth to create a natural thickener without curdling.",
          details: {"cuisine":"Greek","prepTimeMinutes":20,"cookTimeMinutes":40,"baseServingSize":6,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":8,"unit":"cups","name":"Rich chicken broth","notes":"Homemade strongly preferred for depth of flavor."},{"amount":0.5,"unit":"cup","name":"Orzo or short-grain rice","notes":"For body."},{"amount":3,"unit":"large","name":"Eggs","notes":"Room temperature - cold eggs are harder to temper."},{"amount":2,"unit":"whole","name":"Lemons","notes":"Freshly squeezed - bottled juice will not work."},{"amount":1,"unit":"cup","name":"Cooked shredded chicken","notes":"From making the broth."},{"amount":1,"unit":"tsp","name":"Salt","notes":"Adjusted to taste."}],
          instructions: ["Step 1: Bring the chicken broth to a boil in a medium saucepan. Add the orzo or rice and cook until just tender, about 8 to 10 minutes. Reduce heat to a low simmer.","Step 2: In a medium bowl, whisk the eggs vigorously until frothy and pale - this takes about 2 minutes of vigorous whisking. The air incorporated into the eggs is crucial for the silky texture.","Step 3: While still whisking, gradually add the fresh lemon juice to the beaten eggs in a thin stream. Continue whisking until the mixture is well combined.","Step 4: The critical step - tempering. Using a ladle, slowly add hot broth from the pot to the egg-lemon mixture, one ladle at a time, whisking constantly between each addition. Add 4 to 6 ladles, whisking continuously. This brings the eggs up to temperature gradually so they thicken without scrambling.","Step 5: Pour the tempered egg-lemon mixture back into the pot of broth in a slow, steady stream while stirring constantly. Do not allow the soup to boil after adding the avgolemono - a boil will cause the eggs to curdle.","Step 6: Add the shredded chicken and warm through. Serve immediately in warm bowls with freshly cracked black pepper and a final squeeze of lemon."],
          classifications: {"mealType":["lunch","dinner","starter"],"cookingMethods":["simmering","tempering"]},
          elementalProperties: {"Fire":0.1,"Water":0.5,"Earth":0.25,"Air":0.15},
          astrologicalAffinities: {"planets":["Moon","Venus","Mercury"],"signs":["cancer","libra","gemini"],"lunarPhases":["Waxing Crescent"]},

          alchemicalProperties: {"Spirit":1.63,"Essence":2.54,"Matter":2.79,"Substance":2.67},
          thermodynamicProperties: {"heat":0.0337,"entropy":0.2656,"reactivity":1.7876,"gregsEnergy":-0.4411,"kalchm":0.0982,"monica":0.0922},
          substitutions: [{"originalIngredient":"Chicken broth","substituteOptions":["Vegetable broth","Lamb broth"]},{"originalIngredient":"Orzo","substituteOptions":["Short-grain rice","Broken vermicelli"]}],
            nutritionPerServing: {"calories":292,"proteinG":54,"carbsG":2,"fatG":6,"fiberG":1,"sodiumMg":129,"sugarG":1,"vitamins":["Vitamin B6","Niacin","Vitamin B12","Vitamin C","Folate"],"minerals":["Selenium","Phosphorus","Zinc","Potassium","Calcium"]}
        },
        {
          name: "Kleftiko",
          description: "Kleftiko - literally meaning stolen or bandit-style - is a legendary slow-cooked lamb preparation with origins in the Greek mountains, where bandits (kleftes) would cook lamb in sealed pits in the ground to avoid detection by the smoke. The lamb is marinated in garlic, lemon, and wild oregano, wrapped tightly in parchment paper with slices of potato and tomato, and slow-roasted until the connective tissue completely dissolves and the meat can be pulled apart with a spoon, permeated by its own concentrated juices.",
          details: {"cuisine":"Greek","prepTimeMinutes":30,"cookTimeMinutes":240,"baseServingSize":6,"spiceLevel":"None","season":["spring","winter"]},
          ingredients: [{"amount":3,"unit":"lbs","name":"Bone-in lamb shoulder or leg","notes":"Cut into large pieces, or use a small whole leg."},{"amount":8,"unit":"cloves","name":"Garlic","notes":"Some sliced for studding the meat, some minced for marinade."},{"amount":3,"unit":"whole","name":"Lemons","notes":"Juice and zest."},{"amount":3,"unit":"tbsp","name":"Dried Greek oregano","notes":"Genuine rigani - Greek mountain oregano is key."},{"amount":0.5,"unit":"cup","name":"Extra virgin olive oil","notes":"For the marinade."},{"amount":4,"unit":"medium","name":"Potatoes","notes":"Cut into large chunks, they cook in the lamb juices."},{"amount":2,"unit":"whole","name":"Tomatoes","notes":"Cut into wedges."},{"amount":0.5,"unit":"lb","name":"Kefalotyri or Kefalograviera cheese","notes":"Optional, added in the last 30 minutes."}],
          instructions: ["Step 1: Using a small knife, make deep incisions all over the lamb pieces and insert slices of garlic deep into the meat. This ensures the garlic infuses the interior as it roasts.","Step 2: Prepare the marinade: whisk together olive oil, lemon juice, lemon zest, minced garlic, dried oregano, salt, and black pepper. Coat the lamb thoroughly in the marinade. For best results, marinate overnight in the refrigerator.","Step 3: Preheat the oven to 325F. Tear off large sheets of parchment paper. Place lamb pieces in the center, surround with potato chunks and tomato wedges. Season the vegetables as well.","Step 4: Wrap each portion tightly in the parchment, folding the edges over multiple times to create an absolutely airtight seal. The steam that builds inside is what braises the lamb without drying it.","Step 5: Place the sealed parcels in a roasting pan. Roast at 325F for 3.5 to 4 hours. The meat should be completely tender and falling off the bone when done.","Step 6: Carefully open the parchment at the table (the steam is very hot). If using cheese, add chunks of kefalotyri on top of the opened parcels and return to a 400F oven for 15 minutes to brown. Serve with crusty bread to soak up the extraordinary juices."],
          classifications: {"mealType":["dinner","celebration"],"cookingMethods":["slow-roasting","braising"]},
          elementalProperties: {"Fire":0.2,"Water":0.2,"Earth":0.5,"Air":0.1},
          astrologicalAffinities: {"planets":["Saturn","Mars","Jupiter"],"signs":["capricorn","aries","sagittarius"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":3.3,"Essence":4.2,"Matter":3.95,"Substance":3.63},
          thermodynamicProperties: {"heat":0.0691,"entropy":0.3079,"reactivity":2.1107,"gregsEnergy":-0.5809,"kalchm":0.8704,"monica":0.4842},
          substitutions: [{"originalIngredient":"Lamb shoulder","substituteOptions":["Goat shoulder","Bone-in chicken (reduce time)"]},{"originalIngredient":"Kefalotyri cheese","substituteOptions":["Pecorino Romano","Aged Manchego"]}],
            nutritionPerServing: {"calories":144,"proteinG":13,"carbsG":8,"fatG":7,"fiberG":2,"sodiumMg":33,"sugarG":4,"vitamins":["Vitamin B12","Niacin","Vitamin B6","Riboflavin","Vitamin pantothenic_acid","Vitamin C","Folate","Vitamin E","Vitamin K","Vitamin A"],"minerals":["Zinc","Selenium","Phosphorus","Iron","Copper","Manganese","Potassium","Calcium"]}
        },
        {
          name: "Loukoumades",
          description: "Loukoumades are Greece ancient answer to the donut - golden spheres of yeasted dough dropped into hot oil and fried until they puff into perfectly round, crispy-shelled, hollow-centered fritters. They are the oldest recorded sweet in Western culture, awarded to Olympic winners in ancient Greece. Fresh from the oil, the hot fritters are immediately drizzled with wildflower or thyme honey, dusted with cinnamon, and scattered with crushed walnuts, creating the perfect contrast of hot crispy exterior and warm, pillowy interior.",
          details: {"cuisine":"Greek","prepTimeMinutes":20,"cookTimeMinutes":30,"baseServingSize":6,"spiceLevel":"None","season":["all"]},
          ingredients: [{"amount":2,"unit":"cups","name":"All-purpose flour","notes":"Sifted."},{"amount":1,"unit":"packet","name":"Active dry yeast","notes":"7g, dissolved in warm water with a pinch of sugar."},{"amount":1,"unit":"cup","name":"Warm water","notes":"For the dough - should feel warm to the touch."},{"amount":1,"unit":"tsp","name":"Salt","notes":"Fine salt."},{"amount":1,"unit":"tsp","name":"Sugar","notes":"For the dough."},{"amount":4,"unit":"cups","name":"Vegetable oil","notes":"For deep frying."},{"amount":0.5,"unit":"cup","name":"Greek thyme honey","notes":"Or wildflower honey."},{"amount":0.5,"unit":"cup","name":"Crushed walnuts","notes":"Coarsely chopped."},{"amount":1,"unit":"tsp","name":"Ground cinnamon","notes":"For dusting."}],
          instructions: ["Step 1: Dissolve the yeast in 1/4 cup of the warm water with a pinch of sugar. Let sit for 10 minutes until foamy and active - if the yeast does not foam, it is dead and must be replaced.","Step 2: In a large bowl, combine the sifted flour, salt, and sugar. Make a well in the center and add the yeast mixture and remaining warm water. Beat vigorously with a whisk or wooden spoon until a smooth, elastic batter forms - it should be thicker than pancake batter but still pourable.","Step 3: Cover the bowl with a clean towel and let rise in a warm place for 1 hour until doubled and very bubbly.","Step 4: Heat the oil in a deep pot to 375F. Use a thermometer - temperature control is critical. Too cool and the loukoumades absorb oil and are greasy; too hot and they burn outside while staying raw inside.","Step 5: Using two wet spoons or a small ice cream scoop, drop spoonfuls of batter into the hot oil. They will sink, then rise and puff dramatically as the yeast in the batter reacts to the heat. Fry for 3 to 4 minutes, turning, until uniformly deep golden brown.","Step 6: Remove with a slotted spoon and drain briefly. Immediately pile onto a plate and drizzle generously with honey, scatter crushed walnuts over the top, and dust with cinnamon. Loukoumades must be eaten hot - they lose their magic within minutes of frying."],
          classifications: {"mealType":["dessert","snack","celebration"],"cookingMethods":["deep-frying","proofing"]},
          elementalProperties: {"Fire":0.35,"Water":0.2,"Earth":0.3,"Air":0.15},
          astrologicalAffinities: {"planets":["Jupiter","Venus","Sun"],"signs":["sagittarius","taurus","leo"],"lunarPhases":["Full Moon"]},

          alchemicalProperties: {"Spirit":2.6,"Essence":2.72,"Matter":2.76,"Substance":2.47},
          thermodynamicProperties: {"heat":0.0931,"entropy":0.3637,"reactivity":2.1834,"gregsEnergy":-0.701,"kalchm":1.186,"monica":0.8752},
          substitutions: [{"originalIngredient":"Greek thyme honey","substituteOptions":["Maple syrup","Date syrup"]},{"originalIngredient":"Walnuts","substituteOptions":["Pistachios","Almonds"]}],
            nutritionPerServing: {"calories":80,"proteinG":0,"carbsG":0,"fatG":9,"fiberG":0,"sodiumMg":0,"sugarG":0,"vitamins":[],"minerals":[]}
        },
            {
              "id": "greek-dinner-all-greek-lemon-potatoes",
              "name": "Greek Lemon Potatoes",
              "description": "Classic tavern Patates Lemonates: golden Yukon gold potato wedges slow-roasted in generous lemon juice, fruity extra-virgin olive oil, garlic, oregano, and chicken broth until custardy within and deeply caramelized outside.",
              "details": {
                "cuisine": "Greek",
                "prepTimeMinutes": 15,
                "cookTimeMinutes": 60,
                "baseServingSize": 6,
                "spiceLevel": "None",
                "season": [
                  "all"
                ]
              },
              "ingredients": [
                {
                  "amount": 2.5,
                  "unit": "lbs",
                  "name": "yukon gold potatoes",
                  "notes": "Peeled and cut into generous thick wedges."
                },
                {
                  "amount": 0.5,
                  "unit": "cup",
                  "name": "olive oil",
                  "notes": "Extra-virgin Greek olive oil."
                },
                {
                  "amount": 0.33,
                  "unit": "cup",
                  "name": "lemon",
                  "notes": "Freshly squeezed lemon juice (about 2 large lemons)."
                },
                {
                  "amount": 1.25,
                  "unit": "cups",
                  "name": "chicken broth",
                  "notes": "Low-sodium, absorbed cleanly as potatoes roast."
                },
                {
                  "amount": 5,
                  "unit": "cloves",
                  "name": "garlic",
                  "notes": "Finely minced."
                },
                {
                  "amount": 1.5,
                  "unit": "tsp",
                  "name": "oregano",
                  "notes": "Dried Greek oregano."
                },
                {
                  "amount": 1,
                  "unit": "tbsp",
                  "name": "dijon mustard",
                  "notes": "Emulsifies oil and lemon into a glossy glaze."
                },
                {
                  "amount": 1,
                  "unit": "tsp",
                  "name": "kosher salt",
                  "notes": "Plus freshly cracked black pepper."
                },
                {
                  "amount": 2,
                  "unit": "tbsp",
                  "name": "parsley",
                  "notes": "Fresh chopped garnish."
                }
              ],
              "instructions": [
                "Step 1: Preheat oven to 400°F (205°C).",
                "Step 2: Whisk lemon glaze. Combine olive oil, lemon juice, chicken broth, minced garlic, oregano, Dijon mustard, salt, and black pepper in a 9x13-inch roasting pan.",
                "Step 3: Toss potato wedges thoroughly so every surface glistens; arrange in a mostly single layer.",
                "Step 4: Roast and baste. Roast uncovered 35 minutes, turn potatoes gently, and roast 20 to 25 minutes more until broth evaporates into a lemony oil glaze and wedges crisp dark golden on the edges while staying pillowy inside.",
                "Step 5: Finish with fresh parsley and extra lemon zest; serve hot beside grilled chicken or lamb."
              ],
              "classifications": {
                "mealType": [
                  "dinner",
                  "side dish"
                ],
                "cookingMethods": [
                  "roasting"
                ]
              },
              "allergens": [],
              "elementalProperties": {
                "Fire": 0.2833,
                "Water": 0.25,
                "Earth": 0.2522,
                "Air": 0.2145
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
                "calories": 348,
                "proteinG": 6,
                "carbsG": 43,
                "fatG": 18,
                "fiberG": 5
              },
              "alchemicalProperties": {
                "Spirit": 3.37,
                "Essence": 3.72,
                "Matter": 4.19,
                "Substance": 4.06
              },
              "thermodynamicProperties": {
                "heat": 0.0711,
                "entropy": 0.3952,
                "reactivity": 2.1217,
                "gregsEnergy": -0.7674,
                "kalchm": 0.0665,
                "monica": -0.1334
              },
              "substitutions": [
                {
                  "originalIngredient": "chicken broth",
                  "substituteOptions": [
                    "vegetable broth for vegan"
                  ]
                },
                {
                  "originalIngredient": "yukon gold potatoes",
                  "substituteOptions": [
                    "russet potatoes"
                  ]
                }
              ]
            }
        ],
    },
    dessert: {
      all: [
        // ... dessert dishes
      ],
    },
  },
  traditionalSauces: {
    tzatziki: {
      name: "Tzatziki",
      description: "Cooling yogurt and cucumber sauce with garlic and herbs",
      base: "yogurt",
      keyIngredients: [
        "Greek yogurt",
        "cucumber",
        "garlic",
        "olive oil",
        "dill",
      ],
      culinaryUses: ["dipping sauce", "condiment", "marinade", "meze"],
      variants: ["Mint tzatziki", "Spicy tzatziki", "Avocado tzatziki"],
      elementalProperties: {
        Water: 0.6,
        Earth: 0.2,
        Air: 0.2,
        Fire: 0.0,
      },
      astrologicalInfluences: ["Moon", "Venus", "Cancer"],
      seasonality: "all",
      preparationNotes:
        "Properly draining the cucumber is key to a thick consistency",
      technicalTips:
        "Salt and drain cucumbers for at least 30 minutes before mixing",
    },
    avgolemono: {
      name: "Avgolemono",
      description: "Silky egg and lemon sauce that thickens soups and stews",
      base: "eggs and lemon",
      keyIngredients: [
        "eggs",
        "lemon juice",
        "broth",
        "rice or orzo (optional)",
      ],
      culinaryUses: [
        "soup base",
        "sauce for dolmades",
        "fish sauce",
        "vegetable dressing",
      ],
      variants: ["Thick sauce", "Soup form", "Vegetable avgolemono"],
      elementalProperties: {
        Water: 0.4,
        Air: 0.3,
        Fire: 0.2,
        Earth: 0.1,
      },
      astrologicalInfluences: ["Mercury", "Moon", "Gemini"],
      seasonality: "winter, spring",
      preparationNotes:
        "The key is to temper the eggs properly to avoid curdling",
      technicalTips:
        "Add hot broth to eggs very slowly while whisking constantly",
    },
    ladolemono: {
      name: "Ladolemono",
      description: "Simple but powerful emulsion of olive oil and lemon juice",
      base: "olive oil and lemon",
      keyIngredients: [
        "extra virgin olive oil",
        "lemon juice",
        "garlic",
        "oregano",
      ],
      culinaryUses: [
        "dressing for grilled foods",
        "marinade",
        "seafood sauce",
        "vegetable dressing",
      ],
      variants: ["Mustard ladolemono", "Herb-infused", "Spicy version"],
      elementalProperties: {
        Air: 0.5,
        Fire: 0.2,
        Earth: 0.2,
        Water: 0.1,
      },
      astrologicalInfluences: ["Sun", "Mercury", "Leo"],
      seasonality: "all",
      preparationNotes:
        "The ratio is typically 3 parts oil to 1 part lemon juice",
      technicalTips: "Whisk vigorously or blend for proper emulsification",
    },
    skordalia: {
      name: "Skordalia",
      description: "Pungent garlic sauce made with potato, bread, or nuts",
      base: "garlic and starch",
      keyIngredients: [
        "garlic",
        "potato or bread",
        "olive oil",
        "vinegar",
        "almonds (optional)",
      ],
      culinaryUses: ["fish accompaniment", "vegetable dip", "spread", "meze"],
      variants: ["Potato skordalia", "Bread skordalia", "Almond skordalia"],
      elementalProperties: {
        Earth: 0.4,
        Fire: 0.3,
        Air: 0.2,
        Water: 0.1,
      },
      astrologicalInfluences: ["Mars", "Saturn", "Aries"],
      seasonality: "all",
      preparationNotes:
        "Achieving the right balance of garlic is crucial - adjust to taste",
      technicalTips:
        "Slowly incorporate oil while blending for proper emulsification",
    },
    htipiti: {
      name: "Htipiti",
      description: "Spicy roasted red pepper and feta dip",
      base: "roasted peppers and cheese",
      keyIngredients: [
        "roasted red peppers",
        "feta cheese",
        "olive oil",
        "garlic",
        "chili",
      ],
      culinaryUses: [
        "bread spread",
        "vegetable dip",
        "sandwich filling",
        "meze",
      ],
      variants: ["Spicy htipiti", "Smoky htipiti", "Creamy htipiti"],
      elementalProperties: {
        Fire: 0.5,
        Earth: 0.3,
        Water: 0.1,
        Air: 0.1,
      },
      astrologicalInfluences: ["Mars", "Sun", "Leo"],
      seasonality: "summer, autumn",
      preparationNotes:
        "The smokiness of the peppers is essential for authentic flavor",
      technicalTips: "Roast peppers directly over flame for best smoky taste",
    },
  },
  sauceRecommender: {
    forProtein: {
      chicken: ["ladolemono", "avgolemono", "tomato-based sauce"],
      lamb: ["tzatziki", "ladolemono", "minty yogurt sauce"],
      fish: ["skordalia", "ladolemono", "avgolemono", "lemon sauce"],
      beef: ["tomato-based sauce", "yogurt-based sauce", "red wine reduction"],
      vegetable: ["skordalia", "tzatziki", "tahini sauce"],
      seafood: ["ladolemono", "skordalia", "garlic oil", "lemon sauce"],
      pork: ["ladolemono", "htipiti", "mustard sauce"],
    },
    forVegetable: {
      leafy: ["ladolemono", "tahini sauce", "yogurt-based sauce"],
      root: ["skordalia", "olive oil and lemon", "tomato-based sauce"],
      eggplant: ["tzatziki", "tomato sauce", "tahini sauce", "garlic sauce"],
      legumes: [
        "olive oil and lemon",
        "tomato sauce",
        "herb oil",
        "vinegar sauce",
      ],
      squash: ["yogurt sauce", "tahini", "olive oil and herbs"],
      zucchini: ["tzatziki", "mint sauce", "ladolemono"],
    },
    forCookingMethod: {
      grilling: ["tzatziki", "ladolemono", "herb oil", "htipiti"],
      roasting: [
        "skordalia",
        "yogurt sauce",
        "olive oil and lemon",
        "avgolemono",
      ],
      braising: [
        "avgolemono",
        "tomato sauce",
        "olive oil finish",
        "red wine sauce",
      ],
      frying: ["tzatziki", "skordalia", "lemon wedges", "garlic sauce"],
      stewing: [
        "avgolemono",
        "olive oil finish",
        "herb oil",
        "red wine reduction",
      ],
      baking: ["ladolemono", "yogurt sauce", "lemon sauce"],
    },
    byAstrological: {
      Fire: [
        "spicy yogurt sauce",
        "red pepper-based sauce",
        "garlic oil",
        "htipiti",
      ],
      Earth: [
        "skordalia",
        "mushroom-based sauce",
        "tahini sauce",
        "olive tapenade",
      ],
      Air: [
        "ladolemono",
        "herb-infused oil",
        "light yogurt sauce",
        "lemon vinaigrette",
      ],
      Water: ["avgolemono", "tzatziki", "cucumber-based sauce", "fish sauce"],
    },
    byRegion: {
      mainland: ["skordalia", "tomato-based sauces", "avgolemono", "htipiti"],
      islands: ["ladolemono", "herb oils", "fish-based sauces", "lemon sauces"],
      northern: [
        "butter-based sauces",
        "yogurt sauces",
        "paprika oil",
        "garlic sauce",
      ],
      crete: [
        "herb-infused olive oil",
        "wine reductions",
        "dakos-style sauce",
        "ancient grain sauces",
      ],
      peloponnese: [
        "oil and lemon sauces",
        "oregano-infused oils",
        "wine reductions",
      ],
      cyclades: [
        "caper sauces",
        "olive pastes",
        "fresh herb oils",
        "seafood reductions",
      ],
    },
    byDietary: {
      vegetarian: [
        "tahini sauce",
        "skordalia",
        "olive oil and lemon",
        "htipiti",
      ],
      vegan: ["ladolemono", "tahini sauce", "herb oil", "olive tapenade"],
      glutenFree: ["tzatziki", "ladolemono", "herb oil", "yogurt-based sauces"],
      dairyFree: [
        "ladolemono",
        "tomato-based sauce",
        "herb oil",
        "garlic sauce",
      ],
      lowCarb: ["tzatziki", "olive oil dips", "lemon sauce", "herb sauce"],
    },
  },
  cookingTechniques: [
    {
      name: "Psisimo",
      description:
        "Greek-style grilling, often using olive oil, lemon, and herbs",
      elementalProperties: { Fire: 0.6, Air: 0.2, Earth: 0.1, Water: 0.1 },
      toolsRequired: ["charcoal grill", "skewers", "brush for oil", "tongs"],
      bestFor: ["lamb", "pork", "chicken", "seafood", "vegetables"],
      difficulty: "easy",
    },
    {
      name: "Stifado",
      description: "Slow-cooked stew with pearl onions, wine, and tomatoes",
      elementalProperties: { Earth: 0.4, Water: 0.3, Fire: 0.2, Air: 0.1 },
      toolsRequired: [
        "heavy pot",
        "wooden spoon",
        "sharp knife",
        "measuring cups",
      ],
      bestFor: ["beef", "rabbit", "game meat", "octopus"],
      difficulty: "medium",
    },
    {
      name: "Sotirito",
      description: "Shallow frying, often used for vegetables and fritters",
      elementalProperties: { Fire: 0.5, Air: 0.3, Earth: 0.1, Water: 0.1 },
      toolsRequired: [
        "heavy-bottomed pan",
        "slotted spoon",
        "paper towels",
        "thermometer",
      ],
      bestFor: ["zucchini fritters", "eggplant", "fish", "meatballs"],
      difficulty: "medium",
    },
    {
      name: "Yiachni",
      description: "Braising in tomato sauce with herbs and spices",
      elementalProperties: { Water: 0.4, Earth: 0.3, Fire: 0.2, Air: 0.1 },
      toolsRequired: [
        "Dutch oven",
        "wooden spoon",
        "sharp knife",
        "measuring spoons",
      ],
      bestFor: ["green beans", "okra", "rabbit", "beef"],
      difficulty: "easy",
    },
    {
      name: "Plasto",
      description:
        "Traditional pie-making technique with layered phyllo or other dough",
      elementalProperties: { Earth: 0.5, Air: 0.3, Water: 0.1, Fire: 0.1 },
      toolsRequired: [
        "baking pan",
        "pastry brush",
        "rolling pin",
        "sharp knife",
      ],
      bestFor: ["spinach pie", "cheese pie", "meat pie", "vegetable pie"],
      difficulty: "hard",
    },
  ],
  regionalCuisines: {
    crete: {
      name: "Cretan Cuisine",
      description:
        "Focused on local ingredients, wild greens, olive oil, and rustic preparation methods",
      signature: ["dakos", "gamopilafo", "staka", "sfakian pie"],
      elementalProperties: { Earth: 0.5, Air: 0.2, Fire: 0.2, Water: 0.1 },
      astrologicalInfluences: ["Saturn", "Jupiter", "Taurus"],
      seasonality: "all",
    },
    macedonia: {
      name: "Macedonian Cuisine",
      description:
        "Northern Greek cuisine with strong Balkan influences and hearty dishes",
      signature: ["bougatsa", "pastitsada", "gigantes plaki", "trahana soup"],
      elementalProperties: { Earth: 0.4, Water: 0.3, Fire: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Saturn", "Mars", "Capricorn"],
      seasonality: "all",
    },
    cyclades: {
      name: "Cycladic Cuisine",
      description:
        "Island cuisine featuring seafood, local cheeses, and sun-dried ingredients",
      signature: [
        "fava dip",
        "kakavia fish soup",
        "matsata pasta",
        "louza cured pork",
      ],
      elementalProperties: { Water: 0.5, Air: 0.3, Earth: 0.1, Fire: 0.1 },
      astrologicalInfluences: ["Neptune", "Moon", "Pisces"],
      seasonality: "all",
    },
    peloponnese: {
      name: "Peloponnesian Cuisine",
      description:
        "Rich in olive oil, citrus, and slow-cooked meat and bean dishes",
      signature: [
        "rooster kokkinisto",
        "diples",
        "kagianas",
        "lagoto rabbit stew",
      ],
      elementalProperties: { Earth: 0.4, Fire: 0.3, Water: 0.2, Air: 0.1 },
      astrologicalInfluences: ["Mars", "Venus", "Aries"],
      seasonality: "all",
    },
  },
  elementalProperties: derivedProfiles.cuisines.Greek.elementalProperties,
};

export default greek;
