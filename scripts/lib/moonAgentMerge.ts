/**
 * §18g — the plan for merging each `moon-agent-<N>` account into its
 * `planetary-moon-<sign>-<deg>` twin (docs/physics/SYNTHESIS_MODEL.md, ruled
 * "merge and repoint"). Both are the same Moon placement, N being the absolute
 * ecliptic degree: N = sign index × 30 + deg.
 *
 * Pure, with no database access. `moonAgentMergeDb.ts` reads the facts and
 * carries a plan out; `scripts/mergeMoonAgents.ts` is the command.
 */
import { createHash } from "node:crypto";
import { parseAgentPlacement } from "@/utils/agentMonicaResolver";

const SIGNS: readonly string[] = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

/** The duplicate accounts, degrees 0–359 only. Used in SQL and in TypeScript. */
export const DUPLICATE_EMAIL_PATTERN =
  "^moon-agent-([0-9]|[1-9][0-9]|[12][0-9]{2}|3[0-5][0-9])@agentic\\.alchm\\.kitchen$";

/**
 * The files, relative to `scripts/`, that decide what a run does. An approval is
 * tied to their contents.
 */
export const SOURCE_FILES: readonly string[] = [
  "mergeMoonAgents.ts",
  "lib/moonAgentMerge.ts",
  "lib/moonAgentMergeDb.ts",
  "../src/utils/agentMonicaResolver.ts",
];

/** Rows the merge moves or removes itself. Any other reference keeps the account. */
const HANDLED_REFERENCES: ReadonlySet<string> = new Set([
  "agent_publications.actor_id",
  "feed_events.actor_id",
  "user_profiles.user_id",
  "user_subscriptions.user_id",
]);

export interface AccountFacts {
  id: string;
  email: string;
  /** The profile name, which is what states the placement. */
  name: string | null;
  isAgent: boolean;
  isActive: boolean;
  role: string;
  hasLogin: boolean;
  hasWallet: boolean;
}

export interface SubscriptionFacts {
  id: string;
  tier: string;
  status: string;
  hasStripe: boolean;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
}

export interface PublicationFacts {
  id: string;
  status: string;
}

export interface DuplicateFacts extends AccountFacts {
  degree: number;
  twin: AccountFacts | null;
  /** Rows pointing at this account through any foreign key into `users`, by "table.column". */
  references: Readonly<Record<string, number>>;
  feedEventIds: readonly string[];
  publications: readonly PublicationFacts[];
  subscription: SubscriptionFacts | null;
  twinSubscription: SubscriptionFacts | null;
}

export type SubscriptionAction = "move" | "remove" | "none";

export interface MergeStep {
  degree: number;
  duplicateId: string;
  duplicateEmail: string;
  twinId: string;
  twinEmail: string;
  feedEventIds: string[];
  publicationIds: string[];
  /** The duplicate's subscription: moved to a twin without one, otherwise removed. */
  subscription: { action: SubscriptionAction; id: string | null };
  /** Both subscriptions as read, so that a change to either needs a new review. */
  subscriptionsRead: { duplicate: SubscriptionFacts | null; twin: SubscriptionFacts | null };
  /**
   * The subscription the twin keeps has another tier or status than the one
   * removed, ends sooner, or is set to cancel where that one was not.
   */
  keptSubscriptionDiffers: boolean;
  profiles: number;
}

export interface SkippedAccount {
  degree: number;
  duplicateEmail: string;
  reasons: string[];
}

export interface MergePlan {
  merge: MergeStep[];
  skipped: SkippedAccount[];
}

export interface PlanSummary {
  found: number;
  merge: number;
  skipped: number;
  feedEvents: number;
  publications: number;
  subscriptionsMoved: number;
  subscriptionsRemoved: number;
  keptSubscriptionDiffers: number;
  profiles: number;
  accounts: number;
  skipReasons: Record<string, number>;
}

/** The degree a duplicate's address names, or null if it is not one. */
export function duplicateDegree(email: string): number | null {
  const degree = new RegExp(DUPLICATE_EMAIL_PATTERN).exec(email)?.[1];
  return degree === undefined ? null : Number(degree);
}

function signOfDegree(degree: number): string {
  const sign = Number.isInteger(degree) ? SIGNS[Math.floor(degree / 30)] : undefined;
  if (sign === undefined) throw new RangeError(`no zodiac degree ${degree}`);
  return sign;
}

export function twinEmail(degree: number): string {
  return `planetary-moon-${signOfDegree(degree)}-${degree % 30}@agentic.alchm.kitchen`;
}

