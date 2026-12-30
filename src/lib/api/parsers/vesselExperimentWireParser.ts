/**
 * Pure zero-dependency wire parsers & `.safeParse()` request validators for
 * Vas Hermeticum Vessel Experiments and live sky fetches.
 * Zero `zod`, zero `as`, zero `!`, zero `any`.
 *
 * @file src/lib/api/parsers/vesselExperimentWireParser.ts
 */

import {
  readCatalystAxis,
  readElementValues,
  readEsmsValues,
  readInceptionChart,
  readProcedureStepsArray,
  readSessionStatus,
  readVesselState,
  type ElementValues,
  type EsmsValues,
  type ExperimentEconomyReceipt,
  type ExperimentProcedureStep,
  type ExperimentSessionRecord,
  type ExperimentSessionStatus,
} from "./vesselExperimentPrimitives";
import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export type SafeParseResult<T> =
  | { readonly success: true; readonly data: T }
  | { readonly success: false; readonly error: string };

export interface UpsertExperimentRequest {
  readonly experiment: ExperimentSessionRecord;
  readonly spendEsmsCatalyst?: boolean;
  readonly isPublic?: boolean;
}

export interface UpdateExperimentPatch {
  readonly status?: ExperimentSessionStatus;
  readonly activeStepIndex?: number;
  readonly steps?: readonly ExperimentProcedureStep[];
  readonly notes?: string;
  readonly sensoryScores?: EsmsValues;
  readonly isPublic?: boolean;
  readonly title?: string;
  readonly hypothesis?: string;
  readonly completedAtIso?: string;
}

export interface MergeExperimentsRequest {
  readonly experiments: readonly ExperimentSessionRecord[];
}

export interface LivePlanetaryRowWire {
  readonly name: string;
  readonly position: {
    readonly sign: string;
    readonly degree: number;
    readonly minute?: number;
    readonly exactLongitude?: number;
    readonly isRetrograde?: boolean;
  };
}

export interface LivePlanetaryWire {
  readonly isDiurnal?: boolean;
  readonly planets: readonly LivePlanetaryRowWire[];
}

export interface LiveQuantitiesWire {
  readonly quantities?: EsmsValues;
  readonly elementalBalance?: ElementValues;
}

const EXPERIMENT_ID_PATTERN = /^[A-Za-z0-9_-]{6,48}$/;

function readOptionalMeta(raw: Record<string, unknown>): Partial<ExperimentSessionRecord> {
  const shareSlug = readString(raw.shareSlug);
  const isPublic = typeof raw.isPublic === "boolean" ? raw.isPublic : undefined;
  const esmsSpentAxis = readCatalystAxis(raw.esmsSpentAxis);
  const esmsSpentAmount = readFiniteNumber(raw.esmsSpentAmount);
  const completionRewardAxis = readCatalystAxis(raw.completionRewardAxis);
  const completionRewardAmount = readFiniteNumber(raw.completionRewardAmount);
  const updatedAtIso = readString(raw.updatedAtIso);
  return {
    ...(shareSlug !== undefined ? { shareSlug } : {}),
    ...(isPublic !== undefined ? { isPublic } : {}),
    ...(esmsSpentAxis !== undefined ? { esmsSpentAxis } : {}),
    ...(esmsSpentAmount !== undefined ? { esmsSpentAmount } : {}),
    ...(completionRewardAxis !== undefined ? { completionRewardAxis } : {}),
    ...(completionRewardAmount !== undefined ? { completionRewardAmount } : {}),
    ...(updatedAtIso !== undefined ? { updatedAtIso } : {}),
  };
}

function readCoreStrings(raw: Record<string, unknown>): {
  readonly id: string;
  readonly title: string;
  readonly hypothesis: string;
  readonly protocolId: string;
  readonly vesselId: string;
  readonly notes: string;
} | null {
  const id = readString(raw.id);
  const title = readString(raw.title);
  const hypothesis = readString(raw.hypothesis);
  const protocolId = readString(raw.protocolId);
  const vesselId = readString(raw.vesselId);
  const notes = readString(raw.notes);
  if (!id || title === undefined || hypothesis === undefined || !protocolId || !vesselId || notes === undefined) return null;
  return { id, title, hypothesis, protocolId, vesselId, notes };
}

