"use client";

/**
 * TokenGate's state: access, the server's price quote, and the purchase.
 *
 * The price is the one `GET /api/economy/purchase` quotes for this user
 * (`item.liveCost`, src/lib/economy/purchaseQuote.ts), which is the price a
 * purchase debits. A purchase sends it back as `maxCost`, so the server
 * refuses, and re-quotes, a price that rose after it was shown. With no
 * quote shown it sends zero, so the server quotes before charging anything.
 *
 * @file src/components/economy/useTokenGate.ts
 */

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { parseTokenGateResponse, type TokenGateResponse } from "@/components/economy/tokenGateParser";
import { readJson } from "@/lib/api/json";
import type { Coins } from "@/lib/economy/purchaseQuote";

const NOTHING_SHOWN: Coins = { spirit: 0, essence: 0, matter: 0, substance: 0 };

export interface TokenGateState {
  checking: boolean;
  unlocked: boolean;
  /** The server's quote for this user; null until one arrives. */
  price: Coins | null;
  purchasing: boolean;
  error: string | null;
  purchase: () => Promise<void>;
}

interface GateAccess {
  checking: boolean;
  unlocked: boolean;
  isOneTime: boolean;
  price: Coins | null;
}

/** What a purchase answer means for the gate. */
export type PurchaseOutcome =
  | { kind: "bought" }
  | { kind: "owned" }
  | { kind: "refused"; message: string; requote: Coins | null };

export function purchaseOutcome(data: TokenGateResponse): PurchaseOutcome {
  if (data.success) return { kind: "bought" };
  if (data.reason === "already_owned") return { kind: "owned" };
  const requote = data.reason === "price_changed" ? (data.liveCost ?? null) : null;
  return { kind: "refused", message: data.message ?? "Purchase failed", requote };
}

async function readAccess(shopItemSlug: string): Promise<TokenGateResponse | null> {
  const res = await fetch(`/api/economy/purchase?shopItemSlug=${encodeURIComponent(shopItemSlug)}`, {
    credentials: "include",
  });
  if (!res.ok) return null;
  return readJson(res, { parse: parseTokenGateResponse });
}

async function postPurchase(shopItemSlug: string, maxCost: Coins): Promise<TokenGateResponse> {
  const res = await fetch("/api/economy/purchase", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ shopItemSlug, maxCost }),
  });
  return readJson(res, { parse: parseTokenGateResponse });
}

function useGateAccess(shopItemSlug: string): [GateAccess, Dispatch<SetStateAction<GateAccess>>] {
  const [access, setAccess] = useState<GateAccess>({ checking: true, unlocked: false, isOneTime: false, price: null });
  useEffect(() => {
    let mounted = true;
    readAccess(shopItemSlug)
      .then((data): void => {
        if (!mounted || !data?.success) return;
        setAccess({
          checking: false,
          unlocked: data.hasAccess === true,
          isOneTime: data.item?.isOneTime === true,
          price: data.item?.liveCost ?? null,
        });
      })
      // Best-effort check: stay locked, with no price shown.
      .catch((): undefined => undefined)
      .finally((): void => {
        if (mounted) setAccess((prev) => ({ ...prev, checking: false }));
      });
    return (): void => {
      mounted = false;
    };
  }, [shopItemSlug]);
  return [access, setAccess];
}

export function useTokenGate(shopItemSlug: string, onUnlocked?: () => void): TokenGateState {
  const [access, setAccess] = useGateAccess(shopItemSlug);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { price, isOneTime } = access;

  const purchase = useCallback(async (): Promise<void> => {
    setPurchasing(true);
    setError(null);
    try {
      const outcome = purchaseOutcome(await postPurchase(shopItemSlug, price ?? NOTHING_SHOWN));
      if (outcome.kind === "refused") {
        const { message, requote } = outcome;
        if (requote) setAccess((prev) => ({ ...prev, price: requote }));
        setError(message);
        return;
      }
      if (outcome.kind === "owned" || isOneTime) setAccess((prev) => ({ ...prev, unlocked: true }));
      if (outcome.kind === "bought") {
        if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(20);
        onUnlocked?.();
      }
    } catch {
      setError("Network error — please try again");
    } finally {
      setPurchasing(false);
    }
  }, [shopItemSlug, price, isOneTime, setAccess, onUnlocked]);

  return { checking: access.checking, unlocked: access.unlocked, price, purchasing, error, purchase };
}
