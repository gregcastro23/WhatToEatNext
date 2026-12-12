/**
 * @jest-environment node
 *
 * Tests active ESMS operator wallet custody precedence, role verification, and
 * claimMint preflight simulation checks.
 */

jest.mock("server-only", () => ({}));

const mockGetWallet = jest.fn();
const mockGetPrivyClient = jest.fn();

jest.mock("@/lib/privy/server", () => ({
  getPrivyClient: () => mockGetPrivyClient(),
}));

import { BaseError, ContractFunctionRevertedError } from "viem";
import { clearAll } from "@/lib/cache/memoryCache";
import {
  preflightEsmsClaimMint,
  resolveActiveEsmsWallet,
  type ActiveEsmsWallet,
  type EsmsPreflightClient,
} from "@/lib/esms-chain/operatorWallet";

const PRIVY_MINTER_ADDR = "0xb1d943aEb761b2833f410B22064a67B8AAec7968" as const;
const PRIVY_REDEEMER_ADDR = "0xEE6A66169fB4fdE7203E91d743795394c0E83D91" as const;
const RECIPIENT = "0x0f1eaCfe6572C1a6FCb5C1879E63777d7712557C" as const;
const CONTRACT = "0x124ECa1bb1E106D3614A22A256f9A412FfeEAd8F" as const;
// Deterministic Hardhat test private key #0 (zero real funds).
const TEST_PK = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const TEST_PK_ADDR = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

const ENV_KEYS = [
  "PRIVY_MINTER_WALLET_ID",
  "PRIVY_REDEEMER_WALLET_ID",
  "MINTER_PRIVATE_KEY",
  "REDEEMER_PRIVATE_KEY",
  "ESMS_CONTRACT_ADDRESS",
  "NEXT_PUBLIC_ESMS_CHAIN",
  "ALCHEMY_API_KEY",
  "ALCHEMY_GAS_POLICY_ID_TESTNET",
  "ALCHEMY_GAS_POLICY_ID",
  "ALCHEMY_GAS_POLICY_ID_MAINNET",
  "ALLOW_MAINNET_ANCHOR_RELAY",
] as const;

