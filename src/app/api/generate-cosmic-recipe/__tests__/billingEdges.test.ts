/**
 * @jest-environment node
 *
 * Billing edges of recipe generation: nobody stays charged without a recipe, a
 * request is charged at most once, and only the probe job may use probe mode.
 *
 * @file src/app/api/generate-cosmic-recipe/__tests__/billingEdges.test.ts
 */
import { createHash, createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { recipeLedgerFake } from "@/__tests__/helpers/recipeLedgerFake";
import {
  computeCosmicRequestFingerprint,
  recordCosmicOperationDebit,
} from "@/lib/cooking/cosmicGenerationOperations";
import { reconcileExpiredCosmicOperations } from "@/lib/cooking/cosmicOperationReconciler";
import { VALID_RECIPE } from "./helpers/validCosmicRecipe";
import { POST } from "../route";

interface PurchaseOptions {
  idempotencyKey?: string;
}

const USER = "00000000-0000-4000-8000-000000000001";
const GROUP = "11111111-1111-4111-8111-111111111111";
const KEY = "quiz-dal-retry-0001";
const PROMPT = "A nourishing meal";
const CRON = "test-cron-secret";

const mockPurchase = jest.fn<Promise<Record<string, unknown>>, [string, string, PurchaseOptions]>();
const mockRefund = jest.fn();
const mockShopItem = jest.fn();
jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    getShopItem: () => mockShopItem(),
    purchaseShopItem: (user: string, slug: string, options: PurchaseOptions) => mockPurchase(user, slug, options),
    creditMultipleTokensDetailed: (...args: unknown[]) => mockRefund(...args),
  },
}));
jest.mock("@/lib/auth/demoAccess", () => ({
  gateDemoOrAuth: async () => ({ mode: "auth", userId: USER }),
}));
const mockGetUser = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: { getUserById: () => mockGetUser() },
}));
const mockLedger = recipeLedgerFake();
/** Every statement with the transaction client it ran on, if any. */
const mockStatements: Array<{ sql: string; client: unknown }> = [];
let mockTransactionClient: object | null = null;
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[], options?: { client?: unknown }) => {
    mockStatements.push({ sql, client: options?.client });
    return mockLedger.executeQuery(sql, params);
  },
  withTransaction: <T>(work: (client: object) => Promise<T>) =>
    mockLedger.withTransaction((client) => {
      mockTransactionClient = client;
      return work(client);
    }),
}));
jest.mock("@/lib/economy/livePricing", () => ({
  getPersonalizedPricingContext: async () => ({ personalized: false, multiplier: 1 }),
  applyPersonalizedPricing: () => ({ spirit: 2.5, essence: 2.5, matter: 2.5, substance: 2.5 }),
}));
jest.mock("@/services/questEventReporter", () => ({ reportQuestEventBestEffort: async () => undefined }));
const mockEntries = jest.fn();
jest.mock("@/services/FoodDiaryService", () => ({ foodDiaryService: { getEntries: () => mockEntries() } }));

/** The token ledger: a purchase writes its debit key, and a repeat of the key is refused. */
async function ledgerPurchase(_user: string, _slug: string, options: PurchaseOptions): Promise<Record<string, unknown>> {
  const prefix = `${options.idempotencyKey ?? "unkeyed"}:`;
  if ([...mockLedger.debits.keys()].some((key) => key.startsWith(prefix))) {
    return { success: false, reason: "already_applied" };
  }
  const paid = new Set(mockLedger.debits.values()).size;
  const group = paid === 0 ? GROUP : `11111111-1111-4111-8111-${String(paid).padStart(12, "0")}`;
  mockLedger.debits.set(`${prefix}Spirit`, group);
  return { success: true, transactionGroupId: group };
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** The ledger key a debit for this operation is written under, with its axis. */
function debitLeg(operationKey: string): string {
  return `cosmic_recipe_debit_v2:${USER}:${sha256(operationKey)}:Spirit`;
}

const CREDITED = { status: "credited", written: 4, requested: 4, balances: null };
const CREDIT_FAILED = { status: "failed", code: "40001", constraint: null, message: "serialization failure" };

interface Send {
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  /** Leaves out the client's operation key. */
  unkeyed?: boolean;
}

async function generate({ body = {}, headers = {}, unkeyed = false }: Send = {}): Promise<Response> {
  return POST(
    new NextRequest("https://alchm.kitchen/api/generate-cosmic-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ prompt: PROMPT, ...(unkeyed ? {} : { idempotencyKey: KEY }), ...body }),
    }),
  );
}

