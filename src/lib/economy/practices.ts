/**
 * The practice catalog — the invisible reward layer's rulebook.
 *
 * A "practice" is a natural product action that quietly earns ESMS: no quest
 * UI advertises it; the reward reveals itself as a delight toast the moment it
 * happens. Each practice maps to ONE coin (the act's alchemical nature), has a
 * dedupe scope (how often the same act can pay), a per-day rewarded cap, and a
 * pool of causal hint lines for the toast.
 *
 * PR2 note: `baseAmount` is the flat testbed rate. The transit-modulated
 * multiplier and per-user celestial budget slot in at
 * practiceRewardService.computeReward() without touching this catalog.
 */

import type { TokenType } from "@/types/economy";

export const PRACTICE_TYPES = [
  "cooked_recipe",
  "photo_added",
  "recommendation_acted",
  "feed_visit",
  "feed_reaction",
  "comment_posted",
  "work_discussed",
  "chat_joined",
  "surface_discovered",
  "work_resonated",
  "list_conjured",
  "table_toasted",
  "dm_thread_started",
  "follow_made",
  "first_follower_gained",
  "visage_revealed",
  "transmutation_shared",
  "vessel_experiment_completed",
] as const;

export type PracticeType = (typeof PRACTICE_TYPES)[number];

export type DedupeScope = "daily" | "ever";

export interface PracticeDefinition {
  type: PracticeType;
  /** The coin this act transmutes into (cooking = Matter, social = Spirit…). */
  tokenType: TokenType;
  baseAmount: number;
  /** How often the same (user, target) can be rewarded. */
  dedupe: DedupeScope;
  /** Max rewarded events of this type per user per day (0-amount rows still record past the cap). */
  dailyCap: number;
  /** Whether a targetId is required to scope the dedupe key. */
  requiresTarget: boolean;
  /** Causal lines for the delight toast — rotated deterministically. */
  hints: string[];
  /** In-world description shown in the grimoire. */
  description: string;
}

