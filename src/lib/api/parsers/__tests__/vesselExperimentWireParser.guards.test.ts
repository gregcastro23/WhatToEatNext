/**
 * Guard & mutation tests for pure zero-dependency Vessel Experiment wire parsers.
 */

import {
  MergeExperimentsRequestParser,
  UpdateExperimentRequestParser,
  UpsertExperimentRequestParser,
  parseExperimentArchive,
  parseExperimentDeleteResponse,
  parseExperimentDetailResponse,
  parseExperimentMutationResponse,
  parseExperimentSessionRecord,
  parseExperimentsListResponse,
  parseLivePlanetaryWire,
  parseLiveQuantitiesWire,
} from "../vesselExperimentWireParser";

function sampleExperiment(): Record<string, unknown> {
  return {
    id: "EXP-20261230-4210",
    title: "Hermetic Short-Rib Braise",
    hypothesis: "Closed-loop reflux speeds collagen conversion.",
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
    steps: [
      {
        index: 0,
        phaseTag: "STAGE I",
        title: "Preheat Dutch Oven",
        hermeticLatin: "Calefactio",
        durationSeconds: 300,
        instruction: "Bring vessel to 118C.",
        sensoryCue: "Radiant warmth.",
      },
    ],
    inceptionChart: {
      capturedAtIso: "2026-12-30T20:00:00.000Z",
      isDiurnal: true,
      planetaryHour: "Sun",
      dominantSkyAxis: "Spirit",
      source: "live-ephemeris",
      esms: { Spirit: 3.1, Essence: 2.0, Matter: 1.8, Substance: 2.4 },
      elements: { Fire: 0.3, Water: 0.2, Earth: 0.3, Air: 0.2 },
      placements: [
        { planet: "Sun", sign: "capricorn", degree: 8, minute: 12, exactLongitude: 278.2, isRetrograde: false },
      ],
    },
    notes: "Initial test run",
    sensoryScores: { Spirit: 4, Essence: 3, Matter: 5, Substance: 4 },
  };
}

describe("vesselExperimentWireParser", () => {
  it("parses valid records and rejects null or non-finite values", () => {
    expect(parseExperimentSessionRecord(JSON.parse("null"))).toBeNull();
    expect(parseExperimentSessionRecord(sampleExperiment())?.id).toBe("EXP-20261230-4210");

    const badNum = sampleExperiment();
    badNum.committedEsmsAmount = Number.POSITIVE_INFINITY;
    expect(parseExperimentSessionRecord(badNum)).toBeNull();

    const parsedArchive = parseExperimentArchive([sampleExperiment(), null, { id: "bad" }]);
    expect(parsedArchive).toHaveLength(1);
  });

  it("fails on deletion of required fields", () => {
    const required = ["id", "title", "hypothesis", "catalystAxis", "protocolId", "vesselId", "vesselState", "status", "steps", "notes", "sensoryScores"];
    for (const key of required) {
      const copy = sampleExperiment();
      delete copy[key];
      expect(parseExperimentSessionRecord(copy)).toBeNull();
    }
  });

  it("validates live planetary and quantities wires safely", () => {
    expect(parseLivePlanetaryWire(null)).toEqual({ planets: [] });
    const planets = parseLivePlanetaryWire({
      isDiurnal: false,
      planets: [
        { name: "Sun", position: { sign: "capricorn", degree: 8, minute: 10, exactLongitude: 278.16, isRetrograde: false } },
        { name: "Broken", position: { sign: "aries", degree: Number.NaN } },
      ],
    });
    expect(planets.isDiurnal).toBe(false);
    expect(planets.planets).toHaveLength(1);

    const qty = parseLiveQuantitiesWire({
      quantities: { Spirit: 2, Essence: 1, Matter: 3, Substance: 1.5 },
      circuit: { elementalBalance: { Fire: 0.4, Water: 0.2, Earth: 0.2, Air: 0.2 } },
    });
    expect(qty.quantities?.Matter).toBe(3);
    expect(qty.elementalBalance?.Fire).toBe(0.4);
    expect(parseLiveQuantitiesWire(JSON.parse("{\"quantities\":{\"Spirit\":1e999}}"))).toEqual({});
  });

  it("validates API request and response envelopes", () => {
    expect(UpsertExperimentRequestParser.safeParse(null).success).toBe(false);
    const okUpsert = UpsertExperimentRequestParser.safeParse({
      experiment: sampleExperiment(),
      spendEsmsCatalyst: true,
      isPublic: false,
    });
    expect(okUpsert.success).toBe(true);

    const badId = sampleExperiment();
    badId.id = "bad id!";
    expect(UpsertExperimentRequestParser.safeParse({ experiment: badId }).success).toBe(false);

    expect(UpdateExperimentRequestParser.safeParse({ status: "completed", notes: "Sealed!" }).success).toBe(true);
    expect(UpdateExperimentRequestParser.safeParse({ activeStepIndex: -1 }).success).toBe(false);

    const mergeRes = MergeExperimentsRequestParser.safeParse({ experiments: [sampleExperiment(), { nope: true }] });
    expect(mergeRes.success).toBe(true);
    if (mergeRes.success) expect(mergeRes.data.experiments).toHaveLength(1);

    expect(parseExperimentsListResponse({ success: true, experiments: [sampleExperiment()], mergedCount: 1 }).mergedCount).toBe(1);
    expect(parseExperimentDetailResponse({ success: true, experiment: sampleExperiment() }).experiment?.catalystAxis).toBe("Matter");
    expect(
      parseExperimentMutationResponse({
        success: true,
        experiment: sampleExperiment(),
        economy: { reward: { tokenType: "Matter", amount: 2, hint: "Yielded" } },
      }).economy?.reward?.amount,
    ).toBe(2);
    expect(parseExperimentDeleteResponse({ success: true, deletedId: "EXP-20261230-4210" }).deletedId).toBe("EXP-20261230-4210");
  });
});
