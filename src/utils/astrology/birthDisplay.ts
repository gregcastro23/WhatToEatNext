/**
 * Pure, client-safe birth wall-clock formatting and summary helpers.
 *
 * Imports ONLY `@/utils/astrology/ianaZone` and types — never `tz-lookup`
 * (`birthTimezone.ts`), so client bundles never pay for the ~150KB raster.
 * Never reads local `Date.prototype` getters (`getFullYear`, `getHours`, etc.)
 * and never shifts wall-clock `dateTime` strings with `timeZone: "UTC"`.
 */

import type { BirthData } from "@/types/natalChart";
import { isIanaZone, wallClockInputToIso, wallClockToInstant } from "./ianaZone";

export const AGENT_SENTINEL_PREFIX = "1900-01-01T12:00";

export const IGNITE_FALLBACK_COORDS = {
  latitude: 40.7498,
  longitude: -73.7976,
} as const;

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const FALLBACK_IANA_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Toronto",
  "America/Vancouver",
  "America/Mexico_City",
  "America/Bogota",
  "America/Lima",
  "America/Santiago",
  "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires",
  "Europe/London",
  "Europe/Dublin",
  "Europe/Lisbon",
  "Europe/Madrid",
  "Europe/Paris",
  "Europe/Amsterdam",
  "Europe/Berlin",
  "Europe/Zurich",
  "Europe/Rome",
  "Europe/Vienna",
  "Europe/Athens",
  "Europe/Istanbul",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Singapore",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Australia/Perth",
  "Pacific/Auckland",
] as const;

const WALL_CLOCK_PARTS_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

export interface WallClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dateInput: string;
  timeInput: string;
}

export interface BirthMomentOffset {
  timezone: string;
  offsetMinutes: number;
  offsetLabel: string;
  utcInstantIso: string;
}

export interface BirthCoordinatesSummary {
  dateLabel: string | null;
  timeLabel: string | null;
  locationLabel: string | null;
  timezone: string | null;
  offsetLabel: string | null;
  timezoneWithOffsetLabel: string | null;
  hasRealCoordinates: boolean;
  coordinatesLabel: string | null;
  summaryLine: string | null;
}

/**
 * Extract a human-readable birthplace string, rejecting placeholders such as
 * "Unknown", "Unknown Location", empty strings, or legacy coordinate objects.
 */
export function getBirthLocationLabel(
  location: BirthData["location"] | null | undefined,
): string | null {
  if (typeof location !== "string") return null;
  const trimmed = location.trim();
  if (!trimmed || trimmed === "{}") return null;
  if (/^unknown(\s+location)?$/i.test(trimmed)) return null;
  return trimmed;
}

