"use client";

/**
 * SpacetimeContext — app-wide SpacetimeDB connection (v4.0 real-time layer).
 *
 * Lifecycle:
 *  - "disabled":   NEXT_PUBLIC_SPACETIME_URI unset — nothing connects, all
 *                  consumers fall back to their legacy data paths.
 *  - "connecting": building/establishing the WebSocket.
 *  - "connected":  live; `connection` is non-null and subscribable.
 *  - "degraded":   repeated connection failures — we keep retrying with
 *                  capped exponential backoff, consumers stay on legacy paths.
 *
 * The provider never throws and never blocks render: SpacetimeDB is an
 * enhancement layer, not a hard dependency.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getSpacetimeConfig,
  SPACETIME_TOKEN_STORAGE_KEY,
} from "@/lib/spacetime/config";
import type { DbConnection } from "@/lib/spacetime/generated";
import { createLogger } from "@/utils/logger";


const logger = createLogger("SpacetimeContext");

export type SpacetimeStatus =
  | "disabled"
  | "connecting"
  | "connected"
  | "degraded";

interface SpacetimeContextValue {
  /** Live connection, or null unless status === "connected". */
  connection: DbConnection | null;
  status: SpacetimeStatus;
  /** Hex identity of this client once connected. */
  identityHex: string | null;
}

const SpacetimeContext = createContext<SpacetimeContextValue>({
  connection: null,
  status: "disabled",
  identityHex: null,
});

/** Failures before we surface "degraded" (retries continue regardless). */
const DEGRADED_AFTER_FAILURES = 3;
const BACKOFF_BASE_MS = 1_000;
const BACKOFF_CAP_MS = 30_000;
const MAX_RECONNECT_ATTEMPTS = 8;

function readStoredToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage.getItem(SPACETIME_TOKEN_STORAGE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function storeToken(token: string) {
  try {
    window.localStorage.setItem(SPACETIME_TOKEN_STORAGE_KEY, token);
  } catch {
    // Storage may be unavailable (private mode); the identity is then
    // per-session, which is acceptable.
  }
}

type DbConnectionModule = typeof import("@/lib/spacetime/generated");

function createConfiguredConnection(
  DbConnectionClass: DbConnectionModule["DbConnection"],
  params: {
    uri: string;
    moduleName: string;
    token: string | undefined;
    isDisposed: () => boolean;
    onConnected: (
      conn: DbConnection,
      identityHex: string,
      token: string,
    ) => void;
    onDisconnected: (isInitialFailure: boolean, message?: string) => void;
  },
): DbConnection {
  return DbConnectionClass.builder()
    .withUri(params.uri)
    .withDatabaseName(params.moduleName)
    .withToken(params.token)
    .onConnect((c, identity, token) => {
      if (params.isDisposed()) return;
      params.onConnected(c, identity.toHexString(), token);
    })
    .onConnectError((_ctx, error) => {
      if (params.isDisposed()) return;
      params.onDisconnected(true, error.message);
    })
    .onDisconnect(() => {
      if (params.isDisposed()) return;
      params.onDisconnected(false);
    })
    .build();
}

export function SpacetimeProvider({ children }: { children: ReactNode }) {
  const config = useMemo(() => getSpacetimeConfig(), []);
  const [status, setStatus] = useState<SpacetimeStatus>(
    config ? "connecting" : "disabled",
  );
  const [connection, setConnection] = useState<DbConnection | null>(null);
  const [identityHex, setIdentityHex] = useState<string | null>(null);

  const failuresRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const disposedRef = useRef(false);
  const connectingRef = useRef(false);
  const activeConnRef = useRef<DbConnection | null>(null);

  useEffect(() => {
    if (!config) return;
    disposedRef.current = false;
    connectingRef.current = false;

    const scheduleReconnect = (reconnect: () => void): void => {
      if (disposedRef.current) return;
      failuresRef.current += 1;
      if (failuresRef.current >= DEGRADED_AFTER_FAILURES) {
        setStatus("degraded");
      }
      // Give up after enough failures so a permanently-unreachable WS doesn't
      // reconnect forever (the SDK logs a "Connecting…" line on every attempt).
      // The 30s HTTP poll remains the fallback once we stop.
      if (failuresRef.current >= MAX_RECONNECT_ATTEMPTS) {
        return;
      }
      const delay = Math.min(
        BACKOFF_CAP_MS,
        BACKOFF_BASE_MS * 2 ** Math.min(failuresRef.current - 1, 5),
      );
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(reconnect, delay);
    };

    const connect = (): void => {
      if (disposedRef.current || connectingRef.current) return;
      connectingRef.current = true;
      if (failuresRef.current === 0) setStatus("connecting");

      // Lazy-load the codegen module inside the client effect so the heavy
      // `spacetimedb` SDK is kept out of the root layout's initial first-load JS
      // bundle on every route.
      import("@/lib/spacetime/generated")
        .then(({ DbConnection: DbConnectionClass }): void => {
          connectingRef.current = false;
          if (disposedRef.current) return;
          if (activeConnRef.current) {
            try {
              activeConnRef.current.disconnect();
            } catch {
              // Already closed.
            }
            activeConnRef.current = null;
          }
          activeConnRef.current = createConfiguredConnection(DbConnectionClass, {
            uri: config.uri,
            moduleName: config.moduleName,
            token: readStoredToken(),
            isDisposed: () => disposedRef.current,
            onConnected: (c, hex, token) => {
              failuresRef.current = 0;
              storeToken(token);
              setIdentityHex(hex);
              setConnection(c);
              setStatus("connected");
            },
            onDisconnected: (isInitialFailure, message) => {
              // Log only the first error of a disconnect episode; the reconnect
              // loop retries on a backoff and would otherwise spam the console.
              if (isInitialFailure && failuresRef.current === 0 && message) {
                logger.warn("[spacetime] connect error:", message);
              }
              setConnection(null);
              setStatus("connecting");
              scheduleReconnect(connect);
            },
          });
        })
        .catch((error: unknown): void => {
          connectingRef.current = false;
          if (disposedRef.current) return;
          logger.warn("[spacetime] failed to build connection:", error);
          scheduleReconnect(connect);
        });
    };

    const handleRecovery = (): void => {
      if (disposedRef.current) return;
      // Only reconnect if we don't have a live connection
      if (activeConnRef.current === null && !connectingRef.current) {
        logger.info("[spacetime] triggering recovery reconnect (network/focus restored)");
        failuresRef.current = 0;
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        connect();
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("online", handleRecovery);
      window.addEventListener("focus", handleRecovery);
    }

    connect();

    return () => {
      disposedRef.current = true;
      connectingRef.current = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleRecovery);
        window.removeEventListener("focus", handleRecovery);
      }
      try {
        activeConnRef.current?.disconnect();
      } catch {
        // Already closed.
      }
      activeConnRef.current = null;
    };
  }, [config]);

  const value = useMemo<SpacetimeContextValue>(
    () => ({ connection, status, identityHex }),
    [connection, status, identityHex],
  );

  return (
    <SpacetimeContext.Provider value={value}>
      {children}
    </SpacetimeContext.Provider>
  );
}

export function useSpacetime(): SpacetimeContextValue {
  return useContext(SpacetimeContext);
}
