/**
 * On-chain ESMS (soulbound ERC-1155 on Base) — addresses, ABI, reads.
 * Phase 1: read balances + (via minter.ts) mint settled claims. Off-chain WTEN
 * ledger stays authoritative; on-chain is a claim/mirror.
 */

import { createPublicClient, isAddress, type Address } from 'viem'
import { base, baseSepolia } from 'viem/chains'
import { serverTransportFor } from '@/lib/alchemy/serverRpc'
import { readRpcUrl } from '@/lib/rpcUrl'

/** Token ids on the ERC-1155 (must match EsmsToken.sol). */
export const ESMS_IDS = [0n, 1n, 2n, 3n] as const // spirit, essence, matter, substance

/** ABI for the ESMS calls PA needs: claim/mint (Phase 1) + shop redeem/burn (Phase 2). */
export const ESMS_ABI = [
  {
    type: 'function',
    name: 'claimMint',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'claimId', type: 'bytes32' },
      { name: 'ids', type: 'uint256[]' },
      { name: 'amounts', type: 'uint256[]' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'balanceOfBatch',
    stateMutability: 'view',
    inputs: [
      { name: 'accounts', type: 'address[]' },
      { name: 'ids', type: 'uint256[]' },
    ],
    outputs: [{ type: 'uint256[]' }],
  },
  {
    type: 'function',
    name: 'claimed',
    stateMutability: 'view',
    inputs: [{ name: 'claimId', type: 'bytes32' }],
    outputs: [{ type: 'bool' }],
  },
  {
    // Phase 2 — shop spend: user-signed self-burn against a unique orderId.
    type: 'function',
    name: 'redeem',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'orderId', type: 'bytes32' },
      { name: 'ids', type: 'uint256[]' },
      { name: 'amounts', type: 'uint256[]' },
    ],
    outputs: [],
  },
  {
    // Phase 2 — shop spend: backend-sponsored burn of `from`'s balance (BURNER_ROLE),
    // now gated by the holder's EIP-712 RedeemAuthorization signature + deadline.
    type: 'function',
    name: 'redeemFor',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'orderId', type: 'bytes32' },
      { name: 'ids', type: 'uint256[]' },
      { name: 'amounts', type: 'uint256[]' },
      { name: 'deadline', type: 'uint256' },
      { name: 'sig', type: 'bytes' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'redeemedOrders',
    stateMutability: 'view',
    inputs: [{ name: 'orderId', type: 'bytes32' }],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'hasRole',
    stateMutability: 'view',
    inputs: [
      { name: 'role', type: 'bytes32' },
      { name: 'account', type: 'address' },
    ],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'paused',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'error',
    name: 'AccessControlUnauthorizedAccount',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'neededRole', type: 'bytes32' },
    ],
  },
  {
    type: 'error',
    name: 'EnforcedPause',
    inputs: [],
  },
  {
    type: 'error',
    name: 'ERC1155InvalidReceiver',
    inputs: [{ name: 'receiver', type: 'address' }],
  },
  {
    type: 'event',
    name: 'Redeemed',
    inputs: [
      { name: 'from', type: 'address', indexed: true },
      { name: 'orderId', type: 'bytes32', indexed: true },
      { name: 'ids', type: 'uint256[]', indexed: false },
      { name: 'amounts', type: 'uint256[]', indexed: false },
    ],
    anonymous: false,
  },
] as const

export function esmsChain() {
  return (process.env.NEXT_PUBLIC_ESMS_CHAIN ?? 'base-sepolia') === 'base' ? base : baseSepolia
}

/** CAIP-2 chain id, e.g. "eip155:8453" (Base) or "eip155:84532" (Base Sepolia). */
export function esmsCaip2(): string {
  return `eip155:${esmsChain().id}`
}

export function esmsContractAddress(): Address {
  const a = process.env.ESMS_CONTRACT_ADDRESS
  if (!a) throw new Error('ESMS_CONTRACT_ADDRESS is not set')
  return a as Address
}

