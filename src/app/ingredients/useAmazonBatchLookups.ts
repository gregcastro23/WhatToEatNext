"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeAmazonIngredientKey } from "@/data/amazon";
import { safeReadJson } from "@/lib/api/json";
import { parseAmazonSearchBatchResponse } from "@/lib/api/parsers/amazonSearchWireParser";
import type { AmazonSearchResult } from "@/types/amazon";

export type AmazonLookupStatus = "idle" | "loading" | "rate_limited" | "error";

export interface VisibleLookupCandidate {
  readonly asin: string | null;
  readonly lookup?: AmazonSearchResult | undefined;
  readonly ingredient: { readonly name: string };
}

export interface AmazonLookupController {
  readonly setAmazonLookups: React.Dispatch<React.SetStateAction<Record<string, AmazonSearchResult>>>;
  readonly setLookupStatus: React.Dispatch<React.SetStateAction<AmazonLookupStatus>>;
}

/** Hold resolved Amazon catalog entries and request status without coupling effect lifecycles. */
export function useAmazonLookupState(): {
  amazonLookups: Record<string, AmazonSearchResult>;
  lookupStatus: AmazonLookupStatus;
  controller: AmazonLookupController;
} {
  const [amazonLookups, setAmazonLookups] = useState<Record<string, AmazonSearchResult>>({});
  const [lookupStatus, setLookupStatus] = useState<AmazonLookupStatus>("idle");
  const controller = useMemo<AmazonLookupController>(
    () => ({ setAmazonLookups, setLookupStatus }),
    [],
  );
  return { amazonLookups, lookupStatus, controller };
}

/**
 * Fetch missing Amazon catalog entries for the currently visible cards.
 *
 * Keying the effect on a primitive `pendingSignature` prevents state changes
 * (such as flipping `lookupStatus` to `"loading"`) from cancelling the active
 * request when `visibleCards` gets a new array reference on re-render.
 */
export function useAmazonBatchResolver(
  visibleCards: readonly VisibleLookupCandidate[],
  controller: AmazonLookupController,
): void {
  const mountedRef = useRef(true);
  const requestedKeysRef = useRef<Set<string>>(new Set());
  const activeRequestsRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return (): void => {
      mountedRef.current = false;
    };
  }, []);

  const pendingNames = visibleCards
    .filter((card) => !card.asin && card.lookup === undefined && Boolean(card.ingredient.name))
    .map((card) => card.ingredient.name);
  const pendingSignature = pendingNames.join("\u0000");

  useEffect(() => {
    if (!pendingSignature) return;
    const candidates = pendingSignature
      .split("\u0000")
      .filter((name) => Boolean(name) && !requestedKeysRef.current.has(normalizeAmazonIngredientKey(name)))
      .slice(0, 36);

    if (candidates.length === 0) return;

    const batchKeys = candidates.map((name) => normalizeAmazonIngredientKey(name));
    batchKeys.forEach((key) => requestedKeysRef.current.add(key));
    activeRequestsRef.current += 1;
    controller.setLookupStatus("loading");

    const releaseKeysForRetry = (): void => {
      batchKeys.forEach((key) => requestedKeysRef.current.delete(key));
    };

    const finishRequest = (nextStatus: AmazonLookupStatus): void => {
      activeRequestsRef.current = Math.max(0, activeRequestsRef.current - 1);
      if (mountedRef.current && activeRequestsRef.current === 0) {
        controller.setLookupStatus(nextStatus);
      }
    };

    fetch("/api/amazon/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients: candidates }),
    })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status !== 503) releaseKeysForRetry();
          finishRequest(res.status === 503 ? "rate_limited" : "error");
          return;
        }
        const body = await safeReadJson(res, null, parseAmazonSearchBatchResponse);
        if (!body) {
          releaseKeysForRetry();
          finishRequest("error");
          return;
        }
        if (mountedRef.current) {
          controller.setAmazonLookups((prev) => {
            const next = { ...prev };
            body.results.forEach((result) => {
              next[normalizeAmazonIngredientKey(result.ingredient)] = result;
            });
            return next;
          });
        }
        finishRequest("idle");
      })
      .catch(() => {
        releaseKeysForRetry();
        finishRequest("error");
      });
  }, [pendingSignature, controller]);
}
