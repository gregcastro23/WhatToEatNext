"use client";

import React, { type JSX } from "react";
import { formatOverallScore } from "@/lib/cuisines/scoreScale";
import type { ScoredCuisineWire } from "@/lib/cuisines/types";
import { MatchedRecipeCard } from "./MatchedRecipeCard";
import { OverallScoreBadge } from "./ScoreBadge";

function CuisineFocusStrip({
  cuisines,
  focusedCuisine,
  onFocusCuisine,
}: {
  cuisines: readonly ScoredCuisineWire[];
  focusedCuisine: string | null;
  onFocusCuisine: (name: string | null) => void;
}): JSX.Element {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-pressed={focusedCuisine === null}
        onClick={() => onFocusCuisine(null)}
        className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
          focusedCuisine === null
            ? "border-purple-400/60 bg-purple-500/20 text-purple-100"
            : "border-white/10 bg-white/[0.04] text-white/65 hover:text-white"
        }`}
      >
        All Top Traditions
      </button>
      {cuisines.slice(0, 8).map((c) => {
        const active = focusedCuisine === c.cuisine;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => onFocusCuisine(active ? null : c.cuisine)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
              active
                ? "border-purple-400/60 bg-purple-500/20 text-purple-100"
                : "border-white/10 bg-white/[0.04] text-white/65 hover:border-purple-400/35 hover:text-white"
            }`}
          >
            {c.cuisine} · {formatOverallScore(c.overallScore)} ({c.qualifyingRecipeCount})
          </button>
        );
      })}
    </div>
  );
}

function CuisineShelfGroup({
  cuisine,
  maxPerGroup,
}: {
  cuisine: ScoredCuisineWire;
  maxPerGroup: number;
}): JSX.Element {
  const dishes = cuisine.topRecipes.slice(0, maxPerGroup);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-base font-bold text-white">{cuisine.cuisine}</h4>
          <span className="font-mono text-[11px] text-white/45">
            {cuisine.qualifyingRecipeCount} qualifying
          </span>
        </div>
        <OverallScoreBadge
          score={cuisine.overallScore}
          tier={cuisine.tier}
          tierLabel={cuisine.tierLabel}
          compact
        />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {dishes.map((recipe) => (
          <MatchedRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}

function EmptyShelfNotice({
  focusedCuisine,
  onClear,
}: {
  focusedCuisine: string | null;
  onClear: () => void;
}): JSX.Element {
  return (
    <div className="rounded-xl border border-white/10 bg-black/25 p-6 text-center">
      <p className="text-sm text-white/75">
        No dishes match the active filters
        {focusedCuisine ? ` in ${focusedCuisine}` : ""}.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-3 rounded-lg border border-purple-400/40 bg-purple-500/20 px-4 py-1.5 text-xs font-semibold text-purple-100 hover:bg-purple-500/30"
      >
        Reset filters
      </button>
    </div>
  );
}

function ShelfHeader({
  focusedCuisine,
  onClearFocus,
}: {
  focusedCuisine: string | null;
  onClearFocus: () => void;
}): JSX.Element {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-purple-300/75">
          Zero-Click Dish Shelf · MMR Diversified
        </p>
        <h3 id="top-matched-recipes-heading" className="text-xl font-bold text-white">
          Top Matched Recipes by Cuisine
        </h3>
      </div>
      {focusedCuisine && (
        <button
          type="button"
          onClick={onClearFocus}
          className="text-xs font-semibold text-purple-300 hover:text-purple-200"
        >
          Show all cuisines
        </button>
      )}
    </div>
  );
}

export function TopMatchedRecipesShelf({
  cuisines,
  focusedCuisine,
  onFocusCuisine,
  onResetFilters,
}: {
  cuisines: readonly ScoredCuisineWire[];
  focusedCuisine: string | null;
  onFocusCuisine: (name: string | null) => void;
  onResetFilters: () => void;
}): JSX.Element {
  const qualifying = cuisines.filter((c) => c.qualifyingRecipeCount > 0 && c.topRecipes.length > 0);
  const visibleGroups = focusedCuisine
    ? qualifying.filter((c) => c.cuisine === focusedCuisine)
    : qualifying.slice(0, 4);
  const maxPerGroup = focusedCuisine ? 6 : 3;

  return (
    <section
      aria-labelledby="top-matched-recipes-heading"
      className="mb-8 rounded-2xl border border-purple-500/20 bg-gradient-to-br from-[#0e0d1a]/95 to-[#151126]/90 p-5"
    >
      <ShelfHeader focusedCuisine={focusedCuisine} onClearFocus={() => onFocusCuisine(null)} />
      {qualifying.length > 0 && (
        <CuisineFocusStrip
          cuisines={qualifying}
          focusedCuisine={focusedCuisine}
          onFocusCuisine={onFocusCuisine}
        />
      )}
      {visibleGroups.length === 0 ? (
        <EmptyShelfNotice
          focusedCuisine={focusedCuisine}
          onClear={() => {
            onFocusCuisine(null);
            onResetFilters();
          }}
        />
      ) : (
        <div className="space-y-6">
          {visibleGroups.map((group) => (
            <CuisineShelfGroup key={group.id} cuisine={group} maxPerGroup={maxPerGroup} />
          ))}
        </div>
      )}
    </section>
  );
}
