/**
 * Orthogonal elemental, ESMS, planetary transit, and seasonal scoring primitives
 * for Cuisine Recommender v2.
 */

import { contrastAmplifyElementals, normalizeSimplex } from "@/lib/ingredients/astrologicalAlignment";
import { esmsAffinity, type EsmsQuantities } from "@/lib/recipes/alchemicalMatch";
import type { ElementalProperties } from "@/types/alchemy";
import {
  PLANETARY_SECTARIAN_ALCHEMICAL,
  inertialMassWeight,
  type PlanetName,
} from "@/utils/planetaryAlchemyMapping";
import {
  roundScore1,
  type AlchemicalEsmsKey,
  type ClassicalElementKey,
} from "./scoreScale";
import type { AxisStats4 } from "./cuisineCatalogSnapshot";
import type { PublicCuisineTradition } from "./culturalCoherence";
import type { ElementalShareVector } from "./types";

export interface SkyPlanetReading {
  sign: string;
  isRetrograde?: boolean;
}

export interface CuisineScoringContext {
  skyElementals: ElementalShareVector;
  skyEsms: EsmsQuantities;
  planetaryPositions: Readonly<Record<string, SkyPlanetReading>>;
  planetaryHour: string;
  planetaryDay: string;
  season: string;
  isDiurnal: boolean;
  hour: number;
  userElementalBias: ElementalShareVector | null;
  userNatalEsms: EsmsQuantities | null;
}

const ELEMENT_KEYS: readonly ClassicalElementKey[] = ["Fire", "Water", "Earth", "Air"];

const ESMS_KEYS: ReadonlyArray<{ lower: keyof EsmsQuantities; cap: AlchemicalEsmsKey }> = [
  { lower: "spirit", cap: "Spirit" },
  { lower: "essence", cap: "Essence" },
  { lower: "matter", cap: "Matter" },
  { lower: "substance", cap: "Substance" },
];

const DIGNITIES: Readonly<
  Record<string, { domicile: readonly string[]; exaltation: readonly string[]; detriment: readonly string[]; fall: readonly string[] }>
> = {
  Sun: { domicile: ["leo"], exaltation: ["aries"], detriment: ["aquarius"], fall: ["libra"] },
  Moon: { domicile: ["cancer"], exaltation: ["taurus"], detriment: ["capricorn"], fall: ["scorpio"] },
  Mercury: { domicile: ["gemini", "virgo"], exaltation: ["virgo"], detriment: ["sagittarius", "pisces"], fall: ["pisces"] },
  Venus: { domicile: ["taurus", "libra"], exaltation: ["pisces"], detriment: ["aries", "scorpio"], fall: ["virgo"] },
  Mars: { domicile: ["aries", "scorpio"], exaltation: ["capricorn"], detriment: ["taurus", "libra"], fall: ["cancer"] },
  Jupiter: { domicile: ["sagittarius", "pisces"], exaltation: ["cancer"], detriment: ["gemini", "virgo"], fall: ["capricorn"] },
  Saturn: { domicile: ["capricorn", "aquarius"], exaltation: ["libra"], detriment: ["cancer", "leo"], fall: ["aries"] },
  Uranus: { domicile: ["aquarius"], exaltation: ["scorpio"], detriment: ["leo"], fall: ["taurus"] },
  Neptune: { domicile: ["pisces"], exaltation: ["cancer"], detriment: ["virgo"], fall: ["capricorn"] },
  Pluto: { domicile: ["scorpio"], exaltation: ["aries"], detriment: ["taurus", "libra"], fall: ["cancer"] },
};

const OPPOSITE_SEASON: Readonly<Record<string, string>> = {
  spring: "autumn", summer: "winter", autumn: "spring", winter: "summer",
};

export function dominantElementKey(vec: ElementalShareVector): ClassicalElementKey {
  let best: ClassicalElementKey = "Earth";
  let bestVal = -1;
  for (const key of ELEMENT_KEYS) {
    if (vec[key] > bestVal) {
      bestVal = vec[key];
      best = key;
    }
  }
  return best;
}

export function dominantEsmsKey(q: EsmsQuantities): AlchemicalEsmsKey {
  let best: AlchemicalEsmsKey = "Essence";
  let bestVal = -1;
  for (const item of ESMS_KEYS) {
    if (q[item.lower] > bestVal) {
      bestVal = q[item.lower];
      best = item.cap;
    }
  }
  return best;
}