function namesMoonAt(name: string | null, degree: number): boolean {
  const placement = name === null ? null : parseAgentPlacement(name);
  return (
    placement?.planet === "Moon" &&
    placement.sign.toLowerCase() === signOfDegree(degree) &&
    placement.degree === degree % 30
  );
}

function skipReasons(facts: DuplicateFacts): string[] {
  const reasons: string[] = [];
  if (!facts.isAgent || facts.role !== "USER") reasons.push("not an ordinary agent account");
  if (facts.hasLogin || facts.hasWallet) reasons.push("has signed in or holds a wallet");
  const { twin } = facts;
  if (!twin) {
    reasons.push("no planetary twin");
  } else {
    if (!twin.isAgent || !twin.isActive) reasons.push("twin is not an active agent account");
    if (![facts.name, twin.name].every((name) => namesMoonAt(name, facts.degree))) {
      reasons.push("names give a different placement");
    }
  }
  for (const [reference, rows] of Object.entries(facts.references).sort()) {
    if (rows > 0 && !HANDLED_REFERENCES.has(reference)) reasons.push(`referenced by ${reference}`);
  }
  if (facts.publications.some((publication) => publication.status === "in_flight")) {
    reasons.push("publication still in progress");
  }
  if (facts.subscription?.hasStripe) reasons.push("subscription is linked to Stripe");
  return reasons;
}

function endsSooner(kept: string | null, removed: string | null): boolean {
  return kept !== null && (removed === null || Date.parse(kept) < Date.parse(removed));
}

function mergeStep(facts: DuplicateFacts, twin: AccountFacts): MergeStep {
  const { subscription, twinSubscription } = facts;
  let action: SubscriptionAction = "none";
  if (subscription) action = twinSubscription ? "remove" : "move";
  return {
    degree: facts.degree,
    duplicateId: facts.id,
    duplicateEmail: facts.email,
    twinId: twin.id,
    twinEmail: twin.email,
    feedEventIds: [...facts.feedEventIds].sort(),
    publicationIds: facts.publications.map((publication) => publication.id).sort(),
    subscription: { action, id: subscription?.id ?? null },
    subscriptionsRead: { duplicate: subscription, twin: twinSubscription },
    keptSubscriptionDiffers:
      subscription !== null &&
      twinSubscription !== null &&
      (subscription.tier !== twinSubscription.tier ||
        subscription.status !== twinSubscription.status ||
        (twinSubscription.cancelAtPeriodEnd && !subscription.cancelAtPeriodEnd) ||
        endsSooner(twinSubscription.currentPeriodEnd, subscription.currentPeriodEnd)),
    profiles: facts.references["user_profiles.user_id"] ?? 0,
  };
}

export function planMerge(duplicates: readonly DuplicateFacts[]): MergePlan {
  const plan: MergePlan = { merge: [], skipped: [] };
  for (const facts of [...duplicates].sort((a, b) => a.degree - b.degree)) {
    const reasons = skipReasons(facts);
    if (reasons.length === 0 && facts.twin) {
      plan.merge.push(mergeStep(facts, facts.twin));
    } else {
      plan.skipped.push({ degree: facts.degree, duplicateEmail: facts.email, reasons });
    }
  }
  return plan;
}

export function summarizePlan({ merge, skipped }: MergePlan): PlanSummary {
  const total = (count: (step: MergeStep) => number) =>
    merge.reduce((sum, step) => sum + count(step), 0);
  const skipReasonCounts: Record<string, number> = {};
  for (const reason of skipped.flatMap((account) => account.reasons)) {
    skipReasonCounts[reason] = (skipReasonCounts[reason] ?? 0) + 1;
  }
  return {
    found: merge.length + skipped.length,
    merge: merge.length,
    skipped: skipped.length,
    feedEvents: total((step) => step.feedEventIds.length),
    publications: total((step) => step.publicationIds.length),
    subscriptionsMoved: total((step) => Number(step.subscription.action === "move")),
    subscriptionsRemoved: total((step) => Number(step.subscription.action === "remove")),
    keptSubscriptionDiffers: total((step) => Number(step.keptSubscriptionDiffers)),
    profiles: total((step) => step.profiles),
    accounts: merge.length,
    skipReasons: skipReasonCounts,
  };
}

/** A short digest that ties an approval to one exact set of changes. */
export function fingerprint(changes: unknown): string {
  return createHash("sha256").update(JSON.stringify(changes)).digest("hex").slice(0, 16);
}

export function sourceVersion(read: (file: string) => string): string {
  return fingerprint(SOURCE_FILES.map(read));
}

/** Covers the script as well as the data: an approval is for one exact run. */
export function planFingerprint(plan: MergePlan, scriptVersion: string): string {
  return fingerprint({ scriptVersion, plan });
}
