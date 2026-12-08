/**
 * Curated trailing prep-note stoplist for reverse-index list disambiguation
 * (docs/plans/reverse-index-rulings.md Rulings 17 & 21).
 *
 * A trailing comma-introduced segment is dropped as a prep note when it
 * resolves to no catalog card OR begins with a lead phrase here (e.g.
 * "chicken, marinated in yogurt" -> chicken only; "aged napa cabbage kimchi,
 * with juice" -> kimchi only). "fresh" and "dried" are intentionally absent
 * because they lead real ingredient names ("salt, fresh thyme").
 */
import { normalizeText } from "./text";

export type PrepNoteScope = "corpus" | "ruling";

export interface PrepNoteLead {
  /** Lowercase folded prefix that marks a comma-introduced trailing prep note. */
  lead: string;
  /**
   * "corpus" rows must match a live static-corpus trailing comma segment
   * (Ruling 17 stale-row check); "ruling" rows are named Ruling 21 tie-breakers
   * pinned by unit fixtures.
   */
  scope: PrepNoteScope;
  basis: string;
}

export const PREP_NOTE_LEADS: readonly PrepNoteLead[] = [
  {
    lead: "minced",
    scope: "corpus",
    basis: "Ruling 21(2): preparation cut descriptor in trailing comma notes (e.g. garlic, minced)",
  },
  {
    lead: "chopped",
    scope: "corpus",
    basis: "Ruling 21(2): preparation cut descriptor in trailing comma notes (e.g. fresh oregano, chopped)",
  },
  {
    lead: "diced",
    scope: "corpus",
    basis: "Ruling 21(2): preparation cut descriptor in trailing comma notes (e.g. fresh mango, diced)",
  },
  {
    lead: "grated",
    scope: "corpus",
    basis: "Ruling 21(2): preparation form descriptor in trailing comma notes (e.g. parmigiano-reggiano, grated)",
  },
  {
    lead: "softened",
    scope: "corpus",
    basis: "Ruling 21(2): temperature/state descriptor in trailing comma notes (e.g. unsalted butter, softened)",
  },
  {
    lead: "melted",
    scope: "corpus",
    basis: "Ruling 21(2): temperature/state descriptor in trailing comma notes (e.g. unsalted butter, melted)",
  },
  {
    lead: "cut",
    scope: "corpus",
    basis: "Ruling 21(2): cut instruction tie-breaker (e.g. chicken (3-4 lbs), cut into pieces)",
  },
  {
    lead: "juiced",
    scope: "corpus",
    basis: "Ruling 21(2): extraction instruction in trailing comma notes (e.g. orange, juiced with peel halved)",
  },
  {
    lead: "with",
    scope: "corpus",
    basis: "Ruling 21(2): accompaniment note tie-breaker preventing generic juice split (aged napa cabbage kimchi, with juice)",
  },
  {
    lead: "for",
    scope: "corpus",
    basis: "Ruling 21(2): usage purpose clause in trailing comma notes (e.g. oregano oil, for finishing)",
  },
  {
    lead: "freshly",
    scope: "corpus",
    basis: "Ruling 21(2): adverbial prep qualifier (e.g. black pepper, freshly cracked; never matches 'fresh thyme')",
  },
  {
    lead: "finely",
    scope: "corpus",
    basis: "Ruling 21(2): adverbial cut qualifier in trailing comma notes (e.g. carrot, finely diced)",
  },
  {
    lead: "sliced",
    scope: "ruling",
    basis: "Ruling 21(2): named prep marker preventing false splits on trailing 'sliced with ...' notes",
  },
  {
    lead: "crushed",
    scope: "ruling",
    basis: "Ruling 21(2): named prep marker preventing false splits on trailing 'crushed with ...' notes",
  },
  {
    lead: "peeled",
    scope: "ruling",
    basis: "Ruling 21(2): named prep marker in trailing comma notes (e.g. tomatoes, peeled and seeded)",
  },
  {
    lead: "marinated",
    scope: "ruling",
    basis: "Ruling 21(2): named tie-breaker preventing marinade food leaks (chicken, marinated in yogurt -> chicken)",
  },
  {
    lead: "to taste",
    scope: "ruling",
    basis: "Ruling 21(2): named seasoning/prep marker in trailing comma notes",
  },
];

export function matchPrepNoteLead(segment: string): PrepNoteLead | null {
  const { folded } = normalizeText(segment);
  if (!folded) return null;
  for (const entry of PREP_NOTE_LEADS) {
    if (folded === entry.lead || folded.startsWith(`${entry.lead} `)) {
      return entry;
    }
  }
  return null;
}
