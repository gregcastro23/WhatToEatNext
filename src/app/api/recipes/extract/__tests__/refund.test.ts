/**
 * @jest-environment node
 *
 * POST /api/recipes/extract — the Essence debit is returned unless the recipes are
 * delivered, and the answer says "refunded" only when the credit was confirmed.
 *
 * `creditTokens` answers null on a database error and does not throw, so a refund
 * that is not checked is a refund that may not have happened.
 */
import { NextRequest } from "next/server";

const mockGetUser = jest.fn();
const mockDebit = jest.fn();
const mockCredit = jest.fn();
const mockGetBalances = jest.fn();
const mockExtractFromText = jest.fn();
const mockExtractFromImages = jest.fn();
const mockAlchemize = jest.fn();
const mockLogError = jest.fn();

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (...args: unknown[]) => mockGetUser(...args),
}));
jest.mock("@/lib/economy/livePricing", () => ({
  getPersonalizedPricingContext: jest.fn(async () => ({ personalized: false, multiplier: 1 })),
  applyPersonalizedPricing: (base: { essence: number }) => ({ ...base }),
}));
jest.mock("@/lib/logger", () => ({
  _logger: { error: (...args: unknown[]) => mockLogError(...args), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));
jest.mock("@/lib/recipes/alchemizeExtractedRecipe", () => ({
  alchemizeExtractedRecipe: (...args: unknown[]) => mockAlchemize(...args),
}));
jest.mock("@/lib/recipes/extractRecipe", () => ({
  extractRecipesFromText: (...args: unknown[]) => mockExtractFromText(...args),
  extractRecipesFromImages: (...args: unknown[]) => mockExtractFromImages(...args),
}));
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    debitTokens: (...args: unknown[]) => mockDebit(...args),
    creditTokens: (...args: unknown[]) => mockCredit(...args),
    getBalances: (...args: unknown[]) => mockGetBalances(...args),
  },
}));

import { EXTRACTION_DEADLINE_MS } from "../paidIngestion";
import { maxDuration, POST } from "../route";

const BALANCES = { spirit: 1, essence: 7, matter: 1, substance: 1 };
const ZERO = { spirit: 0, essence: 0, matter: 0, substance: 0 };

/** The idempotency key a recorded credit call was made under. */
function refundKeyOf(call: unknown[] | undefined): unknown {
  const options = call?.[4];
  return typeof options === "object" && options !== null && "idempotencyKey" in options ? options.idempotencyKey : undefined;
}

function post(): NextRequest {
  return new NextRequest("http://localhost:3000/api/recipes/extract", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: "Boil water. Add pasta." }),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({ id: "user-1", profile: {} });
  mockDebit.mockResolvedValue(BALANCES);
  mockCredit.mockResolvedValue(BALANCES);
  mockGetBalances.mockResolvedValue(BALANCES);
  mockExtractFromText.mockResolvedValue([{ title: "Pasta" }]);
  mockAlchemize.mockImplementation((recipe: unknown) => recipe);
});

describe("when extraction fails after the debit", () => {
  beforeEach(() => mockExtractFromText.mockRejectedValue(new Error("model overloaded")));

  it("refunds once under the extraction's refund key and says so", async () => {
    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body).toMatchObject({
      success: false,
      refunded: true,
      netRefund: 3,
      refundAmounts: { spirit: 0, essence: 3, matter: 0, substance: 0 },
    });
    expect(body.error).toMatch(/refunded/);
    expect(mockCredit).toHaveBeenCalledTimes(1);
    expect(mockCredit).toHaveBeenCalledWith(
      "user-1",
      "Essence",
      3,
      "recipe_ingestion",
      expect.objectContaining({ idempotencyKey: expect.stringMatching(/^recipe_extract_refund:/) }),
    );
  });

  it("does not say refunded when the credit did not land, and says what it owes", async () => {
    mockCredit.mockResolvedValue(null);

    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body).toMatchObject({ success: false, refunded: false, netRefund: 0, refundAmounts: ZERO });
    expect(body.error).not.toMatch(/was refunded/);
    expect(body.error).toMatch(/couldn't confirm/);
    expect(body.refundReference).toEqual({
      sourceId: expect.any(String),
      idempotencyKey: expect.stringMatching(/^recipe_extract_refund:/),
    });
    expect(mockLogError).toHaveBeenCalledWith(
      expect.stringContaining("refund not confirmed"),
      expect.objectContaining({ userId: "user-1", owed: 3 }),
    );
  });

  it("does not say refunded when the credit throws", async () => {
    mockCredit.mockRejectedValue(new Error("pool exhausted"));

    const body = await (await POST(post())).json();

    expect(body).toMatchObject({ refunded: false, netRefund: 0 });
  });
});

