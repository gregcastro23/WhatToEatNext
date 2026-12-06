/**
 * Refunds a recipe generation's debit exactly as the token ledger recorded it,
 * once. Lookups throw when the ledger cannot be read: that is never "no".
 *
 * @file src/lib/cooking/cosmicDebitRefund.ts
 */
import { executeQuery } from "@/lib/database";
import { legKeys, UUID_PATTERN } from "./cosmicDebit";
import { refundSpirit } from "./cosmicGenerationOperations";

function cosmicRefundKey(debitTxId: string): string {
  return `cosmic_recipe_refund:${debitTxId}`;
}

/** True when the ledger already holds the refund: it writes all its axes at once. */
async function cosmicDebitRefunded(userId: string, debitTxId: string): Promise<boolean> {
  const result = await executeQuery(
    `SELECT transaction_group_id FROM token_transactions
      WHERE user_id = $1::uuid AND idempotency_key = ANY($2::text[])
      LIMIT 1`,
    [userId, legKeys(cosmicRefundKey(debitTxId))],
  );
  return result.rows.length > 0;
}

/** The exact payment legs of a debit group; null when they cannot be proven. */
async function readDebitLegs(
  userId: string,
  debitTxId: string,
): Promise<Record<"Spirit" | "Essence" | "Matter" | "Substance", number> | null> {
  const result = await executeQuery<{ token_type: string; amount: number | string }>(
    `SELECT token_type, (-SUM(amount))::float8 AS amount
       FROM token_transactions
      WHERE transaction_group_id = $1::uuid AND user_id = $2::uuid
        AND amount < 0 AND source_type <> 'transmutation'
      GROUP BY token_type`,
    [debitTxId, userId],
  );
  const legs = { Spirit: 0, Essence: 0, Matter: 0, Substance: 0 };
  for (const row of result.rows) {
    const amount = Number(row.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (row.token_type === "Spirit") legs.Spirit = amount;
    else if (row.token_type === "Essence") legs.Essence = amount;
    else if (row.token_type === "Matter") legs.Matter = amount;
    else if (row.token_type === "Substance") legs.Substance = amount;
  }
  return Object.values(legs).some((v) => v > 0) ? legs : null;
}

/**
 * Refunds a debit exactly as the ledger recorded it, once. Returns the refund's
 * id when the ledger holds it, null while the debit cannot be proven, and throws
 * when the refund cannot be made.
 */
export async function refundCosmicDebit(
  userId: string,
  operationKey: string,
  debitTxId: string,
): Promise<string | null> {
  if (!UUID_PATTERN.test(debitTxId) || !UUID_PATTERN.test(userId)) return null;
  if (await cosmicDebitRefunded(userId, debitTxId)) return cosmicRefundKey(debitTxId);
  const legs = await readDebitLegs(userId, debitTxId);
  if (!legs) return null;
  const outcome = await refundSpirit({
    userId, operationKey, debitTxId,
    amountSpirit: legs.Spirit, amountEssence: legs.Essence, amountMatter: legs.Matter, amountSubstance: legs.Substance,
  });
  if (!outcome.refunded) throw new Error(`The refund of debit ${debitTxId} was not made`);
  return outcome.refundTxId;
}
