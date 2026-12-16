import {
  readYieldBatchLog,
  removeYieldBatch,
  restoreYieldBatch,
  storeYieldBatch,
  summarizeYieldBatches,
  YIELD_BATCH_RECORD_PREFIX,
  type NewYieldBatch,
} from "@/lib/butcher/science/yieldBatchLog";

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length(): number {
      return data.size;
    },
    clear(): void {
      data.clear();
    },
    getItem(key: string): string | null {
      return data.get(key) ?? null;
    },
    key(index: number): string | null {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string): void {
      data.delete(key);
    },
    setItem(key: string, value: string): void {
      data.set(key, value);
    },
  };
}

const VALID_ID_A = "0123456789abcdef0123456789abcdef";
const VALID_ID_B = "fedcba9876543210fedcba9876543210";

/** Store a batch the log must accept, so a rejected fixture fails here and not further on. */
function storeValidBatch(...args: Parameters<typeof storeYieldBatch>): NonNullable<ReturnType<typeof storeYieldBatch>> {
  const record = storeYieldBatch(...args);
  if (!record) throw new Error("The batch log rejected a fixture it must accept");
  return record;
}

it("restores the original batch and never replaces a different record sharing its key", () => {
  const store = createMemoryStorage();
  const original = storeValidBatch(store, makeBatchInput(), VALID_ID_A, 1000);
  expect(removeYieldBatch(store, original.id)).toBe(true);
  expect(restoreYieldBatch(store, original)).toBe(true);
  expect(readYieldBatchLog(store)).toEqual([original]);
  expect(restoreYieldBatch(store, { ...original, lotReference: "CONFLICT" })).toBe(false);
  expect(readYieldBatchLog(store)).toEqual([original]);
});

function makeBatchInput(overrides: Partial<NewYieldBatch> = {}): NewYieldBatch {
  return {
    cutId: "ribeye",
    cutName: "Ribeye Steak",
    lotReference: "LOT-A",
    batch: {
      purchasedG: 10000,
      usableG: 7000,
      trimG: 1500,
      boneG: 1200,
      otherG: 0,
      unaccountedG: 300,
    },
    portionG: 340,
    purchasePricePerKg: 14,
    sellingPricePerKg: 30,
    referenceYieldPct: 65,
    referenceInput: "Beef, rib eye steak/roast (as-purchased retail cut)",
    ...overrides,
  };
}

describe("yieldBatchLog persistence, guards & mass-weighted rollup", () => {
  it("stores, sorts newest-first, and removes valid 32-hex batch records", () => {
    const store = createMemoryStorage();
    const older = storeYieldBatch(store, makeBatchInput({ lotReference: "OLD" }), VALID_ID_A, 1000);
    const newer = storeYieldBatch(store, makeBatchInput({ lotReference: "NEW" }), VALID_ID_B, 2000);
    expect(older?.id).toBe(VALID_ID_A);
    expect(newer?.id).toBe(VALID_ID_B);

    const read = readYieldBatchLog(store);
    expect(read.map((r) => r.id)).toEqual([VALID_ID_B, VALID_ID_A]);

    expect(removeYieldBatch(store, "bad-id")).toBe(false);
    expect(removeYieldBatch(store, VALID_ID_A)).toBe(true);
    expect(readYieldBatchLog(store).map((r) => r.id)).toEqual([VALID_ID_B]);

    // A store that silently keeps the key must not be reported as a successful deletion.
    const stubborn = { ...createMemoryStorage(), removeItem: (): void => undefined, getItem: (): string => "still here" };
    expect(removeYieldBatch(stubborn, VALID_ID_B)).toBe(false);
  });

  it("rejects malformed JSON, mismatched keys, invalid IDs, over-received weights, and oversize lot refs", () => {
    const store = createMemoryStorage();
    expect(storeYieldBatch(store, makeBatchInput(), "not-32-hex", 1000)).toBeNull();
    expect(storeYieldBatch(store, makeBatchInput({ purchasePricePerKg: -1 }), VALID_ID_A, 1000)).toBeNull();
    expect(storeYieldBatch(store, makeBatchInput({ lotReference: "x".repeat(81) }), VALID_ID_A, 1000)).toBeNull();
    expect(storeYieldBatch(
      store,
      makeBatchInput({
        batch: { purchasedG: 10000, usableG: 7000, trimG: 1500, boneG: 1200, otherG: 0, unaccountedG: 999 },
      }),
      VALID_ID_A,
      1000,
    )).toBeNull();

    store.setItem(`${YIELD_BATCH_RECORD_PREFIX}${VALID_ID_A}`, "{broken json");
    store.setItem(
      `${YIELD_BATCH_RECORD_PREFIX}${VALID_ID_B}`,
      JSON.stringify({
        version: 1,
        record: { ...makeBatchInput(), id: VALID_ID_A, recordedAtMs: 1000 },
      }),
    );
    expect(readYieldBatchLog(store)).toEqual([]);
  });

  it("computes true mass-weighted yield and cost per usable kg across mixed batches", () => {
    expect(summarizeYieldBatches([], 65)).toBeNull();
    const store = createMemoryStorage();
    const a = storeValidBatch(
      store,
      makeBatchInput({
        batch: { purchasedG: 10000, usableG: 7000, trimG: 2000, boneG: 1000, otherG: 0, unaccountedG: 0 },
        purchasePricePerKg: 10,
      }),
      VALID_ID_A,
      1000,
    );
    const b = storeValidBatch(
      store,
      makeBatchInput({
        batch: { purchasedG: 20000, usableG: 12000, trimG: 5000, boneG: 2500, otherG: 0, unaccountedG: 500 },
        purchasePricePerKg: 14,
      }),
      VALID_ID_B,
      2000,
    );

    const rollup = summarizeYieldBatches([a, b], 65);
    expect(rollup).not.toBeNull();
    // 19 kg usable / 30 kg purchased = 63.333...% (not unweighted 65%), variance -1.7 pts vs 65%
    expect(rollup?.batchCount).toBe(2);
    expect(rollup?.totalPurchasedG).toBe(30000);
    expect(rollup?.totalUsableG).toBe(19000);
    expect(rollup?.totalUnaccountedG).toBe(500);
    expect(rollup?.weightedYieldPct).toBeCloseTo(63.333, 2);
    expect(rollup?.varianceVsReferencePct).toBe(-1.7);
    // Cost = (10*10 + 20*14) / 19 = 380 / 19 = $20.00 / usable kg
    expect(rollup?.pricedBatchCount).toBe(2);
    expect(rollup?.weightedCostPerUsableKg).toBeCloseTo(20, 4);
  });

  it("includes spent purchase cost when a priced batch produces no usable meat", () => {
    const store = createMemoryStorage();
    const usable = storeValidBatch(store, makeBatchInput(), VALID_ID_A, 1000);
    const failed = storeValidBatch(
      store,
      makeBatchInput({
        batch: { purchasedG: 5000, usableG: 0, trimG: 0, boneG: 0, otherG: 5000, unaccountedG: 0 },
        purchasePricePerKg: 14,
      }),
      VALID_ID_B,
      2000,
    );
    const unpriced = { ...usable, purchasePricePerKg: null };

    const rollup = summarizeYieldBatches([usable, failed, unpriced], null);
    expect(rollup?.pricedBatchCount).toBe(2);
    expect(rollup?.weightedCostPerUsableKg).toBe(30);
    expect(summarizeYieldBatches([failed], null)?.weightedCostPerUsableKg).toBeNull();
  });
});
