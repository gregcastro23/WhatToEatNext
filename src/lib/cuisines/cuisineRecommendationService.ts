/**
 * Server-side orchestrator for the Cuisine Recommender v2 API (`v=2`).
 *
 * Parses query parameters (`bias`, `esms`, `lowSodium`, `strictLowSodium`,
 * `highProtein`, `lighterCalorie`, `quick`, `diets`, `season`), reads live
 * astronomy/sky context, runs the coupled scoring engine, and caches results
 * in a bounded 64-entry LRU map keyed by 5-minute sky bucket + params.
 */

import type { EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import {
  getAccuratePlanetaryPositions,
  isCurrentSkyDiurnal,
} from "@/utils/astrology/positions";
import { deriveLiveSkyQuantities } from "@/utils/liveSkyQuantities";
import { calculateElementalInfluences } from "@/utils/recommendation/ingredientRecommendation";
import { getCuisineCatalogSnapshot } from "./cuisineCatalogSnapshot";
import {
  scoreCuisineOverhaul,
  type CuisineScoringContext,
  type SkyPlanetReading,
} from "./cuisineScoringEngine";
import {
  EMPTY_CUISINE_FILTERS,
  type ActiveCuisineFilters,
} from "./scoreScale";
import type { CuisineOverhaulWireResponse, ElementalShareVector } from "./types";

const CHALDEAN_ORDER: readonly string[] = [
  "Saturn",
  "Jupiter",
  "Mars",
  "Sun",
  "Venus",
  "Mercury",
  "Moon",
];

const CACHE_WINDOW_MS = 300_000;
const MAX_CACHE_ENTRIES = 64;
const responseCache = new Map<string, CuisineOverhaulWireResponse>();

const OBSERVER_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  month: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});

const WEEKDAY_TO_PLANET: Readonly<Record<string, string>> = {
  Sun: "Sun",
  Mon: "Moon",
  Tue: "Mars",
  Wed: "Mercury",
  Thu: "Jupiter",
  Fri: "Venus",
  Sat: "Saturn",
};

function seasonFromMonth(month1Based: number): "spring" | "summer" | "autumn" | "winter" {
  if (month1Based >= 3 && month1Based <= 5) return "spring";
  if (month1Based >= 6 && month1Based <= 8) return "summer";
  if (month1Based >= 9 && month1Based <= 11) return "autumn";
  return "winter";
}

/** Extract New York observer hour, planetary day, and culinary season independent of host TZ. */
export function extractObserverCalendar(now: Date): {
  hour: number;
  planetaryDay: string;
  season: "spring" | "summer" | "autumn" | "winter";
} {
  const parts = OBSERVER_FORMATTER.formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "1");
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
  return {
    hour: Number.isFinite(rawHour) ? ((rawHour % 24) + 24) % 24 : 12,
    planetaryDay: WEEKDAY_TO_PLANET[weekday] ?? "Sun",
    season: seasonFromMonth(Number.isFinite(month) ? month : 1),
  };
}

function parseQuad(raw: string | null): readonly [number, number, number, number] | null {
  if (!raw) return null;
  const parts = raw.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }
  const [a, b, c, d] = parts;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return null;
  }
  const sum = a + b + c + d;
  if (!(sum > 0)) return null;
  return [a / sum, b / sum, c / sum, d / sum];
}

function parseUserBias(raw: string | null): ElementalShareVector | null {
  const quad = parseQuad(raw);
  if (!quad) return null;
  return { Fire: quad[0], Earth: quad[1], Air: quad[2], Water: quad[3] };
}

function parseUserEsms(raw: string | null): EsmsQuantities | null {
  const quad = parseQuad(raw);
  if (!quad) return null;
  return { spirit: quad[0], essence: quad[1], matter: quad[2], substance: quad[3] };
}

function isTruthyParam(value: string | null): boolean {
  return value === "1" || value === "true";
}

