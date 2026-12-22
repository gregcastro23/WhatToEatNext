/**
 * POST /api/economy/shop/purchase: buy a Bazaar item by BURNING the buyer's
 * claimed on-chain ESMS (EsmsToken.redeemFor, sponsored by the settlement
 * wallet). The burn is the payment and the source of truth: an entitlement is
 * granted only for a {Redeemed} event that PAYS for this exact order, burned
 * from the order's snapshotted wallet with the snapshotted amounts.
 *
 * Every order (both one-time and repeatable) carries an unguessable nonce and
 * is persisted in `esms_shop_orders` (migration 113) with its wallet and cost
 * snapshot, so wallet re-links or price changes after a burn still reconcile,
 * and griefed/mismatched one-time orders rotate cleanly to a fresh order id.
 */

import { NextResponse, type NextRequest } from "next/server";
import { isHex, type Address, type Hex } from "viem";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { shopBurnAmounts } from "@/lib/economy/shopBurnProof";
import { grantShopEntitlement, resolveBuyerWallet } from "@/lib/economy/shopEntitlement";
import { isShopItemFulfillable } from "@/lib/economy/shopFulfillment";
import { normalizeRepeatableNonce } from "@/lib/economy/shopOrder";
import {
  isShopOrdersTableMissing,
  markShopOrderGranted,
  recordShopOrderBurnTx,
  type StoredShopOrder,
} from "@/lib/economy/shopOrderStore";
import { buildRedeemAuthChallenge, esmsOnchainConfigured, readEsmsBalances } from "@/lib/esms-chain/contract";
import { redeemEsmsFor, redeemerConfigured, toOnchainAmounts, verifyRedeem, type EsmsAmounts } from "@/lib/esms-chain/redeemer";
import { _logger } from "@/lib/logger";
import { EconomyShopPurchaseRequestSchema, type ParsedEconomyShopPurchaseRequest } from "@/lib/validation/apiSchemas";
import { tokenEconomy } from "@/services/TokenEconomyService";
import {
  auditOpenOneTimeOrders,
  checkAndPersistOrder,
  ensureOneTimeShopOrder,
  loadOrEnsureRepeatableOrder,
  selectOrderForSettlement,
} from "./purchaseOrders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TX_PATTERN = /^0x[0-9a-f]{64}$/i;
const SIGNATURE_PATTERN = /^0x[0-9a-fA-F]+$/;
const REDEEM_MISMATCH =
  "This order is already redeemed on-chain, but not by a burn of this item's price from your wallet. Nothing was granted or burned.";
const REDEEM_UNVERIFIED =
  "This order is already redeemed on-chain, but its burn couldn't be checked just now. Nothing was granted; retry shortly.";

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;
type Gate = { response: NextResponse } | { isOneTime: boolean; nonce: string | null };
interface Buyer {
  id: string;
  walletAddress?: string;
}
interface Terms {
  wallet: Address;
  amounts: EsmsAmounts;
}

const asTxHash = (v: string | undefined): Hex | null => (v !== undefined && TX_PATTERN.test(v) && isHex(v) ? v : null);
const asSignature = (v: string | undefined): Hex | null => (v !== undefined && SIGNATURE_PATTERN.test(v) && isHex(v) ? v : null);
const tooManyOpen = (): NextResponse =>
  NextResponse.json(
    { error: "Too many open purchase orders for this item. Retry or wait for old orders to expire.", code: "too_many_open_orders" },
    { status: 429 },
  );

async function readBody(request: NextRequest): Promise<ParsedEconomyShopPurchaseRequest | NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = EconomyShopPurchaseRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", message: "itemId is required", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }
  return parsed.data;
}

async function gateItem(userId: string, item: ShopItemRow, body: ParsedEconomyShopPurchaseRequest): Promise<Gate> {
  if (!item.isActive) {
    return { response: NextResponse.json({ error: "This item is not on sale.", code: "item_unavailable" }, { status: 404 }) };
  }
  const isOneTime = item.isOneTime ?? true;
  if (isOneTime && (await tokenEconomy.hasActivePurchase(userId, item.slug))) {
    return { response: NextResponse.json({ ok: true, alreadyOwned: true, itemId: item.slug }) };
  }
  const cost = { spirit: item.costSpirit, essence: item.costEssence, matter: item.costMatter, substance: item.costSubstance };
  if (!isShopItemFulfillable({ slug: item.slug, isOneTime, cost })) {
    return { response: NextResponse.json({ error: "This item can't be bought with an on-chain burn yet. Nothing was spent.", code: "item_not_fulfillable" }, { status: 409 }) };
  }
  if (isOneTime) return { isOneTime: true, nonce: null };
  const nonce = normalizeRepeatableNonce(body.nonce);
  if (nonce === null) {
    return { response: NextResponse.json({ error: "Repeatable items need a per-purchase nonce (8-64 letters, digits or hyphens).", code: "missing_nonce" }, { status: 400 }) };
  }
  return { isOneTime: false, nonce };
}

