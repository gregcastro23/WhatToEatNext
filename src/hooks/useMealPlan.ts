"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MealPlanAddResponseSchema,
  MealPlanListResponseSchema,
} from "@/lib/validation/mealPlanResponseSchemas";
import { createLogger } from "@/utils/logger";

const _logger = createLogger("use-meal-plan");

const STORAGE_KEY = "alchm:meal-plan:v1";
const SYNC_FLAG_PREFIX = "alchm:meal-plan:synced:";

export interface MealPlanEntry {
  id: string;
  date: string;        // YYYY-MM-DD
  recipeId: string;
  recipeName?: string;
  mealType?: string;   // "breakfast" | "lunch" | "dinner" | "snack"
  servings?: number;
  addedAt: number;
}

type Listener = (plan: MealPlanEntry[]) => void;
const listeners = new Set<Listener>();
let cached: MealPlanEntry[] | null = null;
let cachedSource: "local" | "remote" | null = null;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function isMealPlanEntry(val: unknown): val is MealPlanEntry {
  if (!isPlainRecord(val)) return false;
  return (
    typeof val.id === "string" &&
    typeof val.date === "string" &&
    typeof val.recipeId === "string" &&
    typeof val.addedAt === "number" &&
    Number.isFinite(val.addedAt) &&
    (val.recipeName === undefined || typeof val.recipeName === "string") &&
    (val.mealType === undefined || typeof val.mealType === "string") &&
    (val.servings === undefined ||
      (typeof val.servings === "number" && Number.isFinite(val.servings)))
  );
}

function parseLocalEntries(raw: string): MealPlanEntry[] {
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed.filter(isMealPlanEntry) : [];
}

function readLocal(): MealPlanEntry[] {
  if (typeof window === "undefined") return [];
  if (cachedSource === "remote" && cached !== null) return cached;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cached = raw ? parseLocalEntries(raw) : [];
  } catch {
    cached = [];
  }
  cachedSource = "local";
  return cached;
}

function writeLocal(next: MealPlanEntry[]): void {
  cached = next;
  cachedSource = "local";
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    _logger.warn("meal-plan write failed:", err);
  }
  listeners.forEach((l) => l(next));
}

function clearLocal(): void {
  cached = [];
  cachedSource = "local";
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l([]));
}

export interface UseMealPlanReturn {
  plan: MealPlanEntry[];
  addEntry: (entry: Omit<MealPlanEntry, "id" | "addedAt">) => MealPlanEntry;
  removeEntry: (id: string) => void;
  clearAll: () => void;
  entriesForRecipe: (recipeId: string) => MealPlanEntry[];
}

