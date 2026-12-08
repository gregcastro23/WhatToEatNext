/**
 * @jest-environment node
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseAgentPlacement } from "@/utils/agentMonicaResolver";
import {
  SOURCE_FILES,
  duplicateDegree,
  planFingerprint,
  planMerge,
  sourceVersion,
  summarizePlan,
  twinEmail,
  type AccountFacts,
  type DuplicateFacts,
  type SubscriptionFacts,
} from "../moonAgentMerge";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

function account(overrides: Partial<AccountFacts>): AccountFacts {
  return {
    id: "account",
    email: "someone@agentic.alchm.kitchen",
    name: "Someone",
    isAgent: true,
    isActive: true,
    role: "USER",
    hasLogin: false,
    hasWallet: false,
    ...overrides,
  };
}

function subscription(id: string, overrides: Partial<SubscriptionFacts> = {}): SubscriptionFacts {
  return {
    id,
    tier: "premium",
    status: "active",
    hasStripe: false,
    cancelAtPeriodEnd: false,
    currentPeriodEnd: "2026-06-30T00:00:00.000Z",
    ...overrides,
  };
}

function twinFor(degree: number, overrides: Partial<AccountFacts> = {}): AccountFacts {
  const sign = SIGNS[Math.floor(degree / 30)] ?? "Aries";
  return account({
    id: `twin-${degree}`,
    email: twinEmail(degree),
    name: `Waxing Crescent Moon in ${sign} ${degree % 30} Degree`,
    ...overrides,
  });
}

/** A Moon Agent as production holds it: two events, one publication, its own subscription. */
function duplicate(degree: number, overrides: Partial<DuplicateFacts> = {}): DuplicateFacts {
  return {
    ...account({
      id: `dup-${degree}`,
      email: `moon-agent-${degree}@agentic.alchm.kitchen`,
      name: `Moon Agent ${degree}`,
    }),
    degree,
    twin: twinFor(degree),
    references: {
      "agent_publications.actor_id": 1,
      "feed_events.actor_id": 2,
      "user_profiles.user_id": 1,
      "user_subscriptions.user_id": 1,
    },
    feedEventIds: [`event-${degree}-a`, `event-${degree}-b`],
    publications: [{ id: `publication-${degree}`, status: "completed" }],
    subscription: subscription(`sub-${degree}`),
    twinSubscription: null,
    ...overrides,
  };
}

describe("pairing a Moon Agent with its planetary twin", () => {
  it("reads a degree only from a canonical Moon Agent address", () => {
    expect(duplicateDegree("moon-agent-0@agentic.alchm.kitchen")).toBe(0);
    expect(duplicateDegree("moon-agent-359@agentic.alchm.kitchen")).toBe(359);
    for (const other of [
      "moon-agent-360@agentic.alchm.kitchen",
      "moon-agent-007@agentic.alchm.kitchen",
      "moon-agent-1@agents.alchm.kitchen",
      "moon-agent-1@alchm.kitchen",
      "moon-agent-1@agentic.alchm.kitchen.example",
      "xmoon-agent-1@agentic.alchm.kitchen",
      "planetary-moon-aries-1@agentic.alchm.kitchen",
    ]) {
      expect(duplicateDegree(other)).toBeNull();
    }
  });

  it("names the planetary twin of a degree", () => {
    expect(twinEmail(0)).toBe("planetary-moon-aries-0@agentic.alchm.kitchen");
    expect(twinEmail(29)).toBe("planetary-moon-aries-29@agentic.alchm.kitchen");
    expect(twinEmail(30)).toBe("planetary-moon-taurus-0@agentic.alchm.kitchen");
    expect(twinEmail(90)).toBe("planetary-moon-cancer-0@agentic.alchm.kitchen");
    expect(twinEmail(359)).toBe("planetary-moon-pisces-29@agentic.alchm.kitchen");
    expect(() => twinEmail(360)).toThrow(RangeError);
    expect(() => twinEmail(-1)).toThrow(RangeError);
  });

  it("agrees with the app's name resolver for all 360 degrees", () => {
    for (let degree = 0; degree < 360; degree++) {
      const placement = parseAgentPlacement(`Moon Agent ${degree}`);
      expect(twinEmail(degree)).toBe(
        `planetary-moon-${placement?.sign.toLowerCase()}-${placement?.degree}@agentic.alchm.kitchen`,
      );
    }
  });
});

