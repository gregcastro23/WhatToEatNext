import { BUTCHER_CUTS } from "@/data/butcher/cutsCatalogue";
import { fabricationYieldForCut } from "@/data/butcher/fabricationYields";
import { LITERATURE_YIELDS } from "@/data/butcher/literatureYields";
import { batchEconomics, planYieldBatch, weighYieldBatch } from "@/lib/butcher/science/yieldPlanning";

describe("butcher yield planning", () => {
  it("rounds purchases up and closes the loss balance for every cut", () => {
    for (const cut of BUTCHER_CUTS) {
      const reference = fabricationYieldForCut(cut);
      const batch = planYieldBatch(reference, 12, 340);
      expect(batch).not.toBeNull();
      if (!batch) continue;
      expect(batch.usableG).toBe(4080);
      expect(batch.purchasedG).toBe(Math.ceil(408000 / reference.usableYieldPct));
      expect(batch.usableG + batch.trimG + batch.boneG + batch.otherG).toBe(batch.purchasedG);
      if (reference.boneWastePct === 0) expect(batch.boneG).toBe(0);
      if (reference.otherLossPct === 0) expect(batch.otherG).toBe(0);
    }
    const ribeye = LITERATURE_YIELDS.ribeye;
    if (!ribeye) throw new Error("Missing ribeye reference");
    expect(planYieldBatch(ribeye, 2.5, 340)).toBeNull();
    expect(planYieldBatch(ribeye, 2, 0)).toBeNull();
  });

  it("preserves unaccounted mass and divides purchase cost by usable weight", () => {
    const weights = { usableG: 7500, trimG: 1000, boneG: 1000, otherG: 250 };
    expect(weighYieldBatch(9000, weights)).toEqual({ status: "over", overG: 750 });
    expect(weighYieldBatch(0, weights)).toEqual({ status: "invalid" });
    const result = weighYieldBatch(10000, weights);
    expect(result).toMatchObject({ status: "valid", batch: { unaccountedG: 250 } });
    if (result.status !== "valid") return;
    const costs = batchEconomics(result.batch, 250, 12, 20);
    expect(costs).toMatchObject({ purchaseCost: 120, costPerUsableKg: 16, costPerPortion: 4 });
    expect(costs.materialMarginPct).toBeCloseTo(20);
    expect(batchEconomics(result.batch, 250, 12, 0).materialMarginPct).toBeNull();
    expect(batchEconomics({ ...result.batch, usableG: 0 }, 250, 12, 20)).toMatchObject({
      purchaseCost: 120, costPerUsableKg: null, costPerPortion: null, materialMarginPct: null,
    });
  });
});
