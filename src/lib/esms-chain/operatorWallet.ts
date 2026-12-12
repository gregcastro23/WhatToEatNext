/**
 * Active ESMS operator wallet resolution, on-chain role verification, and
 * claimMint preflight simulation. Server-only.
 *
 * Keeps custody precedence identical to `minter.ts` and `redeemer.ts`:
 * Privy server wallet first, then raw private-key fallback.
 *
 * @file src/lib/esms-chain/operatorWallet.ts
 */

import { randomUUID } from "crypto";
import {
  BaseError,
  ContractFunctionExecutionError,
  ContractFunctionRevertedError,
  isAddress,
  keccak256,
  parseUnits,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { resolveAlchemyBsoConfig } from "@/lib/alchemy/bso";
import { memoize } from "@/lib/cache/memoryCache";
import {
  ESMS_ABI,
  ESMS_IDS,
  esmsChain,
  esmsContractAddress,
  esmsPublicClient,
} from "@/lib/esms-chain/contract";
import { _logger } from "@/lib/logger";

export const ESMS_MINTER_ROLE = keccak256(toHex("MINTER_ROLE"));
export const ESMS_BURNER_ROLE = keccak256(toHex("BURNER_ROLE"));

const PRIVY_WALLET_CACHE_TTL_MS = 600_000;
const HEX_KEY_RE = /^[0-9a-fA-F]{64}$/;

export type EsmsCustody = "privy" | "private-key" | "none";

export interface ActiveEsmsWallet {
  role: "minter" | "redeemer";
  custody: EsmsCustody;
  walletId: string | null;
  address: Address | null;
  configured: boolean;
}

export type MintPreflightCode =
  | "minter_unconfigured"
  | "missing_minter_role"
  | "minter_unfunded"
  | "contract_paused"
  | "simulation_reverted"
  | "rpc_unavailable";

export type MintPreflightResult =
  | { ok: true; minterAddress: Address; custody: Exclude<EsmsCustody, "none"> }
  | {
      ok: false;
      code: MintPreflightCode;
      reason: string;
      minterAddress: Address | null;
      custody: EsmsCustody;
    };

export interface EsmsRoleReader {
  readContract(args: {
    address: Address;
    abi: typeof ESMS_ABI;
    functionName: "hasRole";
    args: readonly [Hex, Address];
  }): Promise<boolean>;
}

export interface EsmsPreflightClient extends EsmsRoleReader {
  getBalance(args: { address: Address }): Promise<bigint>;
  simulateContract(args: {
    account: Address;
    address: Address;
    abi: typeof ESMS_ABI;
    functionName: "claimMint";
    args: readonly [Address, Hex, bigint[], bigint[]];
  }): Promise<unknown>;
}

export function parsePrivateKey(raw: string | undefined): `0x${string}` | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const stripped = trimmed.startsWith("0x") || trimmed.startsWith("0X") ? trimmed.slice(2) : trimmed;
  if (!HEX_KEY_RE.test(stripped)) return null;
  return `0x${stripped}`;
}

async function resolvePrivyWalletAddress(walletId: string): Promise<Address | null> {
  const { getPrivyClient } = await import("@/lib/privy/server");
  const privy = getPrivyClient();
  if (!privy) return null;
  try {
    return await memoize(`esms:privy-wallet:${walletId}`, PRIVY_WALLET_CACHE_TTL_MS, async () => {
      const wallet = await privy.walletApi.getWallet({ id: walletId });
      if (typeof wallet.address !== "string" || !isAddress(wallet.address)) {
        throw new Error(`Invalid address returned for Privy wallet ${walletId}`);
      }
      return wallet.address;
    });
  } catch (err) {
    _logger.warn(`[esms/operatorWallet] Failed to resolve Privy wallet ${walletId}:`, err);
    return null;
  }
}

export async function resolveActiveEsmsWallet(role: "minter" | "redeemer"): Promise<ActiveEsmsWallet> {
  const walletId =
    role === "minter"
      ? process.env.PRIVY_MINTER_WALLET_ID
      : (process.env.PRIVY_REDEEMER_WALLET_ID ?? process.env.PRIVY_MINTER_WALLET_ID);
  if (walletId) {
    const { getPrivyClient } = await import("@/lib/privy/server");
    if (getPrivyClient()) {
      return {
        role,
        custody: "privy",
        walletId,
        address: await resolvePrivyWalletAddress(walletId),
        configured: true,
      };
    }
  }

  const rawKey =
    role === "minter"
      ? process.env.MINTER_PRIVATE_KEY
      : (process.env.REDEEMER_PRIVATE_KEY ?? process.env.MINTER_PRIVATE_KEY);
  const hexKey = parsePrivateKey(rawKey);
  if (hexKey) {
    const { privateKeyToAccount } = await import("viem/accounts");
    return {
      role,
      custody: "private-key",
      walletId: null,
      address: privateKeyToAccount(hexKey).address,
      configured: true,
    };
  }
  return {
    role,
    custody: "none",
    walletId: null,
    address: null,
    configured: Boolean(rawKey?.trim()),
  };
}

