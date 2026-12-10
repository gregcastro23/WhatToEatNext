/**
 * Idempotent production Postgres rebuild CLI for the canonical `esms-v2.0` cutover.
 * Defaults to read-only `--dry-run`; pass `--apply` explicitly to persist writes.
 */

import { Pool, type PoolClient } from "pg";
import { agentMonicaWithMethod } from "@/utils/agentMonicaResolver";
import { processAuxiliaryTables } from "./lib/backfillEsmsV2Aux";
import {
  TARGET_PHYSICS_VERSION,
  addEsms,
  buildUpdatedChart,
  buildUpdatedUserProfile,
  emptyEsms,
  extractEsms,
  formatEconomyTable,
  parseCliArgs,
  recomputeChartState,
  recordEsmsPair,
  type EsmsAggregate,
} from "./lib/backfillEsmsV2Helpers";
import {
  extractChartPositions,
  isRecord,
  parseBirthInstant,
  resolveChartSect,
} from "./lib/backfillEsmsV2Positions";

interface ProfileRow {
  user_id: string;
  email: string;
  is_agent: boolean;
  name: string | null;
  birth_data: unknown;
  birth_true_utc_instant: Date | string | null;
  natal_chart: unknown;
  natal_positions: unknown;
  monica_method: string | null;
  monica_full_chart: string | null;
  dominant_element: string | null;
  users_profile: unknown;
}

interface ConstitutionRow {
  user_id: string;
  email: string;
  base_archetype: string;
}

interface AgentStats {
  single: number;
  two: number;
  full: number;
  elementShifts: string[];
  errors: number;
}

function assertUtc(): void {
  if (new Date().getTimezoneOffset() !== 0) {
    throw new Error("backfillEsmsV2 must run under TZ=UTC for deterministic math.");
  }
}

async function processFullChartAgent(
  row: ProfileRow,
  client: PoolClient | null,
  stats: AgentStats,
  fullAgentAgg: EsmsAggregate,
): Promise<void> {
  const instant = parseBirthInstant(row.birth_data, row.birth_true_utc_instant);
  const positions = extractChartPositions(row.natal_chart, row.natal_positions, instant);
  if (Object.keys(positions).length < 5) {
    stats.errors += 1;
    return;
  }
  const diurnal = resolveChartSect(row.birth_data, row.users_profile, row.natal_chart, instant);
  const state = recomputeChartState(positions, diurnal, instant);
  if (!Number.isFinite(state.monica) || !state.fcMonica) {
    stats.errors += 1;
    return;
  }
  const uAlch = isRecord(row.users_profile) ? Reflect.get(row.users_profile, "alchemicalState") : null;
  recordEsmsPair(fullAgentAgg, isRecord(uAlch) ? extractEsms(Reflect.get(uAlch, "esms")) : null, state.esms);
  if (row.dominant_element && row.dominant_element !== state.dominantElement) {
    stats.elementShifts.push(`${row.name ?? row.email}: ${row.dominant_element} -> ${state.dominantElement}`);
  }
  const updatedChart = buildUpdatedChart(row.natal_chart, state);
  const updatedUsersProf = buildUpdatedUserProfile(row.users_profile, updatedChart, state);
  if (client) {
    await client.query(
      `UPDATE user_profiles SET natal_chart = $2::jsonb, dominant_element = $3, monica_full_chart = $4::numeric,
         monica_diurnal = $5::numeric, monica_nocturnal = $6::numeric, physics_model_version = 'esms-v2.0', updated_at = NOW()
       WHERE user_id = $1::uuid`,
      [row.user_id, JSON.stringify(updatedChart), state.dominantElement,
       state.fcMonica.combined.toFixed(6), state.fcMonica.diurnal.toFixed(6), state.fcMonica.nocturnal.toFixed(6)],
    );
    if (updatedUsersProf) {
      await client.query(`UPDATE users SET profile = $2::jsonb, updated_at = NOW() WHERE id = $1::uuid`,
        [row.user_id, JSON.stringify(updatedUsersProf)]);
    }
  }
  stats.full += 1;
}

