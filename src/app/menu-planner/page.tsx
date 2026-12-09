"use client";

/**
 * Menu Planner Page
 * Main page for the Weekly Menu Planning system (v2)
 *
 * @file src/app/menu-planner/page.tsx
 */

import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/common/Toast";
import PlannerHeader, { type PlannerSyncInfo } from "@/components/menu-planner/shell/PlannerHeader";
import {
  PlannerUIProvider,
  usePlannerUI,
} from "@/components/menu-planner/shell/PlannerUIContext";
import { ALL_MEAL_TYPES, MAIN_MEAL_TYPES, usePlanActions } from "@/components/menu-planner/shell/usePlanActions";
import {
  MenuPlannerProvider,
  useMenuPlanner,
} from "@/contexts/MenuPlannerContext";
import {
  RecipeQueueProvider,
} from "@/contexts/RecipeQueueContext";
import { useMealPlan } from "@/hooks/useMealPlan";
import { useNutritionTracking } from "@/hooks/useNutritionTracking";
import { useRecipeRefResolver } from "@/hooks/useRecipeRefResolver";
import { useSpacetimePlannerSync } from "@/hooks/useSpacetimePlannerSync";
import type { DayOfWeek, MealType } from "@/types/menuPlanner";

function toLocalIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function isPlannerMealType(val: string | undefined): val is MealType {
  return val === "breakfast" || val === "lunch" || val === "dinner" || val === "snack";
}

function isPlannerDayOfWeek(val: number): val is DayOfWeek {
  return val >= 0 && val <= 6 && Number.isInteger(val);
}

// Lazy-loaded modals, drawers and calendar per master architecture
const WeeklyCalendar = dynamic(
  () => import("@/components/menu-planner/WeeklyCalendar"),
  {
    loading: () => <div className="h-96 rounded-xl bg-gray-100/50 animate-pulse my-4" />,
  },
);
const ResponsivePlannerRail = dynamic(
  () => import("@/components/menu-planner/shell/ResponsivePlannerRail"),
  { ssr: false },
);
const GroceryListModal = dynamic(
  () => import("@/components/menu-planner/GroceryListModal"),
  { ssr: false },
);
const NutritionalDashboard = dynamic(
  () => import("@/components/menu-planner/NutritionalDashboard"),
  { ssr: false },
);
const RecipeDetailModal = dynamic(
  () => import("@/components/menu-planner/RecipeDetailModal"),
  { ssr: false },
);
const SaveTemplateModal = dynamic(
  () => import("@/components/menu-planner/modals/SaveTemplateModal"),
  { ssr: false },
);
const ShareMenuModal = dynamic(
  () => import("@/components/menu-planner/modals/ShareMenuModal"),
  { ssr: false },
);
const ElementalHarmonyModal = dynamic(
  () => import("@/components/menu-planner/modals/ElementalHarmonyModal"),
  { ssr: false },
);
const PlanSettingsDrawer = dynamic(
  () => import("@/components/menu-planner/shell/PlanSettingsDrawer"),
  { ssr: false },
);
const WeekSummaryStrip = dynamic(
  () => import("@/components/menu-planner/shell/WeekSummaryStrip"),
);
const PlannerUndoToast = dynamic(
  () => import("@/components/menu-planner/shell/PlannerUndoToast"),
  { ssr: false },
);

/**
 * Menu Planner Content (inner component with context access)
 */
