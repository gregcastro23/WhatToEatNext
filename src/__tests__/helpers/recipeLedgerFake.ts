/**
 * An in-memory stand-in for the two tables a recipe generation touches:
 * `user_daily_limits` (one user, today) and `cosmic_generation_operations`.
 * Conflict and status rules come from the statement itself, as in PostgreSQL, so
 * a test fails when a rule is dropped from the SQL.
 *
 * @file src/__tests__/helpers/recipeLedgerFake.ts
 */

interface OperationRow {
  operation_key: string;
  user_id: string;
  status: string;
  request_fingerprint: string;
  response_payload: unknown;
  debit_tx_id: string | null;
  refund_tx_id: string | null;
  expires_at: Date;
}

export interface RecipeLedgerFake {
  /** Recipes counted today. */
  count: number;
  operations: Map<string, OperationRow>;
  executeQuery: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
  /** Stores an operation as if an earlier request had left it. */
  seed: (userId: string, key: string, row: Partial<OperationRow>) => void;
  reset: () => void;
}

const LEASE_MS = 90_000;
/** The reclaim's exact guard; any other text reclaims unconditionally, so race tests fail. */
const RECLAIM_GUARD =
  "AND (status IN ('refunded', 'failed') OR (status <> 'completed' AND expires_at <= NOW()))";

function newRow(key: string, userId: string, fingerprint: string): OperationRow {
  return {
    operation_key: key,
    user_id: userId,
    status: "claimed",
    request_fingerprint: fingerprint,
    response_payload: null,
    debit_tx_id: null,
    refund_tx_id: null,
    expires_at: new Date(Date.now() + LEASE_MS),
  };
}

function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** `UPDATE … SET …` on one stored operation; returns the rows RETURNING would. */
function update(row: OperationRow, sql: string, params: unknown[]): unknown[] {
  const expired = row.expires_at.getTime() <= Date.now();
  if (sql.includes("SET status = 'claimed'")) {
    const guarded = sql.replace(/\s+/g, " ").includes(RECLAIM_GUARD);
    const free = ["refunded", "failed"].includes(row.status) || (row.status !== "completed" && expired);
    if (guarded && !free) return [];
    row.status = "claimed";
    row.expires_at = new Date(Date.now() + LEASE_MS);
    return [{ ...row }];
  }
  if (sql.includes("SET status = 'generating'")) {
    row.status = "generating";
    row.debit_tx_id = text(params[2]) ?? row.debit_tx_id;
  } else if (sql.includes("SET status = 'completed'")) {
    row.status = "completed";
    row.response_payload = JSON.parse(String(params[3]));
  } else if (sql.includes("SET status = $3")) {
    if (sql.includes("status <> 'completed'") && row.status === "completed") return [];
    row.status = String(params[2]);
    row.refund_tx_id = text(params[3]) ?? row.refund_tx_id;
  }
  return [];
}

export function recipeLedgerFake(): RecipeLedgerFake {
  const ledger: RecipeLedgerFake = {
    count: 0,
    operations: new Map(),
    seed(userId, key, row) {
      ledger.operations.set(`${userId}|${key}`, { ...newRow(key, userId, ""), ...row });
    },
    reset() {
      ledger.count = 0;
      ledger.operations.clear();
    },
    async executeQuery(sql, params = []) {
      if (sql.includes("user_daily_limits")) {
        if (sql.includes("INSERT")) ledger.count += 1;
        return { rows: ledger.count === 0 ? [] : [{ recipes_generated: ledger.count }] };
      }
      if (sql.includes("INSERT INTO cosmic_generation_operations")) {
        const [key, userId, fingerprint] = params.map(String);
        const id = `${userId}|${key}`;
        const existing = ledger.operations.get(id);
        if (existing) return { rows: sql.includes("DO NOTHING") ? [] : [{ ...existing }] };
        const row = newRow(String(key), String(userId), String(fingerprint));
        ledger.operations.set(id, row);
        return { rows: [{ ...row }] };
      }
      const row = ledger.operations.get(`${String(params[0])}|${String(params[1])}`);
      if (!row) return { rows: [] };
      if (sql.trimStart().startsWith("SELECT")) {
        return { rows: [{ ...row, recovered_stale: row.expires_at.getTime() <= Date.now() }] };
      }
      return { rows: update(row, sql, params) };
    },
  };
  return ledger;
}
