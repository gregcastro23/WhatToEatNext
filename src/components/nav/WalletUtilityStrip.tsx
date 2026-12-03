"use client";

/**
 * Slim, dismissible top utility strip prompting signed-in users without a
 * linked Base wallet to connect via Privy, then routing them to `/vessel`.
 *
 * Static-cacheability invariant: performs ZERO fetches and renders nothing
 * unless `useSession().status === "authenticated"`.
 * Bundle invariant: `WalletConnectModal` (and `@privy-io/react-auth`) is
 * loaded via `next/dynamic({ ssr: false })` only once the user clicks "Connect Wallet".
 *
 * @file src/components/nav/WalletUtilityStrip.tsx
 */

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState, type JSX } from "react";
import { readJson } from "@/lib/api/json";
import {
  WALLET_STATUS_EVENT,
  getWalletStripDismissKey,
} from "@/lib/privy/walletEvents";
import {
  AccountPrivyStatusSchema,
  type AccountPrivyStatusView,
} from "@/lib/validation/accountResponseSchemas";

const LazyWalletConnectModal = dynamic(
  () => import("@/components/wallet/WalletConnectModal"),
  { ssr: false },
);

function readDismissed(key: string): boolean {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(key: string): void {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(key, "1");
    }
  } catch {
    // ignore storage failures in private mode
  }
}

export function WalletUtilityStrip(): JSX.Element | null {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const [walletStatus, setWalletStatus] = useState<AccountPrivyStatusView | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const userKey = session?.user?.id ?? session?.user?.email ?? "user";

  const fetchStatus = useCallback(async (): Promise<void> => {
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
      // Non-blocking: header chrome stays silent on transient errors.
    }
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") {
      setWalletStatus(null);
      return;
    }
    void fetchStatus();
  }, [status, userKey, fetchStatus]);

  useEffect(() => {
    if (status !== "authenticated" || typeof window === "undefined") return;
    const onWalletChanged = (): void => {
      void fetchStatus();
    };
    window.addEventListener(WALLET_STATUS_EVENT, onWalletChanged);
    return () => window.removeEventListener(WALLET_STATUS_EVENT, onWalletChanged);
  }, [status, fetchStatus]);

  const hasPendingClaim = Boolean(walletStatus?.hasPendingClaim);
  const dismissKey = getWalletStripDismissKey(userKey, hasPendingClaim);

  useEffect(() => {
    if (status !== "authenticated") {
      setDismissed(false);
      return;
    }
    setDismissed(readDismissed(dismissKey));
  }, [status, dismissKey]);

  const onAccountRoute = pathname === "/account" || Boolean(pathname?.startsWith("/account/"));
  const needsWallet =
    walletStatus !== null && (!walletStatus.connected || !walletStatus.walletAddress);
  const showStrip =
    status === "authenticated" && !onAccountRoute && needsWallet && !dismissed;

  const handleDismiss = useCallback(() => {
    writeDismissed(dismissKey);
    setDismissed(true);
  }, [dismissKey]);

  const handleConnected = useCallback(
    (walletAddress: string) => {
      setModalOpen(false);
      setWalletStatus((prev) => ({
        success: true,
        connected: true,
        privyDid: prev?.privyDid ?? null,
        walletAddress,
        hasPendingClaim: prev?.hasPendingClaim ?? false,
      }));
      router.push("/vessel");
    },
    [router],
  );

  if (!showStrip && !modalOpen) {
    return null;
  }

  return (
    <>
      {showStrip && (
        <div
          role="region"
          aria-label="Wallet connection prompt"
          style={{
            minHeight: 34,
            padding: "6px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 12,
            borderBottom: hasPendingClaim
              ? "1px solid rgba(251, 191, 36, 0.28)"
              : "1px solid rgba(139, 92, 246, 0.22)",
            background: hasPendingClaim
              ? "linear-gradient(90deg, rgba(180, 83, 9, 0.24), rgba(120, 53, 15, 0.28))"
              : "linear-gradient(90deg, rgba(76, 29, 149, 0.24), rgba(30, 27, 75, 0.28))",
            color: hasPendingClaim ? "#fde68a" : "#ddd6fe",
          }}
        >
          <span>
            {hasPendingClaim
              ? "You have a pending ESMS claim waiting — connect your wallet to receive it."
              : "Connect a Base wallet to claim ESMS on-chain and open your Vessel."}
          </span>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              style={{
                padding: "3px 10px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                border: hasPendingClaim
                  ? "1px solid rgba(251, 191, 36, 0.55)"
                  : "1px solid rgba(167, 139, 250, 0.5)",
                background: hasPendingClaim
                  ? "rgba(245, 158, 11, 0.22)"
                  : "rgba(139, 92, 246, 0.26)",
                color: "#ffffff",
              }}
            >
              Connect Wallet
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss wallet prompt"
              style={{
                background: "transparent",
                border: "none",
                color: "inherit",
                opacity: 0.7,
                cursor: "pointer",
                padding: "2px 6px",
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {modalOpen && (
        <LazyWalletConnectModal
          hasPendingClaim={hasPendingClaim}
          onClose={() => setModalOpen(false)}
          onConnected={handleConnected}
        />
      )}
    </>
  );
}
