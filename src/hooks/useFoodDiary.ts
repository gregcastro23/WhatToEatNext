"use client";

/**
 * useFoodDiary Hook
 * Comprehensive hook for managing food diary entries, tracking nutrition,
 * and providing personalized insights.
 *
 * @file src/hooks/useFoodDiary.ts
 * @created 2026-02-02
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  getServerDayEntries,
  getServerDailySummary,
  getServerWeeklySummary,
  getServerStats,
  getServerFavorites,
  createServerEntry,
  updateServerEntry,
  deleteServerEntry,
  rateServerEntry,
  getServerQuickFoodPreset,
  getServerQuickFoodPresets,
  searchServerFoods,
  addServerToFavorites,
  removeServerFavorite,
  generateServerInsights,
} from "@/actions/foodDiary";
import { useUser } from "@/contexts/UserContext";
import {
  FoodDiaryFoodSourceSchema,
  FoodDiaryListResponseSchema,
  FoodDiaryMutationResponseSchema,
  FoodDiaryServingUnitSchema,
} from "@/lib/validation/foodDiaryResponseSchemas";
import type {
  FoodDiaryEntry,
  CreateFoodDiaryEntryInput,
  UpdateFoodDiaryEntryInput,
  DailyFoodDiarySummary,
  WeeklyFoodDiarySummary,
  FoodDiaryFilters,
  FoodDiaryStats,
  FoodInsight,
  FoodRating,
  MoodTag,
  FoodSearchResult,
  QuickFoodPreset,
  QuickFoodCategory,
  UserFoodFavorite,
} from "@/types/foodDiary";
import type { MealType } from "@/types/menuPlanner";
import { createLogger } from "@/utils/logger";

const _logger = createLogger("use-food-diary");

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function extractEntryId(raw: unknown): string {
  if (isRecord(raw) && isRecord(raw["entry"]) && typeof raw["entry"]["id"] === "string") {
    return raw["entry"]["id"];
  }
  return `reconciled_${Date.now()}`;
}

/**
 * Hook state interface
 */
interface UseFoodDiaryState {
  entries: FoodDiaryEntry[];
  dailySummary: DailyFoodDiarySummary | null;
  weeklySummary: WeeklyFoodDiarySummary | null;
  stats: FoodDiaryStats | null;
  insights: FoodInsight[];
  favorites: UserFoodFavorite[];
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook return interface
 */
interface UseFoodDiaryReturn extends UseFoodDiaryState {
  // Entry operations
  addEntry: (
    input: CreateFoodDiaryEntryInput,
  ) => Promise<FoodDiaryEntry | null>;
  updateEntry: (
    input: UpdateFoodDiaryEntryInput,
  ) => Promise<FoodDiaryEntry | null>;
  deleteEntry: (entryId: string) => Promise<boolean>;
  rateEntry: (
    entryId: string,
    rating: FoodRating,
    moodTags?: MoodTag[],
  ) => Promise<boolean>;

  // Quick add operations
  addQuickFood: (
    presetId: string,
    mealType: MealType,
    quantity?: number,
    time?: string,
  ) => Promise<FoodDiaryEntry | null>;
  getQuickFoodPresets: (category?: QuickFoodCategory) => Promise<QuickFoodPreset[]>;

  // Search and favorites
  searchFoods: (query: string) => Promise<FoodSearchResult[]>;
  addToFavorites: (entryId: string) => Promise<boolean>;
  removeFavorite: (favoriteId: string) => Promise<boolean>;

  // Navigation
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  goToToday: () => void;
  goToPreviousDay: () => void;
  goToNextDay: () => void;

  // Filters
  filters: FoodDiaryFilters;
  setFilters: (filters: FoodDiaryFilters) => void;
  clearFilters: () => void;

