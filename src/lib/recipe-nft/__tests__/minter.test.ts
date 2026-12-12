/**
 * @jest-environment node
 *
 * The recipe-NFT minter says which of its outcomes is safe to refund.
 *
 * `failed` means nothing was minted and nothing this attempt sent can still mint it: the
 * reads or the simulation failed before a transaction existed, or the transaction reverted
 * and the registry holds no token for the content as of the block that reverted. Everything
 * else that is not a confirmed mint is `minting` (a transaction was, or may have been, sent),
 * and a `minting` mint must never be refunded.
 */
jest.mock("server-only", () => ({}));

import {
  BaseError,
  HttpRequestError,
  InsufficientFundsError,
  NonceTooLowError,
  encodeAbiParameters,
  encodeEventTopics,
  type Log,
} from "viem";
import { recipeRegistryAbi } from "@/lib/recipe-nft/contract";
import { RECEIPT_WAIT_MS, decodeMintedTokenId, mintRecipeOnChain, type MintOnChainInput } from "@/lib/recipe-nft/minter";

const REGISTRY = "0x00000000000000000000000000000000000000a1";
const RIGHTS = "0x00000000000000000000000000000000000000a2";
const hash = (byte: string): `0x${string}` => `0x${byte.repeat(32)}`;
const RIGHTS_ID = hash("11");
const CONTENT_HASH = hash("22");

const mockReadContract = jest.fn();
const mockSimulate = jest.fn();
const mockWaitForReceipt = jest.fn();
const mockWriteContract = jest.fn();
const mockSendSponsoredCall = jest.fn();

jest.mock("@/lib/alchemy/bso", () => ({
  ...jest.requireActual("@/lib/alchemy/bso"),
  sendAlchemySponsoredCall: (...args: unknown[]) => mockSendSponsoredCall(...args),
}));

jest.mock("@/lib/recipe-nft/contract", () => ({
  ...jest.requireActual("@/lib/recipe-nft/contract"),
  recipeNftEnabled: () => true,
  recipeRegistryAddress: () => REGISTRY,
  rightsRegistryAddress: () => RIGHTS,
  alchmRightsId: () => RIGHTS_ID,
  recipeNftChain: () => ({ id: 84532, name: "Base Sepolia" }),
  recipeNftRpcUrl: () => undefined,
  recipeNftPublicClient: () => ({
    readContract: (...args: unknown[]) => mockReadContract(...args),
    simulateContract: (...args: unknown[]) => mockSimulate(...args),
    waitForTransactionReceipt: (...args: unknown[]) => mockWaitForReceipt(...args),
  }),
}));
jest.mock("viem", () => ({
  ...jest.requireActual("viem"),
  createWalletClient: () => ({ writeContract: (...args: unknown[]) => mockWriteContract(...args) }),
}));
jest.mock("viem/accounts", () => ({ privateKeyToAccount: () => ({ address: "0x00000000000000000000000000000000000000b1" }) }));

const INPUT: MintOnChainInput = {
  recipient: "0x00000000000000000000000000000000000000c1",
  commitments: {
    contentHash: CONTENT_HASH,
    computationHash: hash("33"),
    ingredientCatalogRoot: hash("44"),
  },
  engineVersion: 1,
  contentURI: "https://alchm.kitchen/content",
  metadataURI: "https://alchm.kitchen/metadata",
};

const registry: { now: bigint | Error; atBlock: bigint | Error } = { now: 0n, atBlock: 0n };

const BSO_ENV_KEYS = [
  "ALCHEMY_API_KEY",
  "ALCHEMY_GAS_POLICY_ID_TESTNET",
  "ALCHEMY_GAS_POLICY_ID",
  "ALCHEMY_GAS_POLICY_ID_MAINNET",
  "ALLOW_MAINNET_ANCHOR_RELAY",
  "NEXT_PUBLIC_RECIPE_NFT_CHAIN",
] as const;

const savedBsoEnv: Record<string, string | undefined> = {};

beforeAll(() => {
  process.env.RECIPE_MINTER_PRIVATE_KEY = hash("55");
  for (const key of BSO_ENV_KEYS) {
    savedBsoEnv[key] = process.env[key];
  }
});

