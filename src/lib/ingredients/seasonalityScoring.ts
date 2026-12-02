/**
 * Seasonal Harvest & Planetary Day-Ruler Helpers for Ingredient Scoring
 */

export type SeasonalityInput =
  | string
  | string[]
  | { peak?: string[]; available?: string[]; optimal?: string[] }
  | undefined;

export interface SeasonalEvaluation {
  /** True ONLY when the ingredient has a genuine 1–3 season harvest window including `currentSeason`. */
  isPeakInSeason: boolean;
  /** True when available all year (`all`, `year-round`, or all 4 seasons). */
  isYearRound: boolean;
  /** Compatibility score in [0..1]. */
  score: number;
}

const WEEKDAY_RULERS = [
  "Sun",
  "Moon",
  "Mars",
  "Mercury",
  "Jupiter",
  "Venus",
  "Saturn",
] as const;

/** Determine the meteorological culinary season name for a date. */
export function getCurrentCulinarySeason(
  date: Date = new Date(),
): "spring" | "summer" | "autumn" | "winter" {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

/** Return the classical planetary day ruler for a given date. */
export function getPlanetaryDayRuler(date: Date = new Date()): string {
  return WEEKDAY_RULERS[date.getDay()] ?? "Sun";
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractRawSeasonTokens(seasonality: unknown): string[] {
  if (!seasonality) return [];
  if (typeof seasonality === "string") return seasonality.split(/[,/]+/);
  if (Array.isArray(seasonality)) {
    return seasonality.filter((s): s is string => typeof s === "string");
  }
  if (!isObjectRecord(seasonality)) return [];
  const rawList: string[] = [];
  for (const key of ["peak", "optimal", "available"] as const) {
    const arr = seasonality[key];
    if (!Array.isArray(arr)) continue;
    for (const v of arr) {
      if (typeof v === "string") rawList.push(v);
    }
  }
  return rawList;
}

function canonicalSeasonToken(rawItem: string): string | null {
  const s = rawItem.trim().toLowerCase();
  if (!s) return null;
  if (s === "fall" || s.includes("autumn")) return "autumn";
  if (s.includes("late summer") || s.includes("summer")) return "summer";
  if (s.includes("spring")) return "spring";
  if (s.includes("winter")) return "winter";
  return s;
}

/** Normalize mixed season strings/arrays/objects into canonical lowercase season names. */
export function normalizeSeasonList(seasonality: unknown): string[] {
  const canonical = new Set<string>();
  for (const item of extractRawSeasonTokens(seasonality)) {
    const token = canonicalSeasonToken(item);
    if (token) canonical.add(token);
  }
  return [...canonical];
}

/** Evaluate whether an ingredient is genuinely peak-in-season vs year-round pantry stock. */
export function evaluateSeasonality(
  seasonality: unknown,
  currentSeason: string = getCurrentCulinarySeason(),
): SeasonalEvaluation {
  const normalized = normalizeSeasonList(seasonality);
  if (normalized.length === 0) {
    return { isPeakInSeason: false, isYearRound: true, score: 0.65 };
  }
  const target = currentSeason.toLowerCase() === "fall" ? "autumn" : currentSeason.toLowerCase();
  const hasAllFour = ["spring", "summer", "autumn", "winter"].every((s) => normalized.includes(s));
  const isYearRound =
    hasAllFour ||
    normalized.includes("all") ||
    normalized.includes("year-round") ||
    normalized.includes("varies by variety");

  if (isYearRound) {
    return { isPeakInSeason: false, isYearRound: true, score: 0.68 };
  }
  if (normalized.includes(target)) {
    const specificityBonus = normalized.length === 1 ? 1.0 : normalized.length === 2 ? 0.97 : 0.93;
    return { isPeakInSeason: true, isYearRound: false, score: specificityBonus };
  }
  return { isPeakInSeason: false, isYearRound: false, score: 0.42 };
}
