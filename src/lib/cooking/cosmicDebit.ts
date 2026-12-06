/**
 * The ledger keys of a recipe generation's payment, and the payment the token
 * ledger holds for an operation.
 *
 * The ledger's key column is unique across everyone, so a debit key carries the
 * user, and the operation key only as its SHA-256: no two operations can share
 * one. Lookups throw when the ledger cannot be read: that is never "no".
 *
 * @file src/lib/cooking/cosmicDebit.ts
 */
import { createHash } from "node:crypto";
import { executeQuery } from "@/lib/database";

const AXES = ["Spirit", "Essence", "Matter", "Substance"] as const;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `<key>:<axis>` stays well inside the ledger's VARCHAR(255). */
export function cosmicDebitKey(userId: string, operationKey: string): string {
  return `cosmic_recipe_debit_v2:${userId}:${createHash("sha256").update(operationKey).digest("hex")}`;
}

/** The ledger writes one row per axis, each under `<key>:<axis>`. */
export function legKeys(key: string): string[] {
  return AXES.map((axis) => `${key}:${axis}`);
}

/**
 * The transaction group that paid for this operation, or null when the ledger
 * holds no payment. `since`, the operation's creation, also admits a debit
 * written after it under the earlier key, which carried neither user nor hash.
 */
export async function findCosmicDebitGroup(
  userId: string,
  operationKey: string,
  since?: Date | string,
): Promise<string | null> {
  if (!UUID_PATTERN.test(userId)) return null;
  const result = await executeQuery<{ transaction_group_id: string }>(
    `SELECT transaction_group_id FROM token_transactions
      WHERE user_id = $1::uuid AND amount < 0 AND source_type <> 'transmutation'
        AND (idempotency_key = ANY($2::text[])
          OR (idempotency_key = ANY($3::text[]) AND created_at >= $4::timestamptz))
      LIMIT 1`,
    [
      userId,
      legKeys(cosmicDebitKey(userId, operationKey)),
      legKeys(`cosmic_recipe_debit:${operationKey}`),
      since ?? null,
    ],
  );
  const group = result.rows[0]?.transaction_group_id;
  return typeof group === "string" ? group : null;
}
