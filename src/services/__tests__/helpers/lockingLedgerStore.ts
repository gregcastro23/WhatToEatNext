/**
 * Rows, transactions and locks of the locking ledger fake.
 *
 * Models the parts of PostgreSQL READ COMMITTED a debit depends on: a
 * transaction's writes are private until COMMIT, a row lock (or an uncommitted
 * unique key) makes the next transaction wait until the holder ends, and waits
 * that form a cycle raise 40P01.
 */
import type { TokenTypeName } from "@/services/tokenEconomyQueries";

export type Amounts = Record<"spirit" | "essence" | "matter" | "substance", number>;

export interface LedgerEntry {
  user: string;
  token: TokenTypeName;
  amount: number;
  source: string;
  key: string | null;
  group: string;
}

export interface PurchaseEntry {
  user: string;
  itemId: string;
  group: string;
}

export interface Rows {
  balances: Map<string, Amounts>;
  ledger: LedgerEntry[];
  purchases: PurchaseEntry[];
}

export function emptyRows(): Rows {
  return { balances: new Map(), ledger: [], purchases: [] };
}

export function pgError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

export class Transaction {
  readonly pending: Rows = emptyRows();
  readonly held = new Set<string>();
  /** Statement kinds, in the order this transaction ran them. */
  readonly kinds: string[] = [];
  waitingFor: string | null = null;
  /** A failed statement aborts the transaction: later ones fail and COMMIT rolls back. */
  aborted = false;

  constructor(readonly role: "service" | "autocommit" | "control") {}
}

interface Waiter {
  tx: Transaction;
  grant: () => void;
}

export class LockTable {
  private readonly owners = new Map<string, Transaction>();
  private readonly queues = new Map<string, Waiter[]>();

  async acquire(tx: Transaction, resource: string): Promise<void> {
    const owner = this.owners.get(resource);
    if (owner === tx) return;
    if (owner === undefined) {
      this.owners.set(resource, tx);
      tx.held.add(resource);
      return;
    }
    this.assertNoCycle(tx, owner);
    tx.waitingFor = resource;
    const queue = this.queues.get(resource) ?? [];
    this.queues.set(resource, queue);
    await new Promise<void>((grant) => {
      queue.push({ tx, grant });
    });
    tx.waitingFor = null;
  }

  release(tx: Transaction): void {
    for (const resource of tx.held) {
      const next = this.queues.get(resource)?.shift();
      if (!next) {
        this.owners.delete(resource);
        continue;
      }
      this.owners.set(resource, next.tx);
      next.tx.held.add(resource);
      next.grant();
    }
    tx.held.clear();
  }

  waiting(): number {
    return [...this.queues.values()].reduce((sum, queue) => sum + queue.length, 0);
  }

  /** Balance rows currently locked by a service or autocommit transaction. */
  serviceRowLocks(): number {
    return [...this.owners].filter(
      ([resource, owner]) => resource.startsWith("row:") && owner.role !== "control",
    ).length;
  }

  private assertNoCycle(tx: Transaction, owner: Transaction): void {
    const seen = new Set<Transaction>();
    let current: Transaction | undefined = owner;
    while (current?.waitingFor && !seen.has(current)) {
      seen.add(current);
      current = this.owners.get(current.waitingFor);
      if (current === tx) throw pgError("40P01", "deadlock detected");
    }
  }
}