function isValidCalendarAndClock(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): boolean {
  const numsValid =
    Number.isFinite(year) &&
    Number.isFinite(month) &&
    Number.isFinite(day) &&
    Number.isFinite(hour) &&
    Number.isFinite(minute);
  if (!numsValid || year < 100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return false;
  }
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
  return (
    !Number.isNaN(check.getTime()) &&
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Parse YYYY-MM-DD and HH:MM directly from a wall-clock `dateTime` string
 * without constructing a browser-local Date or calling `toLocaleString`.
 */
export function parseWallClockParts(
  dateTime: string | null | undefined,
): WallClockParts | null {
  if (typeof dateTime !== "string") return null;
  const trimmed = dateTime.trim();
  if (!trimmed || trimmed.startsWith(AGENT_SENTINEL_PREFIX)) return null;

  const match = WALL_CLOCK_PARTS_RE.exec(trimmed);
  if (!match) return null;

  const [, yearStr, monthStr, dayStr, hourStr, minuteStr] = match;
  if (!yearStr || !monthStr || !dayStr || !hourStr || !minuteStr) return null;

  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minuteStr);
  if (!isValidCalendarAndClock(year, month, day, hour, minute)) return null;

  return {
    year,
    month,
    day,
    hour,
    minute,
    dateInput: `${yearStr}-${monthStr}-${dayStr}`,
    timeInput: `${hourStr}:${minuteStr}`,
  };
}

/**
 * Format signed minutes east of UTC into `UTC+0`, `UTC-5`, `UTC+5:30`, etc.
 */
export function formatUtcOffsetMinutesLabel(offsetMinutes: number): string {
  const rounded = Math.round(offsetMinutes);
  if (rounded === 0) return "UTC+0";
  const sign = rounded > 0 ? "+" : "-";
  const absMinutes = Math.abs(rounded);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  return minutes === 0
    ? `UTC${sign}${hours}`
    : `UTC${sign}${hours}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Compute historical DST-aware UTC offset and true UTC instant for a wall-clock
 * date/time paired with an IANA timezone string.
 */
export function computeBirthMomentOffset(
  dateTime: string | null | undefined,
  timezone: string | null | undefined,
): BirthMomentOffset | null {
  if (typeof dateTime !== "string" || typeof timezone !== "string") return null;
  const trimmedTz = timezone.trim();
  if (!isIanaZone(trimmedTz)) return null;

  const canonicalWall = wallClockInputToIso(dateTime);
  if (!canonicalWall) return null;

  const resolved = wallClockToInstant(new Date(canonicalWall), trimmedTz);
  if (Number.isNaN(resolved.instant.getTime())) return null;

  return {
    timezone: trimmedTz,
    offsetMinutes: resolved.offsetMinutes,
    offsetLabel: formatUtcOffsetMinutesLabel(resolved.offsetMinutes),
    utcInstantIso: resolved.instant.toISOString(),
  };
}

export function isPlaceholderCoordinates(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): boolean {
  if (typeof latitude !== "number" || typeof longitude !== "number") return true;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return true;
  if (latitude === 0 && longitude === 0) return true;
  return (
    latitude === IGNITE_FALLBACK_COORDS.latitude &&
    longitude === IGNITE_FALLBACK_COORDS.longitude
  );
}

function formatDateDisplayLabel(parts: WallClockParts | null): string | null {
  if (!parts) return null;
  const monthName = SHORT_MONTHS[parts.month - 1];
  return monthName ? `${monthName} ${parts.day}, ${parts.year}` : null;
}

function resolveTimezoneMeta(
  birthData: BirthData | null | undefined,
  parts: WallClockParts | null,
): { timezone: string | null; offsetLabel: string | null; timezoneWithOffsetLabel: string | null } {
  const raw = birthData?.timezone;
  const rawTimezone = typeof raw === "string" && isIanaZone(raw.trim()) ? raw.trim() : null;
  const offsetMeta =
    parts && rawTimezone
      ? computeBirthMomentOffset(`${parts.dateInput}T${parts.timeInput}`, rawTimezone)
      : null;
  const timezone = offsetMeta?.timezone ?? rawTimezone;
  const offsetLabel = offsetMeta?.offsetLabel ?? null;
  const timezoneWithOffsetLabel =
    timezone && offsetLabel ? `${timezone} (${offsetLabel})` : timezone;
  return { timezone, offsetLabel, timezoneWithOffsetLabel };
}

function formatCoordinatesLabel(
  birthData: BirthData | null | undefined,
  hasRealCoordinates: boolean,
): string | null {
  if (!birthData || !hasRealCoordinates) return null;
  if (!Number.isFinite(birthData.latitude) || !Number.isFinite(birthData.longitude)) return null;
  return `${birthData.latitude.toFixed(4)}, ${birthData.longitude.toFixed(4)}`;
}

/**
 * Build a clean, honest summary of a user's stored birth coordinates and
 * local wall-clock timestamp without shifting into browser/OS timezone or UTC.
 */
export function formatBirthCoordinatesSummary(
  birthData: BirthData | null | undefined,
): BirthCoordinatesSummary {
  const parts = parseWallClockParts(birthData?.dateTime);
  const dateLabel = formatDateDisplayLabel(parts);
  const timeLabel = parts ? parts.timeInput : null;
  const locationLabel = getBirthLocationLabel(birthData?.location);
  const tzMeta = resolveTimezoneMeta(birthData, parts);
  const hasRealCoordinates = Boolean(
    birthData && !isPlaceholderCoordinates(birthData.latitude, birthData.longitude),
  );
  const coordinatesLabel = formatCoordinatesLabel(birthData, hasRealCoordinates);

  const summarySegments = [
    dateLabel,
    timeLabel,
    locationLabel,
    tzMeta.timezoneWithOffsetLabel,
  ].filter((seg): seg is string => Boolean(seg));

  return {
    dateLabel,
    timeLabel,
    locationLabel,
    ...tzMeta,
    hasRealCoordinates,
    coordinatesLabel,
    summaryLine: summarySegments.length > 0 ? summarySegments.join(" · ") : null,
  };
}

/**
 * Return all runtime-supported IANA timezone names (with `UTC` included).
 */
export function getSupportedIanaTimezones(): string[] {
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      const list = Intl.supportedValuesOf("timeZone");
      if (Array.isArray(list) && list.length > 0) {
        return list.includes("UTC") ? list : ["UTC", ...list];
      }
    }
  } catch {
    // Fall back to curated IANA list below
  }
  return [...FALLBACK_IANA_TIMEZONES];
}
