/**
 * Calibrated Thermodynamic & Kinetic Scoring Axis for Cooking Methods v2.
 *
 * Folds real thermodynamic measurements (`heat`, `entropy`, `reactivity`,
 * `gregsEnergy`) and Decision 17 kinetic resistance + circuit power (`P = I*V*(1-R)`)
 * into a 0.0–100.0 subscore, closing the prior gap where `getRecommendedCookingMethods`
 * attached `thermodynamics` without incorporating it into `score`.
 */

import type { AlchemicalProperties, BasicThermodynamicProperties, ElementalProperties } from "@/types/alchemy";
import type { CookingMethodKineticProfile } from "@/types/cookingMethod";
import { getKineticProfile } from "@/utils/cookingMethodKinetics";
import type { FocusMode, UserIntent } from "@/utils/resonanceGapScoring";
import { roundScore1 } from "./scoreTypes";

export interface MethodThermoKineticInput {
  methodId: string;
  elementalEffect: ElementalProperties;
  thermodynamics: BasicThermodynamicProperties;
  gregsEnergy: number;
  monica?: number | null;
  duration?: { min: number; max: number };
  kineticProfile?: CookingMethodKineticProfile;
  kineticResistance?: number;
  kineticPower?: number;
  transformedESMS?: AlchemicalProperties;
  targetElemental: ElementalProperties;
  userIntent?: UserIntent;
  focusMode?: FocusMode;
  highStress?: boolean;
}

export interface ThermoKineticEvaluation {
  axisScore: number;
  thermodynamicBaseScore: number;
  kineticResistance: number;
  kineticPower: number;
}

function clamp01(value: number, fallback = 0.5): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function computeThermodynamicBaseScore(
  thermodynamics: BasicThermodynamicProperties,
): number {
  const heat = clamp01(thermodynamics.heat);
  const entropy = clamp01(thermodynamics.entropy);
  const reactivity = clamp01(thermodynamics.reactivity);
  const balance =
    1 -
    Math.abs(heat - 0.5) -
    Math.abs(entropy - 0.5) -
    Math.abs(reactivity - 0.5);
  const intensity = (heat + entropy + reactivity) / 3;
  return Math.max(0, Math.min(1, balance * 0.6 + intensity * 0.4));
}

export function resolveMethodKineticSnapshot(
  input: MethodThermoKineticInput,
): { kineticResistance: number; kineticPower: number; velocityFactor: number; momentumRetention: number } {
  const profile = getKineticProfile(input.methodId, input.kineticProfile);
  const matter = Math.max(0, input.transformedESMS?.Matter ?? 1.0);
  const substance = Math.max(0, input.transformedESMS?.Substance ?? 0.8);
  const earth = clamp01(input.elementalEffect.Earth, 0.25);

  const rawResistance =
    typeof input.kineticResistance === "number" && Number.isFinite(input.kineticResistance)
      ? input.kineticResistance
      : Math.max(
          0.5,
          1 +
            (matter + earth + substance / 2) * 0.1 +
            (profile ? profile.resistance * 0.45 : 0.15),
        );

  const reactivity = clamp01(input.thermodynamics.reactivity);
  const rawPower =
    typeof input.kineticPower === "number" && Number.isFinite(input.kineticPower)
      ? input.kineticPower
      : profile
        ? profile.voltage *
          (1 + Math.max(-0.5, Math.min(0.5, input.gregsEnergy * 0.05))) *
          profile.current *
          reactivity *
          (1 - Math.min(0.85, profile.resistance * 0.35))
        : reactivity * 0.35;

  return {
    kineticResistance: Math.max(0.5, rawResistance),
    kineticPower: Math.max(0, Math.min(1, rawPower)),
    velocityFactor: profile ? profile.velocityFactor : 0.45,
    momentumRetention: profile ? profile.momentumRetention : 0.45,
  };
}

