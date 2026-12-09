/**
 * The quiz dish catalog: one compact record per meal-worthy recipe in the
 * static catalog, carrying COMPUTED features (see dishFeatures.ts). Shared by
 * the `/api/quiz/catalog` route (server) and the quiz engine (client).
 *
 * Pure runtime wire validator (zero client Zod footprint, zero type assertions).
 */

import { isPlainObject, readFiniteNumber, readString } from "@/lib/api/parsers/wirePrimitives";

export type FeatureKey =
  | "warmth" | "spice" | "richness" | "crunch" | "tender" | "brothy"
  | "fresh" | "umami" | "sweet" | "hearty" | "effort" | "adventure"
  | "smoky" | "aromatic" | "handheld" | "green";

/** Wire order of the feature array. Never reorder: clients decode by index. */
export const FEATURE_KEYS: readonly FeatureKey[] = [
  "warmth", "spice", "richness", "crunch", "tender", "brothy", "fresh", "umami",
  "sweet", "hearty", "effort", "adventure", "smoky", "aromatic", "handheld", "green",
];

export type FeatureVector = Record<FeatureKey, number>;

export type DietKey = "vegetarian" | "vegan" | "pescatarian";
export type AllergenKey =
  | "gluten" | "dairy" | "eggs" | "soy" | "peanuts"
  | "tree-nuts" | "sesame" | "fish" | "shellfish";
export type CourseKey = "breakfast" | "lunch" | "dinner" | "dessert";
export type CuisineFamily =
  | "east-asian" | "southeast-asian" | "south-asian" | "middle-eastern"
  | "mediterranean" | "eastern-european" | "latin-american" | "american"
  | "african" | "holistic" | "fusion";

const CUISINE_FAMILIES: readonly CuisineFamily[] = [
  "east-asian", "southeast-asian", "south-asian", "middle-eastern",
  "mediterranean", "eastern-european", "latin-american", "american",
  "african", "holistic", "fusion",
];
const COURSES: readonly CourseKey[] = ["breakfast", "lunch", "dinner", "dessert"];
const DIETS: readonly DietKey[] = ["vegetarian", "vegan", "pescatarian"];
const ALLERGENS: readonly AllergenKey[] = [
  "gluten", "dairy", "eggs", "soy", "peanuts", "tree-nuts", "sesame", "fish", "shellfish",
];

export interface ElementShares {
  Fire: number;
  Water: number;
  Earth: number;
  Air: number;
}

export interface QuizDish {
  id: string;
  name: string;
  cuisine: string;
  family: CuisineFamily;
  emoji: string;
  blurb: string;
  courses: readonly CourseKey[];
  seasons: readonly string[];
  minutes: number | null;
  servings: number | null;
  diets: readonly DietKey[];
  allergens: readonly AllergenKey[];
  /** Ingredient-group ids (dishLexicon INGREDIENT_GROUPS) named by the recipe. */
  groups: readonly string[];
  features: FeatureVector;
  /** The recipe's own elementalProperties, normalized to sum 1. */
  elements: ElementShares;
}

export interface DishWire {
  id: string;
  n: string;
  c: string;
  fam: CuisineFamily;
  e: string;
  b: string;
  co: CourseKey[];
  se: string[];
  m: number | null;
  sv: number | null;
  d: DietKey[];
  a: AllergenKey[];
  g: string[];
  f: number[];
  el: number[];
}

export interface QuizCatalogResponse {
  success: true;
  version: 1;
  generatedFrom: string;
  dishes: DishWire[];
}

function readEnumArray<T extends string>(raw: unknown, allowed: readonly T[]): T[] | null {
  if (!Array.isArray(raw)) return null;
  const out: T[] = [];
  for (const item of raw) {
    const match = typeof item === "string" ? allowed.find((a) => a === item) : undefined;
    if (!match) return null;
    out.push(match);
  }
  return out;
}

function readStrictStrings(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return null;
    out.push(item);
  }
  return out;
}

function readUnitVector(raw: unknown, expectedLen: number): number[] | null {
  if (!Array.isArray(raw) || raw.length !== expectedLen) return null;
  const out: number[] = [];
  for (const item of raw) {
    const n = readFiniteNumber(item);
    if (n === undefined || n < 0 || n > 1) return null;
    out.push(n);
  }
  return out;
}

function readNullableNumber(
  raw: unknown,
  minVal: number,
  strictPositive: boolean,
): { ok: true; value: number | null } | { ok: false } {
  if (raw === null) return { ok: true, value: null };
  const n = readFiniteNumber(raw);
  if (n === undefined) return { ok: false };
  if (strictPositive ? n <= minVal : n < minVal) return { ok: false };
  return { ok: true, value: n };
}

