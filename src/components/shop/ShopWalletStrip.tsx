import Link from "next/link";
import { CostRow } from "./CostRow";
import { SHOP_CARD, SHOP_LINK, SHOP_META, SHOP_PRIMARY_BUTTON, SHOP_SECONDARY_BUTTON } from "./shopStyles";
import type { CoinAmounts, OnchainStatus } from "./shopModel";
import type { JSX } from "react";

export const SHOP_LOGIN_HREF = "/login?callbackUrl=/shop";

interface ShopWalletStripProps {
  authenticated: boolean;
  status: OnchainStatus | null;
  statusError: boolean;
  privyReady: boolean;
  privyAuthenticated: boolean;
  onUnlockSigning: () => void;
  onRetry: () => void;
}

function SignedOutBanner(): JSX.Element {
  return (
    <section aria-label="Sign in to buy" className={`${SHOP_CARD} mb-5 flex flex-wrap items-center justify-between gap-4`}>
      <p className="m-0 max-w-prose text-sm leading-relaxed text-slate-300">
        Browse the stalls freely. Sign in to see your ESMS and burn it for unlocks.
      </p>
      <Link href={SHOP_LOGIN_HREF} className={SHOP_PRIMARY_BUTTON}>
        Sign in to buy
      </Link>
    </section>
  );
}

function BalanceColumn(props: {
  label: string;
  hint: string;
  amounts: CoinAmounts | null;
  empty: string;
}): JSX.Element {
  const { label, hint, amounts, empty } = props;
  return (
    <div>
      <div className={`${SHOP_META} mb-1.5`}>{label}</div>
      {amounts ? <CostRow cost={amounts} showZero /> : <span className="text-[13px] text-slate-300">{empty}</span>}
      <p className="mb-0 mt-1.5 text-xs leading-relaxed text-slate-400">{hint}</p>
    </div>
  );
}

/**
 * A null on-chain balance means "no wallet", "chain not configured" or "the
 * RPC read failed", never zero, so the strip names the case, not a 0.
 */
function spendableEmptyText(status: OnchainStatus | null): string {
  if (!status) return "Balance unavailable.";
  if (!status.walletLinked) return "No wallet linked yet.";
  return "On-chain balance unavailable right now.";
}

/**
 * Both balances side by side: what the visitor has EARNED (off-chain ledger)
 * and what they can SPEND here (claimed on-chain ESMS). A purchase burns only
 * the second, so the strip says how one becomes the other and links to the
 * Vessel (claim) and Account (wallet) surfaces.
 */
export function ShopWalletStrip(props: ShopWalletStripProps): JSX.Element {
  const { authenticated, status, statusError, privyReady, privyAuthenticated, onUnlockSigning, onRetry } = props;
  if (!authenticated) return <SignedOutBanner />;
  const walletLinked = status?.walletLinked === true;
  const spendable = status?.walletLinked === true ? status.onchain : null;
  return (
    <section aria-labelledby="shop-wallet-heading" className={`${SHOP_CARD} mb-5`}>
      <h2 id="shop-wallet-heading" className="sr-only">
        Your ESMS balances
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <BalanceColumn
          label="Earned · off-chain"
          hint="Earned from cooking and quests. Claim it on-chain to spend it here."
          amounts={status ? status.offchain : null}
          empty="Balance unavailable."
        />
        <BalanceColumn
          label="Spendable · on-chain"
          hint="Claimed ESMS in your wallet. Each purchase burns from here."
          amounts={spendable}
          empty={spendableEmptyText(status)}
        />
      </div>
      {statusError ? (
        <p className="mb-0 mt-4 flex flex-wrap items-center gap-3 text-[13px] text-amber-200">
          Couldn&apos;t read your wallet balances.
          <button type="button" onClick={onRetry} className={SHOP_SECONDARY_BUTTON}>
            Retry
          </button>
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        <Link href="/vessel" className={SHOP_LINK}>
          Claim earned ESMS in your Vessel →
        </Link>
        <Link href="/account" className={SHOP_LINK}>
          {walletLinked ? "Wallet & claims on Account →" : "Link a wallet on Account →"}
        </Link>
        {walletLinked && !privyAuthenticated ? (
          <button type="button" onClick={onUnlockSigning} disabled={!privyReady} className={SHOP_SECONDARY_BUTTON}>
            Unlock signing
          </button>
        ) : null}
      </div>
    </section>
  );
}
