/**
 * An in-memory stand-in for the tables a recipe generation touches:
 * `user_daily_limits` (one user, today: the count and the free recipe's hold),
 * `cosmic_generation_operations` and the
 * debit rows of `token_transactions`. Conflict, status, lease and lookup rules
 * come from the statement itself, as in PostgreSQL, so a test fails when a rule
 * is dropped from the SQL. Like PostgreSQL, it refuses U+0000 in text and
 * U+0000 or unpaired surrogates in jsonb.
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
  created_at: Date;
  updated_at: Date;
  expires_at: Date;
}

export interface RecipeLedgerFake {
  /** Recipes counted today. */
  count: number;
  /** The request holding today's free recipe, if any. */
  hold: { holder: string; until: Date } | null;
  operations: Map<string, OperationRow>;
  /** Ledger rows by idempotency key → transaction group. */
  debits: Map<string, string>;
  /** When a ledger row was written; a row without a time was written now. */
  debitTimes: Map<string, Date>;
  /** Whose ledger row it is; a row without an owner belongs to whoever asks. */
  debitOwners: Map<string, string>;
  executeQuery: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
  /** Runs the work as one transaction: a throw undoes its writes. */
  withTransaction: <T>(work: (client: object) => Promise<T>) => Promise<T>;
  /** Stores an operation as if an earlier request had left it a minute ago. */
  seed: (userId: string, key: string, row: Partial<OperationRow>) => void;
  reset: () => void;
}

const LEASE_MS = 90_000;
const QUIET_MS = 300_000;
/** The reclaim's exact guard; any other text reclaims unconditionally, so race tests fail. */
const RECLAIM_GUARD =
  "AND (status IN ('refunded', 'failed') OR (status <> 'completed' AND expires_at <= NOW()))";
const UNSTORABLE_JSON = /\\u0000|\\ud[89a-f][0-9a-f]{2}/;

function newRow(key: string, userId: string, fingerprint: string): OperationRow {
  return {
    operation_key: key,
    user_id: userId,
    status: "claimed",
    request_fingerprint: fingerprint,
    response_payload: null,
    debit_tx_id: null,
    refund_tx_id: null,
    created_at: new Date(),
    updated_at: new Date(),
    expires_at: new Date(Date.now() + LEASE_MS),
  };
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.includes("\u0000")) throw new Error('invalid byte sequence for encoding "UTF8": 0x00');
  return value;
}

function jsonb(value: unknown): unknown {
  if (typeof value !== "string") return null;
  if (UNSTORABLE_JSON.test(value)) throw new Error("unsupported Unicode escape sequence");
  return JSON.parse(value);
}

/** The debit id an UPDATE writes: kept when the statement COALESCEs it. */
function debitId(row: OperationRow, sql: string, value: unknown, position: number): string | null {
  const kept = sql.includes(`debit_tx_id = COALESCE($${position}, debit_tx_id)`);
  return text(value) ?? (kept ? row.debit_tx_id : null);
}

/** Applies a status write; returns the rows RETURNING would. */
function write(row: OperationRow, sql: string, params: unknown[]): unknown[] {
  if (sql.includes("status <> 'completed'") && row.status === "completed") return [];
  if (sql.includes("SET status = 'generating'")) {
    row.status = "generating";
    row.debit_tx_id = debitId(row, sql, params[2], 3);
    row.expires_at = new Date(Date.now() + LEASE_MS);
  } else if (sql.includes("SET status = 'refund_pending'")) {
    text(params[2]);
    row.status = "refund_pending";
    row.debit_tx_id = debitId(row, sql, params[3], 4);
    if (params[4] === true) row.expires_at = new Date(Date.now() - 1);
  } else if (sql.includes("SET status = 'completed'")) {
    row.response_payload = jsonb(params[3]);
    row.status = "completed";
  } else if (sql.includes("SET status = $3")) {
    text(params[4]);
    row.status = String(params[2]);
    row.refund_tx_id = text(params[3]) ?? row.refund_tx_id;
  }
  row.updated_at = new Date();
  return [{ operation_key: row.operation_key }];
}

/** `UPDATE … SET …` on one stored operation. */
function update(row: OperationRow, sql: string, params: unknown[]): unknown[] {
  if (!sql.includes("SET status = 'claimed'")) return write(row, sql, params);
  const guarded = sql.replace(/\s+/g, " ").includes(RECLAIM_GUARD);
  const expired = row.expires_at.getTime() <= Date.now();
  const free = ["refunded", "failed"].includes(row.status) || (row.status !== "completed" && expired);
  if (guarded && !free) return [];
  row.status = "claimed";
  row.updated_at = new Date();
  row.expires_at = new Date(Date.now() + LEASE_MS);
  return [{ ...row }];
}

/** Whether the statement's own filters select this row as stranded. */
function stranded(row: OperationRow, sql: string): boolean {
  const named = /status IN \(([^)]*)\)/.exec(sql)?.[1];
  const open = named === undefined || named.includes(`'${row.status}'`);
  const expired = !sql.includes("expires_at < NOW()") || row.expires_at.getTime() < Date.now();
  const waits = sql.includes("updated_at < NOW() - INTERVAL '5 minutes'");
  const quiet = !waits || row.debit_tx_id !== null || row.updated_at.getTime() < Date.now() - QUIET_MS;
  return open && expired && quiet;
}

