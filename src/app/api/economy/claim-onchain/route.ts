/**
 * ESMS claim-to-chain bridge.
 *
 * GET  /api/economy/claim-onchain — wallet panel status: link state, off-chain
 *      vs on-chain balances, the in-flight claim (if any), recent claim history.
 * POST /api/economy/claim-onchain — move the user's entire off-chain balance
 *      on-chain: atomically debit all four coins from the Postgres ledger, then
 *      mint the same amounts to the user's linked Privy wallet via
 *      EsmsToken.claimMint (backend-sponsored — the user pays no gas).
 *
 * Safety model: the bytes32 claim_id is enforced unique BY THE CONTRACT, so a
 * pending claim can always be retried or reconciled without double-minting.
 * The debit commits before the mint; a mint that may have broadcast is never
 * refunded — the claim stays pending and the next POST reconciles it against
 * claimed(claim_id). Refunds only happen after the chain confirms the claim
 * was never minted (reverted receipt + claimed() false as of the reverting
 * block), and a claim is closed as refunded only once the refund credit is
 * confirmed (esmsClaimRevert.ts). A claim whose refund is already in the
 * ledger is closed, never minted (esmsClaimRefund.ts), and an existing claim
 * is re-sent only by the one caller that holds its send slot, so one sender's
 * refund is never decided while another's transaction is in flight.
 */

import { NextResponse } from "next/server";
import { formatUnits } from "viem";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { executeQuery } from "@/lib/database";
import { formatStoredLedgerEsms, quantizeClaimAmounts } from "@/lib/economy/esmsQuantization";
import {
  esmsCaip2,
  esmsChain,
  esmsContractAddress,
  esmsOnchainConfigured,
  esmsPublicClient,
  readEsmsBalances,
  readEsmsClaimed,
} from "@/lib/esms-chain/contract";
import { mintEsmsClaim, minterConfigured, preflightEsmsClaimMint, type MintPreflightResult } from "@/lib/esms-chain/minter";
import { rateLimit } from "@/lib/rateLimit";
import { claimDebitKey, holdUndebitedClaim, readClaimDebit } from "@/services/esmsClaimDebit";
import { claimRefundKey, closeClaimRefundedInLedger, recordClaimMinted } from "@/services/esmsClaimRefund";
import { settleRevertedClaim, type RevertedClaim } from "@/services/esmsClaimRevert";
import { CLAIM_SEND_LEASE_SECONDS } from "@/services/esmsOnchainClaimClosing";
import {
  esmsOnchainClaimService,
  type EsmsClaimAmounts,
  type EsmsClaimResponse,
  type EsmsClaimStatusResponse,
  type EsmsOnchainClaim,
} from "@/services/esmsOnchainClaimService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { createLogger } from "@/utils/logger";
import type { NextRequest } from "next/server";
import type { Address, Hex } from "viem";

const logger = createLogger("economy:claim-onchain");

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Debit + mint + receipt wait can straddle two Base blocks plus RPC retries.
export const maxDuration = 60;

const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

/** Resolve the user's linked wallet: session field first, then the users row. */
async function resolveWallet(user: { id: string; walletAddress?: string | null }): Promise<Address | null> {
  const fromSession = user.walletAddress;
  if (fromSession && EVM_ADDRESS.test(fromSession)) return fromSession as Address;
  try {
    const res = await executeQuery<{ wallet_address: string | null }>(
      "SELECT wallet_address FROM users WHERE id = $1",
      [user.id],
    );
    const addr = res.rows[0]?.wallet_address;
    return addr && EVM_ADDRESS.test(addr) ? (addr as Address) : null;
  } catch {
    return null;
  }
}

function chainMeta() {
  const chain = esmsChain();
  return {
    chainId: chain.id,
    chainName: chain.name,
    testnet: chain.testnet ?? false,
    contractAddress: esmsOnchainConfigured() ? esmsContractAddress() : null,
    explorerBaseUrl: chain.blockExplorers?.default?.url ?? null,
  };
}

async function readOnchainOrNull(wallet: Address) {
  try {
    const b = await readEsmsBalances(wallet);
    return {
      spirit: Number(formatUnits(b.spirit, 18)),
      essence: Number(formatUnits(b.essence, 18)),
      matter: Number(formatUnits(b.matter, 18)),
      substance: Number(formatUnits(b.substance, 18)),
    };
  } catch (err) {
    logger.warn("[economy/claim-onchain] on-chain balance read failed:", err);
    return null;
  }
}

