/**
 * Backend-sponsored recipe-NFT minting — SERVER ONLY.
 *
 * A server wallet (the rights holder, or an operator authorized via
 * AlchmRightsRegistry.setOperator) mints the NFT to the user after their
 * off-chain ESMS debit settles — so the user pays no gas and needs no wallet
 * interaction. Mirrors the ESMS claim-mint custody model.
 *
 * Until the protocol is deployed and `recipeNftEnabled()` is true, this returns
 * a `pending_chain` result and the off-chain ledger row stands as the receipt;
 * a backfill can mint pending rows once addresses are configured. The row is
 * recorded before the mint is sent, so a request that dies part-way leaves
 * something for the backfill to finish.
 */

import {
  BaseError,
  ExecutionRevertedError,
  FeeCapTooHighError,
  FeeCapTooLowError,
  InsufficientFundsError,
  IntrinsicGasTooHighError,
  IntrinsicGasTooLowError,
  TipAboveFeeCapError,
  TransactionTypeNotSupportedError,
  createWalletClient,
  encodeFunctionData,
  isHex,
  type Address,
  type Chain,
  type Hex,
  type Log,
} from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import {
  resolveAlchemyBsoConfig,
  sendAlchemySponsoredCall,
  type SponsoredCallReceiptLog,
} from "@/lib/alchemy/bso";
import { serverTransportFor } from "@/lib/alchemy/serverRpc";
import { _logger } from "@/lib/logger";
import {
  RIGHTS_HOLDER,
  alchmRightsId,
  buildMintRecipeTuple,
  decodeMintedTokenIdFromEntries,
  recipeNftChain,
  recipeNftEnabled,
  recipeNftPublicClient,
  recipeNftRpcUrl,
  recipeRegistryAbi,
  recipeRegistryAddress,
  rightsRegistryAbi,
  rightsRegistryAddress,
  type MintRecipeInputTuple,
} from "./contract";
import type { RecipeNftCommitments } from "./content";

/**
 * - `pending_chain`: the protocol is not wired; nothing was sent.
 * - `minted`: the registry holds the token.
 * - `minting`: a transaction was sent, or may have been, and is not confirmed. It may still
 *   mint, so it is never refunded: the reconcile job settles it from the registry.
 * - `failed`: nothing is minted and nothing this attempt sent can still mint it, so a refund is
 *   safe: the reads or the simulation failed before any transaction existed, or the transaction
 *   reverted and the registry holds no token for the content as of the block that reverted.
 */
export type MintStatus = "pending_chain" | "minting" | "minted" | "failed";

/**
 * How long to wait for the mint's receipt. The mint route can run for 60 s (`maxDuration`):
 * a debit, a record, three reads, a send and this wait all fit, with room to settle the row.
 */
export const RECEIPT_WAIT_MS = 30_000;

export interface MintOptions {
  /**
   * Settle a token the registry already holds as this mint: a send that confirmed late, by an
   * earlier request or by the reconcile job. A new request must not: a token it did not send is
   * someone else's, and the user is not charged for it.
   */
  adoptRegistered: boolean;
  receiptWaitMs: number;
}

const REQUEST_MINT: MintOptions = { adoptRegistered: false, receiptWaitMs: RECEIPT_WAIT_MS };

/**
 * The errors a node answers with when it REFUSES a transaction: it was not accepted, so nothing can
 * mine. Transport errors are not here (the node may have accepted the transaction and lost the
 * answer), and neither are the nonce errors: a send retried after a lost answer gets "nonce too
 * low" or "already known" for a transaction the node did accept.
 */
const NODE_REFUSALS = [
  InsufficientFundsError,
  FeeCapTooLowError,
  FeeCapTooHighError,
  TipAboveFeeCapError,
  IntrinsicGasTooLowError,
  IntrinsicGasTooHighError,
  TransactionTypeNotSupportedError,
  ExecutionRevertedError,
];

function wasRefusedByNode(err: unknown): boolean {
  return err instanceof BaseError && err.walk((cause) => NODE_REFUSALS.some((Refusal) => cause instanceof Refusal)) !== null;
}

export interface MintOnChainResult {
  status: MintStatus;
  chain?: string;
  tokenId?: string;
  txHash?: Hex;
  reason?: string;
}

