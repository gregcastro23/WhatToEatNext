/**
 * What each statement of a debit path does to the locking ledger fake.
 *
 * Every handler receives `view`, the snapshot taken when its statement started
 * (committed rows plus its own transaction's writes). A statement that waits for
 * a row lock re-reads ONLY that row afterwards, so a sufficiency check made on
 * the snapshot stays stale, as it does in PostgreSQL.
 *
 * Builder statements are matched by their exact text from tokenEconomyQueries,
 * inline statements by their whole whitespace-normalised text. Anything else
 * throws, so a changed statement cannot pass unnoticed.
 */
import {
  columnFor,
  debitAllTokensSql,
  debitTokensSql,
  idempotencyProbeSql,
  lockBalancesForUpdateSql,
  shopItemForPurchaseSql,
  TOKEN_TYPES,
  transmuteSql,
  userOwnsItemSql,
  type TokenTypeName,
} from "@/services/tokenEconomyQueries";
import { pgError, type Amounts, type LedgerEntry, type Rows, type Transaction } from "./lockingLedgerStore";

export interface FakeItem {
  id: string;
  slug: string;
  oneTime: boolean;
  cost: Amounts;
}

export interface StatementContext {
  tx: Transaction;
  view: Rows;
  params: unknown[];
  items: ReadonlyMap<string, FakeItem>;
  users: ReadonlyMap<string, string>;
  lockRow: (user: string) => Promise<void>;
  latest: (user: string) => Amounts | undefined;
  write: (user: string, next: Amounts) => void;
  insertLedger: (entry: LedgerEntry) => Promise<void>;
}

export type FakeRows = Array<Record<string, unknown>>;

export interface Statement {
  kind: string;
  run: (context: StatementContext) => Promise<FakeRows> | FakeRows;
}

const AXES = ["spirit", "essence", "matter", "substance"] as const;
const round4 = (value: number): number => Math.round(value * 10_000) / 10_000;
const text = (value: unknown): string => String(value);
const keyOf = (value: unknown): string | null => (value == null ? null : String(value));

function tokenOf(value: unknown): TokenTypeName {
  const token = TOKEN_TYPES.find((candidate) => candidate === value);
  if (!token) throw new Error(`locking ledger: unknown token ${text(value)}`);
  return token;
}

export function asColumns(amounts: Amounts): Record<string, string> {
  return {
    spirit: amounts.spirit.toFixed(4),
    essence: amounts.essence.toFixed(4),
    matter: amounts.matter.toFixed(4),
    substance: amounts.substance.toFixed(4),
  };
}

function subtract(held: Amounts, want: Amounts): Amounts {
  return {
    spirit: round4(held.spirit - want.spirit),
    essence: round4(held.essence - want.essence),
    matter: round4(held.matter - want.matter),
    substance: round4(held.substance - want.substance),
  };
}

const covers = (held: Amounts, want: Amounts): boolean => AXES.every((axis) => held[axis] >= want[axis]);

const basketAt = (params: unknown[]): Amounts => ({
  spirit: Number(params[1]),
  essence: Number(params[2]),
  matter: Number(params[3]),
  substance: Number(params[4]),
});

/** SELECT … FOR UPDATE: waits for the row, then reads its latest version. */
async function lockedRead({ params, view, lockRow, latest }: StatementContext): Promise<FakeRows> {
  const user = text(params[0]);
  if (!view.balances.has(user)) return [];
  await lockRow(user);
  const row = latest(user);
  return row ? [asColumns(row)] : [];
}

async function ensureRow(context: StatementContext): Promise<FakeRows> {
  const user = text(context.params[0]);
  if (context.view.balances.has(user)) return [];
  await context.lockRow(user);
  if (!context.latest(user)) context.write(user, { spirit: 0, essence: 0, matter: 0, substance: 0 });
  return [];
}

function readRow({ params, view }: StatementContext): FakeRows {
  const row = view.balances.get(text(params[0]));
  return row ? [asColumns(row)] : [];
}

function prefixProbe({ params, view }: StatementContext): FakeRows {
  const prefix = text(params[0]).replace(/%$/, "");
  return view.ledger.some((entry) => entry.key?.startsWith(prefix)) ? [{ "?column?": 1 }] : [];
}

function exactKeyProbe({ params, view }: StatementContext): FakeRows {
  const keys = Array.isArray(params[0]) ? params[0].map(text) : [];
  const hit = view.ledger.find((entry) => entry.key !== null && keys.includes(entry.key));
  return hit ? [{ transaction_group_id: hit.group }] : [];
}

function ownership({ params, view, items }: StatementContext): FakeRows {
  const item = items.get(text(params[1]));
  const owned = view.purchases.some((p) => p.user === text(params[0]) && p.itemId === item?.id);
  return owned ? [{ "?column?": 1 }] : [];
}

