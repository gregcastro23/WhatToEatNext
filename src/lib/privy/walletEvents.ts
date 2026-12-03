/**
 * Client-side event bus and session-storage keys for Privy wallet link state.
 *
 * Kept free of `@privy-io/react-auth` so lightweight header / vessel surfaces
 * can listen for wallet links without pulling the web3 SDK into their bundle.
 *
 * @file src/lib/privy/walletEvents.ts
 */

export const WALLET_STATUS_EVENT = "alchm:wallet-status-changed";

export function dispatchWalletStatusChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WALLET_STATUS_EVENT));
}

export function getWalletStripDismissKey(userId: string, escalated: boolean): string {
  return `alchm:wallet-strip:dismissed:${userId}:${escalated ? "pending" : "default"}`;
}
