import { serializeYieldBatchesCsv } from "@/lib/butcher/science/yieldBatchCsv";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

const RECORDED_BATCH: RecordedYieldBatch = {
  id: "12345678900000000000000000000000",
  recordedAtMs: Date.parse("2026-12-12T07:06:05.432Z"),
  cutId: "ribeye",
  cutName: "Ribeye",
  lotReference: "Lot 12",
  batch: {
    purchasedG: 10000,
    usableG: 7500,
    trimG: 1001,
    boneG: 749,
    otherG: 249,
    unaccountedG: 501,
  },
  portionG: 250,
  purchasePricePerKg: 12,
  sellingPricePerKg: 20,
  referenceYieldPct: 80,
  referenceInput: "Before trimming",
};

describe("serializeYieldBatchesCsv", () => {
  it("writes ordered rows with explicit units and blank optional fields", () => {
    const nextBatch: RecordedYieldBatch = {
      ...RECORDED_BATCH,
      id: "12345678900000000000000000000001",
      recordedAtMs: Date.parse("2026-12-14T07:06:05.432Z"),
      lotReference: "",
      purchasePricePerKg: null,
      sellingPricePerKg: null,
    };
    const [header, first, second, end] = serializeYieldBatchesCsv([RECORDED_BATCH, nextBatch]).split("\r\n");
    expect(header).toMatch(/^Recorded at \(UTC\),Batch ID,Lot reference,/);
    expect(header).toContain("Received weight (kg)");
    expect(header).toContain("Yield difference (percentage points)");
    expect(header).toContain("Cost per portion (USD)");
    expect(first).toBe([
      '"2026-12-12T07:06:05.432Z"', '"12345678900000000000000000000000"', '"Lot 12"', '"Ribeye"', '"ribeye"',
      "10.000", "7.500", "1.001", "0.749", "0.249", "0.501", "75.0000", "80.0000", "-5.0000",
      '"Before trimming"', "250", "30", "12.00", "20.00", "120.00", "16.00", "4.00", "20.0000",
    ].join(","));
    expect(second).toContain('"2026-12-14T07:06:05.432Z","12345678900000000000000000000001",,"Ribeye"');
    expect(second).toMatch(/,250,30,{6}$/);
    expect(end).toBe("");
  });

  it("preserves text delimiters and treats formula-like text as literal data", () => {
    const csv = serializeYieldBatchesCsv([{
      ...RECORDED_BATCH,
      lotReference: "  =Lot 12",
      cutName: 'Ribeye, "trimmed"',
      referenceInput: "@Batch note\r\nTrimmed beef",
      purchasePricePerKg: 0,
    }]);

    expect(csv).toContain(`,"'  =Lot 12","Ribeye, ""trimmed""",`);
    expect(csv).toContain(`,"'@Batch note\r\nTrimmed beef",250,30,0.00,`);
  });
});
