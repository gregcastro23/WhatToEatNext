/**
 * @jest-environment node
 *
 * Tests `launchReadinessService` Base RPC endpoint detection across explicit
 * RPC URLs (`BASE_RPC_URL` / `BASE_SEPOLIA_RPC_URL`) and the shared Alchemy
 * App RPC key (`ALCHEMY_API_KEY`).
 */

const mockExecuteQuery = jest.fn();

jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));

import { getLaunchReadiness } from "@/services/launchReadinessService";

const ENV_KEYS = [
  "BASE_RPC_URL",
  "BASE_SEPOLIA_RPC_URL",
  "ALCHEMY_API_KEY",
] as const;

describe("launchReadinessService Base RPC endpoint check", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    jest.clearAllMocks();
    mockExecuteQuery.mockResolvedValue({
      rows: [{ count: "0", oldest_hours: null }],
    });
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  async function readBaseRpcCheck() {
    const report = await getLaunchReadiness();
    const subsystem = report.subsystems.find((s) => s.key === "onchain-esms");
    const rpcCheck = subsystem?.checks.find((c) => c.label === "RPC endpoint");
    return { subsystem, rpcCheck };
  }

  it("passes when ALCHEMY_API_KEY is a bare key and URL overrides are unset", async () => {
    process.env.ALCHEMY_API_KEY = "test_rpc_key_not_real";

    const { rpcCheck } = await readBaseRpcCheck();

    expect(rpcCheck).toEqual({
      label: "RPC endpoint",
      source: "BASE_RPC_URL / BASE_SEPOLIA_RPC_URL / ALCHEMY_API_KEY",
      kind: "config",
      ok: true,
      isPublic: false,
    });
  });

  it("passes when BASE_SEPOLIA_RPC_URL or BASE_RPC_URL is a valid https URL and ALCHEMY_API_KEY is unset", async () => {
    process.env.BASE_SEPOLIA_RPC_URL = "https://base-sepolia.g.alchemy.com/v2/test";
    expect((await readBaseRpcCheck()).rpcCheck?.ok).toBe(true);

    delete process.env.BASE_SEPOLIA_RPC_URL;
    process.env.BASE_RPC_URL = "https://base-mainnet.g.alchemy.com/v2/test";
    expect((await readBaseRpcCheck()).rpcCheck?.ok).toBe(true);
  });

  it("fails when BASE_SEPOLIA_RPC_URL holds a bare key instead of an http(s) URL", async () => {
    process.env.BASE_SEPOLIA_RPC_URL = "alch_bare_key_not_a_url";

    const { rpcCheck } = await readBaseRpcCheck();
    expect(rpcCheck?.ok).toBe(false);
  });

  it("fails when ALCHEMY_API_KEY holds a full URL instead of a bare key", async () => {
    process.env.ALCHEMY_API_KEY = "https://base-sepolia.g.alchemy.com/v2/test";

    const { rpcCheck } = await readBaseRpcCheck();
    expect(rpcCheck?.ok).toBe(false);
  });

  it("fails when all Base RPC env vars are unset or whitespace", async () => {
    process.env.BASE_RPC_URL = "   ";
    process.env.BASE_SEPOLIA_RPC_URL = "";
    process.env.ALCHEMY_API_KEY = "  ";

    const { rpcCheck } = await readBaseRpcCheck();
    expect(rpcCheck?.ok).toBe(false);
  });
});
