/**
 * A transactional ledger standing in for `@/lib/database` in the debit locking
 * tests. It answers the debit paths' statements with PostgreSQL READ COMMITTED
 * behaviour (see lockingLedgerStore.ts and lockingLedgerStatements.ts), lets a
 * test hold a balance row so that two requests must contend for it, and records
 * which statements each transaction ran and in what order.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { setTimeout as sleep } from "node:timers/promises";
import { columnFor, TOKEN_TYPES } from "@/services/tokenEconomyQueries";
import {
  emptyRows,
  LockTable,
  pgError,
  Transaction,
  type Amounts,
  type LedgerEntry,
  type PurchaseEntry,
  type Rows,
} from "./lockingLedgerStore";
import {
  isTelemetry,
  statementFor,
  type FakeItem,
  type FakeRows,
  type StatementContext,
} from "./lockingLedgerStatements";

export interface FakeResult {
  rows: FakeRows;
  rowCount: number;
}

export interface FakeClient {
  query: (sql: string, params?: unknown[]) => Promise<FakeResult>;
}

const answer = (rows: FakeRows): FakeResult => ({ rows, rowCount: rows.length });
const round4 = (value: number): number => Math.round(value * 10_000) / 10_000;

export class LockingLedger {
  private committed: Rows = emptyRows();
  private locks = new LockTable();
  private services: Transaction[] = [];
  private autocommitted: string[] = [];
  private failures: Array<{ kind: string; code: string }> = [];
  private readonly clients = new WeakMap<object, Transaction>();
  private readonly insideTransaction = new AsyncLocalStorage<boolean>();
  private readonly items = new Map<string, FakeItem>();
  private readonly users = new Map<string, string>();
  /** Statements that used the pool while a transaction callback was running. */
  violations: string[] = [];

  reset(): void {
    this.committed = emptyRows();
    this.locks = new LockTable();
    this.services = [];
    this.autocommitted = [];
    this.failures = [];
    this.violations = [];
    this.items.clear();
    this.users.clear();
  }

  addItem(item: FakeItem): void {
    this.items.set(item.slug, item);
  }

  addUser(email: string, id: string): void {
    this.users.set(email, id);
  }

  /** A balance row plus the ledger rows that account for it. */
  fund(user: string, amounts: Amounts): void {
    this.committed.balances.set(user, { ...amounts });
    for (const token of TOKEN_TYPES) {
      const amount = amounts[columnFor(token)];
      if (amount > 0) this.committed.ledger.push({ user, token, amount, source: "seed", key: null, group: "seed" });
    }
  }

  balances(user: string): Amounts | undefined {
    const row = this.committed.balances.get(user);
    return row ? { ...row } : undefined;
  }

  /** Committed ledger rows written by the paths under test. */
  written(user: string): LedgerEntry[] {
    return this.committed.ledger.filter((entry) => entry.user === user && entry.source !== "seed");
  }

  purchases(user: string): PurchaseEntry[] {
    return this.committed.purchases.filter((purchase) => purchase.user === user);
  }

  /** Why the user's balances are unsound: negative, or not the ledger sum. */
  problems(user: string): string[] {
    const row = this.committed.balances.get(user) ?? { spirit: 0, essence: 0, matter: 0, substance: 0 };
    return TOKEN_TYPES.flatMap((token) => {
      const held = row[columnFor(token)];
      const summed = round4(
        this.committed.ledger
          .filter((entry) => entry.user === user && entry.token === token)
          .reduce((sum, entry) => sum + entry.amount, 0),
      );
      return [
        ...(held < 0 ? [`${token} is negative: ${held}`] : []),
        ...(held !== summed ? [`${token} balance ${held} differs from ledger ${summed}`] : []),
      ];
    });
  }

  /** The next statement of this kind fails with this SQLSTATE. */
  failNext(kind: string, code: string): void {
    this.failures.push({ kind, code });
  }

  /** Statement kinds of every service transaction, in the order they began. */
  transcript(): string[][] {
    return this.services.map((tx) => [...tx.kinds]);
  }

  /** Statement kinds that committed on their own, outside any transaction. */
  autocommit(): string[] {
    return [...this.autocommitted];
  }

  /** Balance rows locked right now by the code under test. */
  rowLocksHeld(): number {
    return this.locks.serviceRowLocks();
  }

  /** Lock the user's row as another session would; call the result to commit. */
  async holdRow(user: string): Promise<() => void> {
    const control = new Transaction("control");
    await this.locks.acquire(control, `row:${user}`);
    return () => this.locks.release(control);
  }

  async untilBlocked(count: number): Promise<void> {
    const deadline = Date.now() + 5_000;
    while (this.locks.waiting() < count) {
      if (Date.now() > deadline) {
        throw new Error(`locking ledger: ${this.locks.waiting()} of ${count} transactions are blocked`);
      }
      await sleep(2);
    }
  }

  /**
   * Start two requests, one after the other, while another session holds the
   * user's balance row; commit that session once both are waiting for a lock.
   */
  async contend<A, B>(user: string, first: () => Promise<A>, second: () => Promise<B>): Promise<[A, B]> {
    const release = await this.holdRow(user);
    try {
      const a = first();
      await this.untilBlocked(1);
      const b = second();
      await this.untilBlocked(2);
      release();
      return await Promise.all([a, b]);
    } finally {
      release();
    }
  }

  async executeQuery(sql: string, params: unknown[] = [], options: { client?: unknown } = {}): Promise<FakeResult> {
    const { client } = options;
    if (client !== undefined) {
      const tx = typeof client === "object" && client !== null ? this.clients.get(client) : undefined;
      if (!tx) throw new Error("locking ledger: statement sent to an unknown client");
      return this.execute(tx, sql, params);
    }
    if (this.insideTransaction.getStore() && !isTelemetry(sql)) {
      this.violations.push(`pool statement inside a transaction: ${sql.replace(/\s+/g, " ").slice(0, 80)}`);
    }
    const tx = new Transaction("autocommit");
    try {
      const result = await this.execute(tx, sql, params);
      this.commit(tx);
      return result;
    } catch (error) {
      this.locks.release(tx);
      throw error;
    }
  }

  async withTransaction<T>(operation: (client: FakeClient) => Promise<T>): Promise<T> {
    const client: FakeClient = {
      query: (sql, params = []) => this.executeQuery(sql, params, { client }),
    };
    return this.transactionOn(client, () => operation(client));
  }

  /** One transaction on a client the test supplies, as a caller's own would be. */
  async transactionOn<T>(client: object, operation: () => Promise<T>): Promise<T> {
    const tx = new Transaction("service");
    this.services.push(tx);
    this.clients.set(client, tx);
    try {
      const result = await this.insideTransaction.run(true, operation);
      this.commit(tx);
      return result;
    } catch (error) {
      this.locks.release(tx);
      throw error;
    }
  }

  private commit(tx: Transaction): void {
    if (!tx.aborted) {
      for (const [user, row] of tx.pending.balances) this.committed.balances.set(user, row);
      this.committed.ledger.push(...tx.pending.ledger);
      this.committed.purchases.push(...tx.pending.purchases);
    }
    this.locks.release(tx);
  }

  private async execute(tx: Transaction, sql: string, params: unknown[]): Promise<FakeResult> {
    if (isTelemetry(sql)) return answer([]);
    const statement = statementFor(sql);
    if (tx.aborted) throw pgError("25P02", "current transaction is aborted");
    tx.kinds.push(statement.kind);
    if (tx.role === "autocommit") this.autocommitted.push(statement.kind);
    // The snapshot is fixed now, before the statement can wait for anything.
    const context = this.contextFor(tx, params);
    try {
      await Promise.resolve();
      this.injectFailure(statement.kind);
      return answer(await statement.run(context));
    } catch (error) {
      tx.aborted = true;
      throw error;
    }
  }

  private injectFailure(kind: string): void {
    const at = this.failures.findIndex((failure) => failure.kind === kind);
    if (at < 0) return;
    const [failure] = this.failures.splice(at, 1);
    if (failure) throw pgError(failure.code, `injected ${kind} failure`);
  }

  private contextFor(tx: Transaction, params: unknown[]): StatementContext {
    return {
      tx,
      view: this.snapshot(tx),
      params,
      items: this.items,
      users: this.users,
      lockRow: (user) => this.locks.acquire(tx, `row:${user}`),
      latest: (user) => {
        const row = tx.pending.balances.get(user) ?? this.committed.balances.get(user);
        return row ? { ...row } : undefined;
      },
      write: (user, next) => {
        tx.pending.balances.set(user, { ...next });
      },
      insertLedger: (entry) => this.insertLedger(tx, entry),
    };
  }

  private snapshot(tx: Transaction): Rows {
    const balances = new Map<string, Amounts>();
    for (const rows of [this.committed.balances, tx.pending.balances]) {
      for (const [user, row] of rows) balances.set(user, { ...row });
    }
    return {
      balances,
      ledger: [...this.committed.ledger, ...tx.pending.ledger],
      purchases: [...this.committed.purchases, ...tx.pending.purchases],
    };
  }

  private async insertLedger(tx: Transaction, entry: LedgerEntry): Promise<void> {
    const { key } = entry;
    if (key !== null) {
      this.assertUnused(tx, key);
      await this.locks.acquire(tx, `key:${key}`);
      this.assertUnused(tx, key);
    }
    tx.pending.ledger.push({ ...entry });
  }

  private assertUnused(tx: Transaction, key: string): void {
    const used = [...this.committed.ledger, ...tx.pending.ledger].some((row) => row.key === key);
    if (used) throw pgError("23505", "duplicate key value violates unique constraint");
  }
}
