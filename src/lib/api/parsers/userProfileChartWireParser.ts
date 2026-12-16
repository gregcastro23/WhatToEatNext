/**
 * Pure runtime wire parsers for nested natal chart, commensal group, saved
 * chart, and token economy sub-records inside `/api/user/profile`.
 *
 * Producers:
 * - `src/app/api/user/profile/route.ts:100-290`
 * - `src/lib/validation/commensalResponseSchemas.ts:42-123`
 * - `src/lib/validation/userProfileResponseSchemas.ts:22-48`
 *
 * Zero external dependencies, zero type assertions.
 *
 * @file src/lib/api/parsers/userProfileChartWireParser.ts
 */

import {
  isPhysicsModelVersion,
  type PhysicsModelVersion,
} from "@/utils/physicsModelVersion";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export type DominantElementWire = "Fire" | "Water" | "Earth" | "Air";
export type DominantModalityWire = "Cardinal" | "Fixed" | "Mutable";
export type CommensalRelationshipWire =
  | "self" | "family" | "friend" | "partner" | "colleague" | "other";
export type SavedChartTypeWire = "primary" | "cosmic_identity" | "manual";

export interface BirthDataWire extends Record<string, unknown> {
  dateTime: string;
  latitude: number;
  longitude: number;
  utcInstant?: string;
  timezone?: string;
  timezoneBasis?: string;
  location?: string | { latitude: number; longitude: number };
}

export interface PlanetInfoWire extends Record<string, unknown> {
  name: string;
  sign: string;
  position: number;
}

export interface NatalChartWire extends Record<string, unknown> {
  id?: string;
  name?: string;
  birthData?: BirthDataWire;
  planets?: PlanetInfoWire[];
  ascendant?: string;
  planetaryPositions?: Record<string, string>;
  dominantElement?: DominantElementWire;
  dominantModality?: DominantModalityWire;
  physicsVersion?: PhysicsModelVersion;
}

export interface GroupMemberWire extends Record<string, unknown> {
  id: string;
  name: string;
  relationship?: CommensalRelationshipWire;
  birthData?: BirthDataWire;
  natalChart: NatalChartWire;
  createdAt?: string;
}

export interface DiningGroupWire extends Record<string, unknown> {
  id: string;
  name: string;
  memberIds: string[];
  linkedUserIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedChartWire extends Record<string, unknown> {
  id: string;
  ownerId?: string;
  label: string;
  chartType?: SavedChartTypeWire;
  birthData?: BirthDataWire;
  natalChart?: NatalChartWire;
  isPrimary?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TokenEconomyWire extends Record<string, unknown> {
  balances: { spirit: number; essence: number; matter: number; substance: number };
  streakCount: number;
  lastDailyClaimAt?: string | null;
}

function parseDominantElement(raw: unknown): DominantElementWire | null {
  if (typeof raw !== "string" || raw.length === 0) return null;
  const norm = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  return norm === "Fire" || norm === "Water" || norm === "Earth" || norm === "Air"
    ? norm
    : null;
}

function isModality(raw: unknown): raw is DominantModalityWire {
  return raw === "Cardinal" || raw === "Fixed" || raw === "Mutable";
}

function isRelationship(raw: unknown): raw is CommensalRelationshipWire {
  return (
    raw === "self" || raw === "family" || raw === "friend" ||
    raw === "partner" || raw === "colleague" || raw === "other"
  );
}

function isChartType(raw: unknown): raw is SavedChartTypeWire {
  return raw === "primary" || raw === "cosmic_identity" || raw === "manual";
}

function parseStrictStringArray(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return null;
    out.push(item);
  }
  return out;
}

export function parseBirthData(raw: unknown): BirthDataWire | null {
  if (!isPlainObject(raw)) return null;
  const dateTime = readString(raw.dateTime);
  const latitude = readFiniteNumber(raw.latitude);
  const longitude = readFiniteNumber(raw.longitude);
  if (dateTime === undefined || latitude === undefined || longitude === undefined) return null;
  if (raw.utcInstant !== undefined && typeof raw.utcInstant !== "string") return null;
  if (raw.timezone !== undefined && typeof raw.timezone !== "string") return null;
  if (raw.timezoneBasis !== undefined && typeof raw.timezoneBasis !== "string") return null;
  let location: string | { latitude: number; longitude: number } | undefined;
  if (raw.location !== undefined) {
    if (typeof raw.location === "string") {
      const trimmed = raw.location.trim();
      if (trimmed.length > 0) {
        location = trimmed;
      }
    } else if (isPlainObject(raw.location)) {
      const locLat = readFiniteNumber(raw.location.latitude);
      const locLon = readFiniteNumber(raw.location.longitude);
      if (locLat === undefined || locLon === undefined) return null;
      location = { latitude: locLat, longitude: locLon };
    } else {
      return null;
    }
  }
  const rest = { ...raw };
  delete rest.location;
  return { ...rest, dateTime, latitude, longitude, ...(location !== undefined ? { location } : {}) };
}

function parsePlanetInfo(raw: unknown): PlanetInfoWire | null {
  if (!isPlainObject(raw)) return null;
  const name = readString(raw.name);
  const sign = readString(raw.sign);
  if (name === undefined || sign === undefined) return null;
  if (raw.position !== undefined && raw.position !== null && typeof raw.position !== "number") return null;
  return { ...raw, name, sign, position: readFiniteNumber(raw.position) ?? 0 };
}

function parsePlanetList(raw: unknown): PlanetInfoWire[] | null {
  if (!Array.isArray(raw)) return null;
  const planets: PlanetInfoWire[] = [];
  for (const p of raw) {
    const parsedP = parsePlanetInfo(p);
    if (!parsedP) return null;
    planets.push(parsedP);
  }
  return planets;
}

function parsePositionsRecord(raw: unknown): Record<string, string> | null {
  if (!isPlainObject(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== "string") return null;
    out[k] = v;
  }
  return out;
}

function checkOptionalChartStrings(raw: Record<string, unknown>): boolean {
  return (
    (raw.id === undefined || typeof raw.id === "string") &&
    (raw.name === undefined || typeof raw.name === "string") &&
    (raw.ascendant === undefined || typeof raw.ascendant === "string") &&
    (raw.dominantModality === undefined || isModality(raw.dominantModality)) &&
    (raw.physicsVersion === undefined || isPhysicsModelVersion(raw.physicsVersion))
  );
}

export function parseNatalChart(raw: unknown): NatalChartWire | null {
  if (!isPlainObject(raw) || !checkOptionalChartStrings(raw)) return null;
  let dominantElement: DominantElementWire | undefined;
  if (raw.dominantElement !== undefined) {
    const el = parseDominantElement(raw.dominantElement);
    if (!el) return null;
    dominantElement = el;
  }
  let birthData: BirthDataWire | undefined;
  if (raw.birthData !== undefined) {
    const bd = parseBirthData(raw.birthData);
    if (!bd) return null;
    birthData = bd;
  }
  let planets: PlanetInfoWire[] | undefined;
  if (raw.planets !== undefined) {
    const list = parsePlanetList(raw.planets);
    if (!list) return null;
    planets = list;
  }
  let planetaryPositions: Record<string, string> | undefined;
  if (raw.planetaryPositions !== undefined) {
    const map = parsePositionsRecord(raw.planetaryPositions);
    if (!map) return null;
    planetaryPositions = map;
  }
  return {
    ...raw,
    ...(birthData !== undefined ? { birthData } : {}),
    ...(planets !== undefined ? { planets } : {}),
    ...(planetaryPositions !== undefined ? { planetaryPositions } : {}),
    ...(dominantElement !== undefined ? { dominantElement } : {}),
  };
}

export function parseGroupMember(raw: unknown): GroupMemberWire | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const name = readString(raw.name);
  const natalChart = parseNatalChart(raw.natalChart);
  if (id === undefined || name === undefined || !natalChart) return null;
  if (raw.relationship !== undefined && !isRelationship(raw.relationship)) return null;
  if (raw.createdAt !== undefined && typeof raw.createdAt !== "string") return null;
  let birthData: BirthDataWire | undefined;
  if (raw.birthData !== undefined) {
    const bd = parseBirthData(raw.birthData);
    if (!bd) return null;
    birthData = bd;
  }
  return { ...raw, id, name, natalChart, ...(birthData !== undefined ? { birthData } : {}) };
}

