/**
 * Row mapping & economy helpers for persisted Vas Hermeticum Vessel Experiments.
 * Zero `as`, zero `!`, zero `any`.
 *
 * @file src/services/vesselExperimentRow.ts
 */

import {
  readCatalystAxis,
  readEsmsValues,
  readInceptionChart,
  readProcedureStepsArray,
  readSessionStatus,
  readVesselState,
  type EsmsCatalystAxis,
  type ExperimentSessionRecord,
} from "@/lib/api/parsers/vesselExperimentPrimitives";

export interface VesselExperimentDbRow {
  readonly id?: unknown;
  readonly user_id?: unknown;
  readonly share_slug?: unknown;
  readonly is_public?: unknown;
  readonly title?: unknown;
  readonly hypothesis?: unknown;
  readonly catalyst_axis?: unknown;
  readonly committed_esms_amount?: unknown;
  readonly esms_spent_axis?: unknown;
  readonly esms_spent_amount?: unknown;
  readonly spend_txn_group_id?: unknown;
  readonly completion_reward_axis?: unknown;
  readonly completion_reward_amount?: unknown;
  readonly protocol_id?: unknown;
  readonly vessel_id?: unknown;
  readonly vessel_state?: unknown;
  readonly status?: unknown;
  readonly active_step_index?: unknown;
  readonly steps?: unknown;
  readonly inception_chart?: unknown;
  readonly sensory_scores?: unknown;
  readonly notes?: unknown;
  readonly completed_at?: unknown;
  readonly updated_at?: unknown;
}

export function parseDbNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number.parseFloat(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function parseDbIso(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.length > 0) return value;
  return undefined;
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed;
  } catch {
    return null;
  }
}

export function isPgMissingTableError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  return Reflect.get(err, "code") === "42P01";
}

export function buildSingleAxisAmounts(
  axis: EsmsCatalystAxis,
  amount: number,
): { spirit: number; essence: number; matter: number; substance: number } {
  return {
    spirit: axis === "Spirit" ? amount : 0,
    essence: axis === "Essence" ? amount : 0,
    matter: axis === "Matter" ? amount : 0,
    substance: axis === "Substance" ? amount : 0,
  };
}

function readOptionalRowMeta(row: VesselExperimentDbRow): Partial<ExperimentSessionRecord> {
  const inceptionChart = readInceptionChart(parseJsonValue(row.inception_chart));
  const shareSlug = typeof row.share_slug === "string" ? row.share_slug : undefined;
  const esmsSpentAxis = readCatalystAxis(row.esms_spent_axis);
  const esmsSpentAmount = parseDbNumber(row.esms_spent_amount, 0);
  const rewardAxis = readCatalystAxis(row.completion_reward_axis);
  const rewardAmount = parseDbNumber(row.completion_reward_amount, 0);
  const completedAtIso = parseDbIso(row.completed_at);
  const updatedAtIso = parseDbIso(row.updated_at);
  return {
    isPublic: row.is_public === true,
    ...(inceptionChart !== undefined ? { inceptionChart } : {}),
    ...(completedAtIso !== undefined ? { completedAtIso } : {}),
    ...(shareSlug !== undefined ? { shareSlug } : {}),
    ...(esmsSpentAxis !== undefined ? { esmsSpentAxis } : {}),
    ...(esmsSpentAmount > 0 ? { esmsSpentAmount } : {}),
    ...(rewardAxis !== undefined ? { completionRewardAxis: rewardAxis } : {}),
    ...(rewardAmount > 0 ? { completionRewardAmount: rewardAmount } : {}),
    ...(updatedAtIso !== undefined ? { updatedAtIso } : {}),
  };
}

function readStr(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function mapDbRowToRecord(row: VesselExperimentDbRow): ExperimentSessionRecord | null {
  const id = readStr(row.id);
  const title = readStr(row.title);
  const catalystAxis = readCatalystAxis(row.catalyst_axis);
  const protocolId = readStr(row.protocol_id);
  const vesselId = readStr(row.vessel_id);
  const vesselState = readVesselState(parseJsonValue(row.vessel_state));
  const status = readSessionStatus(row.status);
  const sensoryScores = readEsmsValues(parseJsonValue(row.sensory_scores));
  if (!id || title === undefined || !catalystAxis || !protocolId || !vesselId || !vesselState || !status || !sensoryScores) {
    return null;
  }
  return {
    id,
    title,
    hypothesis: readStr(row.hypothesis) ?? "",
    catalystAxis,
    committedEsmsAmount: parseDbNumber(row.committed_esms_amount, 0),
    protocolId,
    vesselId,
    vesselState,
    status,
    activeStepIndex: Math.max(0, Math.floor(parseDbNumber(row.active_step_index, 0))),
    steps: readProcedureStepsArray(parseJsonValue(row.steps)) ?? [],
    notes: readStr(row.notes) ?? "",
    sensoryScores,
    ...readOptionalRowMeta(row),
  };
}
