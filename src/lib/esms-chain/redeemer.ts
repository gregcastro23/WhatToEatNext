/**
 * ESMS redeemer — settles a token-economy shop purchase on-chain by burning the
 * buyer's ESMS via EsmsToken.redeemFor.
 *
 * Custody mirrors the minter (per the same decision): a **Privy server wallet**
 * (no raw key) holds BURNER_ROLE — configured via PRIVY_REDEEMER_WALLET_ID
 * (falls back to PRIVY_MINTER_WALLET_ID when one key holds both roles). A viem
 * private-key signer (REDEEMER_PRIVATE_KEY / MINTER_PRIVATE_KEY) is the
 * local/testnet fallback. The settlement wallet (backend) pays gas, so the user
 * burns their ESMS without holding any native balance.
 *
 * Soulbound ESMS cannot be transferred, so a burn IS the spend: the user's
 * claimed on-chain balance (already debited off-chain at claim time) is the
 * authoritative pool for shop purchases — no second off-chain debit is needed.
 */

import {
  createWalletClient,
  encodeFunctionData,
  type Address,
  type Hex,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { resolveAlchemyBsoConfig, sendAlchemySponsoredCall } from '@/lib/alchemy/bso'
import { serverTransportFor } from '@/lib/alchemy/serverRpc'
import { _logger } from "@/lib/logger";
import { getPrivyClient } from '@/lib/privy/server'
import {
  ESMS_ABI,
  ESMS_IDS,
  esmsCaip2,
  esmsChain,
  esmsContractAddress,
  esmsPublicClient,
  esmsRpcUrl,
} from './contract'
import { toOnchainAmounts, type EsmsAmounts } from './esmsAmounts'
import { parsePrivateKey } from './operatorWallet'
import { paysForOrder } from './redeemProof'

export { toOnchainAmounts, type EsmsAmounts }

/** True when a backend settlement (BURNER) wallet is configured for sponsored burns. */
export function redeemerConfigured(): boolean {
  return Boolean(
    ((process.env.PRIVY_REDEEMER_WALLET_ID ?? process.env.PRIVY_MINTER_WALLET_ID) &&
      getPrivyClient()) ??
    process.env.REDEEMER_PRIVATE_KEY ??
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
 * Burn a buyer's ESMS for a settled shop order (backend-sponsored, gas paid by
 * the settlement wallet). `orderId` is a bytes32 hex that the contract rejects on
 * repeat, so retries never double-burn. Returns the tx hash.
 */
export async function redeemEsmsFor(params: {
  from: Address
  orderId: Hex
  amounts: EsmsAmounts
  deadline: bigint
  sig: Hex
}): Promise<Hex> {
  const { from, orderId, amounts, deadline, sig } = params
  const contract = esmsContractAddress()
  const ids = [...ESMS_IDS]
  const values = toOnchainAmounts(amounts)
  const data = encodeFunctionData({
    abi: ESMS_ABI,
    functionName: 'redeemFor',
    args: [from, orderId, ids, values, deadline, sig],
  })

  // Preferred: Privy server wallet (no raw key, gas-sponsorable). Reuse the
  // minter wallet id when a single backend wallet holds both MINTER and BURNER.
  // getPrivyClient() is null when PRIVY_APP_SECRET is unset — fall through to
  // the raw-key signer instead of crashing on the null client.
  const walletId = process.env.PRIVY_REDEEMER_WALLET_ID ?? process.env.PRIVY_MINTER_WALLET_ID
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
  const hexKey = parsePrivateKey(process.env.REDEEMER_PRIVATE_KEY ?? process.env.MINTER_PRIVATE_KEY)
  if (hexKey) return sendWithFallbackKey(hexKey, contract, data)

  throw new Error(
    'ESMS redeemer not configured (set PRIVY_REDEEMER_WALLET_ID/PRIVY_MINTER_WALLET_ID or REDEEMER_PRIVATE_KEY/MINTER_PRIVATE_KEY)'
  )
}

/**
 * Confirm that `txHash` PAID for this order: waits for the receipt and requires
 * the ESMS contract's {Redeemed} event for `orderId`, burned from `from`, with
 * exactly the ids and amounts `toOnchainAmounts(amounts)` gives. A redeem of the
 * right order id for other amounts (EsmsToken.redeem accepts any, even zero) or
 * from another wallet does not verify. Returns false on any mismatch, revert or
 * timeout: the caller must NOT fulfill without it.
 */
export async function verifyRedeem(params: {
  txHash: Hex
  orderId: Hex
  from: Address
  amounts: EsmsAmounts
}): Promise<boolean> {
  const { txHash, orderId, from, amounts } = params
  const contract = esmsContractAddress()
  try {
    const receipt = await esmsPublicClient().waitForTransactionReceipt({
      hash: txHash,
      timeout: 60_000,
    })
    if (receipt.status !== 'success') return false
    return paysForOrder(receipt.logs, contract, { orderId, from, values: toOnchainAmounts(amounts) })
  } catch (err) {
    _logger.error('[esms/redeemer] verifyRedeem failed:', err)
    return false
  }
}
