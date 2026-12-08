/**
 * Database side of the §18g Moon Agent merge: reads the facts a plan is built
 * from, carries a plan out, and undoes it. Every function here expects the
 * caller to have opened the transaction, so a merge or an undo is all or nothing.
 */
import {
  DUPLICATE_EMAIL_PATTERN,
  duplicateDegree,
  twinEmail,
  type AccountFacts,
  type DuplicateFacts,
  type MergePlan,
  type MergeStep,
  type SubscriptionFacts,
} from "./moonAgentMerge";
import type { ClientBase } from "pg";

interface AccountRow {
  id: string;
  email: string;
  name: string | null;
  is_agent: boolean;
  is_active: boolean;
  role: string;
  has_login: boolean;
  has_wallet: boolean;
}

const ACCOUNT_SQL = `
  SELECT u.id, u.email, p.name, u.is_agent, u.is_active, u.role::text AS role,
         (u.last_login_at IS NOT NULL OR u.login_count > 0) AS has_login,
         (u.privy_did IS NOT NULL OR u.wallet_address IS NOT NULL) AS has_wallet
    FROM public.users u
    LEFT JOIN public.user_profiles p ON p.user_id = u.id`;

function accountFacts(row: AccountRow): AccountFacts {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    isAgent: row.is_agent,
    isActive: row.is_active,
    role: row.role,
    hasLogin: row.has_login,
    hasWallet: row.has_wallet,
  };
}

/** For each account, how many rows point at it through every foreign key into `users`. */
async function readReferences(
  db: ClientBase,
  ids: readonly string[],
): Promise<Map<string, Record<string, number>>> {
  const keys = await db.query<{ relation: string; label: string; condition: string }>(
    `SELECT format('%I.%I', n.nspname, t.relname) AS relation,
            quote_literal(
              CASE WHEN n.nspname = 'public' THEN '' ELSE n.nspname || '.' END
                || t.relname || '.' || string_agg(a.attname::text, '+' ORDER BY k.ord)) AS label,
            string_agg(format('t.%I = u.%I', a.attname, r.attname), ' AND ' ORDER BY k.ord) AS condition
       FROM pg_constraint c
       JOIN pg_class t ON t.oid = c.conrelid
       JOIN pg_namespace n ON n.oid = t.relnamespace
       CROSS JOIN LATERAL unnest(c.conkey, c.confkey) WITH ORDINALITY AS k(att, ref, ord)
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.att
       JOIN pg_attribute r ON r.attrelid = c.confrelid AND r.attnum = k.ref
      WHERE c.contype = 'f' AND c.confrelid = 'public.users'::regclass AND c.conparentid = 0
      GROUP BY c.oid, n.nspname, t.relname`,
  );
  const references = new Map<string, Record<string, number>>(ids.map((id) => [id, {}]));
  // One statement for every key: dozens of round trips would lengthen the locks.
  const sweep = keys.rows
    .map(
      (key) => `SELECT ${key.label} AS reference, u.id AS account_id, count(*)::int AS rows
                  FROM ${key.relation} t
                  JOIN public.users u ON ${key.condition}
                 WHERE u.id = ANY($1::uuid[])
                 GROUP BY u.id`,
    )
    .join(" UNION ALL ");
  const counts = await db.query<{ reference: string; account_id: string; rows: number }>(sweep, [ids]);
  for (const { reference, account_id: id, rows } of counts.rows) {
    const own = references.get(id);
    if (own) own[reference] = Math.max(rows, own[reference] ?? 0);
  }
  return references;
}

function groupBy<Row>(rows: readonly Row[], key: (row: Row) => string): Map<string, Row[]> {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group) group.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}

