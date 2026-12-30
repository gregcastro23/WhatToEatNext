/**
 * Persistence store & idempotent ESMS economy integration for Vas Hermeticum
 * Vessel Experiments (Migration 114). Zero `as`/`!`/`any`.
 *
 * @file src/services/vesselExperimentStore.ts
 */

import type {
  EsmsCatalystAxis,
  ExperimentEconomyReceipt,
  ExperimentSessionRecord,
} from "@/lib/api/parsers/vesselExperimentPrimitives";
import type { UpdateExperimentPatch } from "@/lib/api/parsers/vesselExperimentWireParser";
import { _logger } from "@/lib/logger";
import { practiceRewardService } from "@/services/practiceRewardService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import {
  buildSingleAxisAmounts,
  isPgMissingTableError,
  mapDbRowToRecord,
  parseDbNumber,
  type VesselExperimentDbRow,
} from "@/services/vesselExperimentRow";
import {
  generateShareSlug,
  runMergeQueries,
  runUpdateQuery,
  runUpsertQuery,
} from "@/services/vesselExperimentSql";

export type UpsertExperimentResult =
  | { readonly ok: true; readonly experiment: ExperimentSessionRecord; readonly economy?: ExperimentEconomyReceipt; readonly created: boolean }
  | { readonly ok: false; readonly status: 402 | 500 | 503; readonly reason: string; readonly message: string };

export type UpdateExperimentResult =
  | { readonly ok: true; readonly experiment: ExperimentSessionRecord; readonly economy?: ExperimentEconomyReceipt }
  | { readonly ok: false; readonly status: 404 | 500 | 503; readonly message: string };

interface ChargeSuccess {
  readonly ok: true;
  readonly spentAxis: EsmsCatalystAxis | null;
  readonly spentAmount: number;
  readonly txnGroupId: string | null;
  readonly freshDebit: boolean;
}

const memoryStore = new Map<string, { readonly userId: string; readonly record: ExperimentSessionRecord }>();
let dbModule: typeof import("@/lib/database") | null = null;

async function getDb(): Promise<typeof import("@/lib/database") | null> {
  if (typeof window !== "undefined" || !process.env.DATABASE_URL) return null;
  dbModule ??= await import("@/lib/database").catch(() => null);
  return dbModule;
}

function clampSpendAmount(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(5, Math.max(1, Math.round(raw * 100) / 100));
}

function buildSpentEconomy(charge: ChargeSuccess): ExperimentEconomyReceipt | undefined {
  if (!charge.freshDebit || !charge.spentAxis || !charge.txnGroupId) return undefined;
  return { spent: { axis: charge.spentAxis, amount: charge.spentAmount, transactionGroupId: charge.txnGroupId } };
}

