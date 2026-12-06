/**
 * @jest-environment node
 *
 * How onboarding turns the generator's answer into a recipe or a status: one
 * generation at a time, inside the route's deadline, never charging, and a
 * direct fallback only after the generator itself has failed.
 */
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeCallOptions } from "@/lib/cooking/recipeCallOptions";
import { onboardingOperationKey, onboardingRecipe, type OnboardingRecipeInput } from "../ignite/igniteRecipe";
import type { NextRequest } from "next/server";

const mockGenerate = jest.fn<Promise<Response>, [NextRequest]>();
jest.mock("@/app/api/generate-cosmic-recipe/route", () => ({
  POST: (request: NextRequest) => mockGenerate(request),
}));

const order: string[] = [];
const CLAIMED = { outcome: "claimed", operation: { userId: "user-1", operationKey: "k" } };
const mockClaim = jest.fn();
const mockComplete = jest.fn();
const mockRelease = jest.fn(async () => undefined);
jest.mock("@/lib/cooking/cosmicGenerationOperations", () => ({
  ...jest.requireActual("@/lib/cooking/cosmicGenerationOperations"),
  claimCosmicGenerationOperation: (...args: unknown[]) => mockClaim(...args),
  completeCosmicGenerationOperation: () => mockComplete(),
  releaseCosmicClaim: () => mockRelease(),
}));
/** Today's free recipe as the ledger reports it. */
const mockDay: { count: number; heldBy: string | null } = { count: 0, heldBy: null };
jest.mock("@/lib/database", () => ({
  executeQuery: async (sql: string, params: unknown[] = []) => {
    if (sql.includes("free_reserved_until") && sql.includes("INSERT")) {
      order.push("reserve");
      const holder = mockDay.heldBy ?? params[1];
      return { rows: [{ day: "2026-11-28", recipes_generated: mockDay.count, free_reserved_by: holder }] };
    }
    order.push(sql.trimStart().startsWith("UPDATE") ? "release" : "count");
    return { rows: [] };
  },
}));
jest.mock("@/lib/serviceUrls", () => ({ getServiceUrl: () => "https://api.agents.example" }));
// Saving the recipe to the cookbook has its own tests (onboardingCookbook.test.ts).
jest.mock("@/lib/recipes/onboardingCookbook", () => ({ saveOnboardingRecipe: async () => undefined }));

const mockAfter = jest.fn();
jest.mock("@/lib/hooks/runAfterResponse", () => ({
  runAfterResponse: (...args: unknown[]) => mockAfter(...args),
}));

const NOW = Date.parse("2026-11-28T15:00:00.000Z");

function input(timeLeftMs = 50_000): OnboardingRecipeInput {
  return {
    request: new Request("https://alchm.kitchen/api/agent-forge/ignite", {
      method: "POST",
      headers: { cookie: "session=abc", "x-synthetic-probe": "true" },
    }),
    userId: "user-1",
    birthData: { dateTime: "1990-05-15T10:30:00.000Z", latitude: 40.7, longitude: -74 },
    deadline: Date.now() + timeLeftMs,
  };
}

function answer(status: number, body: Record<string, unknown> = {}): () => Promise<Response> {
  return async () => new Response(JSON.stringify(body), { status });
}

/** What the direct fallback gets from the agents service. */
function fallbackAnswers(body: unknown, status = 200): jest.Mock {
  return installFetchMock(
    jest.fn(async () => {
      order.push("fetch");
      return new Response(JSON.stringify(body), { status });
    }),
  );
}

