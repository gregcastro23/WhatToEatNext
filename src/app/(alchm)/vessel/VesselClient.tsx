"use client";

/**
 * Unified `/vessel` surface combining:
 * - Live ESMS holdings & daily Cosmic Yield (`TokenBalanceBar`)
 * - Cross-app Vessel ledger & inflow streams (`AlchmVesselKitchen`)
 * - On-chain Soulbound Token Vault & sponsored claim bridge (`OnchainEsmsPanel`)
 * - Lazy on-demand Privy wallet connect (`WalletConnectModal`) when unlinked
 * - Tool Token Costs catalog (`PRICED_TOOLS`)
 *
 * @file src/app/(alchm)/vessel/VesselClient.tsx
 */

import { Wallet } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState, type JSX } from "react";
import { OnchainEsmsPanel } from "@/components/account/OnchainEsmsPanel";
import { AlchmVesselKitchen } from "@/components/economy/AlchmVesselKitchen";
import { TokenBalanceBar } from "@/components/economy/TokenBalanceBar";
import { readJson } from "@/lib/api/json";
import { PRICED_TOOLS } from "@/lib/economy/featurePrices";
import { WALLET_STATUS_EVENT } from "@/lib/privy/walletEvents";
import {
  AccountPrivyStatusSchema,
  type AccountPrivyStatusView,
} from "@/lib/validation/accountResponseSchemas";

const LazyWalletConnectModal = dynamic(
  () => import("@/components/wallet/WalletConnectModal"),
  { ssr: false },
);

function truncateAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

const COIN_CARDS = [
  { key: "spirit", symbol: "🝇", label: "Spirit", desc: "Creative Force · Sun", border: "border-amber-500/25", bg: "bg-amber-500/8", color: "text-amber-400" },
  { key: "essence", symbol: "🝑", label: "Essence", desc: "Life Energy · Moon", border: "border-blue-500/25", bg: "bg-blue-500/8", color: "text-blue-400" },
  { key: "matter", symbol: "🝙", label: "Matter", desc: "Physical Form · Earth", border: "border-emerald-500/25", bg: "bg-emerald-500/8", color: "text-emerald-400" },
  { key: "substance", symbol: "🝉", label: "Substance", desc: "Etheric Field · Mercury", border: "border-purple-500/25", bg: "bg-purple-500/8", color: "text-purple-400" },
] as const;

