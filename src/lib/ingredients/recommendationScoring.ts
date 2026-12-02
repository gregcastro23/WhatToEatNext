/**
 * Unified Ingredient Recommendation Scoring & Diversity Engine
 *
 * Powers:
 *  - `EnhancedIngredientRecommender` (Home compact view & full-page explorer)
 *  - `GET /api/recommendations/ingredients` (Kitchen Lab & Trending Ticker)
 *  - `IngredientService.getRecommendedIngredients` & `UnifiedIngredientService`
 *  - `IngredientSuggestions` (Recipe Builder complementary pairings)
 *
 * Fixes five systemic ranking defects:
 *  1. Simplex centroid / extreme-vertex bias: uses contrast-amplified sky
 *     distributions with Bhattacharyya + L1 fidelity so neither bland
 *     `{0.2, 0.2, 0.4, 0.2}` stubs nor `[0.95, 0, 0, 0.05]` outliers monopolize.
 *  2. Alchemical scale blowup: normalizes Spirit/Essence/Matter/Substance to
 *     unit proportions and bounds Monica via arctan scaling so authored cards
 *     (e.g. Olive Oil) are never penalized against derived cards.
 *  3. False "In Season" boosts: distinguishes genuine 1–3 season harvest
 *     ingredients from `"all"` / 4-season shelf-stable pantry items.
 *  4. Dead planetary ruler signal: scores against live planetary hour ruler,
 *     planetary day ruler, and active sign transits rather than checking
 *     `positions[planet] !== undefined`.
 *  5. Static tie-breaking & category clumping: applies bounded planetary-hour
 *     rotation and Maximal Marginal Relevance (MMR) category/subcategory/stem
 *     diversification so top recommendations are always balanced and fresh.
 */

import {
  deriveAlchemicalFromElemental,
  performAlchemicalAnalysis,
} from "@/data/unified/alchemicalCalculations";
import type { UnifiedIngredient } from "@/data/unified/unifiedTypes";
import { isBoilerplateCoverageIngredient } from "@/lib/ingredients/coverageQuality";
import type { ElementalProperties } from "@/types/alchemy";
import type { AlchemicalProperties } from "@/types/celestial";
import { calculateKineticProperties } from "@/utils/kineticCalculations";

export interface CategoryDefinition {
  id: string;
  name: string;
  icon: string;
  /** Canonical `.category` values belonging to this bucket. */
  matchIds: readonly string[];
  /** Culinary priority weight (1.0 = core meal building block). */
  culinaryWeight: number;
}

/**
 * Single source of truth for user-facing ingredient categories across
 * `EnhancedIngredientRecommender` and `IngredientsExplorer`.
 */
