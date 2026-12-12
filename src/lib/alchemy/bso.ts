import "server-only";

import { isHex, type Address, type Chain, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { resolveAlchemyApiKey } from "./serverRpc";

/**
 * Server-only Alchemy Gas Manager EIP-7702 Batch-Smart-Ops (BSO) sponsorship.
 *
 * Mirrors AlchmAgentsSolana's `lib/erc8004/register-client.ts` policy rules:
 * - Testnets read ONLY `ALCHEMY_GAS_POLICY_ID_TESTNET` (fallback `ALCHEMY_GAS_POLICY_ID`).
 * - Mainnets (`1`, `8453`) read ONLY `ALCHEMY_GAS_POLICY_ID_MAINNET` (never
 *   falling back to testnet policies) and stay blocked unless
 *   `ALLOW_MAINNET_ANCHOR_RELAY === "true"` AND `adminAuthorized === true`.
 * - Arc Testnet (`5042002`) requires `ALCHEMY_ARC_BSO_ENABLED === "true"`.
 * - `@alchemy/wallet-apis` is server-only and loaded lazily.
 *
 * @file src/lib/alchemy/bso.ts
 */

export const MAINNET_CHAIN_IDS: ReadonlySet<number> = new Set([1, 8453]);
export const ARC_TESTNET_CHAIN_ID = 5042002;
export const SUPPORTED_BSO_CHAIN_IDS: ReadonlySet<number> = new Set([
  1,
  8453,
  84532,
  11155111,
  ARC_TESTNET_CHAIN_ID,
]);

export function isMainnetChainId(chainId: number): boolean {
  return MAINNET_CHAIN_IDS.has(chainId);
}

export function isMainnetRelayAllowed(opts?: {
  adminAuthorized?: boolean;
}): boolean {
  return (
    process.env.ALLOW_MAINNET_ANCHOR_RELAY === "true" &&
    opts?.adminAuthorized === true
  );
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

export function resolveAlchemyGasPolicyId(chainId: number): string | undefined {
  if (isMainnetChainId(chainId)) {
    return nonEmpty(process.env.ALCHEMY_GAS_POLICY_ID_MAINNET);
  }
  return (
    nonEmpty(process.env.ALCHEMY_GAS_POLICY_ID_TESTNET) ??
    nonEmpty(process.env.ALCHEMY_GAS_POLICY_ID)
  );
}

export function isAlchemyBsoSupportedChain(chainId: number): boolean {
  if (chainId === ARC_TESTNET_CHAIN_ID) {
    return process.env.ALCHEMY_ARC_BSO_ENABLED === "true";
  }
  return SUPPORTED_BSO_CHAIN_IDS.has(chainId);
}

export type AlchemyBsoDisabledReason =
  | "unsupported_chain"
  | "mainnet_relay_blocked"
  | "missing_api_key"
  | "missing_policy_id";

export type AlchemyBsoResolution =
  | { enabled: true; apiKey: string; policyId: string }
  | { enabled: false; reason: AlchemyBsoDisabledReason };

export function resolveAlchemyBsoConfig(
  chainId: number,
  opts?: { adminAuthorized?: boolean },
): AlchemyBsoResolution {
  if (!isAlchemyBsoSupportedChain(chainId)) {
    return { enabled: false, reason: "unsupported_chain" };
  }
  if (isMainnetChainId(chainId) && !isMainnetRelayAllowed(opts)) {
    return { enabled: false, reason: "mainnet_relay_blocked" };
  }
  const apiKey = resolveAlchemyApiKey();
  if (!apiKey) {
    return { enabled: false, reason: "missing_api_key" };
  }
  const policyId = resolveAlchemyGasPolicyId(chainId);
  if (!policyId) {
    return { enabled: false, reason: "missing_policy_id" };
  }
  return { enabled: true, apiKey, policyId };
}

export interface SponsoredCallReceiptLog {
  address: string;
  topics: readonly string[];
  data: string;
}

export interface AlchemySponsoredCallResult {
  txHash: Hex;
  sponsored: true;
  receiptLogs?: readonly SponsoredCallReceiptLog[];
}

export interface AlchemySmartWalletClientLike {
  sendCalls(params: {
    calls: Array<{ to: Address; data: Hex; value: bigint }>;
    capabilities: { paymaster: { policyId: string } };
  }): Promise<unknown>;
  waitForCallsStatus(params: { id: string; timeout: number }): Promise<unknown>;
}

type DefaultTransport = ReturnType<
  typeof import("@alchemy/wallet-apis")["alchemyWalletTransport"]
>;

export interface AlchemyWalletApisModule<TTransport = DefaultTransport> {
  alchemyWalletTransport: (config: { apiKey: string }) => TTransport;
  createSmartWalletClient: (params: {
    signer: ReturnType<typeof privateKeyToAccount>;
    transport: TTransport;
    chain: Chain;
    paymaster: { policyId: string };
  }) => AlchemySmartWalletClientLike;
}

export type AlchemyWalletApisLoader<TTransport = DefaultTransport> = () => Promise<
  AlchemyWalletApisModule<TTransport>
>;

async function defaultLoadWalletApis(): Promise<AlchemyWalletApisModule> {
  return import("@alchemy/wallet-apis");
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUnknownArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function extractCallId(sendRes: unknown): string | undefined {
  if (!isObjectRecord(sendRes)) return undefined;
  if (typeof sendRes.id === "string" && sendRes.id.length > 0) {
    return sendRes.id;
  }
  if (isUnknownArray(sendRes.preparedCallIds)) {
    const [first] = sendRes.preparedCallIds;
    if (typeof first === "string" && first.length > 0) return first;
  }
  return undefined;
}

function extractReceiptLogs(
  logs: unknown,
): readonly SponsoredCallReceiptLog[] | undefined {
  if (!Array.isArray(logs)) return undefined;
  const parsed: SponsoredCallReceiptLog[] = [];
  for (const entry of logs) {
    if (!isObjectRecord(entry)) continue;
    const { address, topics, data } = entry;
    if (
      typeof address === "string" &&
      typeof data === "string" &&
      Array.isArray(topics) &&
      topics.every((t): t is string => typeof t === "string")
    ) {
      parsed.push({ address, topics, data });
    }
  }
  return parsed.length > 0 ? parsed : undefined;
}

function parseSponsoredCallStatus(raw: unknown): AlchemySponsoredCallResult {
  if (!isObjectRecord(raw)) {
    throw new Error("Alchemy waitForCallsStatus returned no transactionHash receipt");
  }
  if (typeof raw.status === "string" && raw.status !== "success") {
    throw new Error(`Alchemy sponsored call bundle failed (status=${raw.status})`);
  }
  let firstReceipt: unknown;
  if (isUnknownArray(raw.receipts)) [firstReceipt] = raw.receipts;
  const rawHash = isObjectRecord(firstReceipt) ? firstReceipt.transactionHash : undefined;
  if (typeof rawHash !== "string" || !isHex(rawHash)) {
    throw new Error("Alchemy waitForCallsStatus returned no transactionHash receipt");
  }
  const receiptLogs = isObjectRecord(firstReceipt)
    ? extractReceiptLogs(firstReceipt.logs)
    : undefined;
  return receiptLogs
    ? { txHash: rawHash, sponsored: true, receiptLogs }
    : { txHash: rawHash, sponsored: true };
}

async function runSmartClientCall<TTransport>(
  mod: AlchemyWalletApisModule<TTransport>,
  params: {
    privateKey: Hex;
    apiKey: string;
    policyId: string;
    chain: Chain;
    to: Address;
    data: Hex;
    value: bigint;
    timeoutMs: number;
  },
): Promise<AlchemySponsoredCallResult> {
  const smartClient = mod.createSmartWalletClient({
    signer: privateKeyToAccount(params.privateKey),
    transport: mod.alchemyWalletTransport({ apiKey: params.apiKey }),
    chain: params.chain,
    paymaster: { policyId: params.policyId },
  });
  const sendRes = await smartClient.sendCalls({
    calls: [{ to: params.to, data: params.data, value: params.value }],
    capabilities: { paymaster: { policyId: params.policyId } },
  });
  const callId = extractCallId(sendRes);
  if (!callId) throw new Error("Alchemy sendCalls returned no call ID");
  const rawStatus = await smartClient.waitForCallsStatus({
    id: callId,
    timeout: params.timeoutMs,
  });
  return parseSponsoredCallStatus(rawStatus);
}

export async function sendAlchemySponsoredCall<
  TTransport = DefaultTransport,
>(params: {
  privateKey: Hex;
  chain: Chain;
  to: Address;
  data: Hex;
  value?: bigint;
  timeoutMs?: number;
  adminAuthorized?: boolean;
  loadWalletApis?: AlchemyWalletApisLoader<TTransport>;
}): Promise<AlchemySponsoredCallResult> {
  const config = resolveAlchemyBsoConfig(
    params.chain.id,
    params.adminAuthorized === true ? { adminAuthorized: true } : undefined,
  );
  if (!config.enabled) {
    throw new Error(`Alchemy BSO sponsorship disabled (${config.reason})`);
  }
  const shared = {
    privateKey: params.privateKey,
    apiKey: config.apiKey,
    policyId: config.policyId,
    chain: params.chain,
    to: params.to,
    data: params.data,
    value: params.value ?? 0n,
    timeoutMs: params.timeoutMs ?? 90_000,
  };
  return params.loadWalletApis
    ? runSmartClientCall(await params.loadWalletApis(), shared)
    : runSmartClientCall(await defaultLoadWalletApis(), shared);
}
