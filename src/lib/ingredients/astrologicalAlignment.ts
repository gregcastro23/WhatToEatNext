/**
 * Astrological, Lunar, Diurnal & Simplex Alignment Primitives
 */

import type { ElementalProperties } from "@/types/alchemy";
import type { AlchemicalProperties } from "@/types/celestial";
import { getPlanetaryDayRuler } from "./seasonalityScoring";

export interface ScoreBreakdown {
  elemental: number;
  thermodynamic: number;
  kinetic: number;
  seasonal: number;
  astrological: number;
  lunar: number;
  diurnal: number;
  final: number;
}

export interface MomentScoringContext {
  currentElementals: ElementalProperties;
  zodiacSign?: string;
  lunarPhase?: string;
  planetaryPositions?: Record<string, unknown>;
  isDaytime?: boolean;
  hourRuler?: string;
  dayRuler?: string;
  alchemical?: AlchemicalProperties;
  date?: Date;
}

export interface ScoredIngredientResult {
  score: number;
  breakdown: ScoreBreakdown;
  isInSeason: boolean;
  dominantElement: "Fire" | "Water" | "Earth" | "Air";
}

export interface ScoreableIngredient {
  name: string;
  category?: string;
  subcategory?: string;
  elementalProperties?: Partial<ElementalProperties>;
  alchemicalProperties?: Partial<AlchemicalProperties>;
  astrologicalProfile?: unknown;
  qualities?: unknown;
  seasonality?: unknown;
  season?: unknown;
  kineticsImpact?: unknown;
}

/** Runtime type guard for non-array plain object records. */
export function isScoringRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Normalize an elemental vector onto the unit simplex [Fire, Water, Earth, Air]. */
export function normalizeSimplex(props: Partial<ElementalProperties> | undefined): ElementalProperties {
  const f = Math.max(0, Number(props?.Fire) || 0);
  const w = Math.max(0, Number(props?.Water) || 0);
  const e = Math.max(0, Number(props?.Earth) || 0);
  const a = Math.max(0, Number(props?.Air) || 0);
  const sum = f + w + e + a;
  if (sum <= 0) return { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };
  return { Fire: f / sum, Water: w / sum, Earth: e / sum, Air: a / sum };
}

/**
 * Amplify deviations from the uniform 0.25 simplex center so the live sky's
 * leading element(s) differentiate culinary profiles instead of favoring flat stubs.
 */
export function contrastAmplifyElementals(
  sky: ElementalProperties,
  contrast = 1.85,
): ElementalProperties {
  const norm = normalizeSimplex(sky);
  return normalizeSimplex({
    Fire: Math.max(0.03, 0.25 + (norm.Fire - 0.25) * contrast),
    Water: Math.max(0.03, 0.25 + (norm.Water - 0.25) * contrast),
    Earth: Math.max(0.03, 0.25 + (norm.Earth - 0.25) * contrast),
    Air: Math.max(0.03, 0.25 + (norm.Air - 0.25) * contrast),
  });
}

/** Return the single highest-weight element key from an elemental profile. */
export function getDominantElementKey(
  props: Partial<ElementalProperties> | undefined,
): "Fire" | "Water" | "Earth" | "Air" {
  const norm = normalizeSimplex(props);
  const order: Array<"Fire" | "Water" | "Earth" | "Air"> = ["Fire", "Water", "Earth", "Air"];
  let best: "Fire" | "Water" | "Earth" | "Air" = "Earth";
  let bestVal = -1;
  for (const k of order) {
    if (norm[k] > bestVal) {
      bestVal = norm[k];
      best = k;
    }
  }
  return best;
}

function collectActiveSigns(ctx: MomentScoringContext): Set<string> {
  const activeSigns = new Set<string>();
  if (ctx.zodiacSign) activeSigns.add(String(ctx.zodiacSign).toLowerCase());
  const positions = ctx.planetaryPositions;
  if (!positions) return activeSigns;
  for (const key of ["Sun", "Moon", ctx.hourRuler ?? ""]) {
    if (!key) continue;
    const direct = positions[key] ?? positions[key.toLowerCase()];
    if (isScoringRecord(direct) && typeof direct.sign === "string" && direct.sign.length > 0) {
      activeSigns.add(direct.sign.toLowerCase());
    }
  }
  return activeSigns;
}

function scoreZodiacMatch(astroProfile: Record<string, unknown>, ctx: MomentScoringContext): number {
  const activeSigns = collectActiveSigns(ctx);
  const { favorableZodiac } = astroProfile;
  if (!Array.isArray(favorableZodiac) || favorableZodiac.length === 0 || activeSigns.size === 0) {
    return 0.52;
  }
  const favored = favorableZodiac.map((z) => String(z).toLowerCase());
  const sunSign = ctx.zodiacSign?.toLowerCase();
  if (sunSign && favored.includes(sunSign)) return 1.0;
  if (favored.some((z) => activeSigns.has(z))) return 0.82;
  return 0.44;
}

