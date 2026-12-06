/**
 * @jest-environment node
 *
 * The complimentary recipe reaches the user's cookbook whichever way it was
 * made: the real ignite route, the real generator in its own process, ignite's
 * direct fallback and the real operation ledger. Only the network edges, auth,
 * storage, the economy and the after-response queue are faked.
 */
import { cookbookFake } from "@/__tests__/helpers/cookbookFake";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeLedgerFake } from "@/__tests__/helpers/recipeLedgerFake";
import { maxDuration, POST as ignite } from "@/app/api/agent-forge/ignite/route";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { isJsonRecord } from "@/lib/api/json";

jest.mock("@/lib/auth/auth", () => ({
  auth: async () => ({ user: { id: "onboarding-user", email: "new@example.com" } }),
}));
const mockGate = jest.fn();
jest.mock("@/lib/auth/demoAccess", () => ({ gateDemoOrAuth: () => mockGate() }));
const mockLedger = recipeLedgerFake();
const mockCookbook = cookbookFake();
/** Every statement the whole pipeline sends to the database. */
const mockStatements: string[] = [];
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => {
    mockStatements.push(sql);
    const table = sql.includes("user_custom_recipes") ? mockCookbook : mockLedger;
    return table.executeQuery(sql, params);
  },
  // A passthrough: a transaction's statements reach the same fakes, and nothing rolls back.
  withTransaction: (work: (client: object) => unknown) => work({}),
}));
const mockPurchase = jest.fn();
const mockCredit = jest.fn();
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    purchaseShopItem: (...args: unknown[]) => mockPurchase(...args),
    creditMultipleTokensDetailed: (...args: unknown[]) => mockCredit(...args),
  },
}));
/** The generator's own events for a generation; saving must add none. */
const mockGenerationQuest = jest.fn();
jest.mock("@/services/questEventReporter", () => ({
  reportQuestEventBestEffort: async (...args: unknown[]) => mockGenerationQuest(...args),
}));
const mockQuest = jest.fn();
jest.mock("@/services/QuestService", () => ({
  questService: { reportEvent: (...args: unknown[]) => mockQuest(...args) },
}));
const mockLearning = jest.fn();
jest.mock("@/services/userInteractionsService", () => ({
  recordInteraction: (...args: unknown[]) => mockLearning(...args),
}));
jest.mock("@/services/FoodDiaryService", () => ({ foodDiaryService: { getEntries: async () => [] } }));
jest.mock("@/lib/serviceUrls", () => ({ getServiceUrl: () => "https://api.agents.example" }));
jest.mock("@/services/natalChartService", () => ({
  calculateNatalChart: async () => ({
    alchemicalProperties: { Spirit: 4, Essence: 6, Matter: 1, Substance: 1 },
    elementalBalance: { Fire: 0.4, Water: 0.3, Earth: 0.2, Air: 0.1 },
    dominantElement: "Fire",
    planets: [],
  }),
}));
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    updateUserProfile: async () => ({ id: "onboarding-user" }),
    getUserById: async () => ({ id: "onboarding-user", email: "new@example.com", roles: [] }),
  },
}));
/** What ignite queued to run after its answer. */
const mockQueued: Array<() => unknown> = [];
jest.mock("@/lib/hooks/runAfterResponse", () => ({
  runAfterResponse: (label: string, task: () => unknown) => {
    if (label === "onboarding recipe") mockQueued.push(task);
  },
}));

