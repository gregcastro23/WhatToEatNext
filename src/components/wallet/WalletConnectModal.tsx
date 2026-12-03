"use client";

/**
 * Lazy on-demand Privy wallet connect modal.
 *
 * Dynamically imported (`ssr: false`) by the header utility strip and /vessel so
 * `@privy-io/react-auth` stays completely out of the global bundle until the user
 * clicks "Connect Wallet". Links the verified Privy DID on the server, handles
 * 409 DID-conflict errors in-place, and waits for a non-null Base walletAddress
 * before invoking `onConnected`.
 *
 * @file src/components/wallet/WalletConnectModal.tsx
 */

import { PrivyProvider, usePrivy, useWallets } from "@privy-io/react-auth";
import { Loader2, ShieldAlert, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import { base, baseSepolia } from "viem/chains";
import { readJson } from "@/lib/api/json";
import { dispatchWalletStatusChanged } from "@/lib/privy/walletEvents";
import { AccountPrivyLinkSchema } from "@/lib/validation/accountResponseSchemas";

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || "cmi9t84qs00acl80dam2j8195";
const WALLET_HYDRATE_WAIT_MS = 2500;
const PROVISION_RETRY_DELAY_MS = 1200;
const MAX_PROVISION_RETRIES = 3;

function withTestnet<T extends typeof base | typeof baseSepolia>(chain: T): T & { testnet: boolean } {
  return {
    ...chain,
    testnet: Boolean(chain.testnet),
  };
}

const ESMS_CHAIN = withTestnet(process.env.NEXT_PUBLIC_ESMS_CHAIN === "base" ? base : baseSepolia);
const BASE_CHAIN = withTestnet(base);

export interface WalletConnectModalProps {
  onClose: () => void;
  onConnected: (walletAddress: string) => void;
  hasPendingClaim?: boolean;
}

type ModalPhase =
  | "initializing"
  | "awaiting_privy"
  | "linking"
  | "provisioning"
  | "conflict"
  | "error";

function WalletConnectModalInner({
  onClose,
  onConnected,
  hasPendingClaim = false,
}: WalletConnectModalProps): JSX.Element {
  const { login, ready, authenticated, getAccessToken } = usePrivy();
  const { wallets } = useWallets();

  const [phase, setPhase] = useState<ModalPhase>("initializing");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [retryCount, setRetryCount] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  const loginTriggeredRef = useRef(false);
  const inFlightRef = useRef(false);
  const completedRef = useRef(false);
  const phaseRef = useRef<ModalPhase>("initializing");
  phaseRef.current = phase;
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearRetryTimer, [clearRetryTimer]);

  // Escape closes the modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Auto-open Privy login dialog once SDK is ready and user isn't Privy-authenticated yet.
  useEffect(() => {
    if (!ready) {
      setPhase("initializing");
      return;
    }
    if (!authenticated) {
      setPhase("awaiting_privy");
      if (!loginTriggeredRef.current) {
        loginTriggeredRef.current = true;
        login();
      }
    }
  }, [ready, authenticated, login]);

  // Once Privy is authenticated, allow a brief window for embedded wallet creation
  // (`wallets.length > 0`) before calling POST /api/account/privy.
  useEffect(() => {
    if (!ready || !authenticated) {
      setHydrated(false);
      return;
    }
    if (wallets.length > 0) {
      setHydrated(true);
      return;
    }
    const timer = setTimeout(() => {
      setHydrated(true);
    }, WALLET_HYDRATE_WAIT_MS);
    return () => clearTimeout(timer);
  }, [ready, authenticated, wallets.length]);

  const performLink = useCallback(
    async (attempt: number): Promise<void> => {
      if (inFlightRef.current || completedRef.current) return;
      inFlightRef.current = true;
      setPhase(attempt > 0 ? "provisioning" : "linking");
      setErrorMessage("");

      try {
        const token = await getAccessToken();
        if (!token) {
          setPhase("error");
          setErrorMessage("Could not acquire a Privy session token. Please try again.");
          return;
        }

        const res = await fetch("/api/account/privy", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ privyToken: token }),
        });

        const json = await readJson(res, {
          parse: (raw) => AccountPrivyLinkSchema.parse(raw),
        });

        if (res.status === 409) {
          setPhase("conflict");
          setErrorMessage(
            json.error || "This Privy identity is already linked to another account.",
          );
          return;
        }

        if (!res.ok || !json.success) {
          setPhase("error");
          setErrorMessage(json.error || "Failed to link your wallet. Please try again.");
          return;
        }

        const address = typeof json.walletAddress === "string" ? json.walletAddress.trim() : "";
        if (address.length > 0) {
          completedRef.current = true;
          dispatchWalletStatusChanged();
          onConnected(address);
          return;
        }

        // Wallet address is still null — embedded wallet may still be provisioning on Privy.
        if (attempt < MAX_PROVISION_RETRIES) {
          setPhase("provisioning");
          clearRetryTimer();
          retryTimerRef.current = setTimeout(() => {
            setRetryCount(attempt + 1);
          }, PROVISION_RETRY_DELAY_MS);
          return;
        }

        setPhase("error");
        setErrorMessage(
          "Your Privy identity linked, but your Base wallet is still provisioning. Retry below or finish setup on Wallet & Account.",
        );
      } catch (err) {
        setPhase("error");
        setErrorMessage(err instanceof Error ? err.message : "Failed to connect wallet.");
      } finally {
        inFlightRef.current = false;
      }
    },
    [clearRetryTimer, getAccessToken, onConnected],
  );

  // Trigger server-side linking once Privy is authenticated and wallet hydration settles
  // (or when `wallets.length` increases or the provisioning retry counter advances).
  useEffect(() => {
    if (!ready || !authenticated || !hydrated) return;
    if (completedRef.current || phaseRef.current === "conflict" || phaseRef.current === "error") return;
    void performLink(retryCount);
  }, [ready, authenticated, hydrated, retryCount, wallets.length, performLink]);

  const handleManualRetry = useCallback(() => {
    clearRetryTimer();
    setErrorMessage("");
    setRetryCount(0);
    setPhase("linking");
    void performLink(0);
  }, [clearRetryTimer, performLink]);

  const handleOpenPrompt = useCallback(() => {
    if (!ready) return;
    login();
  }, [ready, login]);

  const isConflict = phase === "conflict";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(5, 4, 10, 0.78)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <button
        type="button"
        aria-label="Dismiss wallet backdrop"
        tabIndex={-1}
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "default",
        }}
      />
      <div
        role={isConflict ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-label={isConflict ? "Attunement Conflict" : "Connect wallet"}
        style={{
          width: "100%",
          maxWidth: 440,
          background: "rgba(18, 16, 28, 0.96)",
          border: isConflict
            ? "1px solid rgba(239, 68, 68, 0.45)"
            : "1px solid rgba(139, 92, 246, 0.35)",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.65)",
          color: "var(--fg, #e2e8f0)",
          position: "relative",
          zIndex: 1,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wallet dialog"
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            background: "transparent",
            border: "none",
            color: "var(--fg-mute, #94a3b8)",
            cursor: "pointer",
            padding: 4,
          }}
        >
          <X style={{ width: 16, height: 16 }} />
        </button>

        {isConflict ? (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#f87171", marginBottom: 10 }}>
              <ShieldAlert style={{ width: 20, height: 20 }} />
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Attunement Conflict</h2>
            </div>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.55, color: "#cbd5e1" }}>
              {errorMessage}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  background: "rgba(239, 68, 68, 0.2)",
                  border: "1px solid rgba(239, 68, 68, 0.45)",
                  color: "#fecaca",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <Wallet style={{ width: 18, height: 18, color: "#a78bfa" }} />
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {hasPendingClaim ? "Connect Wallet for Pending Claim" : "Connect Base Wallet"}
              </h2>
            </div>

            <p style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.55, color: "#94a3b8" }}>
              {hasPendingClaim
                ? "Link your Privy wallet so your waiting ESMS claim can settle on-chain, then open your Vessel."
                : "Link a gas-sponsored Base wallet via Privy to claim ESMS on-chain and open your Vessel."}
            </p>

            {(phase === "initializing" || phase === "linking" || phase === "provisioning") && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "rgba(139, 92, 246, 0.08)",
                  border: "1px solid rgba(139, 92, 246, 0.25)",
                  fontSize: 13,
                  color: "#ddd6fe",
                  marginBottom: 16,
                }}
              >
                <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />
                <span>
                  {phase === "initializing" && "Preparing wallet connection…"}
                  {phase === "linking" && "Verifying and linking your wallet…"}
                  {phase === "provisioning" && "Provisioning your Base wallet…"}
                </span>
              </div>
            )}

            {phase === "error" && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "rgba(239, 68, 68, 0.08)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  fontSize: 12.5,
                  color: "#fca5a5",
                  marginBottom: 16,
                  lineHeight: 1.5,
                }}
              >
                {errorMessage}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
              {phase === "error" && (
                <Link
                  href="/account"
                  onClick={onClose}
                  style={{
                    fontSize: 12,
                    color: "#c4b5fd",
                    textDecoration: "underline",
                    marginRight: "auto",
                  }}
                >
                  Open Wallet & Account
                </Link>
              )}
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: "transparent",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  color: "#cbd5e1",
                  fontSize: 12.5,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              {phase === "awaiting_privy" && (
                <button
                  type="button"
                  onClick={handleOpenPrompt}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Open Wallet Prompt
                </button>
              )}
              {phase === "error" && (
                <button
                  type="button"
                  onClick={handleManualRetry}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function WalletConnectModal(props: WalletConnectModalProps): JSX.Element {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ["email", "google", "wallet"],
        embeddedWallets: {
          ethereum: { createOnLogin: "users-without-wallets" },
          solana: { createOnLogin: "off" },
        },
        defaultChain: ESMS_CHAIN,
        supportedChains: ESMS_CHAIN.id === BASE_CHAIN.id ? [BASE_CHAIN] : [ESMS_CHAIN, BASE_CHAIN],
        appearance: {
          theme: "dark",
          accentColor: "#805ad5",
          logo: "/alchm-icon-192.png",
        },
      }}
    >
      <WalletConnectModalInner {...props} />
    </PrivyProvider>
  );
}
