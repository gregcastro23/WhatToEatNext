/**
 * Ingredient → recipes that use it, built from recipe ingredient lines
 * (plan §4.3). Recipe ids are whatever the catalog passed in. The loader passes
 * the live catalog, so every id resolves on /recipes/[recipeId] (D1).
 */
import { matchPrepNoteLead } from "./prepNotes";
import { normalizeText, type NormalizedText } from "./text";
import type { RecipeRecord } from "./types";

export interface ResolvedIngredientKey {
  key: string;
  derived: boolean;
}

export interface RecipeUse {
  recipeId: string;
  /** Only named as one side of an "X or Y" line, never as a required line. */
  alternative: boolean;
  /** Only named via a derived product ("peanut butter" → peanuts, "corn flour" → corn). */
  derived: boolean;
  /** The ingredient's name appears in the recipe's title ("Spinach Pasta"). */
  inTitle: boolean;
}

/** Maps free text (a recipe line, or one side of it) to catalog key(s). */
export interface IngredientKeyResolver {
  (text: string): string | null | ResolvedIngredientKey | readonly ResolvedIngredientKey[];
  /** Ruling 10: true when `text` directly names a catalog card, key, alias, or synonym. */
  readonly isExact?: (text: string) => boolean;
}

export interface LineKeys {
  keys: string[];
  alternative: boolean;
  derived: string[];
}

const ALTERNATIVE_AND_OR = /^\s+and\/or\s+/i;
const ALTERNATIVE_OR = /^\s+or\s+/i;
const LIST_SPLIT = /^,\s*/;
const AND_AMP_SPLIT = /^(?:\s+and\s+|\s+&\s+)/i;
const LEADING_CONJ = /^(?:and|&)\s+/i;
const DIGIT_RE = /\d/;

/**
 * Split `text` on `separator` only outside `(...)` so parenthetical
 * alternatives like `"firm cooking apples (braeburn or cox)"` stay one line (Ruling 15).
 */
export function splitOutsideParens(text: string, separator: RegExp): string[] {
  const anchored = separator.source.startsWith("^")
    ? separator
    : new RegExp(`^(?:${separator.source})`, separator.flags.replace(/[gy]/g, ""));
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      if (depth > 0) depth -= 1;
      continue;
    }
    if (depth !== 0) continue;
    const match = text.slice(i).match(anchored);
    if (match?.index !== 0 || match[0].length === 0) continue;
    const piece = text.slice(start, i).trim();
    if (piece) parts.push(piece);
    i += match[0].length - 1;
    start = i + 1;
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function alternativeSeparatorLength(line: string, index: number): number {
  const ch = line[index];
  if (ch === "/") {
    const prev = line[index - 1] ?? "";
    const next = line[index + 1] ?? "";
    return DIGIT_RE.test(prev) && DIGIT_RE.test(next) ? 0 : 1;
  }
  const rest = line.slice(index);
  return rest.match(ALTERNATIVE_AND_OR)?.[0].length ?? rest.match(ALTERNATIVE_OR)?.[0].length ?? 0;
}

/**
 * Split alternative separators (`and/or`, `or`, non-fraction `/`) outside `(...)`
 * so `"tomato sauce/vinegar"` and `"shiitake and/or cremini"` are alternatives (Ruling 11).
 */
export function splitAlternativeSides(line: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      if (depth > 0) depth -= 1;
      continue;
    }
    if (depth !== 0) continue;
    const sepLen = alternativeSeparatorLength(line, i);
    if (sepLen === 0) continue;
    const piece = line.slice(start, i).trim();
    if (piece) parts.push(piece);
    i += sepLen - 1;
    start = i + 1;
  }
  const tail = line.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function normalizeResolved(
  resolved: ReturnType<IngredientKeyResolver>,
): readonly ResolvedIngredientKey[] {
  if (resolved === null) return [];
  if (typeof resolved === "string") return [{ key: resolved, derived: false }];
  if ("key" in resolved) return [resolved];
  return resolved;
}

function stripTrailingPrepClauses(
  commaSegs: string[],
  keyOf: IngredientKeyResolver,
): boolean {
  let dropped = false;
  while (commaSegs.length > 1) {
    const tail = commaSegs[commaSegs.length - 1];
    if (!tail || LEADING_CONJ.test(tail)) break;
    if (matchPrepNoteLead(tail) !== null || normalizeResolved(keyOf(tail)).length === 0) {
      commaSegs.pop();
      dropped = true;
    } else {
      break;
    }
  }
  return dropped;
}

function expandListSegments(commaSegs: readonly string[], keyOf: IngredientKeyResolver): string[] {
  const segments: string[] = [];
  for (const seg of commaSegs) {
    const cleaned = seg.replace(LEADING_CONJ, "").trim();
    if (!cleaned) continue;
    if (keyOf.isExact?.(cleaned) === true) {
      segments.push(cleaned);
    } else {
      segments.push(...splitOutsideParens(cleaned, AND_AMP_SPLIT));
    }
  }
  return segments;
}

