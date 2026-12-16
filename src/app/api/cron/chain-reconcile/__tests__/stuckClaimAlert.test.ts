/**
 * @jest-environment node
 *
 * GET /api/cron/chain-reconcile with the real claim sweep: a claim whose mint keeps going unconfirmed
 * reaches an operator, named, and fails the run's heartbeat; claims that cannot be listed fail the
 * heartbeat without calling any claim stuck. Only the chain, the database and the cron's other three
 * jobs are stand-ins.
 */
const mockDispatchAlert = jest.fn();
const mockRecordCronRun = jest.fn();
const mockWaitForTransactionReceipt = jest.fn();

jest.mock("@/app/api/cron/_lib/cronAuth", () => ({ isAuthorizedCron: () => true }));
jest.mock("@/lib/database", () => ({
  executeQuery: async (sql: string) => {
    if (sql.includes("amount < 0")) return { rows: [{}] };
    if (sql.includes("FROM users")) return { rows: [{ wallet_address: "0x1111111111111111111111111111111111111111" }] };
    return { rows: [] };
  },
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/esms-chain/contract", () => ({
  esmsCaip2: () => "eip155:84532",
  esmsOnchainConfigured: () => true,
  readEsmsClaimed: async () => false,
  esmsPublicClient: () => ({ waitForTransactionReceipt: (...args: unknown[]) => mockWaitForTransactionReceipt(...args) }),
}));
jest.mock("@/lib/esms-chain/minter", () => ({
  minterConfigured: () => true,
  mintEsmsClaim: async () => "0xresent",
  preflightEsmsClaimMint: async () => ({ ok: true, minterAddress: "0x9999999999999999999999999999999999999999", custody: "privy" }),
}));
jest.mock("@/services/chainReconcileService", () => ({
  settleStaleClaims: (rail: string, limit?: number) => settleStaleClaims(rail, limit),
  healBurnedPurchases: async () => ({ pairsChecked: 0, healed: 0, failures: 0 }),
  checkWalletInvariants: async () => ({ walletsChecked: 5, walletsTotal: 5, violations: [], failures: 0 }),
  backfillPendingNfts: async () => ({ scanned: 0, minted: 0, failures: 0 }),
}));
jest.mock("@/services/alertService", () => ({
  dispatchAlert: (...args: unknown[]) => mockDispatchAlert(...args),
}));
jest.mock("@/services/chainShopAlertService", () => ({ notifyShopAudit: async () => false }));
jest.mock("@/services/cronHeartbeatService", () => ({
  recordCronRun: (...args: unknown[]) => mockRecordCronRun(...args),
}));

import { NextRequest } from "next/server";
import { GET } from "@/app/api/cron/chain-reconcile/route";
import { settleStaleClaims } from "@/services/esmsClaimSettler";
import { esmsOnchainClaimService, type EsmsOnchainClaim } from "@/services/esmsOnchainClaimService";

const claim = (txHash: string | null): EsmsOnchainClaim => ({
  id: "claim-stuck-1",
  userId: "user-9",
  walletAddress: "0x1111111111111111111111111111111111111111",
  claimId: "0xc1a1",
  targetChain: "eip155:84532",
  amounts: { spirit: 1, essence: 0, matter: 0, substance: 0 },
  status: "pending",
  txHash,
  error: null,
  transactionGroupId: null,
  createdAt: "2026-11-24T00:00:00Z",
});

const run = (): Promise<Response> => GET(new NextRequest("http://localhost/api/cron/chain-reconcile"));

describe("a claim whose mint does not confirm", () => {
  let stale: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatchAlert.mockResolvedValue({});
    mockWaitForTransactionReceipt.mockRejectedValue(new Error("timed out"));
    jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
    jest.spyOn(esmsOnchainClaimService, "recordTxHash").mockResolvedValue();
    jest.spyOn(esmsOnchainClaimService, "recordError").mockResolvedValue();
    jest.spyOn(esmsOnchainClaimService, "acquireSendSlot").mockResolvedValue(true);
    stale = jest.spyOn(esmsOnchainClaimService, "listStalePending");
  });
  afterEach(() => jest.restoreAllMocks());

  it("alerts an operator with the claim and both transactions once two in a row went unconfirmed", async () => {
    stale.mockResolvedValue([claim("0xstuck")]);

    const res = await run();

    expect(await res.json()).toMatchObject({ success: true, alertsDispatched: ["chain-claims"] });
    const [alert] = mockDispatchAlert.mock.calls[0] ?? [];
    expect(alert).toMatchObject({ component: "chain-claims", severity: "warn", current: "DEGRADED" });
    expect(alert.message).toEqual(expect.stringMatching(/claim-stuck-1.*0xstuck.*0xresent/));
    expect(mockRecordCronRun).toHaveBeenCalledWith("chain-reconcile", expect.objectContaining({ status: "failure" }));
  });

  it("says nothing about a first one, which the next run confirms", async () => {
    stale.mockResolvedValue([claim(null)]);

    const res = await run();

    expect(await res.json()).toMatchObject({ claims: { retried: 1, failures: 0 }, alertsDispatched: [] });
    expect(mockDispatchAlert).not.toHaveBeenCalled();
    expect(mockRecordCronRun).toHaveBeenCalledWith("chain-reconcile", expect.objectContaining({ status: "success" }));
  });
});

describe("claims that cannot be listed", () => {
  afterEach(() => jest.restoreAllMocks());

  // Two failed runs in a row alert on their own; one is often a passing database timeout.
  it("fail the run, and raise no alert about a stuck claim", async () => {
    jest.clearAllMocks();
    jest.spyOn(esmsOnchainClaimService, "listSentPending").mockResolvedValue([]);
    jest.spyOn(esmsOnchainClaimService, "listStalePending").mockRejectedValue(new Error("connection lost"));

    const res = await run();

    expect(await res.json()).toMatchObject({ success: true, alertsDispatched: [] });
    expect(mockDispatchAlert).not.toHaveBeenCalled();
    expect(mockRecordCronRun).toHaveBeenCalledWith(
      "chain-reconcile",
      expect.objectContaining({ status: "failure", error: "connection lost" }),
    );
  });
});
