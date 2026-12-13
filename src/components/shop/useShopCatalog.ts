import { useCallback, useEffect, useRef, useState } from "react";
import { parseEach, readJson } from "@/lib/api/json";
import { _logger } from "@/lib/logger";
import {
  OnchainStatusSchema,
  RawShopItemsResponseSchema,
  ShopItemSchema,
  toDomainShopItem,
} from "@/lib/validation/shopResponseSchemas";
import type { OnchainStatus, ShopItem } from "./shopModel";

export interface ShopCatalogState {
  items: ShopItem[] | null;
  /** False for the public (signed-out) catalog. */
  authenticated: boolean;
  status: OnchainStatus | null;
  /** The catalog failed to load: show it with a Retry, never as "restocking". */
  error: string | null;
  /** Signed in, but wallet balances couldn't be read. */
  statusError: boolean;
  loading: boolean;
  /** Reload everything, showing the loading state again. */
  retry: () => void;
  /** Reload quietly, e.g. after a purchase attempt. */
  refresh: () => void;
}

interface CatalogLoad {
  items: ShopItem[];
  authenticated: boolean;
}

export async function loadShopCatalog(): Promise<CatalogLoad> {
  const res = await fetch("/api/economy/shop?category=all", { cache: "no-store" });
  if (!res.ok) throw new Error(`The Bazaar couldn't load its stalls (HTTP ${res.status}).`);
  const json = await readJson(res, { parse: (x) => RawShopItemsResponseSchema.parse(x) });
  const { items, dropped } = parseEach(
    json.items ?? [],
    (raw) => toDomainShopItem(ShopItemSchema.parse(raw)),
    {
      onError: (err, _raw, idx) => {
        _logger.error(`[shop] invalid shop item at index ${idx}:`, err);
      },
    },
  );
  if (dropped > 0) _logger.error(`[shop] dropped ${dropped} invalid shop items`);
  // Older producers answered signed-out callers with a 401, so a 200 without
  // the flag came from a signed-in session.
  return { items, authenticated: json.authenticated ?? true };
}

/** Wallet and balances; only ever requested for a signed-in visitor. */
export async function loadOnchainStatus(): Promise<OnchainStatus> {
  const res = await fetch("/api/economy/claim-onchain", { cache: "no-store" });
  if (!res.ok) throw new Error(`Wallet status unavailable (HTTP ${res.status}).`);
  return readJson(res, { parse: (x) => OnchainStatusSchema.parse(x) });
}

interface WalletStatusState {
  status: OnchainStatus | null;
  statusError: boolean;
  /** Read balances; `isCurrent` says whether this load may still write state. */
  loadStatus: (isCurrent: () => boolean) => Promise<void>;
  clearStatus: () => void;
}

function useWalletStatus(): WalletStatusState {
  const [status, setStatus] = useState<OnchainStatus | null>(null);
  const [statusError, setStatusError] = useState(false);
  const loadStatus = useCallback(async (isCurrent: () => boolean): Promise<void> => {
    try {
      const next = await loadOnchainStatus();
      if (!isCurrent()) return;
      setStatus(next);
      setStatusError(false);
    } catch (err) {
      _logger.error("[shop] wallet status failed:", err);
      if (!isCurrent()) return;
      setStatus(null);
      setStatusError(true);
    }
  }, []);
  const clearStatus = useCallback((): void => {
    setStatus(null);
    setStatusError(false);
  }, []);
  return { status, statusError, loadStatus, clearStatus };
}

export function useShopCatalog(): ShopCatalogState {
  const [items, setItems] = useState<ShopItem[] | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { status, statusError, loadStatus, clearStatus } = useWalletStatus();
  // Only the newest load may write state; an older, slower one is ignored.
  const generation = useRef(0);

  const load = useCallback(async (): Promise<void> => {
    generation.current += 1;
    const mine = generation.current;
    const isCurrent = (): boolean => mine === generation.current;
    try {
      const catalog = await loadShopCatalog();
      if (!isCurrent()) return;
      setItems(catalog.items);
      setAuthenticated(catalog.authenticated);
      setError(null);
      if (!catalog.authenticated) {
        clearStatus();
        return;
      }
      await loadStatus(isCurrent);
    } catch (err) {
      _logger.error("[shop] catalog load failed:", err);
      if (isCurrent()) setError(err instanceof Error ? err.message : "The Bazaar couldn't load.");
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [clearStatus, loadStatus]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const retry = useCallback((): void => {
    setLoading(true);
    setError(null);
    load().catch(() => undefined);
  }, [load]);

  const refresh = useCallback((): void => {
    load().catch(() => undefined);
  }, [load]);

  return { items, authenticated, status, error, statusError, loading, retry, refresh };
}
