/**
 * The copy for a generation the caller's balance cannot pay for.
 *
 * @file src/app/api/generate-cosmic-recipe/insufficientTokensMessage.ts
 */

import type { AutoSwapRefusal } from "@/lib/economy/swappingBridge";

interface Basket {
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

const AXIS_LABEL = [
  ["spirit", "Spirit"],
  ["essence", "Essence"],
  ["matter", "Matter"],
  ["substance", "Substance"],
] as const;

/** "2.50 Spirit, 2.50 Essence, 2.50 Matter and 2.50 Substance" — every axis, not two. */
function describeBasket(costs: Basket): string {
  const parts = AXIS_LABEL.map(([key, label]) => `${costs[key].toFixed(2)} ${label}`);
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** The 402 copy, honest about whether the bridge tried and why it could not help. */
export function insufficientTokensMessage(costs: Basket, bridge: AutoSwapRefusal | undefined): string {
  const base = `You have generated your free recipe for today. Generating another costs ${describeBasket(costs)}.`;
  const why =
    bridge?.reason === "rates_unavailable"
      ? " Live exchange rates are unavailable right now, so your surplus coins could not be swapped to cover it."
      : bridge
        ? " Your combined balance cannot cover that, even after swapping surplus coins at live rates."
        : "";
  return `${base}${why} Earn more via the daily Cosmic Yield or complete quests.`;
}