function deriveThermalTargets(input: MethodThermoKineticInput): {
  targetHeat: number;
  targetEntropy: number;
  targetResistance: number;
} {
  const { Fire, Water, Earth, Air } = input.targetElemental;
  let targetHeat = 0.32 + 0.52 * clamp01(Fire) - 0.14 * clamp01(Water);
  let targetEntropy = 0.40 + 0.25 * clamp01(Air) - 0.12 * clamp01(Earth);
  let targetResistance = 1.18 + 0.35 * (clamp01(Earth) + clamp01(Water)) - 0.20 * clamp01(Fire);

  if (input.userIntent === "crispy" || input.userIntent === "fast" || input.focusMode === "quickest") {
    targetHeat += 0.22;
    targetResistance -= 0.14;
  } else if (input.userIntent === "tender" || input.userIntent === "stable" || input.focusMode === "stability" || input.highStress) {
    targetHeat -= 0.16;
    targetEntropy -= 0.12;
    targetResistance += 0.22;
  } else if (input.userIntent === "flavorful" || input.focusMode === "flavorful") {
    targetEntropy += 0.10;
  }

  return {
    targetHeat: clamp01(targetHeat),
    targetEntropy: clamp01(targetEntropy),
    targetResistance: Math.max(0.85, Math.min(1.9, targetResistance)),
  };
}

function scoreDurationAndVelocity(
  velocityFactor: number,
  momentumRetention: number,
  kineticPower: number,
  duration?: { min: number; max: number },
  userIntent?: UserIntent,
  focusMode?: FocusMode,
): number {
  const avgMinutes = duration ? (duration.min + duration.max) / 2 : 45;
  const speedNorm = Math.max(0.1, Math.min(1, 1 - Math.log10(Math.max(5, avgMinutes) / 5) / 2.2));
  if (focusMode === "quickest" || userIntent === "fast") {
    return 0.48 * speedNorm + 0.34 * velocityFactor + 0.18 * Math.min(1, kineticPower * 2.2);
  }
  if (focusMode === "stability" || userIntent === "stable" || userIntent === "tender") {
    return 0.50 * momentumRetention + 0.30 * (1 - velocityFactor * 0.45) + 0.20 * (1 - speedNorm * 0.3);
  }
  return 0.40 * Math.min(1, kineticPower * 2.2) + 0.32 * speedNorm + 0.28 * momentumRetention;
}

export function scoreThermodynamicKineticAxis(
  input: MethodThermoKineticInput,
): ThermoKineticEvaluation {
  const heat = clamp01(input.thermodynamics.heat);
  const entropy = clamp01(input.thermodynamics.entropy);
  const reactivity = clamp01(input.thermodynamics.reactivity);
  const thermodynamicBaseScore = computeThermodynamicBaseScore(input.thermodynamics);
  const snapshot = resolveMethodKineticSnapshot(input);
  const targets = deriveThermalTargets(input);

  const heatMatch = 1 - Math.abs(heat - targets.targetHeat);
  const entropyMatch = 1 - Math.abs(entropy - targets.targetEntropy);
  const reactivityDrive = 0.55 + 0.45 * reactivity;
  const resistDelta = Math.abs(snapshot.kineticResistance - targets.targetResistance) / 0.8;
  const resistMatch = Math.exp(-1.4 * resistDelta);
  const regimeMatch = 0.36 * heatMatch + 0.26 * entropyMatch + 0.22 * resistMatch + 0.16 * reactivityDrive;

  const gregsVal = Number.isFinite(input.gregsEnergy) ? input.gregsEnergy : heat - entropy * reactivity;
  const gregsLogistic = 1 / (1 + Math.exp(-(gregsVal + 0.5) / 1.5));
  const monicaBell =
    typeof input.monica === "number" && Number.isFinite(input.monica)
      ? Math.exp(-((input.monica - 3) * (input.monica - 3)) / 18)
      : 0.62;
  const thermoEfficiency = 0.48 * thermodynamicBaseScore + 0.32 * gregsLogistic + 0.20 * monicaBell;

  const velocityScore = scoreDurationAndVelocity(
    snapshot.velocityFactor,
    snapshot.momentumRetention,
    snapshot.kineticPower,
    input.duration,
    input.userIntent,
    input.focusMode,
  );

  const raw01 = 0.42 * regimeMatch + 0.33 * thermoEfficiency + 0.25 * velocityScore;
  const stretched = Math.pow(Math.max(0, Math.min(1, (raw01 - 0.36) / 0.48)), 1.04);

  return {
    axisScore: roundScore1(16 + 81 * stretched),
    thermodynamicBaseScore,
    kineticResistance: snapshot.kineticResistance,
    kineticPower: snapshot.kineticPower,
  };
}