export interface MintOnChainInput {
  recipient: Address;
  commitments: RecipeNftCommitments;
  engineVersion: number;
  contentURI: string;
  metadataURI: string;
}

function minterPrivateKey(): Hex | null {
  const pk = process.env.RECIPE_MINTER_PRIVATE_KEY ?? process.env.MINTER_PRIVATE_KEY;
  if (!pk || !isHex(pk)) return null;
  return pk;
}

type RecipeNftPublicClient = ReturnType<typeof recipeNftPublicClient>;

/** The token the registry holds for a content hash (0n when none; ids start at 1), as of `atBlock` when given. */
async function readRegisteredToken(
  publicClient: RecipeNftPublicClient,
  registry: Address,
  contentHash: Hex,
  atBlock?: bigint,
): Promise<bigint> {
  return publicClient.readContract({
    address: registry,
    abi: recipeRegistryAbi,
    functionName: "tokenForContentHash",
    args: [contentHash],
    ...(atBlock !== undefined ? { blockNumber: atBlock } : {}),
  });
}

async function dispatchMintTx(params: {
  pk: Hex; account: PrivateKeyAccount; chain: Chain; registry: Address;
  mintArg: MintRecipeInputTuple;
  request: Parameters<ReturnType<typeof createWalletClient>["writeContract"]>[0];
  timeoutMs: number;
}): Promise<{ txHash: Hex; receiptLogs?: readonly SponsoredCallReceiptLog[] }> {
  if (resolveAlchemyBsoConfig(params.chain.id).enabled) {
    const data = encodeFunctionData({ abi: recipeRegistryAbi, functionName: "mintRecipe", args: [params.mintArg] });
    return sendAlchemySponsoredCall({
      privateKey: params.pk, chain: params.chain, to: params.registry, data, timeoutMs: params.timeoutMs,
    });
  }
  const walletClient = createWalletClient({
    account: params.account, chain: params.chain, transport: serverTransportFor(params.chain, recipeNftRpcUrl()),
  });
  return { txHash: await walletClient.writeContract(params.request) };
}

/**
 * Mint the recipe on-chain via the sponsor wallet. Heavily gated: returns
 * `pending_chain` (never throws) whenever the protocol isn't fully wired, so the
 * mint route can always settle the off-chain side and record an intent.
 *
 * It also says whether a refund is safe (see {@link MintStatus}): once a transaction may have
 * been sent, an error or a missing receipt is `minting`, never `failed`. A refund after a send
 * that later mines would give the user the token and their ESMS.
 */
