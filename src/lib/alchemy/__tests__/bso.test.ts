/**
 * @jest-environment node
 *
 * Tests Alchemy Gas Manager EIP-7702 BSO policy resolution, mainnet safety
 * gates, serverTransportFor vs key-free publicRpcUrlForChain, and error
 * redaction in sendAlchemySponsoredCall.
 */

jest.mock("server-only", () => ({}));

import { base, baseSepolia, mainnet, sepolia } from "viem/chains";
import {
  ARC_TESTNET_CHAIN_ID,
  isAlchemyBsoSupportedChain,
  isMainnetChainId,
  isMainnetRelayAllowed,
  resolveAlchemyBsoConfig,
  resolveAlchemyGasPolicyId,
  sendAlchemySponsoredCall,
  type AlchemyWalletApisModule,
} from "@/lib/alchemy/bso";
import {
  publicRpcUrlForChain,
  resolveAlchemyApiKey,
  serverTransportFor,
} from "@/lib/alchemy/serverRpc";

// Deterministic Hardhat test private key #0 (zero real funds).
const TEST_PK =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const;
const TARGET_CONTRACT = "0x124ECa1bb1E106D3614A22A256f9A412FfeEAd8F" as const;
const CALLDATA = "0x12345678" as const;
const FAKE_API_KEY = "test_alchemy_rpc_key_not_real";
const TESTNET_POLICY = "62928432-e213-43f3-a236-bcf7fcb2bcfc";
const LEGACY_POLICY = "legacy-policy-id";
const MAINNET_POLICY = "mainnet-policy-id";

const ENV_KEYS = [
  "ALCHEMY_API_KEY",
  "ALCHEMY_GAS_POLICY_ID_TESTNET",
  "ALCHEMY_GAS_POLICY_ID",
  "ALCHEMY_GAS_POLICY_ID_MAINNET",
  "ALLOW_MAINNET_ANCHOR_RELAY",
  "ALCHEMY_ARC_BSO_ENABLED",
] as const;

