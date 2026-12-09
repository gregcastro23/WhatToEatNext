/**
 * Legacy v1 helper functions for `/api/cuisines/recommend` (when `v !== "2"`),
 * preserving `LiveHero` and Railway backend contract compatibility.
 */

import { getAllRecipes } from "@/data/recipes/index";
import { resolveCanonicalCuisine } from "@/lib/cuisines/culturalCoherence";
import { parseCuisinesResponse } from "@/lib/validation/railway";
import { getAccuratePlanetaryPositions } from "@/utils/astrology/positions";
import { elementalSignature } from "@/utils/elemental/signature";
import { createLogger } from "@/utils/logger";

const logger = createLogger("cuisines:recommend");
const RAILWAY_URL = process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_BACKEND_URL;
const INTERNAL_SECRET = process.env.INTERNAL_API_SECRET;
const BIAS_ALPHA = 0.3;

const SIGN_TO_ELEMENT: Record<string, string> = {
  aries: "Fire", leo: "Fire", sagittarius: "Fire",
  taurus: "Earth", virgo: "Earth", capricorn: "Earth",
  gemini: "Air", libra: "Air", aquarius: "Air",
  cancer: "Water", scorpio: "Water", pisces: "Water",
};

const CUISINE_MAP: Record<string, { cuisines: string[]; cookingMethods: string[]; flavors: string[] }> = {
  Fire:  { cuisines: ["Mexican", "Indian", "African", "Thai", "Korean"], cookingMethods: ["Grilling", "Roasting", "Searing", "Stir-frying"], flavors: ["Spicy", "Smoky", "Bold"] },
  Water: { cuisines: ["Japanese", "Vietnamese", "Greek", "Korean", "French"], cookingMethods: ["Steaming", "Poaching", "Braising", "Simmering"], flavors: ["Umami", "Briny", "Delicate"] },
  Earth: { cuisines: ["Italian", "French", "Middle Eastern", "Russian", "American"], cookingMethods: ["Baking", "Slow-cooking", "Fermenting", "Curing"], flavors: ["Hearty", "Earthy", "Rich"] },
  Air:   { cuisines: ["Chinese", "Vietnamese", "Greek", "Thai", "Japanese"], cookingMethods: ["Sautéing", "Wok-frying", "Smoking", "Dehydrating"], flavors: ["Light", "Aromatic", "Fresh"] },
};

export interface LocalRecommendationsPayload {
  dominantElement: string;
  secondaryElement: string;
  signature: {
    tier: string;
    coDominant: ReturnType<typeof elementalSignature>["coDominant"];
    label: string;
    shortLabel: string;
  };
  recommendations: {
    cuisines: string[];
    cookingMethods: string[];
    flavors: string[];
  };
  elementDistribution: Record<"Fire" | "Water" | "Earth" | "Air", number>;
  personalized: boolean;
}

export async function getRecipeCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  const recipes = await getAllRecipes();
  for (const recipe of recipes) {
    const raw = typeof recipe.cuisine === "string" ? recipe.cuisine : "";
    const canonical = resolveCanonicalCuisine(raw);
    const key = (canonical ?? raw).toLowerCase().trim();
    if (key) {
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return counts;
}

export async function fetchFromBackend(params: {
  zodiacSign?: string;
  season?: string;
  mealType?: string;
}): Promise<ReturnType<typeof parseCuisinesResponse>> {
  if (!RAILWAY_URL) return null;
  try {
    const url = new URL(`${RAILWAY_URL}/cuisines/recommend`);
    if (params.zodiacSign) url.searchParams.set("zodiac_sign", params.zodiacSign);
    if (params.season) url.searchParams.set("season", params.season);
    if (params.mealType) url.searchParams.set("meal_type", params.mealType);
    url.searchParams.set("limit", "14");

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(INTERNAL_SECRET ? { "X-Internal-Secret": INTERNAL_SECRET } : {}),
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      logger.error(`Railway /cuisines/recommend error: ${response.status}`);
      return null;
    }
    const raw: unknown = await response.json();
    return parseCuisinesResponse(raw);
  } catch (error) {
    logger.warn("Railway /cuisines/recommend unavailable, falling back to local:", error);
    return null;
  }
}

export function parseBias(raw: string | null): Record<string, number> | null {
  if (!raw) return null;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }
  const sum = parts.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return null;
  const [fire, earth, air, water] = parts.map((n) => n / sum);
  if (fire === undefined || earth === undefined || air === undefined || water === undefined) {
    return null;
  }
  return { Fire: fire, Earth: earth, Air: air, Water: water };
}

function countSkyElements(): Record<"Fire" | "Water" | "Earth" | "Air", number> {
  const positions = getAccuratePlanetaryPositions(new Date());
  const counts: Record<"Fire" | "Water" | "Earth" | "Air", number> = {
    Fire: 0, Water: 0, Earth: 0, Air: 0,
  };
  for (const pos of Object.values(positions)) {
    const sign = typeof pos.sign === "string" ? pos.sign : "";
    const el = SIGN_TO_ELEMENT[sign];
    if (el === "Fire" || el === "Water" || el === "Earth" || el === "Air") {
      counts[el]++;
    }
  }
  return counts;
}

export function computeLocalRecommendations(
  bias: Record<string, number> | null = null,
): LocalRecommendationsPayload {
  const elementCounts = countSkyElements();
  const totalCount =
    elementCounts.Fire + elementCounts.Water + elementCounts.Earth + elementCounts.Air || 1;
  const share = (el: "Fire" | "Water" | "Earth" | "Air"): number =>
    bias
      ? (elementCounts[el] / totalCount) * (1 - BIAS_ALPHA) + (bias[el] ?? 0) * BIAS_ALPHA
      : elementCounts[el];

  const sig = elementalSignature({
    Fire: share("Fire"),
    Water: share("Water"),
    Earth: share("Earth"),
    Air: share("Air"),
  });
  const { dominant } = sig;
  const [, secondaryRank] = sig.ranked;
  const secondary = secondaryRank?.element ?? dominant;
  const primData = CUISINE_MAP[dominant];
  const secData = CUISINE_MAP[secondary];
  if (!primData || !secData) {
    throw new Error(`cuisines/recommend: no cuisine map entry for ${dominant}/${secondary}`);
  }
  return {
    dominantElement: dominant,
    secondaryElement: secondary,
    signature: {
      tier: sig.tier,
      coDominant: sig.coDominant,
      label: sig.label,
      shortLabel: sig.shortLabel,
    },
    recommendations: {
      cuisines: [...primData.cuisines.slice(0, 3), ...secData.cuisines.slice(0, 2)],
      cookingMethods: [...primData.cookingMethods.slice(0, 2), ...secData.cookingMethods.slice(0, 2)],
      flavors: [...primData.flavors, ...secData.flavors],
    },
    elementDistribution: elementCounts,
    personalized: Boolean(bias),
  };
}