function zSoftmax4(
  vals: readonly [number, number, number, number],
  stats: AxisStats4,
  temp: number,
): readonly [number, number, number, number] {
  const logits = [
    Math.max(-3.5, Math.min(3.5, ((vals[0] - stats.mean[0]) / stats.stdDev[0]) * temp)),
    Math.max(-3.5, Math.min(3.5, ((vals[1] - stats.mean[1]) / stats.stdDev[1]) * temp)),
    Math.max(-3.5, Math.min(3.5, ((vals[2] - stats.mean[2]) / stats.stdDev[2]) * temp)),
    Math.max(-3.5, Math.min(3.5, ((vals[3] - stats.mean[3]) / stats.stdDev[3]) * temp)),
  ];
  const exps = logits.map((l) => Math.exp(l));
  const sum = (exps[0] ?? 1) + (exps[1] ?? 1) + (exps[2] ?? 1) + (exps[3] ?? 1);
  return [
    (exps[0] ?? 0.25) / sum,
    (exps[1] ?? 0.25) / sum,
    (exps[2] ?? 0.25) / sum,
    (exps[3] ?? 0.25) / sum,
  ];
}

export function scoreElementalVectors(
  candidate: ElementalShareVector,
  target: ElementalShareVector,
  stats: AxisStats4,
  contrastTemp: number,
): number {
  const sharpened = zSoftmax4(
    [candidate.Fire, candidate.Water, candidate.Earth, candidate.Air],
    stats,
    contrastTemp,
  );
  const t: readonly [number, number, number, number] = [
    target.Fire,
    target.Water,
    target.Earth,
    target.Air,
  ];
  let bc = 0;
  let l1Exp = 0;
  for (let i = 0; i < 4; i++) {
    const ci = sharpened[i] ?? 0.25;
    const ti = t[i] ?? 0.25;
    bc += Math.sqrt(ci * ti);
    l1Exp += Math.exp(-3.4 * Math.abs(ci - ti));
  }
  const domIdx = ELEMENT_KEYS.indexOf(dominantElementKey(target));
  const directional = Math.min(
    1,
    (sharpened[domIdx] ?? 0.25) / Math.max(0.24, t[domIdx] ?? 0.25),
  );
  const raw01 = 0.42 * (bc * bc) + 0.33 * (l1Exp / 4) + 0.25 * directional;
  const stretched = Math.pow(Math.max(0, Math.min(1, (raw01 - 0.22) / 0.6)), 1.05);
  return roundScore1(14 + 84 * stretched);
}

export function normalizeEsms(q: EsmsQuantities): EsmsQuantities {
  const sum = q.spirit + q.essence + q.matter + q.substance;
  if (!(sum > 0)) return { spirit: 0.25, essence: 0.25, matter: 0.25, substance: 0.25 };
  return {
    spirit: q.spirit / sum,
    essence: q.essence / sum,
    matter: q.matter / sum,
    substance: q.substance / sum,
  };
}

export function scoreEsmsProfiles(
  candidate: EsmsQuantities,
  target: EsmsQuantities,
  stats: AxisStats4,
): number {
  const normC = normalizeEsms(candidate);
  const normT = normalizeEsms(target);
  const direct = esmsAffinity(normC, normT);
  const sharpArr = zSoftmax4(
    [normC.spirit, normC.essence, normC.matter, normC.substance],
    stats,
    1.35,
  );
  const sharp = esmsAffinity(
    { spirit: sharpArr[0], essence: sharpArr[1], matter: sharpArr[2], substance: sharpArr[3] },
    normT,
  );
  const blended = 0.35 * direct + 0.65 * sharp;
  const stretched = Math.pow(Math.max(0, Math.min(1, (blended - 30) / 52)), 1.05);
  return roundScore1(16 + 82 * stretched);
}

export function deriveTraditionSectEsms(
  tradition: PublicCuisineTradition,
  isDiurnal: boolean,
  corpusMean: EsmsQuantities | null,
): EsmsQuantities {
  const sectKey = isDiurnal ? "diurnal" : "nocturnal";
  const rulerSum: EsmsQuantities = { spirit: 0, essence: 0, matter: 0, substance: 0 };
  for (const planet of tradition.rulingPlanets) {
    const row = PLANETARY_SECTARIAN_ALCHEMICAL[planet][sectKey];
    const w = inertialMassWeight(planet);
    rulerSum.spirit += row.Spirit * w;
    rulerSum.essence += row.Essence * w;
    rulerSum.matter += row.Matter * w;
    rulerSum.substance += row.Substance * w;
  }
  const rNorm = normalizeEsms(rulerSum);
  if (!corpusMean) return rNorm;
  const cNorm = normalizeEsms(corpusMean);
  return {
    spirit: 0.55 * rNorm.spirit + 0.45 * cNorm.spirit,
    essence: 0.55 * rNorm.essence + 0.45 * cNorm.essence,
    matter: 0.55 * rNorm.matter + 0.45 * cNorm.matter,
    substance: 0.55 * rNorm.substance + 0.45 * cNorm.substance,
  };
}

