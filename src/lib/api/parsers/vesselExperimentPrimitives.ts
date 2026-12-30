/**
 * Canonical types and zero-dependency runtime guards for Vas Hermeticum
 * Vessel Experiment Sessions. Zero `zod`, zero `as`, zero `!`, zero `any`.
 *
 * @file src/lib/api/parsers/vesselExperimentPrimitives.ts
 */

import type { SealMode, VesselState } from "@/lib/cooking/vesselState";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export type EsmsCatalystAxis = "Spirit" | "Essence" | "Matter" | "Substance";
export type ExperimentSessionStatus = "configuring" | "active" | "completed";
export type InceptionChartSource = "live-ephemeris" | "context-ephemeris";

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
  readonly source: InceptionChartSource;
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
  readonly shareSlug?: string;
  readonly isPublic?: boolean;
  readonly esmsSpentAxis?: EsmsCatalystAxis;
  readonly esmsSpentAmount?: number;
  readonly completionRewardAxis?: EsmsCatalystAxis;
  readonly completionRewardAmount?: number;
  readonly updatedAtIso?: string;
}

export interface ExperimentEconomyReceipt {
  readonly spent?: {
    readonly axis: EsmsCatalystAxis;
    readonly amount: number;
    readonly transactionGroupId: string;
  };
  readonly reward?: {
    readonly tokenType: string;
    readonly amount: number;
    readonly hint: string;
  };
}

export const ESMS_AXES: readonly EsmsCatalystAxis[] = [
  "Spirit",
  "Essence",
  "Matter",
  "Substance",
];

export function readCatalystAxis(value: unknown): EsmsCatalystAxis | undefined {
  if (
    value === "Spirit" ||
    value === "Essence" ||
    value === "Matter" ||
    value === "Substance"
  ) {
    return value;
  }
  return undefined;
}

export function readSessionStatus(value: unknown): ExperimentSessionStatus | undefined {
  if (value === "configuring" || value === "active" || value === "completed") {
    return value;
  }
  return undefined;
}

function readSealMode(value: unknown): SealMode | undefined {
  if (
    value === "open" ||
    value === "hermetic_sealed" ||
    value === "pressure_regulated" ||
    value === "vacuum_pumped"
  ) {
    return value;
  }
  return undefined;
}

function readChartSource(value: unknown): InceptionChartSource | undefined {
  if (value === "live-ephemeris" || value === "context-ephemeris") return value;
  return undefined;
}

export function readEsmsValues(value: unknown): EsmsValues | undefined {
  if (!isPlainObject(value)) return undefined;
  const spirit = readFiniteNumber(value.Spirit);
  const essence = readFiniteNumber(value.Essence);
  const matter = readFiniteNumber(value.Matter);
  const substance = readFiniteNumber(value.Substance);
  if (spirit === undefined || essence === undefined || matter === undefined || substance === undefined) {
    return undefined;
  }
  return { Spirit: spirit, Essence: essence, Matter: matter, Substance: substance };
}

export function readElementValues(value: unknown): ElementValues | undefined {
  if (!isPlainObject(value)) return undefined;
  const fire = readFiniteNumber(value.Fire);
  const water = readFiniteNumber(value.Water);
  const earth = readFiniteNumber(value.Earth);
  const air = readFiniteNumber(value.Air);
  if (fire === undefined || water === undefined || earth === undefined || air === undefined) {
    return undefined;
  }
  return { Fire: fire, Water: water, Earth: earth, Air: air };
}

function readPlacement(value: unknown): InceptionPlanetPlacement | undefined {
  if (!isPlainObject(value)) return undefined;
  const planet = readString(value.planet);
  const sign = readString(value.sign);
  const degree = readFiniteNumber(value.degree);
  const minute = readFiniteNumber(value.minute);
  const exactLongitude = readFiniteNumber(value.exactLongitude);
  if (!planet || !sign || degree === undefined || minute === undefined || exactLongitude === undefined) {
    return undefined;
  }
  if (typeof value.isRetrograde !== "boolean") return undefined;
  return { planet, sign, degree, minute, exactLongitude, isRetrograde: value.isRetrograde };
}

function readPlacementsArray(value: unknown): InceptionPlanetPlacement[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const placements: InceptionPlanetPlacement[] = [];
  for (const item of value) {
    const parsed = readPlacement(item);
    if (!parsed) return undefined;
    placements.push(parsed);
  }
  return placements;
}

export function readInceptionChart(value: unknown): InceptionChartSnapshot | undefined {
  if (!isPlainObject(value) || typeof value.isDiurnal !== "boolean") return undefined;
  const capturedAtIso = readString(value.capturedAtIso);
  const planetaryHour = readString(value.planetaryHour);
  const dominantSkyAxis = readCatalystAxis(value.dominantSkyAxis);
  const source = readChartSource(value.source);
  const esms = readEsmsValues(value.esms);
  const elements = readElementValues(value.elements);
  const placements = readPlacementsArray(value.placements);
  if (!capturedAtIso || !planetaryHour || !dominantSkyAxis || !source || !esms || !elements || !placements) {
    return undefined;
  }
  return { capturedAtIso, isDiurnal: value.isDiurnal, planetaryHour, dominantSkyAxis, source, esms, elements, placements };
}

export function readProcedureStep(value: unknown): ExperimentProcedureStep | undefined {
  if (!isPlainObject(value)) return undefined;
  const index = readFiniteNumber(value.index);
  const phaseTag = readString(value.phaseTag);
  const title = readString(value.title);
  const hermeticLatin = readString(value.hermeticLatin);
  const durationSeconds = readFiniteNumber(value.durationSeconds);
  const instruction = readString(value.instruction);
  const sensoryCue = readString(value.sensoryCue);
  if (
    index === undefined || !phaseTag || !title || !hermeticLatin ||
    durationSeconds === undefined || !instruction || !sensoryCue
  ) {
    return undefined;
  }
  const completedAtIso = readString(value.completedAtIso);
  return {
    index, phaseTag, title, hermeticLatin, durationSeconds, instruction, sensoryCue,
    ...(completedAtIso !== undefined ? { completedAtIso } : {}),
  };
}

export function readProcedureStepsArray(value: unknown): ExperimentProcedureStep[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const steps: ExperimentProcedureStep[] = [];
  for (const item of value) {
    const parsed = readProcedureStep(item);
    if (!parsed) return undefined;
    steps.push(parsed);
  }
  return steps;
}

export function readVesselState(value: unknown): VesselState | undefined {
  if (!isPlainObject(value)) return undefined;
  const pressureKpa = readFiniteNumber(value.pressureKpa);
  const temperatureC = readFiniteNumber(value.temperatureC);
  const humidityPct = readFiniteNumber(value.humidityPct);
  const headspaceC = readFiniteNumber(value.headspaceC);
  if (pressureKpa === undefined || temperatureC === undefined || humidityPct === undefined || headspaceC === undefined) {
    return undefined;
  }
  const sealMode = readSealMode(value.sealMode) ?? "open";
  const durationMinutes = readFiniteNumber(value.durationMinutes);
  return {
    pressureKpa,
    temperatureC,
    humidityPct,
    headspaceC,
    sealMode,
    ...(durationMinutes !== undefined ? { durationMinutes } : {}),
  };
}
