"use client";

/**
 * The delight host — the only place invisible practice rewards become visible.
 *
 * Globally mounted (providers tree, like MasterQuestBroadcastListener). Listens
 * for PRACTICE_REWARD_EVENT from anywhere (firePractice results, server-granted
 * cooked-it rewards) and reveals the moment: a warm toast with the causal hint,
 * a token-rain splash in the reward's coin, and a site-wide balance refresh via
 * the existing tokenEconomy event bus. No other UI acknowledges practices exist.
 */

import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import { z } from "zod";
import { TokenRainParticles } from "@/components/economy/TokenRainParticles";
import { useToast } from "@/components/ToastProvider";
import { emitTokenEconomyUpdate } from "@/hooks/useTokenEconomy";
import { readJson } from "@/lib/api/json";
import {
  PRACTICE_REWARD_EVENT,
  discoverSurface,
  type PracticeReward,
} from "@/lib/economy/practiceClient";
import { DISCOVERABLE_SURFACES } from "@/lib/economy/practices";
import type { TokenType } from "@/types/economy";

const COIN_SYMBOLS: Record<string, string> = {
  Spirit: "🝇",
  Essence: "🝑",
  Matter: "🝙",
  Substance: "🝉",
};

const TOKEN_TYPES = new Set(["Spirit", "Essence", "Matter", "Substance"]);

const ClaimOnchainResponseSchema = z.object({
  walletLinked: z.boolean().optional(),
  configured: z.boolean().optional(),
});

function formatAmount(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function PracticeDelightHost(): JSX.Element {
  const router = useRouter();
  const { showToast } = useToast();
  const [splash, setSplash] = useState(false);
  const [splashCoin, setSplashCoin] = useState<TokenType[]>(["Spirit"]);
  // Rewards can arrive faster than the 2.4s rain — queue so each gets its moment.
  const queue = useRef<PracticeReward[]>([]);
  const playing = useRef(false);

  // Wallet-funnel nudge: the FIRST cook reward of a session, for a user with
  // no linked wallet, follows up with a one-tap path to the on-chain claim.
  const nudgedThisSession = useRef(false);
  const maybeNudgeWallet = useCallback(() => {
    if (nudgedThisSession.current) return;
    nudgedThisSession.current = true;
    void fetch("/api/economy/claim-onchain", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const json = await readJson(res, { parse: ClaimOnchainResponseSchema.parse });
        if (json.configured && json.walletLinked === false) {
          setTimeout(() => {
            showToast("Your earnings can live on-chain — claim them to a wallet of your own.", "info", {
              duration: 8000,
              action: { label: "Open the vault", onClick: () => { router.push("/account"); } },
            });
          }, 3200);
        }
      })
      .catch(() => {});
  }, [router, showToast]);

  const playNext = useCallback(() => {
    const reward = queue.current.shift();
    if (!reward) {
      playing.current = false;
      return;
    }
    playing.current = true;

    const symbol = COIN_SYMBOLS[reward.tokenType] ?? "✨";
    showToast(`+${formatAmount(reward.amount)} ${symbol} — ${reward.hint}`, "success", {
      duration: 4200,
    });
    if (reward.tokenType === "Matter") maybeNudgeWallet();
    if (TOKEN_TYPES.has(reward.tokenType)) {
      setSplashCoin([reward.tokenType as TokenType]);
      setSplash(true);
    }
    const coinKey = reward.tokenType.toLowerCase() as Lowercase<TokenType>;
    emitTokenEconomyUpdate({ source: "quest", credits: { [coinKey]: reward.amount } });
  }, [showToast, maybeNudgeWallet]);

  useEffect(() => {
    const onReward = (e: Event) => {
      const { detail } = (e as CustomEvent<PracticeReward>);
      if (!detail || typeof detail.amount !== "number" || detail.amount <= 0) return;
      queue.current.push(detail);
      if (!playing.current) playNext();
    };
    window.addEventListener(PRACTICE_REWARD_EVENT, onReward);
    return () => window.removeEventListener(PRACTICE_REWARD_EVENT, onReward);
  }, [playNext]);

  // Exploration firsts: the first-ever visit to each major surface quietly
  // pays once. One pathname watcher here covers every route — no per-page
  // wiring, nothing rendered.
  const pathname = usePathname();
  const { status } = useSession();
  useEffect(() => {
    if (status !== "authenticated" || !pathname) return;
    const [segment] = pathname.split("/").filter(Boolean);
    if (segment && DISCOVERABLE_SURFACES.has(segment)) {
      discoverSurface(segment);
    }
  }, [pathname, status]);

  return (
    <TokenRainParticles
      trigger={splash}
      tokenTypes={splashCoin}
      count={14}
      onComplete={() => {
        setSplash(false);
        // Small gap so back-to-back rains read as distinct moments.
        setTimeout(playNext, 250);
      }}
    />
  );
}