async function statusOf(send?: Send): Promise<number> {
  return (await generate(send)).status;
}

function agents(status = 200): jest.Mock {
  const answer = status === 200 ? JSON.stringify(VALID_RECIPE) : "{}";
  return installFetchMock(jest.fn(async () => new Response(answer, { status })));
}

function operation(key = KEY): ReturnType<typeof mockLedger.operations.get> {
  return mockLedger.operations.get(`${USER}|${key}`);
}

/** Lets time pass: every lease has run out and every row has been quiet for long. */
function expireAll(): void {
  for (const row of mockLedger.operations.values()) {
    row.expires_at = new Date(0);
    row.updated_at = new Date(0);
  }
}

/** Fails every statement containing `text`. */
function failEvery(text: string): void {
  const real = mockLedger.executeQuery;
  mockLedger.executeQuery = async (sql, params) => {
    if (sql.includes(text)) throw new Error("query timeout");
    return real(sql, params);
  };
}

/** Makes the next statement containing `text` fail once. */
function failNext(text: string): void {
  const real = mockLedger.executeQuery;
  mockLedger.executeQuery = async (sql, params) => {
    if (sql.includes(text)) {
      mockLedger.executeQuery = real;
      throw new Error("query timeout");
    }
    return real(sql, params);
  };
}

function seedPaid(row: Parameters<typeof mockLedger.seed>[2]): void {
  mockLedger.seed(USER, KEY, {
    request_fingerprint: computeCosmicRequestFingerprint({ prompt: PROMPT }),
    expires_at: new Date(0),
    ...row,
  });
}

const originalCronSecret = process.env.CRON_SECRET;
const ledgerQuery = mockLedger.executeQuery;

beforeEach(() => {
  // Reset, not clear: an unused one-time answer must not reach the next test.
  jest.resetAllMocks();
  process.env.CRON_SECRET = CRON;
  mockLedger.reset();
  mockLedger.executeQuery = ledgerQuery;
  mockStatements.length = 0;
  mockEntries.mockResolvedValue([]);
  mockGetUser.mockResolvedValue({ id: USER, email: "u@example.com", roles: [] });
  mockShopItem.mockResolvedValue({ isActive: true });
  mockPurchase.mockImplementation(ledgerPurchase);
  mockRefund.mockResolvedValue(CREDITED);
  for (const level of ["log", "info", "warn", "error"] as const) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
  // Today's free recipe is used, so a request is paid unless a test says otherwise.
  mockLedger.count = 1;
});

afterEach(() => jest.restoreAllMocks());
afterAll(() => {
  process.env.CRON_SECRET = originalCronSecret;
});

describe("a failed generation whose refund also fails", () => {
  it("keeps the operation open, and the reconciler refunds it", async () => {
    agents(502);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    expect(await statusOf()).toBe(502);
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP });

    expireAll();
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(2);
    expect(operation()).toMatchObject({ status: "refunded" });
  });

  it("tells an immediate retry the request was processed, not that it is running", async () => {
    agents(502);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await generate();
    const retry = await generate();
    expect(retry.status).toBe(409);
    await expect(retry.json()).resolves.toMatchObject({ error: "already_processed" });
  });

  it("records no refund id for a refund that did not happen", async () => {
    agents(502);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await generate();
    expect(operation()?.refund_tx_id).toBeNull();
  });

  it("keeps an unexpected failure open the same way", async () => {
    agents();
    mockEntries.mockRejectedValue(new Error("diary unavailable"));
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await generate();
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP, refund_tx_id: null });
  });
});

describe("a completed operation", () => {
  it("is not charged again when the ledger cannot be read, and still replays", async () => {
    seedPaid({ status: "completed", response_payload: { success: true, title: "Stored" } });
    agents();
    failNext("SELECT operation_key");
    const refused = await generate();
    expect(refused.status).toBe(503);
    await expect(refused.json()).resolves.toMatchObject({ error: "ledger_unavailable" });
    expect(mockPurchase).not.toHaveBeenCalled();
    await expect(generate().then((r) => r.json())).resolves.toMatchObject({ replayed: true, title: "Stored" });
  });

  it("takes no debit record", async () => {
    seedPaid({ status: "completed", response_payload: { id: "kept" } });
    await expect(recordCosmicOperationDebit({ userId: USER, operationKey: KEY, debitTxId: GROUP })).resolves.toBe(false);
    expect(operation()).toMatchObject({ status: "completed", debit_tx_id: null });
  });

  it("gives back at once a charge it cannot record, and says so", async () => {
    const fetch = agents();
    failNext("SET status = 'generating'");
    const response = await generate();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ refunded: true, refundStatus: "confirmed" });
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "refunded" });
  });

  it("keeps a charge it can neither record nor return for the reconciler", async () => {
    agents();
    failNext("SET status = 'generating'");
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    expect(await statusOf()).toBe(503);
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP, refund_tx_id: null });
  });
});