export default function VesselClient(): JSX.Element {
  const { status } = useSession();
  const [walletStatus, setWalletStatus] = useState<AccountPrivyStatusView | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchWalletStatus = useCallback(async (): Promise<void> => {
    if (status !== "authenticated" || typeof fetch !== "function") return;
    try {
      const res = await fetch("/api/account/privy", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res?.ok) return;
      const json = await readJson(res, {
        parse: (raw) => AccountPrivyStatusSchema.parse(raw),
      });
      setWalletStatus(json);
    } catch {
      // Keep current snapshot on transient failure.
    }
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") {
      setWalletStatus(null);
      return;
    }
    void fetchWalletStatus();
  }, [status, fetchWalletStatus]);

  useEffect(() => {
    if (status !== "authenticated" || typeof window === "undefined") return;
    const onWalletChanged = (): void => {
      void fetchWalletStatus();
    };
    window.addEventListener(WALLET_STATUS_EVENT, onWalletChanged);
    return () => window.removeEventListener(WALLET_STATUS_EVENT, onWalletChanged);
  }, [status, fetchWalletStatus]);

  const handleConnected = useCallback((walletAddress: string) => {
    setModalOpen(false);
    setWalletStatus((prev) => ({
      success: true,
      connected: true,
      privyDid: prev?.privyDid ?? null,
      walletAddress,
      hasPendingClaim: prev?.hasPendingClaim ?? false,
    }));
  }, []);

  const linkedWallet =
    walletStatus?.connected && walletStatus.walletAddress
      ? walletStatus.walletAddress
      : null;

  return (
    <div className="min-h-screen text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Header band */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="text-[10px] font-black text-purple-300/70 uppercase tracking-[0.35em] mb-2">
              ESMS Treasury · Base On-Chain Vault
            </div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              The Alchm Vessel
            </h1>
            <p className="text-sm text-white/60 mt-1 max-w-2xl">
              Your unified elemental treasury across the Kitchen, Agents, and Pentacles — claim daily
              Cosmic Yield and bridge ESMS to your Base wallet with zero gas.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {status === "authenticated" ? (
              linkedWallet ? (
                <>
                  <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-200 text-xs font-mono">
                    <Wallet className="w-3.5 h-3.5" />
                    {truncateAddress(linkedWallet)}
                  </span>
                  <Link
                    href="/account"
                    className="px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white/85 transition-colors"
                  >
                    Manage Wallet
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-xs font-bold text-white shadow-lg shadow-purple-900/30 transition-all cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Connect Wallet
                </button>
              )
            ) : status === "unauthenticated" ? (
              <Link
                href="/login?callbackUrl=/vessel"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-amber-500 text-xs font-bold text-white hover:brightness-110 transition-all"
              >
                Sign in to open your Vessel
              </Link>
            ) : null}
          </div>
        </header>

        {/* Signed-in Vessel Surfaces */}
        {status === "authenticated" ? (
          <div className="space-y-7">
            <TokenBalanceBar />
            <AlchmVesselKitchen />
            <OnchainEsmsPanel />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-4">
              <div className="text-xs text-white/60">
                Explore more ways to earn, spend, and verify your elemental ledger.
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-black uppercase tracking-[0.22em]">
                <Link href="/shop" className="text-cyan-400 hover:text-cyan-300 transition-colors">
                  Visit Bazaar →
                </Link>
                <Link href="/account" className="text-emerald-400 hover:text-emerald-300 transition-colors">
                  Wallet & Account →
                </Link>
                <Link href="/celestial-lab/alchm" className="text-purple-400 hover:text-purple-300 transition-colors">
                  Open Ledger →
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl glass-card-premium p-6 md:p-8 border border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Your Elemental Treasury</h2>
                <p className="text-xs text-white/55 mt-1">
                  Sign in to view live ESMS balances, claim daily Cosmic Yield, and connect a Base wallet.
                </p>
              </div>
              {status === "unauthenticated" && (
                <Link
                  href="/login?callbackUrl=/vessel"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white transition-colors shrink-0 text-center"
                >
                  Sign In
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {COIN_CARDS.map((t) => (
                <div key={t.key} className={`rounded-2xl p-5 border ${t.border} ${t.bg} text-center`}>
                  <div className={`text-3xl ${t.color} mb-2`}>{t.symbol}</div>
                  <div className="text-[11px] font-black text-white/75 uppercase tracking-wider">{t.label}</div>
                  <div className="text-[10px] text-white/35 mt-1">{t.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tool Token Costs Catalog */}
        <section className="glass-card-premium rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-6 md:p-8 border-b border-white/10">
            <h2 className="text-xl font-black text-white">Tool Token Costs</h2>
            <p className="text-sm text-white/60 mt-1">
              Most of Alchm.kitchen is free. These tools cost ESMS per use, priced live on your
              natal chart and the current sky across Spirit, Essence, Matter, and Substance.
            </p>
          </div>
          <div className="divide-y divide-white/10">
            {PRICED_TOOLS.map((item) => (
              <div
                key={item.key}
                className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold text-base text-white">{item.title}</h3>
                  <p className="text-sm text-white/60">{item.description}</p>
                </div>
                <span className="px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-amber-300 font-bold text-xs self-start md:self-center shrink-0">
                  {item.price}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {modalOpen && (
        <LazyWalletConnectModal
          hasPendingClaim={Boolean(walletStatus?.hasPendingClaim)}
          onClose={() => setModalOpen(false)}
          onConnected={handleConnected}
        />
      )}
    </div>
  );
}