function quantize(item: ShopItemRow): EsmsAmounts | null {
  try {
    return shopBurnAmounts(item);
  } catch (err) {
    _logger.error("[api/shop/purchase] invalid item ESMS cost for quantization:", err);
    return null;
  }
}

async function resolveLiveTerms(user: Buyer, item: ShopItemRow): Promise<Terms | NextResponse> {
  const wallet = await resolveBuyerWallet(user);
  if (!wallet) {
    return NextResponse.json({ error: "Connect your wallet and claim ESMS to chain before spending.", code: "no_wallet" }, { status: 400 });
  }
  const amounts = quantize(item);
  if (!amounts) {
    return NextResponse.json({ error: "Shop item ESMS cost could not be quantized safely.", code: "invalid_item_cost" }, { status: 500 });
  }
  return { wallet, amounts };
}

async function finishGrant(order: StoredShopOrder, extra: { txHash?: Hex; reconciled?: true }): Promise<NextResponse> {
  const base = { itemId: order.itemSlug, orderId: order.orderId, ...extra };
  try {
    await grantShopEntitlement({ userId: order.userId, itemId: order.itemId, orderId: order.orderId, isOneTime: order.isOneTime });
  } catch (err) {
    _logger.error("[api/shop/purchase] entitlement write failed after a verified burn:", err);
    return NextResponse.json(
      { ...base, ok: false, entitlementPending: true, retryable: true, code: "entitlement_pending", error: "Your ESMS burn is confirmed on-chain, but recording the unlock failed. Retry to finish; nothing will be burned again." },
      { status: 202 },
    );
  }
  await markShopOrderGranted(order.orderId, extra.txHash);
  return NextResponse.json({ ...base, ok: true });
}

async function issueSignChallenge(order: StoredShopOrder): Promise<NextResponse> {
  if (!redeemerConfigured()) {
    return NextResponse.json({ error: "ESMS settlement wallet not configured.", code: "redeemer_unconfigured" }, { status: 503 });
  }
  try {
    await readEsmsBalances(order.wallet);
  } catch {
    return NextResponse.json({ error: "Could not read on-chain ESMS balance.", code: "balance_unavailable" }, { status: 502 });
  }
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  return NextResponse.json({
    mode: "sign",
    itemId: order.itemSlug,
    orderId: order.orderId,
    deadline: deadline.toString(),
    challenge: buildRedeemAuthChallenge({ from: order.wallet, orderId: order.orderId, values: toOnchainAmounts(order.amounts), deadline }),
  });
}

async function settleClientBurn(order: StoredShopOrder, txHash: Hex): Promise<NextResponse> {
  const ok = await verifyRedeem({ txHash, orderId: order.orderId, from: order.wallet, amounts: order.amounts });
  if (!ok) {
    return NextResponse.json({ error: "Could not verify the on-chain ESMS burn.", code: "verify_failed" }, { status: 502 });
  }
  return finishGrant(order, { txHash });
}

async function settleSponsoredBurn(order: StoredShopOrder, sig: Hex, deadline: bigint): Promise<NextResponse> {
  if (!redeemerConfigured()) {
    return NextResponse.json({ error: "ESMS settlement wallet not configured.", code: "redeemer_unconfigured" }, { status: 503 });
  }
  try {
    await readEsmsBalances(order.wallet);
  } catch {
    return NextResponse.json({ error: "Could not read on-chain ESMS balance.", code: "balance_unavailable" }, { status: 502 });
  }
  let burnTx: Hex;
  try {
    burnTx = await redeemEsmsFor({ from: order.wallet, orderId: order.orderId, amounts: order.amounts, deadline, sig });
  } catch (err) {
    _logger.error("[api/shop/purchase] sponsored burn failed:", err);
    return NextResponse.json({ error: "On-chain ESMS burn failed.", code: "burn_failed", retryable: true }, { status: 502 });
  }
  await recordShopOrderBurnTx(order.orderId, burnTx);
  let burned = false;
  try {
    burned = await verifyRedeem({ txHash: burnTx, orderId: order.orderId, from: order.wallet, amounts: order.amounts });
  } catch (err) {
    _logger.error("[api/shop/purchase] burn receipt verification failed:", err);
  }
  if (!burned) {
    return NextResponse.json(
      { error: "The on-chain ESMS burn did not confirm. Nothing was granted.", code: "burn_unconfirmed", retryable: true, txHash: burnTx },
      { status: 502 },
    );
  }
  return finishGrant(order, { txHash: burnTx });
}

