/**
 * Synchronous client-side Big-3 + Elemental Balance preview for the birth
 * chart editor modal. Uses astronomy-engine + the repo's canonical
 * `natalBodiesFromRawPositions` & `aggregateEnhancedZodiacElementals`.
 *
 * Never fabricates fallback signs or positions — returns `null` if any
 * input is incomplete, placeholder, or astronomically unusable.
 */

import * as Astronomy from "astronomy-engine";
import { natalBodiesFromRawPositions, type RawBodyPosition } from "@/lib/astrology/natalBodies";
import type { Element, ElementalProperties, Modality, Planet, ZodiacSignType } from "@/types/natalChart";
import {
  computeBirthMomentOffset,
  isPlaceholderCoordinates,
  parseWallClockParts,
} from "@/utils/astrology/birthDisplay";
import { wallClockInputToIso } from "@/utils/astrology/ianaZone";
import { getAccuratePlanetaryPositions } from "@/utils/astrology/positions";
import {
  aggregateEnhancedZodiacElementals,
  getDominantElement,
  isSectDiurnalForBirth,
} from "@/utils/planetaryAlchemyMapping";

export interface ClientNatalPreview {
  sunSign: ZodiacSignType;
  sunDegree: number;
  moonSign: ZodiacSignType;
  moonDegree: number;
  risingSign: ZodiacSignType;
  risingDegree: number;
  dominantElement: Element;
  dominantModality: Modality;
  elementalBalance: ElementalProperties;
  isDiurnal: boolean;
}

const ZODIAC_SIGNS: readonly ZodiacSignType[] = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

const SIGN_TO_MODALITY: Record<ZodiacSignType, Modality> = {
  aries: "Cardinal", cancer: "Cardinal", libra: "Cardinal", capricorn: "Cardinal",
  taurus: "Fixed", leo: "Fixed", scorpio: "Fixed", aquarius: "Fixed",
  gemini: "Mutable", virgo: "Mutable", sagittarius: "Mutable", pisces: "Mutable",
};

function computeAscendant(instant: Date, latitude: number, longitude: number): RawBodyPosition | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) >= 89.9) return null;

  try {
    const astroTime = new Astronomy.AstroTime(instant);
    const gmst = Astronomy.SiderealTime(astroTime);
    const lstHours = (((gmst + longitude / 15) % 24) + 24) % 24;
    const lstRad = (lstHours * 15 * Math.PI) / 180;
    const oblRad = (23.4392911 * Math.PI) / 180;
    const latRad = (latitude * Math.PI) / 180;

    const ascRad = Math.atan2(
      Math.cos(lstRad),
      -(Math.sin(oblRad) * Math.tan(latRad) + Math.cos(oblRad) * Math.sin(lstRad)),
    );
    const ascLongitude = (((ascRad * 180) / Math.PI) % 360 + 360) % 360;
    const sign = ZODIAC_SIGNS[Math.floor(ascLongitude / 30) % 12];
    if (!sign) return null;

    return { sign, degree: ascLongitude % 30, exactLongitude: ascLongitude };
  } catch {
    return null;
  }
}

function calcDominantModality(positions: Record<Planet, ZodiacSignType>): Modality {
  const counts: Record<Modality, number> = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  for (const sign of Object.values(positions)) {
    counts[SIGN_TO_MODALITY[sign]] += 1;
  }
  const top = Object.entries(counts).sort(([, a], [, b]) => b - a)[0]?.[0];
  return top === "Cardinal" || top === "Fixed" || top === "Mutable" ? top : "Cardinal";
}

function resolvePreviewInstant(input: {
  date: string;
  time: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
}): { instant: Date; wallIso: string; utcInstantIso: string; latitude: number; longitude: number } | null {
  const { date, time, latitude, longitude, timezone } = input;
  if (latitude === null || longitude === null || isPlaceholderCoordinates(latitude, longitude)) {
    return null;
  }
  const combinedWall = `${date.trim()}T${time.trim()}`;
  const wallParts = parseWallClockParts(combinedWall);
  const wallIso = wallClockInputToIso(combinedWall);
  if (!wallParts || !wallIso) return null;

  const offsetMeta = computeBirthMomentOffset(combinedWall, timezone);
  if (!offsetMeta) return null;

  const instant = new Date(offsetMeta.utcInstantIso);
  if (Number.isNaN(instant.getTime())) return null;
  return { instant, wallIso, utcInstantIso: offsetMeta.utcInstantIso, latitude, longitude };
}

export function computeClientNatalPreview(input: {
  date: string;
  time: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
}): ClientNatalPreview | null {
  const moment = resolvePreviewInstant(input);
  if (!moment) return null;

  const ascendant = computeAscendant(moment.instant, moment.latitude, moment.longitude);
  if (!ascendant) return null;

  const accurate = getAccuratePlanetaryPositions(moment.instant);
  const bodies = natalBodiesFromRawPositions({ ...accurate, Ascendant: ascendant });
  if (!bodies.ok) return null;

  const sunPlanet = bodies.planets.find((p) => p.name === "Sun");
  const moonPlanet = bodies.planets.find((p) => p.name === "Moon");
  const ascPlanet = bodies.planets.find((p) => p.name === "Ascendant");
  if (!sunPlanet || !moonPlanet || !ascPlanet) return null;

  const isDiurnal = isSectDiurnalForBirth({
    dateTime: moment.wallIso,
    utcInstant: moment.utcInstantIso,
    latitude: moment.latitude,
    longitude: moment.longitude,
  });
  const elementalBalance = aggregateEnhancedZodiacElementals(bodies.positions, isDiurnal);

  return {
    sunSign: sunPlanet.sign,
    sunDegree: Number((sunPlanet.position % 30).toFixed(1)),
    moonSign: moonPlanet.sign,
    moonDegree: Number((moonPlanet.position % 30).toFixed(1)),
    risingSign: ascPlanet.sign,
    risingDegree: Number((ascPlanet.position % 30).toFixed(1)),
    dominantElement: getDominantElement(elementalBalance),
    dominantModality: calcDominantModality(bodies.positions),
    elementalBalance,
    isDiurnal,
  };
}
