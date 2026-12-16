/**
 * Shared server-side natal chart computation and validation builder.
 *
 * Used by `POST /api/onboarding`, `POST /api/internal/profile-sync`, and
 * `POST /api/user/profile/sync-agents` so all entry points enrich birth
 * instants, validate ephemeris output, and compute ESMS properties identically.
 */

import { natalBodiesFromRawPositions, unusableChartMessage } from "@/lib/astrology/natalBodies";
import { _logger } from "@/lib/logger";
import { getPlanetaryPositionsForDateTime } from "@/services/astrologizeApi";
import type { Modality, Planet, ZodiacSignType } from "@/types/celestial";
import type { BirthData, NatalChart } from "@/types/natalChart";
import {
  AGENT_SENTINEL_DATETIME,
  enrichBirthDataWithInstant,
} from "@/utils/astrology/birthTimezone";
import {
  formatValidationResult,
  validatePlanetaryPositions,
} from "@/utils/astrology/planetaryValidation";
import {
  aggregateEnhancedZodiacElementals,
  calculateAlchemicalFromPlanets,
  getDominantElement,
  isSectDiurnalForBirth,
} from "@/utils/planetaryAlchemyMapping";

const SIGN_TO_MODALITY: Record<ZodiacSignType, Modality> = {
  aries: "Cardinal", cancer: "Cardinal", libra: "Cardinal", capricorn: "Cardinal",
  taurus: "Fixed", leo: "Fixed", scorpio: "Fixed", aquarius: "Fixed",
  gemini: "Mutable", virgo: "Mutable", sagittarius: "Mutable", pisces: "Mutable",
};

export function calcDominantModality(
  positions: Record<Planet, ZodiacSignType>,
): Modality {
  const counts: Record<Modality, number> = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  Object.values(positions).forEach((sign) => {
    counts[SIGN_TO_MODALITY[sign]] += 1;
  });
  const top = Object.entries(counts).sort(([, a], [, b]) => b - a)[0]?.[0];
  return top === "Cardinal" || top === "Fixed" || top === "Mutable" ? top : "Cardinal";
}

export type ComputeNatalChartResult =
  | { ok: true; birthData: BirthData; natalChart: NatalChart }
  | { ok: false; status: 400 | 503; message: string };

function validateAndEnrichInput(
  input: BirthData,
): { ok: true; birthData: BirthData; ephemerisDate: Date } | { ok: false; status: 400; message: string } {
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    Math.abs(input.latitude) > 90 ||
    Math.abs(input.longitude) > 180
  ) {
    return {
      ok: false,
      status: 400,
      message: "Invalid birthData coordinates — latitude and longitude must be finite.",
    };
  }

  const birthData = enrichBirthDataWithInstant({
    dateTime: input.dateTime,
    latitude: input.latitude,
    longitude: input.longitude,
    ...(input.timezone ? { timezone: input.timezone } : {}),
    ...(input.location ? { location: input.location } : {}),
  });

  const birthDate = new Date(birthData.dateTime);
  if (Number.isNaN(birthDate.getTime()) || birthData.dateTime === AGENT_SENTINEL_DATETIME) {
    return { ok: false, status: 400, message: "Invalid birthData.dateTime — must be a valid ISO date string" };
  }

  const ephemerisDate = new Date(birthData.utcInstant ?? birthData.dateTime);
  if (Number.isNaN(ephemerisDate.getTime())) {
    return { ok: false, status: 400, message: "Invalid birthData instant — unable to resolve ephemeris timestamp" };
  }
  return { ok: true, birthData, ephemerisDate };
}

async function fetchValidatedPositions(
  ephemerisDate: Date,
  coords: { latitude: number; longitude: number },
): Promise<Awaited<ReturnType<typeof getPlanetaryPositionsForDateTime>> | null> {
  try {
    const rawPositions = await getPlanetaryPositionsForDateTime(ephemerisDate, coords);
    const validation = validatePlanetaryPositions(rawPositions, ephemerisDate);
    _logger.info(`[computeAndBuildNatalChart] Position Validation Results:\n${formatValidationResult(validation)}`);
    if (!validation.valid) {
      _logger.warn("[computeAndBuildNatalChart] Position validation contained errors, proceeding:", {
        errors: validation.errors,
        birthDate: ephemerisDate.toISOString(),
      });
    }
    if (validation.warnings.length > 0) {
      _logger.warn("[computeAndBuildNatalChart] Position validation warnings:", validation.warnings);
    }
    return rawPositions;
  } catch (error) {
    _logger.error("[computeAndBuildNatalChart] Planetary calculation failed", error);
    return null;
  }
}

export async function computeAndBuildNatalChart(
  inputBirthData: BirthData,
): Promise<ComputeNatalChartResult> {
  const prep = validateAndEnrichInput(inputBirthData);
  if (!prep.ok) return prep;

  const rawPositions = await fetchValidatedPositions(prep.ephemerisDate, {
    latitude: prep.birthData.latitude,
    longitude: prep.birthData.longitude,
  });
  if (!rawPositions) {
    return { ok: false, status: 503, message: "Planetary calculation service unavailable. Please try again later." };
  }

  const bodies = natalBodiesFromRawPositions(rawPositions);
  if (!bodies.ok) {
    _logger.error("[computeAndBuildNatalChart] unusable chart", { unusable: bodies.unusable });
    return { ok: false, status: 503, message: unusableChartMessage(bodies.unusable) };
  }
  if (bodies.derivedLongitudes.length > 0) {
    _logger.warn("[computeAndBuildNatalChart] longitude derived from sign+degree", { bodies: bodies.derivedLongitudes });
  }

  const diurnal = isSectDiurnalForBirth(prep.birthData);
  const elementalBalance = aggregateEnhancedZodiacElementals(bodies.positions, diurnal);
  const natalChart: NatalChart = {
    birthData: prep.birthData,
    planets: bodies.planets,
    ascendant: bodies.positions.Ascendant,
    planetaryPositions: bodies.positions,
    dominantElement: getDominantElement(elementalBalance),
    dominantModality: calcDominantModality(bodies.positions),
    elementalBalance,
    alchemicalProperties: calculateAlchemicalFromPlanets(rawPositions, diurnal),
    calculatedAt: new Date().toISOString(),
  };

  return { ok: true, birthData: prep.birthData, natalChart };
}
