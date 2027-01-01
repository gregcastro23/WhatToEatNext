"use client";

/**
 * useShareIdentityDefault — the composer half of the identity flip.
 *
 * Loads the caller's global share_identity default (GET /api/user/identity)
 * so "Post anonymously" checkboxes can pre-check for users who opted out.
 * Pair with shareIdentityForPost (src/lib/feed/identity.ts) to build the
 * per-post `shareIdentity` field. Fails open to the shared default —
 * exactly what the server stamps when the field is absent.
 */

import { useEffect, useState } from "react";
import { readJson } from "@/lib/api/json";
import { isPlainObject } from "@/lib/api/parsers/wirePrimitives";

function parseUserIdentityResponse(raw: unknown): {
  readonly success?: boolean;
  readonly shareIdentity?: boolean;
} {
  if (!isPlainObject(raw)) return {};
  const success = typeof raw.success === "boolean" ? raw.success : undefined;
  const shareIdentity =
    typeof raw.shareIdentity === "boolean" ? raw.shareIdentity : undefined;
  return {
    ...(success !== undefined ? { success } : {}),
    ...(shareIdentity !== undefined ? { shareIdentity } : {}),
  };
}

export interface ShareIdentityDefault {
  /** false until the GET resolves (or fails). */
  loaded: boolean;
  /** The user's global default: true = named, false = anonymous. */
  shareByDefault: boolean;
}

export function useShareIdentityDefault(options?: {
  readonly enabled?: boolean;
}): ShareIdentityDefault {
  const enabled = options?.enabled ?? true;
  const [state, setState] = useState<ShareIdentityDefault>({
    loaded: !enabled,
    shareByDefault: true,
  });

  useEffect((): (() => void) | undefined => {
    if (!enabled) {
      setState({ loaded: true, shareByDefault: true });
      return undefined;
    }
    let cancelled = false;
    fetch("/api/user/identity")
      .then(async (res): Promise<ReturnType<typeof parseUserIdentityResponse> | null> => {
        if (!res.ok) return null;
        return await readJson(res, parseUserIdentityResponse);
      })
      .then((json): void => {
        if (cancelled) return;
        setState({
          loaded: true,
          shareByDefault: json?.success ? json.shareIdentity !== false : true,
        });
      })
      .catch((): void => {
        if (!cancelled) setState({ loaded: true, shareByDefault: true });
      });
    return (): void => {
      cancelled = true;
    };
  }, [enabled]);

  return state;
}
