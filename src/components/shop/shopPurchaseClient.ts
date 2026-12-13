/**
 * The two-step /shop purchase protocol as plain async functions: ask for a
 * challenge (or a settled outcome), sign it with the Privy embedded wallet,
 * submit the burn, and turn each server answer into a notice. The hook
 * (useShopPurchase) owns React state; this module owns the wire.
 */

import { readJson } from "@/lib/api/json";
import {
  ShopPurchaseResponseSchema,
  ShopPurchaseSettleResponseSchema,
  type ShopPurchaseResponseWire,
  type ShopPurchaseSettleResponseWire,
  type SignChallengeWire,
} from "@/lib/validation/shopResponseSchemas";

export type BuyPhase = "preparing" | "signing" | "burning" | "reconciling";

/** Lifecycle wording, announced in the page's aria-live status region. */
export const PHASE_LABEL: Readonly<Record<BuyPhase, string>> = {
  preparing: "Preparing",
  signing: "Awaiting signature",
  burning: "Burning on-chain",
  reconciling: "Reconciling entitlement",
};

export interface PurchaseNotice {
  kind: "ok" | "err" | "pending";
  text: string;
  txUrl: string | null;
  /** Set when retrying is safe and useful; the retry reuses the same order. */
  retrySlug: string | null;
}

export interface PurchaseBody {
  itemId: string;
  nonce?: string;
  signature?: string;
  deadline?: string;
}

/** The slice of an EIP-1193 provider the signing step uses. */
export interface Eip1193Like {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

const ENDPOINT = "/api/economy/shop/purchase";

async function post(body: PurchaseBody): Promise<Response> {
  return fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Step 1 (or a retry): a sign challenge, or an outcome that needs no signature. */
export async function requestPurchase(body: PurchaseBody): Promise<ShopPurchaseResponseWire> {
  return readJson(await post(body), { parse: (x) => ShopPurchaseResponseSchema.parse(x) });
}

/** Step 2: submit the signed authorization; the server burns and grants. */
export async function settlePurchase(body: PurchaseBody): Promise<ShopPurchaseSettleResponseWire> {
  return readJson(await post(body), { parse: (x) => ShopPurchaseSettleResponseSchema.parse(x) });
}

const EIP712_DOMAIN = [
  { name: "name", type: "string" },
  { name: "version", type: "string" },
  { name: "chainId", type: "uint256" },
  { name: "verifyingContract", type: "address" },
];

function isHexSignature(value: unknown): value is `0x${string}` {
  return typeof value === "string" && /^0x[0-9a-fA-F]+$/.test(value);
}

/** The wallet the server challenged; the signature must come from it. */
export function challengeSigner(challenge: SignChallengeWire): string {
  const { from } = challenge.message;
  return typeof from === "string" ? from : "";
}

/**
 * eth_signTypedData_v4 needs the EIP712Domain type beside the challenge's
 * primary type. The result is checked at runtime, not asserted.
 */
export async function signRedeemChallenge(
  provider: Eip1193Like,
  address: string,
  challenge: SignChallengeWire,
): Promise<`0x${string}`> {
  const typedData = { ...challenge, types: { EIP712Domain: EIP712_DOMAIN, ...challenge.types } };
  const signature = await provider.request({
    method: "eth_signTypedData_v4",
    params: [address, JSON.stringify(typedData)],
  });
  if (!isHexSignature(signature)) throw new Error("The wallet returned no signature.");
  return signature;
}

const CODE_MESSAGES: ReadonlyMap<string, string> = new Map([
  ["no_wallet", "Link your wallet on the Account page first. Nothing was spent."],
  ["onchain_unconfigured", "On-chain purchases aren't configured on this server yet."],
  ["redeemer_unconfigured", "On-chain purchases aren't configured on this server yet."],
  ["item_not_fulfillable", "This item can't be bought on-chain yet. Nothing was spent."],
  ["item_unavailable", "This item is no longer on sale. Nothing was spent."],
  ["balance_unavailable", "Couldn't reach the chain to check your balance. Nothing was spent."],
]);

type Outcome = ShopPurchaseResponseWire | ShopPurchaseSettleResponseWire;

function successText(title: string, res: Outcome): string {
  if ("alreadyOwned" in res && res.alreadyOwned === true) return `${title} is already yours.`;
  if (res.reconciled === true) return `${title} unlocked. Your earlier burn was reconciled.`;
  return `${title} acquired. ESMS burned on-chain.`;
}

/**
 * The notice for a settled answer, or null when the answer is a sign
 * challenge the caller should continue with.
 */
export function describeOutcome(
  item: { slug: string; title: string },
  res: Outcome,
  explorerBaseUrl: string | null,
): PurchaseNotice | null {
  const txUrl =
    res.txHash !== undefined && explorerBaseUrl !== null ? `${explorerBaseUrl}/tx/${res.txHash}` : null;
  if (res.ok === true) return { kind: "ok", text: successText(item.title, res), txUrl, retrySlug: null };
  if (res.entitlementPending === true) {
    const text = `Your burn for ${item.title} is confirmed on-chain, but the unlock didn't record. Retry to finish; nothing will be burned again.`;
    return { kind: "pending", text, txUrl, retrySlug: item.slug };
  }
  if ("mode" in res && res.mode === "sign") return null;
  if (res.retryable === true) {
    const text = "The burn didn't confirm. Retry: the same order can never be charged twice.";
    return { kind: "err", text, txUrl, retrySlug: item.slug };
  }
  const known = res.code === undefined ? undefined : CODE_MESSAGES.get(res.code);
  const text = known ?? res.error ?? "Purchase failed. Nothing was spent; try again.";
  return { kind: "err", text, txUrl, retrySlug: null };
}

/**
 * A thrown error, read by the phase it interrupted. The phase decides first:
 * once a signature exists, no wallet prompt is left to decline, so even an
 * error that says "cancelled" (an interrupted fetch in WebKit) may hide a burn.
 */
export function failureNotice(err: unknown, phase: BuyPhase, slug: string): PurchaseNotice {
  if (phase === "burning" || phase === "reconciling") {
    const text = "We lost contact during the burn, so its outcome is unknown. Retry to reconcile; the same order can never be charged twice.";
    return { kind: "pending", text, txUrl: null, retrySlug: slug };
  }
  const message = err instanceof Error ? err.message : "";
  if (/reject|denied|cancell?ed/i.test(message)) {
    return { kind: "err", text: "Signature declined. Nothing was spent.", txUrl: null, retrySlug: null };
  }
  return { kind: "err", text: "Network error. Nothing was spent; try again.", txUrl: null, retrySlug: null };
}