export async function mintRecipeOnChain(
  input: MintOnChainInput,
  options: MintOptions = REQUEST_MINT,
): Promise<MintOnChainResult> {
  if (!recipeNftEnabled()) return { status: "pending_chain", reason: "protocol-not-deployed" };
  const registry = recipeRegistryAddress();
  const rights = rightsRegistryAddress();
  const rightsId = alchmRightsId();
  const pk = minterPrivateKey();
  if (!registry || !rights || !rightsId) return { status: "pending_chain", reason: "addresses-missing" };
  if (!pk) return { status: "pending_chain", reason: "sponsor-wallet-unconfigured" };

  const account = privateKeyToAccount(pk);
  const chain = recipeNftChain();
  const publicClient = recipeNftPublicClient();
  const { contentHash } = input.commitments;

  // A token already registered for this content: this mint's own late confirmation, or someone else's.
  // `reverted` is the hash of this attempt's transaction when it reverted: a refused mint carries it so
  // the caller can log it, but it is not the hash of the token's mint, so an adopted token never does.
  const whenRegistered = (registered: bigint, reverted?: Hex): MintOnChainResult =>
    options.adoptRegistered
      ? { status: "minted", chain: chain.name, tokenId: registered.toString() }
      : { status: "failed", chain: chain.name, ...(reverted !== undefined ? { txHash: reverted } : {}), reason: "already-registered" };

  // Nothing is in flight until a transaction is sent, so a failure here is safe to refund.
  let request;
  let mintArg: MintRecipeInputTuple;
  try {
    const registered = await readRegisteredToken(publicClient, registry, contentHash);
    if (registered !== 0n) return whenRegistered(registered);

    // The mint's licenseHash MUST equal the anchor's, or the contract reverts.
    const licenseHash = await publicClient.readContract({
      address: rights, abi: rightsRegistryAbi, functionName: "licenseHashOf", args: [rightsId],
    });
    mintArg = buildMintRecipeTuple({
      recipient: input.recipient,
      rightsId,
      contentHash,
      computationHash: input.commitments.computationHash,
      ingredientCatalogRoot: input.commitments.ingredientCatalogRoot,
      licenseHash,
      engineVersion: input.engineVersion,
      contentURI: input.contentURI,
      metadataURI: input.metadataURI,
    });
    ({ request } = await publicClient.simulateContract({
      account, address: registry, abi: recipeRegistryAbi, functionName: "mintRecipe", args: [mintArg],
    }));
  } catch (err) {
    // The client sees a short reason, not the error: a transport error names the RPC URL.
    _logger.error("[recipe-nft] mint not sent — reads or simulation failed:", err);
    return { status: "failed", chain: chain.name, reason: "not-sent" };
  }

  // From here a transaction may exist: whatever goes wrong, the mint is unconfirmed, not failed.
  let txHash: Hex;
  let sponsoredLogs: readonly SponsoredCallReceiptLog[] | undefined;
  try {
    ({ txHash, receiptLogs: sponsoredLogs } = await dispatchMintTx({
      pk, account, chain, registry, mintArg, request, timeoutMs: options.receiptWaitMs,
    }));
  } catch (err) {
    if (wasRefusedByNode(err)) {
      _logger.error("[recipe-nft] mint send refused by the node; nothing was sent:", err);
      return { status: "failed", chain: chain.name, reason: "node-refused" };
    }
    _logger.error("[recipe-nft] mint send did not answer; left unconfirmed:", err);
    return { status: "minting", chain: chain.name, reason: "send-unconfirmed" };
  }

  const sponsoredTokenId = sponsoredLogs ? decodeMintedTokenIdFromEntries(sponsoredLogs, registry, contentHash) : undefined;
  if (sponsoredTokenId !== undefined) return { status: "minted", chain: chain.name, txHash, tokenId: sponsoredTokenId };

  try {
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: options.receiptWaitMs });
    if (receipt.status === "success") {
      // tokenId is only observable from the RecipeMinted event log (writeContract returns just a
      // hash). A success receipt without the event FOR THIS CONTENT may be a replacement
      // transaction's (the sponsor wallet's nonce can be reused, and the replacement may be another
      // recipe's mint), so the registry decides, as of this block.
      let tokenId = decodeMintedTokenId(receipt.logs, registry, contentHash);
      if (tokenId === undefined) {
        const registered = await readRegisteredToken(publicClient, registry, contentHash, receipt.blockNumber);
        if (registered === 0n) return { status: "minting", chain: chain.name, txHash, reason: "receipt-without-token" };
        tokenId = registered.toString();
      }
      return { status: "minted", chain: chain.name, txHash, tokenId };
    }
    // Reverted: a repeated content hash reverts, so another transaction may have registered it.
    const registered = await readRegisteredToken(publicClient, registry, contentHash, receipt.blockNumber);
    if (registered !== 0n) return whenRegistered(registered, txHash);
    return { status: "failed", chain: chain.name, txHash, reason: "tx-reverted" };
  } catch (err) {
    _logger.error("[recipe-nft] mint receipt not confirmed; left unconfirmed:", err);
    return { status: "minting", chain: chain.name, txHash, reason: "receipt-unconfirmed" };
  }
}

/** The wallet that receives the minted token (the configured rights holder). */
export function defaultRecipient(): Address {
  return RIGHTS_HOLDER;
}

/**
 * Extract the assigned tokenId from a mint tx's receipt logs by decoding the
 * RecipeMinted event emitted by the registry. Returns undefined if no matching
 * event is found. Shared by the live mint path and the backfill script.
 *
 * With `contentHash`, only the event minted for that content counts: a receipt can be another
 * recipe's mint (viem answers with a replacement transaction's receipt when a nonce is reused), and
 * its token is not this recipe's.
 */
export function decodeMintedTokenId(logs: readonly Log[], registry: Address, contentHash?: Hex): string | undefined {
  return decodeMintedTokenIdFromEntries(logs, registry, contentHash);
}