export function esmsRpcUrl(): string | undefined {
  return readRpcUrl(esmsChain().id === base.id ? 'BASE_RPC_URL' : 'BASE_SEPOLIA_RPC_URL')
}

export function esmsPublicClient() {
  const chain = esmsChain()
  return createPublicClient({ chain, transport: serverTransportFor(chain, esmsRpcUrl()) })
}

export type EsmsContractStatus =
  | 'ready'
  | 'not-configured'
  | 'invalid-address'
  | 'rpc-error'
  | 'rpc-chain-mismatch'
  | 'contract-missing'
  | 'read-failed'

export interface EsmsContractCheck {
  status: EsmsContractStatus
  address: string | null
  expectedChainId: number
  rpcChainId: number | null
  message: string
}

interface EsmsProbeClient {
  getChainId(): Promise<number>
  getBytecode(args: { address: Address }): Promise<`0x${string}` | undefined>
  readContract(args: {
    address: Address
    abi: typeof ESMS_ABI
    functionName: 'redeemedOrders'
    args: readonly [`0x${string}`]
  }): Promise<boolean>
}

/** Check the actual RPC chain, deployed bytecode, and the shop audit read. */
export async function probeEsmsContract(client: EsmsProbeClient = esmsPublicClient()): Promise<EsmsContractCheck> {
  const expectedChainId = esmsChain().id
  const address = process.env.ESMS_CONTRACT_ADDRESS ?? null
  const result = (status: EsmsContractStatus, message: string, rpcChainId: number | null = null): EsmsContractCheck => ({
    status, address, expectedChainId, rpcChainId, message,
  })

  let rpcChainId: number
  try {
    rpcChainId = await client.getChainId()
  } catch {
    return result('rpc-error', `ESMS RPC did not return a chain ID for eip155:${expectedChainId}`)
  }
  if (rpcChainId !== expectedChainId) {
    return result('rpc-chain-mismatch', `ESMS RPC reports eip155:${rpcChainId}; configured chain is eip155:${expectedChainId}`, rpcChainId)
  }
  if (!address) return result('not-configured', 'ESMS_CONTRACT_ADDRESS is not set', rpcChainId)
  if (!isAddress(address)) return result('invalid-address', 'ESMS_CONTRACT_ADDRESS is not a valid EVM address', rpcChainId)

  let code: `0x${string}` | undefined
  try {
    code = await client.getBytecode({ address })
  } catch {
    return result('rpc-error', `Could not read ESMS contract code at ${address} on eip155:${rpcChainId}`, rpcChainId)
  }
  if (!code || code === '0x') {
    return result('contract-missing', `No ESMS contract code at ${address} on eip155:${rpcChainId}; check ESMS_CONTRACT_ADDRESS and NEXT_PUBLIC_ESMS_CHAIN`, rpcChainId)
  }

  try {
    await client.readContract({
      address,
      abi: ESMS_ABI,
      functionName: 'redeemedOrders',
      args: [`0x${'0'.repeat(64)}`],
    })
  } catch {
    return result('read-failed', `ESMS contract at ${address} on eip155:${rpcChainId} did not answer redeemedOrders(bytes32)`, rpcChainId)
  }
  return result('ready', `ESMS redeemedOrders is readable at ${address} on eip155:${rpcChainId}`, rpcChainId)
}

export interface OnchainEsms { spirit: bigint; essence: bigint; matter: bigint; substance: bigint }

/** Read on-chain ESMS balances [spirit, essence, matter, substance] for an address. */
export async function readEsmsBalances(address: Address): Promise<OnchainEsms> {
  const accounts = ESMS_IDS.map(() => address)
  const res = await esmsPublicClient().readContract({
    address: esmsContractAddress(),
    abi: ESMS_ABI,
    functionName: 'balanceOfBatch',
    args: [accounts, [...ESMS_IDS]],
  })
  const [spirit, essence, matter, substance] = res
  if (
    spirit === undefined ||
    essence === undefined ||
    matter === undefined ||
    substance === undefined
  ) {
    throw new Error('esms-chain: balanceOfBatch returned fewer than four balances')
  }
  return { spirit, essence, matter, substance }
}

