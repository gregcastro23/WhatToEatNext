/**
 * Recipe-NFT protocol wiring (RecipeRegistry + AlchmRightsRegistry on Base).
 *
 * Addresses are env-driven and the feature is gated OFF until the protocol is
 * deployed to Base Sepolia and the rights anchor (U.S. Copyright VA 2-434-962)
 * is registered — mirroring the on-chain ESMS rollout. Until then the UI shows
 * the mint mechanic in a "wiring after deploy" state.
 */

import { createPublicClient, decodeEventLog, isHex, type Address, type Hex } from "viem";
import { base, baseSepolia } from "viem/chains";
import type { SponsoredCallReceiptLog } from "@/lib/alchemy/bso";
import { serverTransportFor } from "@/lib/alchemy/serverRpc";
import { readRpcUrl } from "@/lib/rpcUrl";

/** Genesis rights holder + first recipe recipient (chosen during design). */
export const RIGHTS_HOLDER: Address = "0x554F991D030aDF539CBD2ff3D896951C6f089804";

/** ERC-2981 creator royalty: 5% (contract cap is 10% = 1000 bps). */
export const RECIPE_ROYALTY_BPS = 500;

/** The custom license the first recipes mint under. */
export const ALCHM_RECIPE_LICENSE = {
  name: "Alchm Recipe License",
  version: "1.0",
  /** Public, content-addressed manifest URI — set once the manifest is pinned. */
  uri: process.env.NEXT_PUBLIC_ALCHM_LICENSE_URI ?? "",
} as const;

/** Genesis copyright registration the recipe NFTs anchor to. */
export const ALCHM_REGISTRATION = {
  title: "Alchm Planetary-Food Algorithm",
  authority: "United States Copyright Office",
  registrationNumber: "VA 2-434-962",
} as const;

/** RecipeRegistry.Relation enum. */
export const RECIPE_RELATION = { Original: 0, Revision: 1, Fork: 2 } as const;

export const recipeRegistryAbi = [
  {
    type: "function",
    name: "mintRecipe",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "input",
        type: "tuple",
        components: [
          { name: "recipient", type: "address" },
          { name: "rightsId", type: "bytes32" },
          { name: "contentHash", type: "bytes32" },
          { name: "computationHash", type: "bytes32" },
          { name: "ingredientCatalogRoot", type: "bytes32" },
          { name: "licenseHash", type: "bytes32" },
          { name: "parentTokenId", type: "uint256" },
          { name: "engineVersion", type: "uint64" },
          { name: "relation", type: "uint8" },
          { name: "royaltyBps", type: "uint96" },
          { name: "contentURI", type: "string" },
          { name: "metadataURI", type: "string" },
        ],
      },
    ],
    outputs: [{ name: "tokenId", type: "uint256" }],
  },
  {
    type: "function",
    name: "tokenForContentHash",
    stateMutability: "view",
    inputs: [{ name: "contentHash", type: "bytes32" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "tokenURI",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    // Emitted by mintRecipe — the only place the assigned tokenId is observable
    // from a tx receipt (writeContract returns just a hash, not the return
    // value). Decoded from the receipt logs to backfill recipe_nft_mints.token_id.
    type: "event",
    name: "RecipeMinted",
    anonymous: false,
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "rightsId", type: "bytes32", indexed: true },
      { name: "contentHash", type: "bytes32", indexed: true },
      { name: "creator", type: "address", indexed: false },
      { name: "recipient", type: "address", indexed: false },
      { name: "parentTokenId", type: "uint256", indexed: false },
      { name: "relation", type: "uint8", indexed: false },
      { name: "engineVersion", type: "uint64", indexed: false },
      { name: "computationHash", type: "bytes32", indexed: false },
      { name: "ingredientCatalogRoot", type: "bytes32", indexed: false },
      { name: "licenseHash", type: "bytes32", indexed: false },
      { name: "contentURI", type: "string", indexed: false },
      { name: "metadataURI", type: "string", indexed: false },
    ],
  },
] as const;

