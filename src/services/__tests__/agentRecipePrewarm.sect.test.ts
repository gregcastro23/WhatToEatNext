/**
 * @jest-environment node
 *
 * Verifies Decision 2 sect differentiation inside `agentRecipePrewarm`:
 * - Position-only historical agents attune `alchemicalState` to the live sky's
 *   diurnal vs. nocturnal sect at `now` rather than a hardcoded diurnal default.
 * - Agents carrying attested `birth_data` use their birth sect regardless of
 *   the cron's execution hour, while `1900-01-01T12:00:00` placeholders are
 *   ignored as unattested sentinels.
 */

jest.mock("@/lib/database", () => ({
  CacheService: { set: jest.fn() },
  executeQuery: jest.fn(),
}));
jest.mock("@/utils/ingredient/ingredientIndex", () => ({
  findTopIngredientsForElement: (): Array<{ name: string }> => [{ name: "Saffron" }],
}));

import { buildPaRequestBody, type PrewarmAgentRow } from "@/services/agentRecipePrewarm";
import type { AlchemicalProperties } from "@/types/celestial";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAlchemicalState(body: Record<string, unknown> | null): AlchemicalProperties {
  if (!body || !isRecord(body.alchemicalState)) {
    throw new Error("Expected alchemicalState on PA request body");
  }
  const raw = body.alchemicalState;
  return {
    Spirit: Number(raw.Spirit),
    Essence: Number(raw.Essence),
    Matter: Number(raw.Matter),
    Substance: Number(raw.Substance),
  };
}

const BASE_POSITIONS = [
  { planet: "Mars", sign: "Aries", degree: 10 },
  { planet: "Saturn", sign: "Capricorn", degree: 15 },
  { planet: "Venus", sign: "Taurus", degree: 12 },
];

describe("agentRecipePrewarm sect differentiation", () => {
  it("differentiates diurnal vs nocturnal live-sky sect for position-only historical agents", () => {
    const row: PrewarmAgentRow = {
      id: "agent-sagan",
      email: "carl-sagan@agentic.alchm.kitchen",
      name: "Carl Sagan",
      dominant_element: "Fire",
      natal_positions: BASE_POSITIONS,
    };

    const dayBody = buildPaRequestBody(row, new Date("2026-06-21T16:00:00.000Z")); // 12:00 EDT
    const nightBody = buildPaRequestBody(row, new Date("2026-06-21T05:00:00.000Z")); // 01:00 EDT

    const dayEsms = readAlchemicalState(dayBody);
    const nightEsms = readAlchemicalState(nightBody);

    // Diurnal Mars+Saturn emit Spirit & Venus emits Essence; nocturnal flips all three to Matter
    // (leaving only the minor 3° Venus-Saturn trine Layer-3 Spirit modification).
    expect(dayEsms.Spirit).toBeGreaterThan(0.6);
    expect(nightEsms.Spirit).toBeLessThan(0.1);
    expect(nightEsms.Matter).toBeGreaterThan(dayEsms.Matter + 0.8);
  });

  it("ignores the 1900-01-01T12:00:00 agent placeholder sentinel as unattested", () => {
    const sentinelRow: PrewarmAgentRow = {
      id: "agent-sentinel",
      email: "sentinel@agentic.alchm.kitchen",
      name: "Sentinel Agent",
      dominant_element: "Earth",
      natal_positions: BASE_POSITIONS,
      birth_data: { dateTime: "1900-01-01T12:00:00.000Z" },
    };

    const nightBody = buildPaRequestBody(sentinelRow, new Date("2026-06-21T05:00:00.000Z"));
    const nightEsms = readAlchemicalState(nightBody);
    expect(nightEsms.Spirit).toBeLessThan(0.1);
    expect(nightEsms.Matter).toBeGreaterThan(1.0);
  });

  it("locks attested natal sect from birth_data independent of cron execution time", () => {
    const nocturnalAgent: PrewarmAgentRow = {
      id: "agent-night-born",
      email: "night-born@agentic.alchm.kitchen",
      name: "Nocturnal Adept",
      dominant_element: "Water",
      natal_positions: BASE_POSITIONS,
      birth_data: {
        dateTime: "1991-06-23T23:30:00.000Z",
        utcInstant: "1991-06-24T03:30:00.000Z",
        latitude: 40.6526,
        longitude: -73.9497,
      },
    };

    const atNoonCron = readAlchemicalState(
      buildPaRequestBody(nocturnalAgent, new Date("2026-06-21T16:00:00.000Z")),
    );
    const atMidnightCron = readAlchemicalState(
      buildPaRequestBody(nocturnalAgent, new Date("2026-06-21T05:00:00.000Z")),
    );

    expect(atNoonCron).toEqual(atMidnightCron);
    expect(atNoonCron.Spirit).toBeLessThan(0.1);
    expect(atNoonCron.Matter).toBeGreaterThan(1.0);
  });
});