function resolveListSide(
  side: string,
  keyOf: IngredientKeyResolver,
): readonly ResolvedIngredientKey[] {
  if (keyOf.isExact?.(side) === true) return normalizeResolved(keyOf(side));

  const commaSegs = splitOutsideParens(side, LIST_SPLIT);
  const droppedTrailing = commaSegs.length > 1 && stripTrailingPrepClauses(commaSegs, keyOf);
  const segments = expandListSegments(commaSegs, keyOf);

  if (segments.length <= 1) {
    const [remaining] = segments;
    if (droppedTrailing && remaining) {
      const narrowed = normalizeResolved(keyOf(remaining));
      if (narrowed.length > 0) return narrowed;
    }
    return normalizeResolved(keyOf(side));
  }

  const resolved = segments.map((segment) => normalizeResolved(keyOf(segment)));
  const allResolved = resolved.every((entries) => entries.length > 0);
  const hasGenericJuice = resolved.some((entries) => entries.length === 1 && entries[0]?.key === "juice");
  if (allResolved && !hasGenericJuice) return resolved.flat();

  if (droppedTrailing) {
    const narrowed = normalizeResolved(keyOf(commaSegs.join(", ")));
    if (narrowed.length > 0) return narrowed;
  }
  return normalizeResolved(keyOf(side));
}

function aggregateEntries(entries: readonly ResolvedIngredientKey[]): Omit<LineKeys, "alternative"> {
  const byKey = new Map<string, boolean>();
  for (const entry of entries) {
    const prior = byKey.get(entry.key);
    // Direct attribution on the same line overrides derived attribution.
    byKey.set(entry.key, prior === undefined ? entry.derived : prior && entry.derived);
  }
  const keys = [...byKey.keys()];
  const derived = keys.filter((key) => byKey.get(key) === true);
  return { keys, derived };
}

/**
 * Catalog keys one recipe line names; every key of an alternative (`or` / `and/or`
 * / `/`) line is an alternative, multi-item lists split per Rulings 9–11 & 21,
 * and keys only attributed via derived heads carry `derived`.
 */
export function keysForLine(line: string, keyOf: IngredientKeyResolver): LineKeys {
  if (keyOf.isExact?.(line) === true) {
    return { ...aggregateEntries(normalizeResolved(keyOf(line))), alternative: false };
  }
  const sides = splitAlternativeSides(line);
  const alternative = sides.length > 1;
  const entries = sides.flatMap((side) => resolveListSide(side, keyOf));
  return { ...aggregateEntries(entries), alternative };
}

/** Whole-word (stemmed) containment: "Spinach Pasta" mentions spinach. */
export function titleMentions(title: NormalizedText, ingredientName: string): boolean {
  const { stemmed } = normalizeText(ingredientName);
  return stemmed !== "" && ` ${title.stemmed} `.includes(` ${stemmed} `);
}

function tierOfUse(use: Pick<RecipeUse, "alternative" | "derived">): number {
  return Number(use.alternative) * 2 + Number(use.derived);
}

export function buildRecipeIngredientIndex(
  recipes: readonly RecipeRecord[],
  keyOf: IngredientKeyResolver,
  ingredientName: (key: string) => string,
): Map<string, RecipeUse[]> {
  const byKey = new Map<string, Map<string, RecipeUse>>();
  for (const recipe of recipes) {
    const title = normalizeText(recipe.name);
    for (const line of recipe.ingredientLines) {
      const { keys, alternative, derived } = keysForLine(line, keyOf);
      const derivedSet = new Set(derived);
      for (const key of keys) {
        const uses = byKey.get(key) ?? new Map<string, RecipeUse>();
        const candidate: RecipeUse = {
          recipeId: recipe.id,
          alternative,
          derived: derivedSet.has(key),
          inTitle: titleMentions(title, ingredientName(key)),
        };
        const prior = uses.get(recipe.id);
        uses.set(
          recipe.id,
          prior && tierOfUse(prior) <= tierOfUse(candidate) ? prior : candidate,
        );
        byKey.set(key, uses);
      }
    }
  }
  return new Map([...byKey].map(([key, uses]) => [key, [...uses.values()]]));
}

/**
 * Title mentions first, then required direct before required derived, then
 * alternative direct before alternative derived, then name A→Z (Ruling 12).
 */
export function rankRecipeUses(
  uses: readonly RecipeUse[],
  recipeName: (id: string) => string,
): RecipeUse[] {
  return [...uses].sort(
    (a, b) =>
      Number(b.inTitle) - Number(a.inTitle) ||
      tierOfUse(a) - tierOfUse(b) ||
      recipeName(a.recipeId).localeCompare(recipeName(b.recipeId)),
  );
}