export function parseExperimentSessionRecord(raw: unknown): ExperimentSessionRecord | null {
  if (!isPlainObject(raw)) return null;
  const strings = readCoreStrings(raw);
  const catalystAxis = readCatalystAxis(raw.catalystAxis);
  const committedEsmsAmount = readFiniteNumber(raw.committedEsmsAmount);
  const vesselState = readVesselState(raw.vesselState);
  const status = readSessionStatus(raw.status);
  const activeStepIndex = readFiniteNumber(raw.activeStepIndex);
  const steps = readProcedureStepsArray(raw.steps);
  const sensoryScores = readEsmsValues(raw.sensoryScores);
  if (!strings || !catalystAxis || committedEsmsAmount === undefined || !vesselState || !status || activeStepIndex === undefined || !steps || !sensoryScores) {
    return null;
  }
  const inceptionChart = readInceptionChart(raw.inceptionChart);
  const completedAtIso = readString(raw.completedAtIso);
  return {
    ...strings, catalystAxis, committedEsmsAmount, vesselState, status, activeStepIndex, steps, sensoryScores,
    ...(inceptionChart !== undefined ? { inceptionChart } : {}),
    ...(completedAtIso !== undefined ? { completedAtIso } : {}),
    ...readOptionalMeta(raw),
  };
}

export function parseExperimentArchive(raw: unknown): ExperimentSessionRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(parseExperimentSessionRecord).filter((r): r is ExperimentSessionRecord => r !== null);
}

function parsePlanetaryRow(row: unknown): LivePlanetaryRowWire | null {
  if (!isPlainObject(row) || !isPlainObject(row.position)) return null;
  const name = readString(row.name);
  const sign = readString(row.position.sign);
  const degree = readFiniteNumber(row.position.degree);
  if (!name || !sign || degree === undefined) return null;
  const minute = readFiniteNumber(row.position.minute);
  const exactLongitude = readFiniteNumber(row.position.exactLongitude);
  const isRetrograde = typeof row.position.isRetrograde === "boolean" ? row.position.isRetrograde : undefined;
  return {
    name,
    position: {
      sign, degree,
      ...(minute !== undefined ? { minute } : {}),
      ...(exactLongitude !== undefined ? { exactLongitude } : {}),
      ...(isRetrograde !== undefined ? { isRetrograde } : {}),
    },
  };
}

export function parseLivePlanetaryWire(raw: unknown): LivePlanetaryWire {
  if (!isPlainObject(raw)) return { planets: [] };
  const isDiurnal = typeof raw.isDiurnal === "boolean" ? raw.isDiurnal : undefined;
  const planets = Array.isArray(raw.planets)
    ? raw.planets.map(parsePlanetaryRow).filter((r): r is LivePlanetaryRowWire => r !== null)
    : [];
  return { ...(isDiurnal !== undefined ? { isDiurnal } : {}), planets };
}

export function parseLiveQuantitiesWire(raw: unknown): LiveQuantitiesWire {
  if (!isPlainObject(raw)) return {};
  const quantities = readEsmsValues(raw.quantities);
  const elementalBalance = isPlainObject(raw.circuit) ? readElementValues(raw.circuit.elementalBalance) : undefined;
  return {
    ...(quantities !== undefined ? { quantities } : {}),
    ...(elementalBalance !== undefined ? { elementalBalance } : {}),
  };
}

function validateExperimentBounds(exp: ExperimentSessionRecord): string | null {
  if (!EXPERIMENT_ID_PATTERN.test(exp.id)) return "Invalid experiment payload or id";
  if (exp.title.length > 120 || exp.hypothesis.length > 300) return "Experiment title or hypothesis exceeds limit";
  if (exp.committedEsmsAmount < 0 || exp.committedEsmsAmount > 100) return "Invalid committed ESMS amount";
  return null;
}

export const UpsertExperimentRequestParser = {
  safeParse(raw: unknown): SafeParseResult<UpsertExperimentRequest> {
    if (!isPlainObject(raw)) return { success: false, error: "Request body must be an object" };
    const experiment = parseExperimentSessionRecord(raw.experiment);
    if (!experiment) return { success: false, error: "Invalid experiment payload or id" };
    const boundErr = validateExperimentBounds(experiment);
    if (boundErr) return { success: false, error: boundErr };
    const spendEsmsCatalyst = typeof raw.spendEsmsCatalyst === "boolean" ? raw.spendEsmsCatalyst : undefined;
    const isPublic = typeof raw.isPublic === "boolean" ? raw.isPublic : undefined;
    return { success: true, data: { experiment, ...(spendEsmsCatalyst !== undefined ? { spendEsmsCatalyst } : {}), ...(isPublic !== undefined ? { isPublic } : {}) } };
  },
};

function validatePatchStrings(raw: Record<string, unknown>): { readonly error?: string; readonly patch: Partial<UpdateExperimentPatch> } {
  const title = readString(raw.title);
  const hypothesis = readString(raw.hypothesis);
  const notes = readString(raw.notes);
  const completedAtIso = readString(raw.completedAtIso);
  if (title !== undefined && title.length > 120) return { error: "Title exceeds 120 chars", patch: {} };
  if (hypothesis !== undefined && hypothesis.length > 300) return { error: "Hypothesis exceeds 300 chars", patch: {} };
  if (notes !== undefined && notes.length > 10000) return { error: "Notes exceed 10000 chars", patch: {} };
  return { patch: { ...(title !== undefined ? { title } : {}), ...(hypothesis !== undefined ? { hypothesis } : {}), ...(notes !== undefined ? { notes } : {}), ...(completedAtIso !== undefined ? { completedAtIso } : {}) } };
}