describe("the debit's ledger key", () => {
  it("is scoped to the user", async () => {
    agents();
    await generate();
    expect(mockPurchase).toHaveBeenCalledWith(
      USER,
      "unlock-cosmic-recipe",
      expect.objectContaining({ idempotencyKey: `cosmic_recipe_debit_v2:${USER}:${sha256(KEY)}` }),
    );
  });

  it("never matches another operation's debit", async () => {
    const long = "l".repeat(150);
    agents();
    expect(await statusOf({ body: { idempotencyKey: long } })).toBe(200);
    expect(await statusOf({ body: { idempotencyKey: sha256(long) } })).toBe(200);
    expireAll();
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).not.toHaveBeenCalled();
  });

  it("fits the ledger column whatever key the caller sends", async () => {
    agents();
    await generate({ unkeyed: true, headers: { "idempotency-key": "k".repeat(240) } });
    const [, , options] = mockPurchase.mock.calls[0] ?? [];
    expect(options?.idempotencyKey?.startsWith(`cosmic_recipe_debit_v2:${USER}:`)).toBe(true);
    expect(`${options?.idempotencyKey}:Substance`.length).toBeLessThanOrEqual(255);
  });

  it("gives a request without a key its own operation to charge and refund on", async () => {
    agents(502);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await generate({ unkeyed: true });
    const rows = [...mockLedger.operations.values()];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP });
    expect(rows[0]?.operation_key.startsWith("server:")).toBe(true);
  });

  it.each(["idempotency-key", "x-request-id"])("treats a blank %s header as no key", async (header) => {
    agents();
    expect(await statusOf({ unkeyed: true, headers: { [header]: "" } })).toBe(200);
    expect(mockPurchase).toHaveBeenCalledTimes(1);
  });

  it("charges nothing without a key while the ledger cannot be read", async () => {
    agents();
    failNext("cosmic_generation_operations");
    expect(await statusOf({ unkeyed: true })).toBe(503);
    expect(mockPurchase).not.toHaveBeenCalled();
  });
});

describe("asynchronous generation", () => {
  it("is refused before any claim or charge", async () => {
    const fetch = agents();
    const response = await generate({ body: { async: true } });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: "async_unsupported" });
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(mockLedger.operations.size).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});

/** The signature the probe job sends: its time, and an HMAC of it with the cron secret. */
function signature(secret = CRON, time = Date.now()): string {
  return `${time}.${createHmac("sha256", secret).update(`synthetic-probe:${time}`).digest("hex")}`;
}

