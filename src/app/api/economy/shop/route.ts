/**
 * GET /api/economy/shop: the shop catalog with live current-moment pricing.
 *
 * Public by design. Signed-out visitors browse the same active catalog with
 * `authenticated: false`, `balances: null` and nothing owned or affordable,
 * so /shop can show the Bazaar before sign-in. Signed-in callers also get
 * their off-chain balances, affordability and ownership.
 *
 * Internal rows (recipe-nft-mint, priced per recipe by /api/recipes/mint) are
 * never listed. `fulfillable` says whether an on-chain burn on /shop can buy
 * the item (src/lib/economy/shopFulfillment.ts).
 *
 * `liveCost` is the off-chain price `POST /api/economy/purchase` would debit
 * this viewer right now (src/lib/economy/purchaseQuote.ts): personalized by a
 * signed-in viewer's natal chart, the global rate for everyone else.
 */

import { NextResponse } from "next/server";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import type { PersonalizedPricingContext } from "@/lib/economy/livePricing";
import { liveCostOf, pricingFor, storedCostOf } from "@/lib/economy/purchaseQuote";
import { isShopItemFulfillable, isStorefrontListed } from "@/lib/economy/shopFulfillment";
import { _logger } from "@/lib/logger";
import type { ShopItemWire } from "@/lib/validation/shopResponseSchemas";
import { tokenEconomy } from "@/services/TokenEconomyService";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ShopListRow = Awaited<ReturnType<typeof tokenEconomy.getShopItems>>[number];
type Balances = Awaited<ReturnType<typeof tokenEconomy.getBalances>>;

interface Coins {
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

interface Viewer {
  balances: Balances | null;
  owned: ReadonlySet<string>;
}

/** The producer side of ShopItemWire: a renamed or dropped field fails tsc here. */
interface CatalogItem extends ShopItemWire {
  canAfford: boolean;
  fulfillable: boolean;
}

const SIGNED_OUT: Viewer = { balances: null, owned: new Set() };

async function readOwnedSlugs(userId: string): Promise<Set<string>> {
  try {
    const db = await import("@/lib/database");
    const res = await db.executeQuery<{ slug: string }>(
      `SELECT si.slug FROM user_purchases up
       JOIN shop_items si ON si.id = up.shop_item_id
       WHERE up.user_id = $1`,
      [userId],
    );
    return new Set(res.rows.map((r) => r.slug));
  } catch (err) {
    // Degrade to "nothing owned" rather than failing the whole catalog.
    _logger.error("[economy/shop] owned-slug lookup failed:", err);
    return new Set();
  }
}

async function readViewer(userId: string): Promise<Viewer> {
  const [balances, owned] = await Promise.all([
    tokenEconomy.getBalances(userId),
    readOwnedSlugs(userId),
  ]);
  return { balances, owned };
}

function covers(balances: Balances | null, cost: Coins): boolean {
  if (!balances) return false;
  return (
    balances.spirit >= cost.spirit &&
    balances.essence >= cost.essence &&
    balances.matter >= cost.matter &&
    balances.substance >= cost.substance
  );
}

function toCatalogItem(
  item: ShopListRow,
  pricing: PersonalizedPricingContext,
  viewer: Viewer,
): CatalogItem {
  const baseCost = storedCostOf(item);
  const liveCost = liveCostOf(item, pricing);
  const isOneTime = item.isOneTime ?? true;
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    description: item.description,
    category: item.category,
    isOneTime,
    baseCost,
    liveCost,
    canAfford: covers(viewer.balances, liveCost),
    owned: viewer.owned.has(item.slug),
    fulfillable: isShopItemFulfillable({ slug: item.slug, isOneTime, cost: baseCost }),
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getDatabaseUserFromRequest(request, { optional: true });
    const category = new URL(request.url).searchParams.get("category") ?? "feature";

    const [items, pricing, viewer] = await Promise.all([
      // "all" → the whole storefront (the /shop Bazaar page)
      tokenEconomy.getShopItems({
        ...(category !== "all" ? { category } : {}),
        onlyActive: true,
      }),
      pricingFor(user),
      user ? readViewer(user.id) : Promise.resolve(SIGNED_OUT),
    ]);

    const shopItems = items
      .filter((item) => isStorefrontListed(item.slug))
      .map((item) => toCatalogItem(item, pricing, viewer));

    return NextResponse.json({
      success: true,
      authenticated: user !== null,
      balances: viewer.balances,
      pricing,
      items: shopItems,
    });
  } catch (error) {
    _logger.error("[economy/shop] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch shop items" },
      { status: 500 },
    );
  }
}