  // Refresh
  refresh: () => Promise<void>;
  refreshInsights: () => Promise<void>;
}

/**
 * Custom hook for food diary management
 */
export function useFoodDiary(): UseFoodDiaryReturn {
  const { currentUser } = useUser();
  const userId = currentUser?.userId ?? "guest";

  // State
  const [state, setState] = useState<UseFoodDiaryState>({
    entries: [],
    dailySummary: null,
    weeklySummary: null,
    stats: null,
    insights: [],
    favorites: [],
    isLoading: true,
    error: null,
  });

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [filters, setFilters] = useState<FoodDiaryFilters>({});

  const getWeekStart = useCallback((date: Date) => {
    const weekStart = new Date(date);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  }, []);

  const loadCoreData = useCallback(async () => {
    if (userId && userId !== "guest") {
      // Fetch persisted entries from the API
      const dateStr = selectedDate.toISOString().slice(0, 10);
      const res = await fetch(
        `/api/food-diary?userId=${encodeURIComponent(userId)}&date=${dateStr}`,
        { credentials: "include" },
      );
      if (res.ok) {
        const raw: unknown = await res.json();
        const parsed = FoodDiaryListResponseSchema.safeParse(raw);
        let entries: FoodDiaryEntry[] | undefined;
        if (parsed.success) {
          entries = parsed.data.entries ?? [];
        } else {
          _logger.warn(
            "Malformed 2xx response from GET /api/food-diary; retaining prior entries",
            parsed.error,
          );
        }
        // The route's own `summary` is four totals, not a DailyFoodDiarySummary
        // (no totalNutrition, mealBreakdown, goalProgress...), and dressing it
        // up as one made NutritionDashboard throw on `totalNutrition`. Take the
        // real summary from the same service, for the same day string the
        // route was given.
        const [dailySummary, stats, favorites] = await Promise.all([
          getServerDailySummary(userId, dateStr),
          getServerStats(userId),
          getServerFavorites(userId),
        ]);

        return {
          ...(entries !== undefined ? { entries } : {}),
          dailySummary,
          stats,
          favorites,
        };
      }
    }

    // Fallback: use Server Actions
    const [entries, dailySummary, stats, favorites] = await Promise.all([
      getServerDayEntries(userId, selectedDate),
      getServerDailySummary(userId, selectedDate),
      getServerStats(userId),
      getServerFavorites(userId),
    ]);

    return {
      entries,
      dailySummary,
      stats,
      favorites,
    };
  }, [userId, selectedDate]);

  const loadWeeklySummary = useCallback(async () => getServerWeeklySummary(userId, getWeekStart(selectedDate)), [getWeekStart, selectedDate, userId]);

  /**
   * Load data for the current view.
   * Authenticated users fetch from the API (persisted DB); guests use in-memory service.
   */
  const loadData = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const [coreData, weeklySummaryResult] = await Promise.all([
        loadCoreData(),
        loadWeeklySummary()
          .then((weeklySummary) => ({ weeklySummary }))
          .catch((error) => {
            _logger.error("Failed to load weekly summary:", error);
            return { weeklySummary: null };
          }),
      ]);

      setState((prev) => ({
        ...prev,
        ...coreData,
        entries: coreData.entries ?? prev.entries,
        weeklySummary:
          weeklySummaryResult.weeklySummary ?? prev.weeklySummary,
        isLoading: false,
        error: null,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Failed to load food diary",
      }));
    }
  }, [loadCoreData, loadWeeklySummary]);

  // Load data on mount and when date changes
  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  /**
   * Add a new entry.
   * Authenticated users persist via API; guests use in-memory service.
   */
  const addEntry = useCallback(
    async (
      input: CreateFoodDiaryEntryInput,
    ): Promise<FoodDiaryEntry | null> => {
      try {
        let entry: FoodDiaryEntry | null = null;
        
        // Client-side validation using the shared schema
        const { CreateFoodDiaryEntrySchema } = await import("@/lib/validation/apiSchemas");
        const parsedInput = CreateFoodDiaryEntrySchema.safeParse({ userId, ...input });
        
        if (!parsedInput.success) {
          throw new Error(`Invalid food diary entry: ${Object.values(parsedInput.error.flatten().fieldErrors).flat().join(", ")}`);
        }

        if (userId && userId !== "guest") {
          const res = await fetch("/api/food-diary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(parsedInput.data),
          });
          if (!res.ok) throw new Error(`Server error (${res.status})`);
          const raw: unknown = await res.json();
          const parsed = FoodDiaryMutationResponseSchema.safeParse(raw);
          if (parsed.success && parsed.data.entry) {
            const { entry: createdEntry } = parsed.data;
            entry = createdEntry;
          } else {
            _logger.warn(
              "Food diary entry created (2xx) but response payload was unreadable; reconciling via loadData()",
              parsed.success ? undefined : parsed.error,
            );
            entry = {
              id: extractEntryId(raw),
              userId,
              foodName: parsedInput.data.foodName,
              foodSource: FoodDiaryFoodSourceSchema.parse(parsedInput.data.foodSource),
              ...(parsedInput.data.sourceId ? { sourceId: parsedInput.data.sourceId } : {}),
              ...(parsedInput.data.brandName ? { brandName: parsedInput.data.brandName } : {}),
              date: parsedInput.data.date,
              mealType: parsedInput.data.mealType,
              time: parsedInput.data.time,
              serving: {
                amount: parsedInput.data.serving.amount,
                grams: parsedInput.data.serving.grams,
                unit: FoodDiaryServingUnitSchema.parse(parsedInput.data.serving.unit),
                ...(parsedInput.data.serving.description !== undefined
                  ? { description: parsedInput.data.serving.description }
                  : {}),
              },
              quantity: parsedInput.data.quantity,
              nutrition: parsedInput.data.nutrition ?? {},
              nutritionConfidence: parsedInput.data.nutritionConfidence ?? "medium",
              ...(parsedInput.data.elementalProperties ? { elementalProperties: parsedInput.data.elementalProperties } : {}),
              ...(parsedInput.data.notes ? { notes: parsedInput.data.notes } : {}),
              isFavorite: false,
              ...(parsedInput.data.tags ? { tags: parsedInput.data.tags } : {}),
              ...(parsedInput.data.price !== undefined ? { price: parsedInput.data.price } : {}),
              ...(parsedInput.data.store ? { store: parsedInput.data.store } : {}),
              ...(parsedInput.data.quality ? { quality: parsedInput.data.quality } : {}),
              createdAt: new Date(),
              updatedAt: new Date(),
            };
          }
        } else {
          entry = await createServerEntry(userId, parsedInput.data as CreateFoodDiaryEntryInput);
        }

        await loadData();
        return entry;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : "Failed to add entry",
        }));
        return null;
      }
    },
    [userId, loadData],
  );

  /**
   * Update an entry
   */
  const updateEntry = useCallback(
    async (
      input: UpdateFoodDiaryEntryInput,
    ): Promise<FoodDiaryEntry | null> => {
      try {
        const entry = await updateServerEntry(userId, input);
        await loadData();
        return entry;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error:
            error instanceof Error ? error.message : "Failed to update entry",
        }));
        return null;
      }
    },
    [userId, loadData],
  );

  /**
   * Delete an entry
   */
  const deleteEntry = useCallback(
    async (entryId: string): Promise<boolean> => {
      try {
        const success = await deleteServerEntry(userId, entryId);
        if (success) {
          await loadData();
        }
        return success;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error:
            error instanceof Error ? error.message : "Failed to delete entry",
        }));
        return false;
      }
    },
    [userId, loadData],
  );

  /**
   * Rate an entry
   */
  const rateEntry = useCallback(
    async (
      entryId: string,
      rating: FoodRating,
      moodTags?: MoodTag[],
    ): Promise<boolean> => {
      try {
        const entry = await rateServerEntry(
          userId,
          entryId,
          rating,
          moodTags,
        );
        if (entry) {
          await loadData();
          return true;
        }
        return false;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error:
            error instanceof Error ? error.message : "Failed to rate entry",
        }));
        return false;
      }
    },
    [userId, loadData],
  );

  /**
   * Add a quick food item
   */
  const addQuickFood = useCallback(
    async (
      presetId: string,
      mealType: MealType,
      quantity = 1,
      time?: string,
    ): Promise<FoodDiaryEntry | null> => {
      const preset = await getServerQuickFoodPreset(presetId);
      if (!preset) return null;

      const now = new Date();
      const input: CreateFoodDiaryEntryInput = {
        foodName: preset.name,
        foodSource: "quick",
        sourceId: presetId,
        date: selectedDate,
        mealType,
        time:
          time ??
          `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`,
        serving: preset.defaultServing,
        quantity,
      };

      return addEntry(input);
    },
    [selectedDate, addEntry],
  );

  /**
   * Get quick food presets
   */
  const getQuickFoodPresets = useCallback(
    async (category?: QuickFoodCategory): Promise<QuickFoodPreset[]> => getServerQuickFoodPresets(category),
    [],
  );

  /**
   * Search for foods
   */
  const searchFoods = useCallback(
    async (query: string): Promise<FoodSearchResult[]> => searchServerFoods(userId, query),
    [userId],
  );

  /**
   * Add entry to favorites
   */
  const addToFavorites = useCallback(
    async (entryId: string): Promise<boolean> => {
      try {
        const favorite = await addServerToFavorites(userId, entryId);
        if (favorite) {
          await loadData();
          return true;
        }
        return false;
      } catch (_error) {
        return false;
      }
    },
    [userId, loadData],
  );

  /**
   * Remove from favorites. Accepts either a favorite id or a food name.
   */
  const removeFavorite = useCallback(
    async (favoriteIdOrName: string): Promise<boolean> => {
      try {
        const success = await removeServerFavorite(userId, favoriteIdOrName);
        if (success) {
          await loadData();
        }
        return success;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error:
            error instanceof Error
              ? error.message
              : "Failed to remove favorite",
        }));
        return false;
      }
    },
    [userId, loadData],
  );

  /**
   * Navigation helpers
   */
  const goToToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  const goToPreviousDay = useCallback(() => {
    setSelectedDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      return newDate;
    });
  }, []);

  const goToNextDay = useCallback(() => {
    setSelectedDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  }, []);

  /**
   * Clear filters
   */
  const clearFilters = useCallback(() => {
    setFilters({});
  }, []);

  /**
   * Refresh all data
   */
  const refresh = useCallback(async () => {
    await loadData();
  }, [loadData]);

  /**
   * Refresh insights
   */
  const refreshInsights = useCallback(async () => {
    try {
      const insights = await generateServerInsights(userId);
      setState((prev) => ({ ...prev, insights }));
    } catch (error) {
      _logger.error("Failed to load insights:", error);
    }
  }, [userId]);

  // Load insights on mount
  useEffect(() => {
    refreshInsights().catch(() => {});
  }, [refreshInsights]);

  return {
    ...state,
    selectedDate,
    setSelectedDate,
    filters,
    setFilters,
    clearFilters,
    addEntry,
    updateEntry,
    deleteEntry,
    rateEntry,
    addQuickFood,
    getQuickFoodPresets,
    searchFoods,
    addToFavorites,
    removeFavorite,
    goToToday,
    goToPreviousDay,
    goToNextDay,
    refresh,
    refreshInsights,
  };
}

