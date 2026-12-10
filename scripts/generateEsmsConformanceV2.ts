#!/usr/bin/env bun
/**
 * Deterministic generator for `docs/physics/esms_conformance_v2.json`.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { quantizeEsms } from "@/lib/economy/esmsQuantization";
import {
  aggregateZodiacElementalsV2,
  calculateAlchemicalFromPlanetsDetailedV2,
  computeGramCoupling,
  type V2PlanetPosition,
  type V2PlanetPositions,
} from "@/utils/physicsV2";
import {
  TARGETED_V2_CHARTS,
  type BaseFixtureChart,
} from "./lib/esmsConformanceV2Cases";

interface BaseFixtureFile {
  version: string;
  charts: BaseFixtureChart[];
  epoch_mean_geocentric_au: Record<string, number>;
  mass_weights: Record<string, number>;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function parseBaseFixture(rawText: string): BaseFixtureFile {
  const parsed: unknown = JSON.parse(rawText);
  if (!isRecord(parsed) || !Array.isArray(parsed.charts)) {
    throw new Error("Invalid base esms_conformance_v2.json fixture");
  }
  const targetedIds = new Set(TARGETED_V2_CHARTS.map((chart) => chart.id));
  const charts: BaseFixtureChart[] = [];
  for (const item of parsed.charts) {
    if (!isRecord(item) || !isRecord(item.planetary_positions)) continue;
    const id = String(item.id);
    if (targetedIds.has(id)) continue;
    const positions: Record<string, V2PlanetPosition> = {};
    for (const [body, rawPos] of Object.entries(item.planetary_positions)) {
      if (!isRecord(rawPos) || typeof rawPos.sign !== "string") continue;
      positions[body] = {
        sign: rawPos.sign,
        ...(typeof rawPos.degree === "number" ? { degree: rawPos.degree } : {}),
        ...(typeof rawPos.exactLongitude === "number"
          ? { exactLongitude: rawPos.exactLongitude }
          : {}),
        ...(typeof rawPos.distance === "number"
          ? { distance: rawPos.distance }
          : {}),
        ...(typeof rawPos.longitudeSpeed === "number"
          ? { longitudeSpeed: rawPos.longitudeSpeed }
          : {}),
      };
    }
    charts.push({
      id,
      name: String(item.name),
      ...(typeof item.is_diurnal === "boolean"
        ? { is_diurnal: item.is_diurnal }
        : {}),
      planetary_positions: positions,
    });
  }
  const toNumMap = (src: unknown): Record<string, number> => {
    const out: Record<string, number> = {};
    if (isRecord(src)) {
      for (const [k, v] of Object.entries(src)) {
        if (typeof v === "number") out[k] = v;
      }
    }
    return out;
  };
  return {
    version: String(parsed.version),
    charts,
    epoch_mean_geocentric_au: toNumMap(parsed.epoch_mean_geocentric_au),
    mass_weights: toNumMap(parsed.mass_weights),
  };
}

function main(): void {
  const repoRoot = resolve(import.meta.dirname, "..");
  const v2Path = resolve(repoRoot, "docs/physics/esms_conformance_v2.json");

  const baseRaw = parseBaseFixture(readFileSync(v2Path, "utf8"));
  const allCharts: BaseFixtureChart[] = [...baseRaw.charts, ...TARGETED_V2_CHARTS];

  const evaluatedCharts = allCharts.map((chart) => {
    const isDiurnal = chart.is_diurnal ?? true;
    const detail = calculateAlchemicalFromPlanetsDetailedV2(
      chart.planetary_positions,
      isDiurnal,
      { injectAscendant: true },
    );

    const elemPositions: V2PlanetPositions = { ...chart.planetary_positions };
    if (detail.ascendantInjected) {
      elemPositions.Ascendant = { sign: "aries", degree: 0.0 };
    }
    const elementalBalance = aggregateZodiacElementalsV2(elemPositions, isDiurnal);

    const perPlanetEsms: Record<
      string,
      { Spirit: number; Essence: number; Matter: number; Substance: number }
    > = {};
    for (const [body, contrib] of Object.entries(detail.perPlanet)) {
      perPlanetEsms[body] = contrib.esms;
    }

    return {
      id: chart.id,
      name: chart.name,
      is_diurnal: isDiurnal,
      planetary_positions: chart.planetary_positions,
      expected: {
        spirit: detail.totals.Spirit,
        essence: detail.totals.Essence,
        matter: detail.totals.Matter,
        substance: detail.totals.Substance,
      },
      expected_raw_totals: {
        spirit: detail.rawTotals.Spirit,
        essence: detail.rawTotals.Essence,
        matter: detail.rawTotals.Matter,
        substance: detail.rawTotals.Substance,
      },
      expected_residual: {
        spirit: detail.residual.Spirit,
        essence: detail.residual.Essence,
        matter: detail.residual.Matter,
        substance: detail.residual.Substance,
      },
      expected_aspect_modifications: {
        spirit: detail.aspectModifications.Spirit,
        essence: detail.aspectModifications.Essence,
        matter: detail.aspectModifications.Matter,
        substance: detail.aspectModifications.Substance,
      },
      expected_per_planet_esms: perPlanetEsms,
      expected_elemental_balance: elementalBalance,
      expected_micro: {
        spirit: quantizeEsms(detail.totals.Spirit),
        essence: quantizeEsms(detail.totals.Essence),
        matter: quantizeEsms(detail.totals.Matter),
        substance: quantizeEsms(detail.totals.Substance),
      },
    };
  });

  const output = {
    version: "esms-v2.0",
    description:
      "Unified Alchm Physics Model v2 (esms-v2.0) cross-runtime golden conformance fixture (Track B). Covers all 20 base golden charts plus 7 targeted kinematics (8/7, 6/7, 1.0), inverted Uranus / Substance-Matter Gram null, archetypal overrides, 1e-6 floor-clamp Decision 16 R_fp residual reconciliation, and 0.50+0.10 decan elemental modulation cases.",
    invariants: {
      channel_floor: 1e-6,
      op2_eta: 0.04,
      substance_matter_gram_coupling: computeGramCoupling([0, 0, 1, 0], [0, 0, 0, 1]),
      motion_multipliers: { applying: 8 / 7, stationary: 1.0, separating: 6 / 7, static: 1.0 },
    },
    epoch: {
      startUtc: "2026-01-01T00:00:00Z",
      samples: 1460,
      stepHours: 6,
      source: "astronomy-engine GeoVector, re-derived by esmsConformanceV2.test.ts",
    },
    epoch_mean_geocentric_au: baseRaw.epoch_mean_geocentric_au,
    mass_weights: baseRaw.mass_weights,
    charts: evaluatedCharts,
  };

  writeFileSync(v2Path, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log(`Generated ${v2Path} with ${evaluatedCharts.length} esms-v2.0 golden charts.`);
}

main();
