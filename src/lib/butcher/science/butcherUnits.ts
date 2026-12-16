import { parseYieldAmount, parseYieldPrice } from "./yieldPlanning";

export type ButcherUnit = "kg" | "lb";
export type ButcherAmount = "bulk" | "portion" | "rate";

const POUND_G = 453.59237;
const WEIGHT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const PADDED_WEIGHT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
const OUNCES = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function amountUnit(kind: ButcherAmount, unit: ButcherUnit): string {
  if (kind === "portion") return unit === "kg" ? "g" : "oz";
  return kind === "rate" ? `$/${unit}` : unit;
}

export function readButcherGrams(raw: string, kind: "bulk" | "portion", unit: ButcherUnit): number | null {
  if (unit === "kg") return parseYieldAmount(raw, kind === "portion" ? 1 : 1000);
  const milliUnits = parseYieldAmount(raw, 1000);
  if (milliUnits === null) return null;
  return (milliUnits / 1000) * (kind === "portion" ? POUND_G / 16 : POUND_G);
}

/** Parsed amounts use integer grams or dollars per kilogram. */
export function parseButcherAmount(raw: string, kind: ButcherAmount, unit: ButcherUnit): number | null {
  if (kind === "rate") {
    const price = parseYieldPrice(raw);
    return price === null || unit === "kg" ? price : price * (1000 / POUND_G);
  }
  const grams = readButcherGrams(raw, kind, unit);
  return grams === null ? null : Math.round(grams);
}

function displayAmount(value: number, kind: ButcherAmount, unit: ButcherUnit): number {
  if (kind === "rate") return unit === "kg" ? value : value * (POUND_G / 1000);
  if (kind === "portion") return unit === "kg" ? value : value / (POUND_G / 16);
  return value / (unit === "kg" ? 1000 : POUND_G);
}

export function amountForInput(raw: string, kind: ButcherAmount, enteredUnit: ButcherUnit, displayUnit: ButcherUnit): string {
  if (enteredUnit === displayUnit) return raw;
  const value = parseButcherAmount(raw, kind, enteredUnit);
  if (value === null) return raw;
  const places = kind === "rate" ? 2 : kind === "portion" && displayUnit === "kg" ? 0 : 3;
  return String(Number(displayAmount(value, kind, displayUnit).toFixed(places)));
}

export function formatButcherWeight(grams: number, unit: ButcherUnit, padded = false): string {
  return `${(padded ? PADDED_WEIGHT : WEIGHT).format(displayAmount(grams, "bulk", unit))} ${unit}`;
}

export function formatButcherPortion(grams: number, unit: ButcherUnit): string {
  return `${OUNCES.format(displayAmount(grams, "portion", unit))} ${amountUnit("portion", unit)}`;
}

export function butcherRate(perKg: number | null, unit: ButcherUnit): number | null {
  return perKg === null ? null : displayAmount(perKg, "rate", unit);
}
