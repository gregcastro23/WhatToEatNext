import {
  classifySlowLcpBucket,
  isBenignRuntimeErrorMessage,
} from "../webVitalsHelpers";

describe("webVitalsHelpers", () => {
  describe("isBenignRuntimeErrorMessage", () => {
    it("recognizes ResizeObserver loop notifications", () => {
      expect(
        isBenignRuntimeErrorMessage(
          "ResizeObserver loop completed with undelivered notifications.",
        ),
      ).toBe(true);
      expect(isBenignRuntimeErrorMessage("ResizeObserver loop limit exceeded")).toBe(true);
    });

    it("does not suppress real runtime errors or empty messages", () => {
      expect(isBenignRuntimeErrorMessage("TypeError: Cannot read properties of null")).toBe(false);
      expect(isBenignRuntimeErrorMessage("ReferenceError")).toBe(false);
      expect(isBenignRuntimeErrorMessage(null)).toBe(false);
      expect(isBenignRuntimeErrorMessage("")).toBe(false);
    });
  });

  describe("classifySlowLcpBucket", () => {
    it("ignores fast LCP <= 2500ms and non-finite timestamps", () => {
      expect(classifySlowLcpBucket(2500, Number.POSITIVE_INFINITY)).toBeNull();
      expect(classifySlowLcpBucket(1200, Number.POSITIVE_INFINITY)).toBeNull();
      expect(classifySlowLcpBucket(Number.NaN, Number.POSITIVE_INFINITY)).toBeNull();
    });

    it("buckets visible slow LCP into gt2500ms and gt4000ms", () => {
      expect(classifySlowLcpBucket(2501, Number.POSITIVE_INFINITY)).toBe("gt2500ms");
      expect(classifySlowLcpBucket(4000, Number.POSITIVE_INFINITY)).toBe("gt2500ms");
      expect(classifySlowLcpBucket(4001, Number.POSITIVE_INFINITY)).toBe("gt4000ms");
    });

    it("suppresses LCP emitted at or after the tab was first hidden", () => {
      expect(classifySlowLcpBucket(5000, 0)).toBeNull();
      expect(classifySlowLcpBucket(4500, 4500)).toBeNull();
      expect(classifySlowLcpBucket(4500, 4600)).toBe("gt4000ms");
    });
  });
});
