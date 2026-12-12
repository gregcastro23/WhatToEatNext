/**
 * ESMS minter — settles an off-chain claim on-chain by calling EsmsToken.claimMint.
 *
 * Custody (per decision): a **Privy server wallet** (no raw key) holds MINTER_ROLE —
 * configured via PRIVY_MINTER_WALLET_ID. A viem private-key signer (MINTER_PRIVATE_KEY)
 * is a fallback for local/testnet. The minter (backend) pays gas, so the user pays
 * nothing to claim (Phase 1 needs no paymaster).
 */

import {
  createWalletClient,
  encodeFunctionData,
  parseUnits,
  type Address,
  type Hex,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { resolveAlchemyBsoConfig, sendAlchemySponsoredCall } from '@/lib/alchemy/bso'
import { serverTransportFor } from '@/lib/alchemy/serverRpc'
import { getPrivyClient } from '@/lib/privy/server'
import {
  ESMS_ABI,
  ESMS_IDS,
  esmsCaip2,
  esmsChain,
  esmsContractAddress,
  esmsRpcUrl,
} from './contract'
import { parsePrivateKey, preflightEsmsClaimMint, type MintPreflightResult } from './operatorWallet'

export { preflightEsmsClaimMint, type MintPreflightResult }

/** ESMS amounts as decimal strings (from the off-chain Decimal(12,4) ledger). */
export interface EsmsAmounts { spirit: string; essence: string; matter: string; substance: string }

/** Scale ledger decimals → 18-dp on-chain bigints, ordered [spirit, essence, matter, substance]. */
function toOnchainAmounts(a: EsmsAmounts): bigint[] {
  return [a.spirit, a.essence, a.matter, a.substance].map(v => parseUnits(v || '0', 18))
}

/** True when a claim-mint custody path is configured (Privy server wallet or raw key). */
export function minterConfigured(): boolean {
  return Boolean(
    (process.env.PRIVY_MINTER_WALLET_ID && getPrivyClient()) ??
    process.env.MINTER_PRIVATE_KEY
  )
}

async function sendWithFallbackKey(
  hexKey: Hex,
  to: Address,
  data: Hex,
): Promise<Hex> {
  const chain = esmsChain()
  const bso = resolveAlchemyBsoConfig(chain.id)
  if (bso.enabled) {
    const sponsored = await sendAlchemySponsoredCall({
      privateKey: hexKey,
      chain,
      to,
      data,
    })
    return sponsored.txHash
  }
  const account = privateKeyToAccount(hexKey)
  const client = createWalletClient({
    account,
    chain,
    transport: serverTransportFor(chain, esmsRpcUrl()),
  })
  return client.sendTransaction({ to, data })
}

/**
 * Mint a settled claim. `claimId` is a bytes32 hex (also the off-chain idempotency
 * key); the contract rejects a repeat claimId, so retries never double-mint.
 * Returns the tx hash.
 */
export async function mintEsmsClaim(params: {
  to: Address
  claimId: Hex
  amounts: EsmsAmounts
}): Promise<Hex> {
  const { to, claimId, amounts } = params
  const contract = esmsContractAddress()
  const ids = [...ESMS_IDS]
  const values = toOnchainAmounts(amounts)
  const data = encodeFunctionData({
    abi: ESMS_ABI,
    functionName: 'claimMint',
    args: [to, claimId, ids, values],
  })

  // Preferred: Privy server wallet (no raw key, gas-sponsorable). getPrivyClient()
  // is null when PRIVY_APP_SECRET is unset — fall through to the raw-key signer
  // instead of crashing on the null client.
  const walletId = process.env.PRIVY_MINTER_WALLET_ID
  const privy = walletId ? getPrivyClient() : null
  if (walletId && privy) {
    // Typed against @privy-io/server-auth@1.32.x — a breaking SDK bump now
    // fails tsc instead of exploding at runtime.
    const res = await privy.walletApi.ethereum.sendTransaction({
      walletId,
      caip2: esmsCaip2() as `eip155:${string}`,
      transaction: { to: contract, data },
    })
    const hash = res.hash as Hex | undefined
    if (!hash) throw new Error('Privy sendTransaction returned no hash')
    return hash
  }

  // Fallback: Alchemy EIP-7702 BSO sponsored call when configured, else viem
  // private-key EOA signer (local/testnet).
  const hexKey = parsePrivateKey(process.env.MINTER_PRIVATE_KEY)
  if (hexKey) return sendWithFallbackKey(hexKey, contract, data)

  throw new Error('ESMS minter not configured (set PRIVY_MINTER_WALLET_ID or MINTER_PRIVATE_KEY)')
}
