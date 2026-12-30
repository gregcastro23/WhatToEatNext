/**
 * Domain types and zero-dependency localStorage persistence for front-page
 * Vas Hermeticum Vessel Experiment Sessions.
 */

import {
  ESMS_AXES,
  type ElementValues,
  type EsmsCatalystAxis,
  type EsmsValues,
  type ExperimentEconomyReceipt,
  type ExperimentProcedureStep,
  type ExperimentSessionRecord,
  type ExperimentSessionStatus,
  type InceptionChartSnapshot,
  type InceptionPlanetPlacement,
} from "@/lib/api/parsers/vesselExperimentPrimitives";
import { parseExperimentArchive } from "@/lib/api/parsers/vesselExperimentWireParser";

export { ESMS_AXES };
export type {
  ElementValues,
  EsmsCatalystAxis,
  EsmsValues,
  ExperimentEconomyReceipt,
  ExperimentProcedureStep,
  ExperimentSessionRecord,
  ExperimentSessionStatus,
  InceptionChartSnapshot,
  InceptionPlanetPlacement,
};

const ARCHIVE_KEY = "wten.vesselExperiments.v1";
const MAX_ARCHIVE_ITEMS = 10;

export function loadExperimentArchive(): ExperimentSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ARCHIVE_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return parseExperimentArchive(parsed);
  } catch {
    return [];
  }
}

export function saveExperimentArchive(
  records: readonly ExperimentSessionRecord[],
): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = records.slice(0, MAX_ARCHIVE_ITEMS);
    window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(trimmed));
  } catch {
    // Private mode or quota reached: keep in-memory session working.
  }
}

export function generateExperimentId(now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `EXP-${y}${m}${d}-${suffix}`;
}
