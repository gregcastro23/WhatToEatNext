/**
 * Canonical cuisine resolver and cultural coherence scoring across the 15
 * public traditions.
 */

import { getCuisineProfile } from "@/data/cuisineFlavorProfiles";
import { isInternalCuisineCode } from "@/utils/internalCuisineCodes";
import {
  PUBLIC_CUISINE_TRADITIONS,
  type PublicCuisineTradition,
} from "./cuisineTraditionsData";
import type { ClassicalElementKey } from "./scoreScale";
import type { CuisineFlavorVector } from "./types";

export { PUBLIC_CUISINE_TRADITIONS, type PublicCuisineTradition };

const TRADITION_BY_KEY = new Map<string, PublicCuisineTradition>();
for (const tradition of PUBLIC_CUISINE_TRADITIONS) {
  TRADITION_BY_KEY.set(tradition.id, tradition);
  TRADITION_BY_KEY.set(tradition.name.toLowerCase(), tradition);
  TRADITION_BY_KEY.set(
    tradition.name.toLowerCase().replace(/[^a-z0-9]/g, ""),
    tradition,
  );
}

const REGIONAL_ALIASES: Readonly<Record<string, string>> = {
  westafrican: "African",
  northafrican: "African",
  eastafrican: "African",
  southafrican: "African",
  ethiopian: "African",
  moroccan: "African",
  cameroonian: "African",
  chineseamerican: "Chinese",
  sichuan: "Chinese",
  cantonese: "Chinese",
  koreanchinese: "Korean",
  ukrainian: "Russian",
  mediterranean: "Greek",
};

/**
 * Resolve raw cuisine strings (including regional tags like "Indian (South)"
 * or "MiddleEastern") to one of the 15 canonical public traditions, or null
 * for internal archive codes such as "HSCA".
 */
export function resolveCanonicalCuisine(rawCuisine: unknown): string | null {
  if (typeof rawCuisine !== "string") return null;
  const trimmed = rawCuisine.trim();
  if (!trimmed || isInternalCuisineCode(trimmed)) return null;

  const base = trimmed.replace(/\([^)]*\)/g, " ").trim();
  const compact = base.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!compact || isInternalCuisineCode(compact)) return null;

  const direct = TRADITION_BY_KEY.get(compact);
  if (direct) return direct.name;

  const aliased = REGIONAL_ALIASES[compact];
  if (aliased) return aliased;

  for (const tradition of PUBLIC_CUISINE_TRADITIONS) {
    const tCompact = tradition.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (compact.startsWith(tCompact)) return tradition.name;
  }
  return null;
}

export function getTraditionByName(
  name: string,
): PublicCuisineTradition | undefined {
  return TRADITION_BY_KEY.get(name.toLowerCase().replace(/[^a-z0-9]/g, ""));
}

/** Read 6-axis flavor profile from `cuisineFlavorProfiles` with typed fallback. */
export function resolveCuisineFlavorVector(
  tradition: PublicCuisineTradition,
): CuisineFlavorVector {
  const profile = getCuisineProfile(tradition.name);
  if (!profile) return tradition.fallbackFlavors;
  const fp = profile.flavorProfiles;
  return {
    spicy: fp.spicy,
    umami: fp.umami,
    salty: fp.salty,
    sweet: fp.sweet,
    sour: fp.sour,
    bitter: fp.bitter,
  };
}

function cadenceWeightForHour(
  cadence: PublicCuisineTradition["mealCadence"],
  hour: number,
): number {
  if (hour >= 5 && hour < 11) return cadence.morning;
  if (hour >= 11 && hour < 17) return cadence.midday;
  return cadence.evening;
}

/**
 * Score intrinsic cultural coherence (0–100) from diurnal meal cadence and
 * signature corpus distinctiveness.
 */
export function computeCuisineCulturalCoherence(
  tradition: PublicCuisineTradition,
  hour: number,
  signatureStrength: number,
  preferredElementMatch: ClassicalElementKey | null,
  cuisineDominantElement: ClassicalElementKey,
): number {
  const cadence = cadenceWeightForHour(tradition.mealCadence, hour);
  const distinctiveness = Math.min(1, Math.max(0.2, signatureStrength));
  const elemBonus =
    preferredElementMatch !== null &&
    preferredElementMatch === cuisineDominantElement
      ? 0.08
      : 0;
  const raw = (0.62 * cadence + 0.3 * distinctiveness + elemBonus) * 100;
  return Math.max(25, Math.min(98, Math.round(raw * 10) / 10));
}

/**
 * Score recipe-level cultural coherence (0–100) from signature cooking-method
 * fidelity, diurnal cadence, and ingredient completeness.
 */
export function computeRecipeCulturalCoherence(
  methods: readonly string[],
  ingredientCount: number,
  hasRegionalVariant: boolean,
  tradition: PublicCuisineTradition,
  hour: number,
): number {
  const cadence = cadenceWeightForHour(tradition.mealCadence, hour);
  const normMethods = methods.map((m) => m.toLowerCase().replace(/\s+/g, "-"));
  const sigMatch = tradition.signatureMethods.some((sig) =>
    normMethods.some((m) => m.includes(sig) || sig.includes(m)),
  );
  const methodScore = normMethods.length === 0 ? 0.52 : sigMatch ? 0.92 : 0.64;
  const richness = Math.min(1, Math.max(0.35, ingredientCount / 9));
  const regionalBonus = hasRegionalVariant ? 0.06 : 0;
  const raw =
    (0.42 * methodScore + 0.34 * cadence + 0.24 * richness + regionalBonus) *
    100;
  return Math.max(25, Math.min(98, Math.round(raw * 10) / 10));
}