function MenuPlannerContent(): React.ReactElement {
  const menuPlannerActions = useMenuPlanner();
  const { currentMenu, regenerateGroceryList } = menuPlannerActions;
  const ui = usePlannerUI();
  const { state, openModal, closeModal, showDetail } = ui;
  const planActions = usePlanActions(state.showSnacks ? ALL_MEAL_TYPES : MAIN_MEAL_TYPES);
  const { toast, showSuccess, showError } = useToast();

  // Rehydration sources for remote-slot materialization & recipe-page meal plan bridge
  const [rehydrationActive, setRehydrationActive] = useState(false);
  const resolveRecipeRef = useRecipeRefResolver(rehydrationActive);
  const { plan: queuedPlanEntries, removeEntry: removeQueuedEntry } = useMealPlan();

  // Syncs the plan with SpacetimeDB when the live-planner flag is on
  const plannerSync = useSpacetimePlannerSync(
    currentMenu,
    menuPlannerActions,
    resolveRecipeRef,
  );
  useEffect(() => {
    if (plannerSync.unappliedRemoteSlots > 0 || queuedPlanEntries.length > 0) {
      setRehydrationActive(true);
    }
  }, [plannerSync.unappliedRemoteSlots, queuedPlanEntries.length]);

  // Drain any recipes scheduled via AddToMealPlanButton (/recipes/[recipeId]) for the displayed week
  useEffect(() => {
    if (
      !currentMenu ||
      queuedPlanEntries.length === 0 ||
      typeof menuPlannerActions.addMealToSlot !== "function"
    ) {
      return;
    }
    const baseStart = currentMenu.weekStartDate;
    if (!(baseStart instanceof Date) || Number.isNaN(baseStart.getTime())) return;
    const dayByIso = new Map<string, DayOfWeek>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseStart);
      d.setDate(d.getDate() + i);
      if (isPlannerDayOfWeek(i)) dayByIso.set(toLocalIsoDate(d), i);
    }
    for (const entry of queuedPlanEntries) {
      const dayOfWeek = dayByIso.get(entry.date);
      if (dayOfWeek === undefined) continue;
      const mealType: MealType = isPlannerMealType(entry.mealType)
        ? entry.mealType
        : "dinner";
      const resolved =
        resolveRecipeRef(entry.recipeId) ??
        (entry.recipeName ? resolveRecipeRef(entry.recipeName) : null);
      if (!resolved) continue;
      removeQueuedEntry(entry.id);
      menuPlannerActions
        .addMealToSlot(dayOfWeek, mealType, resolved, entry.servings ?? 1)
        .catch(() => {});
    }
  }, [currentMenu, queuedPlanEntries, removeQueuedEntry, resolveRecipeRef, menuPlannerActions]);

  const syncInfo = useMemo<PlannerSyncInfo>(
    () => ({
      live: plannerSync.live,
      liveSlotCount: plannerSync.liveSlotCount,
      unappliedRemoteSlots: plannerSync.unappliedRemoteSlots,
    }),
    [plannerSync.live, plannerSync.liveSlotCount, plannerSync.unappliedRemoteSlots],
  );

  // Real-time nutrition tracking - recalculates whenever menu or targets change
  const weeklyNutrition = useNutritionTracking(
    currentMenu,
    menuPlannerActions.generationPreferences.nutritionalTargets,
  );

  return (
    <div className="lab min-h-screen text-on-surface select-none pb-24">
      <div className="w-full px-4 xl:px-8 py-6 max-w-[1800px] mx-auto">
        {/* Top Header — compact navigation & CTA */}
        <PlannerHeader
          actions={planActions}
          sync={syncInfo}
          onShop={() => {
            regenerateGroceryList();
            openModal("grocery");
          }}
          onShare={() => openModal("share")}
        />

        {/* Main Board + Rail Layout */}
        <div className="flex gap-6 items-start">
          <div className="flex-1 min-w-0 space-y-4">
            <WeeklyCalendar
              onShopWeek={() => {
                regenerateGroceryList();
                openModal("grocery");
              }}
              onOpenNutrition={() => openModal("nutrition")}
            />

            {/* Bottom summary strip (Desktop/Tablet) */}
            <div className="hidden md:block">
              <WeekSummaryStrip />
            </div>
          </div>

          <ResponsivePlannerRail weeklyNutrition={weeklyNutrition} />
        </div>

        {/* Slide-over Plan Settings Drawer */}
        <PlanSettingsDrawer />

        {/* Grocery List Modal */}
        <GroceryListModal
          isOpen={state.modal === "grocery"}
          onClose={() => closeModal()}
        />

        {/* Nutrition Dashboard */}
        <NutritionalDashboard
          isOpen={state.modal === "nutrition"}
          onClose={() => closeModal()}
        />

        {/* Share to Feed Modal */}
        <ShareMenuModal
          isOpen={state.modal === "share"}
          onClose={() => closeModal()}
          currentMenu={currentMenu}
          onSuccess={(msg) => showSuccess(msg)}
          onError={(msg) => showError(msg)}
        />

        {/* Save Template Modal */}
        <SaveTemplateModal
          isOpen={state.modal === "template"}
          onClose={() => closeModal()}
          onSuccess={(msg) => showSuccess(msg)}
          onError={(msg) => showError(msg)}
        />

        {/* Elemental Harmony Modal */}
        <ElementalHarmonyModal
          isOpen={state.modal === "harmony"}
          onClose={() => closeModal()}
        />

        {/* Recipe Detail Modal */}
        {state.detailRecipe && (
          <RecipeDetailModal
            recipe={state.detailRecipe}
            isOpen
            onClose={() => showDetail(null)}
            onAddToMeal={ui.startPlacing}
          />
        )}

        {/* Non-blocking Undo Toast */}
        <PlannerUndoToast />


      </div>

      {/* Global Toast */}
      {toast}
    </div>
  );
}

/**
 * Main Page Export (wrapped in providers)
 */
export default function MenuPlannerPage(): React.ReactElement {
  return (
    <RecipeQueueProvider>
      <MenuPlannerProvider>
        <PlannerUIProvider>
          <MenuPlannerContent />
        </PlannerUIProvider>
      </MenuPlannerProvider>
    </RecipeQueueProvider>
  );
}