export const INGREDIENT_CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: "vegetables",
    name: "Vegetables",
    icon: "🥬",
    matchIds: ["vegetable", "vegetables"],
    culinaryWeight: 1.0,
  },
  {
    id: "proteins",
    name: "Proteins",
    icon: "🥩",
    matchIds: ["protein", "proteins", "meats", "meat", "poultry", "seafood", "legumes", "eggs"],
    culinaryWeight: 1.0,
  },
  {
    id: "herbs",
    name: "Herbs",
    icon: "🌿",
    matchIds: ["culinary_herb", "herb", "herbs", "medicinal_herb", "medicinal herb"],
    culinaryWeight: 0.99,
  },
  {
    id: "spices",
    name: "Spices",
    icon: "🌶️",
    matchIds: ["spice", "spices"],
    culinaryWeight: 0.98,
  },
  {
    id: "fruits",
    name: "Fruits",
    icon: "🍎",
    matchIds: ["fruit", "fruits"],
    culinaryWeight: 0.99,
  },
  {
    id: "grains",
    name: "Grains & Pasta",
    icon: "🌾",
    matchIds: ["grain", "grains", "pseudo-grain", "bakery"],
    culinaryWeight: 0.98,
  },
  {
    id: "dairy",
    name: "Dairy & Cheese",
    icon: "🧀",
    matchIds: ["dairy", "cheese", "milk"],
    culinaryWeight: 0.98,
  },
  {
    id: "nuts_seeds",
    name: "Nuts & Seeds",
    icon: "🥜",
    matchIds: ["nut_seed", "nuts", "nut", "seeds", "seed"],
    culinaryWeight: 0.97,
  },
  {
    id: "oils",
    name: "Oils & Fats",
    icon: "🫒",
    matchIds: ["oil", "oils"],
    culinaryWeight: 0.96,
  },
  {
    id: "vinegars",
    name: "Vinegars",
    icon: "🍶",
    matchIds: ["vinegar", "vinegars"],
    culinaryWeight: 0.96,
  },
  {
    id: "seasonings",
    name: "Condiments & Stocks",
    icon: "🧂",
    matchIds: ["seasoning", "seasonings", "condiment", "condiments", "salt", "mineral salt"],
    culinaryWeight: 0.95,
  },
  {
    id: "sweeteners",
    name: "Sweeteners & Cocoa",
    icon: "🍯",
    matchIds: ["sweetener", "sweeteners"],
    culinaryWeight: 0.93,
  },
  {
    id: "beverages",
    name: "Beverages & Wines",
    icon: "🍵",
    matchIds: ["beverage", "beverages"],
    culinaryWeight: 0.92,
  },
  {
    id: "misc",
    name: "Baking & Pantry",
    icon: "🧪",
    matchIds: ["misc", "prepared", "preserved"],
    culinaryWeight: 0.89,
  },
] as const;

const MISC_CATEGORY: CategoryDefinition = INGREDIENT_CATEGORIES[
  INGREDIENT_CATEGORIES.length - 1
] ?? {
  id: "misc",
  name: "Baking & Pantry",
  icon: "🧪",
  matchIds: ["misc", "prepared", "preserved"],
  culinaryWeight: 0.89,
};

export function findCategoryDefinition(
  rawCategory: string | undefined,
): CategoryDefinition {
  const lower = (rawCategory ?? "misc").trim().toLowerCase();
  return (
    INGREDIENT_CATEGORIES.find(
      (c) => c.id === lower || c.matchIds.includes(lower),
    ) ?? MISC_CATEGORY
  );
}

export function matchesCategoryFilter(
  ingredientCategory: string | undefined,
  selectedCategoryId: string,
): boolean {
  const def = INGREDIENT_CATEGORIES.find((c) => c.id === selectedCategoryId);
  const lower = (ingredientCategory ?? "").trim().toLowerCase();
  if (!def) return lower === selectedCategoryId.toLowerCase();
  return def.id === lower || def.matchIds.includes(lower);
}

