import { amountForInput, butcherRate, formatButcherWeight, parseButcherAmount } from "@/lib/butcher/science/butcherUnits";

it("converts bulk and portion entries to grams and retains the entered text in its original unit", () => {
  expect(parseButcherAmount("10", "bulk", "lb")).toBe(4536);
  expect(parseButcherAmount("8", "portion", "lb")).toBe(227);
  expect(amountForInput("10", "bulk", "lb", "lb")).toBe("10");
  expect(amountForInput("10", "bulk", "lb", "kg")).toBe("4.536");
  expect(formatButcherWeight(10_000, "lb")).toBe("22.046 lb");
  expect(parseButcherAmount("-2", "bulk", "lb")).toBeNull();
  expect(parseButcherAmount("2.0005", "bulk", "lb")).toBeNull();
});

it("normalizes a per-pound price without rounding the per-kilogram calculation", () => {
  const price = parseButcherAmount("5.25", "rate", "lb");
  expect(price).toBeCloseTo(11.57426876, 6);
  expect(butcherRate(price, "lb")).toBeCloseTo(5.25, 8);
  expect(amountForInput("5.25", "rate", "lb", "kg")).toBe("11.57");
});
