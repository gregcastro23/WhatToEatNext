import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

interface YieldTrendPoint {
  readonly record: RecordedYieldBatch;
  readonly measuredPct: number;
  readonly x: number;
  readonly measuredY: number;
  readonly referenceY: number;
}

export interface YieldTrendPlot {
  readonly points: readonly YieldTrendPoint[];
  readonly timeRange: readonly [startMs: number, endMs: number];
  readonly ticks: ReadonlyArray<{ readonly value: number; readonly y: number }>;
  readonly measuredLine: string;
  readonly referenceLine: string;
}

function yieldScale(min: number, max: number): {
  readonly ticks: YieldTrendPlot["ticks"];
  readonly toY: (value: number) => number;
} {
  const spread = max - min;
  const step = spread <= 16 ? 5 : spread <= 40 ? 10 : 20;
  const floor = Math.max(0, Math.min(100 - 4 * step, Math.floor((min - 2) / step) * step));
  const ceiling = Math.min(100, Math.max(floor + 4 * step, Math.ceil((max + 2) / step) * step));
  const toY = (value: number): number => 100 * (ceiling - value) / (ceiling - floor);
  const ticks = Array.from({ length: (ceiling - floor) / step + 1 }, (_, index) => {
    const value = ceiling - index * step;
    return { value, y: toY(value) };
  });
  return { ticks, toY };
}

function stepReference(points: readonly YieldTrendPoint[]): string {
  const first = points.at(0);
  if (!first) return "";

  let path = `M0 ${first.referenceY}`;
  for (const point of points) path += ` H${point.x} V${point.referenceY}`;
  return `${path} H100`;
}

/** Plot by recorded timestamp. Reference changes take effect at the next saved batch. */
export function buildYieldTrendPlot(records: readonly RecordedYieldBatch[]): YieldTrendPlot | null {
  const sorted = [...records].sort((a, b) => a.recordedAtMs - b.recordedAtMs || a.id.localeCompare(b.id));
  const first = sorted.at(0);
  const last = sorted.at(-1);
  if (!first || !last) return null;

  const measurements = sorted.map((record) => ({
    record,
    measuredPct: (record.batch.usableG / record.batch.purchasedG) * 100,
  }));
  let min = 100;
  let max = 0;
  for (const { record, measuredPct } of measurements) {
    min = Math.min(min, measuredPct, record.referenceYieldPct);
    max = Math.max(max, measuredPct, record.referenceYieldPct);
  }
  const { ticks, toY } = yieldScale(min, max);
  const duration = last.recordedAtMs - first.recordedAtMs;
  const points = measurements.map(({ record, measuredPct }) => ({
    record,
    measuredPct,
    x: duration === 0 ? 50 : 100 * (record.recordedAtMs - first.recordedAtMs) / duration,
    measuredY: toY(measuredPct),
    referenceY: toY(record.referenceYieldPct),
  }));

  return {
    points,
    timeRange: [first.recordedAtMs, last.recordedAtMs],
    ticks,
    measuredLine: points.map(({ x, measuredY }) => `${x},${measuredY}`).join(" "),
    referenceLine: stepReference(points),
  };
}
