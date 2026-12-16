import type { CookingStrategy, SpeciesId } from "@/lib/butcher/types";
import { biophysicalDistance, getAtlasEntry, type CutAtlasEntry } from "./cutAtlas";

/**
 * Multi-axis sorting and search/attribute filtering over `CUT_ATLAS`.
 *
 * Uses `Intl.Collator` (`numeric: true, sensitivity: "base"`) for text axes and
 * deterministic `primalOrder` tie-breaking for numerical axes.
 *
 * @file src/lib/butcher/science/cutAtlasSort.ts
 */

export type CutSortKey =
  | "anatomy"
  | "name"
  | "primal"
  | "fat"
  | "collagen"
  | "protein"
  | "yield"
  | "coreTemp"
  | "fiber"
  | "portion"
  | "similarity";

export type SortDirection = "ascending" | "descending";

export interface CutAtlasFilter {
  readonly scope: "species" | "all";
  readonly speciesId: SpeciesId;
  readonly method: CookingStrategy | "all";
  readonly bone: "all" | "bone-in" | "boneless";
  readonly query: string;
}

const COLLATOR = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function matchesSearch(entry: CutAtlasEntry, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (q === "") return true;
  if (entry.cut.name.toLowerCase().includes(q)) return true;
  if (entry.cut.primalName.toLowerCase().includes(q)) return true;
  if (entry.speciesName.toLowerCase().includes(q)) return true;
  if (entry.cut.anatomicalNotes.toLowerCase().includes(q)) return true;
  return entry.cut.matchTerms.some((term) => term.toLowerCase().includes(q));
}

export function filterCutAtlas(
  entries: readonly CutAtlasEntry[],
  filter: CutAtlasFilter,
): readonly CutAtlasEntry[] {
  return entries.filter((e) => {
    if (filter.scope === "species" && e.cut.speciesId !== filter.speciesId) return false;
    if (filter.method !== "all" && e.primaryMethod !== filter.method) return false;
    if (filter.bone === "bone-in" && !e.hasBone) return false;
    if (filter.bone === "boneless" && e.hasBone) return false;
    return matchesSearch(e, filter.query);
  });
}

function compareByKey(
  a: CutAtlasEntry,
  b: CutAtlasEntry,
  key: CutSortKey,
  ref: CutAtlasEntry,
): number {
  switch (key) {
    case "anatomy":
      return a.primalOrder - b.primalOrder;
    case "name":
      return COLLATOR.compare(a.cut.name, b.cut.name);
    case "primal":
      return COLLATOR.compare(`${a.speciesName} ${a.cut.primalName}`, `${b.speciesName} ${b.cut.primalName}`);
    case "fat":
      return a.fatG - b.fatG;
    case "collagen":
      return a.collagenG - b.collagenG;
    case "protein":
      return a.proteinG - b.proteinG;
    case "yield":
      return a.usableYieldPct - b.usableYieldPct;
    case "coreTemp":
      return a.idealCoreC - b.idealCoreC;
    case "fiber":
      return a.fiberLengthFactor - b.fiberLengthFactor;
    case "portion":
      return a.portionG - b.portionG;
    case "similarity":
      return biophysicalDistance(a, ref) - biophysicalDistance(b, ref);
  }
}

export function sortCutAtlas(
  entries: readonly CutAtlasEntry[],
  key: CutSortKey,
  direction: SortDirection,
  referenceCutId: string,
): readonly CutAtlasEntry[] {
  const ref = getAtlasEntry(referenceCutId);
  const factor = direction === "ascending" ? 1 : -1;
  return [...entries].sort((a, b) => {
    const cmp = compareByKey(a, b, key, ref) * factor;
    return cmp !== 0 ? cmp : a.primalOrder - b.primalOrder;
  });
}
