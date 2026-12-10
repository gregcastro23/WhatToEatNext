/**
 * Planetary position extraction and diurnal/nocturnal sect resolution for `backfillEsmsV2`.
 */

import type { PlanetaryPosition } from "@/services/RealAlchemizeService";
import { getAccuratePlanetaryPositions, isCurrentSkyDiurnal } from "@/utils/astrology/positions";
import { parseNatalPositions } from "@/utils/fullChartMonica";
import { isSectDiurnalForBirth } from "@/utils/planetaryAlchemyMapping";

export function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function readStr(rec: Record<string, unknown>, key: string): string | null {
  const v = Reflect.get(rec, key);
  return typeof v === "string" && v.trim().length > 0 ? v.trim() : null;
}

export function readNum(rec: Record<string, unknown>, key: string): number | null {
  const v = Reflect.get(rec, key);
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function parseBirthInstant(
  birthData: unknown,
  fallbackInstant?: Date | string | null,
): Date | null {
  if (fallbackInstant instanceof Date && Number.isFinite(fallbackInstant.getTime())) {
    return fallbackInstant;
  }
  if (typeof fallbackInstant === "string") {
    const parsedFallback = new Date(fallbackInstant);
    if (Number.isFinite(parsedFallback.getTime())) return parsedFallback;
  }
  if (!isRecord(birthData)) return null;
  const iso = readStr(birthData, "utcInstant") ?? readStr(birthData, "dateTime");
  if (iso) {
    const d = new Date(iso);
    if (Number.isFinite(d.getTime())) return d;
  }
  const dateStr = readStr(birthData, "date");
  const timeStr = readStr(birthData, "time") ?? "12:00";
  if (!dateStr) return null;
  const hhmm = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  const d = new Date(`${dateStr}T${hhmm}Z`);
  return Number.isFinite(d.getTime()) ? d : null;
}

function resolveBirthCoords(birthData: unknown): { lat: number; lon: number } | null {
  if (!isRecord(birthData)) return null;
  const lat = readNum(birthData, "latitude");
  const lon = readNum(birthData, "longitude");
  if (lat !== null && lon !== null) return { lat, lon };
  const loc = Reflect.get(birthData, "location");
  if (typeof loc !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(loc);
    if (!isRecord(parsed)) return null;
    const pLat = readNum(parsed, "lat") ?? readNum(parsed, "latitude");
    const pLon = readNum(parsed, "lon") ?? readNum(parsed, "longitude");
    return pLat !== null && pLon !== null ? { lat: pLat, lon: pLon } : null;
  } catch {
    return null;
  }
}

export function resolveChartSect(
  birthData: unknown,
  usersProfile: unknown,
  natalChart: unknown,
  instant: Date | null,
): boolean {
  if (isRecord(usersProfile)) {
    const alch = Reflect.get(usersProfile, "alchemicalState");
    const meta = isRecord(alch) ? Reflect.get(alch, "metadata") : null;
    const isDiurnal = isRecord(meta) ? Reflect.get(meta, "isDiurnal") : null;
    if (typeof isDiurnal === "boolean") return isDiurnal;
  }
  if (isRecord(natalChart)) {
    const isDay = Reflect.get(natalChart, "isDaytime");
    if (typeof isDay === "boolean") return isDay;
  }
  const coords = resolveBirthCoords(birthData);
  if (instant && coords) {
    return isSectDiurnalForBirth({
      dateTime: instant.toISOString(),
      utcInstant: instant.toISOString(),
      latitude: coords.lat,
      longitude: coords.lon,
    });
  }
  return instant ? isCurrentSkyDiurnal(instant) : true;
}

function attachKinematics(
  positions: Record<string, PlanetaryPosition>,
  instant: Date | null,
): Record<string, PlanetaryPosition> {
  if (!instant) return positions;
  try {
    const ephem = getAccuratePlanetaryPositions(instant);
    const out: Record<string, PlanetaryPosition> = {};
    for (const [body, pos] of Object.entries(positions)) {
      const matchKey = Object.keys(ephem).find((k) => k.toLowerCase() === body.toLowerCase());
      const match = matchKey ? ephem[matchKey] : undefined;
      out[body] = {
        ...pos,
        ...(typeof pos.longitudeSpeed === "number"
          ? { longitudeSpeed: pos.longitudeSpeed }
          : typeof match?.longitudeSpeed === "number"
            ? { longitudeSpeed: match.longitudeSpeed }
            : {}),
        ...(typeof pos.distance === "number"
          ? { distance: pos.distance }
          : typeof match?.distance === "number"
            ? { distance: match.distance }
            : {}),
      };
    }
    return out;
  } catch {
    return positions;
  }
}

const SIGN_LIST = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

function extractPlanetEntry(
  item: Record<string, unknown>,
  fallbackName: string,
): { name: string; position: PlanetaryPosition } | null {
  const name = readStr(item, "name") ?? fallbackName;
  const signRaw = readStr(item, "sign");
  const posNum = readNum(item, "position") ?? readNum(item, "exactLongitude");
  const degNum = readNum(item, "degree");
  if (!name || !signRaw || (posNum === null && degNum === null)) return null;
  const signLower = signRaw.trim().toLowerCase();
  const signIdx = SIGN_LIST.indexOf(signLower);
  if (signIdx < 0) return null;
  const exactLongitude = posNum ?? (signIdx * 30 + (degNum ?? 0));
  const lonSpeed = readNum(item, "longitudeSpeed");
  const dist = readNum(item, "distance");
  return {
    name,
    position: {
      sign: signLower,
      degree: degNum ?? (((exactLongitude % 30) + 30) % 30),
      minute: readNum(item, "minute") ?? 0,
      exactLongitude,
      isRetrograde: Boolean(Reflect.get(item, "isRetrograde") ?? Reflect.get(item, "retrograde")),
      ...(lonSpeed !== null ? { longitudeSpeed: lonSpeed } : {}),
      ...(dist !== null ? { distance: dist } : {}),
    },
  };
}

function positionsFromChartPlanets(natalChart: unknown): Record<string, PlanetaryPosition> {
  if (!isRecord(natalChart)) return {};
  const planets = Reflect.get(natalChart, "planets");
  const out: Record<string, PlanetaryPosition> = {};
  if (Array.isArray(planets)) {
    for (const item of planets) {
      if (!isRecord(item)) continue;
      const parsed = extractPlanetEntry(item, "");
      if (parsed) out[parsed.name] = parsed.position;
    }
    return out;
  }
  if (isRecord(planets)) {
    for (const [body, item] of Object.entries(planets)) {
      if (!isRecord(item)) continue;
      const parsed = extractPlanetEntry(item, body);
      if (parsed) out[parsed.name] = parsed.position;
    }
  }
  return out;
}

export function extractChartPositions(
  natalChart: unknown,
  natalPositions: unknown,
  instant: Date | null,
): Record<string, PlanetaryPosition> {
  const fromChart = positionsFromChartPlanets(natalChart);
  const fromPositions = parseNatalPositions(natalPositions) ?? {};
  const base = Object.keys(fromChart).length >= 5 ? fromChart : fromPositions;
  return attachKinematics(base, instant);
}
