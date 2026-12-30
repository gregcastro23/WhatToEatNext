/**
 * SQL persistence helpers for Vas Hermeticum Vessel Experiments (Migration 114).
 * Split from vesselExperimentStore.ts to keep every module concise and readable.
 *
 * @file src/services/vesselExperimentSql.ts
 */

import crypto from "node:crypto";
import type {
  EsmsCatalystAxis,
  ExperimentSessionRecord,
} from "@/lib/api/parsers/vesselExperimentPrimitives";
import { _logger } from "@/lib/logger";
import {
  isPgMissingTableError,
  mapDbRowToRecord,
  type VesselExperimentDbRow,
} from "@/services/vesselExperimentRow";

export function generateShareSlug(): string {
  return crypto.randomBytes(8).toString("hex");
}

export async function runUpsertQuery(
  db: typeof import("@/lib/database"),
  args: {
    readonly userId: string;
    readonly exp: ExperimentSessionRecord;
    readonly isPublic: boolean;
    readonly spentAxis: EsmsCatalystAxis | null;
    readonly spentAmount: number;
    readonly txnGroupId: string | null;
  },
): Promise<ExperimentSessionRecord | null> {
  const { userId, exp, isPublic, spentAxis, spentAmount, txnGroupId } = args;
  const shareSlug = exp.shareSlug ?? generateShareSlug();
  const res = await db.executeQuery<VesselExperimentDbRow>(
    `INSERT INTO vessel_experiments (
      id, user_id, share_slug, is_public, title, hypothesis, catalyst_axis,
      committed_esms_amount, esms_spent_axis, esms_spent_amount, spend_txn_group_id,
      protocol_id, vessel_id, vessel_state, status, active_step_index, steps,
      inception_chart, sensory_scores, notes, ignited_at, completed_at, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,$16,$17::jsonb,
      $18::jsonb,$19::jsonb,$20,$21,$22,now()
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title, hypothesis = EXCLUDED.hypothesis,
      vessel_id = EXCLUDED.vessel_id, vessel_state = EXCLUDED.vessel_state,
      status = EXCLUDED.status, active_step_index = EXCLUDED.active_step_index,
      steps = EXCLUDED.steps,
      inception_chart = COALESCE(vessel_experiments.inception_chart, EXCLUDED.inception_chart),
      sensory_scores = EXCLUDED.sensory_scores, notes = EXCLUDED.notes,
      is_public = COALESCE($4, vessel_experiments.is_public),
      esms_spent_axis = COALESCE(vessel_experiments.esms_spent_axis, EXCLUDED.esms_spent_axis),
      esms_spent_amount = GREATEST(vessel_experiments.esms_spent_amount, EXCLUDED.esms_spent_amount),
      spend_txn_group_id = COALESCE(vessel_experiments.spend_txn_group_id, EXCLUDED.spend_txn_group_id),
      completed_at = COALESCE(vessel_experiments.completed_at, EXCLUDED.completed_at),
      updated_at = now()
    WHERE vessel_experiments.user_id = EXCLUDED.user_id
    RETURNING *`,
    [
      exp.id, userId, shareSlug, isPublic, exp.title.slice(0, 120), exp.hypothesis.slice(0, 300),
      exp.catalystAxis, exp.committedEsmsAmount, spentAxis, spentAmount, txnGroupId,
      exp.protocolId, exp.vesselId, JSON.stringify(exp.vesselState), exp.status,
      Math.max(0, Math.floor(exp.activeStepIndex)), JSON.stringify(exp.steps),
      exp.inceptionChart ? JSON.stringify(exp.inceptionChart) : null,
      JSON.stringify(exp.sensoryScores), exp.notes,
      exp.inceptionChart?.capturedAtIso ?? null, exp.completedAtIso ?? null,
    ],
  );
  const [row] = res.rows;
  return row ? mapDbRowToRecord(row) : null;
}

export async function runMergeQueries(
  db: typeof import("@/lib/database"),
  userId: string,
  candidates: readonly ExperimentSessionRecord[],
): Promise<number> {
  let mergedCount = 0;
  for (const exp of candidates) {
    try {
      const res = await db.executeQuery(
        `INSERT INTO vessel_experiments (
          id, user_id, share_slug, is_public, title, hypothesis, catalyst_axis,
          committed_esms_amount, protocol_id, vessel_id, vessel_state, status,
          active_step_index, steps, inception_chart, sensory_scores, notes, ignited_at, completed_at
        ) VALUES ($1,$2,$3,false,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb,$14::jsonb,$15::jsonb,$16,$17,$18)
        ON CONFLICT (id) DO NOTHING`,
        [
          exp.id, userId, generateShareSlug(), exp.title.slice(0, 120), exp.hypothesis.slice(0, 300),
          exp.catalystAxis, exp.committedEsmsAmount, exp.protocolId, exp.vesselId,
          JSON.stringify(exp.vesselState), exp.status, Math.max(0, Math.floor(exp.activeStepIndex)),
          JSON.stringify(exp.steps), exp.inceptionChart ? JSON.stringify(exp.inceptionChart) : null,
          JSON.stringify(exp.sensoryScores), exp.notes, exp.inceptionChart?.capturedAtIso ?? null, exp.completedAtIso ?? null,
        ],
      );
      if ((res.rowCount ?? 0) > 0) mergedCount += 1;
    } catch (err) {
      if (isPgMissingTableError(err)) break;
      _logger.error("[vesselExperimentSql] merge item failed:", err);
    }
  }
  return mergedCount;
}

export async function runUpdateQuery(
  db: typeof import("@/lib/database"),
  args: {
    readonly userId: string;
    readonly merged: ExperimentSessionRecord;
    readonly rewardAxis: EsmsCatalystAxis | null;
    readonly rewardAmount: number;
  },
): Promise<ExperimentSessionRecord | null> {
  const { userId, merged, rewardAxis, rewardAmount } = args;
  const res = await db.executeQuery<VesselExperimentDbRow>(
    `UPDATE vessel_experiments SET
      title = $3, hypothesis = $4, status = $5, active_step_index = $6,
      steps = $7::jsonb, notes = $8, sensory_scores = $9::jsonb, is_public = $10,
      completed_at = COALESCE(completed_at, $11),
      completion_reward_axis = COALESCE(completion_reward_axis, $12),
      completion_reward_amount = GREATEST(completion_reward_amount, $13),
      updated_at = now()
    WHERE id = $1 AND user_id = $2
    RETURNING *`,
    [
      merged.id, userId, merged.title, merged.hypothesis, merged.status,
      merged.activeStepIndex, JSON.stringify(merged.steps), merged.notes,
      JSON.stringify(merged.sensoryScores), merged.isPublic === true,
      merged.completedAtIso ?? null, rewardAxis, rewardAmount,
    ],
  );
  const [row] = res.rows;
  return row ? mapDbRowToRecord(row) : null;
}
