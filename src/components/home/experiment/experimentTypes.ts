/**
 * Domain types and Zod-validated localStorage persistence for front-page
 * Vas Hermeticum Vessel Experiment Sessions.
 */

import { z } from "zod";
import type { SealMode, VesselState } from "@/lib/cooking/vesselState";

export type EsmsCatalystAxis = "Spirit" | "Essence" | "Matter" | "Substance";
export type ExperimentSessionStatus = "configuring" | "active" | "completed";

export interface InceptionPlanetPlacement {
  readonly planet: string;
  readonly sign: string;
  readonly degree: number;
  readonly minute: number;
  readonly exactLongitude: number;
  readonly isRetrograde: boolean;
}

export interface EsmsValues {
  readonly Spirit: number;
  readonly Essence: number;
  readonly Matter: number;
  readonly Substance: number;
}

export interface ElementValues {
  readonly Fire: number;
  readonly Water: number;
  readonly Earth: number;
  readonly Air: number;
}

export interface InceptionChartSnapshot {
  readonly capturedAtIso: string;
  readonly isDiurnal: boolean;
  readonly planetaryHour: string;
  readonly dominantSkyAxis: EsmsCatalystAxis;
  readonly source: "live-ephemeris" | "context-ephemeris";
  readonly esms: EsmsValues;
  readonly elements: ElementValues;
  readonly placements: readonly InceptionPlanetPlacement[];
}

export interface ExperimentProcedureStep {
  readonly index: number;
  readonly phaseTag: string;
  readonly title: string;
  readonly hermeticLatin: string;
  readonly durationSeconds: number;
  readonly instruction: string;
  readonly sensoryCue: string;
  readonly completedAtIso?: string;
}

export interface ExperimentSessionRecord {
  readonly id: string;
  readonly title: string;
  readonly hypothesis: string;
  readonly catalystAxis: EsmsCatalystAxis;
  readonly committedEsmsAmount: number;
  readonly protocolId: string;
  readonly vesselId: string;
  readonly vesselState: VesselState;
  readonly status: ExperimentSessionStatus;
  readonly activeStepIndex: number;
  readonly steps: readonly ExperimentProcedureStep[];
  readonly inceptionChart?: InceptionChartSnapshot;
  readonly completedAtIso?: string;
  readonly notes: string;
  readonly sensoryScores: EsmsValues;
}

export const ESMS_AXES: readonly EsmsCatalystAxis[] = [
  "Spirit",
  "Essence",
  "Matter",
  "Substance",
];

const ARCHIVE_KEY = "wten.vesselExperiments.v1";
const MAX_ARCHIVE_ITEMS = 10;

const EsmsSchema = z.object({
  Spirit: z.number(),
  Essence: z.number(),
  Matter: z.number(),
  Substance: z.number(),
});

const ElementsSchema = z.object({
  Fire: z.number(),
  Water: z.number(),
  Earth: z.number(),
  Air: z.number(),
});

const SealModeSchema = z.enum([
  "open",
  "hermetic_sealed",
  "pressure_regulated",
  "vacuum_pumped",
]);

const PlacementSchema = z.object({
  planet: z.string(),
  sign: z.string(),
  degree: z.number(),
  minute: z.number(),
  exactLongitude: z.number(),
  isRetrograde: z.boolean(),
});

const InceptionChartSchema = z.object({
  capturedAtIso: z.string(),
  isDiurnal: z.boolean(),
  planetaryHour: z.string(),
  dominantSkyAxis: z.enum(["Spirit", "Essence", "Matter", "Substance"]),
  source: z.enum(["live-ephemeris", "context-ephemeris"]),
  esms: EsmsSchema,
  elements: ElementsSchema,
  placements: z.array(PlacementSchema),
});

const ProcedureStepSchema = z.object({
  index: z.number(),
  phaseTag: z.string(),
  title: z.string(),
  hermeticLatin: z.string(),
  durationSeconds: z.number(),
  instruction: z.string(),
  sensoryCue: z.string(),
  completedAtIso: z.string().optional(),
});

const VesselStateSchema = z.object({
  pressureKpa: z.number(),
  temperatureC: z.number(),
  humidityPct: z.number(),
  headspaceC: z.number(),
  sealMode: SealModeSchema.optional(),
  durationMinutes: z.number().optional(),
});

const SessionRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  hypothesis: z.string(),
  catalystAxis: z.enum(["Spirit", "Essence", "Matter", "Substance"]),
  committedEsmsAmount: z.number(),
  protocolId: z.string(),
  vesselId: z.string(),
  vesselState: VesselStateSchema,
  status: z.enum(["configuring", "active", "completed"]),
  activeStepIndex: z.number(),
  steps: z.array(ProcedureStepSchema),
  inceptionChart: InceptionChartSchema.optional(),
  completedAtIso: z.string().optional(),
  notes: z.string(),
  sensoryScores: EsmsSchema,
});

const ExperimentArchiveSchema = z.array(SessionRecordSchema);

function normalizeSealMode(seal: SealMode | undefined): SealMode {
  return seal ?? "open";
}

function normalizeStep(
  step: z.infer<typeof ProcedureStepSchema>,
): ExperimentProcedureStep {
  return {
    index: step.index,
    phaseTag: step.phaseTag,
    title: step.title,
    hermeticLatin: step.hermeticLatin,
    durationSeconds: step.durationSeconds,
    instruction: step.instruction,
    sensoryCue: step.sensoryCue,
    ...(step.completedAtIso !== undefined ? { completedAtIso: step.completedAtIso } : {}),
  };
}

function normalizeRecord(
  raw: z.infer<typeof SessionRecordSchema>,
): ExperimentSessionRecord {
  const { sealMode, durationMinutes, ...restVessel } = raw.vesselState;
  return {
    id: raw.id,
    title: raw.title,
    hypothesis: raw.hypothesis,
    catalystAxis: raw.catalystAxis,
    committedEsmsAmount: raw.committedEsmsAmount,
    protocolId: raw.protocolId,
    vesselId: raw.vesselId,
    vesselState: {
      ...restVessel,
      sealMode: normalizeSealMode(sealMode),
      ...(durationMinutes !== undefined ? { durationMinutes } : {}),
    },
    status: raw.status,
    activeStepIndex: raw.activeStepIndex,
    steps: raw.steps.map(normalizeStep),
    ...(raw.inceptionChart !== undefined ? { inceptionChart: raw.inceptionChart } : {}),
    ...(raw.completedAtIso !== undefined ? { completedAtIso: raw.completedAtIso } : {}),
    notes: raw.notes,
    sensoryScores: raw.sensoryScores,
  };
}

export function loadExperimentArchive(): ExperimentSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ARCHIVE_KEY);
    if (raw === null) return [];
    const parsed = ExperimentArchiveSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.map(normalizeRecord);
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