describe("Alchemy EIP-7702 BSO & server RPC helpers", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) delete process.env[key];
      else process.env[key] = savedEnv[key];
    }
  });

  describe("resolveAlchemyGasPolicyId", () => {
    it("reads ALCHEMY_GAS_POLICY_ID_TESTNET first and falls back to ALCHEMY_GAS_POLICY_ID on testnets", () => {
      process.env.ALCHEMY_GAS_POLICY_ID = LEGACY_POLICY;
      expect(resolveAlchemyGasPolicyId(baseSepolia.id)).toBe(LEGACY_POLICY);
      expect(resolveAlchemyGasPolicyId(sepolia.id)).toBe(LEGACY_POLICY);
      expect(resolveAlchemyGasPolicyId(ARC_TESTNET_CHAIN_ID)).toBe(LEGACY_POLICY);

      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;
      expect(resolveAlchemyGasPolicyId(baseSepolia.id)).toBe(TESTNET_POLICY);
      expect(resolveAlchemyGasPolicyId(sepolia.id)).toBe(TESTNET_POLICY);
    });

    it("reads ONLY ALCHEMY_GAS_POLICY_ID_MAINNET on mainnets and never falls back to testnet", () => {
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;
      process.env.ALCHEMY_GAS_POLICY_ID = LEGACY_POLICY;

      expect(isMainnetChainId(base.id)).toBe(true);
      expect(isMainnetChainId(mainnet.id)).toBe(true);
      expect(resolveAlchemyGasPolicyId(base.id)).toBeUndefined();
      expect(resolveAlchemyGasPolicyId(mainnet.id)).toBeUndefined();

      process.env.ALCHEMY_GAS_POLICY_ID_MAINNET = MAINNET_POLICY;
      expect(resolveAlchemyGasPolicyId(base.id)).toBe(MAINNET_POLICY);
      expect(resolveAlchemyGasPolicyId(mainnet.id)).toBe(MAINNET_POLICY);
    });
  });

  describe("resolveAlchemyBsoConfig", () => {
    it("enables Base Sepolia when API key and testnet policy are configured", () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;

      expect(resolveAlchemyBsoConfig(baseSepolia.id)).toEqual({
        enabled: true,
        apiKey: FAKE_API_KEY,
        policyId: TESTNET_POLICY,
      });
    });

    it("rejects URL-shaped values in ALCHEMY_API_KEY", () => {
      process.env.ALCHEMY_API_KEY = `https://base-sepolia.g.alchemy.com/v2/${FAKE_API_KEY}`;
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;

      expect(resolveAlchemyApiKey()).toBeUndefined();
      expect(resolveAlchemyBsoConfig(baseSepolia.id)).toEqual({
        enabled: false,
        reason: "missing_api_key",
      });
    });

    it("blocks mainnets unless ALLOW_MAINNET_ANCHOR_RELAY === 'true' AND adminAuthorized === true", () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      process.env.ALCHEMY_GAS_POLICY_ID_MAINNET = MAINNET_POLICY;

      expect(isMainnetRelayAllowed()).toBe(false);
      expect(resolveAlchemyBsoConfig(base.id)).toEqual({
        enabled: false,
        reason: "mainnet_relay_blocked",
      });

      process.env.ALLOW_MAINNET_ANCHOR_RELAY = "true";
      expect(resolveAlchemyBsoConfig(base.id)).toEqual({
        enabled: false,
        reason: "mainnet_relay_blocked",
      });
      expect(resolveAlchemyBsoConfig(base.id, { adminAuthorized: false })).toEqual({
        enabled: false,
        reason: "mainnet_relay_blocked",
      });

      expect(resolveAlchemyBsoConfig(base.id, { adminAuthorized: true })).toEqual({
        enabled: true,
        apiKey: FAKE_API_KEY,
        policyId: MAINNET_POLICY,
      });
    });

    it("keeps Arc Testnet BSO gated behind ALCHEMY_ARC_BSO_ENABLED === 'true'", () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;

      expect(isAlchemyBsoSupportedChain(ARC_TESTNET_CHAIN_ID)).toBe(false);
      expect(resolveAlchemyBsoConfig(ARC_TESTNET_CHAIN_ID)).toEqual({
        enabled: false,
        reason: "unsupported_chain",
      });

      process.env.ALCHEMY_ARC_BSO_ENABLED = "true";
      expect(isAlchemyBsoSupportedChain(ARC_TESTNET_CHAIN_ID)).toBe(true);
      expect(resolveAlchemyBsoConfig(ARC_TESTNET_CHAIN_ID)).toEqual({
        enabled: true,
        apiKey: FAKE_API_KEY,
        policyId: TESTNET_POLICY,
      });
    });
  });

  describe("serverTransportFor vs publicRpcUrlForChain", () => {
    it("keeps publicRpcUrlForChain key-free even when ALCHEMY_API_KEY is set", () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      const publicUrl = publicRpcUrlForChain(baseSepolia);

      expect(publicUrl).toBeDefined();
      expect(publicUrl).not.toContain(FAKE_API_KEY);
      expect(publicUrl).not.toContain("alchemy.com");
    });

    it("prefers explicit RPC override, uses Alchemy fallback when API key is set, and falls back to public http when unset", () => {
      const noKeyTransport = serverTransportFor(baseSepolia)({ chain: baseSepolia });
      expect(noKeyTransport.config.type).toBe("http");

      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      const alchemyFallbackTransport = serverTransportFor(baseSepolia)({
        chain: baseSepolia,
      });
      expect(alchemyFallbackTransport.config.type).toBe("fallback");

      const explicitTransport = serverTransportFor(
        baseSepolia,
        "https://explicit-override.example/v2/secret",
      )({ chain: baseSepolia });
      expect(explicitTransport.config.type).toBe("http");
    });
  });

  describe("sendAlchemySponsoredCall", () => {
    function makeLoader(overrides?: {
      sendCalls?: jest.Mock;
      waitForCallsStatus?: jest.Mock;
    }) {
      const sendCalls =
        overrides?.sendCalls ?? jest.fn().mockResolvedValue({ id: "0xcall_1" });
      const waitForCallsStatus =
        overrides?.waitForCallsStatus ??
        jest.fn().mockResolvedValue({
          status: "success",
          receipts: [
            {
              transactionHash: `0x${"cd".repeat(32)}`,
              logs: [
                {
                  address: TARGET_CONTRACT,
                  topics: [`0x${"ef".repeat(32)}`],
                  data: "0x1234",
                },
              ],
            },
          ],
        });
      const mockTransportObj = { type: "alchemy-wallet-transport" };
      const alchemyWalletTransport = jest.fn().mockReturnValue(mockTransportObj);
      const createSmartWalletClient = jest.fn().mockReturnValue({
        sendCalls,
        waitForCallsStatus,
      });

      const loader = async (): Promise<AlchemyWalletApisModule<{ type: string }>> => ({
        alchemyWalletTransport,
        createSmartWalletClient,
      });

      return {
        loader,
        alchemyWalletTransport,
        createSmartWalletClient,
        sendCalls,
        waitForCallsStatus,
      };
    }

    it("submits sponsored EIP-7702 call bundle and returns txHash + receiptLogs", async () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;
      const harness = makeLoader();

      const res = await sendAlchemySponsoredCall({
        privateKey: TEST_PK,
        chain: baseSepolia,
        to: TARGET_CONTRACT,
        data: CALLDATA,
        timeoutMs: 30_000,
        loadWalletApis: harness.loader,
      });

      expect(harness.alchemyWalletTransport).toHaveBeenCalledWith({
        apiKey: FAKE_API_KEY,
      });
      expect(harness.createSmartWalletClient).toHaveBeenCalledWith(
        expect.objectContaining({
          chain: baseSepolia,
          paymaster: { policyId: TESTNET_POLICY },
        }),
      );
      expect(harness.sendCalls).toHaveBeenCalledWith({
        calls: [{ to: TARGET_CONTRACT, data: CALLDATA, value: 0n }],
        capabilities: { paymaster: { policyId: TESTNET_POLICY } },
      });
      expect(harness.waitForCallsStatus).toHaveBeenCalledWith({
        id: "0xcall_1",
        timeout: 30_000,
      });
      expect(res).toEqual({
        txHash: `0x${"cd".repeat(32)}`,
        sponsored: true,
        receiptLogs: [
          {
            address: TARGET_CONTRACT,
            topics: [`0x${"ef".repeat(32)}`],
            data: "0x1234",
          },
        ],
      });
    });

    it("throws a non-secret error on failed call bundles or missing txHash", async () => {
      process.env.ALCHEMY_API_KEY = FAKE_API_KEY;
      process.env.ALCHEMY_GAS_POLICY_ID_TESTNET = TESTNET_POLICY;

      const failedHarness = makeLoader({
        waitForCallsStatus: jest.fn().mockResolvedValue({ status: "failure" }),
      });

      await expect(
        sendAlchemySponsoredCall({
          privateKey: TEST_PK,
          chain: baseSepolia,
          to: TARGET_CONTRACT,
          data: CALLDATA,
          loadWalletApis: failedHarness.loader,
        }),
      ).rejects.toThrow("status=failure");

      const noHashHarness = makeLoader({
        waitForCallsStatus: jest
          .fn()
          .mockResolvedValue({ status: "success", receipts: [{}] }),
      });

      await expect(
        sendAlchemySponsoredCall({
          privateKey: TEST_PK,
          chain: baseSepolia,
          to: TARGET_CONTRACT,
          data: CALLDATA,
          loadWalletApis: noHashHarness.loader,
        }),
      ).rejects.toThrow("no transactionHash receipt");
    });

    it("refuses cleanly without leaking credentials when BSO is disabled", async () => {
      await expect(
        sendAlchemySponsoredCall({
          privateKey: TEST_PK,
          chain: baseSepolia,
          to: TARGET_CONTRACT,
          data: CALLDATA,
        }),
      ).rejects.toThrow("missing_api_key");
    });
  });
});