async function processAgentProfile(
  row: ProfileRow,
  client: PoolClient | null,
  stats: AgentStats,
  fullAgentAgg: EsmsAggregate,
): Promise<void> {
  if (row.monica_method === "full-chart") {
    await processFullChartAgent(row, client, stats, fullAgentAgg);
    return;
  }
  const resolved = agentMonicaWithMethod(row.name ?? "");
  if (!resolved) {
    if (client) {
      await client.query(`UPDATE user_profiles SET physics_model_version = 'esms-v2.0' WHERE user_id = $1::uuid`, [row.user_id]);
    }
    return;
  }
  if (resolved.method === "single-body") stats.single += 1;
  else stats.two += 1;
  if (!client) return;
  await client.query(
    `UPDATE user_profiles SET monica_method = $2,
       monica_constant = CASE WHEN $2 = 'single-body' THEN $3::numeric ELSE NULL END,
       monica_single = CASE WHEN $2 = 'single-body' THEN $3::numeric ELSE NULL END,
       monica_two_body = CASE WHEN $2 = 'two-body' THEN $3::numeric ELSE NULL END,
       monica_full_chart = NULL, monica_diurnal = $4::numeric, monica_nocturnal = $5::numeric,
       physics_model_version = 'esms-v2.0', updated_at = NOW() WHERE user_id = $1::uuid`,
    [row.user_id, resolved.method, resolved.monica.combined.toFixed(6),
     resolved.monica.diurnal.toFixed(6), resolved.monica.nocturnal.toFixed(6)],
  );
}

async function processHumanProfile(
  row: ProfileRow,
  client: PoolClient | null,
  humanAgg: EsmsAggregate,
  constMap: Map<string, ConstitutionRow>,
  constShifts: string[],
  counts: { charts: number; chartless: number; constitutions: number },
): Promise<void> {
  const instant = parseBirthInstant(row.birth_data, row.birth_true_utc_instant);
  const positions = extractChartPositions(row.natal_chart, row.natal_positions, instant);
  if (Object.keys(positions).length < 5) {
    counts.chartless += 1;
    if (client) {
      await client.query(`UPDATE user_profiles SET physics_model_version = 'esms-v2.0' WHERE user_id = $1::uuid`, [row.user_id]);
    }
    return;
  }
  const diurnal = resolveChartSect(row.birth_data, row.users_profile, row.natal_chart, instant);
  const state = recomputeChartState(positions, diurnal, instant);
  const prevAlch = isRecord(row.natal_chart) ? extractEsms(Reflect.get(row.natal_chart, "alchemicalProperties")) : null;
  recordEsmsPair(humanAgg, prevAlch, state.esms);
  counts.charts += 1;
  const cRow = constMap.get(row.user_id);
  if (cRow) {
    counts.constitutions += 1;
    if (cRow.base_archetype !== state.archetype) {
      constShifts.push(`${row.email}: ${cRow.base_archetype} -> ${state.archetype}`);
    }
    if (client) {
      await client.query(
        `UPDATE alchemical_constitutions SET spirit_balance = $2, essence_balance = $3, matter_balance = $4,
           substance_balance = $5, base_archetype = $6, physics_model_version = 'esms-v2.0', updated_at = NOW()
         WHERE user_id = $1::uuid`,
        [row.user_id, Math.round(state.shares.spirit), Math.round(state.shares.essence),
         Math.round(state.shares.matter), Math.round(state.shares.substance), state.archetype],
      );
    }
  }
  if (!client) return;
  const updatedChart = buildUpdatedChart(row.natal_chart, state);
  const updatedUsersProf = buildUpdatedUserProfile(row.users_profile, updatedChart, state);
  await client.query(`UPDATE user_profiles SET natal_chart = $2::jsonb, physics_model_version = 'esms-v2.0', updated_at = NOW() WHERE user_id = $1::uuid`,
    [row.user_id, JSON.stringify(updatedChart)]);
  if (updatedUsersProf) {
    await client.query(`UPDATE users SET profile = $2::jsonb, updated_at = NOW() WHERE id = $1::uuid`,
      [row.user_id, JSON.stringify(updatedUsersProf)]);
  }
}

