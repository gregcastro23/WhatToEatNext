/**
 * Observer-Meridian Time & Sky Sect Resolver (`America/New_York`).
 *
 * Anchors hour, weekday, planetary day, Chaldean planetary hour, culinary
 * season, and solar sect to `NEW_YORK_OBSERVER` via zero-dependency
 * `Intl.DateTimeFormat` + `isNewYorkSkyDiurnalLite` so Linux CI (`TZ=UTC`),
 * Vercel, Railway, and local development agree identically without importing
 * `astronomy-engine` into client route bundles.
 */

import type { Season } from "@/types/alchemy";
import { isNewYorkSkyDiurnalLite } from "@/utils/astrology/observerSolarSect";

export type CulinarySeason = "spring" | "summer" | "autumn" | "winter";

export interface MethodObserverContext {
  hour: number;
  weekday: string;
  planetaryDay: string;
  planetaryHour: string;
  season: CulinarySeason;
  legacySeason: Season;
  isDiurnal: boolean;
}

const CHALDEAN_ORDER: readonly string[] = [
  "Saturn",
  "Jupiter",
  "Mars",
  "Sun",
  "Venus",
  "Mercury",
  "Moon",
];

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

function seasonFromMonth(month1Based: number): CulinarySeason {
  if (month1Based >= 3 && month1Based <= 5) return "spring";
  if (month1Based >= 6 && month1Based <= 8) return "summer";
  if (month1Based >= 9 && month1Based <= 11) return "autumn";
  return "winter";
}

export function normalizeCulinarySeason(
  raw?: string | null,
  now: Date = new Date(),
): CulinarySeason {
  if (raw) {
    const lower = raw.trim().toLowerCase();
    if (lower === "fall" || lower === "autumn") return "autumn";
    if (lower === "spring" || lower === "summer" || lower === "winter") {
      return lower;
    }
  }
  return extractMethodObserverContext(now).season;
}

export function resolvePlanetaryHourForDay(dayRuler: string, hour: number): string {
  const idx = CHALDEAN_ORDER.indexOf(dayRuler);
  const start = idx < 0 ? 0 : idx;
  return CHALDEAN_ORDER[(start + hour) % CHALDEAN_ORDER.length] ?? "Sun";
}

export function extractMethodObserverContext(
  now: Date = new Date(),
): MethodObserverContext {
  const parts = OBSERVER_FORMATTER.formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const rawMonth = Number(parts.find((p) => p.type === "month")?.value ?? "1");
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
  const hour = Number.isFinite(rawHour) ? ((rawHour % 24) + 24) % 24 : 12;
  const month = Number.isFinite(rawMonth) ? rawMonth : 1;
  const planetaryDay = WEEKDAY_TO_PLANET[weekday] ?? "Sun";
  const season = seasonFromMonth(month);
  const legacySeason: Season = season === "autumn" ? "fall" : season;

  return {
    hour,
    weekday,
    planetaryDay,
    planetaryHour: resolvePlanetaryHourForDay(planetaryDay, hour),
    season,
    legacySeason,
    isDiurnal: isNewYorkSkyDiurnalLite(now),
  };
}
