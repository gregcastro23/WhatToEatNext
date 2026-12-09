/**
 * The generated recipe catalogue file — public/data/baking-recipe-catalogue.json,
 * fetched by the lab when it opens —
 * its builder, and the pure runtime parser the lab reads it through.
 *
 * The builder is the defence: scripts/generate-baking-catalogue.ts runs it
 * over getServerRecipes(), and recipeCatalogue.test.ts fails whenever the
 * committed file is not exactly what it builds from today's served recipes,
 * so the catalogue cannot silently drift from the site.
 *
 * @file src/lib/baking/recipes/catalogueFile.ts
 */
import { isPlainObject, readFiniteNumber, readString } from "@/lib/api/parsers/wirePrimitives";
import type { Recipe } from "@/types/recipe";
import { selectSources, type SkippedRecipe } from "./selectSources";
import type { GoodCategory, RecipeSource, SourceLine } from "./sourceTypes";

export const GOOD_CATEGORIES: readonly [GoodCategory, ...GoodCategory[]] = [
  "bread",
  "enriched-bread",
  "flatbread",
  "quick-bread",
  "muffin",
  "biscuit-scone",
  "cookie",
  "bar",
  "cake",
  "cracker",
  "pastry",
  "pie-tart",
];

export interface CatalogueFile {
  /** How the file was made. */
  source: string;
  servedRecipes: number;
  /** Served recipes with no baking method: counted, not listed. */
  notBaked: number;
  sources: RecipeSource[];
  skipped: SkippedRecipe[];
}

function isGoodCategory(value: unknown): value is GoodCategory {
  return typeof value === "string" && GOOD_CATEGORIES.some((cat) => cat === value);
}

function isSkippedReason(value: unknown): value is SkippedRecipe["reason"] {
  return value === "no-structure-line" || value === "not-a-baked-good";
}

function readNullableFiniteNumber(value: unknown): number | null | undefined {
  if (value === null) return null;
  return readFiniteNumber(value);
}

function readNullableString(value: unknown): string | null | undefined {
  if (value === null) return null;
  return readString(value);
}

function parseLine(raw: unknown): SourceLine {
  if (!isPlainObject(raw)) throw new Error("Invalid baking catalogue line");
  const name = readString(raw.name);
  const amount = readFiniteNumber(raw.amount);
  const unit = readString(raw.unit);
  const notes = readNullableString(raw.notes);
  const { optional } = raw;
  if (
    name === undefined ||
    amount === undefined ||
    unit === undefined ||
    notes === undefined ||
    typeof optional !== "boolean"
  ) {
    throw new Error("Malformed baking catalogue ingredient line");
  }
  return { name, amount, unit, notes, optional };
}

function parseSource(raw: unknown): RecipeSource {
  if (!isPlainObject(raw)) throw new Error("Invalid baking catalogue source");
  const id = readString(raw.id);
  const name = readString(raw.name);
  const cuisine = readString(raw.cuisine);
  const { category } = raw;
  const servings = readNullableFiniteNumber(raw.servings);
  const cookMinutes = readNullableFiniteNumber(raw.cookMinutes);
  if (
    id === undefined ||
    name === undefined ||
    cuisine === undefined ||
    !isGoodCategory(category) ||
    servings === undefined ||
    cookMinutes === undefined ||
    !Array.isArray(raw.lines) ||
    !Array.isArray(raw.steps)
  ) {
    throw new Error("Malformed baking catalogue recipe source");
  }
  const steps: string[] = [];
  for (const step of raw.steps) {
    if (typeof step !== "string") throw new Error("Malformed baking recipe step");
    steps.push(step);
  }
  return {
    id,
    name,
    cuisine,
    category,
    servings,
    cookMinutes,
    lines: raw.lines.map(parseLine),
    steps,
  };
}

function parseSkipped(raw: unknown): SkippedRecipe {
  if (!isPlainObject(raw)) throw new Error("Invalid baking skipped recipe");
  const id = readString(raw.id);
  const name = readString(raw.name);
  const { reason } = raw;
  const structureShare = readNullableFiniteNumber(raw.structureShare);
  if (
    id === undefined ||
    name === undefined ||
    !isSkippedReason(reason) ||
    structureShare === undefined
  ) {
    throw new Error("Malformed baking skipped recipe");
  }
  return { id, name, reason, structureShare };
}

/** The catalogue file, validated: a malformed file is an error, never a partial catalogue. */
export function parseCatalogueFile(json: unknown): CatalogueFile {
  if (!isPlainObject(json)) {
    throw new Error("Baking catalogue must be a plain object");
  }
  const source = readString(json.source);
  const servedRecipes = readFiniteNumber(json.servedRecipes);
  const notBaked = readFiniteNumber(json.notBaked);
  if (
    source === undefined ||
    servedRecipes === undefined ||
    notBaked === undefined ||
    !Array.isArray(json.sources) ||
    !Array.isArray(json.skipped)
  ) {
    throw new Error("Malformed baking catalogue envelope");
  }
  return {
    source,
    servedRecipes,
    notBaked,
    sources: json.sources.map(parseSource),
    skipped: json.skipped.map(parseSkipped),
  };
}

/** The file the generator writes, built from the served recipes. */
export function buildCatalogueFile(recipes: readonly Recipe[]): CatalogueFile {
  const selection = selectSources(recipes);
  return {
    source: "scripts/generate-baking-catalogue.ts over getServerRecipes() (the served static catalogue)",
    servedRecipes: recipes.length,
    notBaked: selection.notBaked,
    sources: selection.sources,
    skipped: selection.skipped,
  };
}
