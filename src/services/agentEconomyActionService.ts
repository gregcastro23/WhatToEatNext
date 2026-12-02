/**
 * Agent Economy Action Service
 *
 * Implements atomic transactional ESMS charging for agent culinary actions:
 * - Recipe Branching (RECIPE_BRANCH_COST, 2.0 ESMS)
 * - Recipe Reflections/Critiques (RECIPE_REFLECTION_COST, 0.4 ESMS)
 *
 * Solves the ADR-010 uncharged-operations gap by locking token balances,
 * executing the Swapping Bridge at live EEI parity when short, and writing
 * the content and ledger transaction within a single database transaction.
 *
 * @file src/services/agentEconomyActionService.ts
 */

import { randomUUID } from "node:crypto";
import { executeQuery, withTransaction } from "@/lib/database/connection";
import { _logger } from "@/lib/logger";
import type {
  ESMSAmounts,
  EconomyReceipt,
  TokenType,
  TransactionSourceType,
} from "@/types/economy";
import type { PoolClient } from "pg";

export interface DebitActionInTxArgs {
  userId: string;
  costs: ESMSAmounts;
  sourceType: TransactionSourceType;
  sourceId?: string | null;
  description: string;
  idempotencyKey?: string | null;
  autoSwap?: boolean;
  client?: PoolClient;
}

export interface InsufficientFundsDetails {
  shortfall: number | null;
  deficits: ESMSAmounts | null;
  currentBalances: ESMSAmounts;
  prices: Record<TokenType, number> | null;
}

export type DebitActionResult =
  | {
      success: true;
      receipt: EconomyReceipt;
    }
  | {
      success: false;
      reason: "insufficient_funds";
      details: InsufficientFundsDetails;
      receipt?: EconomyReceipt;
    }
  | {
      success: false;
      reason: "user_not_found" | "error";
      error: string;
    };

function applySwapLeg(
  current: ESMSAmounts,
  leg: { fromToken: string; toToken: string; fromAmount: number; toAmount: number },
): void {
  const fromKey = leg.fromToken.toLowerCase();
  const toKey = leg.toToken.toLowerCase();
  if (fromKey === "spirit") current.spirit -= leg.fromAmount;
  if (fromKey === "essence") current.essence -= leg.fromAmount;
  if (fromKey === "matter") current.matter -= leg.fromAmount;
  if (fromKey === "substance") current.substance -= leg.fromAmount;

  if (toKey === "spirit") current.spirit += leg.toAmount;
  if (toKey === "essence") current.essence += leg.toAmount;
  if (toKey === "matter") current.matter += leg.toAmount;
  if (toKey === "substance") current.substance += leg.toAmount;
}

interface BalanceRow {
  spirit: string;
  essence: string;
  matter: string;
  substance: string;
  [key: string]: unknown;
}

interface IdempotencyRow {
  transaction_group_id: string;
  [key: string]: unknown;
}

/** Ledger rows are keyed `<idempotencyKey>:<TokenType>`, one per debited axis. */
const AXIS_TOKENS: readonly TokenType[] = ["Spirit", "Essence", "Matter", "Substance"];

function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

/** Runs one statement on the connection this debit decides on. */
type LedgerStatement = <T extends Record<string, unknown>>(
  sql: string,
  params?: unknown[],
) => Promise<{ rows: T[] }>;

type LockedPayer =
  | { kind: "locked"; current: ESMSAmounts }
  /** Nothing is left to debit: this is already the answer. */
  | { kind: "settled"; result: DebitActionResult };

function noBalances(): ESMSAmounts {
  return { spirit: 0, essence: 0, matter: 0, substance: 0 };
}

/** The answer to a replay: nothing is charged again. */
function deduplicatedDebit(
  transactionGroupId: string,
  costs: ESMSAmounts,
  remainingBalances: ESMSAmounts,
): DebitActionResult {
  return {
    success: true,
    receipt: {
      charged: false,
      transactionGroupId,
      costBasket: costs,
      swapsExecuted: 0,
      remainingBalances,
      deduplicated: true,
    },
  };
}

