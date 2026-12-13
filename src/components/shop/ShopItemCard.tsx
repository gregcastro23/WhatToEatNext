import { BadgeCheck, Flame, Loader2 } from "lucide-react";
import Link from "next/link";
import { CostRow } from "./CostRow";
import { isZeroCost, type BuyBlocker, type CoinAmounts, type ShopItem } from "./shopModel";
import { PHASE_LABEL, type BuyPhase } from "./shopPurchaseClient";
import { SHOP_CARD, SHOP_CHIP, SHOP_LINK, SHOP_PRIMARY_BUTTON } from "./shopStyles";
import { SHOP_LOGIN_HREF } from "./ShopWalletStrip";
import type { JSX } from "react";

/** Why the button is off, said on the card itself (not in a tooltip). */
const BLOCKER_REASON: Readonly<Record<Exclude<BuyBlocker, "owned" | "coming-soon">, { text: string; href?: string; cta?: string }>> = {
  "signed-out": { text: "Sign in to buy with your claimed ESMS.", href: SHOP_LOGIN_HREF, cta: "Sign in" },
  "status-unavailable": { text: "Your wallet balances couldn't be read. Retry above." },
  unconfigured: { text: "On-chain purchases aren't configured on this server yet." },
  "no-wallet": { text: "Link a wallet to buy.", href: "/account", cta: "Go to Account" },
  "balance-unreadable": { text: "Your on-chain balance couldn't be read right now. Try again shortly." },
  short: { text: "Not enough claimed ESMS on-chain.", href: "/vessel", cta: "Claim in your Vessel" },
  busy: { text: "Another purchase is in progress." },
};

interface ShopItemCardProps {
  item: ShopItem;
  blocker: BuyBlocker | null;
  /** This item's purchase phase while it is being bought. */
  phase: BuyPhase | null;
  onchain: CoinAmounts | null;
  onBuy: (item: ShopItem) => void;
}

function ComingSoon({ reasonId }: { reasonId: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="w-fit rounded-full border border-amber-300/40 bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-100">
        Coming soon
      </span>
      <p id={reasonId} className="m-0 text-xs leading-relaxed text-slate-400">
        Not redeemable on-chain yet, so nothing can be burned for it.
      </p>
    </div>
  );
}

function BuyButton({ item, blocker, phase, onBuy, reasonId }: ShopItemCardProps & { reasonId: string }): JSX.Element {
  const reason = blocker === null || blocker === "owned" || blocker === "coming-soon" ? null : BLOCKER_REASON[blocker];
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => onBuy(item)}
        disabled={blocker !== null || phase !== null}
        aria-describedby={reason ? reasonId : undefined}
        className={`${SHOP_PRIMARY_BUTTON} w-full`}
      >
        {phase ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            {PHASE_LABEL[phase]}…
          </>
        ) : (
          <>
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Burn to buy
          </>
        )}
      </button>
      {reason ? (
        <p id={reasonId} className="m-0 text-xs leading-relaxed text-slate-300">
          {reason.text}{" "}
          {reason.href && reason.cta ? (
            <Link href={reason.href} className={SHOP_LINK}>
              {reason.cta} →
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

function CardAction(props: ShopItemCardProps & { reasonId: string }): JSX.Element {
  if (props.blocker === "owned") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] text-emerald-300">
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Owned
      </span>
    );
  }
  if (props.blocker === "coming-soon") return <ComingSoon reasonId={props.reasonId} />;
  return <BuyButton {...props} />;
}

export function ShopItemCard(props: ShopItemCardProps): JSX.Element {
  const { item, onchain } = props;
  const titleId = `shop-item-${item.slug}`;
  const reasonId = `${titleId}-reason`;
  return (
    <article aria-labelledby={titleId} className={`${SHOP_CARD} flex flex-col gap-3`}>
      <header className="flex items-start justify-between gap-2">
        <h3 id={titleId} className="m-0 text-[15px] font-semibold leading-snug text-slate-100">
          {item.title}
        </h3>
        <span className={SHOP_CHIP}>{item.category.toUpperCase()}</span>
      </header>
      {item.description ? (
        <p className="m-0 text-[13px] leading-relaxed text-slate-300">{item.description}</p>
      ) : null}
      <div className="mt-auto flex flex-col gap-2.5">
        {isZeroCost(item.baseCost) ? (
          <span className="w-fit rounded-full border border-slate-400/40 px-2.5 py-0.5 text-xs text-slate-200">
            Pricing TBA
          </span>
        ) : (
          <CostRow cost={item.baseCost} compare={onchain} />
        )}
        <CardAction {...props} reasonId={reasonId} />
      </div>
    </article>
  );
}
