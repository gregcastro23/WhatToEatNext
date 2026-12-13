/**
 * /shop — the ESMS Bazaar.
 *
 * A Server Component so the route has its own document title and Open Graph
 * card. All storefront code (Privy, viem, the purchase flow) loads on the
 * client through ShopLoader's next/dynamic({ ssr: false }).
 */

import ShopLoader from "./ShopLoader";
import type { Metadata } from "next";
import type { JSX } from "react";

const DESCRIPTION =
  "The Alchemist's Bazaar: spend claimed on-chain ESMS on unlocks, watch the live Elemental Exchange Index, and find where recipe NFTs are minted.";

export const metadata: Metadata = {
  title: "ESMS Bazaar",
  description: DESCRIPTION,
  alternates: { canonical: "/shop" },
  openGraph: {
    title: "The Alchemist's Bazaar · ESMS Bazaar",
    description: DESCRIPTION,
    url: "/shop",
    type: "website",
  },
};

export default function ShopPage(): JSX.Element {
  return <ShopLoader />;
}
