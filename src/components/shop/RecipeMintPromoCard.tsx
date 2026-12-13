import Link from "next/link";
import { SHOP_CARD, SHOP_CHIP, SHOP_LINK } from "./shopStyles";
import type { JSX } from "react";

/**
 * Recipe NFT minting is not a stall: each mint is priced by the recipe's own
 * ESMS fingerprint at /api/recipes/mint, so its catalog row (0/0/0/0) never
 * appears in the burn grid. This card points to where minting happens.
 */
export function RecipeMintPromoCard(): JSX.Element {
  return (
    <article aria-labelledby="shop-recipe-mint" className={`${SHOP_CARD} flex flex-col gap-3 border-amber-300/25`}>
      <header className="flex items-start justify-between gap-2">
        <h3 id="shop-recipe-mint" className="m-0 text-[15px] font-semibold leading-snug text-slate-100">
          Recipe NFT minting
        </h3>
        <span className={SHOP_CHIP}>MINT</span>
      </header>
      <p className="m-0 text-[13px] leading-relaxed text-slate-300">
        Mint one of your recipes as an on-chain NFT. It isn&apos;t sold here: each mint is priced by
        the recipe&apos;s own ESMS fingerprint, live against the sky and your chart.
      </p>
      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
        <Link href="/recipe-builder" className={SHOP_LINK}>
          Build a recipe to mint →
        </Link>
        <Link href="/recipes" className={SHOP_LINK}>
          Browse recipes →
        </Link>
      </div>
    </article>
  );
}
