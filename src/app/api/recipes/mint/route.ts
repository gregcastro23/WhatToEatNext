import { NextResponse } from "next/server";
import { gateDemoOrAuth } from "@/lib/auth/demoAccess";
import { refundBasketAfterSwap } from "@/lib/economy/swappingBridge";
import { tryGetCurrentSwapRates } from "@/lib/economy/swapRates";
import { _logger } from "@/lib/logger";
import { getPrivyWallet } from "@/lib/privy/server";
import { buildMetadata, buildRecipeNftContent, computeCommitments } from "@/lib/recipe-nft/content";
import { recipeNftEnabled } from "@/lib/recipe-nft/contract";
import { baseMintCost, elementToCoin, redistributeTowardDominant } from "@/lib/recipe-nft/cost";
import { computeRecipeFingerprint } from "@/lib/recipe-nft/fingerprint";
import { generateRecipeImage } from "@/lib/recipe-nft/image";
import { parseRecipeForMint } from "@/lib/recipe-nft/mintableRecipe";
import { defaultRecipient, mintRecipeOnChain } from "@/lib/recipe-nft/minter";
import { RecipeMintRequestEnvelopeSchema } from "@/lib/validation/apiSchemas";
import { recipeNftMintService } from "@/services/recipeNftMintService";
import { tokenEconomy } from "@/services/TokenEconomyService";
import { getCapitalizedNatalPositions } from "@/utils/astrology/chartDataUtils";
import { getDominantElementFromPositions } from "@/utils/astrology/signElement";
import { getSelfBaseUrl, isPublicCommitmentBase } from "@/utils/urlUtils";
import type { NextRequest } from "next/server";
import type { Address } from "viem";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** A 20-byte EVM address (case-insensitive). */
const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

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
  const idempotencyKey = `mint_refund:${transactionGroupId}`;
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

  // Pin display metadata: generate the hero image (live nanobanana, cached) and
  // build absolute content/metadata URIs served from our own infra (no IPFS).
  // KEEP null when generation fails — the ledger stores absence, and the
  // metadata route regenerates on absence. Coalescing to "" here permanently
  // pinned a blank image on every mint whose generation had a transient failure.
  const imageUrl: string | null =
    (await generateRecipeImage({
      id: recipe.id,
      title: recipe.title,
      description: recipe.short_description,
      cuisine: recipe.cuisine,
      elemental: fingerprint.elemental,
    })) ?? null;
  const base = getSelfBaseUrl();
  // A real on-chain mint commits these URIs permanently. Refuse to anchor the
  // token to a base the public can never fetch (localhost fallback, or a
  // Deployment-Protection-gated Vercel deployment URL) — a misconfigured env
  // must be a 503 now, not a dead contentURI forever.
  if (recipeNftEnabled() && !isPublicCommitmentBase(base)) {
    const refundReceipt = await executeMintRefund(
      userId,
      purchase.transactionGroupId,
      refund,
      `Refund — site URL not configured for mint: ${recipe.title}`,
    );
    return NextResponse.json(
      {
        error: "mint_unavailable",
        detail:
          "On-chain minting is enabled but no public site URL is configured (set NEXT_PUBLIC_SITE_URL). Refusing to commit a non-public contentURI on-chain.",
        ...refundReceipt,
      },
      { status: 503 },
    );
  }
  const contentURI = `${base}/api/recipes/nft/content/${commitments.contentHash}`;
  const metadataURI = `${base}/api/recipes/nft/metadata/${commitments.contentHash}`;
  const metadata = buildMetadata(recipe, fingerprint, {
    ...(imageUrl ? { imageUrl } : {}),
    externalUrl: `${base}/recipe-builder`,
  });

  // Recipient = the user's own linked Base wallet when known, else the rights
  // holder (custody, matching the gas-free claim-mint model). Resolved purely
  // server-side from the authenticated user — a client-sent address is never
  // trusted. The live Privy lookup only runs once on-chain minting is enabled,
  // since the recipient is otherwise unused (pending_chain).
  let recipient: Address = defaultRecipient();
  const storedWallet = dbUser?.walletAddress;
  if (storedWallet && EVM_ADDRESS.test(storedWallet)) {
    recipient = storedWallet as Address;
  } else if (dbUser?.privyDid && recipeNftEnabled()) {
    const liveWallet = await getPrivyWallet(dbUser.privyDid);
    if (liveWallet && EVM_ADDRESS.test(liveWallet)) recipient = liveWallet as Address;
  }

  // Backend-sponsored on-chain mint (gated → pending_chain until deployed).
  const chainResult = await mintRecipeOnChain({
    recipient,
    commitments,
    engineVersion: fingerprint.engineVersion,
    contentURI,
    metadataURI,
  });

  if (chainResult.status === "failed") {
    const refundReceipt = await executeMintRefund(
      userId,
      purchase.transactionGroupId,
      refund,
      `Refund — mint failed on-chain: ${recipe.title}`,
    );

    return NextResponse.json(
      {
        error: "mint_failed",
        reason: chainResult.reason,
        ...refundReceipt,
      },
      { status: 500 },
    );
  }

  const ledgerRow = {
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
    chainResult,
    metadataUri: metadataURI,
    recipeJson: recipe,
    // The EXACT envelope contentHash commits to — served verbatim by the
    // content route so catalog edits can never drift the bytes from the hash.
    contentJson: buildRecipeNftContent(recipe, fingerprint),
    imageUrl,
  };
  let record = await recipeNftMintService.recordMint(ledgerRow);

  // A real on-chain token was minted but the ledger write failed: the user HOLDS
  // the asset, so we must never refund. Retry the write once to recover.
  const mintedOnChain = chainResult.status === "minted" && !!chainResult.txHash;
  if (!record && mintedOnChain) {
    record = await recipeNftMintService.recordMint(ledgerRow);
    if (!record) {
      // Surface the tx loudly so it can be reconciled into the ledger — refunding
      // here would hand the user both the NFT and their ESMS back.
      _logger.error(
        "recipe-nft mint: on-chain token minted but ledger write failed — needs reconciliation",
        {
          userId,
          contentHash: commitments.contentHash,
          txHash: chainResult.txHash,
          tokenId: chainResult.tokenId ?? null,
          transactionGroupId: purchase.transactionGroupId,
        },
      );
      return NextResponse.json(
        {
          success: true,
          reconcile: true,
          status: chainResult.status,
          contentHash: commitments.contentHash,
          chain: chainResult.chain ?? null,
          txHash: chainResult.txHash,
          tokenId: chainResult.tokenId ?? null,
          cost,
        },
        { status: 200 },
      );
    }
  }

  // No row written AND no on-chain token → the user got nothing: either a
  // concurrent mint of this exact content won the content_hash race, or the
  // write failed before any chain mint. Refund the debit (idempotent per debit)
  // to keep the off-chain spend exactly-once.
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

  return NextResponse.json({
    success: true,
    mintId: record.id,
    status: chainResult.status,
    pending: chainResult.status === "pending_chain",
    reason: chainResult.reason,
    cost,
    weightedToCoin,
    autoSwap,
    contentHash: commitments.contentHash,
    metadataUri: metadataURI,
    imageUrl,
    metadataAttributes: metadata.attributes,
    balances: purchase.balances,
    chain: chainResult.chain ?? null,
    txHash: chainResult.txHash ?? null,
  });
}