export function getCurrentCulinarySeason(date: Date = new Date()): "spring" | "summer" | "autumn" | "winter" {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

const WEEKDAY_RULERS = [
  "Sun",     // Sunday
  "Moon",    // Monday
  "Mars",    // Tuesday
  "Mercury", // Wednesday
  "Jupiter", // Thursday
  "Venus",   // Friday
  "Saturn",  // Saturday
] as const;

export function getPlanetaryDayRuler(date: Date = new Date()): string {
  return WEEKDAY_RULERS[date.getDay()] ?? "Sun";
}

export type SeasonalityInput =
  | string
  | string[]
  | { peak?: string[]; available?: string[]; optimal?: string[] }
  | undefined;

function isRec(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeSeasonList(seasonality: unknown): string[] {
  if (!seasonality) return [];
  let rawList: string[] = [];
  if (typeof seasonality === "string") {
    rawList = seasonality.split(/[,/]+/);
  } else if (Array.isArray(seasonality)) {
    rawList = seasonality.filter((s): s is string => typeof s === "string");
  } else if (isRec(seasonality)) {
    for (const key of ["peak", "optimal", "available"] as const) {
      const arr = seasonality[key];
      if (Array.isArray(arr)) {
        for (const v of arr) {
          if (typeof v === "string") rawList.push(v);
        }
      }
    }
  }

  const canonical = new Set<string>();
  for (const item of rawList) {
    const s = item.trim().toLowerCase();
    if (!s) continue;
    if (s === "fall") canonical.add("autumn");
    else if (s.includes("late summer") || s.includes("summer")) canonical.add("summer");
    else if (s.includes("spring")) canonical.add("spring");
    else if (s.includes("autumn")) canonical.add("autumn");
    else if (s.includes("winter")) canonical.add("winter");
    else canonical.add(s);
  }
  return [...canonical];
}

export interface SeasonalEvaluation {
  /** True ONLY when the ingredient has a genuine 1–3 season harvest window that includes `currentSeason`. */
  isPeakInSeason: boolean;
  /** True when available all year (`all`, `year-round`, or all 4 seasons). */
  isYearRound: boolean;
  /** Compatibility score in [0..1]. */
  score: number;
}

export function evaluateSeasonality(
  seasonality: unknown,
  currentSeason: string = getCurrentCulinarySeason(),
): SeasonalEvaluation {
  const normalized = normalizeSeasonList(seasonality);
  if (normalized.length === 0) {
    return { isPeakInSeason: false, isYearRound: true, score: 0.65 };
  }

  const target = currentSeason.toLowerCase() === "fall" ? "autumn" : currentSeason.toLowerCase();
  const hasAllFour =
    ["spring", "summer", "autumn", "winter"].every((s) => normalized.includes(s));
  const isYearRound =
    hasAllFour ||
    normalized.includes("all") ||
    normalized.includes("year-round") ||
    normalized.includes("varies by variety");

  if (isYearRound) {
    return { isPeakInSeason: false, isYearRound: true, score: 0.68 };
  }

  const matchesCurrent = normalized.includes(target);
  if (matchesCurrent) {
    // Narrower peak window (1-2 seasons, e.g. spring asparagus or summer peach) gets strongest seasonal resonance
    const specificityBonus = normalized.length === 1 ? 1.0 : normalized.length === 2 ? 0.97 : 0.93;
    return { isPeakInSeason: true, isYearRound: false, score: specificityBonus };
  }

  return { isPeakInSeason: false, isYearRound: false, score: 0.42 };
}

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
 * leading element(s) clearly differentiate matching culinary profiles instead
 * of always rewarding `{0.2, 0.2, 0.4, 0.2}` centroid vectors.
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

function normalizeAlchemicalProportions(alch: {
  Spirit: number;
  Essence: number;
  Matter: number;
  Substance: number;
}): AlchemicalProperties {
  const sp = Math.max(0.01, Number(alch.Spirit) || 0);
  const es = Math.max(0.01, Number(alch.Essence) || 0);
  const ma = Math.max(0.01, Number(alch.Matter) || 0);
  const su = Math.max(0.01, Number(alch.Substance) || 0);
  const sum = sp + es + ma + su;
  return {
    Spirit: sp / sum,
    Essence: es / sum,
    Matter: ma / sum,
    Substance: su / sum,
  };
}

function expCompat(a: number, b: number, sensitivity = 2.0): number {
  return Math.exp(-sensitivity * Math.abs(a - b));
}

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

function lookupPlanetPosition(
  positions: Record<string, unknown> | undefined,
  planetName: string,
): { sign?: string } | undefined {
  if (!positions) return undefined;
  const direct = positions[planetName] ?? positions[planetName.toLowerCase()];
  if (direct && typeof direct === "object") {
    return direct;
  }
  return undefined;
}

function computeAstrologicalAlignment(
  astroProfile: Record<string, unknown> | undefined,
  ctx: MomentScoringContext,
  now: Date,
): number {
  if (!astroProfile || typeof astroProfile !== "object") return 0.5;

  const activeSigns = new Set<string>();
  if (ctx.zodiacSign) activeSigns.add(String(ctx.zodiacSign).toLowerCase());
  for (const key of ["Sun", "Moon", ctx.hourRuler ?? ""]) {
    if (!key) continue;
    const pos = lookupPlanetPosition(ctx.planetaryPositions, key);
    if (typeof pos?.sign === "string" && pos.sign.length > 0) {
      activeSigns.add(pos.sign.toLowerCase());
    }
  }

  let zodiacScore = 0.52;
  const { favorableZodiac } = astroProfile;
  if (Array.isArray(favorableZodiac) && favorableZodiac.length > 0 && activeSigns.size > 0) {
    const favored = favorableZodiac.map((z) => String(z).toLowerCase());
    const sunSign = ctx.zodiacSign?.toLowerCase();
    if (sunSign && favored.includes(sunSign)) {
      zodiacScore = 1.0;
    } else if (favored.some((z) => activeSigns.has(z))) {
      zodiacScore = 0.82;
    } else {
      zodiacScore = 0.44;
    }
  }

  const dayRuler = (ctx.dayRuler ?? getPlanetaryDayRuler(now)).toLowerCase();
  const hourRuler = (ctx.hourRuler ?? "").toLowerCase();
  let planetScore = 0.52;

  const rawRulers = Array.isArray(astroProfile.rulingPlanets)
    ? astroProfile.rulingPlanets
    : typeof astroProfile.planetaryRuler === "string"
      ? [astroProfile.planetaryRuler]
      : [];

  if (rawRulers.length > 0) {
    const rulers = rawRulers.map((r) => String(r).toLowerCase());
    const matchesHour = Boolean(hourRuler && rulers.includes(hourRuler));
    const matchesDay = rulers.includes(dayRuler);
    if (matchesHour && matchesDay) planetScore = 1.0;
    else if (matchesHour) planetScore = 0.92;
    else if (matchesDay) planetScore = 0.82;
    else planetScore = 0.48;
  }

  return zodiacScore * 0.55 + planetScore * 0.45;
}

function computeLunarAlignment(
  astroProfile: Record<string, unknown> | undefined,
  lunarPhase: string | undefined,
  ingElementals: ElementalProperties,
): number {
  if (!lunarPhase) return 0.55;
  const phaseKey = lunarPhase.toLowerCase().replace(/\s+/g, "_");
  const lpm = astroProfile?.lunarPhaseModifiers;
  if (isRec(lpm)) {
    const hit = lpm[phaseKey] ?? lpm[lunarPhase] ?? lpm[lunarPhase.toLowerCase()];
    if (isRec(hit)) {
      const pot = hit.potencyMultiplier;
      if (typeof pot === "number") {
        return 0.5 + 0.5 * Math.min(1, Math.max(0, pot));
      }
      return 0.78;
    }
  }

  // Fallback natural lunar-cycle elemental affinity:
  // New/waning phases resonate with grounding Earth/Water; waxing/full phases resonate with expansive Fire/Air/Water.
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

function computeDiurnalAlignment(
  qualities: unknown,
  kineticsImpact: unknown,
  ingElementals: ElementalProperties,
  isDaytime: boolean | undefined,
): number {
  if (isDaytime === undefined) return 0.55;

  const elemThermal = (ingElementals.Fire + ingElementals.Air * 0.5) - (ingElementals.Water + ingElementals.Earth * 0.4);
  const thermalDirectionVal = isRec(kineticsImpact) ? kineticsImpact.thermalDirection : undefined;
  const dir =
    typeof thermalDirectionVal === "number"
      ? thermalDirectionVal
      : elemThermal * 0.35;

  const rawThermal = isDaytime
    ? dir >= 0
      ? 0.55 + Math.min(0.45, dir * 1.5)
      : 0.55 + dir * 0.8
    : dir <= 0
      ? 0.55 + Math.min(0.45, -dir * 1.5)
      : 0.55 - dir * 0.8;
  const thermalScore = Math.max(0.15, Math.min(1, rawThermal));

  let qualityScore = 0.55;
  if (Array.isArray(qualities) && qualities.length > 0) {
    const tags = qualities.map((q) => String(q).toLowerCase());
    const warming = tags.some((q) => /warm|hot|pungent|bright|crisp|aromatic|spicy|toasty/.test(q));
    const cooling = tags.some((q) => /cool|cold|soothing|hydrating|creamy|rich|nourishing|grounding/.test(q));
    if (isDaytime) {
      if (warming && !cooling) qualityScore = 0.95;
      else if (cooling && !warming) qualityScore = 0.45;
      else qualityScore = 0.72;
    } else {
      if (cooling && !warming) qualityScore = 0.95;
      else if (warming && !cooling) qualityScore = 0.45;
      else qualityScore = 0.72;
    }
  }

  return thermalScore * 0.55 + qualityScore * 0.45;
}

/**
 * Deterministic FNV-1a hash mapped to [-1, +1] for subtle hourly rotation so
 * tied candidates never freeze in static insertion order.
 */
function deterministicRotationJitter(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

export interface ScoredIngredientResult {
  score: number;
  breakdown: ScoreBreakdown;
  isInSeason: boolean;
  dominantElement: "Fire" | "Water" | "Earth" | "Air";
}

function capitalizeWord(word: string): string {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Concise 1-line explanation of why an ingredient matches the current transit
 * and season, built solely from live computed breakdown scores.
 */
export function buildMatchRationale(
  result: Pick<ScoredIngredientResult, "dominantElement" | "breakdown" | "isInSeason">,
  ctx: Pick<
    MomentScoringContext,
    "currentElementals" | "hourRuler" | "zodiacSign" | "isDaytime" | "date"
  >,
): string {
  const parts: string[] = [];
  const targetDominant = getDominantElementKey(ctx.currentElementals);
  parts.push(
    result.dominantElement === targetDominant
      ? `${result.dominantElement} transit`
      : `${result.dominantElement} balance`,
  );

  if (ctx.hourRuler && result.breakdown.astrological >= 0.56) {
    parts.push(`${capitalizeWord(ctx.hourRuler)} hour`);
  } else if (ctx.zodiacSign && result.breakdown.astrological >= 0.56) {
    parts.push(`${capitalizeWord(ctx.zodiacSign)} sky`);
  } else if (result.breakdown.diurnal >= 0.8) {
    parts.push(ctx.isDaytime === false ? "Evening warmth" : "Daytime vitality");
  }

  if (result.isInSeason) {
    parts.push(`Peak ${getCurrentCulinarySeason(ctx.date ?? new Date())}`);
  }

  return parts.join(" · ");
}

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

/**
 * Score a single ingredient against the live astrological/culinary moment.
 */
export function scoreIngredientForMoment(
  ingredient: ScoreableIngredient,
  ctx: MomentScoringContext,
): ScoredIngredientResult {
  const now = ctx.date ?? new Date();
  const ingEl = normalizeSimplex(ingredient.elementalProperties);
  const targetEl = contrastAmplifyElementals(ctx.currentElementals, 1.85);

  // Bhattacharyya fidelity on the probability simplex: equals 1.0 iff ingEl === targetEl,
  // penalizing both flat centroid stubs and extreme [1,0,0,0] corner outliers.
  const bhattacharyya = Math.pow(
    Math.sqrt(ingEl.Fire * targetEl.Fire) +
      Math.sqrt(ingEl.Water * targetEl.Water) +
      Math.sqrt(ingEl.Earth * targetEl.Earth) +
      Math.sqrt(ingEl.Air * targetEl.Air),
    2,
  );
  const l1Compat =
    (expCompat(ingEl.Fire, targetEl.Fire, 2.6) +
      expCompat(ingEl.Water, targetEl.Water, 2.6) +
      expCompat(ingEl.Earth, targetEl.Earth, 2.6) +
      expCompat(ingEl.Air, targetEl.Air, 2.6)) /
    4;
  // Leading-element directional resonance so a Fire sky visibly lifts Fire-forward foods
  const dominantTarget = getDominantElementKey(targetEl);
  const directional = Math.min(1, ingEl[dominantTarget] / Math.max(0.22, targetEl[dominantTarget]));
  const elementalScore = bhattacharyya * 0.45 + l1Compat * 0.35 + directional * 0.2;

  const ap = ingredient.alchemicalProperties;
  const rawIngAlch =
    ap &&
    typeof ap.Spirit === "number" &&
    typeof ap.Essence === "number" &&
    typeof ap.Matter === "number" &&
    typeof ap.Substance === "number"
      ? {
          Spirit: ap.Spirit,
          Essence: ap.Essence,
          Matter: ap.Matter,
          Substance: ap.Substance,
        }
      : deriveAlchemicalFromElemental(ingEl);
  const rawSkyAlch = ctx.alchemical ?? deriveAlchemicalFromElemental(targetEl);

  const ingAlch = normalizeAlchemicalProportions(rawIngAlch);
  const skyAlch = normalizeAlchemicalProportions(rawSkyAlch);

  const ingThermo = performAlchemicalAnalysis(ingAlch, ingEl);
  const skyThermo = performAlchemicalAnalysis(skyAlch, targetEl);

  const heatCompat = expCompat(ingThermo.heat, skyThermo.heat, 2.8);
  const entropyCompat = expCompat(ingThermo.entropy, skyThermo.entropy, 2.4);
  const reactivityCompat = expCompat(ingThermo.reactivity, skyThermo.reactivity, 2.0);
  const kMin = Math.min(ingThermo.kalchm, skyThermo.kalchm);
  const kMax = Math.max(ingThermo.kalchm, skyThermo.kalchm);
  const kalchmRatio = kMax > 0 ? kMin / kMax : 0.5;
  // Bounded arctan transform prevents raw Monica spikes (e.g. 65.9) from zeroing scores
  const normIngMonica = Math.atan((ingThermo.monica || 0) / 8) / (Math.PI / 2);
  const normSkyMonica = Math.atan((skyThermo.monica || 0) / 8) / (Math.PI / 2);
  const monicaCompat = expCompat(normIngMonica, normSkyMonica, 1.6);

  const thermoScore =
    heatCompat * 0.26 +
    entropyCompat * 0.22 +
    reactivityCompat * 0.2 +
    kalchmRatio * 0.17 +
    monicaCompat * 0.15;

  const ingKin = calculateKineticProperties(ingAlch, ingEl, ingThermo);
  const skyKin = calculateKineticProperties(skyAlch, targetEl, skyThermo);
  const kineticScore =
    expCompat(ingKin.power, skyKin.power, 2.0) * 0.6 +
    expCompat(ingKin.forceMagnitude, skyKin.forceMagnitude, 1.0) * 0.4;

  const astroProfile = isRec(ingredient.astrologicalProfile)
    ? ingredient.astrologicalProfile
    : undefined;
  const astrologicalScore = computeAstrologicalAlignment(astroProfile, ctx, now);
  const lunarScore = computeLunarAlignment(astroProfile, ctx.lunarPhase, ingEl);
  const diurnalScore = computeDiurnalAlignment(
    ingredient.qualities,
    ingredient.kineticsImpact,
    ingEl,
    ctx.isDaytime,
  );

  const seasonData = ingredient.seasonality ?? ingredient.season;
  const currentSeason = getCurrentCulinarySeason(now);
  const seasonalEval = evaluateSeasonality(seasonData, currentSeason);

  const geometricCore = Math.pow(
    Math.max(elementalScore, 0.08) *
      Math.max(thermoScore, 0.08) *
      Math.max(kineticScore, 0.08),
    1 / 3,
  );

  const weighted =
    elementalScore * 0.26 +
    thermoScore * 0.18 +
    kineticScore * 0.1 +
    astrologicalScore * 0.18 +
    lunarScore * 0.09 +
    diurnalScore * 0.11 +
    seasonalEval.score * 0.08;

  const catDef = findCategoryDefinition(ingredient.category);
  const subLower = (ingredient.subcategory || "").toLowerCase();
  const nameLower = ingredient.name.toLowerCase();
  // Whole/primary culinary ingredients take gentle precedence over prepared doughs or strong spirits on cross-category home shelves
  let primacy = catDef.culinaryWeight;
  if (subLower === "cooking_wine_spirit") {
    primacy *= 0.9;
  } else if (/\b(pastry|dough|crust|buns|rolls|shells|wrappers|biscotti|ladyfingers|crackers|croutons)\b/.test(nameLower)) {
    primacy *= 0.92;
  }
  let composite = (geometricCore * 0.35 + weighted * 0.65) * primacy;

  if (seasonalEval.isPeakInSeason) {
    composite *= 1.045;
  }

  // Deterministic hourly rotation (±1.5%) breaks ties cleanly across hours/days
  const dateSlot = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${Math.floor(now.getUTCHours() / 2)}`;
  const jitter = deterministicRotationJitter(`${dateSlot}:${ctx.hourRuler ?? ""}:${ingredient.name}`) * 0.015;
  const finalScore = Math.max(0.05, Math.min(0.99, Math.pow(Math.max(0.05, composite + jitter), 0.88)));

  return {
    score: finalScore,
    isInSeason: seasonalEval.isPeakInSeason,
    dominantElement: getDominantElementKey(ingEl),
    breakdown: {
      elemental: elementalScore,
      thermodynamic: thermoScore,
      kinetic: kineticScore,
      seasonal: seasonalEval.score,
      astrological: astrologicalScore,
      lunar: lunarScore,
      diurnal: diurnalScore,
      final: finalScore,
    },
  };
}

/**
 * Extract the base culinary family token so near-duplicates ("Mustard Seed Oil"
 * and "Mustard Oil", or "Fresh Mint" and "Mint") don't crowd the same top shelf.
 */
export function ingredientFamilySignature(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(fresh|dried|ground|whole|raw|cooked|toasted|roasted|unsalted|salted|cold|extra|virgin|seed|leaves|leaf|flakes|powder)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(" ").filter(Boolean);
  const lastWord = words[words.length - 1];
  const [firstWord] = words;
  if (!lastWord) return name.toLowerCase();
  if (words.length >= 2 && firstWord && ["oil", "vinegar", "milk", "cheese", "butter", "sauce", "paste", "beans", "rice", "noodles", "flour"].includes(lastWord)) {
    return `${firstWord}_${lastWord}`;
  }
  return lastWord;
}

export interface DiversifyOptions {
  /** Selected category ID, or null when showing cross-category recommendations. */
  selectedCategory?: string | null;
  /** Number of top slots where strict diversity is enforced (defaults to 24). */
  topWindow?: number;
}

/**
 * Reorders `scored` (already sorted descending by `.compatibilityScore` / `.score`)
 * using Maximal Marginal Relevance (MMR) so the top window has:
 *  - Cross-category balance when `selectedCategory` is null (no single category
 *    monopolizes the top 6–21 cards; every major culinary group gets representation).
 *  - Subcategory & ingredient-family diversity within a single category (e.g.
 *    `Mustard Seed Oil` and `Mustard Oil` never sit side-by-side at #1 and #2).
 */
export function diversifyScoredIngredients<
  T extends {
    name: string;
    category?: string;
    subcategory?: string;
    compatibilityScore: number;
    dominantElement?: string;
  },
>(sortedItems: readonly T[], options: DiversifyOptions = {}): T[] {
  const topWindow = Math.min(sortedItems.length, options.topWindow ?? 28);
  if (topWindow <= 1) return [...sortedItems];

  const isSingleCategory = Boolean(options.selectedCategory);
  // Consider top pool of high-scoring candidates for MMR selection, then append remainder in score order
  const poolSize = Math.min(sortedItems.length, Math.max(topWindow * 5, 90));
  const pool = sortedItems.slice(0, poolSize);
  const rest = sortedItems.slice(poolSize);

  const selected: T[] = [];
  const usedIndices = new Set<number>();
  const categoryCounts = new Map<string, number>();
  const subcategoryCounts = new Map<string, number>();
  const familyCounts = new Map<string, number>();
  const elementCounts = new Map<string, number>();

  for (let slot = 0; slot < topWindow; slot++) {
    let bestIdx = -1;
    let bestUtility = -Infinity;

    for (let i = 0; i < pool.length; i++) {
      if (usedIndices.has(i)) continue;
      const candidate = pool[i];
      if (!candidate) continue;
      const catId = findCategoryDefinition(candidate.category).id;
      const subId = (candidate.subcategory || "").toLowerCase();
      const fam = ingredientFamilySignature(candidate.name);
      const elem = candidate.dominantElement ?? "Earth";

      const catSeen = categoryCounts.get(catId) ?? 0;
      const subSeen = subId ? (subcategoryCounts.get(subId) ?? 0) : 0;
      const famSeen = familyCounts.get(fam) ?? 0;
      const elemSeen = elementCounts.get(elem) ?? 0;

      let penalty = 0;
      if (!isSingleCategory) {
        // Strong cross-category diversity: first 10 slots strongly prefer unseen categories
        penalty += catSeen * 0.14;
      } else if (subId) {
        // Within a category: diversify across subcategories (e.g. meat/poultry/seafood/legume/egg)
        penalty += subSeen * 0.08;
      }

      // Prevent duplicate base families (e.g. Mustard Seed Oil + Mustard Oil) in top window
      penalty += famSeen * 0.22;
      // Gentle elemental variety nudge so all 6 cards aren't identical tone when scores are close
      penalty += elemSeen * 0.015;

      const utility = candidate.compatibilityScore - penalty;
      if (utility > bestUtility) {
        bestUtility = utility;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    usedIndices.add(bestIdx);
    const chosen = pool[bestIdx];
    if (!chosen) break;
    selected.push(chosen);

    const catId = findCategoryDefinition(chosen.category).id;
    const subId = (chosen.subcategory || "").toLowerCase();
    const fam = ingredientFamilySignature(chosen.name);
    const elem = chosen.dominantElement ?? "Earth";

    categoryCounts.set(catId, (categoryCounts.get(catId) ?? 0) + 1);
    if (subId) subcategoryCounts.set(subId, (subcategoryCounts.get(subId) ?? 0) + 1);
    familyCounts.set(fam, (familyCounts.get(fam) ?? 0) + 1);
    elementCounts.set(elem, (elementCounts.get(elem) ?? 0) + 1);
  }

  const unchosenFromPool = pool.filter((_, idx) => !usedIndices.has(idx));
  return [...selected, ...unchosenFromPool, ...rest];
}

/**
 * Convenience helper to filter out boilerplate/non-recommendable tokens, score
 * every candidate for `ctx`, and apply MMR diversification.
 */
export function rankRecommendableIngredients(
  candidates: readonly UnifiedIngredient[],
  ctx: MomentScoringContext,
  options: DiversifyOptions & { limit?: number } = {},
): Array<
  UnifiedIngredient & {
    compatibilityScore: number;
    scoreBreakdown: ScoreBreakdown;
    dominantElement: "Fire" | "Water" | "Earth" | "Air";
    isInSeason: boolean;
  }
> {
  const clean = candidates.filter((ing) => !isBoilerplateCoverageIngredient(ing));
  const scored = clean
    .map((ing) => {
      const res = scoreIngredientForMoment(ing, ctx);
      return {
        ...ing,
        compatibilityScore: res.score,
        scoreBreakdown: res.breakdown,
        dominantElement: res.dominantElement,
        isInSeason: res.isInSeason,
      };
    })
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

  const diversified = diversifyScoredIngredients(scored, {
    ...(options.selectedCategory !== undefined ? { selectedCategory: options.selectedCategory } : {}),
    topWindow: options.limit ? Math.max(options.limit, 16) : 28,
  });

  return options.limit ? diversified.slice(0, options.limit) : diversified;
}
