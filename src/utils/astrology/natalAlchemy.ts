import { performAlchemicalAnalysis } from "@/data/unified/alchemicalCalculations";
import type { ElementalProperties } from "@/types/alchemy";
import type { AlchemicalProperties } from "@/types/celestial";
import type { NatalChart } from "@/types/natalChart";
import type { AlchemicalState } from "@/utils/monica/types";
import type { PhysicsModelVersion } from "@/utils/physicsModelVersion";
import { calculateNatalAlchemicalStateV2 } from "@/utils/physicsV2";
import { isSectDiurnalForBirth } from "@/utils/planetaryAlchemyMapping";

export interface NatalAlchemyOptions {
  physicsVersion?: PhysicsModelVersion | string | null;
}

/**
 * Calculates the canonical `esms-v2.0` alchemical state from a natal chart.
 * @param chart - The user's natal chart.
 * @param _options - Optional physics version metadata (all charts route to `esms-v2.0`).
 * @returns The alchemical state derived from the chart.
 */
export function calculateAlchemicalState(
  chart: NatalChart,
  _options?: NatalAlchemyOptions,
): AlchemicalState {
  return calculateNatalAlchemicalStateV2(chart, isSectDiurnalForBirth);
}

export interface NatalAlchemicalProfile extends AlchemicalState {
  heat: number;
  entropy: number;
  reactivity: number;
  gregsEnergy: number;
  kAlchm: number;
  monicaConstant: number;
}

/**
 * Calculates the full `esms-v2.0` alchemical profile from a natal chart.
 * @param chart - The user's natal chart.
 * @param options - Optional physics version metadata.
 * @returns The user's alchemical profile.
 */
export function calculateAlchemicalProfile(
  chart: NatalChart,
  options?: NatalAlchemyOptions,
): NatalAlchemicalProfile {
  const alchemicalState = calculateAlchemicalState(chart, options);

  const elementalProps: ElementalProperties = {
    Fire: alchemicalState.fire,
    Water: alchemicalState.water,
    Air: alchemicalState.air,
    Earth: alchemicalState.earth,
  };

  const alchemicalProps: AlchemicalProperties = {
    Spirit: alchemicalState.spirit,
    Essence: alchemicalState.essence,
    Matter: alchemicalState.matter,
    Substance: alchemicalState.substance,
  };

  const metrics = performAlchemicalAnalysis(alchemicalProps, elementalProps);

  return {
    ...alchemicalState,
    heat: metrics.heat,
    entropy: metrics.entropy,
    reactivity: metrics.reactivity,
    gregsEnergy: metrics.gregsEnergy,
    kAlchm: metrics.kalchm,
    monicaConstant: metrics.monica,
  };
}