function dignityScoreForPlanet(planet: PlanetName, sign: string): number {
  const table = DIGNITIES[planet];
  if (!table) return 52;
  const s = sign.toLowerCase();
  if (table.domicile.includes(s)) return 94;
  if (table.exaltation.includes(s)) return 84;
  if (table.detriment.includes(s)) return 30;
  if (table.fall.includes(s)) return 20;
  return 52;
}

export function scorePlanetaryTransit(
  tradition: PublicCuisineTradition,
  ctx: CuisineScoringContext,
): { score: number; isRetrograde: boolean } {
  let weightedDignity = 0;
  let weightSum = 0;
  for (const planet of tradition.rulingPlanets) {
    const pos = ctx.planetaryPositions[planet];
    const w = inertialMassWeight(planet);
    weightedDignity += (pos ? dignityScoreForPlanet(planet, pos.sign) : 52) * w;
    weightSum += w;
  }
  let score = weightSum > 0 ? weightedDignity / weightSum : 52;
  const isRetrograde = ctx.planetaryPositions[tradition.primaryPlanet]?.isRetrograde === true;

  if (tradition.primaryPlanet === ctx.planetaryHour) score += 18;
  else if (tradition.rulingPlanets.some((p) => p === ctx.planetaryHour)) score += 10;

  if (tradition.primaryPlanet === ctx.planetaryDay) score += 10;
  else if (tradition.rulingPlanets.some((p) => p === ctx.planetaryDay)) score += 5;

  const sunSign = ctx.planetaryPositions.Sun?.sign.toLowerCase();
  const moonSign = ctx.planetaryPositions.Moon?.sign.toLowerCase();
  if (sunSign && tradition.favorableZodiac.includes(sunSign)) score += 8;
  if (moonSign && tradition.favorableZodiac.includes(moonSign)) score += 6;
  if (isRetrograde) score -= 5;

  return { score: roundScore1(score), isRetrograde };
}

export function scoreSeasons(seasons: readonly string[], currentSeason: string): number {
  const normCurrent = currentSeason === "fall" ? "autumn" : currentSeason.toLowerCase();
  const mapped = seasons.map((s) => (s === "fall" ? "autumn" : s.toLowerCase()));
  if (mapped.includes(normCurrent)) return mapped.length === 1 ? 94 : 84;
  if (mapped.includes("all")) return 58;
  const opp = OPPOSITE_SEASON[normCurrent];
  return opp && mapped.includes(opp) ? 30 : 52;
}

function toElementalProps(v: ElementalShareVector): ElementalProperties {
  return { Fire: v.Fire, Water: v.Water, Earth: v.Earth, Air: v.Air };
}

function fromElementalProps(p: ElementalProperties): ElementalShareVector {
  return { Fire: p.Fire, Water: p.Water, Earth: p.Earth, Air: p.Air };
}

function blendElementalTarget(
  skyAmp: ElementalShareVector,
  bias: ElementalShareVector,
): ElementalShareVector {
  const biasAmp = normalizeSimplex(contrastAmplifyElementals(toElementalProps(bias), 1.65));
  return fromElementalProps(
    normalizeSimplex({
      Fire: 0.35 * skyAmp.Fire + 0.65 * biasAmp.Fire,
      Water: 0.35 * skyAmp.Water + 0.65 * biasAmp.Water,
      Earth: 0.35 * skyAmp.Earth + 0.65 * biasAmp.Earth,
      Air: 0.35 * skyAmp.Air + 0.65 * biasAmp.Air,
    }),
  );
}

function blendEsmsTarget(
  skyNorm: EsmsQuantities,
  userEsms: EsmsQuantities,
): EsmsQuantities {
  const userNorm = normalizeEsms(userEsms);
  return {
    spirit: 0.35 * skyNorm.spirit + 0.65 * userNorm.spirit,
    essence: 0.35 * skyNorm.essence + 0.65 * userNorm.essence,
    matter: 0.35 * skyNorm.matter + 0.65 * userNorm.matter,
    substance: 0.35 * skyNorm.substance + 0.65 * userNorm.substance,
  };
}

export function computeTargetVectors(ctx: CuisineScoringContext): {
  targetElemental: ElementalShareVector;
  targetEsms: EsmsQuantities;
} {
  const skyAmp = fromElementalProps(
    normalizeSimplex(contrastAmplifyElementals(toElementalProps(ctx.skyElementals), 1.95)),
  );
  const skyNorm = normalizeEsms(ctx.skyEsms);
  return {
    targetElemental: ctx.userElementalBias
      ? blendElementalTarget(skyAmp, ctx.userElementalBias)
      : skyAmp,
    targetEsms: ctx.userNatalEsms ? blendEsmsTarget(skyNorm, ctx.userNatalEsms) : skyNorm,
  };
}
