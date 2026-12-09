/**
 * Verifies Unified Physics v2 Decision 17 (`inertia` alias consolidation):
 * - Kinetics engines return canonical `kineticResistance` while dual-emitting
 *   `inertia` identically during v1 deprecation.
 * - Baking `implicitStep` preserves exact nodal energy conservation under
 *   `thermalCapacitanceRate = C_i / dtS`.
 */

import { calculateKinetics } from "@/calculations/kinetics";
import { environmentHeatJ, implicitStep } from "@/lib/baking/sim/thermalChain";
import { calculateMethodSpecificKinetics } from "@/utils/cookingMethodKinetics";
import { calculateKineticProperties } from "@/utils/kineticCalculations";

describe("Decision 17 — kineticResistance & thermalCapacitanceRate consolidation", () => {
  it("dual-emits identical kineticResistance and deprecated wire inertia across kinetics engines", () => {
    const planetary = calculateKinetics({
      currentPlanetaryPositions: { Sun: "leo", Mars: "aries", Saturn: "capricorn" },
      previousPlanetaryPositions: { Sun: "leo", Mars: "pisces", Saturn: "capricorn" },
      timeInterval: 3600,
      currentPlanet: "Mars",
    });
    expect(typeof planetary.kineticResistance).toBe("number");
    expect(planetary.kineticResistance).toBeGreaterThanOrEqual(1);
    expect(planetary.inertia).toBe(planetary.kineticResistance);

    const utility = calculateKineticProperties(
      { Spirit: 4, Essence: 3, Matter: 5, Substance: 2 },
      { Fire: 0.3, Water: 0.2, Earth: 0.35, Air: 0.15 },
      { heat: 0.4, entropy: 0.2, reactivity: 0.5, gregsEnergy: 0.3, monica: 1.1 },
    );
    expect(utility.kineticResistance).toBeCloseTo(1 + 5 + 0.35 + 1 - 1, 10);
    expect(utility.inertia).toBe(utility.kineticResistance);

    const method = calculateMethodSpecificKinetics({
      methodId: "braising",
      elementalEffect: { Fire: 0.35, Water: 0.45, Earth: 0.15, Air: 0.05 },
      transformedESMS: { Spirit: 2, Essence: 3, Matter: 4, Substance: 2 },
      thermodynamics: { heat: 0.55, entropy: 0.4, reactivity: 0.45 },
      gregsEnergy: 0.25,
      monica: 1.05,
    });
    expect(typeof method.kineticResistance).toBe("number");
    expect(method.inertia).toBe(method.kineticResistance);
  });

  it("conserves energy across implicitStep with thermalCapacitanceRate", () => {
    const chain = {
      capacitance: [120, 180, 90],
      link: [4.5, 3.0],
      envConductance: [8.0, 0, 2.0],
      envC: [220, 25, 25],
      source: [15, 0, -5],
    };
    const prev = [25, 25, 25];
    const dtS = 5;
    const next = implicitStep(prev, chain, dtS);
    const storedDeltaJ =
      120 * ((next[0] ?? 0) - 25) +
      180 * ((next[1] ?? 0) - 25) +
      90 * ((next[2] ?? 0) - 25);
    expect(storedDeltaJ).toBeCloseTo(environmentHeatJ(next, chain, dtS), 8);
  });
});