export const PRACTICES: Record<PracticeType, PracticeDefinition> = {
  cooked_recipe: {
    type: "cooked_recipe",
    tokenType: "Matter",
    baseAmount: 4,
    dedupe: "daily",
    dailyCap: 3,
    requiresTarget: true,
    hints: [
      "The Work remembers what your hands made",
      "Matter answers to a lit stove",
      "A dish cooked is a spell completed",
      "The kitchen is the true athanor",
    ],
    description:
      "Cook a dish and mark it made — the deepest transmutation, recipe into Matter.",
  },
  photo_added: {
    type: "photo_added",
    tokenType: "Matter",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 3,
    requiresTarget: true,
    hints: [
      "Proof of the Work, sealed in light",
      "The plate, witnessed",
    ],
    description:
      "Seal proof of a finished Work in light; the plate, witnessed.",
  },
  recommendation_acted: {
    type: "recommendation_acted",
    tokenType: "Essence",
    baseAmount: 1,
    dedupe: "daily",
    dailyCap: 5,
    requiresTarget: true,
    hints: [
      "You followed the current — Essence flows",
      "The stars suggested; you listened",
      "Alignment tastes better when acted on",
    ],
    description:
      "Follow the day's alignment into a cuisine, recipe, or table — Essence flows to those who act on the sky's suggestion.",
  },
  feed_visit: {
    type: "feed_visit",
    tokenType: "Spirit",
    baseAmount: 1,
    dedupe: "daily",
    dailyCap: 1,
    requiresTarget: false,
    hints: [
      "You joined the commons under today's sky",
      "Spirit gathers where alchemists meet",
    ],
    description:
      "Walk the commons where alchemists gather beneath a shared sky.",
  },
  feed_reaction: {
    type: "feed_reaction",
    tokenType: "Spirit",
    baseAmount: 0.5,
    dedupe: "ever",
    dailyCap: 3,
    requiresTarget: true,
    hints: [
      "A spark passed between charts",
      "Recognition is its own small ritual",
    ],
    description:
      "Recognize the work of another practitioner — a spark passed between charts.",
  },
  comment_posted: {
    type: "comment_posted",
    tokenType: "Spirit",
    baseAmount: 0.5,
    dedupe: "ever",
    dailyCap: 3,
    requiresTarget: true, // target = eventId (50 comments on one event pay once)
    hints: [
      "A word left at the table lingers",
      "The commons hears what you add",
    ],
    description:
      "Leave a word at another alchemist's Work — the conversation around a dish is Spirit.",
  },
  work_discussed: {
    type: "work_discussed",
    tokenType: "Spirit",
    baseAmount: 1,
    dedupe: "ever",
    dailyCap: 2,
    requiresTarget: true, // target = eventId; recognized for the event actor
    hints: [
      "Your work drew words from the commons",
      "A dish that starts a conversation returns as Spirit",
    ],
    description:
      "Share a finished Work and let it draw conversation — when others comment on your dish, Spirit returns to its maker.",
  },
  chat_joined: {
    type: "chat_joined",
    tokenType: "Spirit",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 2,
    requiresTarget: true,
    hints: [
      "You took a seat beneath the transit",
      "The table under this sky welcomes you",
    ],
    description:
      "Take a seat at a transit table when the sky calls your chart to it.",
  },
  surface_discovered: {
    type: "surface_discovered",
    tokenType: "Substance",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 4,
    requiresTarget: true,
    hints: [
      "A new chamber of the kitchen, unlocked",
      "Substance rewards the explorer",
      "The map grows as you walk it",
    ],
    description:
      "Cross the threshold of a chamber of the kitchen you have never entered.",
  },
  work_resonated: {
    type: "work_resonated",
    tokenType: "Spirit",
    baseAmount: 1,
    dedupe: "ever",
    dailyCap: 3,
    requiresTarget: true,
    hints: [
      "Your work found its witnesses",
      "The commons tasted what you made",
      "A dish shared returns as Spirit",
    ],
    description:
      "Share a finished Work and let it resonate — when others spark to your dish, Spirit returns to its maker.",
  },
  list_conjured: {
    type: "list_conjured",
    tokenType: "Substance",
    baseAmount: 1,
    dedupe: "daily",
    dailyCap: 2,
    requiresTarget: true,
    hints: [
      "Provisions summoned to the door",
      "The pantry hears the call",
      "Substance follows a well-made list",
    ],
    description:
      "Conjure an ingredient order from a recipe or menu — the market answers those who prepare.",
  },
  table_toasted: {
    type: "table_toasted",
    tokenType: "Spirit",
    baseAmount: 1,
    dedupe: "ever",
    dailyCap: 2,
    requiresTarget: true,
    hints: [
      "Your voice joined the table's",
      "A word offered to the gathering",
      "Spirit stirs where the table speaks",
    ],
    description:
      "Speak at a live table — the first word you offer its gathering carries Spirit.",
  },
  dm_thread_started: {
    type: "dm_thread_started",
    tokenType: "Spirit",
    baseAmount: 1,
    dedupe: "ever",
    dailyCap: 2,
    requiresTarget: true,
    hints: [
      "A thread now runs both ways",
      "Two charts in conversation",
      "Spirit passes when a reply returns",
    ],
    description:
      "Begin a true exchange with a companion — Spirit flows once a message is answered.",
  },
  follow_made: {
    type: "follow_made",
    tokenType: "Spirit",
    baseAmount: 0.5,
    dedupe: "ever",
    dailyCap: 5,
    requiresTarget: true,
    hints: [
      "A thread tied between charts",
      "You chose a fellow traveler of the sky",
    ],
    description:
      "Tie a thread to another practitioner's chart — Spirit gathers along the lines we choose to follow.",
  },
  first_follower_gained: {
    type: "first_follower_gained",
    tokenType: "Spirit",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 1,
    requiresTarget: false,
    hints: [
      "Your table has found its first witness",
      "Someone now walks by your light",
    ],
    description:
      "The moment your work gains its first witness — a follower ties the first thread to your chart.",
  },
  visage_revealed: {
    type: "visage_revealed",
    tokenType: "Matter",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 1,
    requiresTarget: false,
    hints: [
      "The alchemist steps from behind the sigil",
      "A face given to the Work",
    ],
    description:
      "Reveal your visage — set a true likeness where the sigil stood.",
  },
  transmutation_shared: {
    type: "transmutation_shared",
    // A trade is flow between two vessels — Water's coin. It also means the
    // bonus lands on an axis other than the social acts' Spirit.
    tokenType: "Essence",
    baseAmount: 1,
    // Once per trading PARTNER per day (the target is the partner's id), and
    // at most three partners a day: two accounts trading back and forth earn
    // one bonus a day, not one per trade.
    dedupe: "daily",
    dailyCap: 3,
    requiresTarget: true,
    hints: [
      "Two vessels, each filled from the other",
      "What you lacked arrived from a fellow's surplus",
      "The Circle turns when coins change hands",
      "An exchange completed — both charts richer for it",
    ],
    description:
      "Complete a trade in the Transmutation Circle — each practitioner sends the other the coin they lack, and Essence flows to both.",
  },
  vessel_experiment_completed: {
    type: "vessel_experiment_completed",
    tokenType: "Matter",
    baseAmount: 2,
    dedupe: "ever",
    dailyCap: 2,
    requiresTarget: true,
    hints: [
      "The sealed vessel yielded its measure in Matter",
      "An Inception Chart logged is a method preserved",
    ],
    description:
      "Complete and seal a chart-stamped Vas Hermeticum Vessel Experiment dossier.",
  },
};