export const rightsRegistryAbi = [
  {
    type: "function",
    name: "isAuthorized",
    stateMutability: "view",
    inputs: [
      { name: "anchorId", type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "licenseHashOf",
    stateMutability: "view",
    inputs: [{ name: "anchorId", type: "bytes32" }],
    outputs: [{ name: "", type: "bytes32" }],
  },
  {
    type: "function",
    name: "exists",
    stateMutability: "view",
    inputs: [{ name: "anchorId", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export function recipeNftChain() {
  return (process.env.NEXT_PUBLIC_RECIPE_NFT_CHAIN ?? "base-sepolia") === "base"
    ? base
    : baseSepolia;
}

export function recipeRegistryAddress(): Address | undefined {
  const a = process.env.NEXT_PUBLIC_RECIPE_REGISTRY_ADDRESS;
  return a?.startsWith("0x") ? (a as Address) : undefined;
}

export function rightsRegistryAddress(): Address | undefined {
  const a = process.env.NEXT_PUBLIC_RIGHTS_REGISTRY_ADDRESS;
  return a?.startsWith("0x") ? (a as Address) : undefined;
}

/** The genesis rights anchor id, produced at deploy time. */
export function alchmRightsId(): Hex | undefined {
  const id = process.env.NEXT_PUBLIC_ALCHM_RIGHTS_ID;
  return id?.startsWith("0x") ? (id as Hex) : undefined;
}

/**
 * True only when on-chain minting is fully wired: explicitly enabled AND both
 * registry addresses AND the rights id are configured. Off → the UI advertises
 * the mechanic but routes the actual mint to "coming soon".
 */
export function recipeNftEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_RECIPE_NFT_ENABLED === "true" &&
    !!recipeRegistryAddress() &&
    !!rightsRegistryAddress() &&
    !!alchmRightsId()
  );
}

export function recipeNftRpcUrl(): string | undefined {
  return readRpcUrl(
    recipeNftChain().id === base.id ? "BASE_RPC_URL" : "BASE_SEPOLIA_RPC_URL",
  );
}

export function recipeNftPublicClient() {
  const chain = recipeNftChain();
  return createPublicClient({ chain, transport: serverTransportFor(chain, recipeNftRpcUrl()) });
}

function toHexTopics(topics: readonly string[]): [Hex, ...Hex[]] | null {
  const [first, ...rest] = topics;
  if (!first || !isHex(first)) return null;
  const hexRest: Hex[] = [];
  for (const topic of rest) {
    if (!isHex(topic)) return null;
    hexRest.push(topic);
  }
  return [first, ...hexRest];
}

export interface MintRecipeInputTuple {
  recipient: Address;
  rightsId: Hex;
  contentHash: Hex;
  computationHash: Hex;
  ingredientCatalogRoot: Hex;
  licenseHash: Hex;
  parentTokenId: bigint;
  engineVersion: bigint;
  relation: number;
  royaltyBps: bigint;
  contentURI: string;
  metadataURI: string;
}

export function buildMintRecipeTuple(params: {
  recipient: Address;
  rightsId: Hex;
  contentHash: Hex;
  computationHash: Hex;
  ingredientCatalogRoot: Hex;
  licenseHash: Hex;
  engineVersion: number;
  contentURI: string;
  metadataURI: string;
}): MintRecipeInputTuple {
  return {
    recipient: params.recipient,
    rightsId: params.rightsId,
    contentHash: params.contentHash,
    computationHash: params.computationHash,
    ingredientCatalogRoot: params.ingredientCatalogRoot,
    licenseHash: params.licenseHash,
    parentTokenId: 0n,
    engineVersion: BigInt(params.engineVersion),
    relation: RECIPE_RELATION.Original,
    royaltyBps: BigInt(RECIPE_ROYALTY_BPS),
    contentURI: params.contentURI,
    metadataURI: params.metadataURI,
  };
}

export function decodeMintedTokenIdFromEntries(
  logs: readonly SponsoredCallReceiptLog[],
  registry: Address,
  contentHash?: Hex,
): string | undefined {
  const target = registry.toLowerCase();
  for (const log of logs) {
    if (log.address.toLowerCase() !== target || !isHex(log.data)) continue;
    const topics = toHexTopics(log.topics);
    if (!topics) continue;
    try {
      const ev = decodeEventLog({ abi: recipeRegistryAbi, data: log.data, topics });
      if (contentHash !== undefined && ev.args.contentHash.toLowerCase() !== contentHash.toLowerCase()) continue;
      return ev.args.tokenId.toString();
    } catch {
      // not the RecipeMinted event — keep scanning
    }
  }
  return undefined;
}