afterAll(() => {
  for (const key of BSO_ENV_KEYS) {
    if (savedBsoEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedBsoEnv[key];
  }
});

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of BSO_ENV_KEYS) {
    delete process.env[key];
  }
  registry.now = 0n;
  registry.atBlock = 0n;
  mockReadContract.mockImplementation(async (request: { functionName: string; blockNumber?: bigint }) => {
    if (request.functionName === "licenseHashOf") return hash("66");
    const reading = request.blockNumber === undefined ? registry.now : registry.atBlock;
    if (reading instanceof Error) throw reading;
    return reading;
  });
  mockSimulate.mockResolvedValue({ request: { to: REGISTRY, functionName: "mintRecipe" } });
  mockWriteContract.mockResolvedValue("0xtxhash");
  mockWaitForReceipt.mockResolvedValue({ status: "success", logs: [], blockNumber: 900n });
});

/** A RecipeMinted log from the registry for `contentHash`, as a receipt carries it. */
function recipeMintedLog(tokenId: bigint, contentHash: `0x${string}` = CONTENT_HASH): Log {
  const [signature, ...indexed] = encodeEventTopics({
    abi: recipeRegistryAbi,
    eventName: "RecipeMinted",
    args: { tokenId, rightsId: RIGHTS_ID, contentHash },
  });
  return {
    address: REGISTRY,
    blockHash: null,
    blockNumber: null,
    logIndex: null,
    transactionHash: null,
    transactionIndex: null,
    removed: false,
    topics: [signature, ...indexed.filter((topic): topic is `0x${string}` => typeof topic === "string")],
    data: encodeAbiParameters(
      [
        { type: "address" },
        { type: "address" },
        { type: "uint256" },
        { type: "uint8" },
        { type: "uint64" },
        { type: "bytes32" },
        { type: "bytes32" },
        { type: "bytes32" },
        { type: "string" },
        { type: "string" },
      ],
      [REGISTRY, REGISTRY, 0n, 0, 1n, hash("33"), hash("44"), hash("66"), "uri", "uri"],
    ),
  };
}

describe("before anything is sent", () => {
  it("fails a new request whose content the registry already holds: that token is someone else's", async () => {
    registry.now = 7n;

    await expect(mintRecipeOnChain(INPUT)).resolves.toEqual({
      status: "failed",
      chain: "Base Sepolia",
      reason: "already-registered",
    });

    expect(mockWriteContract).not.toHaveBeenCalled();
  });

  it("settles a token the registry holds as minted when the caller is finishing a mint of its own", async () => {
    registry.now = 7n;

    await expect(mintRecipeOnChain(INPUT, { adoptRegistered: true, receiptWaitMs: 1_000 })).resolves.toEqual({
      status: "minted",
      chain: "Base Sepolia",
      tokenId: "7",
    });

    expect(mockWriteContract).not.toHaveBeenCalled();
  });

  it("fails, sending nothing, when the registry cannot be read", async () => {
    registry.now = new Error("rpc down");

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "failed", reason: "not-sent" });

    expect(mockWriteContract).not.toHaveBeenCalled();
  });

  it("fails, sending nothing, when the simulation reverts", async () => {
    mockSimulate.mockRejectedValue(new Error("execution reverted: LicenseMismatch"));

    const result = await mintRecipeOnChain(INPUT);

    // A short reason, not the error: a transport error would name the RPC URL, key and all.
    expect(result).toEqual({ status: "failed", chain: "Base Sepolia", reason: "not-sent" });

    expect(mockWriteContract).not.toHaveBeenCalled();
  });
});

