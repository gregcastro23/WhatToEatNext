/**
 * Pure runtime wire parser for `GET` / `PUT /api/user/profile` consumed by
 * `UserContext` (`src/contexts/UserContext/index.tsx`).
 *
 * Producers:
 * - `src/app/api/user/profile/route.ts:100-290` (`ProfileApiResponse`)
 * - `src/lib/validation/userProfileResponseSchemas.ts:49-105`
 *
 * Preserves pass-through keys on wire records, logs partial drift via
 * `_logger.error`, and carries zero external dependencies or type assertions.
 *
 * @file src/lib/api/parsers/userProfileWireParser.ts
 */

import { _logger } from "@/lib/logger";
import {
  parseBirthData,
  parseDiningGroup,
  parseGroupMember,
  parseNatalChart,
  parseSavedChart,
  parseTokenEconomy,
  type BirthDataWire,
  type DiningGroupWire,
  type GroupMemberWire,
  type NatalChartWire,
  type SavedChartWire,
  type TokenEconomyWire,
} from "./userProfileChartWireParser";
import { isPlainObject } from "./wirePrimitives";

export type {
  BirthDataWire,
  CommensalRelationshipWire,
  DiningGroupWire,
  DominantElementWire,
  DominantModalityWire,
  GroupMemberWire,
  NatalChartWire,
  PlanetInfoWire,
  SavedChartTypeWire,
  SavedChartWire,
  TokenEconomyWire,
} from "./userProfileChartWireParser";

export interface UserProfileDataWire extends Record<string, unknown> {
  id?: string;
  userId?: string;
  name?: string;
  email?: string;
  preferences?: Record<string, unknown>;
  dietaryPreferences?: Record<string, unknown>;
  onboardingComplete?: boolean;
  birthData?: BirthDataWire;
  natalChart?: NatalChartWire;
  groupMembers?: GroupMemberWire[];
  diningGroups?: DiningGroupWire[];
  savedCharts?: SavedChartWire[];
  tokenEconomy?: TokenEconomyWire;
  stats?: Record<string, unknown>;
}

export interface UserProfileResponseWire extends Record<string, unknown> {
  success?: boolean;
  profile?: UserProfileDataWire;
  message?: string;
}

function collectValidItems<T>(
  raw: unknown,
  label: string,
  parseItem: (item: unknown) => T | null,
): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    const parsed = parseItem(item);
    if (parsed) out.push(parsed);
    else _logger.error(`[userProfileWireParser] Failed to parse ${label}`);
  }
  return out;
}

function assertProfileScalars(raw: Record<string, unknown>): void {
  for (const strKey of ["id", "userId", "name", "email"] as const) {
    if (raw[strKey] !== undefined && typeof raw[strKey] !== "string") {
      throw new Error(`Invalid profile.${strKey} field`);
    }
  }
  if (raw.onboardingComplete !== undefined && typeof raw.onboardingComplete !== "boolean") {
    throw new Error("Invalid profile.onboardingComplete field");
  }
  if (raw.preferences !== undefined && !isPlainObject(raw.preferences)) {
    throw new Error("Invalid profile.preferences field");
  }
  if (raw.dietaryPreferences !== undefined && !isPlainObject(raw.dietaryPreferences)) {
    throw new Error("Invalid profile.dietaryPreferences field");
  }
}

function attachValidatedChartFields(
  raw: Record<string, unknown>,
  out: UserProfileDataWire,
): void {
  if (raw.birthData !== undefined) {
    const bd = parseBirthData(raw.birthData);
    if (bd) out.birthData = bd;
    else if (raw.birthData !== null) {
      _logger.error("[userProfileWireParser] Failed to parse birthData");
    }
  }
  if (raw.natalChart !== undefined) {
    const nc = parseNatalChart(raw.natalChart);
    if (nc) out.natalChart = nc;
    else if (raw.natalChart !== null) {
      _logger.error("[userProfileWireParser] Failed to parse natalChart");
    }
  }
}

export function parseUserProfileData(raw: unknown): UserProfileDataWire {
  if (!isPlainObject(raw)) throw new Error("Expected user profile data object");
  assertProfileScalars(raw);

  const out: UserProfileDataWire = { ...raw };
  delete out.birthData;
  delete out.natalChart;
  delete out.groupMembers;
  delete out.diningGroups;
  delete out.savedCharts;
  delete out.tokenEconomy;
  delete out.stats;

  attachValidatedChartFields(raw, out);
  if (raw.groupMembers !== undefined) {
    out.groupMembers = collectValidItems(raw.groupMembers, "groupMember", parseGroupMember);
  }
  if (raw.diningGroups !== undefined) {
    out.diningGroups = collectValidItems(raw.diningGroups, "diningGroup", parseDiningGroup);
  }
  if (raw.savedCharts !== undefined) {
    out.savedCharts = collectValidItems(raw.savedCharts, "savedChart", parseSavedChart);
  }
  if (raw.tokenEconomy !== undefined) {
    const te = parseTokenEconomy(raw.tokenEconomy);
    if (te) out.tokenEconomy = te;
  }
  if (isPlainObject(raw.stats)) {
    out.stats = raw.stats;
  }
  return out;
}

export function parseUserProfileResponse(raw: unknown): UserProfileResponseWire {
  if (!isPlainObject(raw)) {
    throw new Error("Expected /api/user/profile object response");
  }
  if (raw.success !== undefined && typeof raw.success !== "boolean") {
    throw new Error("Invalid /api/user/profile success flag");
  }
  if (raw.message !== undefined && typeof raw.message !== "string") {
    throw new Error("Invalid /api/user/profile message field");
  }
  const out: UserProfileResponseWire = { ...raw };
  delete out.profile;
  if (raw.profile !== undefined) {
    out.profile = parseUserProfileData(raw.profile);
  }
  return out;
}