describe("probe mode", () => {
  it.each([
    ["the body flag", { body: { isSyntheticProbe: true } }],
    ["the header", { headers: { "x-synthetic-probe": "true" } }],
    ["a forged signature", { headers: { "x-synthetic-probe": "true", "x-synthetic-probe-signature": signature("guess") } }],
    ["an old signature", { headers: { "x-synthetic-probe": "true", "x-synthetic-probe-signature": signature(CRON, Date.now() - 3_600_000) } }],
  ])("ignores %s from anyone but the probe job", async (_label, send) => {
    const fetch = agents();
    const response = await generate(send);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ title: VALID_RECIPE.title });
    expect(fetch).toHaveBeenCalled();
  });

  it("counts a free recipe asked for with an unsigned flag", async () => {
    mockLedger.count = 0;
    agents();
    await generate({ body: { isSyntheticProbe: true } });
    expect(mockLedger.count).toBe(1);
  });

  it("answers the probe job without a charge or an agents call", async () => {
    const fetch = agents();
    const response = await generate({
      unkeyed: true,
      body: { isSyntheticProbe: true },
      headers: { "x-synthetic-probe-signature": signature() },
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ source: "synthetic_probe" });
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("an unrecorded debit", () => {
  /** An earlier request debited, then died before recording it. */
  function strandedDebit(key = debitLeg(KEY), at = new Date()): void {
    seedPaid({ status: "claimed" });
    mockLedger.debits.set(key, GROUP);
    mockLedger.debitTimes.set(key, at);
  }

  async function expectRefundedLater(): Promise<void> {
    expireAll();
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(operation()).toMatchObject({ status: "refunded", debit_tx_id: GROUP });
  }

  it("is still refunded when the retry that reopens it stops early", async () => {
    strandedDebit();
    mockGetUser.mockRejectedValueOnce(new Error("query timeout"));
    agents();
    await generate().catch(() => undefined);
    await expectRefundedLater();
  });

  it("is still refunded when the retry is today's free recipe", async () => {
    mockLedger.count = 0;
    strandedDebit();
    agents();
    expect(await statusOf()).toBe(200);
    await expectRefundedLater();
  });

  it("from before keys carried the user is never paid again", async () => {
    strandedDebit(`cosmic_recipe_debit:${KEY}:Spirit`);
    agents();
    expect(await statusOf()).toBe(409);
    expect(mockPurchase).not.toHaveBeenCalled();
    await expectRefundedLater();
  });

  it("is looked up even after its operation was closed as failed", async () => {
    strandedDebit(`cosmic_recipe_debit:${KEY}:Spirit`);
    const row = operation();
    if (row) row.status = "failed";
    agents();
    expect(await statusOf()).toBe(409);
    expect(mockPurchase).not.toHaveBeenCalled();
    await expectRefundedLater();
  });

  it("is never taken from another user's charge", async () => {
    strandedDebit(`cosmic_recipe_debit:${KEY}:Spirit`);
    mockLedger.debitOwners.set(`cosmic_recipe_debit:${KEY}:Spirit`, "22222222-2222-4222-8222-222222222222");
    agents();
    expect(await statusOf()).toBe(200);
    expect(mockPurchase).toHaveBeenCalledTimes(1);
  });

  it("does not leave the key running when the lookup fails", async () => {
    strandedDebit();
    failNext("FROM token_transactions");
    agents();
    await generate();
    await expect(generate().then((r) => r.json())).resolves.toMatchObject({ error: "already_processed" });
  });

  it("does not leave the key running after a free retry fails", async () => {
    mockLedger.count = 0;
    strandedDebit();
    agents(502);
    await generate();
    agents();
    expect(await statusOf()).toBe(200);
  });

  it("is never taken from a charge older than the operation", async () => {
    strandedDebit(`cosmic_recipe_debit:${KEY}:Spirit`, new Date(0));
    agents();
    expect(await statusOf()).toBe(200);
    expect(mockPurchase).toHaveBeenCalledTimes(1);
  });

  it("stops a paid retry while it cannot be looked up", async () => {
    strandedDebit();
    failNext("FROM token_transactions");
    agents();
    expect(await statusOf()).toBe(503);
    expect(mockPurchase).not.toHaveBeenCalled();
    await expectRefundedLater();
  });

  it("is awaited for a while after a purchase with an unknown outcome", async () => {
    mockPurchase.mockResolvedValueOnce({ success: false, reason: "purchase_failed" });
    agents();
    await generate();
    await reconcileExpiredCosmicOperations();
    expect(operation()?.status).toBe("refund_pending");

    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await expectRefundedLater();
  });
});

describe("other purchase outcomes", () => {
  it.each([
    ["an item already owned", { success: false, reason: "already_owned" }],
    ["the in-memory fallback", { success: true, transactionGroupId: "mem_1" }],
  ])("charge nothing for %s, so nothing is refunded", async (_label, outcome) => {
    mockPurchase.mockResolvedValueOnce(outcome);
    agents(502);
    expect(await statusOf()).toBe(502);
    expect(mockRefund).not.toHaveBeenCalled();
    expect(operation()?.debit_tx_id).toBeNull();
  });

  it("keeps a purchase that throws for a refund", async () => {
    mockPurchase.mockRejectedValueOnce(new Error("connection reset"));
    agents();
    expect(await statusOf()).toBe(503);
    expect(operation()?.status).toBe("refund_pending");
  });

  it("keeps the operation open when the debit lookup fails too", async () => {
    mockPurchase.mockResolvedValueOnce({ success: false, reason: "purchase_failed" });
    failNext("FROM token_transactions");
    agents();
    expect(await statusOf()).toBe(503);
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: null });
  });

  it("never charges for a finished operation that stored no replay", async () => {
    seedPaid({ status: "completed" });
    agents();
    expect(await statusOf()).toBe(409);
    expect(mockPurchase).not.toHaveBeenCalled();
  });
});