export async function GET(request: NextRequest) {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const configured = esmsOnchainConfigured() && minterConfigured();
  const wallet = await resolveWallet(user);
  const rail = esmsCaip2();
  const [offchain, pending, recent, onchain] = await Promise.all([
    tokenEconomy.getBalances(user.id),
    esmsOnchainClaimService.findPending(user.id, rail),
    esmsOnchainClaimService.listRecent(user.id, 10, rail),
    wallet && esmsOnchainConfigured() ? readOnchainOrNull(wallet) : Promise.resolve(null),
  ]);

  return NextResponse.json<EsmsClaimStatusResponse>({
    success: true,
    configured,
    walletAddress: wallet,
    walletLinked: Boolean(wallet),
    offchain: {
      spirit: offchain.spirit,
      essence: offchain.essence,
      matter: offchain.matter,
      substance: offchain.substance,
    },
    onchain,
    pendingClaim: pending,
    recentClaims: recent,
    chain: chainMeta(),
  });
}

function claimToResponse(claim: EsmsOnchainClaim): EsmsClaimResponse {
  const meta = chainMeta();
  return {
    claimId: claim.claimId,
    amounts: claim.amounts,
    status: claim.status,
    txHash: claim.txHash,
    explorerUrl:
      claim.txHash && meta.explorerBaseUrl ? `${meta.explorerBaseUrl}/tx/${claim.txHash}` : null,
  };
}

type MintConfirmation =
  /** `txHash` is the transaction that minted the claim when it was this request's own, else null. */
  | { status: "minted"; txHash: Hex | null }
  | { status: "pending" }
  /** `blockNumber` is the block that reverted: the chain is read as of it before any refund. */
  | { status: "reverted"; blockNumber: bigint };

/**
 * Confirm a sent claim mint: wait for the receipt, fall back to claimed() when
 * the receipt times out. Marks the row and returns the final status.
 */
async function confirmMint(claim: EsmsOnchainClaim, txHash: Hex): Promise<MintConfirmation> {
  await esmsOnchainClaimService.recordTxHash(claim.id, txHash);
  // Set once a receipt for ANOTHER transaction arrived: this one never mined, whatever is read after.
  let replaced = false;
  try {
    const receipt = await esmsPublicClient().waitForTransactionReceipt({
      hash: txHash,
      timeout: 45_000,
    });
    // viem answers with the REPLACEMENT transaction's receipt when this one's nonce was reused. That
    // receipt, reverted or not, is about another transaction: this one never ran. A revert is this
    // claim's only when it is this transaction's; a success is when it is, or claimed() says minted as of it.
    const ours = receipt.transactionHash.toLowerCase() === txHash.toLowerCase();
    replaced = !ours;
    if (ours && receipt.status === "reverted") return { status: "reverted", blockNumber: receipt.blockNumber };
    if (receipt.status === "success" && (ours || (await readEsmsClaimed(claim.claimId, receipt.blockNumber)))) {
      // A replaced transaction never mined, so its hash is not the mint's: it is not recorded as it.
      const mintedBy = ours ? txHash : null;
      await recordClaimMinted(claim, mintedBy);
      return { status: "minted", txHash: mintedBy };
    }
    await esmsOnchainClaimService.recordError(claim.id, "a receipt arrived for another transaction — reconciling on next request");
    return { status: "pending" };
  } catch {
    // Timeout / RPC error — the tx may still mine. claimed() is the tiebreaker;
    // if it is not yet visible the claim stays pending and reconciles later.
    try {
      if (await readEsmsClaimed(claim.claimId)) {
        // Minted, but by this transaction only if no other one's receipt arrived in its place.
        const mintedBy = replaced ? null : txHash;
        await recordClaimMinted(claim, mintedBy);
        return { status: "minted", txHash: mintedBy };
      }
    } catch {
      // chain unreadable — stay pending
    }
    await esmsOnchainClaimService.recordError(claim.id, "receipt timeout — reconciling on next request");
    return { status: "pending" };
  }
}

