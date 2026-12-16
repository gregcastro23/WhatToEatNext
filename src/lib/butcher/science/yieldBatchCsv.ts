import { batchEconomics } from "./yieldPlanning";
import type { RecordedYieldBatch } from "./yieldBatchLog";

const COLUMNS: readonly string[] = [
  "Recorded at (UTC)",
  "Batch ID",
  "Lot reference",
  "Cut",
  "Cut ID",
  "Received weight (kg)",
  "Usable cut weight (kg)",
  "Fat trim (kg)",
  "Bone / frame (kg)",
  "Other loss (kg)",
  "Unaccounted weight (kg)",
  "Usable yield (%)",
  "Reference yield (%)",
  "Yield difference (percentage points)",
  "Reference starting product",
  "Portion weight (g)",
  "Full portions",
  "Purchase price (USD/kg)",
  "Selling price (USD/kg)",
  "Purchase cost (USD)",
  "Cost per usable kg (USD/kg)",
  "Cost per portion (USD)",
  "Meat-only margin (%)",
];

function textCell(value: string): string {
  if (value === "") return "";
  // Quoting preserves CSV structure. The apostrophe also prevents formulas
  // in text fields from being evaluated when the file opens in a spreadsheet.
  const safe = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function kilograms(grams: number): string {
  const remainder = grams % 1000;
  return `${(grams - remainder) / 1000}.${String(remainder).padStart(3, "0")}`;
}

function decimal(value: number | null, digits: number): string {
  return value === null ? "" : value.toFixed(digits);
}

function batchRow(record: RecordedYieldBatch): string {
  const { batch, portionG, purchasePricePerKg, sellingPricePerKg, referenceYieldPct } = record;
  const economics = batchEconomics(batch, portionG, purchasePricePerKg, sellingPricePerKg);
  const yieldPct = (batch.usableG / batch.purchasedG) * 100;
  return [
    textCell(new Date(record.recordedAtMs).toISOString()),
    textCell(record.id),
    textCell(record.lotReference),
    textCell(record.cutName),
    textCell(record.cutId),
    kilograms(batch.purchasedG),
    kilograms(batch.usableG),
    kilograms(batch.trimG),
    kilograms(batch.boneG),
    kilograms(batch.otherG),
    kilograms(batch.unaccountedG),
    decimal(yieldPct, 4),
    decimal(referenceYieldPct, 4),
    decimal(yieldPct - referenceYieldPct, 4),
    textCell(record.referenceInput),
    String(portionG),
    String(Math.floor(batch.usableG / portionG)),
    decimal(purchasePricePerKg, 2),
    decimal(sellingPricePerKg, 2),
    decimal(economics.purchaseCost, 2),
    decimal(economics.costPerUsableKg, 2),
    decimal(economics.costPerPortion, 2),
    decimal(economics.materialMarginPct, 4),
  ].join(",");
}

export function serializeYieldBatchesCsv(records: readonly RecordedYieldBatch[]): string {
  return [COLUMNS.join(","), ...records.map(batchRow), ""].join("\r\n");
}
