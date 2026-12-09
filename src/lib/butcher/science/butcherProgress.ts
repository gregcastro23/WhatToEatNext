import { isPlainObject } from "@/lib/api/parsers/wirePrimitives";
import type {
  ButcherOrderScore,
  ButcherOrderTier,
  ButcherProgressStats,
  SpeciesId,
  SpeciesMasteryStats,
} from "@/lib/butcher/types";

/**
 * Pure runtime-validated localStorage persistence for The Butcher's Block
 * progress, with the per-species mastery tracker (zero client Zod footprint).
 *
 * v1 (`alchm.butcher.progress.v1`) had no species dimension. Reading falls back
 * to v1 and migrates it (totals kept, mastery starts at zero — v1 never recorded
 * which species an order was for, so nothing can be attributed honestly). The
 * migrated record is written under the v2 key; the v1 key is left in place so a
 * rollback of this deploy still finds the player's original progress.
 *
 * @file src/lib/butcher/science/butcherProgress.ts
 */

export const BUTCHER_PROGRESS_STORAGE_KEY_V1 = "alchm.butcher.progress.v1";
export const BUTCHER_PROGRESS_STORAGE_KEY = "alchm.butcher.progress.v2";
/** Where an unreadable v2 record is set aside (never silently replaced by an older v1 record). */
export const BUTCHER_PROGRESS_INVALID_KEY = "alchm.butcher.progress.v2.invalid";

export const MASTERY_SPECIES: readonly SpeciesId[] = ["beef", "pork", "lamb", "poultry", "finfish"];

export type MasteryRank = "Unranked" | "Initiate" | "Journeyman" | "Master";

/** Passes needed for each rank; "Master" also requires one Master-tier pass for that species. */
export const MASTERY_THRESHOLDS = { initiate: 1, journeyman: 3, master: 6 } as const;

interface ProgressV1Shape {
  completedOrders: number;
  currentStreak: number;
  bestStreak: number;
  bestScore: number;
  tierCompleted: { apprentice: number; journeyman: number; master: number };
}

function readCount(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : undefined;
}

function readScore0To100(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100
    ? value
    : undefined;
}

function parseProgressV1(raw: unknown): ProgressV1Shape | null {
  if (!isPlainObject(raw) || !isPlainObject(raw.tierCompleted)) return null;
  const completedOrders = readCount(raw.completedOrders);
  const currentStreak = readCount(raw.currentStreak);
  const bestStreak = readCount(raw.bestStreak);
  const bestScore = readScore0To100(raw.bestScore);
  const apprentice = readCount(raw.tierCompleted.apprentice);
  const journeyman = readCount(raw.tierCompleted.journeyman);
  const master = readCount(raw.tierCompleted.master);
  if (
    completedOrders === undefined ||
    currentStreak === undefined ||
    bestStreak === undefined ||
    bestScore === undefined ||
    apprentice === undefined ||
    journeyman === undefined ||
    master === undefined
  ) {
    return null;
  }
  return {
    completedOrders,
    currentStreak,
    bestStreak,
    bestScore,
    tierCompleted: { apprentice, journeyman, master },
  };
}

function parseSpeciesMasteryStats(raw: unknown): SpeciesMasteryStats | null {
  if (!isPlainObject(raw)) return null;
  const passed = readCount(raw.passed);
  const masterPassed = readCount(raw.masterPassed);
  const bestScore = readScore0To100(raw.bestScore);
  if (passed === undefined || masterPassed === undefined || bestScore === undefined) {
    return null;
  }
  return { passed, masterPassed, bestScore };
}

function parseProgressV2(raw: unknown): ButcherProgressStats | null {
  if (!isPlainObject(raw) || raw.version !== 2 || !isPlainObject(raw.speciesMastery)) {
    return null;
  }
  const base = parseProgressV1(raw);
  if (!base) return null;
  const beef = parseSpeciesMasteryStats(raw.speciesMastery.beef);
  const pork = parseSpeciesMasteryStats(raw.speciesMastery.pork);
  const lamb = parseSpeciesMasteryStats(raw.speciesMastery.lamb);
  const poultry = parseSpeciesMasteryStats(raw.speciesMastery.poultry);
  const finfish = parseSpeciesMasteryStats(raw.speciesMastery.finfish);
  if (!beef || !pork || !lamb || !poultry || !finfish) return null;
  return {
    ...base,
    speciesMastery: { beef, pork, lamb, poultry, finfish },
  };
}

