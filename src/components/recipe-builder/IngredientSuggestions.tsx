"use client";

/**
 * Ingredient Suggestions
 * Shows complementary ingredient suggestions after a user selects an ingredient.
 * Combines curated culinary pairing affinities, taste/flavor harmony, elemental
 * balance, and Maximal Marginal Relevance (MMR) category diversification.
 *
 * @file src/components/recipe-builder/IngredientSuggestions.tsx
 */

import React, { useMemo } from "react";
import { useRecipeBuilder } from "@/contexts/RecipeBuilderContext";
import { enrichIngredientCulinaryProfile } from "@/data/ingredients/culinaryEnrichment";
import { formatIngredientDisplayName } from "@/lib/ingredients/coverageQuality";
import { getBuilderIngredients, type BuilderIngredient } from "./builderIngredientCatalog";
import { FOCUS_RING } from "./focusRing";
import {
  computeSuggestions,
  getDominantElement,
  PLANET_ELEMENTS,
  type SuggestionItem,
} from "./ingredientSuggestionScoring";

interface SuggestionChipProps {
  suggestion: SuggestionItem;
  isAlready: boolean;
  onAdd: (ing: BuilderIngredient) => void;
}

function SuggestionChip({ suggestion, isAlready, onAdd }: SuggestionChipProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => !isAlready && onAdd(suggestion.ingredient)}
      disabled={isAlready}
      className={`
        inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium transition-all ${FOCUS_RING}
        ${isAlready
          ? "bg-white/[0.03] text-white/30 border border-white/5 cursor-default opacity-50"
          : "bg-white/[0.05] hover:bg-indigo-500/20 text-white/90 hover:text-white border border-white/10 hover:border-indigo-400/40 hover:shadow-[0_0_10px_rgba(99,102,241,0.2)] cursor-pointer active:scale-95"
        }
      `}
      title={suggestion.reason}
    >
      <span>{suggestion.displayName}</span>
      {!isAlready ? (
        <span className="text-indigo-400 font-bold">+</span>
      ) : (
        <span className="text-white/30 text-[10px]">✓</span>
      )}
    </button>
  );
}

interface SuggestionHeaderProps {
  lastName: string;
  planetName: string | null;
  element: string;
}

function SuggestionHeader({ lastName, planetName, element }: SuggestionHeaderProps): React.JSX.Element {
  return (
    <div className="flex items-center justify-between mb-2.5">
      <div className="flex items-center gap-2">
        <span className="text-sm" aria-hidden>⚡</span>
        <p className="text-xs font-semibold text-indigo-300">
          Alchemical Synergy &bull; Harmonizing with &quot;{formatIngredientDisplayName(lastName)}&quot;
          {planetName && (
            <span className="text-indigo-400/80 font-normal">
              {" "}({planetName} · {element})
            </span>
          )}
        </p>
      </div>
      <span className="t-mono text-[10px] text-indigo-400/50 hidden sm:inline">
        culinary &amp; harmonic pairings
      </span>
    </div>
  );
}

interface IngredientSuggestionsProps {
  className?: string;
}

export default function IngredientSuggestions({
  className = "",
}: IngredientSuggestionsProps): React.JSX.Element | null {
  const { selectedIngredients, addIngredient, hasIngredient } = useRecipeBuilder();
  const allIngredients = useMemo(() => {
    try {
      return getBuilderIngredients().map((ing) => enrichIngredientCulinaryProfile(ing.name, ing));
    } catch {
      return [];
    }
  }, []);
  const suggestions = useMemo(
    () => computeSuggestions(selectedIngredients, allIngredients),
    [selectedIngredients, allIngredients],
  );
  const lastSelected = selectedIngredients[selectedIngredients.length - 1];
  if (!lastSelected || suggestions.length === 0) return null;

  const handleAdd = (ing: BuilderIngredient): void => {
    addIngredient({
      name: ing.name,
      ...(ing.category ? { category: ing.category } : {}),
      elementalProperties: ing.elementalProperties,
    });
  };
  const lastDominant = getDominantElement(lastSelected.elementalProperties);
  const planetKey = Object.entries(PLANET_ELEMENTS).find(([, el]) => el === lastDominant.element);
  const planetName = planetKey ? planetKey[0] : null;

  return (
    <div className={`glass-card-premium rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-950/25 via-purple-950/20 to-indigo-950/25 p-4 shadow-lg ${className}`}>
      <SuggestionHeader lastName={lastSelected.name} planetName={planetName} element={lastDominant.element} />
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((s) => (
          <SuggestionChip
            key={s.ingredient.name}
            suggestion={s}
            isAlready={hasIngredient(s.ingredient.name)}
            onAdd={handleAdd}
          />
        ))}
      </div>
      <p className="t-mono text-[10px] text-indigo-300/60 mt-2">
        Click to incorporate. Pairings weave culinary flavor affinities with elemental balance across food groups.
      </p>
    </div>
  );
}
