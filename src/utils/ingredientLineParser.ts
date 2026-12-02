/**
 * Free-Text Ingredient Line Parser & Normalization Helpers
 */

import {
  IRREGULAR_PLURALS,
  POST_MODIFIER_WORDS,
  PREP_WORDS,
  STOCK_BASE_MODIFIERS,
  TRANSFORMATIVE_HEADS,
  UNICODE_FRACTIONS,
  UNIT_WORDS,
} from "./ingredientResolutionData";

export interface ParsedIngredientLine {
  raw: string;
  quantity: string | null;
  unit: string | null;
  item: string;
  parentheticals: string[];
  prepNotes: string[];
  alternatives: string[];
}

export interface SharedHeadAnalysis {
  readings: string[];
  hasTransformativeSharedHead: boolean;
}

const LEADING_QTY_UNIT_RE =
  /^\s*[-•*]?\s*((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?)\s*(?:\([^)]*\)\s*)?([a-zA-Z]+)?\b/i;

const LEADING_QTY_ONLY_RE =
  /^\s*[-•*]?\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?\s*(?:\([^)]*\)\s*)?/i;

function expandUnicodeFractions(input: string): string {
  let out = input;
  for (const [glyph, replacement] of Object.entries(UNICODE_FRACTIONS)) {
    if (out.includes(glyph)) out = out.split(glyph).join(replacement);
  }
  return out;
}

/** Normalize an ingredient string to lowercase ASCII tokens separated by single spaces. */
export function normName(s: string): string {
  return expandUnicodeFractions(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/_/g, " ")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip a leading quantity + optional parenthetical size + optional unit. */
export function stripLeadingQuantity(s: string): string {
  const expanded = expandUnicodeFractions(s).trim();
  const match = expanded.match(LEADING_QTY_UNIT_RE);
  if (!match) return expanded;

  const [fullMatch] = match;
  const maybeUnit = match[2]?.toLowerCase();
  if (maybeUnit && UNIT_WORDS.has(maybeUnit)) {
    return expanded.slice(fullMatch.length).replace(/^\s*of\b\s*/i, " ").trim();
  }
  const qtyOnly = expanded.match(LEADING_QTY_ONLY_RE);
  if (qtyOnly) {
    return expanded.slice(qtyOnly[0].length).replace(/^\s*of\b\s*/i, " ").trim();
  }
  return expanded;
}

/** Singularize an English culinary noun token cleanly without mangling words like "couscous". */
export function singularizeWord(w: string): string {
  const irregular = IRREGULAR_PLURALS[w];
  if (irregular) return irregular;
  if (w.length <= 3) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ves")) return `${w.slice(0, -3)}f`;
  if (w.endsWith("oes")) return w.slice(0, -2);
  if (/(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

function stripPostModifiers(words: string[]): string[] {
  const cut = words.findIndex((w, idx) => idx > 0 && POST_MODIFIER_WORDS.has(w));
  return cut === -1 ? words : words.slice(0, cut);
}

/** Extract cleaned, singularized food noun tokens from a free-text ingredient phrase. */
export function coreTokens(name: string): string[] {
  const outsideParens = name.replace(/\([^)]*\)/g, " ").trim();
  const source = outsideParens || name;
  let targetSource = source;
  if (source.includes(",") && !/,\s*or\b/i.test(source)) {
    const firstClause = source.split(",")[0] ?? source;
    const firstFoodWords = normName(stripLeadingQuantity(firstClause))
      .split(" ")
      .filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w) && !UNIT_WORDS.has(w));
    if (firstFoodWords.length > 0) targetSource = firstClause;
  }

  let base = normName(stripLeadingQuantity(targetSource));
  base = (base.split(/\b(?:or)\b/)[0] ?? base).trim();
  const rawWords = stripPostModifiers(base.split(" ").filter(Boolean));
  const nonPrep = rawWords.filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w));
  const nonUnit = nonPrep.filter((w) => !UNIT_WORDS.has(w));
  return (nonUnit.length > 0 ? nonUnit : nonPrep).map(singularizeWord);
}