export async function readDuplicates(db: ClientBase): Promise<DuplicateFacts[]> {
  const duplicates = await db.query<AccountRow>(
    `${ACCOUNT_SQL} WHERE u.email ~ $1 ORDER BY u.email`,
    [DUPLICATE_EMAIL_PATTERN],
  );
  const found = duplicates.rows.map((row) => {
    const degree = duplicateDegree(row.email);
    if (degree === null) throw new Error(`not a Moon Agent address: ${row.email}`);
    return { row, degree };
  });
  const twinRows = await db.query<AccountRow>(`${ACCOUNT_SQL} WHERE u.email = ANY($1::text[])`, [
    found.map(({ degree }) => twinEmail(degree)),
  ]);
  const twins = new Map(twinRows.rows.map((row) => [row.email, accountFacts(row)]));
  const ids = found.map(({ row }) => row.id);

  const references = await readReferences(db, ids);
  const events = await db.query<{ id: string; actor_id: string }>(
    "SELECT id, actor_id FROM public.feed_events WHERE actor_id = ANY($1::uuid[])",
    [ids],
  );
  const publications = await db.query<{ id: string; actor_id: string; status: string }>(
    "SELECT id, actor_id, status FROM public.agent_publications WHERE actor_id = ANY($1::uuid[])",
    [ids],
  );
  const subscriptionRows = await db.query<{
    id: string;
    user_id: string;
    tier: string;
    status: string;
    has_stripe: boolean;
    cancel_at_period_end: boolean;
    current_period_end: Date | null;
  }>(
    `SELECT id, user_id, tier::text AS tier, status::text AS status,
            cancel_at_period_end, current_period_end,
            (stripe_customer_id IS NOT NULL OR stripe_subscription_id IS NOT NULL) AS has_stripe
       FROM public.user_subscriptions WHERE user_id = ANY($1::uuid[])`,
    [[...ids, ...twinRows.rows.map((row) => row.id)]],
  );
  const subscriptions = new Map<string, SubscriptionFacts>(
    subscriptionRows.rows.map((row) => [
      row.user_id,
      {
        id: row.id,
        tier: row.tier,
        status: row.status,
        hasStripe: row.has_stripe,
        cancelAtPeriodEnd: row.cancel_at_period_end,
        currentPeriodEnd: row.current_period_end?.toISOString() ?? null,
      },
    ]),
  );
  const eventsByActor = groupBy(events.rows, (row) => row.actor_id);
  const publicationsByActor = groupBy(publications.rows, (row) => row.actor_id);

  return found.map(({ row, degree }) => {
    const twin = twins.get(twinEmail(degree)) ?? null;
    return {
      ...accountFacts(row),
      degree,
      twin,
      references: references.get(row.id) ?? {},
      feedEventIds: (eventsByActor.get(row.id) ?? []).map((event) => event.id),
      publications: (publicationsByActor.get(row.id) ?? []).map(({ id, status }) => ({ id, status })),
      subscription: subscriptions.get(row.id) ?? null,
      twinSubscription: twin ? (subscriptions.get(twin.id) ?? null) : null,
    };
  });
}

/**
 * Hold everything a plan is judged on for the rest of the transaction, so that
 * what is read is what gets changed. A write already in progress is waited for.
 * Holding the duplicates' accounts also stops new rows from attaching to them.
 * The twins are only held against change: they can still be posted to.
 */
export async function lockMergeRows(db: ClientBase): Promise<void> {
  const { rows } = await db.query<{ id: string; email: string }>(
    "SELECT id, email FROM public.users WHERE email ~ $1 ORDER BY id FOR UPDATE",
    [DUPLICATE_EMAIL_PATTERN],
  );
  const ids = rows.map((row) => row.id);
  const twins = rows.flatMap((row) => {
    const degree = duplicateDegree(row.email);
    return degree === null ? [] : [twinEmail(degree)];
  });
  const heldTwins = await db.query<{ id: string }>(
    "SELECT id FROM public.users WHERE email = ANY($1::text[]) ORDER BY id FOR SHARE",
    [twins],
  );
  await db.query(
    "SELECT id FROM public.user_profiles WHERE user_id = ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [ids],
  );
  await db.query(
    "SELECT id FROM public.user_profiles WHERE user_id = ANY($1::uuid[]) ORDER BY id FOR SHARE",
    [heldTwins.rows.map((row) => row.id)],
  );
  await db.query(
    `SELECT s.id FROM public.user_subscriptions s
       JOIN public.users u ON u.id = s.user_id
      WHERE u.id = ANY($1::uuid[]) OR u.email = ANY($2::text[])
      ORDER BY s.id
        FOR UPDATE OF s`,
    [ids, twins],
  );
  await db.query(
    "SELECT id FROM public.agent_publications WHERE actor_id = ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [ids],
  );
}