describe("operatorWallet & preflightEsmsClaimMint", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    jest.clearAllMocks();
    clearAll();
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    process.env.ESMS_CONTRACT_ADDRESS = CONTRACT;
    process.env.NEXT_PUBLIC_ESMS_CHAIN = "base-sepolia";
    mockGetPrivyClient.mockReturnValue({ walletApi: { getWallet: mockGetWallet } });
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  it("prefers Privy server wallets over raw private keys for minter and redeemer", async () => {
    process.env.PRIVY_MINTER_WALLET_ID = "wallet-minter-1";
    process.env.PRIVY_REDEEMER_WALLET_ID = "wallet-redeemer-1";
    process.env.MINTER_PRIVATE_KEY = TEST_PK;
    mockGetWallet.mockImplementation(async ({ id }: { id: string }) =>
      id === "wallet-minter-1" ? { address: PRIVY_MINTER_ADDR } : { address: PRIVY_REDEEMER_ADDR },
    );

    const minter = await resolveActiveEsmsWallet("minter");
    const redeemer = await resolveActiveEsmsWallet("redeemer");

    expect(minter).toEqual({
      role: "minter",
      custody: "privy",
      walletId: "wallet-minter-1",
      address: PRIVY_MINTER_ADDR,
      configured: true,
    });
    expect(redeemer).toEqual({
      role: "redeemer",
      custody: "privy",
      walletId: "wallet-redeemer-1",
      address: PRIVY_REDEEMER_ADDR,
      configured: true,
    });
  });

  it("falls back to private-key custody when Privy wallet IDs are unset", async () => {
    process.env.MINTER_PRIVATE_KEY = TEST_PK;

    const minter = await resolveActiveEsmsWallet("minter");
    const redeemer = await resolveActiveEsmsWallet("redeemer");

    expect(minter).toMatchObject({ role: "minter", custody: "private-key", address: TEST_PK_ADDR, configured: true });
    expect(redeemer).toMatchObject({ role: "redeemer", custody: "private-key", address: TEST_PK_ADDR, configured: true });
  });

  function makeClient(overrides: Partial<EsmsPreflightClient> = {}): EsmsPreflightClient {
    return {
      readContract: jest.fn().mockResolvedValue(true),
      getBalance: jest.fn().mockResolvedValue(10_000_000_000_000_000n),
      simulateContract: jest.fn().mockResolvedValue({ request: {} }),
      ...overrides,
    };
  }

  const activeMinter: ActiveEsmsWallet = {
    role: "minter",
    custody: "privy",
    walletId: "wallet-minter-1",
    address: PRIVY_MINTER_ADDR,
    configured: true,
  };

  const sampleParams = {
    to: RECIPIENT,
    amounts: { spirit: "10.0000", essence: "0.0000", matter: "1.5000", substance: "0.0000" },
  };

  it("blocks with missing_minter_role when active minter lacks MINTER_ROLE", async () => {
    const client = makeClient({ readContract: jest.fn().mockResolvedValue(false) });

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => activeMinter,
    });

    expect(res).toMatchObject({ ok: false, code: "missing_minter_role", custody: "privy", minterAddress: PRIVY_MINTER_ADDR });
    expect(client.simulateContract).not.toHaveBeenCalled();
  });

  it("blocks with minter_unfunded when active minter has 0 ETH", async () => {
    const client = makeClient({ getBalance: jest.fn().mockResolvedValue(0n) });

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => activeMinter,
    });

    expect(res).toMatchObject({ ok: false, code: "minter_unfunded", custody: "privy", minterAddress: PRIVY_MINTER_ADDR });
    expect(client.simulateContract).not.toHaveBeenCalled();
  });

  it("blocks with contract_paused when claimMint simulation reverts with EnforcedPause", async () => {
    const revertErr = new ContractFunctionRevertedError({
      abi: [],
      data: "0xd93c0665",
      functionName: "claimMint",
      message: "EnforcedPause",
    });
    Object.defineProperty(revertErr, "data", { value: { errorName: "EnforcedPause", args: [] } });
    const outerErr = new BaseError("Simulation failed", { cause: revertErr });
    const client = makeClient({ simulateContract: jest.fn().mockRejectedValue(outerErr) });

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => activeMinter,
    });

    expect(res).toMatchObject({ ok: false, code: "contract_paused", custody: "privy", minterAddress: PRIVY_MINTER_ADDR });
  });

  it("blocks with rpc_unavailable when role or balance reads fail", async () => {
    const client = makeClient({ getBalance: jest.fn().mockRejectedValue(new Error("rpc timeout")) });

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => activeMinter,
    });

    expect(res).toMatchObject({ ok: false, code: "rpc_unavailable" });
  });

  it("returns ok: true when role, gas, and claimMint simulation all succeed", async () => {
    const client = makeClient();

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => activeMinter,
    });

    expect(res).toEqual({ ok: true, minterAddress: PRIVY_MINTER_ADDR, custody: "privy" });
    expect(client.simulateContract).toHaveBeenCalledTimes(1);
  });

  it("allows 0 ETH private-key minter on base-sepolia when Alchemy EIP-7702 BSO is configured", async () => {
    process.env.NEXT_PUBLIC_ESMS_CHAIN = "base-sepolia";
    process.env.ALCHEMY_API_KEY = "test_rpc_key_not_real";
    process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = "62928432-e213-43f3-a236-bcf7fcb2bcfc";
    const client = makeClient({ getBalance: jest.fn().mockResolvedValue(0n) });
    const pkMinter: ActiveEsmsWallet = {
      role: "minter",
      custody: "private-key",
      walletId: null,
      address: TEST_PK_ADDR,
      configured: true,
    };

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => pkMinter,
    });

    expect(res).toEqual({ ok: true, minterAddress: TEST_PK_ADDR, custody: "private-key" });
    expect(client.simulateContract).toHaveBeenCalledTimes(1);
  });

  it("still blocks 0 ETH private-key minter on base mainnet when ALLOW_MAINNET_ANCHOR_RELAY is unset", async () => {
    process.env.NEXT_PUBLIC_ESMS_CHAIN = "base";
    process.env.ALCHEMY_API_KEY = "test_rpc_key_not_real";
    process.env.ALCHEMY_GAS_POLICY_ID_MAINNET = "mainnet-policy-id";
    const client = makeClient({ getBalance: jest.fn().mockResolvedValue(0n) });
    const pkMinter: ActiveEsmsWallet = {
      role: "minter",
      custody: "private-key",
      walletId: null,
      address: TEST_PK_ADDR,
      configured: true,
    };

    const res = await preflightEsmsClaimMint(sampleParams, {
      client,
      resolveWallet: async () => pkMinter,
    });

    expect(res).toMatchObject({ ok: false, code: "minter_unfunded", custody: "private-key" });
    expect(client.simulateContract).not.toHaveBeenCalled();
  });
});
