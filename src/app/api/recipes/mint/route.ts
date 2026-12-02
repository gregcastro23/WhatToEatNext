import { NextResponse } from "next/server";
import { isAddress, type Address } from "viem";
import { gateDemoOrAuth } from "@/lib/auth/demoAccess";
import { refundBasketAfterSwap } from "@/lib/economy/swappingBridge";
import { tryGetCurrentSwapRates } from "@/lib/economy/swapRates";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { _logger } from "@/lib/logger";
import { getPrivyWallet } from "@/lib/privy/server";
import { buildMetadata, buildRecipeNftContent, computeCommitments } from "@/lib/recipe-nft/content";
import { recipeNftEnabled } from "@/lib/recipe-nft/contract";
import { baseMintCost, elementToCoin, redistributeTowardDominant } from "@/lib/recipe-nft/cost";
import { computeRecipeFingerprint } from "@/lib/recipe-nft/fingerprint";
import { generateRecipeImage } from "@/lib/recipe-nft/image";
import { parseRecipeForMint } from "@/lib/recipe-nft/mintableRecipe";
import { defaultRecipient, mintRecipeOnChain, type MintOnChainInput, type MintOnChainResult } from "@/lib/recipe-nft/minter";
import { RecipeMintRequestEnvelopeSchema } from "@/lib/validation/apiSchemas";
import { mintRefundKey, recipeNftMintService } from "@/services/recipeNftMintService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";
import { getDominantElementFromPositions } from "@/utils/astrology/signElement";
import { getSelfBaseUrl, isPublicCommitmentBase } from "@/utils/urlUtils";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// vercel.json limits API functions to 15 s; a route's own export raises it. The request debits,
// records, reads the chain, sends and waits for a receipt (30 s at most, see RECEIPT_WAIT_MS).
export const maxDuration = 60;

/** A 20-byte EVM address (any letter case), or null. */
function asEvmAddress(value: string | null | undefined): Address | null {
  return value && isAddress(value, { strict: false }) ? value : null;
}

interface MintRefundResult {
  /** False when the refund credit could not be confirmed. */
  refunded: boolean;
  netRefund: number;
  refundAmounts: {
    spirit: number;
    essence: number;
    matter: number;
    substance: number;
  };
  perAxisRefund: {
    Spirit: number;
    Essence: number;
    Matter: number;
    Substance: number;
  };
  refundReference: {
    debitTransactionGroupId: string;
    idempotencyKey: string;
  };
}

async function executeMintRefund(
  userId: string,
  transactionGroupId: string,
  refund: { spirit: number; essence: number; matter: number; substance: number },
  description: string,
): Promise<MintRefundResult> {
  const idempotencyKey = mintRefundKey(transactionGroupId);
  const balances = await tokenEconomy.creditMultipleTokens(
    userId,
    [
      { tokenType: "Spirit", amount: refund.spirit },
      { tokenType: "Essence", amount: refund.essence },
      { tokenType: "Matter", amount: refund.matter },
      { tokenType: "Substance", amount: refund.substance },
    ],
    "mint_refund",
    { sourceId: transactionGroupId, description, idempotencyKey },
  );

  // Not a daily-yield source, so null means the credit failed. Rarely it is in
  // the ledger anyway (the reply to COMMIT was lost).
  const refunded = balances !== null;
  if (!refunded) {
    _logger.error(
      "recipe-nft mint: refund not confirmed — before granting by hand, look for mint_refund rows whose source_id is this transactionGroupId",
      { userId, transactionGroupId, owed: refund },
    );
  }
  const returned = refunded ? refund : { spirit: 0, essence: 0, matter: 0, substance: 0 };

  return {
    refunded,
    netRefund: returned.spirit + returned.essence + returned.matter + returned.substance,
    refundAmounts: {
      spirit: returned.spirit,
      essence: returned.essence,
      matter: returned.matter,
      substance: returned.substance,
    },
    perAxisRefund: {
      Spirit: returned.spirit,
      Essence: returned.essence,
      Matter: returned.matter,
      Substance: returned.substance,
    },
    refundReference: { debitTransactionGroupId: transactionGroupId, idempotencyKey },
  };
}

