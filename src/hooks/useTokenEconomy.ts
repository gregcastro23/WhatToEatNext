'use client';

/**
 * useTokenEconomy
 *
 * Lightweight client hook that centralizes reading + mutating the ESMS token
 * economy. Matches the codebase's existing manual-fetch style (no SWR / react-query).
 *
 * Exposes:
 *   - balances, streak, canClaimDaily, loading
 *   - refresh()                  — force refetch of /api/economy/balance
 *   - optimisticCredit(t, amt)   — flash the balance immediately; call refresh() after
 *   - claimDaily()               — POST /api/economy/claim-daily and emit events
 *
 * Emits a window `tokenEconomy:updated` CustomEvent after any mutation so that
 * siblings (TokenBalanceBar, LiveLedgerFeed, DailyAlignmentWidget, etc.) can
 * resync without a shared React context.
 *
 * @file src/hooks/useTokenEconomy.ts
 */

import { useCallback, useEffect, useState } from 'react';
import {
  claimDailyResponseSchema,
  economyBalanceResponseSchema,
  economyErrorResponseSchema,
} from '@/lib/economy/clientSchemas';
import type {
  DailyYieldResult,
  TokenBalances,
  TokenType,
  UserStreak,
} from '@/types';

// ─── Types ────────────────────────────────────────────────────────────

export const TOKEN_ECONOMY_EVENT = 'tokenEconomy:updated';

export interface TokenEconomyEventDetail {
  /** Which source triggered the update (e.g., 'claim', 'quest', 'optimistic'). */
  source: 'claim' | 'quest' | 'optimistic' | 'refresh';
  /** Optional per-token credit amounts for flash animations. */
  credits?: Partial<Record<Lowercase<TokenType>, number>>;
}

export interface UseTokenEconomyResult {
  balances: TokenBalances | null;
  streak: UserStreak | null;
  canClaimDaily: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  optimisticCredit: (
    credits: Partial<Record<Lowercase<TokenType>, number>>,
    source?: TokenEconomyEventDetail['source'],
  ) => void;
  claimDaily: () => Promise<DailyYieldResult | null>;
}

// ─── Helpers ──────────────────────────────────────────────────────────

function dispatchEconomyEvent(detail: TokenEconomyEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<TokenEconomyEventDetail>(TOKEN_ECONOMY_EVENT, { detail }),
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────

export function useTokenEconomy(options?: { readonly enabled?: boolean }): UseTokenEconomyResult {
  const enabled = options?.enabled ?? true;
  const [balances, setBalances] = useState<TokenBalances | null>(null);
  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/economy/balance', { credentials: 'include' });
      if (!res.ok) {
        // Not authenticated or similar — surface silently.
        setLoading(false);
        return;
      }
      const payload: unknown = await res.json();
      const parsed = economyBalanceResponseSchema.safeParse(payload);
      if (parsed.success) {
        setBalances(parsed.data.balances);
        setStreak(parsed.data.streak);
        setCanClaimDaily(parsed.data.canClaimDaily);
        setError(null);
      } else {
        setError('Invalid economy response');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load economy');
    } finally {
      setLoading(false);
    }
  }, []);

  const optimisticCredit = useCallback(
    (
      credits: Partial<Record<Lowercase<TokenType>, number>>,
      source: TokenEconomyEventDetail['source'] = 'optimistic',
    ) => {
      setBalances((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          spirit: prev.spirit + (credits.spirit ?? 0),
          essence: prev.essence + (credits.essence ?? 0),
          matter: prev.matter + (credits.matter ?? 0),
          substance: prev.substance + (credits.substance ?? 0),
        };
      });
      dispatchEconomyEvent({ source, credits });
    },
    [],
  );

  const claimDaily = useCallback(async (): Promise<DailyYieldResult | null> => {
    try {
      const res = await fetch('/api/economy/claim-daily', {
        method: 'POST',
        credentials: 'include',
      });
      const payload: unknown = await res.json();
      const parsed = claimDailyResponseSchema.safeParse(payload);
      if (!parsed.success) {
        const errorResponse = economyErrorResponseSchema.safeParse(payload);
        setError(
          errorResponse.success
            ? (errorResponse.data.message ?? 'Claim failed')
            : 'Invalid claim response',
        );
        return null;
      }
      const { milestoneBonus, ...restYield } = parsed.data.yield;
      const yieldResult: DailyYieldResult = {
        ...restYield,
        ...(milestoneBonus !== undefined ? { milestoneBonus } : {}),
      };
      // Optimistic merge of the returned balances.
      setBalances(yieldResult.newBalances);
      setCanClaimDaily(false);
      dispatchEconomyEvent({
        source: 'claim',
        credits: yieldResult.distribution,
      });
      // Light vibration for tactile feedback.
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        navigator.vibrate([10, 30, 10]);
      }
      return yieldResult;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed');
      return null;
    }
  }, []);

  // Initial load.
  useEffect((): void => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    refresh().catch(() => {});
  }, [enabled, refresh]);

  // Listen to global economy updates from siblings (e.g., quest completions).
  useEffect((): (() => void) | undefined => {
    if (typeof window === 'undefined' || !enabled) return undefined;
    const handler = (): void => {
      refresh().catch(() => {});
    };
    window.addEventListener(TOKEN_ECONOMY_EVENT, handler);
    return (): void => window.removeEventListener(TOKEN_ECONOMY_EVENT, handler);
  }, [enabled, refresh]);

  return {
    balances,
    streak,
    canClaimDaily,
    loading,
    error,
    refresh,
    optimisticCredit,
    claimDaily,
  };
}

/**
 * Utility for non-hook callers (e.g., quest submit handlers) to trigger a
 * site-wide economy refresh / flash without importing the full hook.
 */
export function emitTokenEconomyUpdate(detail: TokenEconomyEventDetail): void {
  dispatchEconomyEvent(detail);
}
