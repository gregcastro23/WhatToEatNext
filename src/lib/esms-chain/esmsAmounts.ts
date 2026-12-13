import { parseUnits } from 'viem'

/**
 * The ledger → chain amount conversion, kept free of the redeemer's signing
 * dependencies so read-only code (the shop burn proof and the hourly heal) can
 * price an order without loading them. redeemer.ts re-exports both.
 */

/** ESMS amounts as decimal strings (from the off-chain Decimal(12,4) ledger). */
export interface EsmsAmounts { spirit: string; essence: string; matter: string; substance: string }

/** Scale ledger decimals → 18-dp on-chain bigints, ordered [spirit, essence, matter, substance]. */
export function toOnchainAmounts(a: EsmsAmounts): bigint[] {
  return [a.spirit, a.essence, a.matter, a.substance].map(v => parseUnits(v || '0', 18))
}
