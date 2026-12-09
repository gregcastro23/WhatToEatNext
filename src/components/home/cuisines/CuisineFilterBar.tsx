"use client";

import React, { type JSX } from "react";
import {
  hasAnyActiveCuisineFilter,
  type ActiveCuisineFilters,
  type CuisineFilterKey,
} from "@/lib/cuisines/scoreScale";
import type { CuisineFilterSummaryWire } from "@/lib/cuisines/types";

interface FilterChipSpec {
  key: CuisineFilterKey;
  label: string;
}

const NUTRITION_CHIPS: readonly FilterChipSpec[] = [
  { key: "lowSodium", label: "Low Sodium ≤ 480 mg" },
  { key: "strictLowSodium", label: "Strict Low Sodium ≤ 140 mg" },
  { key: "highProtein", label: "High Protein ≥ 25 g" },
  { key: "lighterCalorie", label: "Lighter ≤ 450 kcal" },
  { key: "quick", label: "Quick ≤ 30 min" },
];

const DIET_CHIPS: readonly FilterChipSpec[] = [
  { key: "vegan", label: "Vegan" },
  { key: "vegetarian", label: "Vegetarian" },
  { key: "glutenFree", label: "Gluten-Free" },
  { key: "dairyFree", label: "Dairy-Free" },
];

function FilterChipGroup({
  title,
  chips,
  filters,
  onToggle,
}: {
  title: string;
  chips: readonly FilterChipSpec[];
  filters: ActiveCuisineFilters;
  onToggle: (key: CuisineFilterKey) => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
        {title}
      </span>
      {chips.map(({ key, label }) => {
        const active = filters[key];
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(key)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
              active
                ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                : "border-white/10 bg-white/[0.04] text-white/70 hover:border-purple-400/40 hover:text-white"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function FilterStatusFooter({
  summary,
  nutritionActive,
  anyActive,
  isUpdating,
  onReset,
}: {
  summary: CuisineFilterSummaryWire | null;
  nutritionActive: boolean;
  anyActive: boolean;
  isUpdating: boolean;
  onReset: () => void;
}): JSX.Element {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/60">
        {summary ? (
          <span>
            {summary.qualifyingRecipes} qualifying{" "}
            {summary.qualifyingRecipes === 1 ? "dish" : "dishes"} across{" "}
            {summary.qualifyingCuisines}{" "}
            {summary.qualifyingCuisines === 1 ? "tradition" : "traditions"}
          </span>
        ) : (
          <span>Evaluating catalog…</span>
        )}
        {nutritionActive && (
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200">
            Verified nutrition only (stubs excluded)
          </span>
        )}
        {isUpdating && <span className="text-purple-300">Refreshing…</span>}
      </div>
      {anyActive && (
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-semibold text-purple-300 underline decoration-purple-400/50 hover:text-purple-200"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export function CuisineFilterBar({
  filters,
  summary,
  isUpdating,
  onToggle,
  onReset,
}: {
  filters: ActiveCuisineFilters;
  summary: CuisineFilterSummaryWire | null;
  isUpdating: boolean;
  onToggle: (key: CuisineFilterKey) => void;
  onReset: () => void;
}): JSX.Element {
  const anyActive = hasAnyActiveCuisineFilter(filters);
  const nutritionActive =
    filters.lowSodium || filters.strictLowSodium || filters.highProtein || filters.lighterCalorie;

  return (
    <div className="mb-6 rounded-2xl border border-white/10 bg-[#0d0d17]/90 p-4 backdrop-blur-md">
      <div className="flex flex-col gap-3">
        <FilterChipGroup title="Nutrition & Time" chips={NUTRITION_CHIPS} filters={filters} onToggle={onToggle} />
        <FilterChipGroup title="Dietary" chips={DIET_CHIPS} filters={filters} onToggle={onToggle} />
      </div>
      <FilterStatusFooter
        summary={summary}
        nutritionActive={nutritionActive}
        anyActive={anyActive}
        isUpdating={isUpdating}
        onReset={onReset}
      />
    </div>
  );
}