/** The answer for a pending claim whose debit is not (yet) in the ledger. */
function undebitedClaimResponse(claim: EsmsOnchainClaim, held: "closed" | "waiting"): NextResponse {
  if (held === "closed") {
    return NextResponse.json(
      {
        success: false,
        error: "Your earlier claim was never debited, so it was closed. Nothing was taken; claim again.",
        code: "claim_closed",
        retryable: true,
      },
      { status: 409 },
    );
  }
  return NextResponse.json(
    {
      success: false,
      error: "Your pending claim is still being checked. Try again in a few minutes.",
      code: "claim_pending_debit",
      retryable: true,
      claim: claimToResponse(claim),
    },
    { status: 202 },
  );
}

/** 202: the claim is open and something else is settling it; asking again is the right move. */
function mintPendingResponse(claim: EsmsOnchainClaim): NextResponse {
  return NextResponse.json(
    { success: false, code: "mint_pending", retryable: true, retryAfterSeconds: CLAIM_SEND_LEASE_SECONDS, claim: claimToResponse(claim) },
    { status: 202 },
  );
}

/** The refund is confirmed in the ledger: the only answer that says the coins were returned. */
function refundedResponse(claim: EsmsOnchainClaim): NextResponse {
  const { spirit, essence, matter, substance } = claim.amounts;
  return NextResponse.json(
    {
      success: false,
      error: "The on-chain claim reverted; your tokens were returned.",
      code: "mint_reverted",
      refunded: true,
      netRefund: spirit + essence + matter + substance,
      refundAmounts: { spirit, essence, matter, substance },
      perAxisRefund: { Spirit: spirit, Essence: essence, Matter: matter, Substance: substance },
      refundReference: { claimId: claim.id, sourceId: claim.id, idempotencyKey: claimRefundKey(claim.id) },
    },
    { status: 502 },
  );
}

/** The mint reverted and the refund is not confirmed: the claim stays open and nothing says "returned". */
function refundPendingResponse(claim: EsmsOnchainClaim): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: "The on-chain claim failed and your tokens could not be returned yet. Your claim is still open; try again in a few minutes.",
      code: "refund_pending",
      retryable: true,
      claim: claimToResponse(claim),
    },
    { status: 503 },
  );
}

function ledgerUnavailableResponse(): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: "Your claim could not be checked right now. Try again in a few minutes.",
      code: "ledger_unavailable",
      retryable: true,
    },
    { status: 503 },
  );
}

/** The claim is minted on-chain, whoever sent the transaction that did it. */
function mintedResponse(claim: EsmsOnchainClaim): NextResponse {
  return NextResponse.json({ success: true, reconciled: true, claim: claimToResponse({ ...claim, status: "minted" }) });
}

/** The user-facing answer for a reverted mint, from what {@link settleRevertedClaim} concluded. */
function revertedClaimResponse(settled: RevertedClaim, claim: EsmsOnchainClaim): NextResponse {
  switch (settled) {
    case "minted":
      return mintedResponse(claim);
    case "pending":
      return mintPendingResponse(claim);
    case "refunded":
      return refundedResponse(claim);
    case "refund_unconfirmed":
      return refundPendingResponse(claim);
  }
}

/**
 * What can be said about a pending claim without sending anything: its debit is missing, its
 * refund is already in the ledger, or it is minted. Null when the mint is still owed.
 */
async function settleWithoutSending(pending: EsmsOnchainClaim, alreadyClaimed: boolean): Promise<NextResponse | null> {
  // Only a claim whose debit is in the ledger may be minted or refunded.
  if (!alreadyClaimed) {
    const recorded = await readClaimDebit(pending);
    if (recorded !== "recorded") return undebitedClaimResponse(pending, await holdUndebitedClaim(pending, recorded));
  }

  // A refund already in the ledger settles the claim, whatever its row still says. `double`: the user
  // also holds the coins on-chain (logged for an operator); `unclosed`: the coins are back and the
  // next request closes the row.
  const refund = await closeClaimRefundedInLedger(pending, alreadyClaimed);
  if (refund === "unreadable") return ledgerUnavailableResponse();
  if (refund === "double") return mintedResponse(pending);
  if (refund === "closed" || refund === "unclosed") return refundedResponse(pending);

  if (!alreadyClaimed) return null;
  await recordClaimMinted(pending);
  return mintedResponse(pending);
}