async function generatorBody(): Promise<unknown> {
  const [request] = mockGenerate.mock.calls[0] ?? [];
  const body: unknown = await request?.json();
  return body;
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  order.length = 0;
  mockDay.count = 0;
  mockDay.heldBy = null;
  mockClaim.mockImplementation(async () => {
    order.push("claim");
    return CLAIMED;
  });
  mockComplete.mockImplementation(async () => {
    order.push("complete");
    return true;
  });
  for (const level of ["log", "info", "warn"] as const) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("onboardingRecipe: the generator", () => {
  it("runs it once, here, signed in, keyed to the user and day, and never charging", async () => {
    mockGenerate.mockImplementation(answer(200, { success: true, ...VALID_RECIPE }));
    const fetch = fallbackAnswers({});

    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status: "ready", recipe: { id: "cosmic-test" } });

    expect(mockGenerate).toHaveBeenCalledTimes(1);
    const [request] = mockGenerate.mock.calls[0] ?? [];
    expect(request?.nextUrl.pathname).toBe("/api/generate-cosmic-recipe");
    expect(request?.headers.get("cookie")).toBe("session=abc");
    expect(request?.headers.get("x-synthetic-probe")).toBeNull();
    await expect(generatorBody()).resolves.toMatchObject({
      idempotencyKey: "onboarding-recipe:user-1:2026-11-28",
    });
    expect(request && recipeCallOptions(request)).toEqual({
      complimentaryOnly: true,
      // 8 s kept back to count, store and answer.
      upstreamBudgetMs: 42_000,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keys a recipe to one user and one day", () => {
    const today = new Date(NOW);
    expect(onboardingOperationKey("user-1", today)).toBe(onboardingOperationKey("user-1", new Date(NOW + 60_000)));
    expect(onboardingOperationKey("user-2", today)).not.toBe(onboardingOperationKey("user-1", today));
    expect(onboardingOperationKey("user-1", new Date(NOW + 86_400_000))).not.toBe(
      onboardingOperationKey("user-1", today),
    );
  });

  it("gives the generator only the time that is left", async () => {
    mockGenerate.mockImplementation(answer(200, VALID_RECIPE));
    await onboardingRecipe(input(30_000));
    const [request] = mockGenerate.mock.calls[0] ?? [];
    expect(request && recipeCallOptions(request)?.upstreamBudgetMs).toBe(22_000);
  });

  it("starts a generation only with at least 20 s for the agents", async () => {
    await expect(onboardingRecipe(input(27_999))).resolves.toEqual({ status: "unchecked", recipe: null });
    expect(mockGenerate).not.toHaveBeenCalled();
    mockGenerate.mockImplementation(answer(200, VALID_RECIPE));
    await onboardingRecipe(input(28_000));
    expect(mockGenerate).toHaveBeenCalledTimes(1);
  });

  it("answers by the deadline and lets a slow generation finish afterwards", async () => {
    let finish = (_response: Response): void => undefined;
    mockGenerate.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    );
    const fetch = fallbackAnswers({});
    const result = onboardingRecipe(input(40_000));
    await jest.advanceTimersByTimeAsync(40_000);
    await expect(result).resolves.toEqual({ status: "pending", recipe: null });
    expect(mockAfter).toHaveBeenCalledWith("onboarding recipe", expect.any(Function));

    // The task handed to after() waits for the generation itself.
    const [, task] = mockAfter.mock.calls[0] ?? [];
    let finished = false;
    const waited = Promise.resolve(typeof task === "function" ? task() : undefined).then(() => {
      finished = true;
    });
    await jest.advanceTimersByTimeAsync(1_000);
    expect(finished).toBe(false);
    finish(new Response(JSON.stringify(VALID_RECIPE), { status: 200 }));
    await waited;
    expect(mockGenerate).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["the used complimentary recipe", 402, { error: "complimentary_used" }, "complimentary_used"],
    ["402 (cannot pay)", 402, {}, "unavailable"],
    ["409 (already running)", 409, { error: "operation_in_progress" }, "pending"],
    ["409 (key conflict)", 409, { error: "operation_key_conflict" }, "unavailable"],
    ["429", 429, {}, "unchecked"],
    ["400", 400, {}, "unavailable"],
    ["401", 401, {}, "unavailable"],
    ["504 (agents too slow)", 504, { upstreamStatus: 504 }, "retry"],
    ["a 402 from the agents", 402, { upstreamStatus: 402 }, "retry"],
    ["a 409 from the agents", 409, { upstreamStatus: 409 }, "retry"],
    ["an unavailable ledger", 503, { error: "ledger_unavailable" }, "unchecked"],
  ])("never falls back on %s", async (_label, status, body, expected) => {
    mockGenerate.mockImplementation(answer(status, body));
    const fetch = fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status: expected, recipe: null });
    expect(fetch).not.toHaveBeenCalled();
    expect(order).toEqual([]);
  });
});