function parseFilters(params: URLSearchParams): ActiveCuisineFilters {
  const dietsRaw = (params.get("diets") ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const dietSet = new Set(dietsRaw);

  return {
    ...EMPTY_CUISINE_FILTERS,
    lowSodium: isTruthyParam(params.get("lowSodium")),
    strictLowSodium: isTruthyParam(params.get("strictLowSodium")),
    highProtein: isTruthyParam(params.get("highProtein")),
    lighterCalorie: isTruthyParam(params.get("lighterCalorie")),
    quick: isTruthyParam(params.get("quick")),
    vegan: isTruthyParam(params.get("vegan")) || dietSet.has("vegan"),
    vegetarian: isTruthyParam(params.get("vegetarian")) || dietSet.has("vegetarian"),
    glutenFree:
      isTruthyParam(params.get("glutenFree")) ||
      dietSet.has("glutenfree") ||
      dietSet.has("gluten-free"),
    dairyFree:
      isTruthyParam(params.get("dairyFree")) ||
      dietSet.has("dairyfree") ||
      dietSet.has("dairy-free"),
  };
}

function resolvePlanetaryHour(dayRuler: string, hour: number): string {
  const idx = CHALDEAN_ORDER.indexOf(dayRuler);
  const start = idx === -1 ? 0 : idx;
  return CHALDEAN_ORDER[(start + hour) % CHALDEAN_ORDER.length] ?? "Sun";
}

function normalizeSeasonParam(raw: string | null, fallbackSeason: string): string {
  if (!raw) return fallbackSeason;
  const lower = raw.trim().toLowerCase();
  if (lower === "fall") return "autumn";
  if (
    lower === "spring" ||
    lower === "summer" ||
    lower === "autumn" ||
    lower === "winter"
  ) {
    return lower;
  }
  return fallbackSeason;
}

function extractSkyPositions(now: Date): {
  positions: ReturnType<typeof getAccuratePlanetaryPositions>;
  alignment: Record<string, { sign: string; degree: number }>;
  planetaryPositions: Record<string, SkyPlanetReading>;
} {
  const positions = getAccuratePlanetaryPositions(now);
  const alignment: Record<string, { sign: string; degree: number }> = {};
  const planetaryPositions: Record<string, SkyPlanetReading> = {};

  for (const [planet, raw] of Object.entries(positions)) {
    const sign = typeof raw.sign === "string" ? raw.sign : "aries";
    const degree = typeof raw.degree === "number" ? raw.degree : 0;
    alignment[planet] = { sign, degree };
    planetaryPositions[planet] = {
      sign,
      isRetrograde: raw.isRetrograde === true,
    };
  }
  return { positions, alignment, planetaryPositions };
}

function buildSkyContext(
  now: Date,
  params: URLSearchParams,
): CuisineScoringContext {
  const { positions, alignment, planetaryPositions } = extractSkyPositions(now);
  const skyRaw = calculateElementalInfluences(alignment);
  const skyElementals: ElementalShareVector = {
    Fire: Number(skyRaw.Fire) || 0.25,
    Water: Number(skyRaw.Water) || 0.25,
    Earth: Number(skyRaw.Earth) || 0.25,
    Air: Number(skyRaw.Air) || 0.25,
  };

  const isDiurnal = isCurrentSkyDiurnal(now);
  const rawSkyEsms = deriveLiveSkyQuantities(positions, isDiurnal);
  const skyEsms: EsmsQuantities = rawSkyEsms
    ? {
        spirit: rawSkyEsms.Spirit,
        essence: rawSkyEsms.Essence,
        matter: rawSkyEsms.Matter,
        substance: rawSkyEsms.Substance,
      }
    : { spirit: 0.25, essence: 0.25, matter: 0.25, substance: 0.25 };

  const calendar = extractObserverCalendar(now);

  return {
    skyElementals,
    skyEsms,
    planetaryPositions,
    planetaryHour: resolvePlanetaryHour(calendar.planetaryDay, calendar.hour),
    planetaryDay: calendar.planetaryDay,
    season: normalizeSeasonParam(params.get("season"), calendar.season),
    isDiurnal,
    hour: calendar.hour,
    userElementalBias: parseUserBias(params.get("bias")),
    userNatalEsms: parseUserEsms(params.get("esms")),
  };
}

function canonicalCacheKey(
  bucket: number,
  params: URLSearchParams,
  filters: ActiveCuisineFilters,
): string {
  const active = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .join(",");
  return `${bucket}|b=${params.get("bias") ?? ""}|e=${params.get("esms") ?? ""}|s=${params.get("season") ?? ""}|f=${active}`;
}

/**
 * Compute and return the v2 cuisine overhaul recommendations payload.
 */
export async function getCuisineOverhaulRecommendations(
  params: URLSearchParams,
  now: Date = new Date(),
): Promise<CuisineOverhaulWireResponse> {
  const filters = parseFilters(params);
  const bucket = Math.floor(now.getTime() / CACHE_WINDOW_MS);
  const key = canonicalCacheKey(bucket, params, filters);

  const cached = responseCache.get(key);
  if (cached) {
    responseCache.delete(key);
    responseCache.set(key, cached);
    return cached;
  }

  const snapshot = await getCuisineCatalogSnapshot();
  const ctx = buildSkyContext(now, params);
  const result: CuisineOverhaulWireResponse = {
    ...scoreCuisineOverhaul(snapshot, ctx, filters),
    calculatedAt: now.toISOString(),
  };

  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest !== undefined) responseCache.delete(oldest);
  }
  responseCache.set(key, result);
  return result;
}