/** The planetary agents' recipe, with a fraction of a teaspoon. */
const AGENT_RECIPE = {
  ...VALID_RECIPE,
  title: "Saffron Hearth Broth",
  ingredients: [{ name: "salt", quantity: "1/2", unit: "tsp", optional: false, substitutions: [] }],
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

interface Agents {
  generator: () => Response;
  fallback?: () => Response;
}

/** The planetary agents. The direct fallback is the only call that asks for the free tier. */
function agents({ generator, fallback }: Agents): jest.Mock {
  return installFetchMock(
    jest.fn(async (_url: string, init: RequestInit) =>
      String(init.body).includes('"tier":"free"') ? (fallback ?? generator)() : generator(),
    ),
  );
}

const healthy = (): Response => json(AGENT_RECIPE);
const broken = (): Response => json({ detail: "agents unavailable" }, 502);

const PRODUCERS: Array<[string, Agents]> = [
  ["the generator", { generator: healthy }],
  ["the direct fallback", { generator: broken, fallback: healthy }],
];

/** The only tables onboarding reads or writes. */
const ONBOARDING_TABLES =
  /\b(alchemical_constitutions|user_daily_limits|cosmic_generation_operations|user_custom_recipes)\b/;

async function onboard(): Promise<Record<string, unknown>> {
  const response = await ignite(
    new Request("https://alchm.kitchen/api/agent-forge/ignite", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: "session=onboarding" },
      body: JSON.stringify({ dob: "1990-05-15T10:30:00.000Z", city: "New York", latitude: 40.7, longitude: -74 }),
    }),
  );
  const body: unknown = await response.json();
  if (response.status !== 200 || !isJsonRecord(body)) throw new Error(`ignite answered ${response.status}`);
  return body;
}

/** Runs the queued tasks together, as they run once the answer is sent. */
async function afterAnswer(): Promise<void> {
  await Promise.all(mockQueued.splice(0).map((task) => task()));
}

const INSERT = "INSERT INTO user_custom_recipes";

/** How many times a recipe was sent to the cookbook. */
function inserts(): number {
  return mockCookbook.statements.filter((sql) => sql.startsWith(INSERT)).length;
}

/** Fakes the clock, leaving Node's own scheduling alone. */
function fakeClock(): void {
  jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
}

/** Runs the queued tasks on the fake clock, letting every wait between save attempts pass. */
async function afterAnswerAndWaits(): Promise<void> {
  const done = afterAnswer();
  await jest.advanceTimersByTimeAsync(maxDuration * 1000);
  await done;
}

/**
 * Onboards while the agents are still working, so the route answers "pending" at
 * its deadline, 55 s in. The returned call is the agents' late answer.
 */
async function onboardAheadOfTheAgents(): Promise<(response: Response) => void> {
  fakeClock();
  let answerAgents = (_response: Response): void => undefined;
  let agentsAsked = (): void => undefined;
  const asked = new Promise<void>((resolve) => {
    agentsAsked = resolve;
  });
  installFetchMock(
    jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          answerAgents = resolve;
          agentsAsked();
        }),
    ),
  );
  const answer = onboard();
  await asked;
  await jest.advanceTimersByTimeAsync(55_000);
  await expect(answer).resolves.toMatchObject({ recipeStatus: "pending", cosmicRecipe: null });
  return (response) => answerAgents(response);
}

let errors: jest.SpyInstance;

/** Errors logged by the cookbook save. */
function saveErrors(): unknown[] {
  return errors.mock.calls.filter(([message]) => String(message).includes("[onboarding-cookbook]"));
}