/** The reconciler's claim of every stranded row. */
function claimStranded(operations: Map<string, OperationRow>, sql: string): unknown[] {
  return [...operations.values()]
    .filter((row) => stranded(row, sql))
    .map((row) => {
      const previous = row.status;
      row.status = sql.includes("THEN 'failed'") && !row.debit_tx_id ? "failed" : "refund_pending";
      row.updated_at = new Date();
      if (sql.includes("expires_at = NOW() +")) row.expires_at = new Date(Date.now() + LEASE_MS);
      const { user_id, operation_key, debit_tx_id, refund_tx_id, created_at } = row;
      return { user_id, operation_key, previous_status: previous, debit_tx_id, refund_tx_id, created_at };
    });
}

/** Takes the day's hold only as the statement's own conditions allow. */
function reserve(ledger: RecipeLedgerFake, sql: string, params: unknown[]): unknown[] {
  const holder = String(text(params[1]));
  const { hold } = ledger;
  const freeDay = !sql.includes("recipes_generated = 0") || ledger.count === 0;
  const conditions: Array<[string, boolean]> = [
    ["free_reserved_until IS NULL", hold === null],
    ["free_reserved_until <= NOW()", hold !== null && hold.until.getTime() <= Date.now()],
    ["free_reserved_by = EXCLUDED.free_reserved_by", hold?.holder === holder],
  ];
  const stated = conditions.filter(([clause]) => sql.includes(clause));
  const allowed = freeDay && (stated.length === 0 || stated.some(([, met]) => met));
  if (allowed) ledger.hold = { holder, until: new Date(Date.now() + Number(params[2]) * 1000) };
  return [{ day: "2026-11-30", recipes_generated: ledger.count, free_reserved_by: ledger.hold?.holder ?? null }];
}

/** `user_daily_limits`: the hold's reserve and release, the count and its read. */
function dailyLimit(ledger: RecipeLedgerFake, sql: string, params: unknown[]): unknown[] {
  if (sql.includes("free_reserved_until") && sql.includes("INSERT")) return reserve(ledger, sql, params);
  if (sql.trimStart().startsWith("UPDATE")) {
    const mine = !sql.includes("free_reserved_by = $3") || ledger.hold?.holder === params[2];
    if (mine) ledger.hold = null;
    return [];
  }
  if (sql.includes("INSERT")) ledger.count += 1;
  return ledger.count === 0 ? [] : [{ recipes_generated: ledger.count }];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

/** A timestamp parameter in milliseconds, or null. */
function timeOf(value: unknown): number | null {
  if (value instanceof Date) return value.getTime();
  return typeof value === "string" ? Date.parse(value) : null;
}

/** Reads of the token ledger: a debit by its key, or a group's debit legs. */
function readTokenLedger(ledger: RecipeLedgerFake, sql: string, params: unknown[]): unknown[] {
  const { debits, debitTimes } = ledger;
  if (sql.includes("GROUP BY token_type")) {
    return [...debits.values()].includes(String(params[0])) ? [{ token_type: "Spirit", amount: 2.5 }] : [];
  }
  const mine = (key: string): boolean =>
    !sql.includes("user_id = $1::uuid") || (ledger.debitOwners.get(key) ?? params[0]) === params[0];
  const since = timeOf(params[3]);
  const recent = (key: string): boolean =>
    !sql.includes("created_at >=") || (since !== null && (debitTimes.get(key)?.getTime() ?? Date.now()) >= since);
  const found = (candidate: string): boolean => debits.has(candidate) && mine(candidate);
  const key =
    strings(params[1]).find(found) ??
    strings(params[2]).find((candidate) => found(candidate) && recent(candidate));
  return key === undefined ? [] : [{ transaction_group_id: debits.get(key) }];
}

export function recipeLedgerFake(): RecipeLedgerFake {
  const ledger: RecipeLedgerFake = {
    count: 0,
    hold: null,
    operations: new Map(),
    debits: new Map(),
    debitTimes: new Map(),
    debitOwners: new Map(),
    async withTransaction(work) {
      const count = ledger.count;
      const hold = ledger.hold;
      const rows = new Map([...ledger.operations].map(([id, row]) => [id, { ...row }]));
      try {
        return await work({});
      } catch (error) {
        ledger.count = count;
        ledger.hold = hold;
        ledger.operations.clear();
        for (const [id, row] of rows) ledger.operations.set(id, row);
        throw error;
      }
    },
    seed(userId, key, row) {
      const earlier = new Date(Date.now() - 60_000);
      const base = { ...newRow(key, userId, ""), created_at: earlier, updated_at: new Date(0) };
      ledger.operations.set(`${userId}|${key}`, { ...base, ...row });
    },
    reset() {
      ledger.count = 0;
      ledger.hold = null;
      ledger.operations.clear();
      ledger.debits.clear();
      ledger.debitTimes.clear();
      ledger.debitOwners.clear();
    },
    async executeQuery(sql, params = []) {
      if (sql.includes("FOR UPDATE SKIP LOCKED")) return { rows: claimStranded(ledger.operations, sql) };
      if (sql.includes("FROM token_transactions")) return { rows: readTokenLedger(ledger, sql, params) };
      if (sql.includes("ORDER BY expires_at ASC LIMIT $1")) {
        return { rows: [...ledger.operations.values()].filter((row) => stranded(row, sql)) };
      }
      if (sql.includes("user_daily_limits")) return { rows: dailyLimit(ledger, sql, params) };
      if (sql.includes("INSERT INTO cosmic_generation_operations")) {
        const [key, userId, fingerprint] = params.map(String);
        const id = `${userId}|${key}`;
        const existing = ledger.operations.get(id);
        if (existing) return { rows: sql.includes("DO NOTHING") ? [] : [{ ...existing }] };
        const row = newRow(String(text(key)), String(userId), String(fingerprint));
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
