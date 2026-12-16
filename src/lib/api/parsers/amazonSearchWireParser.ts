/**
 * Runtime wire parser for POST /api/amazon/search batch responses.
 * Producer: src/app/api/amazon/search/route.ts:345-435
 * Types:    src/types/amazon.ts:24-47
 */

import {
  AMAZON_FRESH_CATEGORIES,
  CHAKRA_ALIGNMENTS,
  type AmazonFreshCategory,
  type ChakraAlignment,
} from "@/data/amazon/freshMapping";
import type {
  AmazonMatchConfidence,
  AmazonSearchResult,
  AmazonSearchSource,
  AmazonSubstitutionReason,
} from "@/types/amazon";
import {
  isPlainObject,
  readFiniteNumber,
  readString,
} from "./wirePrimitives";

const SOURCES: readonly AmazonSearchSource[] = [
  "verified_static_asin_map",
  "amazon_paapi",
  "amazon_paapi_low_confidence",
  "amazon_paapi_error",
  "amazon_creators_api",
  "amazon_creators_api_low_confidence",
  "amazon_creators_api_empty",
  "amazon_creators_api_error",
  "no_live_catalog_credentials",
];

const CONFIDENCES: readonly AmazonMatchConfidence[] = ["high", "medium", "low"];

const SUB_REASONS: readonly AmazonSubstitutionReason[] = [
  "primary_empty",
  "primary_low_confidence",
  "primary_oos",
];

function matchLiteral<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === "string" ? allowed.find((item) => item === value) : undefined;
}

function readOptionalCategory(value: unknown): AmazonFreshCategory | undefined {
  return matchLiteral(value, AMAZON_FRESH_CATEGORIES);
}

function readOptionalChakra(value: unknown): ChakraAlignment | undefined {
  return matchLiteral(value, CHAKRA_ALIGNMENTS);
}

function readNullableString(value: unknown): string | null | undefined {
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
}

function readOptionalPrice(value: unknown): string | number | undefined {
  if (typeof value === "string") return value;
  return readFiniteNumber(value);
}

function readNonEmptyStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === "string");
}

function parseOptionalFields(
  raw: Record<string, unknown>,
): Partial<AmazonSearchResult> {
  const alternateBrands = readNonEmptyStringArray(raw.alternateBrands);
  const imageUrl = readString(raw.imageUrl);
  const price = readOptionalPrice(raw.price);
  const inStock = typeof raw.inStock === "boolean" ? raw.inStock : undefined;
  const substituted = typeof raw.substituted === "boolean" ? raw.substituted : undefined;
  const substitutedBrand = readString(raw.substitutedBrand);
  const substitutionReason = matchLiteral(raw.substitutionReason, SUB_REASONS);
  const title = readString(raw.title);
  const detailPageUrl = readNullableString(raw.detailPageUrl);
  const reason = readString(raw.reason);
  const rateLimited = typeof raw.rateLimited === "boolean" ? raw.rateLimited : undefined;

  return {
    ...(alternateBrands !== undefined ? { alternateBrands } : {}),
    ...(imageUrl !== undefined ? { imageUrl } : {}),
    ...(price !== undefined ? { price } : {}),
    ...(inStock !== undefined ? { inStock } : {}),
    ...(substituted !== undefined ? { substituted } : {}),
    ...(substitutedBrand !== undefined ? { substitutedBrand } : {}),
    ...(substitutionReason !== undefined ? { substitutionReason } : {}),
    ...(title !== undefined ? { title } : {}),
    ...(detailPageUrl !== undefined ? { detailPageUrl } : {}),
    ...(reason !== undefined ? { reason } : {}),
    ...(rateLimited !== undefined ? { rateLimited } : {}),
  };
}

function parseAmazonSearchResult(raw: unknown): AmazonSearchResult | null {
  if (!isPlainObject(raw)) return null;

  const ingredient = readString(raw.ingredient);
  const normalized = readString(raw.normalized);
  const amazonOptimizedSearchString = readString(raw.amazonOptimizedSearchString);
  const amazonCategoryNode = readOptionalCategory(raw.amazonCategoryNode);
  const primaryBrandSelected = readString(raw.primaryBrandSelected);
  const chakraAlignment = readOptionalChakra(raw.chakraAlignment);
  const asin = raw.asin === null ? null : readString(raw.asin);
  const searchUrl = readString(raw.searchUrl);
  const source = matchLiteral(raw.source, SOURCES);
  const matchConfidence = matchLiteral(raw.matchConfidence, CONFIDENCES);

  if (
    !ingredient ||
    normalized === undefined ||
    amazonOptimizedSearchString === undefined ||
    !amazonCategoryNode ||
    primaryBrandSelected === undefined ||
    !chakraAlignment ||
    asin === undefined ||
    asin === "" ||
    !searchUrl ||
    !source ||
    !matchConfidence
  ) {
    return null;
  }

  return {
    ingredient,
    normalized,
    amazonOptimizedSearchString,
    amazonCategoryNode,
    primaryBrandSelected,
    chakraAlignment,
    asin,
    searchUrl,
    source,
    matchConfidence,
    ...parseOptionalFields(raw),
  };
}

export interface AmazonSearchBatchWire {
  results: AmazonSearchResult[];
}

/** Narrow a `POST /api/amazon/search` response payload. */
export function parseAmazonSearchBatchResponse(raw: unknown): AmazonSearchBatchWire {
  if (!isPlainObject(raw) || !Array.isArray(raw.results)) {
    throw new Error("Invalid Amazon search batch response");
  }
  const results: AmazonSearchResult[] = [];
  for (const row of raw.results) {
    const parsed = parseAmazonSearchResult(row);
    if (parsed) results.push(parsed);
  }
  if (raw.results.length > 0 && results.length === 0) {
    throw new Error("All Amazon search rows were malformed");
  }
  return { results };
}