function emptyMastery(): Record<SpeciesId, SpeciesMasteryStats> {
  return {
    beef: { passed: 0, masterPassed: 0, bestScore: 0 },
    pork: { passed: 0, masterPassed: 0, bestScore: 0 },
    lamb: { passed: 0, masterPassed: 0, bestScore: 0 },
    poultry: { passed: 0, masterPassed: 0, bestScore: 0 },
    finfish: { passed: 0, masterPassed: 0, bestScore: 0 },
  };
}

export function defaultButcherProgress(): ButcherProgressStats {
  return {
    completedOrders: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestScore: 0,
    tierCompleted: { apprentice: 0, journeyman: 0, master: 0 },
    speciesMastery: emptyMastery(),
  };
}

export function masteryRank(stats: SpeciesMasteryStats): MasteryRank {
  if (stats.passed >= MASTERY_THRESHOLDS.master && stats.masterPassed >= 1) return "Master";
  if (stats.passed >= MASTERY_THRESHOLDS.journeyman) return "Journeyman";
  if (stats.passed >= MASTERY_THRESHOLDS.initiate) return "Initiate";
  return "Unranked";
}

/** `window.localStorage` itself can THROW (blocked site data, sandboxed iframes), so even the lookup is guarded. */
function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function writeProgress(store: Storage, progress: ButcherProgressStats): void {
  try {
    store.setItem(BUTCHER_PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, ...progress }));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

/** Pure migration: a valid v1 record becomes v2 with zeroed species mastery. */
export function migrateProgressV1(raw: unknown): ButcherProgressStats | null {
  const v1 = parseProgressV1(raw);
  return v1 ? { ...v1, speciesMastery: emptyMastery() } : null;
}

/**
 * v2 wins when valid. v1 is migrated ONLY when no v2 record exists; a v2
 * record that fails validation is copied to `BUTCHER_PROGRESS_INVALID_KEY`
 * and play starts fresh, so an old v1 record can never overwrite newer
 * species mastery.
 */
export function readButcherProgress(): ButcherProgressStats {
  const store = storage();
  if (!store) return defaultButcherProgress();
  try {
    const rawV2 = store.getItem(BUTCHER_PROGRESS_STORAGE_KEY);
    if (rawV2 !== null) {
      const v2 = parseProgressV2(parseJson(rawV2));
      if (v2) return v2;
      store.setItem(BUTCHER_PROGRESS_INVALID_KEY, rawV2);
      return defaultButcherProgress();
    }
    const migrated = migrateProgressV1(parseJson(store.getItem(BUTCHER_PROGRESS_STORAGE_KEY_V1)));
    if (migrated) {
      writeProgress(store, migrated);
      return migrated;
    }
  } catch {
    // Storage access can throw (blocked site data); fall through to defaults.
  }
  return defaultButcherProgress();
}

export function recordButcherResult(
  prev: ButcherProgressStats,
  score: ButcherOrderScore,
  tier: ButcherOrderTier,
  speciesId: SpeciesId,
): ButcherProgressStats {
  const nextStreak = score.passed ? prev.currentStreak + 1 : 0;
  const mastery = prev.speciesMastery[speciesId];
  const next: ButcherProgressStats = {
    completedOrders: score.passed ? prev.completedOrders + 1 : prev.completedOrders,
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    bestScore: Math.max(prev.bestScore, score.totalScore),
    tierCompleted: {
      ...prev.tierCompleted,
      [tier]: score.passed ? prev.tierCompleted[tier] + 1 : prev.tierCompleted[tier],
    },
    speciesMastery: {
      ...prev.speciesMastery,
      [speciesId]: {
        passed: score.passed ? mastery.passed + 1 : mastery.passed,
        masterPassed: score.passed && tier === "master" ? mastery.masterPassed + 1 : mastery.masterPassed,
        bestScore: Math.max(mastery.bestScore, score.totalScore),
      },
    },
  };
  const store = storage();
  if (store) writeProgress(store, next);
  return next;
}
