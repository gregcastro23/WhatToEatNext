/**
 * Pure runtime wire parser for `GET /api/recommendations/ingredients`.
 *
 * Producer: `src/app/api/recommendations/ingredients/route.ts:111-152`
 * (`toRecommendedIngredient` + `RecommendedIngredientsResponseSchema`).
 * Zero external dependencies, zero type assertions.
 *
 * @file src/lib/api/parsers/recommendedIngredientsWireParser.ts
 */

import type {
  ElementalAffinity,
  RecommendedIngredient,
  RecommendedIngredientsResponse,
  ThermoSignature,
} from "@/lib/schemas/dashboard";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

function isElementalAffinity(value: unknown): value is ElementalAffinity {
  return (
    value === "fire" ||
    value === "water" ||
    value === "earth" ||
    value === "air"
  );
}

function readUnitNumber(value: unknown): number | undefined {
  const n = readFiniteNumber(value);
  return n !== undefined && n >= 0 && n <= 1 ? n : undefined;
}

function parseThermoSignature(raw: unknown): ThermoSignature | null {
  if (!isPlainObject(raw)) return null;
  const spirit = readUnitNumber(raw.spirit);
  const essence = readUnitNumber(raw.essence);
  const matter = readUnitNumber(raw.matter);
  const substance = readUnitNumber(raw.substance);
  if (
    spirit === undefined ||
    essence === undefined ||
    matter === undefined ||
    substance === undefined
  ) {
    return null;
  }
  return { spirit, essence, matter, substance };
}

function parseRecommendedIngredient(raw: unknown): RecommendedIngredient | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const name = readString(raw.name);
  const category = readString(raw.category);
  const affinity = raw.elemental_affinity;
  const planet = readString(raw.planet);
  const hue = readFiniteNumber(raw.hue);
  const matchScore = readUnitNumber(raw.match_score);
  const thermo = parseThermoSignature(raw.thermo);
  if (
    !id ||
    name === undefined ||
    category === undefined ||
    !isElementalAffinity(affinity) ||
    planet === undefined ||
    hue === undefined ||
    hue < 0 ||
    hue > 360 ||
    matchScore === undefined ||
    !thermo
  ) {
    return null;
  }
  if (raw.image_url !== undefined && typeof raw.image_url !== "string") {
    return null;
  }
  const imageUrl = readString(raw.image_url);
  return {
    id,
    name,
    category,
    elemental_affinity: affinity,
    planet,
    hue,
    match_score: matchScore,
    thermo,
    ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
  };
}

/**
 * Validate `GET /api/recommendations/ingredients` wire payload.
 * Throws when top-level envelope is malformed or no valid ingredients survive.
 */
export function parseRecommendedIngredientsResponse(
  raw: unknown,
): RecommendedIngredientsResponse {
  if (!isPlainObject(raw)) {
    throw new Error("Expected recommended ingredients object payload");
  }
  const generatedAt = readString(raw.generated_at);
  const hourRuler = readString(raw.hour_ruler);
  if (
    generatedAt === undefined ||
    hourRuler === undefined ||
    !Array.isArray(raw.ingredients) ||
    raw.ingredients.length === 0
  ) {
    throw new Error("Missing required recommended ingredients envelope fields");
  }
  const ingredients: RecommendedIngredient[] = [];
  for (const item of raw.ingredients) {
    const parsed = parseRecommendedIngredient(item);
    if (parsed) ingredients.push(parsed);
  }
  if (ingredients.length === 0) {
    throw new Error("All recommended ingredient rows were malformed");
  }
  return {
    generated_at: generatedAt,
    hour_ruler: hourRuler,
    ingredients,
  };
}