function shopItem({ params, items }: StatementContext): FakeRows {
  const item = items.get(text(params[0]));
  if (!item) return [];
  const { spirit, essence, matter, substance } = asColumns(item.cost);
  return [
    {
      id: item.id,
      slug: item.slug,
      title: item.slug,
      category: "feature",
      cost_spirit: spirit,
      cost_essence: essence,
      cost_matter: matter,
      cost_substance: substance,
      is_one_time: item.oneTime,
      is_active: true,
    },
  ];
}

/** debitTokensSql: unlocked CTE check, ledger insert, then the row update. */
async function singleAxisDebit(context: StatementContext): Promise<FakeRows> {
  const { params, view } = context;
  const [user, token, amount] = [text(params[0]), tokenOf(params[1]), Number(params[2])];
  const axis = columnFor(token);
  const seen = view.balances.get(user);
  if (!seen || seen[axis] < amount) return [];
  await context.insertLedger({ user, token, amount: -amount, source: text(params[3]), key: null, group: "single" });
  await context.lockRow(user);
  const held = context.latest(user);
  if (!held) return [];
  const next = { ...held, [axis]: round4(held[axis] - amount) };
  context.write(user, next);
  return [asColumns(next)];
}

/** debitAllTokensSql: the UPDATE re-checks nothing but user_id after waiting. */
function multiAxisDebit(purchase: boolean): Statement["run"] {
  return async (context) => {
    const { params, view } = context;
    const user = text(params[0]);
    const want = basketAt(params);
    const seen = view.balances.get(user);
    if (!seen || !covers(seen, want)) return [];
    await context.lockRow(user);
    const held = context.latest(user);
    if (!held) return [];
    // spend: …, sourceType, sourceId, description, key, [group]
    // purchase: …, itemId, description, key, [group]
    const keyAt = purchase ? 7 : 8;
    const key = keyOf(params[keyAt]);
    const group = keyOf(params[keyAt + 1]) ?? crypto.randomUUID();
    const next = subtract(held, want);
    context.write(user, next);
    for (const token of TOKEN_TYPES) {
      const amount = want[columnFor(token)];
      if (amount <= 0) continue;
      const source = purchase ? "premium_purchase" : text(params[5]);
      await context.insertLedger({ user, token, amount: -amount, source, key: key && `${key}:${token}`, group });
    }
    if (purchase) context.tx.pending.purchases.push({ user, itemId: text(params[5]), group });
    return [{ ...asColumns(next), txn_group_id: group, updated_at: new Date() }];
  };
}

/** transmuteSql: user, cost, target, group, fromToken, debitDesc, toToken, creditDesc, key. */
async function transmute(context: StatementContext): Promise<FakeRows> {
  const { params, view } = context;
  const [user, cost, target, group] = [text(params[0]), Number(params[1]), Number(params[2]), text(params[3])];
  const [from, to, key] = [tokenOf(params[4]), tokenOf(params[6]), keyOf(params[8])];
  const seen = view.balances.get(user);
  if (!seen || seen[columnFor(from)] < cost) return [];
  await context.lockRow(user);
  const held = context.latest(user);
  if (!held) return [];
  const debited = { ...held, [columnFor(from)]: round4(held[columnFor(from)] - cost) };
  const next = { ...debited, [columnFor(to)]: round4(debited[columnFor(to)] + target) };
  context.write(user, next);
  const row = { user, source: "transmutation", group };
  await context.insertLedger({ ...row, token: from, amount: -cost, key: key && `${key}:${from}` });
  await context.insertLedger({ ...row, token: to, amount: target, key: key && `${key}:${to}` });
  return [asColumns(next)];
}

/** The inline UPDATE whose WHERE is re-checked on the row version it waited for. */
async function guardedUpdate(context: StatementContext): Promise<FakeRows> {
  const user = text(context.params[0]);
  if (!context.view.balances.has(user)) return [];
  await context.lockRow(user);
  const held = context.latest(user);
  const want = basketAt(context.params);
  if (!held || !covers(held, want)) return [];
  const next = subtract(held, want);
  context.write(user, next);
  return [asColumns(next)];
}

async function syncLedgerInsert({ params, insertLedger }: StatementContext): Promise<FakeRows> {
  await insertLedger({
    group: text(params[0]),
    user: text(params[1]),
    token: tokenOf(params[2]),
    amount: -Number(params[3]),
    source: "agents_operation",
    key: keyOf(params[6]),
  });
  return [];
}

async function agentLedgerInsert({ params, insertLedger }: StatementContext): Promise<FakeRows> {
  await insertLedger({
    user: text(params[0]),
    token: tokenOf(params[1]),
    amount: -Number(params[2]),
    source: text(params[3]),
    group: text(params[6]),
    key: keyOf(params[7]),
  });
  return [];
}

