/**
 * @jest-environment node
 *
 * A user charged ESMS must not be left without a recipe.
 *
 * `/api/generate-cosmic-recipe` debits 15-48 ESMS *before* calling Planetary
 * Agents, and every exit after that debit returned without refunding it. The
 * 45s upstream deadline added in `7d737443` did not create the hole, but it
 * converted a class of silent 60s platform kills into a fast, frequent 504 that
 * lands squarely in it.
 *
 * `[MEASURED 2026-08-19]` PA answers this endpoint in 12-34s by its own HTTP
 * log, so the deadline is genuinely reachable in production.
 *
 * What these cases pin, in order of how easy each is to get wrong:
 *
 *  1. A failed generation refunds the exact basket that was debited.
 *  2. A SUCCESSFUL generation refunds nothing — without this, "always refund"
 *     would pass case 1 and hand out free recipes.
 *  3. The refund is keyed on the debit's `transactionGroupId`, so a retry
 *     cannot double-credit. The ledger enforces this via a UNIQUE
 *     `idempotency_key`; the key SHAPE is ours to get right, and keying it on
 *     user+date instead would be silently wrong.
 *  4. A user who was never charged (first free generation of the day) is never
 *     credited. This is the phantom-credit direction, which is worse than the
 *     bug being fixed.
 */

const purchaseShopItem = jest.fn();
const creditMultipleTokensDetailed = jest.fn();
const getShopItem = jest.fn();
const getEntries = jest.fn();

import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { VALID_RECIPE } from "./helpers/validCosmicRecipe";

jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    purchaseShopItem: (...a: unknown[]) => purchaseShopItem(...a),
    creditMultipleTokensDetailed: (...a: unknown[]) =>
      creditMultipleTokensDetailed(...a),
    getShopItem: (...a: unknown[]) => getShopItem(...a),
  },
}));

// Auth'd, non-demo user — the only mode that debits.
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: async () => ({ mode: "auth", userId: "user-1" }),
}));

// `recipes_generated = 1` => not the first free generation => the debit runs.
jest.mock("@/lib/database", () => ({
  executeQuery: async () => ({ rows: [{ recipes_generated: 1 }] }),
  withTransaction: async (work: (client: object) => Promise<unknown>) => work({}),
}));

jest.mock("@/lib/economy/livePricing", () => ({
  getPersonalizedPricingContext: async () => ({
    personalized: true,
    multiplier: 1,
  }),
  applyPersonalizedPricing: () => ({
    spirit: 7.5,
    essence: 7.5,
    matter: 7.5,
    substance: 7.5,
  }),
}));

jest.mock("@/services/questEventReporter", () => ({
  reportQuestEventBestEffort: async () => undefined,
}));

jest.mock("@/services/FoodDiaryService", () => ({
  foodDiaryService: { getEntries: (...args: unknown[]) => getEntries(...args) },
}));

const DEBIT_GROUP = "grp-abc-123";

function bodyRequest(): NextRequest {
  return new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "something nourishing" }),
  });
}

async function callRoute(): Promise<Response> {
  const mod = await import("@/app/api/generate-cosmic-recipe/route");
  // Call the wrapped POST the way Next.js would.
  return await mod.POST(bodyRequest());
}

