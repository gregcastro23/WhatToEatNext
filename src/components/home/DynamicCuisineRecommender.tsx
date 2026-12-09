"use client";

import React, { useState, type JSX } from "react";
import { RecipeQueueProvider, useOptionalRecipeQueue } from "@/contexts/RecipeQueueContext";
import type { CuisineOverhaulWireResponse } from "@/lib/cuisines/types";
import { CuisineCard, CuisineCardSkeleton } from "./CuisineCard";
import { CuisineFilterBar } from "./cuisines/CuisineFilterBar";
import { TopMatchedRecipesShelf } from "./cuisines/TopMatchedRecipesShelf";
import { useCuisineRecommendations } from "./cuisines/useCuisineRecommendations";

interface DynamicCuisineRecommenderProps {
  selectedCuisine?: string | null;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onDoubleClickCuisine?: (cuisineName: string) => void;
}

function OptionalQueueBoundary({ children }: { children: React.ReactNode }): JSX.Element {
  const existing = useOptionalRecipeQueue();
  if (existing) return <>{children}</>;
  return <RecipeQueueProvider>{children}</RecipeQueueProvider>;
}

function SkyStatusPill({
  data,
  biasSource,
}: {
  data: CuisineOverhaulWireResponse | null;
  biasSource: string | null;
}): JSX.Element {
  const label = data
    ? `${data.skyContext.dominantElement} · ${data.skyContext.dominantEsms} · ${data.skyContext.planetaryHour} hour`
    : "Loading calibrated planetary telemetry";
  const personal = data?.personalized
    ? biasSource === "chart"
      ? " · Tuned to your natal chart"
      : " · Tuned to your table"
    : "";

  return (
    <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-700/50 bg-emerald-900/30 px-4 py-1.5">
      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden />
      <span className="text-xs font-medium text-emerald-200">
        {label}
        {personal}
      </span>
    </div>
  );
}

function RemainingCuisinesSection({
  remainingCuisines,
  selectedCuisine,
  focusedCuisine,
  onSelectCuisine,
  onFocusCuisine,
  showAllCuisines,
  onToggleShowAll,
}: {
  remainingCuisines: CuisineOverhaulWireResponse["scoredCuisines"];
  selectedCuisine?: string | null;
  focusedCuisine: string | null;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine: (cuisineName: string | null) => void;
  showAllCuisines: boolean;
  onToggleShowAll: () => void;
}): JSX.Element | null {
  if (remainingCuisines.length === 0) return null;
  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={onToggleShowAll}
        className="mx-auto flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/60 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-700/60"
      >
        {showAllCuisines ? "Show fewer" : `Show ${remainingCuisines.length} more cuisines`}
      </button>
      {showAllCuisines && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {remainingCuisines.map((cuisine, index) => (
            <CuisineCard
              key={cuisine.id}
              cuisine={cuisine}
              rank={index + 7}
              compact
              focusedCuisine={focusedCuisine}
              onFocusCuisine={onFocusCuisine}
              {...(selectedCuisine !== undefined ? { selectedCuisine } : {})}
              {...(onSelectCuisine ? { onSelectCuisine } : {})}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CuisineCardsGrid({
  cuisines,
  selectedCuisine,
  focusedCuisine,
  onSelectCuisine,
  onFocusCuisine,
  showAllCuisines,
  onToggleShowAll,
}: {
  cuisines: CuisineOverhaulWireResponse["scoredCuisines"];
  selectedCuisine?: string | null;
  focusedCuisine: string | null;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine: (cuisineName: string | null) => void;
  showAllCuisines: boolean;
  onToggleShowAll: () => void;
}): JSX.Element {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {cuisines.slice(0, 6).map((cuisine, index) => (
          <CuisineCard
            key={cuisine.id}
            cuisine={cuisine}
            rank={index + 1}
            focusedCuisine={focusedCuisine}
            onFocusCuisine={onFocusCuisine}
            {...(selectedCuisine !== undefined ? { selectedCuisine } : {})}
            {...(onSelectCuisine ? { onSelectCuisine } : {})}
          />
        ))}
      </div>
      <RemainingCuisinesSection
        remainingCuisines={cuisines.slice(6)}
        focusedCuisine={focusedCuisine}
        onFocusCuisine={onFocusCuisine}
        showAllCuisines={showAllCuisines}
        onToggleShowAll={onToggleShowAll}
        {...(selectedCuisine !== undefined ? { selectedCuisine } : {})}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
      />
    </>
  );
}

function RecommenderHeader({
  data,
  biasSource,
}: {
  data: CuisineOverhaulWireResponse | null;
  biasSource: string | null;
}): JSX.Element {
  return (
    <div className="mb-6 text-center">
      <h2 id="dynamic-cuisine-heading" className="mb-2 text-3xl font-bold text-white">
        Cuisines Aligned with the Cosmos
      </h2>
      <p className="mx-auto max-w-2xl text-sm text-slate-300">
        Composite Overall Score combining elemental resonance, orthogonal ESMS, planetary transits, seasonal alignment, and qualifying dishes.
      </p>
      <SkyStatusPill data={data} biasSource={biasSource} />
    </div>
  );
}

function RecommenderBody({
  cuisines,
  isLoading,
  selectedCuisine,
  focusedCuisine,
  showAllCuisines,
  onSelectCuisine,
  onFocusCuisine,
  onResetFilters,
  onToggleShowAll,
}: {
  cuisines: CuisineOverhaulWireResponse["scoredCuisines"];
  isLoading: boolean;
  selectedCuisine?: string | null;
  focusedCuisine: string | null;
  showAllCuisines: boolean;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine: (cuisineName: string | null) => void;
  onResetFilters: () => void;
  onToggleShowAll: () => void;
}): JSX.Element {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <CuisineCardSkeleton key={i} />)}
      </div>
    );
  }
  return (
    <>
      <TopMatchedRecipesShelf
        cuisines={cuisines}
        focusedCuisine={focusedCuisine}
        onFocusCuisine={onFocusCuisine}
        onResetFilters={onResetFilters}
      />
      <CuisineCardsGrid
        cuisines={cuisines}
        focusedCuisine={focusedCuisine}
        onFocusCuisine={onFocusCuisine}
        showAllCuisines={showAllCuisines}
        onToggleShowAll={onToggleShowAll}
        {...(selectedCuisine !== undefined ? { selectedCuisine } : {})}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
      />
    </>
  );
}