export const UpdateExperimentRequestParser = {
  safeParse(raw: unknown): SafeParseResult<UpdateExperimentPatch> {
    if (!isPlainObject(raw)) return { success: false, error: "Request body must be an object" };
    const strCheck = validatePatchStrings(raw);
    if (strCheck.error) return { success: false, error: strCheck.error };
    const activeStepIndex = readFiniteNumber(raw.activeStepIndex);
    if (activeStepIndex !== undefined && activeStepIndex < 0) return { success: false, error: "Invalid activeStepIndex" };
    const status = readSessionStatus(raw.status);
    const steps = readProcedureStepsArray(raw.steps);
    const sensoryScores = readEsmsValues(raw.sensoryScores);
    const isPublic = typeof raw.isPublic === "boolean" ? raw.isPublic : undefined;
    return {
      success: true,
      data: {
        ...strCheck.patch,
        ...(status !== undefined ? { status } : {}),
        ...(activeStepIndex !== undefined ? { activeStepIndex: Math.floor(activeStepIndex) } : {}),
        ...(steps !== undefined ? { steps } : {}),
        ...(sensoryScores !== undefined ? { sensoryScores } : {}),
        ...(isPublic !== undefined ? { isPublic } : {}),
      },
    };
  },
};

export const MergeExperimentsRequestParser = {
  safeParse(raw: unknown): SafeParseResult<MergeExperimentsRequest> {
    if (!isPlainObject(raw) || !Array.isArray(raw.experiments)) return { success: false, error: "Expected experiments array" };
    const valid = parseExperimentArchive(raw.experiments.slice(0, 10)).filter((p) => EXPERIMENT_ID_PATTERN.test(p.id) && p.inceptionChart !== undefined);
    return { success: true, data: { experiments: valid } };
  },
};

function readSpentReceipt(raw: unknown): ExperimentEconomyReceipt["spent"] {
  if (!isPlainObject(raw)) return undefined;
  const axis = readCatalystAxis(raw.axis);
  const amount = readFiniteNumber(raw.amount);
  const transactionGroupId = readString(raw.transactionGroupId);
  return axis && amount !== undefined && transactionGroupId ? { axis, amount, transactionGroupId } : undefined;
}

function readRewardReceipt(raw: unknown): ExperimentEconomyReceipt["reward"] {
  if (!isPlainObject(raw)) return undefined;
  const tokenType = readString(raw.tokenType);
  const amount = readFiniteNumber(raw.amount);
  const hint = readString(raw.hint);
  return tokenType && amount !== undefined && hint ? { tokenType, amount, hint } : undefined;
}

function parseEconomyReceipt(raw: unknown): ExperimentEconomyReceipt | undefined {
  if (!isPlainObject(raw)) return undefined;
  const spent = readSpentReceipt(raw.spent);
  const reward = readRewardReceipt(raw.reward);
  return spent || reward ? { ...(spent ? { spent } : {}), ...(reward ? { reward } : {}) } : undefined;
}

export function parseExperimentsListResponse(raw: unknown): { readonly success: boolean; readonly experiments: ExperimentSessionRecord[]; readonly mergedCount?: number } {
  if (!isPlainObject(raw)) return { success: false, experiments: [] };
  const mergedCount = readFiniteNumber(raw.mergedCount);
  return { success: raw.success === true, experiments: parseExperimentArchive(raw.experiments), ...(mergedCount !== undefined ? { mergedCount } : {}) };
}

export function parseExperimentDetailResponse(raw: unknown): { readonly success: boolean; readonly experiment: ExperimentSessionRecord | null } {
  if (!isPlainObject(raw)) return { success: false, experiment: null };
  return { success: raw.success === true, experiment: parseExperimentSessionRecord(raw.experiment) };
}

export function parseExperimentMutationResponse(raw: unknown): { readonly success: boolean; readonly experiment: ExperimentSessionRecord | null; readonly economy?: ExperimentEconomyReceipt; readonly reason?: string; readonly message?: string } {
  if (!isPlainObject(raw)) return { success: false, experiment: null };
  const economy = parseEconomyReceipt(raw.economy);
  const reason = readString(raw.reason);
  const message = readString(raw.message);
  return { success: raw.success === true, experiment: parseExperimentSessionRecord(raw.experiment), ...(economy !== undefined ? { economy } : {}), ...(reason !== undefined ? { reason } : {}), ...(message !== undefined ? { message } : {}) };
}

export function parseExperimentDeleteResponse(raw: unknown): { readonly success: boolean; readonly deletedId?: string } {
  if (!isPlainObject(raw)) return { success: false };
  const deletedId = readString(raw.deletedId);
  return { success: raw.success === true, ...(deletedId !== undefined ? { deletedId } : {}) };
}
