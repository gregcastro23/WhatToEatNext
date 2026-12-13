import { useMemo, useState } from "react";
import { RecipeMintPromoCard } from "./RecipeMintPromoCard";
import { ShopCategoryFilter } from "./ShopCategoryFilter";
import { ShopItemCard } from "./ShopItemCard";
import {
  buyBlocker,
  countByAvailability,
  countByCategory,
  filterItems,
  type AvailabilityFilter,
  type BuyContext,
  type CategoryFilter,
  type CoinAmounts,
  type OnchainStatus,
  type ShopItem,
} from "./shopModel";
import { SHOP_CARD } from "./shopStyles";
import { ShopWalletStrip } from "./ShopWalletStrip";
import type { BuyingState } from "./useShopPurchase";
import type { JSX } from "react";

export interface ShopMarketProps {
  items: ShopItem[];
  authenticated: boolean;
  status: OnchainStatus | null;
  statusError: boolean;
  privyReady: boolean;
  privyAuthenticated: boolean;
  buying: BuyingState | null;
  isResumable: (slug: string) => boolean;
  onBuy: (item: ShopItem) => void;
  onUnlockSigning: () => void;
  onRetryStatus: () => void;
}

interface MarketGridProps {
  visible: ShopItem[];
  total: number;
  ctx: BuyContext;
  buying: BuyingState | null;
  onchain: CoinAmounts | null;
  showMintCard: boolean;
  onBuy: (item: ShopItem) => void;
}

function MarketGrid(props: MarketGridProps): JSX.Element {
  const { visible, total, ctx, buying, onchain, showMintCard, onBuy } = props;
  if (total === 0) {
    return (
      <p className={`${SHOP_CARD} m-0 text-sm text-slate-300`}>The stalls are empty right now. Check back soon.</p>
    );
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
      {showMintCard ? <RecipeMintPromoCard /> : null}
      {visible.map((item) => (
        <ShopItemCard
          key={item.slug}
          item={item}
          blocker={buyBlocker(item, ctx)}
          phase={buying?.slug === item.slug ? buying.phase : null}
          onchain={onchain}
          onBuy={onBuy}
        />
      ))}
      {visible.length === 0 ? (
        <p className="col-span-full m-0 text-sm text-slate-300">No stalls match these filters.</p>
      ) : null}
    </div>
  );
}

/** Wallet strip, configuration warning, filters and the stall grid. */
export function ShopMarket(props: ShopMarketProps): JSX.Element {
  const { items, authenticated, status, buying, onBuy } = props;
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [availability, setAvailability] = useState<AvailabilityFilter>("all");
  const visible = useMemo(() => filterItems(items, category, availability), [items, category, availability]);
  const categoryCounts = useMemo(() => countByCategory(items, availability), [items, availability]);
  const availabilityCounts = useMemo(() => countByAvailability(items, category), [items, category]);
  const ctx: BuyContext = {
    authenticated,
    status,
    busySlug: buying ? buying.slug : null,
    isResumable: props.isResumable,
  };
  return (
    <>
      <ShopWalletStrip
        authenticated={authenticated}
        status={status}
        statusError={props.statusError}
        privyReady={props.privyReady}
        privyAuthenticated={props.privyAuthenticated}
        onUnlockSigning={props.onUnlockSigning}
        onRetry={props.onRetryStatus}
      />
      {status && !status.configured ? (
        <p className="mb-5 mt-0 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[13px] text-amber-100">
          On-chain commerce isn&apos;t configured on this server yet, so the Bazaar is browse-only.
        </p>
      ) : null}
      <h2 className="sr-only">Stalls</h2>
      <ShopCategoryFilter
        category={category}
        availability={availability}
        categoryCounts={categoryCounts}
        availabilityCounts={availabilityCounts}
        onCategory={setCategory}
        onAvailability={setAvailability}
      />
      <MarketGrid
        visible={visible}
        total={items.length}
        ctx={ctx}
        buying={buying}
        onchain={status ? status.onchain : null}
        showMintCard={availability === "all" && (category === "all" || category === "feature")}
        onBuy={onBuy}
      />
    </>
  );
}
