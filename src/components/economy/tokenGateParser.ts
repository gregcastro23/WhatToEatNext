/**
 * Wire parser for `GET`/`POST /api/economy/purchase` as `TokenGate` reads it.
 *
 * The route answers `{ success: true, hasAccess, item: { isOneTime, liveCost },
 * … }` on success and `{ success: false, reason?, message, liveCost? }` on
 * every refusal (`liveCost` is the re-quote on a 409 `price_changed`).
 * `TokenGate` treats anything without `success === true` as "locked /
 * purchase failed" and never rejects a body, so this parser never throws on
 * an object: each field is kept only when it has the expected type, otherwise
 * it is simply absent. A price is kept only whole — four finite, non-negative
 * amounts — so the gate never shows a price it could not have been quoted.
 *
 * @file src/components/economy/tokenGateParser.ts
 */

import { isJsonRecord } from "@/lib/api/json";
import type { Coins } from "@/lib/economy/purchaseQuote";

export interface TokenGateItem {
  isOneTime?: boolean;
  /** The server's live quote for this user: what a purchase debits. */
  liveCost?: Coins;
}

export interface TokenGateResponse {
  success?: boolean;
  hasAccess?: boolean;
  message?: string;
  /** Why a purchase was refused, e.g. `price_changed` or `already_owned`. */
  reason?: string;
  /** The new quote that comes with a 409 `price_changed`. */
  liveCost?: Coins;
  item?: TokenGateItem;
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function parseCoins(value: unknown): Coins | null {
  if (!isJsonRecord(value)) return null;
  const { spirit, essence, matter, substance } = value;
  if (!isAmount(spirit) || !isAmount(essence) || !isAmount(matter) || !isAmount(substance)) return null;
  return { spirit, essence, matter, substance };
}

function parseItem(item: Record<string, unknown>): TokenGateItem {
  const { isOneTime, liveCost } = item;
  const price = parseCoins(liveCost);
  return {
    ...(typeof isOneTime === "boolean" ? { isOneTime } : {}),
    ...(price ? { liveCost: price } : {}),
  };
}

/** `parse` for `readJson`. A non-object body parses to `{}` (no `success`). */
export function parseTokenGateResponse(value: unknown): TokenGateResponse {
  if (!isJsonRecord(value)) return {};
  const { success, hasAccess, message, reason, liveCost, item } = value;
  const requote = parseCoins(liveCost);
  return {
    ...(typeof success === "boolean" ? { success } : {}),
    ...(typeof hasAccess === "boolean" ? { hasAccess } : {}),
    ...(typeof message === "string" ? { message } : {}),
    ...(typeof reason === "string" ? { reason } : {}),
    ...(requote ? { liveCost: requote } : {}),
    ...(isJsonRecord(item) ? { item: parseItem(item) } : {}),
  };
}