function outcomeResponse(outcome: Awaited<ReturnType<typeof checkAndPersistOrder>>): NextResponse | Promise<NextResponse> | null {
  if (outcome.kind === "paid") return finishGrant(outcome.order, { reconciled: true });
  if (outcome.kind === "mismatch") return NextResponse.json({ error: REDEEM_MISMATCH, code: "redeem_mismatch" }, { status: 409 });
  if (outcome.kind === "unverified") {
    _logger.error("[api/shop/purchase] a redeemed order could not be verified:", outcome.reason);
    return NextResponse.json({ error: REDEEM_UNVERIFIED, code: "redeem_unverified", retryable: true }, { status: 502 });
  }
  return null;
}

async function runSettlementOrChallenge(order: StoredShopOrder, body: ParsedEconomyShopPurchaseRequest): Promise<NextResponse> {
  const txHash = asTxHash(body.txHash);
  if (txHash) return settleClientBurn(order, txHash);
  const sig = asSignature(body.signature);
  if (sig && body.deadline !== undefined) return settleSponsoredBurn(order, sig, BigInt(String(body.deadline)));
  return issueSignChallenge(order);
}

async function handleOneTime(user: Buyer, item: ShopItemRow, body: ParsedEconomyShopPurchaseRequest): Promise<NextResponse> {
  const audit = await auditOpenOneTimeOrders(user.id, item.id);
  if (audit.paidOrder) return finishGrant(audit.paidOrder, { reconciled: true });
  if (audit.unverifiedReason !== undefined) {
    _logger.error("[api/shop/purchase] a redeemed order could not be verified:", audit.unverifiedReason);
    return NextResponse.json({ error: REDEEM_UNVERIFIED, code: "redeem_unverified", retryable: true }, { status: 502 });
  }
  const txHash = asTxHash(body.txHash);
  const sig = asSignature(body.signature);
  const deadline = body.deadline !== undefined ? BigInt(String(body.deadline)) : null;
  const isSettling = txHash !== null || (sig !== null && deadline !== null);

  if (isSettling) {
    if (audit.stillOpen.length === 0 && audit.sawMismatch) {
      return NextResponse.json({ error: REDEEM_MISMATCH, code: "redeem_mismatch" }, { status: 409 });
    }
    const existing = await selectOrderForSettlement(audit.stillOpen, sig, deadline);
    if (existing) return runSettlementOrChallenge(existing, body);
  }

  const terms = await resolveLiveTerms(user, item);
  if (terms instanceof NextResponse) return terms;
  const ensured = await ensureOneTimeShopOrder({ userId: user.id, itemId: item.id, itemSlug: item.slug, wallet: terms.wallet, amounts: terms.amounts });
  if (ensured === "too_many_open") return tooManyOpen();
  if (!audit.checkedIds.has(ensured.orderId)) {
    const blocked = outcomeResponse(await checkAndPersistOrder(ensured));
    if (blocked) return blocked;
  }
  return runSettlementOrChallenge(ensured, body);
}

async function handleRepeatable(user: Buyer, item: ShopItemRow, nonce: string, body: ParsedEconomyShopPurchaseRequest): Promise<NextResponse> {
  let termsError: NextResponse | null = null;
  const resolved = await loadOrEnsureRepeatableOrder({
    userId: user.id,
    itemId: item.id,
    itemSlug: item.slug,
    nonce,
    resolveTerms: async () => {
      const terms = await resolveLiveTerms(user, item);
      if (terms instanceof NextResponse) {
        termsError = terms;
        return null;
      }
      return terms;
    },
  });
  if (resolved.kind === "no_terms") return termsError ?? NextResponse.json({ error: "Purchase unavailable." }, { status: 400 });
  if (resolved.kind === "too_many_open") return tooManyOpen();
  const { order } = resolved;
  if (order.status === "granted") return finishGrant(order, { reconciled: true });
  if (order.status === "mismatch") return NextResponse.json({ error: REDEEM_MISMATCH, code: "redeem_mismatch" }, { status: 409 });
  const blocked = outcomeResponse(await checkAndPersistOrder(order));
  if (blocked) return blocked;
  return runSettlementOrChallenge(order, body);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readBody(request);
  if (body instanceof NextResponse) return body;
  const item = await tokenEconomy.getShopItem(body.itemId);
  if (!item) return NextResponse.json({ error: "Unknown item" }, { status: 404 });
  const gate = await gateItem(user.id, item, body);
  if ("response" in gate) return gate.response;
  if (!esmsOnchainConfigured()) {
    return NextResponse.json({ error: "On-chain ESMS is not deployed.", code: "onchain_unconfigured" }, { status: 503 });
  }
  try {
    return gate.isOneTime || gate.nonce === null
      ? await handleOneTime(user, item, body)
      : await handleRepeatable(user, item, gate.nonce, body);
  } catch (err) {
    if (isShopOrdersTableMissing(err)) {
      _logger.warn("[api/shop/purchase] esms_shop_orders missing (migration 113 pending)");
      return NextResponse.json({ error: "Shop order ledger is initializing; retry shortly.", code: "orders_unavailable", retryable: true }, { status: 503 });
    }
    throw err;
  }
}