async function run(): Promise<void> {
  assertUtc();
  const { apply, limit } = parseCliArgs(process.argv.slice(2));
  const conn = process.env.DATABASE_PUBLIC_URL ?? process.env.DATABASE_URL;
  if (!conn) throw new Error("DATABASE_PUBLIC_URL or DATABASE_URL must be set.");
  const pool = new Pool({ connectionString: conn, max: Number(process.env.DB_MAX_CONNECTIONS ?? "2") || 2 });
  const limitSql = limit ? `LIMIT ${limit}` : "";
  try {
    const profiles = await pool.query<ProfileRow>(
      `SELECT up.user_id, u.email, u.is_agent, up.name, up.birth_data, up.birth_true_utc_instant,
              up.natal_chart, up.natal_positions, up.monica_method, up.monica_full_chart::text,
              up.dominant_element, u.profile AS users_profile
       FROM user_profiles up JOIN users u ON u.id = up.user_id ORDER BY u.is_agent, up.user_id ${limitSql}`,
    );
    const consts = await pool.query<ConstitutionRow>(
      `SELECT ac.user_id, u.email, ac.base_archetype FROM alchemical_constitutions ac JOIN users u ON u.id = ac.user_id`,
    );
    const constMap = new Map(consts.rows.map((r) => [r.user_id, r]));
    const client = apply ? await pool.connect() : null;
    if (client) await client.query("BEGIN");
    const agentStats: AgentStats = { single: 0, two: 0, full: 0, elementShifts: [], errors: 0 };
    const humanCounts = { charts: 0, chartless: 0, constitutions: 0 };
    const constShifts: string[] = [];
    const fullAgentAgg: EsmsAggregate = { count: 0, before: emptyEsms(), after: emptyEsms() };
    const humanAgg: EsmsAggregate = { count: 0, before: emptyEsms(), after: emptyEsms() };
    try {
      for (const row of profiles.rows) {
        if (row.is_agent) await processAgentProfile(row, client, agentStats, fullAgentAgg);
        else await processHumanProfile(row, client, humanAgg, constMap, constShifts, humanCounts);
      }
      const aux = await processAuxiliaryTables(pool, client, limitSql);
      if (client) await client.query("COMMIT");
      const combined: EsmsAggregate = {
        count: fullAgentAgg.count + humanAgg.count,
        before: addEsms(fullAgentAgg.before, humanAgg.before),
        after: addEsms(fullAgentAgg.after, humanAgg.after),
      };
      const tag = apply ? "[APPLY]" : "[DRY-RUN]";
      console.log(`${tag} Target: ${TARGET_PHYSICS_VERSION} | profiles=${profiles.rowCount}`);
      console.log(`${tag} Agents: single=${agentStats.single}, two=${agentStats.two}, full=${agentStats.full}, errors=${agentStats.errors}`);
      console.log(`${tag} Humans: withChart=${humanCounts.charts}, chartless=${humanCounts.chartless}, constitutions=${humanCounts.constitutions}`);
      console.log(`${tag} Aux: companions=${aux.companions}, daily_ephemeris=${aux.ephem}, recipes.read_model=${aux.recipes}`);
      console.log([...formatEconomyTable("MACRO ESMS ECONOMY (Full-Chart Agents + Humans)", combined),
        ...formatEconomyTable("HISTORICAL FULL-CHART AGENTS", fullAgentAgg),
        ...formatEconomyTable("HUMAN NATAL CHARTS", humanAgg),
        ...formatEconomyTable("DAILY EPHEMERIS CACHE", aux.ephemAgg)].join("\n"));
      console.log(`\nDominant element shifts (${agentStats.elementShifts.length}):`, agentStats.elementShifts);
      console.log(`Constitution archetype shifts (${constShifts.length}):`, constShifts);
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      throw err;
    } finally {
      client?.release();
    }
  } finally {
    await pool.end();
  }
}

void run().catch((err) => {
  console.error("backfillEsmsV2 failed:", err);
  process.exit(1);
});