function scorePlanetaryRuler(
  astroProfile: Record<string, unknown>,
  ctx: MomentScoringContext,
  now: Date,
): number {
  const dayRuler = (ctx.dayRuler ?? getPlanetaryDayRuler(now)).toLowerCase();
  const hourRuler = (ctx.hourRuler ?? "").toLowerCase();
  const rawRulers = Array.isArray(astroProfile.rulingPlanets)
    ? astroProfile.rulingPlanets
    : typeof astroProfile.planetaryRuler === "string"
      ? [astroProfile.planetaryRuler]
      : [];
  if (rawRulers.length === 0) return 0.52;

  const rulers = rawRulers.map((r) => String(r).toLowerCase());
  const matchesHour = Boolean(hourRuler && rulers.includes(hourRuler));
  const matchesDay = rulers.includes(dayRuler);
  if (matchesHour && matchesDay) return 1.0;
  if (matchesHour) return 0.92;
  if (matchesDay) return 0.82;
  return 0.48;
}

/** Score planetary ruler and favorable zodiac transits for an ingredient profile. */
export function computeAstrologicalAlignment(
  astroProfile: Record<string, unknown> | undefined,
  ctx: MomentScoringContext,
  now: Date,
): number {
  if (!astroProfile || typeof astroProfile !== "object") return 0.5;
  return scoreZodiacMatch(astroProfile, ctx) * 0.55 + scorePlanetaryRuler(astroProfile, ctx, now) * 0.45;
}

/** Score alignment with the active lunar phase via explicit modifiers or elemental cycle fallback. */
export function computeLunarAlignment(
  astroProfile: Record<string, unknown> | undefined,
  lunarPhase: string | undefined,
  ingElementals: ElementalProperties,
): number {
  if (!lunarPhase) return 0.55;
  const phaseKey = lunarPhase.toLowerCase().replace(/\s+/g, "_");
  const lpm = astroProfile?.lunarPhaseModifiers;
  if (isScoringRecord(lpm)) {
    const hit = lpm[phaseKey] ?? lpm[lunarPhase] ?? lpm[lunarPhase.toLowerCase()];
    if (isScoringRecord(hit)) {
      const pot = hit.potencyMultiplier;
      return typeof pot === "number" ? 0.5 + 0.5 * Math.min(1, Math.max(0, pot)) : 0.78;
    }
  }
  if (phaseKey.includes("full")) {
    return 0.45 + 0.5 * Math.min(1, ingElementals.Water + ingElementals.Fire * 0.6);
  }
  if (phaseKey.includes("new")) {
    return 0.45 + 0.5 * Math.min(1, ingElementals.Earth + ingElementals.Water * 0.5);
  }
  if (phaseKey.includes("waxing") || phaseKey.includes("first")) {
    return 0.45 + 0.5 * Math.min(1, ingElementals.Air + ingElementals.Fire * 0.6);
  }
  return 0.45 + 0.5 * Math.min(1, ingElementals.Earth * 0.6 + ingElementals.Water * 0.6);
}

function scoreDiurnalQualityTags(qualities: unknown, isDaytime: boolean): number {
  if (!Array.isArray(qualities) || qualities.length === 0) return 0.55;
  const tags = qualities.map((q) => String(q).toLowerCase());
  const warming = tags.some((q) => /warm|hot|pungent|bright|crisp|aromatic|spicy|toasty/.test(q));
  const cooling = tags.some((q) => /cool|cold|soothing|hydrating|creamy|rich|nourishing|grounding/.test(q));
  if (warming === cooling) return 0.72;
  const matchesTime = isDaytime ? warming : cooling;
  return matchesTime ? 0.95 : 0.45;
}

/** Score daytime warming vs evening soothing resonance from kinetics and sensory qualities. */
export function computeDiurnalAlignment(
  qualities: unknown,
  kineticsImpact: unknown,
  ingElementals: ElementalProperties,
  isDaytime: boolean | undefined,
): number {
  if (isDaytime === undefined) return 0.55;
  const elemThermal =
    ingElementals.Fire + ingElementals.Air * 0.5 - (ingElementals.Water + ingElementals.Earth * 0.4);
  const thermalVal = isScoringRecord(kineticsImpact) ? kineticsImpact.thermalDirection : undefined;
  const dir = typeof thermalVal === "number" ? thermalVal : elemThermal * 0.35;
  const signedDir = isDaytime ? dir : -dir;
  const rawThermal = signedDir >= 0 ? 0.55 + Math.min(0.45, signedDir * 1.5) : 0.55 + signedDir * 0.8;
  const thermalScore = Math.max(0.15, Math.min(1, rawThermal));
  return thermalScore * 0.55 + scoreDiurnalQualityTags(qualities, isDaytime) * 0.45;
}