describe("a refused purchase", () => {
  it.each([
    ["402", 402, () => mockPurchase.mockResolvedValue({ success: false, reason: "insufficient_funds" })],
    ["503", 503, () => mockPurchase.mockResolvedValue({ success: false, reason: "purchase_failed" })],
    ["an unconfigured shop item", 500, () => mockShopItem.mockResolvedValue(null)],
  ])("with %s leaves the key free for the next try", async (_label, status, refuse) => {
    refuse();
    agents();
    expect(await statusOf()).toBe(status);
    expect(await statusOf()).toBe(status);
  });

  it("frees the key when pricing fails", async () => {
    mockShopItem.mockRejectedValueOnce(new Error("shop unreadable"));
    agents();
    await generate().catch(() => undefined);
    expect(await statusOf()).toBe(200);
  });

  it("keeps a debit that went through despite the error, for a refund", async () => {
    mockPurchase.mockImplementationOnce(async (...args) => {
      await ledgerPurchase(...args);
      return { success: false, reason: "purchase_failed" };
    });
    agents();
    expect(await statusOf()).toBe(503);
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP });
  });

  it("finds the earlier debit behind a duplicate and keeps it for a refund", async () => {
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    agents();
    expect(await statusOf()).toBe(409);
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP });
  });

  it("never charges twice an operation that already holds a debit", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    const fetch = agents();
    expect(await statusOf()).toBe(409);
    expect(mockPurchase).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "refund_pending", debit_tx_id: GROUP });
  });

  it("never pays for a free recipe with an earlier unreturned charge", async () => {
    mockLedger.count = 0;
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    agents();
    expect(await statusOf()).toBe(200);
    expect(mockLedger.count).toBe(1);

    expireAll();
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(operation()).toMatchObject({ status: "refunded" });
  });
});

describe("the day's count and the stored replay", () => {
  it("are written together", async () => {
    mockLedger.count = 0;
    agents();
    await generate();
    expect(mockLedger.count).toBe(1);
    expect(operation()).toMatchObject({ status: "completed", response_payload: { recipesGeneratedToday: 1 } });
  });

  it("count nothing when the recipe cannot be stored, and still deliver it", async () => {
    mockLedger.count = 0;
    agents();
    failEvery("SET status = 'completed'");
    const response = await generate();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ title: VALID_RECIPE.title, recipesGeneratedToday: 0 });
    expect(mockLedger.count).toBe(0);
    expect(operation()?.status).toBe("claimed");
  });

  it("run both writes on the transaction's own connection", async () => {
    mockLedger.count = 0;
    agents();
    await generate();
    const writes = mockStatements.filter(
      ({ sql }) => sql.includes("INSERT INTO user_daily_limits") || sql.includes("SET status = 'completed'"),
    );
    expect(writes).toHaveLength(2);
    for (const write of writes) expect(write.client).toBe(mockTransactionClient);
  });

  it("keeps a paid recipe replayable and charged when only the count fails", async () => {
    agents();
    failNext("INSERT INTO user_daily_limits");
    expect(await statusOf()).toBe(200);
    expect(mockLedger.count).toBe(1);
    expect(operation()).toMatchObject({ status: "completed", debit_tx_id: GROUP });
    await expect(generate().then((r) => r.json())).resolves.toMatchObject({ replayed: true });
  });

  it.each([
    ["a NUL in the diet", { diet: "omnivore, x\u0000" }],
    ["an unpaired surrogate in the diet", { diet: "omnivore, x\ud800" }],
  ])("count and store a recipe whatever it carries: %s", async (_label, body) => {
    mockLedger.count = 0;
    agents();
    expect(await statusOf({ body })).toBe(200);
    expect(mockLedger.count).toBe(1);
    expect(operation()?.status).toBe("completed");
  });

  it("count and store a recipe whatever the agents send", async () => {
    // The recipe text itself may carry what PostgreSQL refuses.
    mockLedger.count = 0;
    installFetchMock(
      jest.fn(async () => new Response(JSON.stringify({ ...VALID_RECIPE, title: "Broth\u0000\udc00" }), { status: 200 })),
    );
    await generate();
    expect(mockLedger.count).toBe(1);
    expect(operation()?.status).toBe("completed");
  });
});