function RecommenderContent({
  selectedCuisine,
  onSelectCuisine,
}: DynamicCuisineRecommenderProps): JSX.Element {
  const [showAllCuisines, setShowAllCuisines] = useState(false);
  const {
    data, isLoading, isUpdating, error, filters, focusedCuisine, biasSource,
    toggleFilter, resetFilters, setFocusedCuisine, refresh,
  } = useCuisineRecommendations();
  return (
    <div>
      <RecommenderHeader data={data} biasSource={biasSource} />
      <CuisineFilterBar
        filters={filters}
        summary={data?.filterSummary ?? null}
        isUpdating={isUpdating}
        onToggle={toggleFilter}
        onReset={resetFilters}
      />
      {error && !data && (
        <div role="alert" className="mb-6 rounded-xl border border-red-400/30 bg-red-950/30 p-4 text-center text-sm text-red-200">
          {error}
        </div>
      )}
      <RecommenderBody
        cuisines={data?.scoredCuisines ?? []}
        isLoading={isLoading}
        focusedCuisine={focusedCuisine}
        showAllCuisines={showAllCuisines}
        onFocusCuisine={setFocusedCuisine}
        onResetFilters={resetFilters}
        onToggleShowAll={() => setShowAllCuisines((prev) => !prev)}
        {...(selectedCuisine !== undefined ? { selectedCuisine } : {})}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
      />
      <div className="mt-8 text-center">
        <button
          type="button"
          disabled={isLoading || isUpdating}
          onClick={() => { refresh().catch(() => {}); }}
          className="inline-flex items-center gap-2 rounded-lg bg-purple-700 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-purple-600 disabled:bg-slate-700"
        >
          {isLoading || isUpdating ? "Updating..." : "Refresh Recommendations"}
        </button>
      </div>
    </div>
  );
}

export default function DynamicCuisineRecommender(
  props: DynamicCuisineRecommenderProps = {},
): JSX.Element {
  return (
    <OptionalQueueBoundary>
      <RecommenderContent {...props} />
    </OptionalQueueBoundary>
  );
}
