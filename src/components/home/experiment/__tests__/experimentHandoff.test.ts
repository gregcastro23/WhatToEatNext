import { getSimulatorCorpus } from "@/lib/cooking/simulator/corpusServer";
import {
  buildCosmicRecipeHandoffUrl,
  buildSimulatorHandoffUrl,
  resolveSimulatorIngredientIds,
  resolveSimulatorMethodForExperiment,
} from "../experimentHandoff";
import { EXPERIMENT_PROTOCOLS } from "../experimentProtocols";
import type { ExperimentSessionRecord } from "../experimentTypes";

function makeSession(overrides: Partial<ExperimentSessionRecord> = {}): ExperimentSessionRecord {
  return {
    id: "EXP-20261230-1122",
    title: "Hermetic Short-Rib Braise",
    hypothesis: "Reflux speeds collagen breakdown.",
    catalystAxis: "Matter",
    committedEsmsAmount: 2,
    protocolId: "matter-circulatio",
    vesselId: "dutch_oven_55qt",
    vesselState: {
      pressureKpa: 198,
      temperatureC: 118,
      humidityPct: 100,
      headspaceC: 118,
      sealMode: "hermetic_sealed",
      durationMinutes: 45,
    },
    status: "active",
    activeStepIndex: 0,
    steps: [],
    notes: "",
    sensoryScores: { Spirit: 3, Essence: 3, Matter: 3, Substance: 3 },
    ...overrides,
  };
}

describe("experimentHandoff", () => {
  it("maps vessel regimes to canonical simulator methods", () => {
    expect(resolveSimulatorMethodForExperiment(makeSession())).toBe("braising");
    expect(
      resolveSimulatorMethodForExperiment(
        makeSession({ vesselState: { pressureKpa: 101.3, temperatureC: 190, humidityPct: 14, headspaceC: 28, sealMode: "open" } }),
      ),
    ).toBe("pan_sear");
    expect(
      resolveSimulatorMethodForExperiment(
        makeSession({ vesselState: { pressureKpa: 28, temperatureC: 68, humidityPct: 35, headspaceC: 25, sealMode: "vacuum_pumped" } }),
      ),
    ).toBe("poaching");
    expect(
      resolveSimulatorMethodForExperiment(
        makeSession({ vesselState: { pressureKpa: 101.3, temperatureC: 92, humidityPct: 78, headspaceC: 82, sealMode: "open" } }),
      ),
    ).toBe("simmering");
  });

  it("maps every protocol preset's ingredients to verified simulator corpus IDs", async () => {
    const corpus = await getSimulatorCorpus();
    const knownIds = new Set(corpus.ingredients.map((i) => i.id));
    for (const preset of EXPERIMENT_PROTOCOLS) {
      const resolved = resolveSimulatorIngredientIds(preset.sampleIngredients);
      expect(resolved.length).toBe(preset.sampleIngredients.length);
      for (const id of resolved) {
        expect(knownIds.has(id)).toBe(true);
      }
    }
  });

  it("builds simulator and cosmic-recipe handoff URLs carrying canonical IDs and chart context", () => {
    const exp = makeSession({
      inceptionChart: {
        capturedAtIso: "2026-12-30T20:00:00.000Z",
        isDiurnal: true,
        planetaryHour: "Saturn",
        dominantSkyAxis: "Matter",
        source: "live-ephemeris",
        esms: { Spirit: 1, Essence: 1, Matter: 3, Substance: 1 },
        elements: { Fire: 0.2, Water: 0.2, Earth: 0.4, Air: 0.2 },
        placements: [],
      },
    });
    const simUrl = buildSimulatorHandoffUrl(exp);
    expect(simUrl).toContain("/kitchen-lab/simulator?");
    expect(simUrl).toContain("method=braising");
    expect(simUrl).toContain("ingredients=beef%2Cshallot%2Cgarlic%2Cred_wine");
    expect(simUrl).toContain("source=vessel-experiment");
    expect(simUrl).toContain("tempC=118");
    expect(simUrl).toContain("pressureKpa=198");

    const cosmicUrl = buildCosmicRecipeHandoffUrl(exp);
    expect(cosmicUrl).toContain("/cosmic-recipe?");
    expect(cosmicUrl).toContain("experimentId=EXP-20261230-1122");
    expect(cosmicUrl).toContain("Saturn+hour");
  });
});
