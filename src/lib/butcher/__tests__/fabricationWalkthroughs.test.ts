import { getCutById } from "@/data/butcher/cutsCatalogue";
import { defaultFabricationWalkthrough, FABRICATION_WALKTHROUGHS } from "@/data/butcher/fabricationWalkthroughs";

describe("sub-primal fabrication walkthroughs", () => {
  it("uses distinct products from one modeled primal for each starting piece", () => {
    for (const sequence of FABRICATION_WALKTHROUGHS) {
      const cuts = sequence.steps.map((step) => getCutById(step.cutId));
      expect(cuts.every((cut) => cut?.speciesId === sequence.speciesId)).toBe(true);
      expect(new Set(cuts.map((cut) => cut?.primalId)).size).toBe(1);
      expect(new Set(cuts.map((cut) => cut?.id)).size).toBe(sequence.steps.length);
    }
  });

  it("opens the sequence for the selected cut when one exists", () => {
    const picanha = getCutById("picanha");
    const porkLoin = getCutById("pork-loin-chop");
    if (!picanha || !porkLoin) throw new Error("Missing walkthrough cut");
    expect(defaultFabricationWalkthrough(picanha).id).toBe("top-sirloin-butt");
    expect(defaultFabricationWalkthrough(porkLoin).id).toBe("pork-loin");
  });
});
