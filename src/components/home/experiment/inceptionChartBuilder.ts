/**
 * Live ephemeris fetcher and immutable Inception Chart snapshot builder
 * using zero-dependency `readJson` wire parsers (zero `zod`, zero `as` casts).
 */

import { readJson } from "@/lib/api/json";
import {
  parseLivePlanetaryWire,
  parseLiveQuantitiesWire,
} from "@/lib/api/parsers/vesselExperimentWireParser";
import type { PlanetaryPosition } from "@/types/celestial";
import { resolvePlanetLongitude, toChartZodiacSign } from "@/utils/chartRendering";
import type {
  ElementValues,
  EsmsCatalystAxis,
  EsmsValues,
  InceptionChartSnapshot,
  InceptionPlanetPlacement,
} from "./experimentTypes";

const PLANET_ORDER = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
] as const;

const FALLBACK_RULERS = [
  "Sun",
  "Venus",
  "Mercury",
  "Moon",
  "Saturn",
  "Jupiter",
  "Mars",
] as const;

export interface LiveExperimentSky {
  readonly isDiurnal: boolean;
  readonly source: "live-ephemeris" | "context-ephemeris";
  readonly esms: EsmsValues;
  readonly elements: ElementValues;
  readonly placements: readonly InceptionPlanetPlacement[];
}

const DEFAULT_ESMS: EsmsValues = { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 };
const DEFAULT_ELEMENTS: ElementValues = { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };

export function computePlanetaryHourLabel(date: Date, contextHour?: string): string {
  if (contextHour && contextHour.trim().length > 0) return contextHour.trim();
  const idx = (((date.getHours() - 6) % 7) + 7) % 7;
  return FALLBACK_RULERS[idx] ?? "Sun";
}

export function findDominantEsmsAxis(esms: EsmsValues): EsmsCatalystAxis {
  const candidates: ReadonlyArray<{ readonly axis: EsmsCatalystAxis; readonly value: number }> = [
    { axis: "Spirit", value: esms.Spirit },
    { axis: "Essence", value: esms.Essence },
    { axis: "Matter", value: esms.Matter },
    { axis: "Substance", value: esms.Substance },
  ];
  let best: EsmsCatalystAxis = "Spirit";
  let bestVal = -Infinity;
  for (const item of candidates) {
    if (item.value > bestVal) {
      bestVal = item.value;
      best = item.axis;
    }
  }
  return best;
}

export function normalizePlacementsFromMap(
  map: Record<string, PlanetaryPosition>,
): InceptionPlanetPlacement[] {
  const out: InceptionPlanetPlacement[] = [];
  for (const planet of PLANET_ORDER) {
    const pos = map[planet];
    if (!pos?.sign) continue;
    const sign = toChartZodiacSign(pos.sign);
    const degRaw = typeof pos.degree === "number" && Number.isFinite(pos.degree) ? pos.degree : 0;
    const degree = Math.floor(degRaw);
    const minute =
      typeof pos.minute === "number" && Number.isFinite(pos.minute)
        ? Math.floor(pos.minute)
        : Math.floor((degRaw - degree) * 60);
    const exactLongitude = resolvePlanetLongitude({
      ...pos,
      sign,
      degree,
      minute,
    });
    out.push({
      planet,
      sign,
      degree,
      minute,
      exactLongitude,
      isRetrograde: Boolean(pos.isRetrograde),
    });
  }
  return out;
}

async function parseLivePlanetaryResponse(
  res: Response,
  fallbackDiurnal: boolean,
): Promise<{ readonly isDiurnal: boolean; readonly placements: InceptionPlanetPlacement[] }> {
  if (!res.ok) return { isDiurnal: fallbackDiurnal, placements: [] };
  const parsed = await readJson(res, parseLivePlanetaryWire);
  const map: Record<string, PlanetaryPosition> = {};
  for (const row of parsed.planets) {
    map[row.name] = {
      sign: toChartZodiacSign(row.position.sign),
      degree: row.position.degree,
      ...(row.position.minute !== undefined ? { minute: row.position.minute } : {}),
      ...(row.position.exactLongitude !== undefined ? { exactLongitude: row.position.exactLongitude } : {}),
      ...(row.position.isRetrograde !== undefined ? { isRetrograde: row.position.isRetrograde } : {}),
    };
  }
  return {
    isDiurnal: parsed.isDiurnal ?? fallbackDiurnal,
    placements: normalizePlacementsFromMap(map),
  };
}

export async function fetchLiveExperimentSky(): Promise<LiveExperimentSky | null> {
  if (typeof fetch !== "function") return null;
  try {
    const [planetsRes, quantitiesRes] = await Promise.all([
      fetch("/api/alchm-quantities/planetary", { cache: "no-store" }),
      fetch("/api/alchm-quantities", { cache: "no-store" }),
    ]);
    const fallbackDiurnal = new Date().getHours() >= 6 && new Date().getHours() < 18;
    const { isDiurnal, placements } = await parseLivePlanetaryResponse(planetsRes, fallbackDiurnal);
    const hasLivePlacements = placements.length > 0;
    let esms: EsmsValues = DEFAULT_ESMS;
    let elements: ElementValues = DEFAULT_ELEMENTS;
    if (quantitiesRes.ok) {
      const q = await readJson(quantitiesRes, parseLiveQuantitiesWire);
      if (q.quantities) esms = q.quantities;
      if (q.elementalBalance) elements = q.elementalBalance;
    }
    if (!hasLivePlacements && !quantitiesRes.ok) return null;
    return { isDiurnal, source: hasLivePlacements ? "live-ephemeris" : "context-ephemeris", esms, elements, placements };
  } catch {
    return null;
  }
}

function resolveFallbackDiurnal(now: Date, contextIsDiurnal?: boolean): boolean {
  return contextIsDiurnal ?? (now.getHours() >= 6 && now.getHours() < 18);
}

export function buildInceptionChartSnapshot(opts: {
  readonly now: Date;
  readonly liveSky: LiveExperimentSky | null;
  readonly fallbackPositions?: Record<string, PlanetaryPosition>;
  readonly contextPlanetaryHour?: string;
  readonly contextIsDiurnal?: boolean;
}): InceptionChartSnapshot {
  const { now, liveSky, fallbackPositions, contextPlanetaryHour, contextIsDiurnal } = opts;
  const hasLive = liveSky !== null && liveSky.placements.length > 0;
  const placements = hasLive ? liveSky.placements : fallbackPositions ? normalizePlacementsFromMap(fallbackPositions) : [];
  const esms = liveSky?.esms ?? DEFAULT_ESMS;
  const elements = liveSky?.elements ?? DEFAULT_ELEMENTS;
  return {
    capturedAtIso: now.toISOString(),
    isDiurnal: liveSky?.isDiurnal ?? resolveFallbackDiurnal(now, contextIsDiurnal),
    planetaryHour: computePlanetaryHourLabel(now, contextPlanetaryHour),
    dominantSkyAxis: findDominantEsmsAxis(esms),
    source: hasLive ? "live-ephemeris" : "context-ephemeris",
    esms,
    elements,
    placements,
  };
}

export function inceptionPlacementsToChartRecord(
  placements: readonly InceptionPlanetPlacement[],
): Record<string, PlanetaryPosition> {
  const out: Record<string, PlanetaryPosition> = {};
  for (const p of placements) {
    out[p.planet] = {
      sign: toChartZodiacSign(p.sign),
      degree: p.degree,
      minute: p.minute,
      exactLongitude: p.exactLongitude,
      isRetrograde: p.isRetrograde,
    };
  }
  return out;
}