/**
 * Balances for many wallets in ONE `balanceOfBatch` eth_call (4 ids per
 * wallet), instead of one request per wallet. The hourly invariant check did
 * the latter against the public Base Sepolia RPC and hit "over rate limit" on
 * nearly every run, so it rarely verified all the wallets it scanned.
 */
export async function readEsmsBalancesMany(addresses: readonly Address[]): Promise<OnchainEsms[]> {
  if (addresses.length === 0) return []
  const res = await esmsPublicClient().readContract({
    address: esmsContractAddress(),
    abi: ESMS_ABI,
    functionName: 'balanceOfBatch',
    args: [addresses.flatMap((a) => ESMS_IDS.map(() => a)), addresses.flatMap(() => [...ESMS_IDS])],
  })
  return addresses.map((_, i) => {
    const [spirit, essence, matter, substance] = res.slice(i * 4, i * 4 + 4)
    if (spirit === undefined || essence === undefined || matter === undefined || substance === undefined) {
      throw new Error('esms-chain: balanceOfBatch returned fewer balances than requested')
    }
    return { spirit, essence, matter, substance }
  })
}

/**
 * Whether a claim id has been minted. With `atBlock`, the state as of the end of that block.
 *
 * Read at the block that reverted a mint before refunding it: a node that lags behind that
 * block cannot answer, so the read fails and the claim stays open, where a read at the chain
 * head could answer `false` for a claim an earlier transaction already minted.
 */
export async function readEsmsClaimed(claimId: `0x${string}`, atBlock?: bigint): Promise<boolean> {
  return esmsPublicClient().readContract({
    address: esmsContractAddress(),
    abi: ESMS_ABI,
    functionName: 'claimed',
    args: [claimId],
    ...(atBlock !== undefined ? { blockNumber: atBlock } : {}),
  })
}

/** Whether a shop redeem order has already been burned on-chain (idempotency read). */
export async function readEsmsRedeemed(orderId: `0x${string}`): Promise<boolean> {
  return esmsPublicClient().readContract({
    address: esmsContractAddress(),
    abi: ESMS_ABI,
    functionName: 'redeemedOrders',
    args: [orderId],
  })
}

/** True when the on-chain ESMS contract is configured (deployed + address set). */
export function esmsOnchainConfigured(): boolean {
  return Boolean(process.env.ESMS_CONTRACT_ADDRESS)
}

// ── EIP-712 RedeemAuthorization (holder consent for a sponsored redeemFor) ───────

/** EIP-712 domain for the deployed EsmsToken — must match EsmsToken.initialize("EsmsToken","1"). */
export function esmsEip712Domain() {
  return {
    name: 'EsmsToken',
    version: '1',
    chainId: esmsChain().id,
    verifyingContract: esmsContractAddress(),
  } as const
}

/** Must match EsmsToken.REDEEM_AUTH_TYPEHASH exactly. */
export const REDEEM_AUTH_TYPES = {
  RedeemAuthorization: [
    { name: 'from', type: 'address' },
    { name: 'orderId', type: 'bytes32' },
    { name: 'ids', type: 'uint256[]' },
    { name: 'amounts', type: 'uint256[]' },
    { name: 'deadline', type: 'uint256' },
  ],
} as const

/**
 * Build the typed-data challenge a buyer signs to authorize a sponsored {redeemFor}.
 * Numeric fields are returned as strings so the payload is JSON-safe over the wire;
 * the client converts ids/amounts/deadline back to bigint before signTypedData.
 */
export function buildRedeemAuthChallenge(params: {
  from: Address
  orderId: `0x${string}`
  values: bigint[]
  deadline: bigint
}) {
  const ids = [...ESMS_IDS]
  return {
    domain: {
      ...esmsEip712Domain(),
      chainId: esmsChain().id,
    },
    types: REDEEM_AUTH_TYPES,
    primaryType: 'RedeemAuthorization' as const,
    message: {
      from: params.from,
      orderId: params.orderId,
      ids: ids.map(String),
      amounts: params.values.map(String),
      deadline: params.deadline.toString(),
    },
  }
}