describe("once a transaction may have been sent", () => {
  it("is minting, never failed, when sending throws without an answer", async () => {
    mockWriteContract.mockRejectedValue(new Error("socket hang up"));

    const result = await mintRecipeOnChain(INPUT);

    expect(result).toMatchObject({ status: "minting", reason: "send-unconfirmed" });
    expect(result.txHash).toBeUndefined();
  });

  it("is minting when the transport failed: the node may have accepted the transaction", async () => {
    mockWriteContract.mockRejectedValue(new BaseError("send failed", { cause: new HttpRequestError({ url: "https://rpc.invalid" }) }));

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minting" });
  });

  // A send retried after a lost answer is told "nonce too low" for a transaction the node did accept.
  it("is minting, not failed, on a nonce error", async () => {
    mockWriteContract.mockRejectedValue(new BaseError("send failed", { cause: new NonceTooLowError({ nonce: 3 }) }));

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minting" });
  });

  it("fails, with nothing sent, when the node refuses the transaction (the sponsor wallet is out of gas)", async () => {
    mockWriteContract.mockRejectedValue(new BaseError("send failed", { cause: new InsufficientFundsError() }));

    await expect(mintRecipeOnChain(INPUT)).resolves.toEqual({
      status: "failed",
      chain: "Base Sepolia",
      reason: "node-refused",
    });
  });

  it("sends the simulated request", async () => {
    await mintRecipeOnChain(INPUT);

    expect(mockWriteContract).toHaveBeenCalledWith({ to: REGISTRY, functionName: "mintRecipe" });
  });

  it("is minting, with its hash, when the receipt does not arrive", async () => {
    mockWaitForReceipt.mockRejectedValue(new Error("Timed out while waiting for transaction"));

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({
      status: "minting",
      txHash: "0xtxhash",
      reason: "receipt-unconfirmed",
    });
  });

  it("waits for the receipt for less time than the route can run", async () => {
    await mintRecipeOnChain(INPUT);

    expect(mockWaitForReceipt).toHaveBeenCalledWith({ hash: "0xtxhash", timeout: RECEIPT_WAIT_MS });
    // The mint route's `maxDuration` is 60 s: a debit, a record, reads, a send and this wait all fit.
    expect(RECEIPT_WAIT_MS).toBeLessThanOrEqual(30_000);
  });

  it("waits only as long as the caller allows", async () => {
    await mintRecipeOnChain(INPUT, { adoptRegistered: true, receiptWaitMs: 12_000 });

    expect(mockWaitForReceipt).toHaveBeenCalledWith({ hash: "0xtxhash", timeout: 12_000 });
  });

  it("is minted, with the token from the mint event, when the receipt succeeds", async () => {
    mockWaitForReceipt.mockResolvedValue({ status: "success", logs: [recipeMintedLog(11n)], blockNumber: 900n });

    await expect(mintRecipeOnChain(INPUT)).resolves.toEqual({
      status: "minted",
      chain: "Base Sepolia",
      txHash: "0xtxhash",
      tokenId: "11",
    });
  });

  // The sponsor wallet's nonce can be reused: a "success" receipt may belong to another transaction.
  it("asks the registry when a successful receipt carries no mint event", async () => {
    registry.atBlock = 12n;

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minted", txHash: "0xtxhash", tokenId: "12" });
  });

  it("is minting, not minted, when a successful receipt carries no mint event and the registry holds no token", async () => {
    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({
      status: "minting",
      txHash: "0xtxhash",
      reason: "receipt-without-token",
    });
  });

  // The same nonce reuse can put ANOTHER recipe's mint in this transaction's place: viem then answers
  // with that transaction's receipt, successful, carrying that recipe's event. Taking its token id
  // would write a token that is not this recipe's into the row, and nothing would ever correct it.
  describe("when the receipt's mint event is for other content", () => {
    const OTHER = hash("99");

    beforeEach(() => {
      mockWaitForReceipt.mockResolvedValue({ status: "success", logs: [recipeMintedLog(11n, OTHER)], blockNumber: 900n });
    });

    it("does not take that token as its own, and stays unconfirmed when the registry holds none", async () => {
      const result = await mintRecipeOnChain(INPUT);

      expect(result).toMatchObject({ status: "minting", txHash: "0xtxhash", reason: "receipt-without-token" });
      expect(result.tokenId).toBeUndefined();
    });

    it("asks the registry for this recipe's token, as of that block", async () => {
      registry.atBlock = 12n;

      await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minted", tokenId: "12" });
      expect(mockReadContract).toHaveBeenLastCalledWith(expect.objectContaining({ functionName: "tokenForContentHash", blockNumber: 900n }));
    });

    it("takes the event for its own content when the receipt carries both", async () => {
      mockWaitForReceipt.mockResolvedValue({
        status: "success",
        logs: [recipeMintedLog(11n, OTHER), recipeMintedLog(12n)],
        blockNumber: 900n,
      });

      await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minted", tokenId: "12" });
    });
  });
});