beforeEach(() => {
  mockLedger.reset();
  mockCookbook.reset();
  mockStatements.length = 0;
  mockQueued.length = 0;
  mockGate.mockReset();
  mockGate.mockResolvedValue({ mode: "auth", userId: "onboarding-user" });
  const quiet: Array<"log" | "info" | "warn"> = ["log", "info", "warn"];
  for (const level of quiet) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
  errors = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("the onboarding recipe in the user's cookbook", () => {
  it.each(PRODUCERS)("is saved when %s made it", async (_label, calls) => {
    agents(calls);
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "ready" });
    await afterAnswer();
    expect(mockCookbook.rows).toEqual([
      expect.objectContaining({
        user_id: "onboarding-user",
        name: "Saffron Hearth Broth",
        cuisine: "Fusion",
        source: "generator",
        source_recipe_id: expect.stringMatching(/^onboarding-recipe:/),
        payload: expect.objectContaining({
          ingredients: [expect.objectContaining({ name: "salt", amount: "1/2", unit: "tsp" })],
          instructions: ["Do the thing."],
        }),
      }),
    ]);
  });

  it.each(PRODUCERS)("is saved once when %s's recipe is asked for again", async (_label, calls) => {
    agents(calls);
    await onboard();
    await afterAnswer();
    const replay = agents(calls);
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "ready" });
    await afterAnswer();
    expect(replay).not.toHaveBeenCalled();
    expect(mockCookbook.rows).toHaveLength(1);
    expect(saveErrors()).toEqual([]);
  });

  it("is saved by the generator's replay when every attempt of the first save failed", async () => {
    fakeClock();
    agents({ generator: healthy });
    const recover = mockCookbook.failEvery(INSERT);
    await onboard();
    await afterAnswerAndWaits();
    expect(mockCookbook.rows).toHaveLength(0);
    recover();
    const replay = agents({ generator: healthy });
    await onboard();
    await afterAnswer();
    expect(replay).not.toHaveBeenCalled();
    expect(mockCookbook.rows).toHaveLength(1);
  });

  it("is saved when the fallback replays the day's operation because the generator fails", async () => {
    fakeClock();
    agents({ generator: broken, fallback: healthy });
    const recover = mockCookbook.failEvery(INSERT);
    await onboard();
    await afterAnswerAndWaits();
    expect(mockCookbook.rows).toHaveLength(0);
    recover();
    const replay = agents({ generator: broken });
    mockGate.mockRejectedValueOnce(new Error("session store unavailable"));
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "ready" });
    await afterAnswer();
    expect(replay).not.toHaveBeenCalled();
    expect(mockCookbook.rows).toHaveLength(1);
  });

  it("is saved when the generation finishes after the route has answered", async () => {
    const answerAgents = await onboardAheadOfTheAgents();

    const saved = afterAnswer();
    await jest.advanceTimersByTimeAsync(1_000);
    expect(mockCookbook.rows).toHaveLength(0);
    answerAgents(healthy());
    await saved;
    expect(mockCookbook.rows).toEqual([expect.objectContaining({ name: "Saffron Hearth Broth" })]);
  });

  it("is saved once for two submissions at once", async () => {
    const fetch = agents({ generator: healthy });
    const answers = await Promise.all([onboard(), onboard()]);
    await afterAnswer();
    expect(answers.map((answer) => answer.recipeStatus).sort()).toEqual(["pending", "ready"]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mockCookbook.rows).toHaveLength(1);
  });

  it.each(PRODUCERS)("is saved once when two replays of %s's recipe arrive at once", async (_label, calls) => {
    fakeClock();
    agents(calls);
    const recover = mockCookbook.failEvery(INSERT);
    await onboard();
    await afterAnswerAndWaits();
    recover();
    errors.mockClear();

    const answers = await Promise.all([onboard(), onboard()]);
    await afterAnswer();
    expect(answers.map((answer) => answer.recipeStatus)).toEqual(["ready", "ready"]);
    expect(mockCookbook.rows).toHaveLength(1);
    expect(saveErrors()).toEqual([]);
  });

  it("never fails onboarding when no attempt can save it, and logs that once", async () => {
    fakeClock();
    agents({ generator: healthy });
    mockCookbook.failEvery(INSERT);
    await expect(onboard()).resolves.toMatchObject({
      success: true,
      recipeStatus: "ready",
      cosmicRecipe: expect.objectContaining({ title: "Saffron Hearth Broth" }),
    });
    await expect(afterAnswerAndWaits()).resolves.toBeUndefined();
    expect(inserts()).toBeGreaterThan(1);
    expect(saveErrors()).toHaveLength(1);
    expect(mockCookbook.rows).toHaveLength(0);
  });

  it("is saved by a further attempt when one insert fails, without the answer waiting for it", async () => {
    fakeClock();
    agents({ generator: healthy });
    mockCookbook.failNext(INSERT);
    // The clock has not moved, so any wait before another attempt is still ahead.
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "ready" });
    expect(mockCookbook.rows).toHaveLength(0);
    await afterAnswerAndWaits();
    expect(mockCookbook.rows).toHaveLength(1);
    expect(saveErrors()).toEqual([]);
  });

  it.each(PRODUCERS)(
    "saves %s's recipe with one insert and no quest, learning signal or token movement",
    async (_label, calls) => {
      agents(calls);
      await onboard();
      await afterAnswer();
      expect(mockCookbook.statements).toEqual([expect.stringMatching(/^INSERT INTO user_custom_recipes /)]);
      // The day's free recipe is counted, once.
      expect(mockLedger.count).toBe(1);
      // No other table is touched: no balances, quests or taste signals.
      expect(mockStatements.filter((sql) => !ONBOARDING_TABLES.test(sql))).toEqual([]);
      // Only the generator's own events for the generation, which it reports before saving exists.
      expect(mockGenerationQuest.mock.calls.map(([, event]) => event)).toEqual([
        "generate_recipe",
        "generate_premium_recipe",
      ]);
      for (const reward of [mockQuest, mockLearning, mockPurchase, mockCredit]) {
        expect(reward).not.toHaveBeenCalled();
      }
    },
  );

  it("is saved even when the queued after-answer task never runs, as on a dropped connection", async () => {
    agents({ generator: healthy });
    await onboard();
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockQueued).toHaveLength(1);
    expect(mockCookbook.rows).toHaveLength(1);
  });

  it("never delays the answer, and the after-answer task lasts until it is saved", async () => {
    agents({ generator: healthy });
    const release = mockCookbook.holdNext("INSERT INTO user_custom_recipes");
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "ready" });

    let done = false;
    const queued = afterAnswer().then(() => {
      done = true;
    });
    await new Promise((resolve) => setImmediate(resolve));
    expect(done).toBe(false);
    release();
    await queued;
    expect(mockCookbook.rows).toHaveLength(1);
  });

  it("is not saved, and nothing is charged, when today's free recipe was used elsewhere", async () => {
    mockLedger.count = 1;
    agents({ generator: healthy });
    await expect(onboard()).resolves.toMatchObject({ recipeStatus: "complimentary_used" });
    await afterAnswer();
    expect(mockCookbook.statements).toEqual([]);
    expect(mockPurchase).not.toHaveBeenCalled();
  });
});

