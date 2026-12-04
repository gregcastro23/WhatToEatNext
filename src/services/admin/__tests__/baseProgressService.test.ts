/**
 * @jest-environment node
 *
 * Verifies getBaseProgress reports active Privy server wallets, on-chain
 * MINTER_ROLE / BURNER_ROLE status, and recent claim error messages.
 */

const mockExecuteQuery = jest.fn();
const mockResolveActiveEsmsWallet = jest.fn();
const mockReadEsmsHasRole = jest.fn();
const mockGetBlockNumber = jest.fn();
const mockGetBalance = jest.fn();
const mockProbeEsmsContract = jest.fn();

jest.mock("@/lib/database/connection", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));

jest.mock("@/lib/esms-chain/contract", () => ({
  esmsChain: () => ({
    id: 84532,
    name: "Base Sepolia",
    blockExplorers: { default: { url: "https://sepolia.basescan.org" } },
  }),
  esmsPublicClient: () => ({
    getBlockNumber: (...args: unknown[]) => mockGetBlockNumber(...args),
    getBalance: (...args: unknown[]) => mockGetBalance(...args),
    readContract: jest.fn(),
  }),
  probeEsmsContract: (...args: unknown[]) => mockProbeEsmsContract(...args),
}));

jest.mock("@/lib/esms-chain/operatorWallet", () => ({
  ESMS_MINTER_ROLE: "0x9f2df0fed2c77648de5860a4cc508cd0818c85b8b8a1ab4ceeef8d981c8956a6",
  ESMS_BURNER_ROLE: "0x3c11d16cbaffd01df69ce1c404f6340ee057498f5f00246190ea54220576a848",
  parsePrivateKey: () => null,
  resolveActiveEsmsWallet: (...args: unknown[]) => mockResolveActiveEsmsWallet(...args),
  readEsmsHasRole: (...args: unknown[]) => mockReadEsmsHasRole(...args),
}));

jest.mock("@/lib/recipe-nft/contract", () => ({
  recipeRegistryAddress: () => null,
  recipeNftEnabled: () => false,
}));

import { clearAll } from "@/lib/cache/memoryCache";
import { getBaseProgress } from "@/services/admin/baseProgressService";

describe("baseProgressService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearAll();
  });

  it("reports active Privy custody, missing MINTER_ROLE, and recent claim error details", async () => {
    mockProbeEsmsContract.mockResolvedValue({
      status: "ready",
      address: "0x124ECa1bb1E106D3614A22A256f9A412FfeEAd8F",
      expectedChainId: 84532,
      rpcChainId: 84532,
      message: "ESMS redeemedOrders is readable",
    });
    mockGetBlockNumber.mockResolvedValue(35_000_000n);
    mockGetBalance.mockResolvedValue(0n);
    mockResolveActiveEsmsWallet.mockImplementation(async (role: "minter" | "redeemer") =>
      role === "minter"
        ? {
            role: "minter",
            custody: "privy",
            walletId: "drfi05nicad7ptreglx36dr4",
            address: "0xb1d943aEb761b2833f410B22064a67B8AAec7968",
            configured: true,
          }
        : {
            role: "redeemer",
            custody: "privy",
            walletId: "mnxmg1c8l19dhfhqol1ycpwb",
            address: "0xEE6A66169fB4fdE7203E91d743795394c0E83D91",
            configured: true,
          },
    );
    mockReadEsmsHasRole.mockResolvedValue(false);
    mockExecuteQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("GROUP BY status") && sql.includes("esms_onchain_claims")) {
        return { rows: [{ status: "pending", n: 1 }] };
      }
      if (sql.includes("oldest_pending_hours")) {
        return { rows: [{ last30d: 1, oldest_pending_hours: 11.7, spirit: "0", essence: "0", matter: "0", substance: "0" }] };
      }
      if (sql.includes("ORDER BY created_at DESC")) {
        return {
          rows: [
            {
              id: "5ad5da7c-d9a7-44ca-b244-8cf3f4df5eae",
              created_at: new Date("2026-12-04T02:04:25.123Z"),
              updated_at: new Date("2026-12-04T13:45:48.480Z"),
              status: "pending",
              tx_hash: null,
              target_chain: "eip155:84532",
              error: "reconcile: Execution reverted for an unknown reason.",
            },
          ],
        };
      }
      return { rows: [] };
    });

    const progress = await getBaseProgress();

    expect(progress.wallets[0]).toMatchObject({
      role: "minter",
      custody: "privy",
      address: "0xb1d943aEb761b2833f410B22064a67B8AAec7968",
      eth: 0,
      low: true,
      hasContractRole: false,
      configured: true,
    });
    expect(progress.claims.recent[0]).toMatchObject({
      id: "5ad5da7c-d9a7-44ca-b244-8cf3f4df5eae",
      status: "pending",
      error: "reconcile: Execution reverted for an unknown reason.",
    });
  });
});
