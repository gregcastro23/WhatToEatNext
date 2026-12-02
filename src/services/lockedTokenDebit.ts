/**
 * Lock, then decide: how an ESMS balance may be decreased.
 *
 * Every balance decrease locks the payer's `token_balances` row in an EARLIER
 * statement of the same transaction, then decides. PostgreSQL fixes a
 * statement's snapshot before the statement waits for a row lock, and after the
 * wait re-reads only that row: a sufficiency check in a CTE, an idempotency
 * probe or an ownership check inside the waiting statement still sees the
 * ledger from before the other transaction committed. In a READ COMMITTED
 * transaction the next statement takes a new snapshot, so what is decided after
 * the lock includes every debit committed before it was granted.
 *
 * Inside the transaction only its own client may be used. The pool is small, and
 * some reads lock the balance row (`getBalancesSql` is an upsert).
 *
 * Lock order, shared by every path that takes more than one: advisory or offer
 * locks, then balance rows in ascending user id, then keyed ledger inserts.
 *
 * @file src/services/lockedTokenDebit.ts
 */

import {
  idempotencyProbeSql,
  lockBalancesForUpdateSql,
  userOwnsItemSql,
  type BuiltQuery,
} from "@/services/tokenEconomyQueries";
import type { QueryResultRow } from "pg";

/** Runs one statement on the transaction that is paying. */
export type TransactionStatement = (
  statement: BuiltQuery,
) => Promise<{ rows: Array<Record<string, unknown>> }>;

export interface DebitGateRequest {
  userId: string;
  /** Ledger key prefix of this payment; null for an unkeyed debit. */
  idempotencyKey: string | null;
  /** Slug of the one-time item this payment buys; null for anything else. */
  oneTimeSlug: string | null;
}

export type DebitGate =
  /** The row is locked and nothing forbids the debit. `held` is that row. */
  | { kind: "open"; held: Record<string, unknown> }
  /** No balance row, so nothing to spend. */
  | { kind: "no_balance" }
  | { kind: "already_applied" }
  | { kind: "already_owned" };

/**
 * Lock the payer's balance row, then, as later statements, refuse a payment
 * already written under this key and a one-time item already owned. Must run
 * inside the transaction that writes the debit. Database errors propagate.
 */
export async function openDebitGate(
  run: TransactionStatement,
  request: DebitGateRequest,
): Promise<DebitGate> {
  const [held] = (await run(lockBalancesForUpdateSql(request.userId))).rows;
  if (!held) return { kind: "no_balance" };
  if (request.idempotencyKey) {
    const prior = await run(idempotencyProbeSql(request.idempotencyKey));
    if (prior.rows.length > 0) return { kind: "already_applied" };
  }
  if (request.oneTimeSlug) {
    const owned = await run(userOwnsItemSql({ userId: request.userId, slug: request.oneTimeSlug }));
    if (owned.rows.length > 0) return { kind: "already_owned" };
  }
  return { kind: "open", held };
}

export type LockedDebit<Row> =
  | { kind: "paid"; row: Row }
  /** The locked balance cannot pay (or there is none). Nothing was written. */
  | { kind: "short" }
  | { kind: "already_applied" }
  | { kind: "already_owned" };

type Database = Pick<typeof import("@/lib/database"), "executeQuery" | "withTransaction">;

/**
 * One transaction: open the gate, then run the debit statement. The statement
 * writes only if the balance covers it and returns no row otherwise, which
 * under the lock means the payer really is short.
 */
export async function debitUnderLock<Row extends QueryResultRow>(
  db: Database,
  request: DebitGateRequest,
  debit: BuiltQuery,
): Promise<LockedDebit<Row>> {
  return db.withTransaction(async (client): Promise<LockedDebit<Row>> => {
    const gate = await openDebitGate(
      (statement) => db.executeQuery(statement.sql, statement.values, { client }),
      request,
    );
    if (gate.kind === "no_balance") return { kind: "short" };
    if (gate.kind !== "open") return { kind: gate.kind };
    const result = await db.executeQuery<Row>(debit.sql, debit.values, { client });
    const [row] = result.rows;
    return row ? { kind: "paid", row } : { kind: "short" };
  });
}