export function snapshotTableName(now: Date): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "_");
  return `moon_agent_merge_${stamp}`;
}

export function isSnapshotTableName(name: string): boolean {
  return /^moon_agent_merge_\d{8}_\d{6}$/.test(name);
}

/** Table names cannot be query parameters, so only the exact generated shape is accepted. */
function qualifiedSnapshot(name: string): string {
  if (!isSnapshotTableName(name)) throw new Error(`not an undo table name: ${name}`);
  return `public.${name}`;
}

function expectRows(what: string, actual: number | null, expected: number): void {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${expected} rows, found ${actual ?? 0}`);
  }
}

type MovedTable = "feed_events" | "agent_publications" | "user_subscriptions";
type RemovedTable = "users" | "user_profiles" | "user_subscriptions";

interface Move {
  id: string;
  from: string;
  to: string;
}

/** A table's columns and types, in order: what a recorded row can be read back into. */
function shapeOf(table: string): string {
  return `(SELECT string_agg(format('%I %s', a.attname, format_type(a.atttypid, a.atttypmod)), ', ' ORDER BY a.attnum)
             FROM pg_attribute a
            WHERE a.attrelid = to_regclass(${table}) AND a.attnum > 0 AND NOT a.attisdropped)`;
}

/*
 * Each change and its record are one statement, so the record is of the very row
 * that was changed. `row_text` is the row in PostgreSQL's own text form, which
 * reads back exactly; JSON cannot tell a stored JSON null from a SQL NULL.
 */

async function moveRows(
  db: ClientBase,
  snapshot: string,
  table: MovedTable,
  column: "actor_id" | "user_id",
  moves: readonly Move[],
): Promise<void> {
  // The app rewrites subscriptions in place, so an undo must know what one held.
  const whole = table === "user_subscriptions";
  const moved = await db.query(
    `WITH moved AS (
       UPDATE public.${table} t SET ${column} = m.target
         FROM unnest($1::uuid[], $2::uuid[], $3::uuid[]) AS m(id, source, target)
        WHERE t.id = m.id AND t.${column} = m.source
       RETURNING t.id, m.source, m.target, ${whole ? "t::text" : "NULL::text"} AS row_text
     )
     INSERT INTO ${snapshot} (table_name, row_id, change, merged_into, before, row_text, shape)
     SELECT '${table}', id, 'moved', target, jsonb_build_object('${column}', source), row_text,
            ${whole ? shapeOf(`'public.${table}'`) : "NULL"}
       FROM moved`,
    [moves.map((m) => m.id), moves.map((m) => m.from), moves.map((m) => m.to)],
  );
  expectRows(`${table} to move`, moved.rowCount, moves.length);
}

async function removeRows(
  db: ClientBase,
  snapshot: string,
  table: RemovedTable,
  condition: string,
  values: unknown[],
  expected: number,
): Promise<void> {
  const removed = await db.query(
    `WITH removed AS (
       DELETE FROM public.${table} t WHERE ${condition} RETURNING t.*
     )
     INSERT INTO ${snapshot} (table_name, row_id, change, before, row_text, shape)
     SELECT '${table}', removed.id, 'removed', to_jsonb(removed), removed::text,
            ${shapeOf(`'public.${table}'`)}
       FROM removed`,
    values,
  );
  expectRows(`${table} to remove`, removed.rowCount, expected);
}

/** Deleting an account cascades, so nothing but its own profile may still point at it. */
async function assertOnlyProfilesRemain(db: ClientBase, ids: readonly string[]): Promise<void> {
  const left = new Set<string>();
  for (const references of (await readReferences(db, ids)).values()) {
    for (const reference of Object.keys(references)) {
      if (reference !== "user_profiles.user_id") left.add(reference);
    }
  }
  if (left.size > 0) {
    throw new Error(`rows still point at accounts about to be removed: ${[...left].join(", ")}`);
  }
}

export async function applyMerge(
  db: ClientBase,
  { merge }: MergePlan,
  snapshotTable: string,
): Promise<void> {
  const snapshot = qualifiedSnapshot(snapshotTable);
  await db.query(
    `CREATE TABLE ${snapshot} (
       table_name text NOT NULL,
       row_id uuid NOT NULL,
       change text NOT NULL CHECK (change IN ('moved', 'removed')),
       merged_into uuid,
       before jsonb NOT NULL,
       row_text text,
       shape text,
       PRIMARY KEY (table_name, row_id)
     )`,
  );
  await db.query(
    `COMMENT ON TABLE ${snapshot} IS 'Undo record written by scripts/mergeMoonAgents.ts'`,
  );

  const moves = (ids: (step: MergeStep) => string[]): Move[] =>
    merge.flatMap((step) =>
      ids(step).map((id) => ({ id, from: step.duplicateId, to: step.twinId })),
    );
  const subscriptionIds = (action: "move" | "remove") => (step: MergeStep) =>
    step.subscription.action === action && step.subscription.id !== null
      ? [step.subscription.id]
      : [];
  await moveRows(db, snapshot, "feed_events", "actor_id", moves((step) => step.feedEventIds));
  await moveRows(db, snapshot, "agent_publications", "actor_id", moves((step) => step.publicationIds));
  await moveRows(db, snapshot, "user_subscriptions", "user_id", moves(subscriptionIds("move")));

  const duplicateIds = merge.map((step) => step.duplicateId);
  const removedSubscriptions = merge.flatMap(subscriptionIds("remove"));
  await removeRows(
    db,
    snapshot,
    "user_subscriptions",
    "t.id = ANY($1::uuid[]) AND t.user_id = ANY($2::uuid[])",
    [removedSubscriptions, duplicateIds],
    removedSubscriptions.length,
  );
  await assertOnlyProfilesRemain(db, duplicateIds);
  await removeRows(
    db,
    snapshot,
    "user_profiles",
    "t.user_id = ANY($1::uuid[])",
    [duplicateIds],
    merge.reduce((sum, step) => sum + step.profiles, 0),
  );
  await removeRows(db, snapshot, "users", "t.id = ANY($1::uuid[])", [duplicateIds], merge.length);
}

export interface UndoPlan {
  snapshotTable: string;
  /** Removed rows to insert again, by table. */
  reinsert: Record<RemovedTable, string[]>;
  /** Moved rows to give back, by table. */
  moveBack: Record<MovedTable, string[]>;
  /** Moved rows that were pruned or moved again since the merge. */
  leftAlone: string[];
}

const USED_NOTE = "Used: this merge has been undone.";

/** Reasons an undo table cannot be applied at all. */
async function assertCanUndo(db: ClientBase, snapshot: string): Promise<void> {
  const table = await db.query<{ present: boolean; note: string | null }>(
    `SELECT to_regclass($1) IS NOT NULL AS present,
            obj_description(to_regclass($1), 'pg_class') AS note`,
    [snapshot],
  );
  if (!table.rows[0]?.present) throw new Error(`there is no undo table ${snapshot}`);
  if (table.rows[0].note === USED_NOTE) {
    throw new Error(`${snapshot} has already been used to undo a merge`);
  }
  const returned = await db.query<{ email: string }>(
    `SELECT DISTINCT u.email
       FROM ${snapshot} s
       JOIN public.users u ON u.id = s.row_id OR u.email = s.before->>'email'
      WHERE s.table_name = 'users'
      ORDER BY u.email`,
  );
  if (returned.rows.length > 0) {
    const examples = returned.rows.slice(0, 5).map((row) => row.email);
    throw new Error(
      `${returned.rows.length} removed account(s) exist again, such as ${examples.join(", ")}; ` +
        "nothing can be undone over them. To fold them in, run the merge again, then undo " +
        "this one. An account the merge skips (its dry run says why) has to be reviewed and " +
        "removed by hand first",
    );
  }
  const reshaped = await db.query<{ table_name: string }>(
    `SELECT DISTINCT s.table_name FROM ${snapshot} s
      WHERE s.row_text IS NOT NULL
        AND s.shape IS DISTINCT FROM ${shapeOf("'public.' || s.table_name")}
      ORDER BY s.table_name`,
  );
  if (reshaped.rows.length > 0) {
    const names = reshaped.rows.map((row) => row.table_name).join(", ");
    throw new Error(
      `changed shape since the merge: ${names}. The recorded rows are in ${snapshot} ` +
        "(column before) and have to be restored by hand",
    );
  }
}

export async function planUndo(db: ClientBase, snapshotTable: string): Promise<UndoPlan> {
  const snapshot = qualifiedSnapshot(snapshotTable);
  await assertCanUndo(db, snapshot);
  const rows = await db.query<{ table_name: string; row_id: string; change: string; unchanged: boolean }>(
    `SELECT s.table_name, s.row_id, s.change,
            CASE
              WHEN s.change = 'removed' THEN true
              WHEN s.table_name = 'feed_events' THEN EXISTS (
                SELECT 1 FROM public.feed_events t WHERE t.id = s.row_id AND t.actor_id = s.merged_into)
              WHEN s.table_name = 'agent_publications' THEN EXISTS (
                SELECT 1 FROM public.agent_publications t WHERE t.id = s.row_id AND t.actor_id = s.merged_into)
              ELSE EXISTS (
                SELECT 1 FROM public.user_subscriptions t
                 WHERE t.id = s.row_id AND t = s.row_text::public.user_subscriptions)
            END AS unchanged
       FROM ${snapshot} s
      ORDER BY s.table_name, s.row_id`,
  );
  const ids = (table: string, change: "moved" | "removed") =>
    rows.rows
      .filter((row) => row.table_name === table && row.change === change && row.unchanged)
      .map((row) => row.row_id);
  return {
    snapshotTable,
    reinsert: {
      users: ids("users", "removed"),
      user_profiles: ids("user_profiles", "removed"),
      user_subscriptions: ids("user_subscriptions", "removed"),
    },
    moveBack: {
      feed_events: ids("feed_events", "moved"),
      agent_publications: ids("agent_publications", "moved"),
      user_subscriptions: ids("user_subscriptions", "moved"),
    },
    leftAlone: rows.rows
      .filter((row) => !row.unchanged)
      .map((row) => `${row.table_name} ${row.row_id}`),
  };
}

export async function applyUndo(db: ClientBase, plan: UndoPlan): Promise<void> {
  const snapshot = qualifiedSnapshot(plan.snapshotTable);
  // Accounts come back first: every other row points at one.
  const reinsertOrder: RemovedTable[] = ["users", "user_profiles", "user_subscriptions"];
  for (const table of reinsertOrder) {
    const ids = plan.reinsert[table];
    const inserted = await db.query(
      `INSERT INTO public.${table}
       SELECT (recorded.r).*
         FROM (SELECT s.row_text::public.${table} AS r FROM ${snapshot} s
                WHERE s.table_name = '${table}' AND s.change = 'removed'
                  AND s.row_id = ANY($1::uuid[])) AS recorded`,
      [ids],
    );
    expectRows(`${table} to restore`, inserted.rowCount, ids.length);
  }
  const moved: Array<[MovedTable, "actor_id" | "user_id"]> = [
    ["user_subscriptions", "user_id"],
    ["feed_events", "actor_id"],
    ["agent_publications", "actor_id"],
  ];
  for (const [table, column] of moved) {
    const ids = plan.moveBack[table];
    const stillAsRecorded =
      table === "user_subscriptions"
        ? "t = s.row_text::public.user_subscriptions"
        : `t.${column} = s.merged_into`;
    const returned = await db.query(
      `UPDATE public.${table} t SET ${column} = (s.before->>'${column}')::uuid
         FROM ${snapshot} s
        WHERE s.table_name = '${table}' AND s.change = 'moved' AND s.row_id = ANY($1::uuid[])
          AND t.id = s.row_id AND ${stillAsRecorded}`,
      [ids],
    );
    expectRows(`${table} to move back`, returned.rowCount, ids.length);
  }
  await db.query(`COMMENT ON TABLE ${snapshot} IS '${USED_NOTE}'`);
}