function preflightFailureResponse(preflight: Extract<MintPreflightResult, { ok: false }>): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: "On-chain ESMS claiming is temporarily unavailable — your off-chain balance was not touched. Please try again later.",
      code: preflight.code,
      retryable: true,
    },
    { status: 503 },
  );
}

async function preflightPendingClaim(
  pending: EsmsOnchainClaim,
  wallet: Address,
  amounts: { spirit: string; essence: string; matter: string; substance: string },
): Promise<NextResponse | null> {
  const preflight = await preflightEsmsClaimMint({
    to: wallet,
    claimId: pending.claimId,
    amounts,
  });
  if (preflight.ok) return null;
  logger.error("[economy/claim-onchain] preflight blocked pending claim retry:", {
    claimId: pending.id,
    userId: pending.userId,
    code: preflight.code,
    custody: preflight.custody,
    minterAddress: preflight.minterAddress,
    reason: preflight.reason,
  });
  await esmsOnchainClaimService.recordError(pending.id, preflight.reason);
  return NextResponse.json(
    {
      success: false,
      error: "Claim mint cannot be submitted right now — your balance remains reserved and will settle automatically once minting recovers.",
      code: preflight.code,
      retryable: true,
      claim: claimToResponse(pending),
    },
    { status: 503 },
  );
}

/** Not on-chain yet → retry the SAME claim id (contract-safe), if no other request is sending it. */
async function resendPendingClaim(pending: EsmsOnchainClaim, wallet: Address): Promise<NextResponse> {
  const amounts = {
    spirit: formatStoredLedgerEsms(pending.amounts.spirit),
    essence: formatStoredLedgerEsms(pending.amounts.essence),
    matter: formatStoredLedgerEsms(pending.amounts.matter),
    substance: formatStoredLedgerEsms(pending.amounts.substance),
  };
  const blocked = await preflightPendingClaim(pending, wallet, amounts);
  if (blocked) return blocked;

  if (!(await esmsOnchainClaimService.acquireSendSlot(pending.id))) return mintPendingResponse(pending);

  // Mint to the user's current wallet — the claim id carries no recipient commitment.
  try {
    const txHash = await mintEsmsClaim({
      to: wallet,
      claimId: pending.claimId,
      amounts,
    });
    const confirmed = await confirmMint(pending, txHash);
    if (confirmed.status === "minted") {
      return NextResponse.json({
        success: true,
        retried: true,
        claim: claimToResponse({ ...pending, status: "minted", txHash: confirmed.txHash }),
      });
    }
    if (confirmed.status === "pending") return mintPendingResponse({ ...pending, txHash });
    return revertedClaimResponse(await settleRevertedClaim(pending, confirmed.blockNumber), pending);
  } catch (err) {
    // The tx may or may not have broadcast — never refund here. Stay pending.
    await esmsOnchainClaimService.recordError(pending.id, err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { success: false, error: "Claim mint could not be sent — try again.", code: "mint_failed", retryable: true },
      { status: 502 },
    );
  }
}

/** Reconcile, and when it is still owed, re-send, the user's in-flight claim. */
async function resumePendingClaim(pending: EsmsOnchainClaim, wallet: Address): Promise<NextResponse> {
  let alreadyClaimed: boolean;
  try {
    alreadyClaimed = await readEsmsClaimed(pending.claimId);
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not reach the chain to reconcile your pending claim.", code: "chain_unavailable" },
      { status: 502 },
    );
  }
  return (await settleWithoutSending(pending, alreadyClaimed)) ?? resendPendingClaim(pending, wallet);
}

