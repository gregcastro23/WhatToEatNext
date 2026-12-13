"use client";

/**
 * Client-only loader for the Bazaar. ShopStorefront carries the page-scoped
 * PrivyProvider and viem chains; next/dynamic with `ssr: false` keeps them in
 * their own chunk, out of the /shop entry (scripts/check-route-sizes.cjs).
 */

import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import type { JSX } from "react";

const ShopStorefront = dynamic(() => import("./ShopStorefront"), {
  ssr: false,
  loading: (): JSX.Element => (
    <div className="mx-auto flex min-h-[60vh] max-w-[920px] flex-col items-center justify-center gap-3 px-4">
      <Loader2 className="h-8 w-8 animate-spin text-violet-400" aria-hidden="true" />
      <p className="m-0 text-[13.5px] text-slate-300">Entering the ESMS Bazaar…</p>
    </div>
  ),
});

export default function ShopLoader(): JSX.Element {
  return <ShopStorefront />;
}