describe("cosmic recipe ESMS settlement", () => {
  beforeEach(async () => {
    jest.resetModules();
    const { resetRecipePipelineTelemetry } = await import(
      "@/lib/cooking/recipePipelineTelemetry"
    );
    resetRecipePipelineTelemetry();
    purchaseShopItem.mockReset();
    creditMultipleTokensDetailed.mockReset();
    getShopItem.mockReset();
    getEntries.mockReset().mockResolvedValue([]);
    jest.spyOn(console, "error").mockImplementation(() => {});

    getShopItem.mockResolvedValue({ isActive: true });
    purchaseShopItem.mockResolvedValue({
      success: true,
      transactionGroupId: DEBIT_GROUP,
    });
    creditMultipleTokensDetailed.mockResolvedValue({ status: "credited", written: 4, requested: 4, balances: null });
  });

  afterEach(() => jest.restoreAllMocks());

  it("refunds the exact debited basket when the upstream generation fails", async () => {
    installFetchMock(
      jest
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: "upstream boom" }), { status: 502 }),
        ),
    );

    await callRoute();

    // THE defect: this was never called on any failing exit.
    expect(creditMultipleTokensDetailed).toHaveBeenCalledTimes(1);

    const [userId, credits, sourceType] =
      creditMultipleTokensDetailed.mock.calls[0];
    expect(userId).toBe("user-1");
    expect(sourceType).toBe("cosmic_recipe_refund");
    // Exact basket, not an approximation — debit and credit must net to zero.
    expect(credits).toEqual([
      { tokenType: "Spirit", amount: 7.5 },
      { tokenType: "Essence", amount: 7.5 },
      { tokenType: "Matter", amount: 7.5 },
      { tokenType: "Substance", amount: 7.5 },
    ]);
  });

  it("keys the refund on the debit's transaction group so a retry cannot double-credit", async () => {
    installFetchMock(
      jest.fn().mockResolvedValue(new Response("{}", { status: 502 })),
    );

    await callRoute();

    const opts = creditMultipleTokensDetailed.mock.calls[0][3];
    // The ledger's UNIQUE idempotency_key does the enforcing; the SHAPE is
    // ours. A user+date key would collide globally across users' refunds.
    expect(opts.idempotencyKey).toBe(`cosmic_recipe_refund:${DEBIT_GROUP}`);
    expect(opts.sourceId).toBe(DEBIT_GROUP);
  });

  it("does NOT refund when the recipe was actually delivered", async () => {
    // Control. Without this, an unconditional refund passes both cases above
    // and every paid generation becomes free.
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify(VALID_RECIPE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const res = await callRoute();

    // Assert the branch FIRST. An earlier draft of this file used a fixture
    // that failed cosmicRecipeSchema, so the route took the 502 schema-drift
    // exit and "no refund" was being asserted on a path that SHOULD refund —
    // a green test proving the opposite of its name.
    expect(res.status).toBe(200);
    expect(creditMultipleTokensDetailed).not.toHaveBeenCalled();
  });

  it("never credits a user who was never charged", async () => {
    // `already_owned` moves no balance and carries no transactionGroupId.
    // Crediting here would invent ESMS out of nothing.
    purchaseShopItem.mockResolvedValue({
      success: false,
      reason: "already_owned",
    });
    installFetchMock(
      jest.fn().mockResolvedValue(new Response("{}", { status: 502 })),
    );

    await callRoute();

    expect(creditMultipleTokensDetailed).not.toHaveBeenCalled();
  });

  it("passes client idempotencyKey / requestId to purchaseShopItem for deduplication", async () => {
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify(VALID_RECIPE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const mod = await import("@/app/api/generate-cosmic-recipe/route");
    const req = new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "client-req-999",
      },
      body: JSON.stringify({ prompt: "something nourishing", requestId: "client-req-999" }),
    });

    const res = await mod.POST(req);
    expect(res.status).toBe(200);

    expect(purchaseShopItem).toHaveBeenCalledWith(
      "user-1",
      "unlock-cosmic-recipe",
      expect.objectContaining({
        // Scoped to the user, with the operation key only as its SHA-256.
        idempotencyKey: `cosmic_recipe_debit_v2:user-1:${createHash("sha256").update("client-req-999").digest("hex")}`,
      }),
    );
  });

  it("returns 409 when debit was already_applied (duplicate request)", async () => {
    purchaseShopItem.mockResolvedValue({
      success: false,
      reason: "already_applied",
    });
    const fetchSpy = installFetchMock(jest.fn());

    const mod = await import("@/app/api/generate-cosmic-recipe/route");
    const req = new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "client-req-dup",
      },
      body: JSON.stringify({ prompt: "something nourishing" }),
    });

    const res = await mod.POST(req);
    expect(res.status).toBe(409);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("reports refundStatus: confirmed, refunded: true, and exact net amounts in response when credit succeeds", async () => {
    creditMultipleTokensDetailed.mockResolvedValue({
      status: "credited",
      balances: null,
      written: 4,
      requested: 4,
    });
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "upstream boom" }), { status: 502 }),
      ),
    );

    const res = await callRoute();
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.refunded).toBe(true);
    expect(body.refundStatus).toBe("confirmed");
    expect(body.refundAmounts).toEqual({
      spirit: 7.5,
      essence: 7.5,
      matter: 7.5,
      substance: 7.5,
    });

    const { getRecipePipelineTelemetryStats } = await import(
      "@/lib/cooking/recipePipelineTelemetry"
    );
    const stats = getRecipePipelineTelemetryStats();
    expect(stats.refunds).toBe(1);
    expect(stats.finalFailures).toBe(1);
  });

  it("reports refundStatus: failed and refunded: false when credit transaction fails", async () => {
    creditMultipleTokensDetailed.mockResolvedValue({
      status: "failed",
      code: "40001",
      constraint: null,
      message: "serialization failure",
    });
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "upstream timeout" }), { status: 504 }),
      ),
    );

    const res = await callRoute();
    expect(res.status).toBe(504);
    const body = await res.json();
    expect(body.refunded).toBe(false);
    expect(body.refundStatus).toBe("failed");
    expect(body.refundAmounts).toEqual({
      spirit: 7.5,
      essence: 7.5,
      matter: 7.5,
      substance: 7.5,
    });

    const { getRecipePipelineTelemetryStats } = await import(
      "@/lib/cooking/recipePipelineTelemetry"
    );
    const stats = getRecipePipelineTelemetryStats();
    expect(stats.refunds).toBe(0);
    expect(stats.finalFailures).toBe(1);
  });

  it("reports refundStatus: failed and refunded: false when credit operation throws an error", async () => {
    creditMultipleTokensDetailed.mockRejectedValue(
      new Error("Database pool connection timeout"),
    );
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "upstream 502" }), { status: 502 }),
      ),
    );

    const res = await callRoute();
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.refunded).toBe(false);
    expect(body.refundStatus).toBe("failed");
    expect(body.refundAmounts).toEqual({
      spirit: 7.5,
      essence: 7.5,
      matter: 7.5,
      substance: 7.5,
    });

    const { getRecipePipelineTelemetryStats } = await import(
      "@/lib/cooking/recipePipelineTelemetry"
    );
    const stats = getRecipePipelineTelemetryStats();
    expect(stats.refunds).toBe(0);
    expect(stats.finalFailures).toBe(1);
  });

  it("reports refundStatus: confirmed and refunded: true on idempotent replay credit outcome", async () => {
    creditMultipleTokensDetailed.mockResolvedValue({
      status: "replayed",
      balances: null,
    });
    installFetchMock(
      jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "upstream fail" }), { status: 502 }),
      ),
    );

    const res = await callRoute();
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.refunded).toBe(true);
    expect(body.refundStatus).toBe("confirmed");

    const { getRecipePipelineTelemetryStats } = await import(
      "@/lib/cooking/recipePipelineTelemetry"
    );
    const stats = getRecipePipelineTelemetryStats();
    expect(stats.refunds).toBe(1);
  });

  it("returns the actual refund receipt and telemetry for an unexpected post-debit failure", async () => {
    getEntries.mockRejectedValue(new Error("Diary database unavailable"));
    const res = await callRoute();
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({
      refunded: true,
      refundStatus: "confirmed",
      refundReference: {
        debitTransactionGroupId: DEBIT_GROUP,
        idempotencyKey: `cosmic_recipe_refund:${DEBIT_GROUP}`,
      },
    });
    expect(creditMultipleTokensDetailed).toHaveBeenCalledTimes(1);
    const { getRecipePipelineTelemetryStats } = await import("@/lib/cooking/recipePipelineTelemetry");
    expect(getRecipePipelineTelemetryStats()).toMatchObject({ refunds: 1, finalFailures: 1 });
  });

  it("does not certify a partial credit as a completed refund", async () => {
    creditMultipleTokensDetailed.mockResolvedValue({ status: "credited", written: 2, requested: 4, balances: null });
    installFetchMock(jest.fn().mockResolvedValue(new Response("{}", { status: 502 })));
    const res = await callRoute();
    expect(await res.json()).toMatchObject({ refunded: false, refundStatus: "pending" });
    const { getRecipePipelineTelemetryStats } = await import("@/lib/cooking/recipePipelineTelemetry");
    expect(getRecipePipelineTelemetryStats().refunds).toBe(0);
  });
});