/** The receipt for a refund that was not attempted: nothing was returned, and the reference is for support. */
function unrefundedReceipt(transactionGroupId: string): MintRefundResult {
  return {
    refunded: false,
    netRefund: 0,
    refundAmounts: { spirit: 0, essence: 0, matter: 0, substance: 0 },
    perAxisRefund: { Spirit: 0, Essence: 0, Matter: 0, Substance: 0 },
    refundReference: { debitTransactionGroupId: transactionGroupId, idempotencyKey: mintRefundKey(transactionGroupId) },
  };
}

/** The chain call never throws by contract; if it does, a transaction may exist, so the mint is unconfirmed. */
async function sendMint(input: MintOnChainInput): Promise<MintOnChainResult> {
  try {
    return await mintRecipeOnChain(input);
  } catch (err) {
    _logger.error("recipe-nft mint: the chain call threw; the mint is left unconfirmed:", err);
    return { status: "minting", reason: "mint-error" };
  }
}

/**
 * Mint a recipe as an NFT — backend-sponsored. The user spends ESMS (all four
 * coins, equal to the recipe's normalized fingerprint — a flat TARGET_ESMS per
 * recipe; the live sky × chart multiplier is not applied, though premium members
 * still get chart-weighted redistribution). A sponsor wallet then mints the token
 * on their behalf (gas-free) once the protocol is deployed; until then the
 * off-chain debit + ledger row stand as the receipt.
 *
 * The cost is computed from the SERVER-validated recipe — client-sent ESMS is
 * never trusted.
 */
