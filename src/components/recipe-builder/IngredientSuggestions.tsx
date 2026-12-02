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
import type { SelectedIngredient } from "@/contexts/RecipeBuilderContext";
import { useRecipeBuilder } from "@/contexts/RecipeBuilderContext";
import {
  formatIngredientDisplayName,
  isBoilerplateCoverageIngredient,
} from "@/lib/ingredients/coverageQuality";
import {
  findCategoryDefinition,
  ingredientFamilySignature,
} from "@/lib/ingredients/recommendationScoring";
import { getAllIngredients } from "@/utils/foodRecommender";
import type { EnhancedIngredient } from "@/utils/foodRecommender";
import { FOCUS_RING } from "./focusRing";

const PROTEIN_CATEGORIES = new Set([
  "protein",
  "proteins",
  "meats",
  "meat",
  "poultry",
  "seafood",
  "eggs",
  "plant-based proteins",
  "legumes",
]);
const VEGETABLE_CATEGORIES = new Set(["vegetable", "vegetables"]);
const SPICE_HERB_CATEGORIES = new Set([
  "spice",
  "spices",
  "culinary_herb",
  "herb",
  "herbs",
  "seasoning",
  "seasonings",
]);
const GRAIN_CATEGORIES = new Set(["grain", "grains"]);
const FAT_ACID_CATEGORIES = new Set(["oil", "oils", "vinegar", "vinegars", "dairy", "nut_seed"]);

const ELEMENT_COMPLEMENTS: Record<string, string[]> = {
  Fire: ["Water", "Earth"],
  Water: ["Fire", "Air"],
  Earth: ["Air", "Water"],
  Air: ["Earth", "Fire"],
};

const PLANET_ELEMENTS: Record<string, string> = {
  Sun: "Fire",
  Moon: "Water",
  Mercury: "Air",
  Venus: "Earth",
  Mars: "Fire",
  Jupiter: "Air",
  Saturn: "Earth",
};

interface SuggestionItem {
  ingredient: EnhancedIngredient;
  displayName: string;
  reason: string;
  score: number;
}

function getDominantElement(
  props: Record<string, number> | undefined,
): { element: "Fire" | "Water" | "Earth" | "Air"; value: number } {
  if (!props) return { element: "Earth", value: 0.25 };
  let maxEl: "Fire" | "Water" | "Earth" | "Air" = "Earth";
  let maxVal = 0;
  for (const el of ["Fire", "Water", "Earth", "Air"] as const) {
    const val = props[el];
    if (typeof val === "number" && val > maxVal) {
      maxVal = val;
      maxEl = el;
    }
  }
  return { element: maxEl, value: maxVal };
}

type PairingRole = "protein" | "vegetable" | "aromatic" | "grain" | "accent" | "other";

function getCategoryRole(category: string | undefined): PairingRole {
  if (!category) return "other";
  const lower = category.toLowerCase();
  if (PROTEIN_CATEGORIES.has(lower)) return "protein";
  if (VEGETABLE_CATEGORIES.has(lower)) return "vegetable";
  if (SPICE_HERB_CATEGORIES.has(lower)) return "aromatic";
  if (GRAIN_CATEGORIES.has(lower)) return "grain";
  if (FAT_ACID_CATEGORIES.has(lower)) return "accent";
  return "other";
}

function extractPairingTerms(ing: Record<string, unknown>): string[] {
  const out: string[] = [];
  const pr = ing.pairingRecommendations;
  if (Array.isArray(pr)) {
    for (const p of pr) if (typeof p === "string") out.push(p.toLowerCase());
  } else if (pr && typeof pr === "object") {
    const comp = "complementary" in pr ? pr.complementary : undefined;
    const cont = "contrasting" in pr ? pr.contrasting : undefined;
    if (Array.isArray(comp)) {
      for (const p of comp) if (typeof p === "string") out.push(p.toLowerCase());
    }
    if (Array.isArray(cont)) {
      for (const p of cont) if (typeof p === "string") out.push(p.toLowerCase());
    }
  }
  if (Array.isArray(ing.affinities)) {
    for (const a of ing.affinities) if (typeof a === "string") out.push(a.toLowerCase());
  }
  return out;
}

