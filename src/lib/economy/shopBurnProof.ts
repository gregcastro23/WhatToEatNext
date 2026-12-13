import { formatStoredLedgerEsms } from "@/lib/economy/esmsQuantization";
import { toOnchainAmounts, type EsmsAmounts } from "@/lib/esms-chain/esmsAmounts";
import { esmsRedeemReader, proveRedeem, type RedeemExpectation, type RedeemProof } from "@/lib/esms-chain/redeemProof";
import type { Address, Hex } from "viem";

/**
 * The payment check every /shop grant path shares: POST
 * /api/economy/shop/purchase before it burns, and the hourly heal of burned but
 * ungranted purchases (chainReconcileService). Both price an order with
 * shopBurnAmounts and require the same on-chain proof: the order's {Redeemed}
 * event, burned from the buyer's wallet, with exactly the item's ids and
 * amounts (see src/lib/esms-chain/redeemProof.ts).
 */

/** A shop item's stored cost, as tokenEconomy.getShopItem maps it. */
export interface ShopItemCost {
  costSpirit: number;
  costEssence: number;
  costMatter: number;
  costSubstance: number;
}

/**
 * The ledger amounts a burn for this item carries: what the buyer signs, what
 * the sponsored burn sends, and what a grant requires the {Redeemed} event to
 * carry (through toOnchainAmounts). Throws on a cost the DECIMAL(12,4) ledger
 * cannot hold.
 */
export function shopBurnAmounts(cost: ShopItemCost): EsmsAmounts {
  return {
    spirit: formatStoredLedgerEsms(cost.costSpirit),
    essence: formatStoredLedgerEsms(cost.costEssence),
    matter: formatStoredLedgerEsms(cost.costMatter),
    substance: formatStoredLedgerEsms(cost.costSubstance),
  };
}

export interface ShopBurnOrder {
  orderId: Hex;
  /** The buyer's linked wallet: the only burner that pays for the order. */
  wallet: Address;
  /** shopBurnAmounts of the item's cost. */
  amounts: EsmsAmounts;
}

/** The {Redeemed} event that pays for this order: from the buyer's wallet, with the item's on-chain amounts. */
export function shopRedeemExpectation(order: ShopBurnOrder): RedeemExpectation {
  return { orderId: order.orderId, from: order.wallet, values: toOnchainAmounts(order.amounts) };
}

/**
 * Whether this order's burn is on-chain and pays for it. Throws when the
 * order's on-chain state cannot be read at all (see proveRedeem).
 */
export function proveShopBurn(order: ShopBurnOrder): Promise<RedeemProof> {
  return proveRedeem(esmsRedeemReader(), shopRedeemExpectation(order));
}
