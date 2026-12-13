/**
 * POST /api/economy/shop/purchase: buy a Bazaar item by BURNING the buyer's
 * claimed on-chain ESMS (EsmsToken.redeemFor, sponsored by the settlement
 * wallet). The burn is the payment and the source of truth; the entitlement
 * row is granted only after the {Redeemed} receipt for this exact order id
 * verifies.
 *
 * Two steps: a POST without a signature returns an EIP-712
 * RedeemAuthorization challenge (`mode: "sign"`); a POST with
 * `{ signature, deadline }` submits the burn. Repeatable items must send the
 * SAME per-attempt `nonce` on both steps; it is part of the order id, so two
 * purchases never collide and a retry of one never burns twice.
 */

import { NextResponse, type NextRequest } from "next/server";
import { isHex } from "viem";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { formatStoredLedgerEsms } from "@/lib/economy/esmsQuantization";
import { grantShopEntitlement, resolveBuyerWallet } from "@/lib/economy/shopEntitlement";
import { isShopItemFulfillable } from "@/lib/economy/shopFulfillment";
import { normalizeRepeatableNonce, shopOrderId } from "@/lib/economy/shopOrder";
import {
  buildRedeemAuthChallenge,
  esmsOnchainConfigured,
  readEsmsBalances,
  readEsmsRedeemed,
} from "@/lib/esms-chain/contract";
import {
  redeemEsmsFor,
  redeemerConfigured,
  toOnchainAmounts,
  verifyRedeem,
} from "@/lib/esms-chain/redeemer";
import { _logger } from "@/lib/logger";
import {
  EconomyShopPurchaseRequestSchema,
  type ParsedEconomyShopPurchaseRequest,
} from "@/lib/validation/apiSchemas";
import { tokenEconomy } from "@/services/TokenEconomyService";
import type { Address, Hex } from "viem";

export const dynamic = "force-dynamic";
// The sponsored burn waits for its receipt before granting.
export const maxDuration = 60;

const TX_PATTERN = /^0x[0-9a-f]{64}$/i;
const SIGNATURE_PATTERN = /^0x[0-9a-fA-F]+$/;

type ShopItemRow = NonNullable<Awaited<ReturnType<typeof tokenEconomy.getShopItem>>>;

interface LedgerAmounts {
  spirit: string;
  essence: string;
  matter: string;
  substance: string;
}

interface PurchaseContext {
  userId: string;
  item: ShopItemRow;
  isOneTime: boolean;
  wallet: Address;
  orderId: Hex;
  amounts: LedgerAmounts;
}

type Gate = { response: NextResponse } | { isOneTime: boolean; nonce: string };

function asTxHash(value: string | undefined): Hex | null {
  return value !== undefined && TX_PATTERN.test(value) && isHex(value) ? value : null;
}

function asSignature(value: string | undefined): Hex | null {
  return value !== undefined && SIGNATURE_PATTERN.test(value) && isHex(value) ? value : null;
}

async function readBody(
  request: NextRequest,
): Promise<ParsedEconomyShopPurchaseRequest | NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = EconomyShopPurchaseRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request body",
        message: "itemId is required",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }
  return parsed.data;
}

/** Refusals that must happen before any wallet, chain or signing work. */
async function gateItem(
  userId: string,
  item: ShopItemRow,
  body: ParsedEconomyShopPurchaseRequest,
): Promise<Gate> {
  if (!item.isActive) {
    return { response: NextResponse.json({ error: "This item is not on sale.", code: "item_unavailable" }, { status: 404 }) };
  }
  const isOneTime = item.isOneTime ?? true;
  if (isOneTime && (await tokenEconomy.hasActivePurchase(userId, item.slug))) {
    return { response: NextResponse.json({ ok: true, alreadyOwned: true, itemId: item.slug }) };
  }
  const cost = { spirit: item.costSpirit, essence: item.costEssence, matter: item.costMatter, substance: item.costSubstance };
  if (!isShopItemFulfillable({ slug: item.slug, isOneTime, cost })) {
    const error = "This item can't be bought with an on-chain burn yet. Nothing was spent.";
    return { response: NextResponse.json({ error, code: "item_not_fulfillable" }, { status: 409 }) };
  }
  if (isOneTime) return { isOneTime, nonce: "" };
  const nonce = normalizeRepeatableNonce(body.nonce);
  if (nonce === null) {
    const error = "Repeatable items need a per-purchase nonce (8-64 letters, digits or hyphens).";
    return { response: NextResponse.json({ error, code: "missing_nonce" }, { status: 400 }) };
  }
  return { isOneTime, nonce };
}

function quantize(item: ShopItemRow): LedgerAmounts | null {
  try {
    return {
      spirit: formatStoredLedgerEsms(item.costSpirit),
      essence: formatStoredLedgerEsms(item.costEssence),
      matter: formatStoredLedgerEsms(item.costMatter),
      substance: formatStoredLedgerEsms(item.costSubstance),
    };
  } catch (err) {
    _logger.error("[api/shop/purchase] invalid item ESMS cost for quantization:", err);
    return null;
  }
}

