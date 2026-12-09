import { isPlainObject, readFiniteNumber, readString } from "@/lib/api/parsers/wirePrimitives";
import { clampTarget, initialSession, type QuizSessionState } from "./session";
import {
  QUESTION_FACETS,
  type AllergenKey,
  type ChoiceEffect,
  type DietKey,
  type QuestionFacet,
  type QuestionFormat,
  type QuizChoice,
  type QuizQuestion,
  type QuizRules,
} from "./types";

export const QUIZ_STORAGE_KEY = "alchm:quiz:v3";
/** The previous quiz's draft; only its dietary rules are carried forward. */
export const LEGACY_V2_KEY = "alchm:quiz:v2";

const DIETS: readonly DietKey[] = ["vegetarian", "vegan", "pescatarian"];
const ALLERGENS: readonly AllergenKey[] = [
  "gluten", "dairy", "eggs", "soy", "peanuts", "tree-nuts", "sesame", "fish", "shellfish",
];
const FORMATS: readonly QuestionFormat[] = [
  "choice", "multi", "versus", "slider", "rapid", "duel", "sky",
];

function isDiet(v: unknown): v is DietKey {
  return typeof v === "string" && DIETS.some((d) => d === v);
}

function isAllergen(v: unknown): v is AllergenKey {
  return typeof v === "string" && ALLERGENS.some((a) => a === v);
}

function isFormat(v: unknown): v is QuestionFormat {
  return typeof v === "string" && FORMATS.some((f) => f === v);
}

function isFacet(v: unknown): v is QuestionFacet {
  return typeof v === "string" && QUESTION_FACETS.some((f) => f === v);
}

function parseFiniteMap(raw: unknown): Record<string, number> | null {
  if (!isPlainObject(raw)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = readFiniteNumber(v);
    if (n === undefined) return null;
    out[k] = n;
  }
  return out;
}

function parseStrictStrings(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return null;
    out.push(item);
  }
  return out;
}

function parseEffect(raw: unknown): ChoiceEffect | null {
  if (!isPlainObject(raw)) return null;
  const effect: ChoiceEffect = {};
  for (const key of ["leans", "groups", "families", "courses", "like"] as const) {
    if (raw[key] !== undefined) {
      const m = parseFiniteMap(raw[key]);
      if (!m) return null;
      effect[key] = m;
    }
  }
  if (raw.excludeGroups !== undefined) {
    const groups = parseStrictStrings(raw.excludeGroups);
    if (!groups) return null;
    effect.excludeGroups = groups;
  }
  if (raw.maxMinutes !== undefined) {
    const mins = readFiniteNumber(raw.maxMinutes);
    if (mins === undefined || mins <= 0) return null;
    effect.maxMinutes = mins;
  }
  if (raw.servings !== undefined) {
    const sv = readFiniteNumber(raw.servings);
    if (sv === undefined || !Number.isInteger(sv) || sv <= 0) return null;
    effect.servings = sv;
  }
  return effect;
}

function parseChoice(raw: unknown): QuizChoice | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const label = readString(raw.label);
  const effect = parseEffect(raw.effect);
  if (id === undefined || label === undefined || !effect) return null;
  const choice: QuizChoice = { id, label, effect };
  if (raw.sub !== undefined) {
    if (typeof raw.sub !== "string") return null;
    choice.sub = raw.sub;
  }
  if (raw.emoji !== undefined) {
    if (typeof raw.emoji !== "string") return null;
    choice.emoji = raw.emoji;
  }
  if (raw.neutral !== undefined) {
    if (typeof raw.neutral !== "boolean") return null;
    choice.neutral = raw.neutral;
  }
  if (raw.exclusive !== undefined) {
    if (typeof raw.exclusive !== "boolean") return null;
    choice.exclusive = raw.exclusive;
  }
  if (raw.hiddenFor !== undefined) {
    if (!Array.isArray(raw.hiddenFor)) return null;
    const diets: DietKey[] = [];
    for (const d of raw.hiddenFor) {
      if (!isDiet(d)) return null;
      diets.push(d);
    }
    choice.hiddenFor = diets;
  }
  if (raw.item !== undefined) {
    if (typeof raw.item !== "string") return null;
    choice.item = raw.item;
  }
  return choice;
}

