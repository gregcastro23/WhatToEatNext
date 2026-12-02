/**
 * @jest-environment node
 *
 * POST /api/economy/swap — when the credit fails the debit is returned, and the
 * answer says the coins were returned only when that refund was confirmed.
 */
import { NextRequest } from "next/server";

const mockGetUserId = jest.fn();
const mockDebit = jest.fn();
const mockCredit = jest.fn();
const mockLogError = jest.fn();

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: (...args: unknown[]) => mockGetUserId(...args),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/observability/withObservability", () => ({
  withObservability: (_options: unknown, handler: unknown) => handler,
}));
jest.mock("@/lib/rateLimit", () => ({ rateLimit: jest.fn(async () => ({ allowed: true })) }));
jest.mock("@/lib/economy/swapRates", () => ({
  tryGetCurrentSwapRates: () => ({
    rulingHourPlanet: "Sun",
    rulingDayPlanet: "Moon",
    basis: "test",
    spread: 0,
    prices: { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 },
    priceBucketStartUtc: "2026-01-01T00:00:00.000Z",
  }),
  findRate: () => ({ rate: 1 }),
}));
jest.mock("@/lib/economy/swappingBridge", () => ({
  quoteSourceAmount: (_prices: unknown, _from: string, _to: string, amount: number) => amount,
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    debitTokens: (...args: unknown[]) => mockDebit(...args),
    creditTokens: (...args: unknown[]) => mockCredit(...args),
  },
}));

import { POST } from "../route";

const BALANCES = { spirit: 1, essence: 7, matter: 1, substance: 1 };

function post(): NextRequest {
  return new NextRequest("http://localhost:3000/api/economy/swap", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ fromToken: "Spirit", toToken: "Essence", amount: 2 }),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUserId.mockResolvedValue("user-1");
  mockDebit.mockResolvedValue(BALANCES);
});

describe("when the swap's credit fails", () => {
  it("returns the debit and says the coins were returned", async () => {
    mockCredit.mockResolvedValueOnce(null).mockResolvedValueOnce(BALANCES);

    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toMatchObject({ success: false, refunded: true });
    expect(body.message).toMatch(/returned/);
    expect(mockCredit).toHaveBeenCalledTimes(2);
    expect(mockCredit).toHaveBeenLastCalledWith(
      "user-1",
      "Spirit",
      2,
      "transmutation",
      expect.objectContaining({ idempotencyKey: expect.stringMatching(/^swap_refund:/) }),
    );
  });

  it("does not say the coins were returned when the refund fails too", async () => {
    mockCredit.mockResolvedValue(null);

    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toMatchObject({ success: false, refunded: false });
    expect(body.message).not.toContain("— your coins were returned");
    expect(body.message).toMatch(/couldn't confirm/);
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("manual reconcile"),
      expect.objectContaining({ userId: "user-1", costAmount: 2 }),
    );
  });
});

describe("when the swap completes", () => {
  it("reports it and refunds nothing", async () => {
    mockCredit.mockResolvedValue(BALANCES);

    const res = await POST(post());

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true });
    expect(mockCredit).toHaveBeenCalledTimes(1);
  });
});

describe("when the payer cannot cover the swap", () => {
  it("answers 402 and credits nothing", async () => {
    mockDebit.mockResolvedValue(null);

    const res = await POST(post());

    expect(res.status).toBe(402);
    expect(mockCredit).not.toHaveBeenCalled();
  });
});