async function buildContext(
  user: { id: string; walletAddress?: string },
  item: ShopItemRow,
  gate: { isOneTime: boolean; nonce: string },
): Promise<PurchaseContext | NextResponse> {
  if (!esmsOnchainConfigured()) {
    return NextResponse.json({ error: "On-chain ESMS is not deployed.", code: "onchain_unconfigured" }, { status: 503 });
  }
  const wallet = await resolveBuyerWallet(user);
  if (!wallet) {
    return NextResponse.json(
      { error: "Connect your wallet and claim ESMS to chain before spending.", code: "no_wallet" },
      { status: 400 },
    );
  }
  const amounts = quantize(item);
  if (!amounts) {
    return NextResponse.json(
      { error: "Shop item ESMS cost could not be quantized safely.", code: "invalid_item_cost" },
      { status: 500 },
    );
  }
  const orderId = shopOrderId(user.id, item.slug, gate.nonce);
  return { userId: user.id, item, isOneTime: gate.isOneTime, wallet, orderId, amounts };
}

/**
 * Grant after a VERIFIED burn. A failed write is reported as pending, never
 * as complete: the burn already happened, and a retry with the same order id
 * reconciles through `redeemedOrders` without burning again.
 */
async function finishGrant(
  ctx: PurchaseContext,
  extra: { txHash?: Hex; reconciled?: true },
): Promise<NextResponse> {
  const base = { itemId: ctx.item.slug, orderId: ctx.orderId, ...extra };
  try {
    await grantShopEntitlement({ userId: ctx.userId, itemId: ctx.item.id, orderId: ctx.orderId, isOneTime: ctx.isOneTime });
  } catch (err) {
    _logger.error("[api/shop/purchase] entitlement write failed after a verified burn:", err);
    const error = "Your ESMS burn is confirmed on-chain, but recording the unlock failed. Retry to finish; nothing will be burned again.";
    return NextResponse.json(
      { ...base, ok: false, entitlementPending: true, retryable: true, code: "entitlement_pending", error },
      { status: 202 },
    );
  }
  return NextResponse.json({ ...base, ok: true });
}

async function alreadyRedeemed(orderId: Hex): Promise<boolean> {
  try {
    return await readEsmsRedeemed(orderId);
  } catch (err) {
    _logger.warn("[api/shop/purchase] redeemedOrders read failed:", err);
    return false;
  }
}

function signChallenge(ctx: PurchaseContext): NextResponse {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  return NextResponse.json({
    mode: "sign",
    itemId: ctx.item.slug,
    orderId: ctx.orderId,
    deadline: deadline.toString(),
    challenge: buildRedeemAuthChallenge({
      from: ctx.wallet,
      orderId: ctx.orderId,
      values: toOnchainAmounts(ctx.amounts),
      deadline,
    }),
  });
}

async function settleClientBurn(ctx: PurchaseContext, txHash: Hex): Promise<NextResponse> {
  const ok = await verifyRedeem({ txHash, orderId: ctx.orderId, from: ctx.wallet });
  if (!ok) {
    return NextResponse.json({ error: "Could not verify the on-chain ESMS burn.", code: "verify_failed" }, { status: 502 });
  }
  return finishGrant(ctx, { txHash });
}

async function settleSponsoredBurn(ctx: PurchaseContext, sig: Hex, deadline: bigint): Promise<NextResponse> {
  let burnTx: Hex;
  try {
    burnTx = await redeemEsmsFor({ from: ctx.wallet, orderId: ctx.orderId, amounts: ctx.amounts, deadline, sig });
  } catch (err) {
    _logger.error("[api/shop/purchase] sponsored burn failed:", err);
    return NextResponse.json({ error: "On-chain ESMS burn failed.", code: "burn_failed", retryable: true }, { status: 502 });
  }
  // Never grant on an unverified send: require the {Redeemed} event for this
  // exact order id. A receipt timeout is safe to retry because redeemedOrders
  // reconciles at the top of the next attempt.
  let burned = false;
  try {
    burned = await verifyRedeem({ txHash: burnTx, orderId: ctx.orderId, from: ctx.wallet });
  } catch (err) {
    _logger.error("[api/shop/purchase] burn receipt verification failed:", err);
  }
  if (!burned) {
    return NextResponse.json(
      { error: "The on-chain ESMS burn did not confirm. Nothing was granted.", code: "burn_unconfirmed", retryable: true, txHash: burnTx },
      { status: 502 },
    );
  }
  return finishGrant(ctx, { txHash: burnTx });
}

async function runPurchase(
  ctx: PurchaseContext,
  body: ParsedEconomyShopPurchaseRequest,
): Promise<NextResponse> {
  if (await alreadyRedeemed(ctx.orderId)) return finishGrant(ctx, { reconciled: true });
  const txHash = asTxHash(body.txHash);
  if (txHash) return settleClientBurn(ctx, txHash);
  if (!redeemerConfigured()) {
    return NextResponse.json({ error: "ESMS settlement wallet not configured.", code: "redeemer_unconfigured" }, { status: 503 });
  }
  // Liveness: fail fast if the chain RPC is unreachable, before handing the
  // buyer a challenge they couldn't settle anyway.
  try {
    await readEsmsBalances(ctx.wallet);
  } catch {
    return NextResponse.json({ error: "Could not read on-chain ESMS balance.", code: "balance_unavailable" }, { status: 502 });
  }
  const sig = asSignature(body.signature);
  if (!sig || body.deadline === undefined) return signChallenge(ctx);
  return settleSponsoredBurn(ctx, sig, BigInt(String(body.deadline)));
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
  const ctx = await buildContext(user, item, gate);
  if (ctx instanceof NextResponse) return ctx;
  return runPurchase(ctx, body);
}