describe("when extraction runs past its deadline", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockExtractFromText.mockReturnValue(new Promise(() => undefined));
  });
  afterEach(() => jest.useRealTimers());

  // The platform kills the route at `maxDuration`: an extraction that outlasts the deadline must
  // still leave time to refund and answer, or the Essence is lost with no refund.
  it("leaves time to refund before the route can be killed", () => {
    expect(EXTRACTION_DEADLINE_MS).toBeLessThan(maxDuration * 1000);
  });

  it("gives up at the deadline, refunds, and says so", async () => {
    const answered = POST(post());
    await jest.advanceTimersByTimeAsync(EXTRACTION_DEADLINE_MS + 1);

    const res = await answered;
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body).toMatchObject({ success: false, refunded: true, netRefund: 3 });
    expect(mockCredit).toHaveBeenCalledTimes(1);
  });

  it("does not give up before the deadline", async () => {
    const answered = POST(post());
    await jest.advanceTimersByTimeAsync(EXTRACTION_DEADLINE_MS - 1_000);

    expect(mockCredit).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(2_000);
    await answered;
  });
});

describe("when no recipe is found", () => {
  beforeEach(() => mockExtractFromText.mockResolvedValue([]));

  it("refunds and says so", async () => {
    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ success: true, recipes: [], refunded: true, netRefund: 3 });
    expect(body.message).toMatch(/refunded/);
  });

  it("does not say refunded when the credit did not land", async () => {
    mockCredit.mockResolvedValue(null);

    const body = await (await POST(post())).json();

    expect(body).toMatchObject({ success: true, recipes: [], refunded: false, netRefund: 0, refundAmounts: ZERO });
    expect(body.message).not.toMatch(/was refunded/);
    expect(body.message).toMatch(/couldn't confirm/);
  });
});

describe("when something throws after a successful extraction", () => {
  it("refunds when alchemizing the recipe throws", async () => {
    mockAlchemize.mockImplementation(() => {
      throw new Error("bad element table");
    });

    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body).toMatchObject({ success: false, refunded: true, netRefund: 3 });
    expect(mockCredit).toHaveBeenCalledTimes(1);
  });

  it("refunds when the balance cannot be read", async () => {
    mockGetBalances.mockRejectedValue(new Error("read failed"));

    const res = await POST(post());

    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ success: false, refunded: true });
    expect(mockCredit).toHaveBeenCalledTimes(1);
  });

  it("refunds when the balance cannot be read after an empty result already refunded", async () => {
    mockExtractFromText.mockResolvedValue([]);
    mockGetBalances.mockRejectedValue(new Error("read failed"));

    const res = await POST(post());

    // The first refund committed; the second call under the same key replays and still confirms.
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ success: false, refunded: true });
    expect(mockCredit).toHaveBeenCalledTimes(2);
    expect(refundKeyOf(mockCredit.mock.calls[0])).toBeDefined();
    expect(refundKeyOf(mockCredit.mock.calls[0])).toBe(refundKeyOf(mockCredit.mock.calls[1]));
  });

  it("does not say refunded when that refund did not land either", async () => {
    mockAlchemize.mockImplementation(() => {
      throw new Error("bad element table");
    });
    mockCredit.mockResolvedValue(null);

    const body = await (await POST(post())).json();

    expect(body).toMatchObject({ success: false, refunded: false, netRefund: 0 });
    expect(body.error).not.toMatch(/was refunded/);
  });
});

describe("when the recipes are delivered", () => {
  it("keeps the debit and reports no refund", async () => {
    const res = await POST(post());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ success: true, recipes: [{ title: "Pasta" }], balances: BALANCES });
    expect(body.refunded).toBeUndefined();
    expect(mockCredit).not.toHaveBeenCalled();
  });
});