describe("decodeMintedTokenId", () => {
  const OTHER = hash("99");

  it("returns the token of the first mint event when asked about no content in particular", () => {
    expect(decodeMintedTokenId([recipeMintedLog(11n, OTHER), recipeMintedLog(12n)], REGISTRY)).toBe("11");
  });

  it("returns only the token minted for the content it is asked about", () => {
    expect(decodeMintedTokenId([recipeMintedLog(11n, OTHER), recipeMintedLog(12n)], REGISTRY, CONTENT_HASH)).toBe("12");
  });

  it("returns nothing when no event is for that content", () => {
    expect(decodeMintedTokenId([recipeMintedLog(11n, OTHER)], REGISTRY, CONTENT_HASH)).toBeUndefined();
  });

  // The hash needs hex LETTERS: upper-casing a hash of digits only changes nothing, and the test proves nothing.
  it("compares the content hash whatever its letter case", () => {
    const withLetters = hash("ab");
    const upper: `0x${string}` = `0x${withLetters.slice(2).toUpperCase()}`;

    expect(upper).not.toBe(withLetters);
    expect(decodeMintedTokenId([recipeMintedLog(12n, withLetters)], REGISTRY, upper)).toBe("12");
  });

  it("ignores logs of other contracts", () => {
    const foreign: Log = { ...recipeMintedLog(12n), address: RIGHTS };

    expect(decodeMintedTokenId([foreign], REGISTRY, CONTENT_HASH)).toBeUndefined();
  });
});

describe("when the transaction reverts", () => {
  beforeEach(() => mockWaitForReceipt.mockResolvedValue({ status: "reverted", logs: [], blockNumber: 900n }));

  it("fails, with the hash, when no token is registered as of the reverting block", async () => {
    const result = await mintRecipeOnChain(INPUT);

    expect(result).toMatchObject({ status: "failed", txHash: "0xtxhash", reason: "tx-reverted" });
    expect(mockReadContract).toHaveBeenLastCalledWith(expect.objectContaining({ functionName: "tokenForContentHash", blockNumber: 900n }));
  });

  it("fails a new request when another transaction registered the content first", async () => {
    registry.atBlock = 9n;

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "failed", reason: "already-registered" });
  });

  // The route refunds and removes the row, which never held the hash: the result carries it for the log.
  it("carries the reverted transaction's hash on that failure too", async () => {
    registry.atBlock = 9n;

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "failed", txHash: "0xtxhash" });
  });

  it("does not give a caller finishing a mint of its own the hash of the transaction that reverted", async () => {
    registry.atBlock = 9n;

    const result = await mintRecipeOnChain(INPUT, { adoptRegistered: true, receiptWaitMs: 1_000 });

    expect(result.txHash).toBeUndefined();
  });

  it("settles as minted, for a caller finishing a mint of its own, when the content is registered", async () => {
    registry.atBlock = 9n;

    await expect(mintRecipeOnChain(INPUT, { adoptRegistered: true, receiptWaitMs: 1_000 })).resolves.toMatchObject({
      status: "minted",
      tokenId: "9",
    });
  });

  it("is minting, not failed, when the registry cannot be read as of that block", async () => {
    registry.atBlock = new Error("header not found");

    await expect(mintRecipeOnChain(INPUT)).resolves.toMatchObject({ status: "minting", txHash: "0xtxhash" });
  });
});

describe("when Alchemy EIP-7702 BSO is configured", () => {
  it("delegates testnet mints to sendAlchemySponsoredCall and settles from returned receiptLogs", async () => {
    process.env.ALCHEMY_API_KEY = "test_alchemy_key_not_real";
    process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = "62928432-e213-43f3-a236-bcf7fcb2bcfc";
    const sponsoredTxHash = hash("ab");
    mockSendSponsoredCall.mockResolvedValue({
      txHash: sponsoredTxHash,
      sponsored: true,
      receiptLogs: [recipeMintedLog(77n)],
    });

    const result = await mintRecipeOnChain(INPUT);

    expect(mockSendSponsoredCall).toHaveBeenCalledTimes(1);
    expect(mockWriteContract).not.toHaveBeenCalled();
    expect(result).toEqual({
      status: "minted",
      chain: "Base Sepolia",
      txHash: sponsoredTxHash,
      tokenId: "77",
    });
  });

  it("falls back cleanly to EOA writeContract when BSO policy env is unset", async () => {
    process.env.ALCHEMY_API_KEY = "test_alchemy_key_not_real";
    mockWaitForReceipt.mockResolvedValue({
      status: "success",
      logs: [recipeMintedLog(88n)],
      blockNumber: 901n,
    });

    const result = await mintRecipeOnChain(INPUT);

    expect(mockSendSponsoredCall).not.toHaveBeenCalled();
    expect(mockWriteContract).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      status: "minted",
      chain: "Base Sepolia",
      txHash: "0xtxhash",
      tokenId: "88",
    });
  });
});