export interface UseQuickFoodEntryReturn {
  presets: QuickFoodPreset[];
  searchQuery: string;
  searchResults: FoodSearchResult[];
  selectedCategory?: QuickFoodCategory;
  selectedDate: Date;
  isLoading: boolean;
  setSelectedCategory: (category?: QuickFoodCategory) => void;
  handleSearch: (query: string) => Promise<void>;
  addQuickFood: (
    presetId: string,
    mealType: MealType,
    quantity?: number,
    time?: string,
  ) => Promise<FoodDiaryEntry | null>;
}

/**
 * Simplified hook for quick food entry
 */
export function useQuickFoodEntry(): UseQuickFoodEntryReturn {
  const {
    addQuickFood,
    getQuickFoodPresets,
    searchFoods,
    selectedDate,
    isLoading,
  } = useFoodDiary();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FoodSearchResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    QuickFoodCategory | undefined
  >();

  const [presets, setPresets] = useState<QuickFoodPreset[]>([]);

  useEffect(() => {
    getQuickFoodPresets(selectedCategory).then(setPresets).catch(() => {});
  }, [getQuickFoodPresets, selectedCategory]);

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      if (query.length >= 2) {
        const results = await searchFoods(query);
        setSearchResults(results);
      } else {
        setSearchResults([]);
      }
    },
    [searchFoods],
  );

  return {
    presets,
    searchQuery,
    searchResults,
    ...(selectedCategory !== undefined ? { selectedCategory } : {}),
    selectedDate,
    isLoading,
    setSelectedCategory,
    handleSearch,
    addQuickFood,
  };
}

