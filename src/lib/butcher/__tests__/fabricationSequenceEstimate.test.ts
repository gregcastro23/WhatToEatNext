import { FABRICATION_WALKTHROUGHS } from "@/data/butcher/fabricationWalkthroughs";
import { estimateFabricationSequence } from "@/lib/butcher/science/fabricationSequenceEstimate";

describe("whole-piece fabrication estimates", () => {
  it.each(FABRICATION_WALKTHROUGHS)("accounts for every gram for $name", (sequence) => {
    for (const startingG of [1, 3, 117, 6_727, 10_000, 24_003]) {
      const estimate = estimateFabricationSequence(sequence, startingG);
      if (!estimate) throw new Error(`Invalid yield profile for ${sequence.name}`);
      expect(estimate.outputs.reduce((sum, output) => sum + output.weightG, 0)).toBe(startingG);
      expect(estimate.outputs.every((output) => Number.isInteger(output.weightG) && output.weightG >= 0)).toBe(true);
      expect(estimate.outputs.filter(({ kind }) => kind === "finished").map((output) => "cutId" in output ? output.cutId : null))
        .toEqual(sequence.steps.map((step) => step.cutId));
      expect(estimate.outputs.find(({ kind }) => kind === "bone")?.weightG).toBeGreaterThanOrEqual(0);
    }
  });

  it("matches the published beef short loin cutting test shares without an invented trim allowance", () => {
    const estimate = estimateFabricationSequence(FABRICATION_WALKTHROUGHS[0], 10_000);
    expect(estimate?.outputs.map(({ kind, weightG }) => [kind, weightG])).toEqual([
      ["finished", 1632], ["finished", 5925], ["trim", 0], ["bone", 2386], ["loss", 57],
    ]);
    expect(estimate).toMatchObject({ usableG: 7557, usablePct: 75.57 });
  });

  it("counts the pork ends as usable and separates only the removed bone", () => {
    const estimate = estimateFabricationSequence(FABRICATION_WALKTHROUGHS[3], 10_000);
    expect(estimate?.outputs.map(({ kind, weightG }) => [kind, weightG])).toEqual([
      ["finished", 482], ["finished", 5850], ["retained", 1999], ["trim", 1129], ["bone", 487], ["loss", 53],
    ]);
    expect(estimate).toMatchObject({ usableG: 8331, usablePct: 83.31 });
  });

  it.each([0, -2, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER])("rejects invalid starting grams (%s)", (startingG) => {
    expect(estimateFabricationSequence(FABRICATION_WALKTHROUGHS[0], startingG)).toBeNull();
  });
});
