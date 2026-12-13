"use client";

/**
 * /shop — the ESMS Bazaar storefront (client).
 *
 * The on-chain spend surface: an item is bought by BURNING the buyer's
 * claimed soulbound ESMS (EsmsToken.redeemFor on Base); the burn is the
 * payment. The catalog is public; signing in adds the wallet strip (earned
 * off-chain vs spendable on-chain ESMS) and the Burn buttons. The protocol
 * lives in src/components/shop/ (useShopPurchase + shopPurchaseClient).
 *
 * PrivyProvider is scoped HERE (like /account) so the web3 SDK stays out of
 * every other route's bundle; ShopLoader keeps this module behind
 * next/dynamic({ ssr: false }).
 */

import { PrivyProvider, usePrivy, useWallets } from "@privy-io/react-auth";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, type JSX } from "react";
import { base, baseSepolia } from "viem/chains";
import LivePriceTicker from "@/components/economy/LivePriceTicker";
import { ShopMarket } from "@/components/shop/ShopMarket";
import type { ShopItem } from "@/components/shop/shopModel";
import { ShopStatus } from "@/components/shop/ShopStatus";
import { SHOP_CARD, SHOP_SECONDARY_BUTTON } from "@/components/shop/shopStyles";
import { useShopCatalog, type ShopCatalogState } from "@/components/shop/useShopCatalog";
import { useShopPurchase, type BuyingState } from "@/components/shop/useShopPurchase";

const configuredAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
const PRIVY_APP_ID =
  configuredAppId !== undefined && configuredAppId !== "" ? configuredAppId : "cmi9t84qs00acl80dam2j8195";

function withTestnet<T extends typeof base | typeof baseSepolia>(chain: T): T & { testnet: boolean } {
  return { ...chain, testnet: Boolean(chain.testnet) };
}

const ESMS_CHAIN = withTestnet(process.env.NEXT_PUBLIC_ESMS_CHAIN === "base" ? base : baseSepolia);
const BASE_CHAIN = withTestnet(base);

function ShopHeader(): JSX.Element {
  return (
    <>
      <Link
        href="/"
        className="mb-4 inline-flex w-fit items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-slate-300 hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
        RETURN HOME
      </Link>
      <header className="mb-7">
        <p className="mb-2 mt-0 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-violet-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          ESMS BAZAAR · {ESMS_CHAIN.name.toUpperCase()}
          {ESMS_CHAIN.testnet ? " · TESTNET" : ""}
        </p>
        <h1 className="t-display m-0 text-4xl font-medium tracking-tight">The Alchemist&apos;s Bazaar</h1>
        <p className="mb-0 mt-2 max-w-[640px] text-sm leading-relaxed text-slate-300">
          Spend claimed on-chain ESMS. Each purchase burns soulbound tokens from your wallet: a gasless
          signature is your consent, and the burn is your receipt.
        </p>
      </header>
    </>
  );
}

interface ShopBodyProps {
  catalog: ShopCatalogState;
  privyReady: boolean;
  privyAuthenticated: boolean;
  buying: BuyingState | null;
  isResumable: (slug: string) => boolean;
  onBuy: (item: ShopItem) => void;
  onUnlockSigning: () => void;
}

/** Loading, a real error with Retry (never disguised as "restocking"), or the market. */
function ShopBody({ catalog, ...rest }: ShopBodyProps): JSX.Element {
  if (catalog.loading) {
    return (
      <div className={`${SHOP_CARD} flex items-center gap-2.5`} aria-busy="true">
        <Loader2 className="h-4 w-4 animate-spin text-violet-300" aria-hidden="true" />
        <span className="font-mono text-[13px] text-slate-300">Unfurling the market stalls…</span>
      </div>
    );
  }
  if (catalog.error !== null || catalog.items === null) {
    return (
      <div role="alert" className={`${SHOP_CARD} flex flex-wrap items-center justify-between gap-3`}>
        <p className="m-0 text-sm text-red-100">{catalog.error ?? "The Bazaar couldn't load."}</p>
        <button type="button" onClick={catalog.retry} className={SHOP_SECONDARY_BUTTON}>
          Retry
        </button>
      </div>
    );
  }
  return (
    <ShopMarket
      items={catalog.items}
      authenticated={catalog.authenticated}
      status={catalog.status}
      statusError={catalog.statusError}
      onRetryStatus={catalog.retry}
      {...rest}
    />
  );
}

function ShopInner(): JSX.Element {
  const { login, ready, authenticated: privyAuthenticated } = usePrivy();
  const { wallets } = useWallets();
  const catalog = useShopCatalog();
  const { items, status, refresh } = catalog;
  const signer = useMemo(() => wallets.find((w) => w.walletClientType === "privy"), [wallets]);
  const purchase = useShopPurchase({
    privyAuthenticated,
    login,
    signer,
    explorerBaseUrl: status ? status.chain.explorerBaseUrl : null,
    onSettled: refresh,
  });
  const { buy } = purchase;
  const onBuy = useCallback((item: ShopItem): void => {
    buy(item).catch(() => undefined);
  }, [buy]);
  const onRetryPurchase = useCallback((slug: string): void => {
    const item = items?.find((candidate) => candidate.slug === slug);
    if (item) onBuy(item);
  }, [items, onBuy]);
  const onUnlockSigning = useCallback((): void => login(), [login]);

  return (
    <div className="mx-auto max-w-[920px] px-4 pb-32 pt-16 text-slate-100 sm:px-6 min-[900px]:pb-20">
      <ShopHeader />
      {/* Elemental Exchange Index: public market context, shown before sign-in
          on purpose (anyone can see how the sky prices the four coins). ADR-011. */}
      <div className="mb-6">
        <LivePriceTicker variant="cards" />
      </div>
      <ShopStatus
        buying={purchase.buying}
        notice={purchase.notice}
        onRetry={onRetryPurchase}
        onDismiss={purchase.dismissNotice}
      />
      <ShopBody
        catalog={catalog}
        privyReady={ready}
        privyAuthenticated={privyAuthenticated}
        buying={purchase.buying}
        isResumable={purchase.isResumable}
        onBuy={onBuy}
        onUnlockSigning={onUnlockSigning}
      />
    </div>
  );
}

export default function ShopStorefront(): JSX.Element {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ["email", "google", "wallet"],
        embeddedWallets: {
          ethereum: { createOnLogin: "users-without-wallets" },
          solana: { createOnLogin: "off" },
        },
        defaultChain: ESMS_CHAIN,
        supportedChains: ESMS_CHAIN.id === BASE_CHAIN.id ? [BASE_CHAIN] : [ESMS_CHAIN, BASE_CHAIN],
        appearance: {
          theme: "dark",
          accentColor: "#805ad5",
          logo: "/alchm-icon-192.png",
        },
      }}
    >
      <ShopInner />
    </PrivyProvider>
  );
}
