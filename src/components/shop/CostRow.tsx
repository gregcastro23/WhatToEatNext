import type { CoinAmounts } from "./shopModel";
import type { JSX } from "react";

const COINS: ReadonlyArray<{ key: keyof CoinAmounts; symbol: string; label: string; tone: string }> = [
  { key: "spirit", symbol: "🝇", label: "Spirit", tone: "text-amber-300" },
  { key: "essence", symbol: "🝑", label: "Essence", tone: "text-sky-300" },
  { key: "matter", symbol: "🝙", label: "Matter", tone: "text-emerald-300" },
  { key: "substance", symbol: "🝉", label: "Substance", tone: "text-purple-300" },
];

export function formatCoins(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

interface CostRowProps {
  cost: CoinAmounts;
  /** Highlight axes this balance can't cover. */
  compare?: CoinAmounts | null;
  /** Show zero axes too (balances); costs hide them. */
  showZero?: boolean;
}

/**
 * Each glyph and its number form one unbreakable pair, so a narrow screen
 * wraps between coins, never between a coin and its amount.
 */
export function CostRow({ cost, compare = null, showZero = false }: CostRowProps): JSX.Element {
  const coins = COINS.filter((c) => showZero || cost[c.key] > 0);
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0">
      {coins.map((c) => {
        const short = compare !== null && compare[c.key] < cost[c.key];
        return (
          <li key={c.key} className="inline-flex items-center gap-1 whitespace-nowrap text-[13px]">
            <span className={c.tone} aria-hidden="true">
              {c.symbol}
            </span>
            <span className="sr-only">{c.label}</span>
            <span className={`font-mono ${short ? "text-red-300" : "text-slate-100"}`}>
              {formatCoins(cost[c.key])}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
