/**
 * Curated restaurant menus: those of the seeded partners, and any stored menu
 * marked curated. Only an admin may replace one, through the alchemize-menu
 * route's POST.
 *
 * @file src/services/restaurantMenuCuration.ts
 */

import { executeQuery } from "@/lib/database/connection";
import { _logger } from "@/lib/logger";

/** `source_type` of a curated menu. */
export const CURATED_SOURCE = "curated";

/**
 * Seeded by database/init/97-restaurant-menu-alchemy-and-ingredient-comments.sql.
 * Listed by id because an earlier overwrite of a partner's row relabelled it.
 */
const PARTNER_RESTAURANT_IDS: ReadonlySet<string> = new Set([
  "partner_alchm_trattoria",
  "partner_sol_taqueria",
  "partner_celestial_ramen",
]);

export function isPartnerRestaurant(restaurantId: string): boolean {
  return PARTNER_RESTAURANT_IDS.has(restaurantId);
}

/** A refused menu write. The message is for the person who asked. */
export class MenuWriteRefusedError extends Error {
  readonly status: 403 | 503;

  constructor(message: string, status: 403 | 503) {
    super(message);
    this.name = "MenuWriteRefusedError";
    this.status = status;
  }
}

/** The refusal for anyone but an admin. */
export function curatedMenuRefusal(): MenuWriteRefusedError {
  return new MenuWriteRefusedError("This menu is curated. Only an admin can replace it.", 403);
}

/**
 * Throws when the restaurant's menu is curated. A stored row that cannot be read
 * refuses the write too, rather than being guessed at.
 */
export async function assertNotCurated(restaurantId: string): Promise<void> {
  if (isPartnerRestaurant(restaurantId)) throw curatedMenuRefusal();
  const stored = await executeQuery<{ source_type: string | null }>(
    "SELECT source_type FROM restaurant_alchemized_menus WHERE restaurant_id = $1",
    [restaurantId],
  ).catch((err: unknown) => {
    _logger.error(`[MenuAlchemy] Curation check failed for ${restaurantId}:`, err);
    throw new MenuWriteRefusedError(
      "Could not check whether this menu is curated, so nothing was changed. Try again.",
      503,
    );
  });
  if (stored.rows.some((row) => row.source_type === CURATED_SOURCE)) throw curatedMenuRefusal();
}