describe("planMerge", () => {
  it("moves the events and publications to the twin", () => {
    const plan = planMerge([duplicate(5)]);

    expect(plan.skipped).toEqual([]);
    expect(plan.merge).toHaveLength(1);
    expect(plan.merge[0]).toMatchObject({
      degree: 5,
      duplicateId: "dup-5",
      twinId: "twin-5",
      feedEventIds: ["event-5-a", "event-5-b"],
      publicationIds: ["publication-5"],
      profiles: 1,
    });
  });

  it("moves the subscription when the twin has none", () => {
    const [step] = planMerge([duplicate(5)]).merge;

    expect(step?.subscription).toEqual({ action: "move", id: "sub-5" });
    expect(step?.keptSubscriptionDiffers).toBe(false);
  });

  it("removes the duplicate's subscription when the twin has its own", () => {
    const [step] = planMerge([duplicate(5, { twinSubscription: subscription("twin-sub") })]).merge;

    expect(step?.subscription).toEqual({ action: "remove", id: "sub-5" });
    expect(step?.keptSubscriptionDiffers).toBe(false);
  });

  it.each([
    ["tier", { tier: "free" }],
    ["status", { status: "canceled" }],
    ["earlier end date", { currentPeriodEnd: "2026-05-31T00:00:00.000Z" }],
    ["cancellation setting", { cancelAtPeriodEnd: true }],
  ])("notes when the subscription the twin keeps has a different %s", (_label, change) => {
    const [step] = planMerge([
      duplicate(5, { twinSubscription: subscription("twin-sub", change) }),
    ]).merge;

    expect(step?.keptSubscriptionDiffers).toBe(true);
  });

  it("does not report a twin subscription that runs longer", () => {
    const [step] = planMerge([
      duplicate(5, {
        twinSubscription: subscription("twin-sub", { currentPeriodEnd: "2026-08-31T00:00:00.000Z" }),
      }),
    ]).merge;

    expect(step?.keptSubscriptionDiffers).toBe(false);
  });

  it("handles a duplicate with no subscription, events or publications", () => {
    const [step] = planMerge([
      duplicate(5, {
        references: { "user_profiles.user_id": 1 },
        feedEventIds: [],
        publications: [],
        subscription: null,
      }),
    ]).merge;

    expect(step?.subscription).toEqual({ action: "none", id: null });
    expect(step?.feedEventIds).toEqual([]);
  });

  it("accepts a twin that has been renamed to the plain Moon form", () => {
    const plan = planMerge([
      duplicate(95, { twin: twinFor(95, { name: "Moon in Cancer 5 Degree" }) }),
    ]);

    expect(plan.skipped).toEqual([]);
  });

  const skips: Array<[string, Partial<DuplicateFacts>, string]> = [
    ["with no twin", { twin: null }, "no planetary twin"],
    [
      "referenced by another table",
      { references: { "user_profiles.user_id": 1, "token_balances.user_id": 1 } },
      "referenced by token_balances.user_id",
    ],
    [
      "referenced through another column",
      { references: { "recipe_reflections.deleted_by": 2 } },
      "referenced by recipe_reflections.deleted_by",
    ],
    ["that is not flagged as an agent", { isAgent: false }, "not an ordinary agent account"],
    ["with an admin role", { role: "ADMIN" }, "not an ordinary agent account"],
    ["that has signed in", { hasLogin: true }, "has signed in or holds a wallet"],
    ["that holds a wallet", { hasWallet: true }, "has signed in or holds a wallet"],
    [
      "whose twin is inactive",
      { twin: twinFor(5, { isActive: false }) },
      "twin is not an active agent account",
    ],
    [
      "whose twin is not an agent",
      { twin: twinFor(5, { isAgent: false }) },
      "twin is not an active agent account",
    ],
    ["whose own name gives another degree", { name: "Moon Agent 6" }, "names give a different placement"],
    ["with no name", { name: null }, "names give a different placement"],
    [
      "whose twin name gives another sign",
      { twin: twinFor(5, { name: "Full Moon in Taurus 5 Degree" }) },
      "names give a different placement",
    ],
    [
      "whose twin name gives another planet",
      { twin: twinFor(5, { name: "Mars in Aries 5 Degree" }) },
      "names give a different placement",
    ],
    [
      "with a publication in progress",
      { publications: [{ id: "publication-5", status: "in_flight" }] },
      "publication still in progress",
    ],
    [
      "with a Stripe subscription",
      { subscription: subscription("sub-5", { hasStripe: true }) },
      "subscription is linked to Stripe",
    ],
  ];

  it.each(skips)("skips an account %s", (_label, change, reason) => {
    const plan = planMerge([duplicate(5, change)]);

    expect(plan.merge).toEqual([]);
    expect(plan.skipped).toHaveLength(1);
    expect(plan.skipped[0]?.duplicateEmail).toBe("moon-agent-5@agentic.alchm.kitchen");
    expect(plan.skipped[0]?.reasons).toContain(reason);
  });

  it("counts what a plan will do, leaving skipped accounts out", () => {
    const summary = summarizePlan(
      planMerge([
        duplicate(5),
        duplicate(6, { twinSubscription: subscription("twin-sub", { tier: "free" }) }),
        duplicate(7, { twin: null }),
      ]),
    );

    expect(summary).toEqual({
      found: 3,
      merge: 2,
      skipped: 1,
      feedEvents: 4,
      publications: 2,
      subscriptionsMoved: 1,
      subscriptionsRemoved: 1,
      keptSubscriptionDiffers: 1,
      profiles: 2,
      accounts: 2,
      skipReasons: { "no planetary twin": 1 },
    });
  });
});

