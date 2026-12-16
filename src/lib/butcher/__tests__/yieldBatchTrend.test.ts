import { buildYieldTrendPlot } from "@/app/(alchm)/kitchen-lab/butcher/_lab/yieldTrendPlot";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

function recordedBatch(id: string, time: number, measuredPct: number, referenceYieldPct: number): RecordedYieldBatch {
  const usableG = measuredPct * 100;
  return {
    id,
    recordedAtMs: time,
    cutId: "ribeye",
    cutName: "Ribeye Steak",
    lotReference: id,
    batch: { purchasedG: 10000, usableG, trimG: 0, boneG: 0, otherG: 0, unaccountedG: 10000 - usableG },
    portionG: 340,
    purchasePricePerKg: null,
    sellingPricePerKg: null,
    referenceYieldPct,
    referenceInput: "Retail cut",
  };
}

describe("per-cut yield trend", () => {
  it("orders batches by time and preserves elapsed spacing and saved reference changes", () => {
    const plot = buildYieldTrendPlot([
      recordedBatch("third", 5000, 66, 70),
      recordedBatch("first", 1000, 63, 65),
      recordedBatch("second", 2000, 68, 65),
    ]);

    expect(plot?.timeRange).toEqual([1000, 5000]);
    expect(plot?.points.map(({ record, x, measuredPct }) => [record.id, x, measuredPct])).toEqual([
      ["first", 0, 63], ["second", 25, 68], ["third", 100, 66],
    ]);
    const referencePositions = plot?.points.map(({ x, referenceY }) => `H${x} V${referenceY}`);
    expect(referencePositions).toHaveLength(3);
    expect(plot?.referenceLine).toContain(referencePositions?.join(" "));
    expect(plot?.points[0]?.referenceY).toBe(plot?.points[1]?.referenceY);
    expect(plot?.points[1]?.referenceY).not.toBe(plot?.points[2]?.referenceY);
  });

  it("supports empty history and batches recorded at the same instant", () => {
    expect(buildYieldTrendPlot([])).toBeNull();
    const one = buildYieldTrendPlot([recordedBatch("one", 1000, 70, 70)]);
    expect(one?.points[0]?.x).toBe(50);
    expect(one?.ticks).toHaveLength(5);
    expect(one?.referenceLine).toMatch(/^M0 .* H100$/);

    const simultaneous = buildYieldTrendPlot([
      recordedBatch("b", 1000, 100, 90),
      recordedBatch("a", 1000, 0, 90),
    ]);
    expect(simultaneous?.points.map(({ record, x, measuredY }) => [record.id, x, measuredY])).toEqual([
      ["a", 50, 100], ["b", 50, 0],
    ]);
  });
});