export interface UseFoodDiaryInsightsReturn {
  stats: FoodDiaryStats | null;
  insights: FoodInsight[];
  priorityInsights: FoodInsight[];
  topFoods: Array<{ name: string; count: number; averageRating?: number }>;
  topRatedFoods: Array<{ name: string; rating: number; count: number }>;
  goalCompliance: { overall: number; byNutrient: Record<string, number> };
  isLoading: boolean;
  refreshInsights: () => Promise<void>;
}

/**
 * Hook for food diary statistics and insights
 */
export function useFoodDiaryInsights(): UseFoodDiaryInsightsReturn {
  const { stats, insights, weeklySummary, refreshInsights, isLoading } =
    useFoodDiary();

  const topFoods = useMemo(() => weeklySummary?.patterns.topFoods ?? [], [weeklySummary]);

  const topRatedFoods = useMemo(() => weeklySummary?.patterns.topRatedFoods ?? [], [weeklySummary]);

  const goalCompliance = useMemo(() => weeklySummary?.goalCompliance ?? { overall: 0, byNutrient: {} }, [weeklySummary]);

  const priorityInsights = useMemo(() => insights.filter((i) => i.priority === "high"), [insights]);

  return {
    stats,
    insights,
    priorityInsights,
    topFoods,
    topRatedFoods,
    goalCompliance,
    isLoading,
    refreshInsights,
  };
}

export default useFoodDiary;