export async function POST(request: NextRequest) {
  const access = await gateDemoOrAuth(request, { dailyDemoQuota: 0, feature: "mint recipe nft" });
  if (access.mode !== "auth") {
    if (access.mode === "denied") return access.blocked;
    return NextResponse.json({ error: "Sign in to mint a recipe NFT." }, { status: 401 });
  }
  const { userId } = access;

  // The flag gates the WHOLE route, not just the on-chain leg.
  //
  // This route previously had no `recipeNftEnabled()` check at all. With the
  // flag off, `mintRecipeOnChain` returns `pending_chain` (minter.ts) and the
  // ledger row was still written — so the permanent `content_hash` UNIQUE claim
  // was taken on a deployment that cannot actually mint. Reject before the ESMS
  // debit, so there is nothing to refund.
  if (!recipeNftEnabled()) {
    return NextResponse.json(
      { error: "mint_unavailable", detail: "Recipe NFT minting is not enabled on this deployment." },
      { status: 503 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const envelope = RecipeMintRequestEnvelopeSchema.safeParse(rawBody);
  if (!envelope.success) {
    return NextResponse.json(
      {
        error: "Invalid recipe payload.",
        detail: envelope.error.issues.map((i) => i.message).join("; "),
      },
      { status: 400 },
    );
  }

  const parsed = parseRecipeForMint(envelope.data.recipe);
  if (!parsed.ok || !parsed.recipe) {
    return NextResponse.json({ error: "Invalid recipe payload.", detail: parsed.error }, { status: 400 });
  }
  const { recipe } = parsed;

  // Authoritative fingerprint + on-chain commitments (server-computed).
  const fingerprint = computeRecipeFingerprint(recipe);
  const commitments = computeCommitments(recipe, fingerprint);

  // One token per unique recipe content (mirrors on-chain ContentAlreadyRegistered).
  const existing = await recipeNftMintService.findByContentHash(commitments.contentHash);
  if (existing) {
    return NextResponse.json(
      { error: "already_minted", mintId: existing.id, status: existing.status },
      { status: 409 },
    );
  }

  // Cost = the recipe's normalized fingerprint — a flat TARGET_ESMS (20) for
  // every recipe. The live sky × chart multiplier is intentionally NOT applied
  // to the mint cost. Premium members still get chart-weighted redistribution
  // (below), which shifts the same spend toward their dominant coin.
  const { userDatabase } = await import("@/services/userDatabaseService");
  const dbUser = await userDatabase.getUserById(userId);
  const natalPositions = getCapitalizedNatalPositions(dbUser?.profile?.natalChart);
  let cost = baseMintCost(fingerprint);

  let weightedToCoin: string | null = null;
  // Redistribution converts at live EEI parity; with no live rate sheet the
  // flat cost is charged as-is rather than converted at a guessed rate.
  const swapRates = tryGetCurrentSwapRates();
  if (swapRates && natalPositions && Object.keys(natalPositions).length > 0) {
    const coin = elementToCoin(getDominantElementFromPositions(natalPositions));
    cost = redistributeTowardDominant(cost, coin, swapRates);
    weightedToCoin = coin;
  }

  // Everything the record and the chain call need that does not depend on the debit is built
  // BEFORE it, so nothing that can throw or refuse sits between taking the ESMS and saving the row.
  const base = getSelfBaseUrl();
  // A real on-chain mint commits these URIs permanently. Refuse to anchor the
  // token to a base the public can never fetch (localhost fallback, or a
  // Deployment-Protection-gated Vercel deployment URL) — a misconfigured env
  // must be a 503 now, not a dead contentURI forever. Before the debit: nothing to refund.
  if (recipeNftEnabled() && !isPublicCommitmentBase(base)) {
    return NextResponse.json(
      {
        error: "mint_unavailable",
        detail:
          "On-chain minting is enabled but no public site URL is configured (set NEXT_PUBLIC_SITE_URL). Refusing to commit a non-public contentURI on-chain.",
      },
      { status: 503 },
    );
  }
  // Absolute content/metadata URIs served from our own infra (no IPFS).
  const contentURI = `${base}/api/recipes/nft/content/${commitments.contentHash}`;
  const metadataURI = `${base}/api/recipes/nft/metadata/${commitments.contentHash}`;
  const metadata = buildMetadata(recipe, fingerprint, { externalUrl: `${base}/recipe-builder` });
  // The EXACT envelope contentHash commits to — served verbatim by the
  // content route so catalog edits can never drift the bytes from the hash.
  const contentJson = buildRecipeNftContent(recipe, fingerprint);

  // Atomic four-coin debit.
  const purchase = await tokenEconomy.purchaseShopItem(userId, "recipe-nft-mint", {
    overrideCosts: cost,
    descriptionSuffix: `Recipe NFT: ${recipe.title}`,
  });
  if (!purchase.success) {
    if (purchase.reason === "insufficient_funds") {
      return NextResponse.json(
        { error: "insufficient_funds", cost, recipeAsharp: fingerprint.aSharp },
        { status: 402 },
      );
    }
    if (purchase.reason === "item_not_found") {
      // The recipe-nft-mint shop row is absent — migration 55 hasn't been
      // applied to this environment. Surface a clear, diagnosable reason.
      return NextResponse.json(
        { error: "mint_unavailable", detail: "Recipe minting isn't configured on this server yet." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: purchase.reason }, { status: 503 });
  }

  // A mint that fails after the debit is refunded NET of any Swapping Bridge
  // conversion that funded it, so the user ends exactly where they started.
  // Equal to `cost` when nothing was swapped; never negative on any axis.
  const autoSwap = purchase.autoSwap ?? null;
  const refund = refundBasketAfterSwap(cost, autoSwap?.legs ?? []);

  // Record the mint BEFORE anything slow. The ESMS are already spent, and a request the
  // platform ends part-way must leave a row for the reconcile job to finish; with no row
  // there would be neither a mint nor a refund. Nothing has been sent yet, so a failure to
  // record is safe to refund: either a concurrent mint of this exact content won the
  // content_hash race, or the write failed.
  let record = await recipeNftMintService.recordMint({
    userId,
    recipeId: recipe.id,
    title: recipe.title,
    provenance: {
      creator: userId,
      source: parsed.complete ? ("generated" as const) : ("scan" as const),
      parentRecipeId: null,
      createdAt: new Date().toISOString(),
    },
    commitments,
    engineVersion: fingerprint.engineVersion,
    aggregationMode: fingerprint.aggregationMode,
    aSharp: fingerprint.aSharp,
    cost,
    transactionGroupId: purchase.transactionGroupId,
    chainResult: { status: "pending_chain", reason: "recorded-before-send" },
    metadataUri: metadataURI,
    recipeJson: recipe,
    contentJson,
    // KEEP null: the ledger stores absence, and the metadata route generates the picture on
    // absence. Coalescing to "" would pin a blank image forever.
    imageUrl: null,
  });
  if (!record) {
    // The INSERT may have committed and its reply been lost: a row for this very debit is ours,
    // not a duplicate, and refunding it would give the user the token and their ESMS.
    const own = await recipeNftMintService.findByDebit(purchase.transactionGroupId);
    if (own.found === "unreadable") {
      _logger.error("recipe-nft mint: could not tell whether the mint was recorded; not refunding — needs reconciliation", {
        userId,
        transactionGroupId: purchase.transactionGroupId,
      });
      return NextResponse.json(
        { error: "mint_record_failed", ...unrefundedReceipt(purchase.transactionGroupId) },
        { status: 500 },
      );
    }
    if (own.found === "row") record = { id: own.id };
  }
  if (!record) {
    const refundReceipt = await executeMintRefund(
      userId,
      purchase.transactionGroupId,
      refund,
      `Refund — mint not recorded: ${recipe.title}`,
    );
    const dupe = await recipeNftMintService.findByContentHash(commitments.contentHash);
    if (dupe) {
      return NextResponse.json(
        { error: "already_minted", mintId: dupe.id, status: dupe.status, ...refundReceipt },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "mint_record_failed", ...refundReceipt }, { status: 500 });
  }

  // The hero image takes up to 2 minutes to make, so it is not waited for: it is made after the
  // response and cached, and the metadata route makes it on first fetch if this does not.
  runAfterResponse("recipe-nft image", async () => {
    await generateRecipeImage({
      id: recipe.id,
      title: recipe.title,
      description: recipe.short_description,
      cuisine: recipe.cuisine,
      elemental: fingerprint.elemental,
    });
  });

  // Recipient = the user's own linked Base wallet when known, else the rights
  // holder (custody, matching the gas-free claim-mint model). Resolved purely
  // server-side from the authenticated user — a client-sent address is never
  // trusted. The live Privy lookup only runs once on-chain minting is enabled,
  // since the recipient is otherwise unused (pending_chain).
  let wallet = asEvmAddress(dbUser?.walletAddress);
  if (!wallet && dbUser?.privyDid && recipeNftEnabled()) {
    wallet = asEvmAddress(await getPrivyWallet(dbUser.privyDid));
  }
  const recipient = wallet ?? defaultRecipient();

  // Backend-sponsored on-chain mint (gated → pending_chain until deployed).
  const chainResult = await sendMint({
    recipient,
    commitments,
    engineVersion: fingerprint.engineVersion,
    contentURI,
    metadataURI,
  });

  // What every answer that keeps the user's mint carries. No `imageUrl`: the picture is not made
  // yet, and the browser's response check (MintWireResponseSchema) accepts a string or no key.
  const kept = {
    mintId: record.id,
    cost,
    weightedToCoin,
    autoSwap,
    contentHash: commitments.contentHash,
    metadataUri: metadataURI,
    metadataAttributes: metadata.attributes,
    balances: purchase.balances,
  };

  if (chainResult.status === "failed") {
    // Nothing is minted and nothing this attempt sent can still mint it.
    if (chainResult.txHash) {
      // The row never held this hash and is about to go: this is the only trace of the gas it cost.
      _logger.error("recipe-nft mint: the mint transaction reverted; its hash is kept here because the row never holds it", {
        userId,
        mintId: record.id,
        txHash: chainResult.txHash,
        reason: chainResult.reason,
      });
    }
    const refundReceipt = await executeMintRefund(
      userId,
      purchase.transactionGroupId,
      refund,
      `Refund — mint failed on-chain: ${recipe.title}`,
    );
    // Content registered to someone else is never finished by the job: it adopts a registered token as
    // the row's own, which here is not the user's. So that row goes whether or not the refund is confirmed.
    const registeredToSomeoneElse = chainResult.reason === "already-registered";
    if (refundReceipt.refunded || registeredToSomeoneElse) {
      // Free the content for another try. A row this cannot remove is found, with the refund,
      // by the reconcile job, which removes it instead of minting it.
      if (!(await recipeNftMintService.discardUnsent(record.id))) {
        if (refundReceipt.refunded) {
          _logger.error("recipe-nft mint: refunded, but the row could not be removed; the job removes it", {
            userId,
            mintId: record.id,
          });
        } else {
          // No refund in the ledger for the job to find, so it would settle this row with the other
          // token as the user's mint: only an operator can stop that.
          _logger.error(
            "recipe-nft mint: registered to someone else, refund not confirmed AND the row could not be removed: remove the row and refund the debit by hand before the job runs",
            { userId, mintId: record.id, transactionGroupId: purchase.transactionGroupId },
          );
        }
      }
      return NextResponse.json({ error: "mint_failed", reason: chainResult.reason, ...refundReceipt }, { status: 500 });
    }
    // The refund is not confirmed, so the row stays queued: the job mints it, unless it finds the
    // refund in the ledger (the credit may have committed and its reply been lost). Answering
    // "failed, contact support" would invite a manual refund of a mint that then completes.
    _logger.error("recipe-nft mint: the mint failed and its refund is not confirmed; the row stays queued — needs reconciliation", {
      userId,
      mintId: record.id,
      transactionGroupId: purchase.transactionGroupId,
    });
    return NextResponse.json({
      success: true,
      status: "minting",
      pending: false,
      reason: "queued-for-retry",
      ...kept,
      chain: chainResult.chain ?? null,
      txHash: null,
    });
  }

  await settleChainResult(record.id, chainResult, { userId, contentHash: commitments.contentHash, transactionGroupId: purchase.transactionGroupId });

  return NextResponse.json({
    success: true,
    status: chainResult.status,
    pending: chainResult.status === "pending_chain",
    reason: chainResult.reason,
    ...kept,
    chain: chainResult.chain ?? null,
    txHash: chainResult.txHash ?? null,
  });
}

/**
 * Write what the chain said onto the mint's row. Never refunds: the user holds the token, or
 * it may still mint. A row that cannot be updated stays as it is, and the reconcile job
 * settles it from the registry.
 */
async function settleChainResult(
  mintId: string,
  chainResult: MintOnChainResult,
  context: { userId: string; contentHash: string; transactionGroupId: string },
): Promise<void> {
  const fields = { chain: chainResult.chain, txHash: chainResult.txHash };
  if (chainResult.status === "minted") {
    if (await recipeNftMintService.markMinted(mintId, { ...fields, tokenId: chainResult.tokenId })) return;
    // The user HOLDS the asset, so this is never a refund. The job finds the token in the registry.
    _logger.error("recipe-nft mint: on-chain token minted but its ledger row could not be updated — needs reconciliation", {
      ...context,
      mintId,
      txHash: chainResult.txHash ?? null,
      tokenId: chainResult.tokenId ?? null,
    });
  } else if (chainResult.status === "minting" && !(await recipeNftMintService.markMinting(mintId, fields))) {
    _logger.error("recipe-nft mint: a mint was sent but its ledger row could not be updated — needs reconciliation", {
      ...context,
      mintId,
      txHash: chainResult.txHash ?? null,
    });
  }
}