describe("saving a recipe that arrives after the answer, inside the route's time limit", () => {
  /** What is left of the route's limit once it has answered at its deadline. */
  const LEFT_MS = maxDuration * 1000 - 55_000;

  /** Starts the queued tasks, and reports whether they have finished. */
  function queuedTasks(): () => boolean {
    let finished = false;
    afterAnswer()
      .then(() => {
        finished = true;
      })
      .catch(() => undefined);
    return () => finished;
  }

  /** Waits, with the clock stopped, until the recipe has been sent to the cookbook. */
  async function firstInsert(): Promise<void> {
    while (inserts() === 0) await new Promise((resolve) => setImmediate(resolve));
  }

  it("makes a further attempt when one insert fails", async () => {
    const answerAgents = await onboardAheadOfTheAgents();
    mockCookbook.failNext(INSERT);
    const finished = queuedTasks();
    answerAgents(healthy());
    await firstInsert();
    await jest.advanceTimersByTimeAsync(LEFT_MS);
    expect(finished()).toBe(true);
    expect(mockCookbook.rows).toHaveLength(1);
    expect(saveErrors()).toEqual([]);
  });

  it("gives up, and logs once, when every attempt fails", async () => {
    const answerAgents = await onboardAheadOfTheAgents();
    mockCookbook.failEvery(INSERT);
    const finished = queuedTasks();
    // The agents answer a second after the route did.
    await jest.advanceTimersByTimeAsync(1_000);
    answerAgents(healthy());
    await firstInsert();
    await jest.advanceTimersByTimeAsync(LEFT_MS - 1_000);
    expect(finished()).toBe(true);
    expect(inserts()).toBeGreaterThan(1);
    expect(saveErrors()).toHaveLength(1);
    expect(mockCookbook.rows).toHaveLength(0);
  });

  it("stops waiting for a first insert that does not answer", async () => {
    const answerAgents = await onboardAheadOfTheAgents();
    mockCookbook.holdNext(INSERT);
    const finished = queuedTasks();
    answerAgents(healthy());
    await firstInsert();
    await jest.advanceTimersByTimeAsync(LEFT_MS);
    expect(finished()).toBe(true);
    expect(saveErrors()).toHaveLength(1);
  });

  it("stops waiting for a further attempt that does not answer", async () => {
    const answerAgents = await onboardAheadOfTheAgents();
    mockCookbook.failNext(INSERT);
    const finished = queuedTasks();
    // The agents answer two seconds after the route did.
    await jest.advanceTimersByTimeAsync(2_000);
    answerAgents(healthy());
    await firstInsert();
    mockCookbook.holdNext(INSERT);
    await jest.advanceTimersByTimeAsync(LEFT_MS - 2_000);
    expect(inserts()).toBe(2);
    expect(finished()).toBe(true);
    expect(saveErrors()).toHaveLength(1);
  });
});
