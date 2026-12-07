/**
 * An in-memory `user_custom_recipes`. The rules that matter (the primary key,
 * `ON CONFLICT`, the WHERE filters and the ordering) are read from each
 * statement, as PostgreSQL applies them, so a test fails when one is dropped
 * from the SQL. Statements take a turn of the event loop first, so two callers
 * interleave as two connections would. The join a recipe is read by id through
 * takes each user's email from `emails` (by default a person's address).
 *
 * @file src/__tests__/helpers/cookbookFake.ts
 */
import { randomUUID } from "node:crypto";

export interface CookbookRow {
  id: string;
  user_id: string;
  name: string;
  cuisine: string | null;
  source: string | null;
  source_recipe_id: string | null;
  payload: unknown;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

type Column = keyof CookbookRow;
type Result = { rows: unknown[] };

const COLUMNS: readonly Column[] = [
  "id",
  "user_id",
  "name",
  "cuisine",
  "source",
  "source_recipe_id",
  "payload",
  "notes",
  "created_at",
  "updated_at",
];

export interface CookbookFake {
  rows: CookbookRow[];
  /** Email by user id, for the read-by-id join. */
  emails: Map<string, string>;
  /** Every statement received, oldest first. */
  statements: string[];
  executeQuery: (sql: string, params?: unknown[]) => Promise<Result>;
  /** Stores a row as if an earlier request had left it. */
  seed: (row: Partial<CookbookRow> & { user_id: string }) => CookbookRow;
  /** Makes the next statement containing `text` fail. */
  failNext: (text: string) => void;
  /** Makes every statement containing `text` fail until the returned recovery runs. */
  failEvery: (text: string) => () => void;
  /** Holds the next statement containing `text` until the returned release runs. */
  holdNext: (text: string) => () => void;
  reset: () => void;
}

function column(name: string): Column {
  const known = COLUMNS.find((candidate) => candidate === name.trim());
  if (!known) throw new Error(`cookbook fake: unknown column ${name}`);
  return known;
}

/** The parameter a `$n` (or `$n::jsonb`) placeholder names. */
function bound(placeholder: string, params: unknown[]): unknown {
  const match = /^\$(\d+)(?:::jsonb)?$/.exec(placeholder.trim());
  if (!match) throw new Error(`cookbook fake: unsupported value ${placeholder}`);
  return params[Number(match[1]) - 1];
}

function textOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** PostgreSQL refuses U+0000 in text, and U+0000 or unpaired surrogates in jsonb. */
function refuseUnstorable(name: Column, value: unknown): void {
  if (typeof value !== "string") return;
  const refused = name === "payload" ? /\\u0000|\\ud[89a-f][0-9a-f]{2}/.test(value) : value.includes("\u0000");
  if (refused) throw new Error(`cookbook fake: unstorable value in ${name}`);
}

function assign(row: CookbookRow, name: Column, value: unknown): void {
  refuseUnstorable(name, value);
  if (name === "payload") {
    row.payload = typeof value === "string" ? JSON.parse(value) : value;
  } else if (name === "cuisine" || name === "source" || name === "source_recipe_id" || name === "notes") {
    row[name] = textOrNull(value);
  } else {
    row[name] = String(value);
  }
}

function like(value: string | null, pattern: string): boolean {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
  return value !== null && new RegExp(`^${escaped}$`).test(value);
}

/** One `AND`ed condition of a WHERE clause. */
function matches(row: CookbookRow, condition: string, params: unknown[]): boolean {
  const coalesce = /^COALESCE\(source, ''\) = COALESCE\((\$\d+), ''\)$/.exec(condition);
  if (coalesce?.[1]) return (row.source ?? "") === (textOrNull(bound(coalesce[1], params)) ?? "");
  // `column = $n || other::text`: a prefix, then the same row's `other`. A NULL part matches nothing.
  const [, target, prefix, other] = /^(\w+) = (\$\d+) \|\| (\w+)::text$/.exec(condition) ?? [];
  if (target && prefix && other) {
    const head = textOrNull(bound(prefix, params));
    const tail = textOrNull(row[column(other)]);
    return head !== null && tail !== null && row[column(target)] === `${head}${tail}`;
  }
  const comparison = /^(\w+) (=|LIKE) (\$\d+)$/.exec(condition);
  const [, name, operator, placeholder] = comparison ?? [];
  if (!name || !operator || !placeholder) throw new Error(`cookbook fake: unsupported condition ${condition}`);
  const actual = row[column(name)];
  const expected = bound(placeholder, params);
  return operator === "=" ? actual === expected : like(textOrNull(actual), String(expected));
}

function where(rows: CookbookRow[], sql: string, params: unknown[]): CookbookRow[] {
  const clause = / WHERE (.*?)(?: ORDER BY | LIMIT | RETURNING |$)/.exec(sql)?.[1];
  if (!clause) return rows;
  const conditions = clause.split(" AND ").map((condition) => condition.trim());
  return rows.filter((row) => conditions.every((condition) => matches(row, condition, params)));
}

/** The read of one recipe by id, joined to its owner's account. */
function readById(rows: CookbookRow[], emails: Map<string, string>, sql: string, params: unknown[]): unknown[] {
  const [id, viewer, pattern, exempt] = params;
  const row = rows.find((candidate) => candidate.id === id);
  if (!row) return [];
  const owner = row.user_id === viewer;
  const email = (emails.get(row.user_id) ?? `${row.user_id}@example.com`).toLowerCase();
  const exempted = sql.includes("lower(u.email) <> $4") && email === exempt;
  const agent = sql.includes("lower(u.email) LIKE $3") && like(email, String(pattern)) && !exempted;
  if (sql.includes("r.user_id::text = $2 OR") && !owner && !agent) return [];
  const { name, cuisine, payload, notes } = row;
  return [{ id: row.id, name, cuisine, payload, notes, is_owner: owner }];
}

/** The columns a SELECT lists, including `payload->>'description' AS description`. */
function project(row: CookbookRow, sql: string): Record<string, unknown> {
  const list = /^SELECT (.*?) FROM /.exec(sql)?.[1] ?? "";
  return Object.fromEntries(
    list.split(",").map((item) => {
      const json = /^payload->>'(\w+)' AS (\w+)$/.exec(item.trim());
      if (!json?.[1] || !json[2]) return [column(item), row[column(item)]];
      const { payload } = row;
      const value: unknown =
        typeof payload === "object" && payload !== null ? Reflect.get(payload, json[1]) : undefined;
      return [json[2], textOrNull(value)];
    }),
  );
}

export function cookbookFake(): CookbookFake {
  let sequence = 0;
  let failing: string | null = null;
  let failingEvery: string | null = null;
  let holding: { text: string; released: Promise<void> } | null = null;

  function blank(userId: string): CookbookRow {
    sequence += 1;
    const at = new Date(Date.UTC(2026, 10, 28, 12, 0, sequence)).toISOString();
    return {
      id: randomUUID(),
      user_id: userId,
      name: "",
      cuisine: null,
      source: null,
      source_recipe_id: null,
      payload: null,
      notes: null,
      created_at: at,
      updated_at: at,
    };
  }

  function insert(sql: string, params: unknown[]): Result {
    const match = /^INSERT INTO user_custom_recipes ?\(([^)]*)\) VALUES \(([^)]*)\)/.exec(sql);
    const [, names, values] = match ?? [];
    if (!names || !values) throw new Error(`cookbook fake: unsupported insert ${sql}`);
    const placeholders = values.split(",");
    const row = blank("");
    names.split(",").forEach((name, index) => assign(row, column(name), bound(placeholders[index] ?? "", params)));
    if (fake.rows.some((existing) => existing.id === row.id)) {
      if (sql.includes("ON CONFLICT (id) DO NOTHING")) return { rows: [] };
      throw new Error('duplicate key value violates unique constraint "user_custom_recipes_pkey"');
    }
    fake.rows.push(row);
    return { rows: sql.includes(" RETURNING ") ? [{ ...row }] : [] };
  }

  function update(sql: string, params: unknown[]): Result {
    const changes = / SET (.*?) WHERE /.exec(sql)?.[1]?.split(",") ?? [];
    const found = where(fake.rows, sql, params);
    for (const row of found) {
      for (const change of changes) {
        const [name, value] = change.split("=").map((part) => part.trim());
        if (name && value && value !== "CURRENT_TIMESTAMP") assign(row, column(name), bound(value, params));
      }
    }
    return { rows: found.map((row) => ({ ...row })) };
  }

  function select(sql: string, params: unknown[]): Result {
    let found = where(fake.rows, sql, params);
    const order = / ORDER BY created_at (ASC|DESC)/.exec(sql)?.[1];
    if (order) {
      const direction = order === "ASC" ? 1 : -1;
      found = [...found].sort((a, b) => direction * a.created_at.localeCompare(b.created_at));
    }
    if (sql.includes(" LIMIT 1")) found = found.slice(0, 1);
    return { rows: found.map((row) => project(row, sql)) };
  }

  const fake: CookbookFake = {
    rows: [],
    emails: new Map(),
    statements: [],
    async executeQuery(statement, params = []) {
      await Promise.resolve();
      const sql = statement.replace(/\s+/g, " ").trim();
      fake.statements.push(sql);
      if (holding !== null && sql.includes(holding.text)) {
        const { released } = holding;
        holding = null;
        await released;
      }
      if (failing !== null && sql.includes(failing)) {
        failing = null;
        throw new Error("cookbook fake: query timeout");
      }
      if (failingEvery !== null && sql.includes(failingEvery)) throw new Error("cookbook fake: query timeout");
      if (sql.startsWith("INSERT")) return insert(sql, params);
      if (sql.startsWith("UPDATE")) return update(sql, params);
      if (sql.includes("JOIN users u ON u.id = r.user_id")) {
        return { rows: readById(fake.rows, fake.emails, sql, params) };
      }
      if (sql.startsWith("SELECT")) return select(sql, params);
      throw new Error(`cookbook fake: unsupported statement ${sql}`);
    },
    seed(row) {
      const stored = { ...blank(row.user_id), ...row };
      fake.rows.push(stored);
      return stored;
    },
    failNext(text) {
      failing = text;
    },
    failEvery(text) {
      failingEvery = text;
      return () => {
        failingEvery = null;
      };
    },
    holdNext(text) {
      let release = (): void => undefined;
      const released = new Promise<void>((resolve) => {
        release = () => resolve();
      });
      holding = { text, released };
      return () => release();
    },
    reset() {
      fake.rows.length = 0;
      fake.emails.clear();
      fake.statements.length = 0;
      failing = null;
      failingEvery = null;
      holding = null;
      sequence = 0;
    },
  };
  return fake;
}