describe("onboardingRecipe: the direct fallback", () => {
  const failures: Array<[string, () => Promise<Response>]> = [
    ["a 422 from the agents", answer(422, { upstreamStatus: 422 })],
    ["a 500", answer(500)],
    ["a 502", answer(502)],
    ["a 503", answer(503)],
    [
      "a thrown error",
      async () => {
        throw new Error("boom");
      },
    ],
  ];

  it.each(failures)("runs once after the generator's %s, claimed, stored, then counted", async (_label, fail) => {
    mockGenerate.mockImplementation(async () => {
      const response = fail();
      order.push("generator done");
      return response;
    });
    const fetch = fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status: "ready" });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["generator done", "claim", "reserve", "fetch", "complete", "count", "release"]);
  });

  it.each([
    ["held by another request", 0, "other-request", "pending"],
    ["already used", 1, null, "complimentary_used"],
  ])("generates nothing while today's free recipe is %s", async (_case, count, heldBy, status) => {
    mockGenerate.mockImplementation(answer(500));
    const fetch = fallbackAnswers(VALID_RECIPE);
    mockDay.count = count;
    mockDay.heldBy = heldBy;

    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status, recipe: null });
    expect(fetch).not.toHaveBeenCalled();
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("waits when the generator says the free recipe is being made", async () => {
    mockGenerate.mockImplementation(answer(409, { error: "free_recipe_in_progress" }));
    const fetch = fallbackAnswers(VALID_RECIPE);

    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status: "pending" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not count or show a recipe that fails the checks", async () => {
    mockGenerate.mockImplementation(answer(502));
    fallbackAnswers({ title: "Not a recipe" });
    await expect(onboardingRecipe(input())).resolves.toEqual({ status: "retry", recipe: null });
    expect(mockRelease).toHaveBeenCalledTimes(1);
    expect(order).not.toContain("count");
  });

  it("does not count a recipe that could not be stored", async () => {
    mockGenerate.mockImplementation(answer(502));
    mockComplete.mockResolvedValue(false);
    fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input())).resolves.toMatchObject({ status: "ready" });
    expect(order).not.toContain("count");
  });

  it("generates nothing without the ledger", async () => {
    mockGenerate.mockImplementation(answer(502));
    mockClaim.mockRejectedValue(new Error("query timeout"));
    const fetch = fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input())).resolves.toEqual({ status: "unchecked", recipe: null });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("times its request from after the claim, leaving time to store it", async () => {
    mockGenerate.mockImplementation(answer(502));
    mockClaim.mockImplementation(async () => {
      await jest.advanceTimersByTimeAsync(8_000);
      return CLAIMED;
    });
    const timeouts = jest.spyOn(AbortSignal, "timeout");
    fallbackAnswers(VALID_RECIPE);
    await onboardingRecipe(input(50_000));
    // 50 s, less 8 s claiming, less 3 s kept to store and count.
    expect(timeouts).toHaveBeenLastCalledWith(39_000);
  });

  it.each([
    ["another request holds the key", { outcome: "in_progress", operation: {} }, "pending", null],
    ["today's recipe is stored", { outcome: "replayed", operation: { responsePayload: VALID_RECIPE } }, "ready", VALID_RECIPE],
  ])("does not generate again when %s", async (_label, claim, status, recipe) => {
    mockGenerate.mockImplementation(answer(502));
    mockClaim.mockResolvedValue(claim);
    const fetch = fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input())).resolves.toEqual({ status, recipe });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is not started without time for it", async () => {
    mockGenerate.mockImplementation(async () => {
      // Leaves 24.999 s: less than the 25 s the fallback needs.
      await jest.advanceTimersByTimeAsync(25_001);
      return new Response("{}", { status: 502 });
    });
    const fetch = fallbackAnswers(VALID_RECIPE);
    await expect(onboardingRecipe(input(50_000))).resolves.toEqual({ status: "retry", recipe: null });
    expect(fetch).not.toHaveBeenCalled();
  });
});
