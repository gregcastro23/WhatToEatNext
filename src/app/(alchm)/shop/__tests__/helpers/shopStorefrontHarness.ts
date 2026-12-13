/**
 * Shared fixtures for the /shop storefront DOM tests: wire-format catalog
 * items, wallet status, and a fetch stub that routes by URL and records what
 * was requested. Responses are real `Response` objects, so the storefront's
 * own readJson + zod parsing runs on them. Not a suite: Jest skips
 * `/__tests__/helpers/` (testPathIgnorePatterns).
 */
import { z } from "zod";
import type { ShopSigner } from "@/components/shop/useShopPurchase";

export const ESSENCE_25 = { spirit: 0, essence: 25, matter: 0, substance: 0 };
export const NO_COST = { spirit: 0, essence: 0, matter: 0, substance: 0 };
export const WALLET = "0x1234567890123456789012345678901234567890";
export const EXPLORER = "https://sepolia.basescan.org";

export type WireItem = Record<string, unknown>;

export function wireItem(slug: string, title: string, category: string, extra: WireItem = {}): WireItem {
  return {
    id: `id-${slug}`,
    slug,
    title,
    description: null,
    category,
    isOneTime: true,
    baseCost: ESSENCE_25,
    liveCost: ESSENCE_25,
    owned: false,
    fulfillable: false,
    ...extra,
  };
}

export function catalogBody(authenticated: boolean, items: WireItem[]): Record<string, unknown> {
  return { success: true, authenticated, balances: null, items };
}

export function walletStatus(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    configured: true,
    walletAddress: WALLET,
    walletLinked: true,
    offchain: { spirit: 1, essence: 40, matter: 0, substance: 0 },
    onchain: { spirit: 0, essence: 100, matter: 0, substance: 0 },
    chain: { chainName: "Base Sepolia", testnet: true, explorerBaseUrl: EXPLORER },
    ...extra,
  };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export interface FetchCall {
  url: string;
  body: Record<string, unknown> | null;
}

export type FetchRoute = (call: FetchCall) => Response | Promise<Response>;

const RequestBodySchema = z.record(z.string(), z.unknown());

function parseBody(init: RequestInit | undefined): Record<string, unknown> | null {
  if (typeof init?.body !== "string") return null;
  const parsed = RequestBodySchema.safeParse(JSON.parse(init.body));
  return parsed.success ? parsed.data : null;
}

/** Stub global fetch by exact URL; an unrouted URL rejects, so a stray call fails loudly. */
export function serveFetch(routes: Readonly<Record<string, FetchRoute>>): FetchCall[] {
  const calls: FetchCall[] = [];
  jest.spyOn(global, "fetch").mockImplementation((input: unknown, init?: RequestInit): Promise<Response> => {
    const call: FetchCall = { url: typeof input === "string" ? input : "", body: parseBody(init) };
    calls.push(call);
    const route = routes[call.url];
    if (route === undefined) return Promise.reject(new TypeError(`unrouted fetch: ${call.url}`));
    return Promise.resolve(route(call));
  });
  return calls;
}

/** A Privy embedded wallet whose provider signs with `sign`. */
export function privySigner(sign: () => Promise<unknown>): ShopSigner & { walletClientType: string } {
  return {
    address: WALLET,
    walletClientType: "privy",
    getEthereumProvider: () => Promise.resolve({ request: sign }),
  };
}