function computeSuggestions(
  selectedIngredients: SelectedIngredient[],
  allIngredients: EnhancedIngredient[],
): SuggestionItem[] {
  if (selectedIngredients.length === 0) return [];

  const cleanCatalog = allIngredients.filter(
    (i) => !isBoilerplateCoverageIngredient(i),
  );
  const byLowerName = new Map<string, EnhancedIngredient>();
  for (const ing of cleanCatalog) {
    byLowerName.set(ing.name.toLowerCase(), ing);
    byLowerName.set(ing.name.toLowerCase().replace(/_/g, " "), ing);
  }

  const selectedNames = new Set(
    selectedIngredients.map((i) => i.name.toLowerCase().replace(/_/g, " ")),
  );
  const selectedFamilies = new Set(
    selectedIngredients.map((i) => ingredientFamilySignature(i.name)),
  );

  // Collect explicit culinary pairing targets from selected ingredients' catalog cards
  const directPairingTargets = new Set<string>();
  const selectedRoles = new Set<PairingRole>();
  const selectedElements: Record<string, number> = {
    Fire: 0,
    Water: 0,
    Earth: 0,
    Air: 0,
  };

  for (const sel of selectedIngredients) {
    selectedRoles.add(getCategoryRole(sel.category));
    if (sel.elementalProperties) {
      for (const [el, val] of Object.entries(sel.elementalProperties)) {
        if (typeof val === "number") {
          selectedElements[el] = (selectedElements[el] || 0) + val;
        }
      }
    }
    const card = byLowerName.get(sel.name.toLowerCase().replace(/_/g, " "));
    if (card) {
      for (const term of extractPairingTerms(card)) {
        directPairingTargets.add(term);
      }
    }
  }

  const fireSum = selectedElements.Fire ?? 0;
  const waterSum = selectedElements.Water ?? 0;
  const earthSum = selectedElements.Earth ?? 0;
  const airSum = selectedElements.Air ?? 0;
  const totalEl = fireSum + waterSum + earthSum + airSum || 1;
  const avgSelectedEl = {
    Fire: fireSum / totalEl,
    Water: waterSum / totalEl,
    Earth: earthSum / totalEl,
    Air: airSum / totalEl,
  };

  const { element: dominantEl } = getDominantElement(avgSelectedEl);
  const complementElements = ELEMENT_COMPLEMENTS[dominantEl] ?? ["Earth", "Water"];

  const neededRoles = new Set<PairingRole>();
  if (!selectedRoles.has("protein")) neededRoles.add("protein");
  if (!selectedRoles.has("vegetable")) neededRoles.add("vegetable");
  if (!selectedRoles.has("aromatic")) neededRoles.add("aromatic");
  if (!selectedRoles.has("grain")) neededRoles.add("grain");
  neededRoles.add("accent");
  if (neededRoles.size <= 1) {
    neededRoles.add("vegetable");
    neededRoles.add("aromatic");
    neededRoles.add("protein");
  }

  const scored: Array<SuggestionItem & { catId: string; family: string }> = [];

  for (const ing of cleanCatalog) {
    const normName = ing.name.toLowerCase().replace(/_/g, " ");
    if (selectedNames.has(normName)) continue;
    const fam = ingredientFamilySignature(ing.name);
    if (selectedFamilies.has(fam)) continue;

    const role = getCategoryRole(ing.category);
    if (!neededRoles.has(role) && !directPairingTargets.has(normName)) continue;

    const ingDominant = getDominantElement(ing.elementalProperties);
    let score = 0;
    let reason = "";

    // 1. Authentic culinary pairing match (bidirectional!)
    const isDirectTarget =
      directPairingTargets.has(normName) ||
      [...directPairingTargets].some(
        (t) => t.length >= 4 && (normName === t || normName.endsWith(` ${t}`)),
      );
    const reverseTerms = extractPairingTerms(ing);
    const isReverseMatch = reverseTerms.some((t) => selectedNames.has(t));

    if (isDirectTarget || isReverseMatch) {
      score += 4.2;
      reason = `Classic culinary pairing (${findCategoryDefinition(ing.category).name})`;
    }

    // 2. Structural meal-role complementarity
    if (neededRoles.has(role)) {
      score += role === "aromatic" || role === "vegetable" ? 2.1 : 1.8;
    }

    // 3. Continuous elemental balance toward harmonic equilibrium
    const ingEl = ing.elementalProperties ?? { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };
    if (complementElements.includes(ingDominant.element)) {
      const complementStrength = Number(ingEl[ingDominant.element] ?? 0.25);
      score += 1.4 + complementStrength * 1.2;
      if (!reason) {
        reason = `Balances ${dominantEl} with ${ingDominant.element}`;
      }
    } else if (ingDominant.element === dominantEl) {
      score += 0.65;
      if (!reason) {
        reason = `Reinforces ${dominantEl} character`;
      }
    }

    if (!reason) {
      if (role === "vegetable") reason = "Adds fresh vegetal texture";
      else if (role === "aromatic") reason = "Builds aromatic flavor depth";
      else if (role === "protein") reason = "Anchors savory protein structure";
      else if (role === "grain") reason = "Provides grounding starch body";
      else reason = "Rounds fat, acid, and finish";
    }

    if (score > 1.5) {
      scored.push({
        ingredient: ing,
        displayName: formatIngredientDisplayName(ing.name),
        reason,
        score,
        catId: findCategoryDefinition(ing.category).id,
        family: fam,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName));

  // Diversify top 8 across categories & ingredient families (max 2 per category)
  const selectedOut: SuggestionItem[] = [];
  const catCounts = new Map<string, number>();
  const usedFamilies = new Set<string>();

  for (const candidate of scored.slice(0, 80)) {
    if (selectedOut.length >= 8) break;
    if (usedFamilies.has(candidate.family)) continue;
    const seenCat = catCounts.get(candidate.catId) ?? 0;
    if (seenCat >= 2) continue;

    usedFamilies.add(candidate.family);
    catCounts.set(candidate.catId, seenCat + 1);
    selectedOut.push({
      ingredient: candidate.ingredient,
      displayName: candidate.displayName,
      reason: candidate.reason,
      score: candidate.score,
    });
  }

  return selectedOut;
}

// ===== Component =====

interface IngredientSuggestionsProps {
  className?: string;
}

export default function IngredientSuggestions({
  className = "",
}: IngredientSuggestionsProps): React.JSX.Element | null {
  const { selectedIngredients, addIngredient, hasIngredient } =
    useRecipeBuilder();

  const allIngredients = useMemo(() => {
    try {
      return getAllIngredients();
    } catch {
      return [];
    }
  }, []);

  const suggestions = useMemo(
    () => computeSuggestions(selectedIngredients, allIngredients),
    [selectedIngredients, allIngredients],
  );

  if (selectedIngredients.length === 0 || suggestions.length === 0) {
    return null;
  }

  const handleAdd = (ing: EnhancedIngredient): void => {
    addIngredient({
      name: ing.name,
      ...(ing.category ? { category: ing.category } : {}),
      elementalProperties: ing.elementalProperties,
    });
  };

  const lastSelected = selectedIngredients[selectedIngredients.length - 1];
  if (!lastSelected) return null;
  const lastDominant = getDominantElement(lastSelected.elementalProperties);

  const planetKey = Object.entries(PLANET_ELEMENTS).find(
    ([, el]) => el === lastDominant.element,
  );
  const planetName = planetKey ? planetKey[0] : null;

  return (
    <div className={`glass-card-premium rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-950/25 via-purple-950/20 to-indigo-950/25 p-4 shadow-lg ${className}`}>
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm" aria-hidden>⚡</span>
          <p className="text-xs font-semibold text-indigo-300">
            Alchemical Synergy &bull; Harmonizing with &quot;{formatIngredientDisplayName(lastSelected.name)}&quot;
            {planetName && (
              <span className="text-indigo-400/80 font-normal">
                {" "}
                ({planetName} · {lastDominant.element})
              </span>
            )}
          </p>
        </div>
        <span className="t-mono text-[10px] text-indigo-400/50 hidden sm:inline">
          culinary &amp; harmonic pairings
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((s) => {
          const isAlready = hasIngredient(s.ingredient.name);
          return (
            <button
              key={s.ingredient.name}
              type="button"
              onClick={() => !isAlready && handleAdd(s.ingredient)}
              disabled={isAlready}
              className={`
                inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium transition-all ${FOCUS_RING}
                ${isAlready
                  ? "bg-white/[0.03] text-white/30 border border-white/5 cursor-default opacity-50"
                  : "bg-white/[0.05] hover:bg-indigo-500/20 text-white/90 hover:text-white border border-white/10 hover:border-indigo-400/40 hover:shadow-[0_0_10px_rgba(99,102,241,0.2)] cursor-pointer active:scale-95"
                }
              `}
              title={s.reason}
            >
              <span>{s.displayName}</span>
              {!isAlready ? (
                <span className="text-indigo-400 font-bold">+</span>
              ) : (
                <span className="text-white/30 text-[10px]">✓</span>
              )}
            </button>
          );
        })}
      </div>
      <p className="t-mono text-[10px] text-indigo-300/60 mt-2">
        Click to incorporate. Pairings weave culinary flavor affinities with elemental balance across food groups.
      </p>
    </div>
  );
}
