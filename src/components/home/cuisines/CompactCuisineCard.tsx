"use client";

import Link from "next/link";
import React, { type JSX } from "react";
import type { ScoredCuisineWire } from "@/lib/cuisines/types";
import { firePractice } from "@/lib/economy/practiceClient";
import { OverallScoreBadge } from "./ScoreBadge";

export interface CompactCuisineCardProps {
  cuisine: ScoredCuisineWire;
  planetIcon: string;
  isSelected: boolean;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine?: (cuisineName: string | null) => void;
}

function CompactCuisineActions({
  cuisine,
  onSelectCuisine,
  onFocusCuisine,
}: {
  cuisine: ScoredCuisineWire;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine?: (cuisineName: string | null) => void;
}): JSX.Element {
  return (
    <div className="mt-2.5 flex items-center justify-between text-[11px] text-white/50">
      <span>
        {cuisine.qualifyingRecipeCount} / {cuisine.totalRecipeCount} dishes
      </span>
      <div className="flex items-center gap-2">
        {onFocusCuisine && cuisine.qualifyingRecipeCount > 0 && (
          <button
            type="button"
            onClick={() => onFocusCuisine(cuisine.cuisine)}
            className="font-semibold text-purple-300 hover:text-purple-200"
          >
            Focus
          </button>
        )}
        {onSelectCuisine ? (
          <button
            type="button"
            onClick={() => {
              firePractice("recommendation_acted", `cuisine:${cuisine.cuisine}`);
              onSelectCuisine(cuisine.cuisine);
            }}
            className="font-semibold text-amber-300 hover:text-amber-200"
          >
            Order
          </button>
        ) : (
          <Link
            href={`/recipes?cuisine=${encodeURIComponent(cuisine.cuisine.toLowerCase())}`}
            className="font-semibold text-amber-300 hover:text-amber-200"
          >
            Explore
          </Link>
        )}
      </div>
    </div>
  );
}

export function CompactCuisineCard({
  cuisine,
  planetIcon,
  isSelected,
  onSelectCuisine,
  onFocusCuisine,
}: CompactCuisineCardProps): JSX.Element {
  return (
    <div
      className={`rounded-xl border bg-[#0c0c14]/85 p-4 transition-all ${
        isSelected ? "border-purple-500 shadow-[0_0_20px_rgba(192,132,252,0.2)]" : "border-white/10"
      } ${cuisine.qualifyingRecipeCount === 0 ? "opacity-65" : ""}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-base text-purple-300/80">{planetIcon}</span>
          <h3 className="truncate font-bold text-white">{cuisine.cuisine}</h3>
        </div>
        <OverallScoreBadge
          score={cuisine.overallScore}
          tier={cuisine.tier}
          tierLabel={cuisine.tierLabel}
          compact
        />
      </div>
      <p className="line-clamp-2 text-xs text-white/60">{cuisine.reasoning}</p>
      <CompactCuisineActions
        cuisine={cuisine}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
        {...(onFocusCuisine ? { onFocusCuisine } : {})}
      />
    </div>
  );
}