function splitQuantityAndUnit(withoutParens: string): {
  quantity: string | null;
  unit: string | null;
  body: string;
} {
  let quantity: string | null = null;
  let unit: string | null = null;
  let body = withoutParens;
  const match = withoutParens.match(LEADING_QTY_UNIT_RE);
  if (!match) return { quantity, unit, body };

  quantity = match[1]?.trim() ?? null;
  const candidateUnit = match[2]?.toLowerCase() ?? null;
  if (candidateUnit && UNIT_WORDS.has(candidateUnit)) {
    unit = candidateUnit;
    body = withoutParens.slice(match[0].length).replace(/^\s*of\b\s*/i, "").trim();
  } else {
    const qtyPrefix = withoutParens.match(LEADING_QTY_ONLY_RE);
    if (qtyPrefix) body = withoutParens.slice(qtyPrefix[0].length).replace(/^\s*of\b\s*/i, "").trim();
  }
  return { quantity, unit, body };
}

function splitPostCommaPrep(body: string): { item: string; prepNotes: string[] } {
  if (!body.includes(",") || /,\s*or\b/i.test(body)) return { item: body, prepNotes: [] };
  const [head = "", ...rest] = body.split(",");
  const headFood = normName(head)
    .split(" ")
    .filter((w) => w && !/^\d+$/.test(w) && !PREP_WORDS.has(w) && !UNIT_WORDS.has(w));
  if (!head.trim() || headFood.length === 0) return { item: body, prepNotes: [] };
  return {
    item: head.trim(),
    prepNotes: rest.map((r) => r.trim()).filter(Boolean),
  };
}

/** Parse a recipe ingredient line into quantity, unit, core item, notes, and `or` alternatives. */
export function parseIngredientLine(raw: string): ParsedIngredientLine {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { raw: "", quantity: null, unit: null, item: "", parentheticals: [], prepNotes: [], alternatives: [] };
  }
  const expanded = expandUnicodeFractions(trimmed);
  const parentheticals: string[] = [];
  expanded.replace(/\(([^)]+)\)/g, (_, inner: string) => {
    const cleanInner = inner.trim();
    if (cleanInner) parentheticals.push(cleanInner);
    return "";
  });
  const withoutParens = expanded.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const { quantity, unit, body } = splitQuantityAndUnit(withoutParens);
  const { item, prepNotes } = splitPostCommaPrep(body);
  const alternatives = item.split(/\s+or\s+/i).map((part) => stripLeadingQuantity(part).trim()).filter(Boolean);
  return { raw: trimmed, quantity, unit, item, parentheticals, prepNotes, alternatives };
}

/** Generate distributed shared-head alternative readings for `"X or Y <head>"` lines. */
export function analyzeSharedHead(name: string): SharedHeadAnalysis {
  const cleaned = normName(stripLeadingQuantity(name.replace(/\([^)]*\)/g, " ")));
  const [first = "", next] = cleaned.split(/\bor\b/);
  if (next === undefined || /^\s*\d/.test(next)) return { readings: [], hasTransformativeSharedHead: false };

  const phrase = stripPostModifiers(next.trim().split(" "));
  const head = phrase[phrase.length - 1];
  const phraseCore = coreTokens(phrase.join(" "));
  const firstTokens = coreTokens(first);
  if (!head || phraseCore.length === 0) return { readings: [], hasTransformativeSharedHead: false };

  const singHead = singularizeWord(head);
  if (firstTokens.length === 0) {
    if (phrase.length < 2) return { readings: [], hasTransformativeSharedHead: false };
    return {
      readings: [`${first} ${phrase.slice(1).join(" ")}`, phrase.slice(1).join(" ")],
      hasTransformativeSharedHead: TRANSFORMATIVE_HEADS.has(singHead) && phraseCore.length >= 2,
    };
  }
  if (phraseCore.length < 2 || firstTokens.includes(singHead)) {
    return { readings: [], hasTransformativeSharedHead: false };
  }
  const readings = Array.from({ length: phrase.length - 1 }, (_, i) => `${first} ${phrase.slice(i + 1).join(" ")}`);
  const [firstToken] = firstTokens;
  if ((singHead === "stock" || singHead === "broth") && firstTokens.length === 1 && firstToken && STOCK_BASE_MODIFIERS.has(firstToken)) {
    readings.push(phrase.join(" "));
  }
  return { readings, hasTransformativeSharedHead: false };
}