function userLookup({ params, users }: StatementContext): FakeRows {
  const id = users.get(text(params[0]));
  if (!id) throw pgError("XX000", "locking ledger: unregistered user email");
  return [{ id, profile_name: "Test Agent" }];
}

function builderStatements(): Array<[string, Statement]> {
  const user = "u";
  const amounts = { spirit: 1, essence: 1, matter: 1, substance: 1 };
  const debitAll = (purchase: boolean, group: string | null): [string, Statement] => [
    debitAllTokensSql({
      userId: user,
      amounts,
      description: null,
      idempotencyKey: null,
      intent: purchase ? { kind: "purchase", shopItemId: "i" } : { kind: "spend", sourceType: "s", sourceId: null },
      transactionGroupId: group,
    }).sql,
    { kind: "debitAll", run: multiAxisDebit(purchase) },
  ];
  const single = TOKEN_TYPES.map((tokenType): [string, Statement] => [
    debitTokensSql({ userId: user, tokenType, amount: 1, sourceType: "s", sourceId: null, transactionGroupId: null, description: null }).sql,
    { kind: "debitTokens", run: singleAxisDebit },
  ]);
  const legs = TOKEN_TYPES.flatMap((from) =>
    TOKEN_TYPES.filter((to) => to !== from).map((to): [string, Statement] => [
      transmuteSql({
        fromColumn: columnFor(from), toColumn: columnFor(to), userId: user, costAmount: 1, targetAmount: 1,
        transactionGroupId: "g", fromToken: from, toToken: to, debitDescription: "d", creditDescription: "c", idempotencyKey: null,
      }).sql,
      { kind: "transmute", run: transmute },
    ]),
  );
  return [
    [lockBalancesForUpdateSql(user).sql, { kind: "lock", run: lockedRead }],
    [userOwnsItemSql({ userId: user, slug: "s" }).sql, { kind: "owns", run: ownership }],
    [shopItemForPurchaseSql("s").sql, { kind: "shopItem", run: shopItem }],
    debitAll(false, null),
    debitAll(false, "g"),
    debitAll(true, null),
    debitAll(true, "g"),
    ...single,
    ...legs,
  ];
}

const normalise = (sql: string): string => sql.replace(/\s+/g, " ").trim();
const AXIS_TEXT = "SELECT spirit::text, essence::text, matter::text, substance::text FROM token_balances WHERE user_id = $1";

const INLINE: ReadonlyArray<[string, Statement]> = [
  [`${AXIS_TEXT} FOR UPDATE`, { kind: "lock", run: lockedRead }],
  [AXIS_TEXT, { kind: "balances", run: readRow }],
  ["INSERT INTO token_balances (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING", { kind: "ensure", run: ensureRow }],
  [normalise(idempotencyProbeSql("k").sql), { kind: "probe", run: prefixProbe }],
  [
    "SELECT transaction_group_id::text FROM token_transactions WHERE idempotency_key = ANY($1::text[]) LIMIT 1",
    { kind: "probe", run: exactKeyProbe },
  ],
  [
    "UPDATE token_balances SET spirit = spirit - $2::decimal, essence = essence - $3::decimal, matter = matter - $4::decimal, substance = substance - $5::decimal, updated_at = now() WHERE user_id = $1 AND spirit >= $2::decimal AND essence >= $3::decimal AND matter >= $4::decimal AND substance >= $5::decimal RETURNING spirit::text, essence::text, matter::text, substance::text",
    { kind: "guardedUpdate", run: guardedUpdate },
  ],
  [
    "INSERT INTO token_transactions (transaction_group_id, user_id, token_type, amount, source_type, source_id, description, idempotency_key) VALUES ($1, $2, $3, -$4::decimal, 'agents_operation', $5, $6, $7)",
    { kind: "ledgerInsert", run: syncLedgerInsert },
  ],
  [
    "INSERT INTO token_transactions (user_id, token_type, amount, source_type, source_id, description, transaction_group_id, idempotency_key) VALUES ($1, $2, -$3::decimal, $4, $5, $6, $7, $8)",
    { kind: "ledgerInsert", run: agentLedgerInsert },
  ],
  [
    "SELECT u.id, up.name AS profile_name FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id WHERE u.email = $1 LIMIT 1",
    { kind: "userLookup", run: userLookup },
  ],
];

const BUILDERS = new Map(builderStatements());
const INLINE_BY_TEXT = new Map(INLINE);

/** Writes that touch no token table: accepted and ignored. */
export const isTelemetry = (sql: string): boolean =>
  /^INSERT INTO (request_log_entries|system_metrics|economy_debit_refusals)\b/.test(normalise(sql));

export function statementFor(sql: string): Statement {
  const statement = BUILDERS.get(sql) ?? INLINE_BY_TEXT.get(normalise(sql));
  if (!statement) throw new Error(`locking ledger: unexpected statement ${normalise(sql).slice(0, 120)}`);
  return statement;
}