function parseQuestion(raw: unknown): QuizQuestion | null {
  if (!isPlainObject(raw)) return null;
  const id = readString(raw.id);
  const { format, facet } = raw;
  const eyebrow = readString(raw.eyebrow);
  const prompt = readString(raw.prompt);
  if (
    id === undefined ||
    !isFormat(format) ||
    !isFacet(facet) ||
    eyebrow === undefined ||
    prompt === undefined ||
    !Array.isArray(raw.choices) ||
    raw.choices.length === 0
  ) {
    return null;
  }
  const choices: QuizChoice[] = [];
  for (const item of raw.choices) {
    const c = parseChoice(item);
    if (!c) return null;
    choices.push(c);
  }
  const q: QuizQuestion = { id, format, facet, eyebrow, prompt, choices };
  if (raw.sub !== undefined) {
    if (typeof raw.sub !== "string") return null;
    q.sub = raw.sub;
  }
  if (raw.glyph !== undefined) {
    if (typeof raw.glyph !== "string") return null;
    q.glyph = raw.glyph;
  }
  return q;
}

function parseRules(raw: unknown): QuizRules | null {
  if (!isPlainObject(raw)) return null;
  const { diet: rawDiet, allergens: rawAllergens } = raw;
  if (!Array.isArray(rawAllergens)) return null;
  let diet: DietKey | null;
  if (rawDiet === null) diet = null;
  else if (isDiet(rawDiet)) diet = rawDiet;
  else return null;
  const allergens: AllergenKey[] = [];
  for (const a of rawAllergens) {
    if (!isAllergen(a)) return null;
    allergens.push(a);
  }
  return { diet, allergens };
}

function parseAnswersRecord(raw: unknown): Record<string, string[]> | null {
  if (!isPlainObject(raw)) return null;
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw)) {
    const arr = parseStrictStrings(v);
    if (!arr) return null;
    out[k] = arr;
  }
  return out;
}

function parseAskedList(raw: unknown): QuizQuestion[] | null {
  if (!Array.isArray(raw)) return null;
  const asked: QuizQuestion[] = [];
  for (const qRaw of raw) {
    const q = parseQuestion(qRaw);
    if (!q) return null;
    asked.push(q);
  }
  return asked;
}

function parseSessionSummary(
  raw: unknown,
): { ok: true; value: { name: string; emoji: string } | null } | { ok: false } {
  if (raw === null) return { ok: true, value: null };
  if (!isPlainObject(raw)) return { ok: false };
  const name = readString(raw.name);
  const emoji = readString(raw.emoji);
  if (name === undefined || emoji === undefined) return { ok: false };
  return { ok: true, value: { name, emoji } };
}

function readNonNegativeInt(raw: unknown): number | undefined {
  const n = readFiniteNumber(raw);
  return n !== undefined && Number.isInteger(n) && n >= 0 ? n : undefined;
}

function readSignedInt(raw: unknown): number | undefined {
  const n = readFiniteNumber(raw);
  return n !== undefined && Number.isInteger(n) ? n : undefined;
}

function isQuizPhase(raw: unknown): raw is "setup" | "asking" | "result" {
  return raw === "setup" || raw === "asking" || raw === "result";
}

export function parseSession(raw: string): QuizSessionState | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!isPlainObject(data)) return null;
    const { version, phase, asked: rawAsked, summary: rawSummary } = data;
    if (version !== 3 || !isQuizPhase(phase)) return null;
    const target = readFiniteNumber(data.target);
    const seed = readSignedInt(data.seed);
    const cursor = readNonNegativeInt(data.cursor);
    const rules = parseRules(data.rules);
    const answers = parseAnswersRecord(data.answers);
    const asked = parseAskedList(rawAsked);
    const summaryRes = parseSessionSummary(rawSummary);
    if (
      target === undefined ||
      seed === undefined ||
      cursor === undefined ||
      !rules ||
      !answers ||
      !asked ||
      !summaryRes.ok
    ) {
      return null;
    }
    return {
      ...initialSession,
      hydrated: true,
      phase,
      target: clampTarget(target),
      seed,
      rules,
      asked,
      answers,
      cursor: Math.min(cursor, asked.length),
      summary: summaryRes.value,
    };
  } catch {
    return null;
  }
}

export function serializeSession(state: QuizSessionState): string {
  const { phase, target, seed, rules, asked, answers, cursor, summary } = state;
  return JSON.stringify({ version: 3, phase, target, seed, rules, asked, answers, cursor, summary });
}

/** Dietary rules from the previous quiz's draft, so returning diners keep them. */
export function rulesFromLegacyDraft(raw: string): QuizRules | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    const answers = parseAnswersRecord(parsed.answers);
    if (!answers) return null;
    const diet = DIETS.find((value) => value === answers.diet?.[0]) ?? null;
    const allergens = ALLERGENS.filter((value) => answers.allergens?.includes(value));
    return diet || allergens.length ? { diet, allergens } : null;
  } catch {
    return null;
  }
}
