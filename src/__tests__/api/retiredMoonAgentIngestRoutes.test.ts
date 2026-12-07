/**
 * @jest-environment node
 *
 * Routes that provision through userDatabaseService answer a refused retired
 * address with 422 rather than a server error.
 */
const mockEnsureAgent = jest.fn();
const mockCreateUser = jest.fn();
const mockGetUserByEmail = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    ensurePlanetaryAgent: (...args: unknown[]) => mockEnsureAgent(...args),
    createUser: (...args: unknown[]) => mockCreateUser(...args),
    getUserByEmail: (...args: unknown[]) => mockGetUserByEmail(...args),
  },
}));
jest.mock("@/services/feedEmitTracker", () => ({ feedEmitTracker: { setLastEmit: jest.fn() } }));
jest.mock("@/services/feedDatabaseService", () => ({
  feedDatabase: { createEvent: jest.fn(), publishFeedEvent: jest.fn(), getRecentEvents: jest.fn() },
}));
jest.mock("@/services/menuPersistenceService", () => ({
  menuPersistenceService: { getMenu: jest.fn(), upsertMenu: jest.fn() },
}));
const mockRejectClaim = jest.fn();
const mockFailClaim = jest.fn();
jest.mock("@/lib/hooks/idempotency", () => ({
  buildDeliverySummary: jest.fn(() => ({})),
  claimInboundEvent: jest.fn(async () => ({ isDuplicate: false, claim: { id: 1 } })),
  completeWebhookEvent: jest.fn(),
  failInboundClaim: (...args: unknown[]) => mockFailClaim(...args),
  rejectInboundClaim: (...args: unknown[]) => mockRejectClaim(...args),
  resolveInboundDeliveryContext: jest.fn(() => ({ effectiveKey: "delivery-1" })),
}));
jest.mock("@/services/emailService", () => ({
  __esModule: true,
  default: { ensureInitialized: jest.fn(), isConfigured: jest.fn(() => false), sendWelcomeEmail: jest.fn() },
}));

import { NextRequest } from "next/server";
import { POST as postFeed } from "@/app/api/feed/route";
import { GET as getMenu, POST as postMenu } from "@/app/api/menu-planner/agent-weekly-menu/route";
import { POST as postWaitlist } from "@/app/api/waitlist/route";
import { RetiredAgentAddressError } from "@/lib/agents/retiredAgentAddresses";
import { agentPublicationService } from "@/services/agentPublicationService";

const RETIRED = "moon-agent-5@agentic.alchm.kitchen";
const SECRET = "test-retired-ingest-secret";

beforeAll(() => {
  process.env.INTERNAL_API_SECRET = SECRET;
  process.env.ALCHM_KITCHEN_SYNC_SECRET = SECRET;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUserByEmail.mockResolvedValue(null);
  mockEnsureAgent.mockRejectedValue(new RetiredAgentAddressError(RETIRED));
  mockCreateUser.mockRejectedValue(new RetiredAgentAddressError(RETIRED));
});

const json = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: `Bearer ${SECRET}`, ...headers },
    body: JSON.stringify(body),
  });

describe("POST /api/feed", () => {
  it("answers 422 and settles the delivery claim", async () => {
    const res = await postFeed(json("/api/feed", { agentEmail: RETIRED, eventType: "insight" }));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ agentEmail: RETIRED });
    expect(mockRejectClaim).toHaveBeenCalledWith({ id: 1 }, 422);
    expect(mockFailClaim).not.toHaveBeenCalled();
  });
});

describe("/api/menu-planner/agent-weekly-menu", () => {
  it("answers a GET with 422", async () => {
    const res = await getMenu(
      new NextRequest(
        "http://localhost/api/menu-planner/agent-weekly-menu?agentSlug=moon-agent-5&weekStartDate=2026-12-06",
        { headers: { Authorization: `Bearer ${SECRET}` } },
      ),
    );

    expect(res.status).toBe(422);
  });

  it("answers a POST with 422 and releases its publication reservation", async () => {
    const failed = jest.spyOn(agentPublicationService, "failPublication");
    const slot = {
      id: "0-dinner",
      dayOfWeek: 0,
      mealType: "dinner",
      servings: 2,
      recipe: { id: "recipe-1", name: "Soup" },
      planetarySnapshot: {},
    };
    const res = await postMenu(
      json(
        "/api/menu-planner/agent-weekly-menu",
        { agentSlug: "moon-agent-5", weekStartDate: "2026-12-06", status: "draft", meals: [slot] },
        { "Idempotency-Key": "retired-menu" },
      ),
    );

    expect(res.status).toBe(422);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/waitlist", () => {
  it("answers 422", async () => {
    const res = await postWaitlist(json("/api/waitlist", { email: RETIRED }, { "x-sync-secret": SECRET }));

    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ ok: false });
  });
});
