/**
 * Natal sect resolution helper for callers holding stored profile JSON, full
 * birth data, or position-only historical-agent records.
 *
 * Per Unified Physics v2 Decision 2, core ESMS and elemental engines forbid
 * implicit diurnal defaults. Callers must resolve sect from attested birth
 * coordinates + instant (`isSectDiurnalForBirth`), an explicit boolean, or an
 * explicitly supplied fallback documented at the boundary.
 *
 * @file src/utils/astrology/natalSectResolver.ts
 */

import {
  isSectDiurnalForBirth,
  type BirthSectInput,
} from "@/utils/planetaryAlchemyMapping";

/**
 * Legacy agent placeholder timestamp written by retired seeders (Migration 76:
 * 52 agent rows carry `1900-01-01T12:00:00.000Z`, a sentinel rather than a
 * measured birth moment). Must not be treated as an attested noon birth.
 */
export const AGENT_BIRTH_SENTINEL_PREFIX = "1900-01-01T12:00:00";

/**
 * Time-invariant fallback sect for stored natal charts that carry planetary
 * positions only and zero birth timestamp or coordinates (`fullChartMonica.ts`
 * §18n: 0 of 71 chart-bearing historical agents carry birth data). Natal
 * weights and synastry profiles must never mutate with the server's wall clock.
 */
export const UNATTESTED_NATAL_SECT_DIURNAL = true;

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function asParsedRecord(val: unknown): Record<string, unknown> | null {
  if (typeof val === "string") {
    try {
      const parsed: unknown = JSON.parse(val);
      return isRecord(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return isRecord(val) ? val : null;
}

function extractBirthSectInput(raw: unknown): BirthSectInput | null {
  const rec = asParsedRecord(raw);
  if (!rec) return null;
  const dateTime = typeof rec.dateTime === "string" ? rec.dateTime.trim() : "";
  const utcInstant =
    typeof rec.utcInstant === "string" && rec.utcInstant.trim().length > 0
      ? rec.utcInstant.trim()
      : undefined;
  const candidate = utcInstant ?? dateTime;
  if (
    !candidate ||
    candidate.startsWith(AGENT_BIRTH_SENTINEL_PREFIX) ||
    dateTime.startsWith(AGENT_BIRTH_SENTINEL_PREFIX) ||
    Number.isNaN(Date.parse(candidate))
  ) {
    return null;
  }
  const latitude =
    typeof rec.latitude === "number" && Number.isFinite(rec.latitude)
      ? rec.latitude
      : undefined;
  const longitude =
    typeof rec.longitude === "number" && Number.isFinite(rec.longitude)
      ? rec.longitude
      : undefined;
  return {
    dateTime: dateTime || candidate,
    ...(utcInstant !== undefined ? { utcInstant } : {}),
    ...(latitude !== undefined ? { latitude } : {}),
    ...(longitude !== undefined ? { longitude } : {}),
  };
}

export interface ResolveNatalSectOptions {
  natal?: unknown;
  birthData?: unknown;
  explicitDiurnal?: boolean;
  fallbackDiurnal: boolean;
}

/**
 * Resolve natal sect from explicit override, embedded chart sect boolean, or
 * attested `BirthSectInput`, falling back to `fallbackDiurnal` only when the
 * record carries no attested birth timestamp.
 */
export function resolveNatalSect(options: ResolveNatalSectOptions): boolean {
  if (typeof options.explicitDiurnal === "boolean") {
    return options.explicitDiurnal;
  }

  const natalRec = asParsedRecord(options.natal);
  if (natalRec) {
    if (typeof natalRec.isDiurnal === "boolean") return natalRec.isDiurnal;
    if (typeof natalRec.diurnal === "boolean") return natalRec.diurnal;
    const meta = asParsedRecord(natalRec.metadata);
    if (meta && typeof meta.isDiurnal === "boolean") return meta.isDiurnal;
  }

  const directBirth = extractBirthSectInput(options.birthData);
  if (directBirth) return isSectDiurnalForBirth(directBirth);

  if (natalRec) {
    const nestedChart =
      asParsedRecord(natalRec.natalChart) ?? asParsedRecord(natalRec.natal_chart);
    const chartBirth =
      extractBirthSectInput(natalRec.birthData) ??
      extractBirthSectInput(natalRec.birth_data) ??
      (nestedChart
        ? extractBirthSectInput(nestedChart.birthData) ??
          extractBirthSectInput(nestedChart.birth_data)
        : null);
    if (chartBirth) return isSectDiurnalForBirth(chartBirth);
  }

  return options.fallbackDiurnal;
}
