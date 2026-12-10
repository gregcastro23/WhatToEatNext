/**
 * Planet-Specific Aspect Effects on ESMS (`esms-v2.0`)
 *
 * Unconditionally delegates to the canonical `esms-v2.0` OP2 Gram-matrix
 * synthesis/reinforcement engine (`G_reinf + G_syn` with `G_{M,Σ} = 0`) and
 * the 10 archetypal pair overrides (`ARCHETYPAL_PAIR_OVERRIDES`).
 * Minor aspects outside the 5 major aspects contribute zero ESMS delta.
 */

import type { AspectType } from "@/types/alchemy";
import type { AlchemicalProperties } from "@/types/celestial";
import {
  ARCHETYPAL_PAIR_OVERRIDES,
  computeGramCoupling,
  getActiveSectarianVectorV2,
  getUnitSynthesisSignature,
  lookupArchetypalOverride,
  MAJOR_ASPECT_POLARITY,
  OP2_ETA,
  vector4ToProperties,
} from "./physicsV2/gramMatrixAndOverridesV2";
import { resolveCanonicalV2Body } from "./physicsV2/sectAndDecansV2";
import type { MajorAspectType } from "./physicsV2/types";

export { ARCHETYPAL_PAIR_OVERRIDES };

export interface AspectESMSEffect {
  Spirit: number;
  Essence: number;
  Matter: number;
  Substance: number;
  description: string;
}

export type PlanetPair = `${string}-${string}`;

export interface AspectWithStrength {
  planet1: string;
  planet2: string;
  type: AspectType;
  strength: number;
  /** Present under `esms-v2.0` when both bodies carry `longitudeSpeed` (Decision 11). */
  kinematicState?: "applying" | "separating" | "stationary";
  /** `{ applying: 8/7, stationary: 1, separating: 6/7 }` when `kinematicState` is resolved. */
  motionMultiplier?: number;
}

const MAJOR_ASPECT_SET: ReadonlySet<string> = new Set<MajorAspectType>([
  "conjunction",
  "opposition",
  "trine",
  "square",
  "sextile",
]);

function isMajorAspectType(type: AspectType): type is MajorAspectType {
  return MAJOR_ASPECT_SET.has(type);
}

/**
 * Get the canonical `esms-v2.0` unit-strength ESMS effect for an aspect between
 * two bodies (using the 10 archetypal overrides or the 45-pair OP2 Gram matrix).
 */
export function getAspectESMSEffect(
  planet1: string,
  planet2: string,
  aspectType: AspectType,
  isDiurnal = false,
): AspectESMSEffect {
  if (!isMajorAspectType(aspectType)) {
    return {
      Spirit: 0,
      Essence: 0,
      Matter: 0,
      Substance: 0,
      description: `${planet1}-${planet2} ${aspectType} (minor aspect: neutral ESMS)`,
    };
  }
  const body1 = resolveCanonicalV2Body(planet1);
  const body2 = resolveCanonicalV2Body(planet2);
  if (!body1 || !body2) {
    return {
      Spirit: 0,
      Essence: 0,
      Matter: 0,
      Substance: 0,
      description: `${planet1}-${planet2} ${aspectType}`,
    };
  }
  const override = lookupArchetypalOverride(body1, body2, aspectType);
  if (override) {
    return {
      ...vector4ToProperties(override),
      description: `${body1}-${body2} ${aspectType} (archetypal override)`,
    };
  }
  const gram = computeGramCoupling(
    getUnitSynthesisSignature(body1),
    getUnitSynthesisSignature(body2),
  );
  const s1 = getActiveSectarianVectorV2(body1, isDiurnal);
  const s2 = getActiveSectarianVectorV2(body2, isDiurnal);
  const coeff = OP2_ETA * MAJOR_ASPECT_POLARITY[aspectType] * gram;
  return {
    Spirit: coeff * 0.5 * (s1[0] + s2[0]),
    Essence: coeff * 0.5 * (s1[1] + s2[1]),
    Matter: coeff * 0.5 * (s1[2] + s2[2]),
    Substance: coeff * 0.5 * (s1[3] + s2[3]),
    description: `${body1}-${body2} ${aspectType} (OP2 Gram synthesis)`,
  };
}

/**
 * Calculate total `esms-v2.0` ESMS modifications from an aspect list.
 */
export function calculateAspectESMSModifications(
  aspects: AspectWithStrength[],
  isDiurnal = false,
): AlchemicalProperties {
  const totalEffect: AlchemicalProperties = {
    Spirit: 0,
    Essence: 0,
    Matter: 0,
    Substance: 0,
  };

  for (const aspect of aspects) {
    const effect = getAspectESMSEffect(
      aspect.planet1,
      aspect.planet2,
      aspect.type,
      isDiurnal,
    );
    const scaledEffect = aspect.strength ?? 1.0;
    totalEffect.Spirit += effect.Spirit * scaledEffect;
    totalEffect.Essence += effect.Essence * scaledEffect;
    totalEffect.Matter += effect.Matter * scaledEffect;
    totalEffect.Substance += effect.Substance * scaledEffect;
  }

  return totalEffect;
}