/**
 * Practices that only SERVER code may recognize (via practiceRewardService
 * directly) — they hinge on a real data transition the server observes (e.g.
 * made_it flipping false→true). The public /api/economy/practice door rejects
 * them so a bare POST can't fake a cooked dish.
 */
export const SERVER_ONLY_PRACTICES: ReadonlySet<PracticeType> = new Set([
  "cooked_recipe",
  "photo_added",
  // Both sides of a reaction are recognized inside POST /api/feed/react —
  // the reaction ROW is the proof, a bare practice POST is not.
  "feed_reaction",
  "work_resonated",
  // Both sides of a comment are recognized inside POST /api/feed/comments —
  // the comment ROW is the proof, a bare practice POST is not.
  "comment_posted",
  "work_discussed",
  // Chat practices hinge on a real message landing in Postgres, recognized
  // inside the send pipeline — a bare practice POST can't fake a table toast
  // or a two-way DM thread.
  "table_toasted",
  "dm_thread_started",
  // Both sides of a follow are recognized inside POST /api/follows —
  // the follows ROW is the proof (created === true), a bare POST is not.
  "follow_made",
  "first_follower_gained",
  // Recognized inside POST /api/user/avatar — the avatar_url write is the proof.
  "visage_revealed",
  // Recognized by transmutationService after a fill commits — the filled
  // transmutation_offers row and its four ledger rows are the proof.
  "transmutation_shared",
  // Recognized inside PATCH /api/experiments/[id] on first transition to completed.
  "vessel_experiment_completed",
]);

/**
 * Surfaces eligible for the once-ever discovery reward, keyed by the route's
 * first path segment (an allowlist so a client can't invent infinite
 * "surfaces"). Keep in sync with src/app's navigable top-level routes.
 */
export const DISCOVERABLE_SURFACES = new Set([
  "cuisines",
  "restaurants",
  "cosmic-recipe",
  "recipe-builder",
  "lab",
  "lab-book",
  "sauces",
  "cooking-methods",
  "planetary-chart",
  "feed",
  "shop",
  "account",
  "quantities",
  "menu-planner",
  "ingredients",
  "commensal",
  "tables",
  "pantry",
  "birth-chart",
  "grimoire",
]);

/** Deterministic hint rotation — stable per (user, day) so retries repeat the line. */
export function pickHint(def: PracticeDefinition, userId: string, dayKey: string): string {
  let h = 0;
  const s = `${userId}:${def.type}:${dayKey}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const hint = def.hints[h % def.hints.length];
  if (hint === undefined) {
    throw new Error(`practices: no hints defined for ${def.type}`);
  }
  return hint;
}