function readCuisineFamily(raw: unknown): CuisineFamily | undefined {
  return typeof raw === "string" ? CUISINE_FAMILIES.find((v) => v === raw) : undefined;
}

function parseDishStrings(
  raw: Record<string, unknown>,
): { id: string; n: string; c: string; e: string; b: string } | null {
  const id = readString(raw.id);
  const n = readString(raw.n);
  const c = readString(raw.c);
  const e = readString(raw.e);
  const b = readString(raw.b);
  if (!id || !n || c === undefined || e === undefined || b === undefined) return null;
  return { id, n, c, e, b };
}

function parseDishWire(raw: unknown): DishWire | null {
  if (!isPlainObject(raw)) return null;
  const strs = parseDishStrings(raw);
  const fam = readCuisineFamily(raw.fam);
  const co = readEnumArray(raw.co, COURSES);
  const se = readStrictStrings(raw.se);
  const d = readEnumArray(raw.d, DIETS);
  const a = readEnumArray(raw.a, ALLERGENS);
  const g = readStrictStrings(raw.g);
  const f = readUnitVector(raw.f, FEATURE_KEYS.length);
  const el = readUnitVector(raw.el, 4);
  const m = readNullableNumber(raw.m, 0, false);
  const sv = readNullableNumber(raw.sv, 0, true);
  if (!strs || !fam || !co || !se || !d || !a || !g || !f || !el || !m.ok || !sv.ok) {
    return null;
  }
  return {
    ...strs,
    fam,
    co,
    se,
    m: m.value,
    sv: sv.value,
    d,
    a,
    g,
    f,
    el,
  };
}

function parseCatalog(raw: unknown): QuizCatalogResponse | null {
  if (!isPlainObject(raw) || raw.success !== true || raw.version !== 1) return null;
  const generatedFrom = readString(raw.generatedFrom);
  if (generatedFrom === undefined || !Array.isArray(raw.dishes)) return null;
  const dishes: DishWire[] = [];
  for (const item of raw.dishes) {
    const parsed = parseDishWire(item);
    if (!parsed) return null;
    dishes.push(parsed);
  }
  return { success: true, version: 1, generatedFrom, dishes };
}

export const quizCatalogSchema = {
  parse(raw: unknown): QuizCatalogResponse {
    const parsed = parseCatalog(raw);
    if (!parsed) throw new Error("Invalid quiz catalog response payload");
    return parsed;
  },
  safeParse(
    raw: unknown,
  ): { success: true; data: QuizCatalogResponse } | { success: false; error: Error } {
    const data = parseCatalog(raw);
    return data
      ? { success: true, data }
      : { success: false, error: new Error("Invalid quiz catalog response payload") };
  },
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

export function encodeDish(dish: QuizDish): DishWire {
  return {
    id: dish.id,
    n: dish.name,
    c: dish.cuisine,
    fam: dish.family,
    e: dish.emoji,
    b: dish.blurb,
    co: [...dish.courses],
    se: [...dish.seasons],
    m: dish.minutes,
    sv: dish.servings,
    d: [...dish.diets],
    a: [...dish.allergens],
    g: [...dish.groups],
    f: FEATURE_KEYS.map((key) => round2(dish.features[key])),
    el: [dish.elements.Fire, dish.elements.Water, dish.elements.Earth, dish.elements.Air].map(round2),
  };
}

export function decodeDish(wire: DishWire): QuizDish {
  const features: FeatureVector = emptyFeatures();
  FEATURE_KEYS.forEach((key, index) => {
    features[key] = wire.f[index] ?? 0;
  });
  return {
    id: wire.id,
    name: wire.n,
    cuisine: wire.c,
    family: wire.fam,
    emoji: wire.e,
    blurb: wire.b,
    courses: wire.co,
    seasons: wire.se,
    minutes: wire.m,
    servings: wire.sv,
    diets: wire.d,
    allergens: wire.a,
    groups: wire.g,
    features,
    elements: {
      Fire: wire.el[0] ?? 0.25,
      Water: wire.el[1] ?? 0.25,
      Earth: wire.el[2] ?? 0.25,
      Air: wire.el[3] ?? 0.25,
    },
  };
}

export function emptyFeatures(): FeatureVector {
  return {
    warmth: 0, spice: 0, richness: 0, crunch: 0, tender: 0, brothy: 0,
    fresh: 0, umami: 0, sweet: 0, hearty: 0, effort: 0, adventure: 0,
    smoky: 0, aromatic: 0, handheld: 0, green: 0,
  };
}
