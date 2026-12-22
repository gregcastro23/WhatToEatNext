import { verifyTypedData, type Address, type Hex } from "viem";
import { proveShopBurn } from "@/lib/economy/shopBurnProof";
import {
  ensureOneTimeShopOrder,
  ensureRepeatableShopOrder,
  findRepeatableShopOrder,
  listOpenOneTimeShopOrders,
  markShopOrderMismatch,
  type StoredShopOrder,
} from "@/lib/economy/shopOrderStore";
import { ESMS_IDS, REDEEM_AUTH_TYPES, esmsEip712Domain } from "@/lib/esms-chain/contract";
import { toOnchainAmounts, type EsmsAmounts } from "@/lib/esms-chain/redeemer";
import type { RedeemProof } from "@/lib/esms-chain/redeemProof";
import { _logger } from "@/lib/logger";

export type OrderCheckOutcome =
  | { kind: "unredeemed" }
  | { kind: "paid"; order: StoredShopOrder }
  | { kind: "mismatch"; order: StoredShopOrder }
  | { kind: "unverified"; reason: string };

export async function readOrderProof(order: StoredShopOrder): Promise<RedeemProof | null> {
  try {
    return await proveShopBurn({
      orderId: order.orderId,
      wallet: order.wallet,
      amounts: order.amounts,
    });
  } catch (err) {
    _logger.warn("[api/shop/purchase] the order's on-chain state could not be read:", err);
    return null;
  }
}

export async function checkAndPersistOrder(order: StoredShopOrder): Promise<OrderCheckOutcome> {
  const proof = await readOrderProof(order);
  if (proof?.state === "paid") return { kind: "paid", order };
  if (proof?.state === "unverified") return { kind: "unverified", reason: proof.reason };
  if (proof?.state === "mismatch") {
    await markShopOrderMismatch(order.orderId, proof.block);
    return { kind: "mismatch", order };
  }
  return { kind: "unredeemed" };
}

export interface OpenOrdersAudit {
  paidOrder?: StoredShopOrder;
  unverifiedReason?: string;
  sawMismatch: boolean;
  stillOpen: StoredShopOrder[];
  checkedIds: Set<Hex>;
}

export async function auditOpenOneTimeOrders(userId: string, itemId: string): Promise<OpenOrdersAudit> {
  const openOrders = await listOpenOneTimeShopOrders(userId, itemId);
  const stillOpen: StoredShopOrder[] = [];
  const checkedIds = new Set<Hex>();
  let sawMismatch = false;

  for (const ord of openOrders) {
    checkedIds.add(ord.orderId);
    const outcome = await checkAndPersistOrder(ord);
    if (outcome.kind === "paid") {
      return { paidOrder: ord, sawMismatch, stillOpen, checkedIds };
    }
    if (outcome.kind === "unverified") {
      return { unverifiedReason: outcome.reason, sawMismatch, stillOpen, checkedIds };
    }
    if (outcome.kind === "mismatch") {
      sawMismatch = true;
      continue;
    }
    stillOpen.push(ord);
  }
  return { sawMismatch, stillOpen, checkedIds };
}

async function signatureMatchesOrder(
  ord: StoredShopOrder,
  sig: Hex,
  deadline: bigint,
): Promise<boolean> {
  try {
    return await verifyTypedData({
      address: ord.wallet,
      domain: esmsEip712Domain(),
      types: REDEEM_AUTH_TYPES,
      primaryType: "RedeemAuthorization",
      message: {
        from: ord.wallet,
        orderId: ord.orderId,
        ids: [...ESMS_IDS],
        amounts: toOnchainAmounts(ord.amounts),
        deadline,
      },
      signature: sig,
    });
  } catch {
    return false;
  }
}

export async function selectOrderForSettlement(
  stillOpen: readonly StoredShopOrder[],
  sig: Hex | null,
  deadline: bigint | null,
): Promise<StoredShopOrder | null> {
  if (stillOpen.length === 0) return null;
  if (stillOpen.length === 1) return stillOpen[0] ?? null;
  if (sig !== null && deadline !== null) {
    for (const ord of stillOpen) {
      if (await signatureMatchesOrder(ord, sig, deadline)) return ord;
    }
  }
  return stillOpen[0] ?? null;
}

export async function loadOrEnsureRepeatableOrder(params: {
  userId: string;
  itemId: string;
  itemSlug: string;
  nonce: string;
  resolveTerms: () => Promise<{ wallet: Address; amounts: EsmsAmounts } | null>;
}): Promise<
  | { kind: "order"; order: StoredShopOrder; existing: boolean }
  | { kind: "too_many_open" }
  | { kind: "no_terms" }
> {
  const existing = await findRepeatableShopOrder(params.userId, params.itemId, params.nonce);
  if (existing) return { kind: "order", order: existing, existing: true };
  const terms = await params.resolveTerms();
  if (!terms) return { kind: "no_terms" };
  const ensured = await ensureRepeatableShopOrder({
    userId: params.userId,
    itemId: params.itemId,
    itemSlug: params.itemSlug,
    nonce: params.nonce,
    wallet: terms.wallet,
    amounts: terms.amounts,
  });
  if (ensured === "too_many_open") return { kind: "too_many_open" };
  return { kind: "order", order: ensured, existing: false };
}

export { ensureOneTimeShopOrder, findRepeatableShopOrder };
