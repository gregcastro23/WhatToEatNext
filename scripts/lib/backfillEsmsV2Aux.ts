/**
 * Auxiliary table processors (`manual_companion_charts`, `daily_ephemeris_cache`,
 * `recipes.read_model`) for `scripts/backfillEsmsV2.ts`.
 */

import type { Pool, PoolClient } from "pg";
import { isCurrentSkyDiurnal } from "@/utils/astrology/positions";
import { calculateAlchemicalFromPlanets } from "@/utils/planetaryAlchemyMapping";
import {
  buildUpdatedChart,
  emptyEsms,
  extractEsms,
  recomputeChartState,
  recordEsmsPair,
  type EsmsAggregate,
} from "./backfillEsmsV2Helpers";
import {
  extractChartPositions,
  parseBirthInstant,
  resolveChartSect,
} from "./backfillEsmsV2Positions";

interface CompanionRow {
  id: string;
  name: string;
  birth_data: unknown;
  natal_chart: unknown;
}

interface EphemRow {
  cache_date: string;
  fetched_at: Date | string | null;
  planet_positions: unknown;
  transit_esms: unknown;
}

export async function processAuxiliaryTables(
  readPool: Pool,
  writeClient: PoolClient | null,
  limitSql: string,
): Promise<{ companions: number; ephem: number; ephemAgg: EsmsAggregate; recipes: number }> {
  const ephemAgg: EsmsAggregate = { count: 0, before: emptyEsms(), after: emptyEsms() };
  const compRes = await readPool.query<CompanionRow>(
    `SELECT id, name, birth_data, natal_chart FROM manual_companion_charts ${limitSql}`,
  );
  for (const c of compRes.rows) {
    const inst = parseBirthInstant(c.birth_data);
    const pos = extractChartPositions(c.natal_chart, null, inst);
    const state = recomputeChartState(pos, resolveChartSect(c.birth_data, null, c.natal_chart, inst), inst);
    const chart = buildUpdatedChart(c.natal_chart, state);
    if (writeClient) {
      await writeClient.query(
        `UPDATE manual_companion_charts SET natal_chart = $2::jsonb, updated_at = NOW() WHERE id = $1`,
        [c.id, JSON.stringify(chart)],
      );
    }
  }
  const epRes = await readPool.query<EphemRow>(
    `SELECT cache_date::text, fetched_at, planet_positions, transit_esms FROM daily_ephemeris_cache ${limitSql}`,
  );
  for (const ep of epRes.rows) {
    const pos = extractChartPositions({ planets: ep.planet_positions }, null, null);
    const when = parseBirthInstant(null, ep.fetched_at) ?? new Date(`${ep.cache_date}T12:00:00Z`);
    const esms = calculateAlchemicalFromPlanets(pos, isCurrentSkyDiurnal(when));
    recordEsmsPair(ephemAgg, extractEsms(ep.transit_esms), esms);
    if (writeClient) {
      await writeClient.query(
        `UPDATE daily_ephemeris_cache SET transit_esms = $2::jsonb WHERE cache_date = $1::date`,
        [ep.cache_date, JSON.stringify(esms)],
      );
    }
  }
  const recRes = await readPool.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM recipes WHERE read_model IS NOT NULL`,
  );
  if (writeClient) {
    await writeClient.query(
      `UPDATE recipes SET read_model = jsonb_set(read_model, '{physicsVersion}', '"esms-v2.0"', true)
       WHERE read_model IS NOT NULL`,
    );
  }
  return {
    companions: compRes.rowCount ?? 0,
    ephem: epRes.rowCount ?? 0,
    ephemAgg,
    recipes: recRes.rows[0]?.n ?? 0,
  };
}
