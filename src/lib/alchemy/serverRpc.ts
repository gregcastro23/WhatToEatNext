import "server-only";

import { fallback, http, type Chain, type Transport } from "viem";
import { isRpcUrl } from "@/lib/rpcUrl";

/**
 * Server-only Alchemy EVM RPC helpers.
 *
 * Keeps `ALCHEMY_API_KEY` strictly on the server: client payloads and UI helpers
 * receive only `publicRpcUrlForChain()` (key-free default chain RPC), while
 * server-side reads/writes use `serverTransportFor()`.
 *
 * Explicit per-chain RPC overrides (`BASE_RPC_URL`, `BASE_SEPOLIA_RPC_URL`, etc.)
 * take precedence over `ALCHEMY_API_KEY` so dedicated apps such as
 * `WTEN Base Sepolia - Prod V2` stay unaffected until explicitly converged.
 *
 * @file src/lib/alchemy/serverRpc.ts
 */

export const ALCHEMY_CHAIN_BASE_URLS: Readonly<Record<number, string>> = {
  1: "https://eth-mainnet.g.alchemy.com/v2",
  8453: "https://base-mainnet.g.alchemy.com/v2",
  84532: "https://base-sepolia.g.alchemy.com/v2",
  11155111: "https://eth-sepolia.g.alchemy.com/v2",
  5042002: "https://arc-testnet.g.alchemy.com/v2",
};

/**
 * Resolve the server-only Alchemy App RPC API key from `ALCHEMY_API_KEY`.
 * Rejects URL-shaped values so a full RPC URL is never concatenated onto
 * `ALCHEMY_CHAIN_BASE_URLS`.
 */
export function resolveAlchemyApiKey(): string | undefined {
  const raw = process.env.ALCHEMY_API_KEY?.trim();
  if (!raw || isRpcUrl(raw)) return undefined;
  return raw;
}

/**
 * Key-free public RPC URL for `chain`, safe to surface in client metadata or
 * error diagnostics.
 */
export function publicRpcUrlForChain(chain: {
  readonly rpcUrls?: { readonly default?: { readonly http?: readonly string[] } };
}): string | undefined {
  return chain.rpcUrls?.default?.http?.[0];
}

/**
 * Build a server-only viem `Transport` for `chain`.
 *
 * Precedence:
 * 1. `explicitRpcUrl` (e.g. `BASE_SEPOLIA_RPC_URL` / `BASE_RPC_URL`).
 * 2. `ALCHEMY_API_KEY` against `ALCHEMY_CHAIN_BASE_URLS[chain.id]`, falling
 *    back to the chain's key-free public RPC URL if available.
 * 3. The chain's key-free public RPC URL.
 */
export function serverTransportFor(
  chain: Chain,
  explicitRpcUrl?: string,
): Transport {
  const override = explicitRpcUrl?.trim();
  if (override) {
    return http(override);
  }

  const publicUrl = publicRpcUrlForChain(chain);
  const apiKey = resolveAlchemyApiKey();
  const alchemyBase = ALCHEMY_CHAIN_BASE_URLS[chain.id];

  if (apiKey && alchemyBase) {
    const alchemyTransport = http(`${alchemyBase}/${apiKey}`);
    return publicUrl
      ? fallback([alchemyTransport, http(publicUrl)])
      : alchemyTransport;
  }

  return http(publicUrl);
}