export function useMealPlan(): UseMealPlanReturn {
  const { data: session, status } = useSession();
  const user = session?.user;
  const userKey = user?.id ?? user?.email ?? "";
  const isAuthed = status === "authenticated";

  const [plan, setPlan] = useState<MealPlanEntry[]>([]);
  const syncRan = useRef(false);

  // Hydrate from localStorage after mount (SSR-safe) + cross-tab sync
  useEffect(() => {
    setPlan(readLocal());
    const listener: Listener = (next) => { setPlan(next); };
    listeners.add(listener);
    const onStorage = (e: StorageEvent): void => {
      if (e.key === STORAGE_KEY) {
        cached = null;
        cachedSource = null;
        setPlan(readLocal());
      }
    };
    window.addEventListener("storage", onStorage);
    return (): void => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Load from API when authed. On first authed mount, bulk-import any
  // localStorage entries then clear them (once per user).
  useEffect(() => {
    if (!isAuthed || !userKey) return;
    if (syncRan.current) return;
    syncRan.current = true;

    async function syncAndLoad(): Promise<void> {
      const syncFlagKey = SYNC_FLAG_PREFIX + userKey;
      const alreadySynced =
        typeof window !== "undefined" &&
        window.localStorage.getItem(syncFlagKey) === "1";

      const localEntries = readLocal();

      try {
        if (!alreadySynced && localEntries.length > 0) {
          await fetch("/api/users/me/meal-plan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bulkImport: localEntries.map((e) => ({
                recipeId: e.recipeId,
                recipeName: e.recipeName,
                date: e.date,
                mealType: e.mealType,
                servings: e.servings,
              })),
            }),
          });
          clearLocal();
          try {
            window.localStorage.setItem(syncFlagKey, "1");
          } catch {
            // ignore
          }
        } else if (!alreadySynced) {
          try {
            window.localStorage.setItem(syncFlagKey, "1");
          } catch {
            // ignore
          }
        }

        const res = await fetch("/api/users/me/meal-plan", { cache: "no-store" });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const parsed = MealPlanListResponseSchema.safeParse(await res.json());
        if (!parsed.success) {
          // Keep the plan already on screen rather than replacing it with nothing.
          _logger.error("meal-plan response did not match its schema:", parsed.error);
          return;
        }
        if (parsed.data.authenticated) {
          // Remote is source of truth when authed. Mirror into cache for
          // instant render, but do NOT persist to localStorage — we cleared it.
          cached = parsed.data.entries;
          cachedSource = "remote";
          listeners.forEach((l) => {
            if (cached) l(cached);
          });
        }
      } catch (err) {
        _logger.warn("meal-plan sync failed, staying local:", err);
      }
    }

    syncAndLoad().catch(() => {});
  }, [isAuthed, userKey]);

  const addEntry = useCallback(
    (entry: Omit<MealPlanEntry, "id" | "addedAt">): MealPlanEntry => {
      const optimistic: MealPlanEntry = {
        ...entry,
        id: `${entry.recipeId}-${entry.date}-${Date.now()}`,
        addedAt: Date.now(),
      };

      if (isAuthed) {
        // Optimistic insert, then reconcile with server id.
        const current = readLocal();
        cached = [...current, optimistic];
        listeners.forEach((l) => {
          if (cached) l(cached);
        });

        const syncRemote = async (): Promise<void> => {
          try {
            const res = await fetch("/api/users/me/meal-plan", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                recipeId: entry.recipeId,
                recipeName: entry.recipeName,
                date: entry.date,
                mealType: entry.mealType,
                servings: entry.servings,
              }),
            });
            if (!res.ok) throw new Error(`status ${res.status}`);
            const parsed = MealPlanAddResponseSchema.safeParse(await res.json());
            if (!parsed.success) {
              // The entry was saved; only its server id could not be read. The
              // optimistic row stays until the next load replaces it.
              _logger.error("meal-plan add response did not match its schema:", parsed.error);
              return;
            }
            const serverEntry = parsed.data.entry;
            cached = (cached ?? []).map((e) =>
              e.id === optimistic.id ? serverEntry : e,
            );
            listeners.forEach((l) => {
              if (cached) l(cached);
            });
          } catch (err) {
            _logger.warn("meal-plan remote add failed:", err);
          }
        };

        syncRemote().catch(() => {});
        return optimistic;
      }

      // Unauthed: localStorage only
      writeLocal([...readLocal(), optimistic]);
      return optimistic;
    },
    [isAuthed],
  );

  const removeEntry = useCallback(
    (id: string): void => {
      if (isAuthed) {
        cached = (cached ?? []).filter((e) => e.id !== id);
        listeners.forEach((l) => {
          if (cached) l(cached);
        });
        fetch(`/api/users/me/meal-plan?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch((err: unknown) => {
          _logger.warn("meal-plan remote delete failed:", err);
        });
        return;
      }
      writeLocal(readLocal().filter((e) => e.id !== id));
    },
    [isAuthed],
  );

  const clearAll = useCallback((): void => {
    if (isAuthed) {
      const ids = (cached ?? []).map((e) => e.id);
      cached = [];
      listeners.forEach((l) => { l([]); });
      Promise.all(
        ids.map((id) =>
          fetch(`/api/users/me/meal-plan?id=${encodeURIComponent(id)}`, {
            method: "DELETE",
          }).catch(() => undefined),
        ),
      ).catch(() => {});
      return;
    }
    writeLocal([]);
  }, [isAuthed]);

  const entriesForRecipe = useCallback(
    (recipeId: string): MealPlanEntry[] => plan.filter((e) => e.recipeId === recipeId),
    [plan],
  );

  return { plan, addEntry, removeEntry, clearAll, entriesForRecipe };
}