export async function POST(request: NextRequest) {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const rl = await rateLimit(request, {
    window: 60_000,
    max: 3,
    bucket: "economy-claim-onchain",
    identifier: user.id,
  });
  if (!rl.allowed) return rl.response!;

  if (!esmsOnchainConfigured()) {
    return NextResponse.json(
      { success: false, error: "On-chain ESMS is not deployed.", code: "onchain_unconfigured" },
      { status: 503 },
    );
  }
  if (!minterConfigured()) {
    return NextResponse.json(
      { success: false, error: "ESMS claim minter is not configured.", code: "minter_unconfigured" },
      { status: 503 },
    );
  }

  const wallet = await resolveWallet(user);
  if (!wallet) {
    return NextResponse.json(
      {
        success: false,
        error: "Link your Privy wallet before claiming ESMS on-chain.",
        code: "no_wallet",
      },
      { status: 400 },
    );
  }

  const rail = esmsCaip2();

  // ── Reconcile any in-flight claim before opening a new one ────────────────
  const pending = await esmsOnchainClaimService.findPending(user.id, rail);
  if (pending) return resumePendingClaim(pending, wallet);

  // ── Open a new claim for the full off-chain balance ───────────────────────
  const balances = await tokenEconomy.getBalances(user.id);
  let quantized: ReturnType<typeof quantizeClaimAmounts>;
  try {
    quantized = quantizeClaimAmounts(balances);
  } catch (err) {
    logger.error("[economy/claim-onchain] invalid off-chain balance for quantization:", err);
    return NextResponse.json(
      { success: false, error: "Off-chain balance could not be quantized safely.", code: "invalid_balance" },
      { status: 500 },
    );
  }
  if (quantized.totalUnits <= 0) {
    return NextResponse.json(
      { success: false, error: "No ESMS to claim — earn some first.", code: "nothing_to_claim" },
      { status: 400 },
    );
  }

  const preflight = await preflightEsmsClaimMint({
    to: wallet,
    amounts: quantized.decimalStrings,
  });
  if (!preflight.ok) {
    logger.error("[economy/claim-onchain] preflight blocked claim before debit:", {
      userId: user.id,
      code: preflight.code,
      custody: preflight.custody,
      minterAddress: preflight.minterAddress,
      reason: preflight.reason,
    });
    return preflightFailureResponse(preflight);
  }

  const amounts: EsmsClaimAmounts = quantized.numericAmounts;

  const claim = await esmsOnchainClaimService.createPending({
    userId: user.id,
    walletAddress: wallet,
    amounts,
    targetChain: rail,
  });
  if (!claim) {
    // Most likely the one-pending-claim-per-user index raced — reconcile next call.
    return NextResponse.json(
      { success: false, error: "A claim is already in progress — try again.", code: "claim_in_progress", retryable: true },
      { status: 409 },
    );
  }

  const debit = await tokenEconomy.debitAllTokens(user.id, amounts, "onchain_claim", {
    sourceId: claim.id,
    description: `Claimed to wallet ${wallet}`,
    idempotencyKey: claimDebitKey(claim.id),
  });
  if (!debit.success) {
    // A short balance wrote nothing, so the claim closes. Any other failure may
    // have written the debit (a lost answer): the claim stays pending and the
    // ledger decides on the next attempt.
    const short = debit.reason === "insufficient_funds";
    const note = `debit failed: ${debit.reason}`;
    await (short
      ? esmsOnchainClaimService.markRefunded(claim.id, note)
      : esmsOnchainClaimService.recordError(claim.id, note));
    return NextResponse.json(
      { success: false, error: "Could not reserve your off-chain balance.", code: debit.reason },
      { status: short ? 409 : 503 },
    );
  }
  await esmsOnchainClaimService.attachDebit(claim.id, debit.transactionGroupId);

  try {
    const txHash = await mintEsmsClaim({
      to: wallet,
      claimId: claim.claimId,
      amounts: quantized.decimalStrings,
    });
    const confirmed = await confirmMint(claim, txHash);
    if (confirmed.status === "minted") {
      const onchain = await readOnchainOrNull(wallet);
      return NextResponse.json({
        success: true,
        claim: claimToResponse({ ...claim, status: "minted", txHash: confirmed.txHash }),
        offchain: {
          spirit: debit.balances.spirit,
          essence: debit.balances.essence,
          matter: debit.balances.matter,
          substance: debit.balances.substance,
        },
        onchain,
      });
    }
    if (confirmed.status === "pending") return mintPendingResponse({ ...claim, txHash });
    // Reverted: the chain, read as of the reverting block, decides whether the debit is refunded.
    return revertedClaimResponse(await settleRevertedClaim(claim, confirmed.blockNumber), claim);
  } catch (err) {
    // Send failed — the tx may or may not have broadcast. Never refund blind:
    // the claim stays pending and the next POST reconciles against claimed().
    await esmsOnchainClaimService.recordError(claim.id, err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      {
        success: false,
        error: "Claim mint could not be confirmed — your balance is reserved and the claim will retry.",
        code: "mint_failed",
        retryable: true,
        claim: claimToResponse(claim),
      },
      { status: 502 },
    );
  }
}
