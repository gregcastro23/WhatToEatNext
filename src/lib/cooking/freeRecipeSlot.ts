/**
 * Today's free recipe, held before it is generated. One statement locks the
 * day's row and decides: held for this request, already used, or held by
 * another. Delivery counts the recipe and clears the hold, a failure clears it,
 * and a hold left by a crashed request lapses after the operation lease.
 *
 * @file src/lib/cooking/freeRecipeSlot.ts
 */
import { executeQuery } from "@/lib/database";
import { isMissingColumn } from "@/lib/database/pgErrors";
import { _logger } from "@/lib/logger";
import { COSMIC_GENERATION_STALE_LOCK_SECONDS } from "./cosmicGenerationOperations";
import type { PoolClient } from "pg";

/** The hold a request has on one day's free recipe. */
export interface FreeRecipeSlot {
  userId: string;
  holder: string;
  /** The ledger day the hold is on. */
  day: string;
}

export type FreeRecipeClaim =
  /** Generate for free. `slot` is null only while the hold columns do not exist. */
  | { kind: "free"; slot: FreeRecipeSlot | null }
  /** Today's free recipe is used; the next one is paid. */
  | { kind: "used"; count: number }
  /** Another request is generating it. */
  | { kind: "busy" }
  | { kind: "unreadable" };

const FREE_AND_UNHELD = `user_daily_limits.recipes_generated = 0
      AND (user_daily_limits.free_reserved_until IS NULL
        OR user_daily_limits.free_reserved_until <= NOW()
        OR user_daily_limits.free_reserved_by = EXCLUDED.free_reserved_by)`;

const RESERVE_SQL = `
  INSERT INTO user_daily_limits (user_id, date, recipes_generated, free_reserved_by, free_reserved_until)
  VALUES ($1, CURRENT_DATE, 0, $2, NOW() + ($3::int * INTERVAL '1 second'))
  ON CONFLICT (user_id, date) DO UPDATE SET
    free_reserved_by = CASE WHEN ${FREE_AND_UNHELD}
      THEN EXCLUDED.free_reserved_by ELSE user_daily_limits.free_reserved_by END,
    free_reserved_until = CASE WHEN ${FREE_AND_UNHELD}
      THEN EXCLUDED.free_reserved_until ELSE user_daily_limits.free_reserved_until END
  RETURNING user_daily_limits.date::text AS day, recipes_generated, free_reserved_by`;

const RELEASE_SQL = `
  UPDATE user_daily_limits SET free_reserved_by = NULL, free_reserved_until = NULL
   WHERE user_id = $1 AND date = $2::date AND free_reserved_by = $3`;

const COUNT_SQL = `
  INSERT INTO user_daily_limits (user_id, date, recipes_generated)
  VALUES ($1, COALESCE($2::date, CURRENT_DATE), 1)
  ON CONFLICT (user_id, date)
  DO UPDATE SET recipes_generated = user_daily_limits.recipes_generated + 1
  RETURNING recipes_generated`;

interface ReservationRow {
  day: string;
  recipes_generated: number;
  free_reserved_by: string | null;
}

/** The count alone, as before the hold columns existed. */
async function claimByCount(userId: string): Promise<FreeRecipeClaim> {
  const result = await executeQuery<{ recipes_generated: number }>(
    `SELECT recipes_generated FROM user_daily_limits
      WHERE user_id = $1 AND date = CURRENT_DATE`,
    [userId],
  );
  const count = result.rows[0]?.recipes_generated ?? 0;
  return count === 0 ? { kind: "free", slot: null } : { kind: "used", count };
}

async function reserve(userId: string, holder: string): Promise<FreeRecipeClaim> {
  const result = await executeQuery<ReservationRow>(RESERVE_SQL, [
    userId,
    holder,
    COSMIC_GENERATION_STALE_LOCK_SECONDS,
  ]);
  const [row] = result.rows;
  if (!row) return { kind: "unreadable" };
  if (row.recipes_generated > 0) return { kind: "used", count: row.recipes_generated };
  if (row.free_reserved_by !== holder) return { kind: "busy" };
  return { kind: "free", slot: { userId, holder, day: row.day } };
}

/**
 * Claims today's free recipe for `holder`. A retry of the same holder takes its
 * own hold again. Never throws.
 */
export async function claimFreeRecipe(userId: string, holder: string): Promise<FreeRecipeClaim> {
  try {
    return await reserve(userId, holder);
  } catch (err) {
    if (!isMissingColumn(err)) {
      _logger.warn("[free-recipe] Could not claim today's free recipe:", err);
      return { kind: "unreadable" };
    }
  }
  // Until migration 109 is applied there is nothing to hold.
  _logger.error("[free-recipe] Migration 109 is not applied; parallel requests are not held apart.");
  return claimByCount(userId).catch((err: unknown) => {
    _logger.warn("[free-recipe] Could not read today's count:", err);
    return { kind: "unreadable" };
  });
}

/** Gives up a hold that delivered nothing. Never throws: a hold left behind lapses. */
export async function releaseFreeRecipeSlot(slot: FreeRecipeSlot | null): Promise<void> {
  if (!slot) return;
  await executeQuery(RELEASE_SQL, [slot.userId, slot.day, slot.holder]).catch((err: unknown) => {
    _logger.warn("[free-recipe] Could not release the hold; it will lapse:", err);
  });
}

/**
 * Counts one of today's recipes, on the held day and clearing the hold when
 * there is one; returns the new count.
 */
export async function countRecipe(userId: string, slot: FreeRecipeSlot | null, client?: PoolClient): Promise<number> {
  const options = client ? { client } : {};
  const result = await executeQuery<{ recipes_generated: number }>(COUNT_SQL, [userId, slot?.day ?? null], options);
  if (slot) await executeQuery(RELEASE_SQL, [userId, slot.day, slot.holder], options);
  return result.rows[0]?.recipes_generated ?? 1;
}
