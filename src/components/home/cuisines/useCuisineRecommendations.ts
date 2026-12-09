"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOptionalUser } from "@/contexts/UserContext";
import { biasQueryParam, useUserElementalBias } from "@/hooks/useUserElementalBias";
import { readJson } from "@/lib/api/json";
import { parseCuisineOverhaulResponse } from "@/lib/api/parsers/cuisineRecommenderWireParser";
import {
  CUISINE_FILTER_KEYS,
  EMPTY_CUISINE_FILTERS,
  type ActiveCuisineFilters,
  type CuisineFilterKey,
} from "@/lib/cuisines/scoreScale";
import type { CuisineOverhaulWireResponse } from "@/lib/cuisines/types";
import { _logger } from "@/lib/logger";
import { chartQuantities } from "@/lib/recipes/alchemicalMatch";
import { fetchWithRetry } from "@/utils/apiUtils";

const MAX_CLIENT_CACHE = 24;

function esmsQueryParam(user: ReturnType<typeof useOptionalUser>): string | null {
  const alch = user?.currentUser?.natalChart?.alchemicalProperties;
  if (!alch) return null;
  const q = chartQuantities(alch);
  if (!q) return null;
  const sum = q.spirit + q.essence + q.matter + q.substance;
  if (!(sum > 0)) return null;
  return [q.spirit / sum, q.essence / sum, q.matter / sum, q.substance / sum]
    .map((v) => v.toFixed(4))
    .join(",");
}

function buildRecommendUrl(
  biasParam: string | null,
  esmsParam: string | null,
  filters: ActiveCuisineFilters,
): string {
  const params = new URLSearchParams();
  params.set("v", "2");
  if (biasParam) params.set("bias", biasParam);
  if (esmsParam) params.set("esms", esmsParam);
  for (const key of CUISINE_FILTER_KEYS) {
    if (filters[key]) params.set(key, "1");
  }
  return `/api/cuisines/recommend?${params.toString()}`;
}

export interface CuisineRecommendationsState {
  data: CuisineOverhaulWireResponse | null;
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  filters: ActiveCuisineFilters;
  focusedCuisine: string | null;
  biasSource: ReturnType<typeof useUserElementalBias>["source"];
  toggleFilter: (key: CuisineFilterKey) => void;
  resetFilters: () => void;
  setFocusedCuisine: (name: string | null) => void;
  refresh: () => Promise<void>;
}

function writeClientCache(
  cache: Map<string, CuisineOverhaulWireResponse>,
  targetUrl: string,
  payload: CuisineOverhaulWireResponse,
): void {
  if (cache.size >= MAX_CLIENT_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(targetUrl, payload);
}

async function requestOverhaulPayload(targetUrl: string): Promise<CuisineOverhaulWireResponse> {
  const response = await fetchWithRetry(targetUrl, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    timeout: 30000,
    retries: 1,
  });
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  return readJson(response, parseCuisineOverhaulResponse);
}

interface FetchStateDispatch {
  reqId: number;
  requestIdRef: React.MutableRefObject<number>;
  hasLoadedOnceRef: React.MutableRefObject<boolean>;
  cache: Map<string, CuisineOverhaulWireResponse>;
  setData: (d: CuisineOverhaulWireResponse) => void;
  setIsLoading: (v: boolean) => void;
  setIsUpdating: (v: boolean) => void;
  setError: (e: string | null) => void;
}

async function executeOverhaulFetch(
  targetUrl: string,
  bypassCache: boolean,
  ctx: FetchStateDispatch,
): Promise<void> {
  const cached = bypassCache ? undefined : ctx.cache.get(targetUrl);
  if (cached) {
    ctx.setData(cached);
    ctx.setIsLoading(false);
    ctx.setIsUpdating(false);
    ctx.setError(null);
    return;
  }
  if (!ctx.hasLoadedOnceRef.current) ctx.setIsLoading(true);
  else ctx.setIsUpdating(true);
  try {
    const parsed = await requestOverhaulPayload(targetUrl);
    if (ctx.reqId !== ctx.requestIdRef.current) return;
    writeClientCache(ctx.cache, targetUrl, parsed);
    ctx.hasLoadedOnceRef.current = true;
    ctx.setData(parsed);
    ctx.setError(null);
  } catch (err) {
    if (ctx.reqId !== ctx.requestIdRef.current) return;
    _logger.error("[useCuisineRecommendations] fetch failed:", err);
    ctx.setError("Unable to load calibrated cuisine recommendations right now.");
  } finally {
    if (ctx.reqId === ctx.requestIdRef.current) {
      ctx.setIsLoading(false);
      ctx.setIsUpdating(false);
    }
  }
}

function useOverhaulFetcher(
  url: string,
  biasHydrated: boolean,
): {
  data: CuisineOverhaulWireResponse | null;
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  refresh: () => Promise<void>;
} {
  const [data, setData] = useState<CuisineOverhaulWireResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cacheRef = useRef<Map<string, CuisineOverhaulWireResponse>>(new Map());
  const requestIdRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);

  const fetchOverhaul = useCallback(async (targetUrl: string, bypassCache: boolean): Promise<void> => {
    const reqId = ++requestIdRef.current;
    await executeOverhaulFetch(targetUrl, bypassCache, {
      reqId,
      requestIdRef,
      hasLoadedOnceRef,
      cache: cacheRef.current,
      setData,
      setIsLoading,
      setIsUpdating,
      setError,
    });
  }, []);

  useEffect(() => {
    if (!biasHydrated) return;
    const delay = hasLoadedOnceRef.current && !cacheRef.current.has(url) ? 100 : 0;
    const timer = setTimeout(() => { fetchOverhaul(url, false).catch(() => {}); }, delay);
    return (): void => { clearTimeout(timer); };
  }, [biasHydrated, url, fetchOverhaul]);

  const refresh = useCallback(async (): Promise<void> => { await fetchOverhaul(url, true); }, [fetchOverhaul, url]);
  return { data, isLoading, isUpdating, error, refresh };
}

export function useCuisineRecommendations(): CuisineRecommendationsState {
  const { bias, source: biasSource, hydrated: biasHydrated } = useUserElementalBias();
  const userCtx = useOptionalUser();
  const biasParam = useMemo(() => biasQueryParam(bias), [bias]);
  const esmsParam = useMemo(() => esmsQueryParam(userCtx), [userCtx]);
  const [filters, setFilters] = useState<ActiveCuisineFilters>(EMPTY_CUISINE_FILTERS);
  const [focusedCuisine, setFocusedCuisine] = useState<string | null>(null);
  const url = useMemo(() => buildRecommendUrl(biasParam, esmsParam, filters), [biasParam, esmsParam, filters]);
  const state = useOverhaulFetcher(url, biasHydrated);
  const toggleFilter = useCallback((key: CuisineFilterKey): void => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);
  const resetFilters = useCallback((): void => { setFilters(EMPTY_CUISINE_FILTERS); }, []);

  return {
    ...state, filters, focusedCuisine, biasSource, toggleFilter, resetFilters, setFocusedCuisine,
  };
}