export function parseDiningGroup(raw: unknown): DiningGroupWire | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const name = readString(raw.name);
  const memberIds = parseStrictStringArray(raw.memberIds);
  if (id === undefined || name === undefined || !memberIds) return null;
  let linkedUserIds: string[] | undefined;
  if (raw.linkedUserIds !== undefined) {
    const linked = parseStrictStringArray(raw.linkedUserIds);
    if (!linked) return null;
    linkedUserIds = linked;
  }
  if (raw.createdAt !== undefined && typeof raw.createdAt !== "string") return null;
  if (raw.updatedAt !== undefined && typeof raw.updatedAt !== "string") return null;
  return { ...raw, id, name, memberIds, ...(linkedUserIds !== undefined ? { linkedUserIds } : {}) };
}

export function parseSavedChart(raw: unknown): SavedChartWire | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const label = readString(raw.label);
  if (id === undefined || label === undefined) return null;
  if (raw.ownerId !== undefined && typeof raw.ownerId !== "string") return null;
  if (raw.chartType !== undefined && !isChartType(raw.chartType)) return null;
  if (raw.isPrimary !== undefined && typeof raw.isPrimary !== "boolean") return null;
  if (raw.createdAt !== undefined && typeof raw.createdAt !== "string") return null;
  if (raw.updatedAt !== undefined && typeof raw.updatedAt !== "string") return null;
  let birthData: BirthDataWire | undefined;
  if (raw.birthData !== undefined) {
    const bd = parseBirthData(raw.birthData);
    if (!bd) return null;
    birthData = bd;
  }
  let natalChart: NatalChartWire | undefined;
  if (raw.natalChart !== undefined) {
    const nc = parseNatalChart(raw.natalChart);
    if (!nc) return null;
    natalChart = nc;
  }
  return { ...raw, id, label, ...(birthData !== undefined ? { birthData } : {}), ...(natalChart !== undefined ? { natalChart } : {}) };
}

export function parseTokenEconomy(raw: unknown): TokenEconomyWire | null {
  if (!isPlainObject(raw) || !isPlainObject(raw.balances)) return null;
  const spirit = readFiniteNumber(raw.balances.spirit);
  const essence = readFiniteNumber(raw.balances.essence);
  const matter = readFiniteNumber(raw.balances.matter);
  const substance = readFiniteNumber(raw.balances.substance);
  const streakCount = readFiniteNumber(raw.streakCount);
  if (spirit === undefined || essence === undefined || matter === undefined || substance === undefined || streakCount === undefined) return null;
  if (raw.lastDailyClaimAt !== undefined && raw.lastDailyClaimAt !== null && typeof raw.lastDailyClaimAt !== "string") return null;
  return { ...raw, balances: { spirit, essence, matter, substance }, streakCount };
}
