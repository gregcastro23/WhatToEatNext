/**
 * Wire parsers for Nominatim free-text search (`/search?format=json&addressdetails=1`),
 * the third-party producer behind `geocodeLocation` (`src/services/geocodingService.ts`).
 *
 * Failure contract, inside `geocodeLocation`'s try/catch:
 *   - a body that is not an array throws, as does a row without a string
 *     `display_name` (the service dedupes and labels results by it);
 *   - `lat` / `lon` go through `parseFloat`, so an unreadable value stays NaN for
 *     the callers' `Number.isFinite` checks;
 *   - `type` and `address.country` are kept only when they are strings. Consumers
 *     already treat both as optional
 *     (`src/components/onboarding/locationSearchParser.ts:11-16`).
 *
 * @file src/lib/api/parsers/nominatimWireParser.ts
 */

import { isPlainObject, readString } from "./wirePrimitives";

export interface NominatimSearchRow {
  displayName: string;
  latitude: number;
  longitude: number;
  type?: string;
  country?: string;
  state?: string;
}

/** The rows, still unread: the service parses only as many as it consumes. */
export function parseNominatimSearchBody(raw: unknown): readonly unknown[] {
  if (!Array.isArray(raw)) {
    throw new TypeError("Nominatim search response was not an array");
  }
  const rows: readonly unknown[] = raw;
  return rows;
}

export function parseNominatimSearchRow(raw: unknown): NominatimSearchRow {
  if (!isPlainObject(raw) || typeof raw.display_name !== "string") {
    throw new TypeError("Nominatim search row had no display_name");
  }
  const type = readString(raw.type);
  const country = isPlainObject(raw.address)
    ? readString(raw.address.country)
    : undefined;
  const state = isPlainObject(raw.address)
    ? (readString(raw.address.state) ?? readString(raw.address.region))
    : undefined;
  return {
    displayName: raw.display_name,
    latitude: parseFloat(String(raw.lat)),
    longitude: parseFloat(String(raw.lon)),
    ...(type !== undefined ? { type } : {}),
    ...(country !== undefined ? { country } : {}),
    ...(state !== undefined ? { state } : {}),
  };
}