describe("the reconciler", () => {
  it("refunds a debit the request never recorded", async () => {
    seedPaid({ status: "claimed" });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(operation()).toMatchObject({ status: "refunded", debit_tx_id: GROUP });
  });

  it("refunds a debit whose recorded refund never reached the ledger", async () => {
    seedPaid({ status: "refund_pending", debit_tx_id: GROUP, refund_tx_id: `cosmic_recipe_refund:${GROUP}` });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(operation()).toMatchObject({ status: "refunded" });
  });

  it("credits nothing again once the ledger shows the refund", async () => {
    seedPaid({ status: "refund_pending", debit_tx_id: GROUP });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    mockLedger.debits.set(`cosmic_recipe_refund:${GROUP}:Spirit`, "22222222-2222-4222-8222-222222222222");
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "refunded", refund_tx_id: `cosmic_recipe_refund:${GROUP}` });
  });

  it("keeps a row open until its refund goes through", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await reconcileExpiredCosmicOperations();
    expect(operation()).toMatchObject({ status: "refund_pending", refund_tx_id: null });
    expireAll();
    await reconcileExpiredCosmicOperations();
    expect(operation()).toMatchObject({ status: "refunded" });
  });

  it("keeps an undebited row open while the ledger cannot be read", async () => {
    seedPaid({ status: "claimed" });
    failNext("FROM token_transactions");
    await reconcileExpiredCosmicOperations();
    expect(operation()?.status).toBe("refund_pending");
  });

  it("leaves finished operations alone", async () => {
    seedPaid({ status: "completed", debit_tx_id: GROUP });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ scanned: 0 });
    expect(operation()?.status).toBe("completed");
  });

  it("holds a row it is settling, so a retry waits", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    failNext("FROM token_transactions");
    await reconcileExpiredCosmicOperations();
    agents();
    const retry = await generate();
    await expect(retry.json()).resolves.toMatchObject({ error: "operation_in_progress" });
  });

  it("previews a refund for a debit it will find", async () => {
    seedPaid({ status: "claimed" });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await expect(reconcileExpiredCosmicOperations({ dryRun: true })).resolves.toMatchObject({
      outcomes: [{ nextStatus: "refund_pending" }],
    });
    expect(mockRefund).not.toHaveBeenCalled();
  });

  it("never takes a row whose lease is still running", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP, expires_at: new Date(Date.now() + 60_000) });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ scanned: 0 });
    expect(mockRefund).not.toHaveBeenCalled();
  });

  it("finds an old-format debit written after the operation began", async () => {
    seedPaid({ status: "claimed" });
    mockLedger.debits.set(`cosmic_recipe_debit:${KEY}:Spirit`, GROUP);
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).toHaveBeenCalledTimes(1);
    expect(operation()).toMatchObject({ status: "refunded" });
  });

  it("counts a refund that fails as unsettled", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    mockLedger.debits.set(debitLeg(KEY), GROUP);
    mockRefund.mockResolvedValueOnce(CREDIT_FAILED);
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({
      unsettled: 1,
      outcomes: [{ nextStatus: "refund_pending" }],
    });
  });

  it.each([
    ["a refunded row", { status: "generating", debit_tx_id: GROUP }],
    ["a row never charged", { status: "claimed" }],
  ])("counts %s it cannot close as unsettled", async (_label, row) => {
    seedPaid(row);
    if ("debit_tx_id" in row) mockLedger.debits.set(debitLeg(KEY), GROUP);
    failNext("SET status = $3");
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({
      unsettled: 1,
      outcomes: [{ nextStatus: "refund_pending" }],
    });
  });

  it("reports how many rows it could not settle", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    failNext("FROM token_transactions");
    await expect(reconcileExpiredCosmicOperations()).resolves.toMatchObject({ unsettled: 1 });
  });

  it("closes an expired operation that was never charged", async () => {
    seedPaid({ status: "claimed" });
    await reconcileExpiredCosmicOperations();
    expect(mockRefund).not.toHaveBeenCalled();
    expect(operation()).toMatchObject({ status: "failed" });
  });

  it("settles the other rows when one cannot be read, and keeps that one open", async () => {
    seedPaid({ status: "generating", debit_tx_id: GROUP });
    mockLedger.seed(USER, "second-operation", { status: "claimed", expires_at: new Date(0) });
    failNext("FROM token_transactions");
    const result = await reconcileExpiredCosmicOperations();
    expect(result.outcomes.map((outcome) => outcome.nextStatus).sort()).toEqual(["failed", "refund_pending"]);
    expect(operation("second-operation")).toMatchObject({ status: "failed" });
    expect(operation()).toMatchObject({ status: "refund_pending" });
  });
});
