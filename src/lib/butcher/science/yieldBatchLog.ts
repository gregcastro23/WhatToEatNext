import { z } from "zod";
import { weighYieldBatch, type YieldBatch } from "./yieldPlanning";

const BATCH_RECORD_VERSION = 1;
export const YIELD_BATCH_RECORD_PREFIX = `butcher-yield-batch:v${BATCH_RECORD_VERSION}:`;
export const MAX_BATCH_LOT_REFERENCE_LENGTH = 80;
export const BATCH_ID_PATTERN = /^[0-9a-f]{32}$/;

export interface RecordedYieldBatch {
  readonly id: string;
  readonly recordedAtMs: number;
  readonly cutId: string;
  readonly cutName: string;
  readonly lotReference: string;
  readonly batch: YieldBatch;
  readonly portionG: number;
  readonly purchasePricePerKg: number | null;
  readonly sellingPricePerKg: number | null;
  readonly referenceYieldPct: number;
  readonly referenceInput: string;
}

export type NewYieldBatch = Omit<RecordedYieldBatch, "id" | "recordedAtMs">;

export interface YieldBatchRollup {
  readonly batchCount: number;
  readonly totalPurchasedG: number;
  readonly totalUsableG: number;
  readonly totalUnaccountedG: number;
  readonly weightedYieldPct: number;
  readonly varianceVsReferencePct: number | null;
  readonly pricedBatchCount: number;
  readonly weightedCostPerUsableKg: number | null;
}

const grams = z.number().int().nonnegative();
const measuredBatchSchema = z.object({
  purchasedG: grams.positive(),
  usableG: grams,
  trimG: grams,
  boneG: grams,
  otherG: grams,
  unaccountedG: grams,
}).refine(({ purchasedG, unaccountedG, ...outputs }) => {
  const measured = weighYieldBatch(purchasedG, outputs);
  return measured.status === "valid" && measured.batch.unaccountedG === unaccountedG;
});

const pricePerKg = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER / 100).nullable();
const batchRecordSchema = z.object({
  id: z.string().regex(BATCH_ID_PATTERN),
  recordedAtMs: z.number().int().nonnegative().max(8.64e15),
  cutId: z.string().trim().min(1),
  cutName: z.string().trim().min(1),
  lotReference: z.string().trim().max(MAX_BATCH_LOT_REFERENCE_LENGTH),
  batch: measuredBatchSchema,
  portionG: grams.positive(),
  purchasePricePerKg: pricePerKg,
  sellingPricePerKg: pricePerKg,
  referenceYieldPct: z.number().positive().max(100),
  referenceInput: z.string().trim().min(1),
});

const storedBatchSchema = z.object({
  version: z.literal(BATCH_RECORD_VERSION),
  record: batchRecordSchema,
});

export function newestYieldBatchFirst(a: RecordedYieldBatch, b: RecordedYieldBatch): number {
  return b.recordedAtMs - a.recordedAtMs || a.id.localeCompare(b.id);
}

function decodeBatch(key: string, raw: string | null): RecordedYieldBatch | null {
  if (raw === null) return null;
  try {
    const payload: unknown = JSON.parse(raw);
    const parsed = storedBatchSchema.safeParse(payload);
    if (!parsed.success || key !== YIELD_BATCH_RECORD_PREFIX + parsed.data.record.id) return null;
    return parsed.data.record;
  } catch {
    return null;
  }
}

export function readYieldBatchLog(store: Pick<Storage, "length" | "key" | "getItem">): readonly RecordedYieldBatch[] {
  const records = new Map<string, RecordedYieldBatch>();
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (!key?.startsWith(YIELD_BATCH_RECORD_PREFIX)) continue;
    const record = decodeBatch(key, store.getItem(key));
    if (record !== null) records.set(record.id, record);
  }
  return [...records.values()].sort(newestYieldBatchFirst);
}

export function storeYieldBatch(
  store: Pick<Storage, "setItem">,
  input: NewYieldBatch,
  id: string,
  recordedAtMs: number,
): RecordedYieldBatch | null {
  const parsed = batchRecordSchema.safeParse({ ...input, id, recordedAtMs });
  if (!parsed.success) return null;
  const record = parsed.data;
  // Separate keys keep concurrent tabs from replacing each other's batches.
  store.setItem(YIELD_BATCH_RECORD_PREFIX + record.id, JSON.stringify({ version: BATCH_RECORD_VERSION, record }));
  return record;
}

/**
 * Removes one stored batch and reports whether it is really gone. Reading the
 * key back means a storage layer that silently ignores the removal is treated
 * as a failure, so the UI never drops an entry that is still persisted.
 */
export function removeYieldBatch(store: Pick<Storage, "removeItem" | "getItem">, id: string): boolean {
  if (!BATCH_ID_PATTERN.test(id)) return false;
  const key = YIELD_BATCH_RECORD_PREFIX + id;
  store.removeItem(key);
  return store.getItem(key) === null;
}

/** Restores the original record without replacing a record already at its key. */
export function restoreYieldBatch(store: Pick<Storage, "getItem" | "setItem">, record: RecordedYieldBatch): boolean {
  const key = YIELD_BATCH_RECORD_PREFIX + record.id;
  const existing = store.getItem(key);
  if (existing !== null) return JSON.stringify(decodeBatch(key, existing)) === JSON.stringify(record);
  const restored = storeYieldBatch(store, record, record.id, record.recordedAtMs);
  return restored !== null && JSON.stringify(decodeBatch(key, store.getItem(key))) === JSON.stringify(restored);
}

export function summarizeYieldBatches(
  records: readonly RecordedYieldBatch[],
  referenceYieldPct: number | null,
): YieldBatchRollup | null {
  if (records.length === 0) return null;
  let totalPurchasedG = 0;
  let totalUsableG = 0;
  let totalUnaccountedG = 0;
  let pricedCost = 0;
  let pricedUsableKg = 0;
  let pricedBatchCount = 0;

  for (const r of records) {
    totalPurchasedG += r.batch.purchasedG;
    totalUsableG += r.batch.usableG;
    totalUnaccountedG += r.batch.unaccountedG;
    if (r.purchasePricePerKg !== null) {
      pricedCost += (r.batch.purchasedG / 1000) * r.purchasePricePerKg;
      pricedUsableKg += r.batch.usableG / 1000;
      pricedBatchCount += 1;
    }
  }

  const weightedYieldPct = totalPurchasedG > 0 ? (totalUsableG / totalPurchasedG) * 100 : 0;
  const varianceVsReferencePct = referenceYieldPct === null
    ? null
    : Math.round((weightedYieldPct - referenceYieldPct) * 10) / 10;
  const weightedCostPerUsableKg = pricedUsableKg > 0 ? pricedCost / pricedUsableKg : null;

  return {
    batchCount: records.length,
    totalPurchasedG,
    totalUsableG,
    totalUnaccountedG,
    weightedYieldPct,
    varianceVsReferencePct,
    pricedBatchCount,
    weightedCostPerUsableKg,
  };
}
