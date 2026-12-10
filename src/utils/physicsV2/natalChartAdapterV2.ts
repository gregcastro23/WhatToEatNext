/**
 * Track B (`esms-v2.0`) Natal Chart State Adapter
 *
 * Bridges `NatalChart` objects carrying `physicsVersion: "esms-v2.0"` (or an
 * explicit `{ physicsVersion: "esms-v2.0" }` call option) into the versioned
 * `esms-v2.0` ESMS and decan-modulated elemental engines while keeping
 * `src/utils/astrology/natalAlchemy.ts` compact (`< 300` lines) and leaving
 * legacy `"v1"` computation untouched.
 */

import type { AlchemicalProperties } from "@/types/celestial";
import type { NatalChart } from "@/types/natalChart";
import { isNewYorkSkyDiurnalLite } from "@/utils/astrology/observerSolarSect";
import type { AlchemicalState } from "@/utils/monica/types";
import { calculateAlchemicalFromPlanetsV2 } from "./engineV2";
import { aggregateZodiacElementalsV2 } from "./sectAndDecansV2";
import type { V2PlanetPositions } from "./planetaryPrimitives";

export function buildChartPositionsV2(
  chart: Pick<NatalChart, "planets" | "ascendant">,
): V2PlanetPositions {
  const positions: V2PlanetPositions = {};
  const entries = [
    ...chart.planets,
    { name: "Ascendant", sign: chart.ascendant, position: 0 },
  ];
  for (const planet of entries) {
    const cleanSign = String(planet.sign).trim();
    if (!cleanSign) continue;
    const exactLongitude =
      Number.isFinite(planet.position) && planet.position > 0
        ? planet.position
        : undefined;
    const longitudeSpeed =
      "longitudeSpeed" in planet &&
      typeof planet.longitudeSpeed === "number" &&
      Number.isFinite(planet.longitudeSpeed)
        ? planet.longitudeSpeed
        : undefined;
    const distance =
      "distance" in planet &&
      typeof planet.distance === "number" &&
      Number.isFinite(planet.distance) &&
      planet.distance > 0
        ? planet.distance
        : undefined;
    positions[planet.name] = {
      sign: cleanSign.toLowerCase(),
      ...(exactLongitude !== undefined
        ? { degree: exactLongitude % 30, exactLongitude }
        : {}),
      ...(longitudeSpeed !== undefined ? { longitudeSpeed } : {}),
      ...(distance !== undefined ? { distance } : {}),
    };
  }
  return positions;
}

export function calculateNatalAlchemicalStateV2(
  chart: Omit<NatalChart, "birthData"> & { birthData?: NatalChart["birthData"] },
  resolveBirthDiurnal: (birth: NatalChart["birthData"]) => boolean,
): AlchemicalState {
  const positions = buildChartPositionsV2(chart);
  const { birthData } = chart;
  const diurnal = birthData?.dateTime
    ? resolveBirthDiurnal(birthData)
    : isNewYorkSkyDiurnalLite();

  const quantities: AlchemicalProperties =
    Object.keys(positions).length > 0
      ? calculateAlchemicalFromPlanetsV2(positions, diurnal)
      : chart.alchemicalProperties;

  const elementalScores = aggregateZodiacElementalsV2(positions, diurnal);
  const quantityTotal =
    quantities.Spirit +
    quantities.Essence +
    quantities.Matter +
    quantities.Substance;
  const share = (value: number): number =>
    quantityTotal > 0 ? value / quantityTotal : 0;

  return {
    fire: elementalScores.Fire,
    water: elementalScores.Water,
    air: elementalScores.Air,
    earth: elementalScores.Earth,
    spirit: share(quantities.Spirit),
    essence: share(quantities.Essence),
    matter: share(quantities.Matter),
    substance: share(quantities.Substance),
  };
}