/** No balance row means nothing to spend. */
function refusedWithoutBalance(costs: ESMSAmounts): DebitActionResult {
  return {
    success: false,
    reason: "insufficient_funds",
    details: {
      shortfall: null,
      deficits: { ...costs },
      currentBalances: noBalances(),
      prices: null,
    },
  };
}

/**
 * Lock the payer's balance row, then — as a later statement, so it sees every
 * debit committed before the lock was granted — look for this payment's ledger
 * rows. Database errors propagate: they are never read as an empty balance.
 */
async function lockPayer(
  run: LedgerStatement,
  userId: string,
  costs: ESMSAmounts,
  idempotencyKey: string | null,
): Promise<LockedPayer> {
  await run(
    `INSERT INTO token_balances (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  );
  const lockRes = await run<BalanceRow>(
    `SELECT spirit::text, essence::text, matter::text, substance::text
       FROM token_balances
      WHERE user_id = $1
      FOR UPDATE`,
    [userId],
  );
  const [locked] = lockRes.rows;
  if (!locked) return { kind: "settled", result: refusedWithoutBalance(costs) };
  const current: ESMSAmounts = {
    spirit: parseFloat(locked.spirit) || 0,
    essence: parseFloat(locked.essence) || 0,
    matter: parseFloat(locked.matter) || 0,
    substance: parseFloat(locked.substance) || 0,
  };
  if (!idempotencyKey) return { kind: "locked", current };

  // Exact per-axis keys, not `LIKE '<key>:%'`: a prefix LIKE cannot use the
  // idempotency index under a non-C collation, so it scanned the whole ledger.
  // Swap legs (`<key>:swapN:*`) commit in the same transaction as these axis
  // rows, so matching the axis rows suffices.
  const dupRes = await run<IdempotencyRow>(
    `SELECT transaction_group_id::text
       FROM token_transactions
      WHERE idempotency_key = ANY($1::text[])
      LIMIT 1`,
    [AXIS_TOKENS.map((token) => `${idempotencyKey}:${token}`)],
  );
  const [dup] = dupRes.rows;
  if (!dup) return { kind: "locked", current };
  return {
    kind: "settled",
    result: deduplicatedDebit(dup.transaction_group_id, costs, current),
  };
}

declare global {
  var AGENT_ECONOMY_BALANCES: Map<string, ESMSAmounts> | undefined;
  var AGENT_ECONOMY_TXNS: Set<string> | undefined;
}

const globalBalances: Map<string, ESMSAmounts> =
  globalThis.AGENT_ECONOMY_BALANCES ?? new Map<string, ESMSAmounts>();
globalThis.AGENT_ECONOMY_BALANCES = globalBalances;

const globalTxns: Set<string> =
  globalThis.AGENT_ECONOMY_TXNS ?? new Set<string>();
globalThis.AGENT_ECONOMY_TXNS = globalTxns;

export class AgentEconomyActionService {
  private readonly inMemoryBalances: Map<string, ESMSAmounts> = globalBalances;
  private readonly inMemoryTxns: Set<string> = globalTxns;

  /**
   * Test-only helper to seed in-memory balances when running without a real DB pool.
   */
  seedInMemoryBalance(userId: string, balances: ESMSAmounts): void {
    this.inMemoryBalances.set(userId, { ...balances });
  }

  /**
   * Test-only helper to get in-memory balance.
   */
  getInMemoryBalance(userId: string): ESMSAmounts | undefined {
    return this.inMemoryBalances.get(userId);
  }

  /**
   * Reset in-memory state.
   */
  resetInMemory(): void {
    this.inMemoryBalances.clear();
    this.inMemoryTxns.clear();
  }

  /**
   * Atomically debit ESMS tokens within one database transaction: the caller's
   * when `client` is passed, otherwise one opened here. The balance row is
   * locked first and every decision follows under that lock. If the account
   * lacks sufficient balance on any axis, auto-swaps surplus tokens via the
   * Swapping Bridge at live EEI parity before refusing.
   *
   * A database error answers `reason: "error"`, never `insufficient_funds`. A
   * caller that passed its own client must then roll its transaction back.
   */
  async debitActionInTx(args: DebitActionInTxArgs): Promise<DebitActionResult> {
    try {
      // An id that is not a UUID can have no balance row; it is served by the
      // in-memory ledger and needs no transaction.
      if (!args.client && isValidUuid(args.userId)) {
        return await withTransaction((client) => this.debitOnLedger({ ...args, client }));
      }
      return await this.debitOnLedger(args);
    } catch (err) {
      _logger.error("[agentEconomyActionService] Transactional debit failed:", err);
      return {
        success: false,
        reason: "error",
        error: err instanceof Error ? err.message : "Transactional debit failed",
      };
    }
  }

  /** Check, swap, debit and write the ledger on one connection; errors propagate. */
  private async debitOnLedger(args: DebitActionInTxArgs): Promise<DebitActionResult> {
    const {
      userId,
      costs,
      sourceType,
      sourceId = null,
      description,
      idempotencyKey = null,
      autoSwap = true,
      client,
    } = args;

    const queryRunner = async <T extends Record<string, unknown>>(
      sql: string,
      params: unknown[] = [],
    ): Promise<{ rows: T[] }> => executeQuery<T>(sql, params, client ? { client } : {});

    // 1-2. Read the balances to decide from: the locked database row (with the
    // idempotency probe made under that lock), or the in-memory ledger.
    const usingDb = isValidUuid(userId);
    let current: ESMSAmounts;
    if (usingDb) {
      const payer = await lockPayer(queryRunner, userId, costs, idempotencyKey);
      if (payer.kind === "settled") return payer.result;
      ({ current } = payer);
    } else {
      const held = this.inMemoryBalances.get(userId) ?? noBalances();
      if (idempotencyKey && this.inMemoryTxns.has(idempotencyKey)) {
        return deduplicatedDebit("deduplicated", costs, held);
      }
      current = { ...held };
    }

    // 3. Evaluate Direct Sufficiency
    const sSpirit = costs.spirit.toFixed(4);
    const sEssence = costs.essence.toFixed(4);
    const sMatter = costs.matter.toFixed(4);
    const sSubstance = costs.substance.toFixed(4);

    const canCoverDirectly =
      current.spirit >= costs.spirit &&
      current.essence >= costs.essence &&
      current.matter >= costs.matter &&
      current.substance >= costs.substance;

    let swapsExecuted = 0;
    const transactionGroupId = randomUUID();

    // 4. If short on any axis, engage the Swapping Bridge
    if (!canCoverDirectly) {
      if (!autoSwap) {
        return {
          success: false,
          reason: "insufficient_funds",
          details: {
            shortfall: null,
            deficits: {
              spirit: Math.max(0, costs.spirit - current.spirit),
              essence: Math.max(0, costs.essence - current.essence),
              matter: Math.max(0, costs.matter - current.matter),
              substance: Math.max(0, costs.substance - current.substance),
            },
            currentBalances: current,
            prices: null,
          },
        };
      }

      const bridge = await import("@/lib/economy/swappingBridge");
      let quote: ReturnType<typeof bridge.getLiveSwapQuote>;
      try {
        quote = bridge.getLiveSwapQuote();
        bridge.assertUsablePrices(quote.prices);
      } catch (oracleErr) {
        _logger.warn("[agentEconomyActionService] Oracle unavailable for auto-swap:", oracleErr);
        return {
          success: false,
          reason: "insufficient_funds",
          details: {
            shortfall: null,
            deficits: {
              spirit: Math.max(0, costs.spirit - current.spirit),
              essence: Math.max(0, costs.essence - current.essence),
              matter: Math.max(0, costs.matter - current.matter),
              substance: Math.max(0, costs.substance - current.substance),
            },
            currentBalances: current,
            prices: null,
          },
        };
      }

      const plan = bridge.planAutoSwap({
        costs: {
          spirit: Number(sSpirit),
          essence: Number(sEssence),
          matter: Number(sMatter),
          substance: Number(sSubstance),
        },
        balances: current,
        prices: quote.prices,
      });

      if (!plan.canCover) {
        const refusal = bridge.describeRefusal(plan);
        return {
          success: false,
          reason: "insufficient_funds",
          details: {
            shortfall: refusal.shortfallValue,
            deficits: refusal.deficits,
            currentBalances: current,
            prices: quote.prices,
          },
        };
      }

      // Execute swap legs
      if (usingDb) {
        await bridge.executeSwapPlan(
          (sql, values) => queryRunner(sql, values),
          {
            userId,
            plan,
            transactionGroupId,
            idempotencyKey: idempotencyKey ?? transactionGroupId,
            purpose: description,
          },
        );
      } else {
        // In-memory swap update
        for (const leg of plan.legs) {
          applySwapLeg(current, leg);
        }
      }
      swapsExecuted = plan.legs.length;
    }

    // 5. Debit the cost basket
    let remainingBalances: ESMSAmounts;

    if (usingDb) {
      const updateRes = await queryRunner<BalanceRow>(
        `UPDATE token_balances
            SET spirit    = spirit    - $2::decimal,
                essence   = essence   - $3::decimal,
                matter    = matter    - $4::decimal,
                substance = substance - $5::decimal,
                updated_at = now()
          WHERE user_id = $1
            AND spirit    >= $2::decimal
            AND essence   >= $3::decimal
            AND matter    >= $4::decimal
            AND substance >= $5::decimal
          RETURNING spirit::text, essence::text, matter::text, substance::text`,
        [userId, sSpirit, sEssence, sMatter, sSubstance],
      );
      const [updated] = updateRes.rows;
      if (!updated) {
        throw new Error("Debit failed: balance was insufficient at final write");
      }

      remainingBalances = {
        spirit: parseFloat(updated.spirit) || 0,
        essence: parseFloat(updated.essence) || 0,
        matter: parseFloat(updated.matter) || 0,
        substance: parseFloat(updated.substance) || 0,
      };

      // Write ledger records
      const tokenEntries: ReadonlyArray<readonly [TokenType, string]> = [
        ["Spirit", sSpirit],
        ["Essence", sEssence],
        ["Matter", sMatter],
        ["Substance", sSubstance],
      ];

      for (const [tokenType, amt] of tokenEntries) {
        if (Number(amt) <= 0) continue;
        await queryRunner(
          `INSERT INTO token_transactions
             (user_id, token_type, amount, source_type, source_id, description, transaction_group_id, idempotency_key)
           VALUES
             ($1, $2, -$3::decimal, $4, $5, $6, $7, $8)`,
          [
            userId,
            tokenType,
            amt,
            sourceType,
            sourceId,
            description,
            transactionGroupId,
            idempotencyKey ? `${idempotencyKey}:${tokenType}` : null,
          ],
        );
      }
    } else {
      current.spirit = Math.max(0, current.spirit - costs.spirit);
      current.essence = Math.max(0, current.essence - costs.essence);
      current.matter = Math.max(0, current.matter - costs.matter);
      current.substance = Math.max(0, current.substance - costs.substance);
      remainingBalances = { ...current };
      this.inMemoryBalances.set(userId, remainingBalances);
      if (idempotencyKey) {
        this.inMemoryTxns.add(idempotencyKey);
      }
    }

    return {
      success: true,
      receipt: {
        charged: true,
        transactionGroupId,
        costBasket: costs,
        swapsExecuted,
        remainingBalances,
      },
    };
  }
}

export const agentEconomyActionService = new AgentEconomyActionService();