describe("planFingerprint", () => {
  it("does not depend on the order rows were read in", () => {
    const publications = [
      { id: "publication-6-a", status: "completed" },
      { id: "publication-6-b", status: "completed" },
    ];
    const forward = planMerge([duplicate(5), duplicate(6, { publications })]);
    const backward = planMerge([
      duplicate(6, {
        feedEventIds: ["event-6-b", "event-6-a"],
        publications: [...publications].reverse(),
      }),
      duplicate(5),
    ]);

    expect(planFingerprint(forward, "v")).toMatch(/^[0-9a-f]{16}$/);
    expect(planFingerprint(backward, "v")).toBe(planFingerprint(forward, "v"));
  });

  it("changes with the script that would carry it out", () => {
    const plan = planMerge([duplicate(5)]);

    expect(planFingerprint(plan, "one")).not.toBe(planFingerprint(plan, "two"));
  });

  it.each<[string, Partial<DuplicateFacts>]>([
    ["a new feed event", { feedEventIds: ["event-5-a", "event-5-b", "event-5-c"] }],
    ["a new publication", { publications: [{ id: "publication-other", status: "completed" }] }],
    ["a subscription on the twin", { twinSubscription: subscription("twin-sub") }],
    ["a different twin account", { twin: twinFor(5, { id: "another-twin" }) }],
    ["a newly skipped account", { hasLogin: true }],
    [
      "another end date on the subscription it moves",
      { subscription: subscription("sub-5", { currentPeriodEnd: "2027-01-01T00:00:00.000Z" }) },
    ],
  ])("changes with %s", (_label, change) => {
    expect(planFingerprint(planMerge([duplicate(5, change)]), "v")).not.toBe(
      planFingerprint(planMerge([duplicate(5)]), "v"),
    );
  });
});

describe("sourceVersion", () => {
  it("covers every file that decides what a run does", () => {
    expect([...SOURCE_FILES].sort()).toEqual([
      "../src/utils/agentMonicaResolver.ts",
      "lib/moonAgentMerge.ts",
      "lib/moonAgentMergeDb.ts",
      "mergeMoonAgents.ts",
    ]);
    expect(SOURCE_FILES.filter((file) => !existsSync(join("scripts", file)))).toEqual([]);
    const asNamed = sourceVersion((file) => file);
    for (const edited of SOURCE_FILES) {
      expect(sourceVersion((file) => (file === edited ? `${file} edited` : file))).not.toBe(asNamed);
    }
  });
});