function applyPatchToRecord(existing: ExperimentSessionRecord, patch: UpdateExperimentPatch): ExperimentSessionRecord {
  const { title, hypothesis, status, activeStepIndex, steps, notes, sensoryScores, isPublic, completedAtIso } = patch;
  return {
    ...existing,
    ...(title !== undefined ? { title: title.slice(0, 120) } : {}),
    ...(hypothesis !== undefined ? { hypothesis: hypothesis.slice(0, 300) } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(activeStepIndex !== undefined ? { activeStepIndex } : {}),
    ...(steps !== undefined ? { steps } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(sensoryScores !== undefined ? { sensoryScores } : {}),
    ...(isPublic !== undefined ? { isPublic } : {}),
    ...(completedAtIso !== undefined ? { completedAtIso } : {}),
    updatedAtIso: new Date().toISOString(),
  };
}

function getMemoryByIdOrSlug(idOrSlug: string, viewerUserId: string | null): ExperimentSessionRecord | null {
  for (const entry of memoryStore.values()) {
    const matches = entry.record.id === idOrSlug || entry.record.shareSlug === idOrSlug;
    if (matches && (entry.userId === viewerUserId || entry.record.isPublic === true)) return entry.record;
  }
  return null;
}

export async function listUserExperiments(userId: string, limit = 25): Promise<ExperimentSessionRecord[]> {
  const safeLimit = Math.min(50, Math.max(1, Math.floor(limit)));
  const db = await getDb();
  if (!db) return [...memoryStore.values()].filter((e) => e.userId === userId).map((e) => e.record).slice(0, safeLimit);
  try {
    const res = await db.executeQuery<VesselExperimentDbRow>(
      `SELECT * FROM vessel_experiments WHERE user_id = $1 ORDER BY updated_at DESC LIMIT $2`,
      [userId, safeLimit],
    );
    return res.rows.map(mapDbRowToRecord).filter((r): r is ExperimentSessionRecord => r !== null);
  } catch (err) {
    if (!isPgMissingTableError(err)) _logger.error("[vesselExperimentStore] list failed:", err);
    return [];
  }
}

export async function getExperimentByIdOrSlug(idOrSlug: string, viewerUserId: string | null): Promise<ExperimentSessionRecord | null> {
  const db = await getDb();
  if (!db) return getMemoryByIdOrSlug(idOrSlug, viewerUserId);
  try {
    const res = await db.executeQuery<VesselExperimentDbRow>(
      `SELECT * FROM vessel_experiments WHERE (id = $1 OR share_slug = $1) LIMIT 1`,
      [idOrSlug],
    );
    const [row] = res.rows;
    if (!row) return null;
    const isOwner = viewerUserId !== null && row.user_id === viewerUserId;
    return isOwner || row.is_public === true ? mapDbRowToRecord(row) : null;
  } catch (err) {
    if (!isPgMissingTableError(err)) _logger.error("[vesselExperimentStore] get failed:", err);
    return null;
  }
}

async function chargeCatalyst(userId: string, exp: ExperimentSessionRecord, shouldSpend: boolean): Promise<ChargeSuccess | { readonly ok: false; readonly status: 402 | 503; readonly reason: string; readonly message: string }> {
  const amount = shouldSpend ? clampSpendAmount(exp.committedEsmsAmount) : 0;
  if (amount <= 0) return { ok: true, spentAxis: null, spentAmount: 0, txnGroupId: null, freshDebit: false };
  const axis = exp.catalystAxis;
  const res = await tokenEconomy.debitAllTokens(userId, buildSingleAxisAmounts(axis, amount), "vessel_experiment_catalyst", {
    sourceId: exp.id, description: `Vessel Experiment catalyst: ${exp.title.slice(0, 60)}`, idempotencyKey: `vessel_exp_spend:${userId}:${exp.id}`,
  });
  if (res.success) return { ok: true, spentAxis: axis, spentAmount: amount, txnGroupId: res.transactionGroupId, freshDebit: true };
  if (res.reason === "already_applied") return { ok: true, spentAxis: axis, spentAmount: amount, txnGroupId: null, freshDebit: false };
  if (res.reason === "insufficient_funds") return { ok: false, status: 402, reason: "insufficient_funds", message: `Insufficient ${axis} balance for ${amount} ESMS catalyst commitment.` };
  return { ok: false, status: 503, reason: "debit_failed", message: "Unable to process ESMS catalyst debit right now." };
}

async function refundIfFresh(userId: string, expId: string, charge: ChargeSuccess): Promise<void> {
  if (!charge.freshDebit || !charge.spentAxis) return;
  await tokenEconomy
    .creditTokens(userId, charge.spentAxis, charge.spentAmount, "vessel_experiment_catalyst", {
      sourceId: expId, idempotencyKey: `vessel_exp_refund:${userId}:${expId}`, description: "Refund failed vessel experiment persistence",
    })
    .catch((err: unknown): void => { _logger.error("[vesselExperimentStore] refund failed:", err); });
}

export async function upsertUserExperiment(opts: {
  readonly userId: string;
  readonly experiment: ExperimentSessionRecord;
  readonly spendEsmsCatalyst: boolean;
  readonly isPublic?: boolean;
}): Promise<UpsertExperimentResult> {
  const existing = await getExperimentByIdOrSlug(opts.experiment.id, opts.userId);
  const shouldSpend = opts.spendEsmsCatalyst && (existing?.esmsSpentAmount ?? 0) <= 0;
  const charge = await chargeCatalyst(opts.userId, opts.experiment, shouldSpend);
  if (!charge.ok) return charge;

  const isPublic = opts.isPublic ?? existing?.isPublic ?? opts.experiment.isPublic ?? false;
  const economy = buildSpentEconomy(charge);
  const db = await getDb();
  if (!db) {
    const stored: ExperimentSessionRecord = {
      ...opts.experiment, shareSlug: existing?.shareSlug ?? opts.experiment.shareSlug ?? generateShareSlug(), isPublic,
      ...(charge.spentAxis ? { esmsSpentAxis: charge.spentAxis, esmsSpentAmount: charge.spentAmount } : {}),
      updatedAtIso: new Date().toISOString(),
    };
    memoryStore.set(stored.id, { userId: opts.userId, record: stored });
    return { ok: true, experiment: stored, created: !existing, ...(economy ? { economy } : {}) };
  }
  try {
    const saved = await runUpsertQuery(db, { userId: opts.userId, exp: opts.experiment, isPublic, spentAxis: charge.spentAxis, spentAmount: charge.spentAmount, txnGroupId: charge.txnGroupId });
    if (!saved) { await refundIfFresh(opts.userId, opts.experiment.id, charge); return { ok: false, status: 500, reason: "conflict", message: "Could not save experiment." }; }
    return { ok: true, experiment: saved, created: !existing, ...(economy ? { economy } : {}) };
  } catch (err) {
    await refundIfFresh(opts.userId, opts.experiment.id, charge);
    if (isPgMissingTableError(err)) return { ok: false, status: 503, reason: "schema_pending", message: "Vessel Experiments table awaiting migration 114." };
    _logger.error("[vesselExperimentStore] upsert failed:", err);
    return { ok: false, status: 500, reason: "db_error", message: "Failed to persist vessel experiment." };
  }
}

export async function mergeAnonymousExperiments(userId: string, experiments: readonly ExperimentSessionRecord[]): Promise<{ readonly mergedCount: number; readonly experiments: ExperimentSessionRecord[] }> {
  const candidates = experiments.filter((e) => e.inceptionChart !== undefined).slice(0, 10);
  const db = await getDb();
  if (!db) {
    let mergedCount = 0;
    for (const exp of candidates) {
      if (!memoryStore.has(exp.id)) {
        memoryStore.set(exp.id, { userId, record: { ...exp, shareSlug: generateShareSlug(), isPublic: false, updatedAtIso: new Date().toISOString() } });
        mergedCount += 1;
      }
    }
    return { mergedCount, experiments: await listUserExperiments(userId) };
  }
  const mergedCount = await runMergeQueries(db, userId, candidates);
  return { mergedCount, experiments: await listUserExperiments(userId) };
}

async function resolveCompletionReward(userId: string, existing: ExperimentSessionRecord, nextStatus: string): Promise<{ readonly axis: EsmsCatalystAxis | null; readonly amount: number; readonly economy?: ExperimentEconomyReceipt }> {
  const firstComplete = existing.status !== "completed" && nextStatus === "completed" && (existing.completionRewardAmount ?? 0) === 0;
  if (!firstComplete) return { axis: existing.completionRewardAxis ?? null, amount: existing.completionRewardAmount ?? 0 };
  const reward = await practiceRewardService.recognize(userId, "vessel_experiment_completed", existing.id);
  if (reward.rewarded && reward.tokenType && reward.amount && reward.hint) {
    const amount = parseDbNumber(reward.amount, 0);
    return { axis: "Matter", amount, economy: { reward: { tokenType: reward.tokenType, amount, hint: reward.hint } } };
  }
  return { axis: null, amount: 0 };
}

export async function updateUserExperiment(opts: { readonly userId: string; readonly id: string; readonly patch: UpdateExperimentPatch }): Promise<UpdateExperimentResult> {
  const existing = await getExperimentByIdOrSlug(opts.id, opts.userId);
  if (!existing) return { ok: false, status: 404, message: "Experiment not found." };
  const merged = applyPatchToRecord(existing, opts.patch);
  const reward = await resolveCompletionReward(opts.userId, existing, merged.status);
  const db = await getDb();
  if (!db) {
    const next: ExperimentSessionRecord = { ...merged, ...(reward.axis ? { completionRewardAxis: reward.axis, completionRewardAmount: reward.amount } : {}) };
    memoryStore.set(existing.id, { userId: opts.userId, record: next });
    return { ok: true, experiment: next, ...(reward.economy ? { economy: reward.economy } : {}) };
  }
  try {
    const saved = await runUpdateQuery(db, { userId: opts.userId, merged, rewardAxis: reward.axis, rewardAmount: reward.amount });
    return saved ? { ok: true, experiment: saved, ...(reward.economy ? { economy: reward.economy } : {}) } : { ok: false, status: 404, message: "Experiment not found." };
  } catch (err) {
    if (isPgMissingTableError(err)) return { ok: false, status: 503, message: "Vessel Experiments table awaiting migration 114." };
    _logger.error("[vesselExperimentStore] update failed:", err);
    return { ok: false, status: 500, message: "Failed to update vessel experiment." };
  }
}

export async function deleteUserExperiment(userId: string, id: string): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    const entry = memoryStore.get(id);
    if (entry?.userId !== userId) return false;
    memoryStore.delete(id);
    return true;
  }
  try {
    const res = await db.executeQuery(`DELETE FROM vessel_experiments WHERE id = $1 AND user_id = $2`, [id, userId]);
    return (res.rowCount ?? 0) > 0;
  } catch (err) {
    if (!isPgMissingTableError(err)) _logger.error("[vesselExperimentStore] delete failed:", err);
    return false;
  }
}
