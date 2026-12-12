/** @jest-environment node */

jest.mock("server-only", () => ({}));

import { readEsmsClaimed } from "@/lib/esms-chain/contract";

const mockReadContract = jest.fn();
jest.mock("viem", () => ({
  ...jest.requireActual("viem"),
  createPublicClient: () => ({ readContract: (...args: unknown[]) => mockReadContract(...args) }),
}));

const CLAIM_ID = "0x1111111111111111111111111111111111111111111111111111111111111111";

describe("readEsmsClaimed", () => {
  const originalAddress = process.env.ESMS_CONTRACT_ADDRESS;

  beforeEach(() => {
    process.env.ESMS_CONTRACT_ADDRESS = "0x124ECa1bb1E106D3614A22A256f9A412FfeEAd8F";
    mockReadContract.mockReset().mockResolvedValue(true);
  });

  afterAll(() => {
    if (originalAddress === undefined) delete process.env.ESMS_CONTRACT_ADDRESS;
    else process.env.ESMS_CONTRACT_ADDRESS = originalAddress;
  });

  it("reads the chain head when no block is given", async () => {
    await expect(readEsmsClaimed(CLAIM_ID)).resolves.toBe(true);

    expect(mockReadContract).toHaveBeenCalledTimes(1);
    expect(mockReadContract.mock.calls[0]?.[0]).not.toHaveProperty("blockNumber");
  });

  // A node that lags behind the receipt's block would answer `false` for a claim a
  // lower-nonce transaction already minted. Pinning the read to the block that
  // reverted makes that node fail the read instead, and a failed read keeps the
  // claim open.
  it("reads the state as of the given block", async () => {
    await readEsmsClaimed(CLAIM_ID, 4242n);

    expect(mockReadContract.mock.calls[0]?.[0]).toMatchObject({
      functionName: "claimed",
      args: [CLAIM_ID],
      blockNumber: 4242n,
    });
  });

  it("passes a read failure on, so the caller can keep the claim open", async () => {
    mockReadContract.mockRejectedValue(new Error("header not found"));

    await expect(readEsmsClaimed(CLAIM_ID, 4242n)).rejects.toThrow("header not found");
  });
});
