/**
 * Client-safe mint helpers — fetch wrappers only (NO server imports, so this is
 * safe in client bundles). Used by the Promotion mint panel and the recipe
 * builder's "Mint as NFT" action.
 */

import { readJson, safeReadJson } from "@/lib/api/json";
import {
  MintQuoteResponseSchema,
  MintWireResponseSchema,
} from "@/lib/validation/serviceResponseSchemas";
import type { CoinAmounts } from "./types";

export interface MintQuoteResult {
  enabled: boolean;
  fingerprint: { aSharp: number; totals: CoinAmounts };
  quote: { liveCost: CoinAmounts; swap: { rulingHourPlanet: string } };
}

export interface MintResult {
  ok: boolean;
  status?: "pending_chain" | "minting" | "minted" | "failed";
  pending?: boolean;
  cost?: CoinAmounts;
  weightedToCoin?: string | null;
  contentHash?: string;
  error?: string;
  /** False when a failed mint could not confirm that it refunded the debit. */
  refunded?: boolean;
  /** Why a failed mint failed, as the server names it (e.g. `already-registered`). */
  reason?: string;
  httpStatus: number;
}

const coinSum = (c: CoinAmounts) => c.spirit + c.essence + c.matter + c.substance;
export const totalEsms = coinSum;

/** Quote the cost of minting an arbitrary recipe (read-only). */
export async function quoteRecipeMint(recipe: unknown): Promise<MintQuoteResult | null> {
  try {
    const res = await fetch("/api/recipes/mint-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipe }),
    });
    if (!res.ok) return null;
    return await readJson(res, { parse: MintQuoteResponseSchema.parse });
  } catch {
    return null;
  }
}

/** Mint a recipe (backend-sponsored). Spends ESMS; returns a structured result. */
export async function mintRecipe(recipe: unknown): Promise<MintResult> {
  try {
    const res = await fetch("/api/recipes/mint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipe }),
    });
    const data = await safeReadJson(
      res,
      { error: "network_error" },
      { parse: MintWireResponseSchema.parse },
    );
    return {
      ok: res.ok,
      httpStatus: res.status,
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.pending !== undefined ? { pending: data.pending } : {}),
      ...(data.cost !== undefined ? { cost: data.cost } : {}),
      ...(data.weightedToCoin !== undefined ? { weightedToCoin: data.weightedToCoin } : {}),
      ...(data.contentHash !== undefined ? { contentHash: data.contentHash } : {}),
      ...(data.error !== undefined ? { error: data.error } : {}),
      ...(typeof data.refunded === "boolean" ? { refunded: data.refunded } : {}),
      ...(typeof data.reason === "string" ? { reason: data.reason } : {}),
    };
  } catch {
    return { ok: false, httpStatus: 0, error: "network_error" };
  }
}

/** Human message for a mint result. */
export function mintResultMessage(r: MintResult): string {
  if (r.ok) {
    if (r.pending) return "Recipe locked in! Its NFT mints on-chain when the protocol goes live on Base.";
    if (r.status === "minted") return "Minted on-chain! 🎉";
    if (r.status === "minting") return "Your mint is on its way — the NFT will appear on-chain shortly.";
    return "Mint recorded.";
  }
  if (r.refunded === false) {
    return "Couldn't mint, and we couldn't confirm your ESMS were returned. Please contact support.";
  }
  // Content registered on-chain to someone else can never be minted here: a retry only debits and refunds again.
  if (r.reason === "already-registered") {
    return "That recipe's content is already registered on-chain, so it can't be minted again. Your ESMS were returned.";
  }
  switch (r.httpStatus) {
    case 0: return "Network hiccup — check your connection and try again.";
    case 400:
    case 422: return "That recipe can't be minted as-is — try regenerating it.";
    case 401: return "Sign in to mint a recipe NFT.";
    case 402: return r.cost ? `Not enough ESMS — minting costs ${coinSum(r.cost).toFixed(2)} across all four coins.` : "Not enough ESMS to mint.";
    // The 409 answers for a row of any status: a queued or sent mint is not yet "minted".
    case 409:
      if (r.status === "pending_chain" || r.status === "minting") return "This recipe's mint is already in progress — it can take up to an hour to finish.";
      if (r.status === "failed") return "An earlier attempt to mint this recipe didn't finish. Please contact support.";
      return "This exact recipe has already been minted.";
    case 503: return "Minting isn't available right now. Please try again shortly.";
    // The platform ended the request after the ESMS were taken and the mint was recorded: it may still finish.
    case 502:
    case 504: return "We couldn't confirm your mint. If your ESMS were spent it will finish on its own: check back in a few minutes before trying again.";
    // An unconfirmed refund is handled above.
    default: return "Couldn't mint right now — your ESMS weren't spent. Please try again shortly.";
  }
}