export async function readEsmsHasRole(
  roleHash: Hex,
  account: Address,
  client: EsmsRoleReader = esmsPublicClient(),
): Promise<boolean | null> {
  try {
    return await client.readContract({
      address: esmsContractAddress(),
      abi: ESMS_ABI,
      functionName: "hasRole",
      args: [roleHash, account],
    });
  } catch (err) {
    _logger.warn("[esms/operatorWallet] hasRole read failed:", err);
    return null;
  }
}

function classifySimulationError(
  err: unknown,
  wallet: ActiveEsmsWallet,
  contract: Address,
): MintPreflightResult {
  if (err instanceof BaseError) {
    const reverted = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const name = reverted.data?.errorName;
      if (name === "EnforcedPause") {
        return { ok: false, code: "contract_paused", reason: `EsmsToken contract ${contract} is paused`, minterAddress: wallet.address, custody: wallet.custody };
      }
      if (name === "AccessControlUnauthorizedAccount") {
        return { ok: false, code: "missing_minter_role", reason: `Active ${wallet.custody} minter ${wallet.address} lacks MINTER_ROLE on ${contract}`, minterAddress: wallet.address, custody: wallet.custody };
      }
      const detail = name ?? reverted.reason ?? reverted.shortMessage;
      return { ok: false, code: "simulation_reverted", reason: `claimMint simulation reverted: ${detail}`, minterAddress: wallet.address, custody: wallet.custody };
    }
    const execErr = err.walk((e) => e instanceof ContractFunctionExecutionError);
    if (execErr instanceof ContractFunctionExecutionError && /revert/i.test(execErr.shortMessage)) {
      return { ok: false, code: "simulation_reverted", reason: `claimMint simulation reverted: ${execErr.shortMessage}`, minterAddress: wallet.address, custody: wallet.custody };
    }
    return { ok: false, code: "rpc_unavailable", reason: `claimMint simulation failed: ${err.shortMessage}`, minterAddress: wallet.address, custody: wallet.custody };
  }
  const msg = err instanceof Error ? err.message : String(err);
  const code: MintPreflightCode = /revert/i.test(msg) ? "simulation_reverted" : "rpc_unavailable";
  return { ok: false, code, reason: `claimMint simulation failed: ${msg}`, minterAddress: wallet.address, custody: wallet.custody };
}

async function verifyMinterReadiness(
  wallet: ActiveEsmsWallet,
  client: EsmsPreflightClient,
  contract: Address,
): Promise<MintPreflightResult | null> {
  if (!wallet.address) return null;
  const chainName = esmsChain().name;
  const [hasRole, balance] = await Promise.all([
    readEsmsHasRole(ESMS_MINTER_ROLE, wallet.address, client),
    client.getBalance({ address: wallet.address }).catch(() => null),
  ]);

  const bsoSponsored =
    wallet.custody === "private-key" &&
    resolveAlchemyBsoConfig(esmsChain().id).enabled;

  if (hasRole === false) {
    return {
      ok: false,
      code: "missing_minter_role",
      reason: `Active ${wallet.custody} minter ${wallet.address} lacks MINTER_ROLE on ${contract}`,
      minterAddress: wallet.address,
      custody: wallet.custody,
    };
  }
  if (balance === 0n && !bsoSponsored) {
    return {
      ok: false,
      code: "minter_unfunded",
      reason: `Active ${wallet.custody} minter ${wallet.address} has 0 ETH for gas on ${chainName}`,
      minterAddress: wallet.address,
      custody: wallet.custody,
    };
  }
  if (hasRole === null || (!bsoSponsored && balance === null)) {
    return {
      ok: false,
      code: "rpc_unavailable",
      reason: `Could not verify active ${wallet.custody} minter ${wallet.address} on ${chainName}`,
      minterAddress: wallet.address,
      custody: wallet.custody,
    };
  }
  return null;
}

export async function preflightEsmsClaimMint(
  params: {
    to: Address;
    claimId?: Hex;
    amounts: { spirit: string; essence: string; matter: string; substance: string };
  },
  deps?: {
    client?: EsmsPreflightClient;
    resolveWallet?: (role: "minter" | "redeemer") => Promise<ActiveEsmsWallet>;
  },
): Promise<MintPreflightResult> {
  const wallet = await (deps?.resolveWallet ?? resolveActiveEsmsWallet)("minter");
  if (!wallet.configured || wallet.custody === "none" || !wallet.address) {
    const reason = wallet.configured
      ? `Active ${wallet.custody} minter wallet address could not be resolved`
      : "ESMS minter is not configured";
    return { ok: false, code: "minter_unconfigured", reason, minterAddress: null, custody: wallet.custody };
  }

  const client = deps?.client ?? esmsPublicClient();
  const contract = esmsContractAddress();
  const blocked = await verifyMinterReadiness(wallet, client, contract);
  if (blocked) return blocked;

  const claimId = params.claimId ?? keccak256(toHex(`esms-preflight:${randomUUID()}`));
  const { spirit, essence, matter, substance } = params.amounts;
  const values = [spirit, essence, matter, substance].map((v) => parseUnits(v || "0", 18));

  try {
    await client.simulateContract({
      account: wallet.address,
      address: contract,
      abi: ESMS_ABI,
      functionName: "claimMint",
      args: [params.to, claimId, [...ESMS_IDS], values],
    });
    return { ok: true, minterAddress: wallet.address, custody: wallet.custody };
  } catch (err) {
    return classifySimulationError(err, wallet, contract);
  }
}
