/**
 * Pure helper utilities for building `CuisineCatalogSnapshot`.
 */

import { CUISINES_METADATA } from "@/data/cuisines/index";
import type { EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import type { Recipe } from "@/types/recipe";
import { CUISINE_SIGNATURES } from "@/utils/cuisineSignatures.generated";
import type { ClassicalElementKey } from "./scoreScale";
import type { ElementalShareVector } from "./types";

export interface AxisStats4 {
  mean: readonly [number, number, number, number];
  stdDev: readonly [number, number, number, number];
}

export function readMetadataForTradition(name: string): {
  elemental: ElementalShareVector;
  imageUrl?: string;
} {
  const match = Object.values(CUISINES_METADATA).find(
    (entry) => (entry.name ?? "").toLowerCase() === name.toLowerCase(),
  );
  const ep = match?.elementalProperties;
  if (!match || !ep) {
    throw new Error(`cuisineCatalogSnapshot: missing elementalProperties for ${name}`);
  }
  const f = Number(ep.Fire);
  const w = Number(ep.Water);
  const e = Number(ep.Earth);
  const a = Number(ep.Air);
  const sum = f + w + e + a;
  if (!(sum > 0)) {
    throw new Error(`cuisineCatalogSnapshot: invalid elemental sum for ${name}`);
  }
  return {
    elemental: { Fire: f / sum, Water: w / sum, Earth: e / sum, Air: a / sum },
    ...(typeof match.imageUrl === "string" && match.imageUrl.length > 0
      ? { imageUrl: match.imageUrl }
      : {}),
  };
}

function isUniformStub(ep: ElementalShareVector): boolean {
  return (
    Math.abs(ep.Fire - 0.25) < 1e-4 &&
    Math.abs(ep.Water - 0.25) < 1e-4 &&
    Math.abs(ep.Earth - 0.25) < 1e-4 &&
    Math.abs(ep.Air - 0.25) < 1e-4
  );
}

export function normalizeElemental(
  ep: Partial<Record<ClassicalElementKey, number>> | undefined,
): { vector: ElementalShareVector; isStub: boolean } {
  if (!ep) {
    return {
      vector: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
      isStub: true,
    };
  }
  const f = Math.max(0, Number(ep.Fire) || 0);
  const w = Math.max(0, Number(ep.Water) || 0);
  const e = Math.max(0, Number(ep.Earth) || 0);
  const a = Math.max(0, Number(ep.Air) || 0);
  const sum = f + w + e + a;
  if (!(sum > 0)) {
    return {
      vector: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
      isStub: true,
    };
  }
  const vector: ElementalShareVector = {
    Fire: f / sum,
    Water: w / sum,
    Earth: e / sum,
    Air: a / sum,
  };
  return { vector, isStub: isUniformStub(vector) };
}

export function parseMinutes(recipe: Recipe): number | null {
  const total = Number(recipe.totalTime);
  if (Number.isFinite(total) && total > 0) return Math.round(total);
  const prep = Number(recipe.prepTime);
  const cook = Number(recipe.cookTime);
  const sum =
    (Number.isFinite(prep) ? prep : 0) + (Number.isFinite(cook) ? cook : 0);
  return sum > 0 ? Math.round(sum) : null;
}

export function computeAxisStats(
  vectors: ReadonlyArray<readonly [number, number, number, number]>,
): AxisStats4 {
  if (vectors.length === 0) {
    return { mean: [0.25, 0.25, 0.25, 0.25], stdDev: [0.1, 0.1, 0.1, 0.1] };
  }
  const sums: [number, number, number, number] = [0, 0, 0, 0];
  for (const vec of vectors) {
    sums[0] += vec[0];
    sums[1] += vec[1];
    sums[2] += vec[2];
    sums[3] += vec[3];
  }
  const n = vectors.length;
  const mean: readonly [number, number, number, number] = [
    sums[0] / n,
    sums[1] / n,
    sums[2] / n,
    sums[3] / n,
  ];
  const sq: [number, number, number, number] = [0, 0, 0, 0];
  for (const vec of vectors) {
    sq[0] += Math.pow(vec[0] - mean[0], 2);
    sq[1] += Math.pow(vec[1] - mean[1], 2);
    sq[2] += Math.pow(vec[2] - mean[2], 2);
    sq[3] += Math.pow(vec[3] - mean[3], 2);
  }
  const stdDev: readonly [number, number, number, number] = [
    Math.max(0.025, Math.sqrt(sq[0] / n)),
    Math.max(0.025, Math.sqrt(sq[1] / n)),
    Math.max(0.025, Math.sqrt(sq[2] / n)),
    Math.max(0.025, Math.sqrt(sq[3] / n)),
  ];
  return { mean, stdDev };
}

export function averageEsmsShares(
  recipes: ReadonlyArray<{ esms: EsmsQuantities | null }>,
): EsmsQuantities | null {
  let spirit = 0;
  let essence = 0;
  let matter = 0;
  let substance = 0;
  let count = 0;
  for (const rec of recipes) {
    if (!rec.esms) continue;
    const total =
      rec.esms.spirit + rec.esms.essence + rec.esms.matter + rec.esms.substance;
    if (!(total > 0)) continue;
    spirit += rec.esms.spirit / total;
    essence += rec.esms.essence / total;
    matter += rec.esms.matter / total;
    substance += rec.esms.substance / total;
    count++;
  }
  if (count === 0) return null;
  return {
    spirit: spirit / count,
    essence: essence / count,
    matter: matter / count,
    substance: substance / count,
  };
}

export function signatureStrengthFor(cuisineName: string): number {
  const row = CUISINE_SIGNATURES.find(
    (item) => item.cuisine.toLowerCase() === cuisineName.toLowerCase(),
  );
  if (!row || row.signatures.length === 0) return 0.55;
  const maxZ = row.signatures.reduce(
    (best, sig) => Math.max(best, Math.abs(sig.zscore)),
    0,
  );
  return Math.min(1, Math.max(0.45, maxZ / 2.8));
}
