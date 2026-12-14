"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import React, { useState, useEffect, useCallback, useMemo, type JSX } from "react";
import { trackClientError } from "@/components/analytics/PageViewTracker";
import { AddToMealPlanButton } from "@/components/recipes/AddToMealPlanButton";
import { DiscoverySection } from "@/components/recipes/DiscoverySection";
import { FlavorTuningPanel } from "@/components/recipes/FlavorTuningPanel";
import { InteractiveInstruction } from "@/components/recipes/InteractiveInstruction";
import { NutritionVisualization, type NutritionData } from "@/components/recipes/NutritionVisualization";
import { RecipeAttribution } from "@/components/recipes/RecipeAttribution";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { RiffOnThisLink } from "@/components/recipes/RiffOnThisLink";
import { SocialSection } from "@/components/recipes/SocialSection";
import { TimeShortcutsPanel } from "@/components/recipes/TimeShortcutsPanel";
import { useToast } from "@/components/ToastProvider";
import { useGroceryCart } from "@/contexts/GroceryCartContext";
import { parseDietaryPersonaParam } from "@/data/adaptations/personas";
import { _logger } from "@/lib/logger";
import type { Recipe, IngredientAlchemicalSummary } from "@/types/recipe";
import {
  resolveAdaptedRecipeState,
  type DietaryMode,
  type AdaptationResult,
} from "@/utils/dietaryAdaptationState";
import { roundedCalories } from "@/utils/roundedCalories";
import { analyzeTimeShortcuts, type TimeBudget, type TimeShortcutResult } from "@/utils/timeShortcuts";

const OrderIngredientsModal = dynamic(
  () =>
    import("@/components/order/OrderIngredientsModal").then(
      (m) => m.OrderIngredientsModal,
    ),
  { ssr: false },
);
const IngredientDrawer = dynamic(
  () =>
    import("@/components/recipes/IngredientDrawer").then(
      (m) => m.IngredientDrawer,
    ),
  { ssr: false },
);
const TechniqueModal = dynamic(
  () =>
    import("@/components/recipes/TechniqueModal").then((m) => m.TechniqueModal),
  { ssr: false },
);

const DietaryAdaptationPanel = dynamic(
  () =>
    import("@/components/recipes/DietaryAdaptationPanel").then(
      (m) => m.DietaryAdaptationPanel,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 animate-pulse h-28" />
    ),
  },
);

// ===== Constants =====

const ELEMENT_ICONS: Record<string, string> = {
  Fire: "\u{1F525}",
  Water: "\u{1F4A7}",
  Earth: "\u{1F30D}",
  Air: "\u{1F4A8}",
};

const ELEMENT_COLORS: Record<string, { bar: string; text: string; bg: string }> = {
  Fire: { bar: "bg-red-500", text: "text-red-400", bg: "bg-red-500/10" },
  Water: { bar: "bg-blue-500", text: "text-blue-400", bg: "bg-blue-500/10" },
  Earth: { bar: "bg-amber-600", text: "text-amber-400", bg: "bg-amber-500/10" },
  Air: { bar: "bg-sky-400", text: "text-sky-400", bg: "bg-sky-500/10" },
};

const PLANET_ICONS: Record<string, string> = {
  Sun: "\u2609",
  Moon: "\u263D",
  Mercury: "\u263F",
  Venus: "\u2640",
  Mars: "\u2642",
  Jupiter: "\u2643",
  Saturn: "\u2644",
  Uranus: "\u2645",
  Neptune: "\u2646",
  Pluto: "\u2647",
};

const SPICE_LEVEL_DISPLAY: Record<string, { label: string; color: string; dots: number }> = {
  "None": { label: "No Spice", color: "text-white/60", dots: 0 },
  "none": { label: "No Spice", color: "text-white/60", dots: 0 },
  "mild": { label: "Mild", color: "text-green-400", dots: 1 },
  "Mild": { label: "Mild", color: "text-green-400", dots: 1 },
  "medium": { label: "Medium", color: "text-yellow-400", dots: 2 },
  "Medium": { label: "Medium", color: "text-yellow-400", dots: 2 },
  "hot": { label: "Hot", color: "text-orange-400", dots: 3 },
  "Hot": { label: "Hot", color: "text-orange-400", dots: 3 },
  "very hot": { label: "Very Hot", color: "text-red-400", dots: 4 },
  "Very Hot": { label: "Very Hot", color: "text-red-400", dots: 4 },
};

interface ExtendedRecipeDetails {
  baseServingSize?: number;
  servings?: number;
  details?: {
    prepTimeMinutes?: number;
    cookTimeMinutes?: number;
    spiceLevel?: string | number;
  };
  cookingMethods?: string[];
}

interface ExtendedNutrition {
  calories?: number;
  protein?: number;
  proteinG?: number;
  carbs?: number;
  carbsG?: number;
  fat?: number;
  fatG?: number;
  fiber?: number;
  fiberG?: number;
  sodium?: number;
  sodiumMg?: number;
  sugar?: number;
  sugarG?: number;
  vitamins?: string[];
  minerals?: string[];
}

interface ExtendedSubstitution {
  original?: string;
  originalIngredient?: string;
  alternatives?: string[];
  substituteOptions?: string[];
}

// ===== Helpers =====

function getBaseServings(recipe: Recipe): number {
  const ext = recipe as Recipe & ExtendedRecipeDetails;
  return (
    ext.baseServingSize ??
    recipe.servingSize ??
    recipe.numberOfServings ??
    ext.servings ??
    1
  );
}

function formatTime(minutes: number | undefined): string {
  if (!minutes || minutes <= 0) return "";
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

/** Strip a leading "Step 3:" / "3." / "3)" enumerator from instruction text.
 * The instructions UI renders its own numbered badges, so an inline enumerator
 * from the source would render as a double number. */
function stripStepPrefix(text: string): string {
  return text.replace(/^\s*(?:step\s*)?\d+\s*[:.)]\s*/i, "").trim();
}

function getTimeMinutes(recipe: Recipe): { prep: number; cook: number } {
  const ext = recipe as Recipe & ExtendedRecipeDetails;
  if (ext.details?.prepTimeMinutes != null) {
    return { prep: ext.details.prepTimeMinutes, cook: ext.details.cookTimeMinutes ?? 0 };
  }
  // Fallback: parse string times
  const parseTime = (t?: string): number => {
    if (!t) return 0;
    const match = t.match(/(\d+)/);
    return match ? parseInt(match[1] ?? "", 10) : 0;
  };
  return { prep: parseTime(recipe.prepTime), cook: parseTime(recipe.cookTime) };
}

function getCookingMethods(recipe: Recipe): string[] {
  const ext = recipe as Recipe & ExtendedRecipeDetails;
  const methods = ext.cookingMethods ?? recipe.cookingMethod ?? [];
  const arr = Array.isArray(methods) ? methods : [methods];
  return arr.map((m) => (typeof m === "string" ? m : (m as { name?: string }).name ?? "")).filter(Boolean);
}

function getMealTypes(recipe: Recipe): string[] {
  if (!recipe.mealType) return [];
  return Array.isArray(recipe.mealType) ? recipe.mealType : [recipe.mealType];
}

function getSeasons(recipe: Recipe): string[] {
  if (!recipe.season) return [];
  return Array.isArray(recipe.season) ? recipe.season : [recipe.season];
}

function getSpiceLevel(recipe: Recipe): string {
  const ext = recipe as Recipe & ExtendedRecipeDetails;
  const level = recipe.spiceLevel ?? ext.details?.spiceLevel;
  if (typeof level === "number") {
    if (level === 0) return "None";
    if (level <= 2) return "Mild";
    if (level <= 4) return "Medium";
    if (level <= 6) return "Hot";
    return "Very Hot";
  }
  return level ?? "";
}

function getPlanetaryInfluences(recipe: Recipe): string[] {
  const pi = recipe.planetaryInfluences;
  if (pi && typeof pi === "object" && !Array.isArray(pi)) {
    const { favorable, neutral = [] } = pi;
    return [...favorable, ...neutral];
  }
  if (Array.isArray(pi)) return pi;
  const astro = recipe.astrologicalInfluences;
  if (Array.isArray(astro)) return astro;
  return [];
}

function getZodiacInfluences(recipe: Recipe): string[] {
  const zi = recipe.zodiacInfluences;
  if (Array.isArray(zi)) return zi.map((z) => (typeof z === "string" ? z : (z as { name?: string }).name ?? "")).filter(Boolean);
  return [];
}

function getLunarPhases(recipe: Recipe): string[] {
  const lp = recipe.lunarPhaseInfluences;
  if (Array.isArray(lp)) return lp;
  return [];
}

function getNutrition(recipe: Recipe): NutritionData | null {
  const n = recipe.nutrition as ExtendedNutrition | undefined;
  if (!n) return null;
  return {
    calories: n.calories,
    protein: n.protein ?? n.proteinG,
    carbs: n.carbs ?? n.carbsG,
    fat: n.fat ?? n.fatG,
    fiber: n.fiber ?? n.fiberG,
    sodium: n.sodium ?? n.sodiumMg,
    sugar: n.sugar ?? n.sugarG,
    vitamins: n.vitamins,
    minerals: n.minerals,
  };
}

function getSubstitutions(recipe: Recipe): Array<{ original: string; alternatives: string[] }> {
  const subs = recipe.substitutions;
  if (!subs) return [];
  if (Array.isArray(subs)) {
    return subs.map((s) => {
      const ext = s as (typeof s & ExtendedSubstitution);
      return {
        original: s.original.trim() !== "" ? s.original : (ext.originalIngredient ?? ""),
        alternatives: s.alternatives.length > 0 ? s.alternatives : (ext.substituteOptions ?? []),
      };
    });
  }
  // Object format fallback
  return Object.entries(subs).map(([key, value]) => ({
    original: key,
    alternatives: Array.isArray(value) ? value : [String(value)],
  }));
}

function getPairingRecommendations(recipe: Recipe): Record<string, string[]> | null {
  const pr = recipe.pairingRecommendations;
  if (!pr) return null;
  if (Array.isArray(pr)) {
    return { suggestions: pr };
  }
  if (typeof pr === "object") {
    const result: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(pr)) {
      if (Array.isArray(value) && value.length > 0) {
        result[key] = value;
      }
    }
    return Object.keys(result).length > 0 ? result : null;
  }
  return null;
}

function AdaptedInstructionsNotice({
  adaptation,
}: {
  adaptation: AdaptationResult | null;
}): JSX.Element | null {
  if (!adaptation || adaptation.swaps.length === 0) return null;
  const swapSummary = adaptation.swaps
    .map((s) => `${s.from.name} \u2192 ${s.to.name}`)
    .join(", ");
  if (adaptation.instructionEdits.length > 0) {
    return (
      <div
        role="note"
        aria-label="Adapted instructions notice"
        className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
      >
        Adapted instructions ({adaptation.mode}): replaced {swapSummary} inline
        across {adaptation.instructionEdits.length} step
        {adaptation.instructionEdits.length === 1 ? "" : "s"}. Only ingredient
        references were updated. Review remaining references, quantities,
        cooking times and temperatures for the substitutions.
      </div>
    );
  }
  return (
    <div
      role="note"
      aria-label="Adapted instructions notice"
      className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
    >
      Preview adaptation active ({adaptation.mode}): substitute {swapSummary}{" "}
      where referenced in the original steps below.
      {" "}Cooking times, temperatures and quantities still follow the original recipe.
    </div>
  );
}

function OriginalReadingsNotice({
  hasSwaps,
  recomputed = false,
}: {
  hasSwaps: boolean;
  recomputed?: boolean;
}): JSX.Element | null {
  if (!hasSwaps || recomputed) return null;
  return (
    <p className="mb-3 rounded border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-xs text-amber-200/80">
      Original recipe reading &mdash; preview swaps are not recomputed here.
    </p>
  );
}

export function buildPlainTextRecipe(
  recipe: Recipe,
  servings: number,
  ingredients: Recipe["ingredients"] = recipe.ingredients,
  title: string = recipe.name,
  instructions: string[] = recipe.instructions,
  nutritionOverride?: NutritionData | null,
  adaptation: AdaptationResult | null = null,
): string {
  const baseServings = getBaseServings(recipe);
  const scale = servings / baseServings;
  const times = getTimeMinutes(recipe);
  const methods = getCookingMethods(recipe);
  const nutrition = nutritionOverride !== undefined ? nutritionOverride : getNutrition(recipe);
  const subs = getSubstitutions(recipe);

  let text = "";
  text += `${"=".repeat(50)}\n`;
  text += `${title}\n`;
  text += `${"=".repeat(50)}\n\n`;

  if (recipe.description) {
    text += `${recipe.description}\n\n`;
  }

  text += `Cuisine: ${recipe.cuisine ?? "N/A"}\n`;
  text += `Servings: ${servings}\n`;
  if (times.prep) text += `Prep Time: ${formatTime(times.prep)}\n`;
  if (times.cook) text += `Cook Time: ${formatTime(times.cook)}\n`;
  if (times.prep && times.cook) text += `Total Time: ${formatTime(times.prep + times.cook)}\n`;
  if (methods.length > 0) text += `Cooking Methods: ${methods.join(", ")}\n`;
  const spice = getSpiceLevel(recipe);
  if (spice) text += `Spice Level: ${spice}\n`;
  text += "\n";

  text += `--- INGREDIENTS (${servings} servings) ---\n\n`;
  ingredients.forEach((ing) => {
    const amount = ing.amount ? (Math.round(ing.amount * scale * 100) / 100) : "";
    text += `- ${amount} ${ing.unit} ${ing.name}`.trim();
    if (ing.notes) text += ` (${ing.notes})`;
    text += "\n";
  });
  text += "\n";

  text += `--- INSTRUCTIONS ---\n\n`;
  if (adaptation && adaptation.swaps.length > 0) {
    text += "Adaptation preview: ingredient references may be updated; review quantities, cooking times and temperatures for the substitutions.\n\n";
  }
  instructions.forEach((inst, i) => {
    text += `${i + 1}. ${stripStepPrefix(inst)}\n\n`;
  });

  if (nutrition) {
    text += `--- NUTRITION (per serving) ---\n\n`;
    if (adaptation && adaptation.swaps.length > 0) {
      text += adaptation.recomputedNutrition
        ? "Estimated from adapted ingredients.\n"
        : "Original recipe reading; adapted nutrition is unavailable.\n";
    }
    const kcal = roundedCalories(nutrition.calories);
    if (kcal !== null) text += `Calories: ${kcal}\n`;
    if (nutrition.protein) text += `Protein: ${nutrition.protein}g\n`;
    if (nutrition.carbs) text += `Carbs: ${nutrition.carbs}g\n`;
    if (nutrition.fat) text += `Fat: ${nutrition.fat}g\n`;
    if (nutrition.fiber) text += `Fiber: ${nutrition.fiber}g\n`;
    text += "\n";
  }

  if (subs.length > 0) {
    text += `--- SUBSTITUTIONS ---\n\n`;
    subs.forEach((s) => {
      text += `- ${s.original}: ${s.alternatives.join(", ")}\n`;
    });
    text += "\n";
  }

  text += `\nFrom Alchm.kitchen\n`;
  return text;
}

// ===== Section Components =====

function SectionCard({ title, icon, children, className = "" }: {
  title: string;
  icon?: string;
  children: React.ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <div className={`glass-card-premium rounded-2xl border border-white/8 p-6 ${className}`}>
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-300">
        {icon && <span className="text-2xl not-italic">{icon}</span>}
        {title}
      </h2>
      {children}
    </div>
  );
}

function ElementalBar({ element, value }: { element: string; value: number }): JSX.Element {
  const colors = ELEMENT_COLORS[element] ?? { bar: "bg-white/10", text: "text-white/60", bg: "bg-white/10/10" };
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="w-6 text-center text-lg">{ELEMENT_ICONS[element] ?? ""}</span>
      <span className={`w-14 text-sm font-medium ${colors.text}`}>{element}</span>
      <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${colors.bar} transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-10 text-right text-sm text-white/60">{pct}%</span>
    </div>
  );
}

function SpiceMeter({ level }: { level: string }): JSX.Element {
  const config = SPICE_LEVEL_DISPLAY[level] ?? { label: level, color: "text-white/60", dots: 0 };
  return (
    <div className="flex items-center gap-2">
      <span className={`text-sm font-medium ${config.color}`}>{config.label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-2 h-2 rounded-full ${i <= config.dots ? "bg-red-500" : "bg-white/10"}`}
          />
        ))}
      </div>
    </div>
  );
}

// ===== Alchemical Score Components =====

const ESMS_CONFIG = {
  Spirit:    { color: "#f59e0b", stroke: "stroke-amber-400",    text: "text-amber-400",    label: "Spirit",    symbol: "\u2609" },
  Essence:   { color: "#6366f1", stroke: "stroke-indigo-400",   text: "text-indigo-400",   label: "Essence",   symbol: "\u2640" },
  Matter:    { color: "#10b981", stroke: "stroke-emerald-400",  text: "text-emerald-400",  label: "Matter",    symbol: "\u2295" },
  Substance: { color: "#a855f7", stroke: "stroke-purple-400",   text: "text-purple-400",   label: "Substance", symbol: "\u2641" },
} as const;

const MONICA_COMPONENT_CONFIG = {
  Heat:       { color: "#f97316", stroke: "stroke-orange-400",  text: "text-orange-400",  label: "Heat",       symbol: "\u{1F525}" },
  Entropy:    { color: "#3b82f6", stroke: "stroke-blue-400",    text: "text-blue-400",    label: "Entropy",    symbol: "\u{1F4A7}" },
  Reactivity: { color: "#eab308", stroke: "stroke-yellow-400",  text: "text-yellow-400",  label: "Reactivity", symbol: "\u26A1" },
} as const;

// Segmented SVG donut: renders stacked circles using stroke-dasharray + offset
interface DonutSegment { value: number; color: string; label: string; }

function SegmentedDonut({
  segments,
  centerLabel,
  centerSublabel,
}: {
  segments: DonutSegment[];
  centerLabel: string;
  centerSublabel?: string;
}): JSX.Element | null {
  // r = 15.9155 → circumference ≈ 100, convenient for percentage math
  const r = 15.9155;
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) return null;

  let accumulated = 0;
  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        {/* Background track */}
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgb(30,41,59)" strokeWidth="3.5" />
        {segments.map((seg, i) => {
          const pct = (seg.value / total) * 100;
          const dashOffset = 100 - accumulated;
          accumulated += pct;
          return (
            <circle
              key={i}
              cx="18" cy="18" r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="3.5"
              strokeDasharray={`${pct} ${100 - pct}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-white leading-tight">{centerLabel}</span>
        {centerSublabel && <span className="text-xs text-white/60 leading-tight">{centerSublabel}</span>}
      </div>
    </div>
  );
}

function DonutLegend({ segments, total }: { segments: DonutSegment[]; total: number }): JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-3">
      {segments.map((seg) => (
        <div key={seg.label} className="flex items-center gap-1.5 text-xs">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: seg.color }} />
          <span className="text-white/60 truncate">{seg.label}</span>
          <span className="text-white/80 font-medium ml-auto">
            {total > 0 ? Math.round((seg.value / total) * 100) : 0}%
          </span>
        </div>
      ))}
    </div>
  );
}

function computeMonicaComponents(
  alchemical: {
    spirit: number;
    essence: number;
    matter: number;
    substance: number;
  },
  elements: {
    fire: number;
    water: number;
    earth: number;
    air: number;
  },
): { Heat: number; Entropy: number; Reactivity: number } {
  const { spirit, essence, matter, substance } = alchemical;
  const { fire, water, earth, air } = elements;
  const denomHeat = Math.max(0.0001, substance + essence + matter + water + air + earth);
  const Heat = (spirit * spirit + fire * fire) / (denomHeat * denomHeat);

  const denomEntropy = Math.max(0.0001, essence + matter + earth + water);
  const Entropy = (spirit * spirit + substance * substance + fire * fire + air * air) / (denomEntropy * denomEntropy);

  const denomReactivity = Math.max(0.0001, matter + earth);
  const Reactivity = (spirit * spirit + substance * substance + essence * essence + fire * fire + air * air + water * water) / (denomReactivity * denomReactivity);

  return { Heat, Entropy, Reactivity };
}

interface ASharpBlockProps {
  ingAlch: IngredientAlchemicalSummary | undefined;
  aSharp: number;
  ingTotalASharp: number;
  aSharpSegments: DonutSegment[];
  ingASharpSegments: DonutSegment[];
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

function ASharpBlock({
  ingAlch,
  aSharp,
  ingTotalASharp,
  aSharpSegments,
  ingASharpSegments,
  spirit,
  essence,
  matter,
  substance,
}: ASharpBlockProps): JSX.Element {
  const useSummary = ingTotalASharp > 0 && Boolean(ingAlch);
  const value = useSummary ? ingTotalASharp : aSharp;
  const segments = useSummary ? ingASharpSegments : aSharpSegments;
  const componentValue = (prop: "Spirit" | "Essence" | "Matter" | "Substance"): number => {
    if (useSummary && ingAlch) {
      return prop === "Spirit" ? ingAlch.totalSpirit
        : prop === "Essence" ? ingAlch.totalEssence
        : prop === "Matter" ? ingAlch.totalMatter
        : ingAlch.totalSubstance;
    }
    return prop === "Spirit" ? spirit
      : prop === "Essence" ? essence
      : prop === "Matter" ? matter
      : substance;
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-white/80">
          A<sup className="text-amber-400">#</sup>
        </span>
        <span className="text-xs text-white/60 font-mono">
          Σ ingredients ={" "}
          <span className="text-amber-300 font-bold">{value.toFixed(2)}</span>
        </span>
      </div>

      <SegmentedDonut
        segments={segments}
        centerLabel={value.toFixed(1)}
        centerSublabel="A#"
      />

      <div className="grid grid-cols-2 gap-1.5 mt-3">
        {(["Spirit", "Essence", "Matter", "Substance"] as const).map((prop) => {
          const val = componentValue(prop);
          const cfg = ESMS_CONFIG[prop];
          if (val === 0) return null;
          return (
            <div key={prop} className="flex items-center gap-1.5 text-xs">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: cfg.color }} />
              <span className="text-white/60">{cfg.label}</span>
              <span className={`${cfg.text} font-semibold ml-auto`}>{val.toFixed(2)}</span>
            </div>
          );
        })}
      </div>

      {useSummary && ingAlch && ingAlch.matchRate < 1 && (
        <p className="text-xs text-white/60 mt-2">
          {Math.round(ingAlch.matchRate * 100)}% of ingredients matched in alchemical database
        </p>
      )}
    </div>
  );
}

function AlchemicalScoreSection({ recipe, hasSwaps }: { recipe: Recipe; hasSwaps: boolean }): JSX.Element | null {
  const spirit    = recipe.spirit    ?? 0;
  const essence   = recipe.essence   ?? 0;
  const matter    = recipe.matter    ?? 0;
  const substance = recipe.substance ?? 0;
  const aSharp    = spirit + essence + matter + substance;

  const fire  = recipe.elementalProperties.Fire;
  const water = recipe.elementalProperties.Water;
  const earth = recipe.elementalProperties.Earth;
  const air   = recipe.elementalProperties.Air;

  const { Heat, Entropy, Reactivity } = computeMonicaComponents(
    { spirit, essence, matter, substance },
    { fire, water, earth, air },
  );
  const monicaComponentTotal = Heat + Entropy + Reactivity;

  const aSharpSegments: DonutSegment[] = (
    [
      { key: "Spirit"    as const, value: spirit    },
      { key: "Essence"   as const, value: essence   },
      { key: "Matter"    as const, value: matter    },
      { key: "Substance" as const, value: substance },
    ] as Array<{ key: keyof typeof ESMS_CONFIG; value: number }>
  )
    .filter((s) => s.value > 0)
    .map((s) => ({ value: s.value, color: ESMS_CONFIG[s.key].color, label: ESMS_CONFIG[s.key].label }));

  const monicaSegments: DonutSegment[] = (
    [
      { key: "Heat"       as const, value: Heat       },
      { key: "Entropy"    as const, value: Entropy    },
      { key: "Reactivity" as const, value: Reactivity },
    ] as Array<{ key: keyof typeof MONICA_COMPONENT_CONFIG; value: number }>
  )
    .filter((s) => s.value > 0)
    .map((s) => ({ value: s.value, color: MONICA_COMPONENT_CONFIG[s.key].color, label: MONICA_COMPONENT_CONFIG[s.key].label }));

  const { monicaScore } = recipe;
  const monicaLabel  = recipe.monicaScoreLabel;
  const rawMonica    = recipe.monicaOptimization?.optimizedMonica;

  // Ingredient-summed alchemical quantities
  const ingAlch = recipe.ingredientAlchemicalSummary;
  const ingTotalASharp = ingAlch?.totalASharp ?? 0;
  const ingASharpSegments: DonutSegment[] = ingAlch
    ? (
        [
          { key: "Spirit"    as const, value: ingAlch.totalSpirit    },
          { key: "Essence"   as const, value: ingAlch.totalEssence   },
          { key: "Matter"    as const, value: ingAlch.totalMatter    },
          { key: "Substance" as const, value: ingAlch.totalSubstance },
        ] as Array<{ key: keyof typeof ESMS_CONFIG; value: number }>
      )
        .filter((s) => s.value > 0)
        .map((s) => ({ value: s.value, color: ESMS_CONFIG[s.key].color, label: ESMS_CONFIG[s.key].label }))
    : [];

  const hasASharp = aSharp > 0;
  const hasIngASharp = ingTotalASharp > 0;
  const hasMonicaDisplay = monicaScore != null || monicaComponentTotal > 0;

  if (!hasASharp && !hasIngASharp && !hasMonicaDisplay) return null;

  return (
    <SectionCard title="Alchemical Scores" icon={"\u2697\uFE0F"}>
      <OriginalReadingsNotice hasSwaps={hasSwaps} />
      <div className="space-y-6">
        {(hasASharp || hasIngASharp) && (
          <ASharpBlock
            ingAlch={ingAlch}
            aSharp={aSharp}
            ingTotalASharp={ingTotalASharp}
            aSharpSegments={aSharpSegments}
            ingASharpSegments={ingASharpSegments}
            spirit={spirit}
            essence={essence}
            matter={matter}
            substance={substance}
          />
        )}

        {(hasASharp || hasIngASharp) && hasMonicaDisplay && (
          <div className="border-t border-white/10" />
        )}

        {/* ── Monica gauge ── */}
        {hasMonicaDisplay && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-sm font-semibold text-white/80">Monica</span>
                <span className="text-xs text-white/60 ml-2">Constant</span>
              </div>
              {rawMonica != null && (
                <span className="text-xs text-white/60 font-mono">
                  M = <span className="text-indigo-300 font-bold">{rawMonica.toFixed(3)}</span>
                </span>
              )}
            </div>

            {monicaComponentTotal > 0 ? (
              <>
                <SegmentedDonut
                  segments={monicaSegments}
                  centerLabel={monicaScore != null ? String(Math.round(monicaScore)) : "—"}
                  centerSublabel="/100"
                />
                <DonutLegend segments={monicaSegments} total={monicaComponentTotal} />
              </>
            ) : monicaScore != null ? (
              // Fallback: simple single-arc gauge if components are zero
              <div className="relative w-28 h-28 mx-auto">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle cx="18" cy="18" r={15.9155} fill="none" stroke="rgb(30,41,59)" strokeWidth="3.5" />
                  <circle
                    cx="18" cy="18" r={15.9155}
                    fill="none" stroke="#f59e0b" strokeWidth="3.5"
                    strokeDasharray={`${monicaScore} ${100 - monicaScore}`}
                    strokeDashoffset={100}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-amber-300">{Math.round(monicaScore)}</span>
                  <span className="text-xs text-white/60">/100</span>
                </div>
              </div>
            ) : null}

            {/* Component values */}
            {monicaComponentTotal > 0 && (
              <div className="grid grid-cols-3 gap-1.5 mt-3">
                {(["Heat", "Entropy", "Reactivity"] as const).map((comp) => {
                  const val = comp === "Heat" ? Heat : comp === "Entropy" ? Entropy : Reactivity;
                  const cfg = MON_CONFIG[comp];
                  return (
                    <div key={comp} className="glass-card-premium rounded-lg border border-white/8 p-2 text-center">
                      <div className={`text-sm font-bold ${cfg.text}`}>{val.toFixed(3)}</div>
                      <div className="text-xs text-white/60 mt-0.5">{cfg.label}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {monicaLabel && (
              <p className="text-center text-xs font-medium text-amber-400/80 mt-3 italic">
                {monicaLabel}
              </p>
            )}
          </div>
        )}

      </div>
    </SectionCard>
  );
}

const MON_CONFIG = MONICA_COMPONENT_CONFIG;

// ===== Main Component =====

interface RecipeClientProps {
  recipe: Recipe;
  recommendedSauces: string[];
  recommendedRecipes: Recipe[];
  initialPersona?: DietaryMode | null;
  bakingGoodId?: string | null;
  butcherHref?: string | null;
  butcherCutName?: string | null;
}

function hasDegradedRecipeFields(ingredients: unknown, instructions: unknown): boolean {
  return (
    !Array.isArray(ingredients) ||
    ingredients.length === 0 ||
    !Array.isArray(instructions) ||
    instructions.length === 0
  );
}

export default function RecipeClient({ recipe, recommendedSauces, recommendedRecipes, initialPersona = null, bakingGoodId = null, butcherHref = null, butcherCutName = null }: RecipeClientProps): JSX.Element {
  const [servings, setServings] = useState(getBaseServings(recipe));
  const [copied, setCopied] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [selectedIngredientIndex, setSelectedIngredientIndex] = useState<number | null>(null);
  const [selectedTechnique, setSelectedTechnique] = useState<string | null>(null);
  const [dietaryMode, setDietaryMode] = useState<DietaryMode | null>(initialPersona);
  const [timeBudget, setTimeBudget] = useState<TimeBudget | null>(null);

  useEffect(() => {
    if (initialPersona !== null) {
      setDietaryMode(initialPersona);
    } else if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("persona") ?? params.get("diet");
      setDietaryMode(raw !== null ? parseDietaryPersonaParam(raw) : null);
    } else {
      setDietaryMode(null);
    }
    setTimeBudget(null);
    setHeroImageFailed(false);
  }, [recipe.id, initialPersona]);

  useEffect(() => {
    if (hasDegradedRecipeFields(recipe.ingredients, recipe.instructions)) {
      trackClientError("recipe_degraded_fields", String(recipe.id));
    }
  }, [recipe.id, recipe.ingredients, recipe.instructions]);

  const [adaptation, setAdaptation] = useState<AdaptationResult | null>(null);

  useEffect(() => {
    if (!dietaryMode) {
      setAdaptation(null);
      return;
    }
    let cancelled = false;
    void import("@/utils/dietaryAdaptation").then(({ adaptRecipe }) => {
      if (!cancelled) {
        setAdaptation(adaptRecipe(recipe, dietaryMode));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [recipe, dietaryMode]);

  const timeAnalysis = useMemo((): TimeShortcutResult | null => {
    if (!timeBudget) return null;
    return analyzeTimeShortcuts(recipe, timeBudget);
  }, [recipe, timeBudget]);

  const baseServings = useMemo((): number => getBaseServings(recipe), [recipe]);
  const scale = servings / baseServings;

  const {
    hasSwaps,
    activeIngredients,
    activeInstructions,
    activeTitle,
    activeCartId,
    activeElementalProperties,
    activeNutrition,
    elementalRecomputed,
    nutritionRecomputed,
  } = useMemo(
    () => resolveAdaptedRecipeState(recipe, adaptation),
    [recipe, adaptation],
  );

  const { addRecipe: addRecipeToGroceryCart, open: openGroceryCart } = useGroceryCart();
  const { showToast } = useToast();
  const [addedToCart, setAddedToCart] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);

  const handleAddToGroceryCart = useCallback(() => {
    if (activeIngredients.length === 0) {
      showToast("This recipe has no ingredients to add.", "warning");
      return;
    }
    const normalized = activeIngredients
      .filter((ing) => Boolean(ing.name))
      .map((ing) => ({
        name: ing.name,
        amount: typeof ing.amount === "number" ? ing.amount : 1,
        unit: ing.unit,
        category: ing.category,
        notes: ing.notes,
      }));
    addRecipeToGroceryCart(
      {
        id: activeCartId,
        name: activeTitle,
        baseServings,
        ingredients: normalized,
      },
      servings,
    );
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
    showToast(
      `Added ${normalized.length} ingredient${normalized.length === 1 ? "" : "s"} for ${servings} serving${servings === 1 ? "" : "s"}`,
      "success",
      { action: { label: "View cart", onClick: openGroceryCart } },
    );
  }, [activeIngredients, activeCartId, activeTitle, baseServings, servings, addRecipeToGroceryCart, openGroceryCart, showToast]);

  const handleCopyRecipe = useCallback(async (): Promise<void> => {
    const text = buildPlainTextRecipe(
      recipe,
      servings,
      activeIngredients,
      activeTitle,
      activeInstructions,
      activeNutrition,
      adaptation,
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err: unknown) {
        _logger.error("[RecipeClient] Fallback copy failed", err);
      }
      document.body.removeChild(textarea);
    }
  }, [recipe, servings, activeIngredients, activeTitle, activeInstructions, activeNutrition, adaptation]);

  // ===== Derived data =====

  const times = getTimeMinutes(recipe);
  const methods = getCookingMethods(recipe);
  const mealTypes = getMealTypes(recipe);
  const seasons = getSeasons(recipe);
  const spiceLevel = getSpiceLevel(recipe);
  const planets = getPlanetaryInfluences(recipe);
  const signs = getZodiacInfluences(recipe);
  const lunarPhases = getLunarPhases(recipe);
  const substitutions = getSubstitutions(recipe);
  const pairings = getPairingRecommendations(recipe);

  const heroImageUrl =
    (typeof recipe.image === "string" && recipe.image)
      ? recipe.image
      : (typeof recipe.imageUrl === "string" && recipe.imageUrl)
        ? recipe.imageUrl
        : "";
  const showHeroImage = heroImageUrl.length > 0 && !heroImageFailed;

  return (
    <main className="min-h-screen bg-[#08080e] text-white">
      {/* ===== Hero Header ===== */}
      <div
        className="relative overflow-hidden"
      >
        {showHeroImage && (
          <Image
            src={heroImageUrl}
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            priority
            fetchPriority="high"
            unoptimized={heroImageUrl.toLowerCase().endsWith(".webp")}
            onError={() => setHeroImageFailed(true)}
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-amber-900/20 via-slate-950/80 to-slate-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.08),transparent_60%)]" />
        <div className="relative max-w-5xl mx-auto px-4 pt-8 pb-12 md:pt-12 md:pb-16">
          {/* Back link */}
          <Link
            href="/recipes"
            className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-amber-400 transition-colors mb-6"
          >
            &#x2190; Back to recipes
          </Link>

          {/* Title & description */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-orange-300 to-indigo-400 leading-tight pb-2">
            {recipe.name}
          </h1>

          {recipe.description && (
            <p className="mt-4 text-lg text-white/60 max-w-3xl leading-relaxed">
              {recipe.description}
            </p>
          )}
          <RecipeAttribution source={recipe.adaptedFrom} />

          {/* Quick info pills */}
          <div className="flex flex-wrap gap-3 mt-6">
            {recipe.cuisine && (
              <span className="px-3 py-1.5 glass-card-premium rounded-full border border-white/8 text-sm text-amber-300 font-medium">
                {recipe.cuisine}
              </span>
            )}
            {times.prep > 0 && (
              <span className="px-3 py-1.5 glass-card-premium rounded-full border border-white/8 text-sm text-white/80">
                Prep: {formatTime(times.prep)}
              </span>
            )}
            {times.cook > 0 && (
              <span className="px-3 py-1.5 glass-card-premium rounded-full border border-white/8 text-sm text-white/80">
                Cook: {formatTime(times.cook)}
              </span>
            )}
            {(times.prep > 0 || times.cook > 0) && (
              <span className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-full text-sm text-amber-300 font-medium">
                Total: {formatTime(times.prep + times.cook)}
              </span>
            )}
            {methods.length > 0 && methods.map((m) => (
              <span key={m} className="px-3 py-1.5 glass-card-premium rounded-full border border-white/8 text-sm text-white/80 capitalize">
                {m}
              </span>
            ))}
          </div>

          {/* Servings adjuster + Copy button */}
          <div className="flex flex-wrap items-center gap-4 mt-8">
            <div className="flex items-center gap-3 glass-card-premium rounded-xl border border-white/8 px-4 py-2.5">
              <label htmlFor="servings" className="text-sm text-white/60 font-medium whitespace-nowrap">
                Servings
              </label>
              <button
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/10 text-white transition-colors text-lg font-bold"
                aria-label="Decrease servings"
              >
                -
              </button>
              <input
                id="servings"
                type="number"
                min={1}
                max={100}
                value={servings}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 1 && val <= 100) setServings(val);
                }}
                className="w-14 text-center glass-card-premium border border-white/8 border border-white/10 rounded-lg py-1 text-white text-lg font-bold focus:outline-none focus:border-amber-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                onClick={() => setServings((s) => Math.min(100, s + 1))}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/10 text-white transition-colors text-lg font-bold"
                aria-label="Increase servings"
              >
                +
              </button>
              {servings !== baseServings && (
                <button
                  onClick={() => setServings(baseServings)}
                  className="text-xs text-amber-400 hover:text-amber-300 ml-1 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>

            <AddToMealPlanButton recipe={recipe} servings={servings} />

            <button
              type="button"
              onClick={handleAddToGroceryCart}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
                addedToCart
                  ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-300"
                  : "bg-gradient-to-r from-orange-500 to-amber-500 border border-orange-400/50 text-white hover:from-orange-400 hover:to-amber-400"
              }`}
            >
              {addedToCart ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Added to cart
                </>
              ) : (
                <>
                  <span aria-hidden>🛒</span>
                  Add to grocery cart
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOrderOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 bg-gradient-to-r from-cyan-600 to-teal-600 border border-cyan-400/40 text-white hover:from-cyan-500 hover:to-teal-500"
            >
              <span aria-hidden>🧺</span>
              Order ingredients
            </button>

            <RiffOnThisLink recipe={recipe} />

            {bakingGoodId !== null && bakingGoodId.length > 0 ? (
              <Link
                href={`/kitchen-lab/baking?good=${encodeURIComponent(bakingGoodId)}`}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 hover:border-amber-300"
              >
                <span aria-hidden>🥖</span>
                Open in Baking Lab →
              </Link>
            ) : null}

            {butcherHref !== null && butcherHref.length > 0 ? (
              <Link
                href={butcherHref}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 bg-rose-500/15 border border-rose-400/40 text-rose-200 hover:bg-rose-500/25 hover:border-rose-300"
              >
                <span aria-hidden>🔪</span>
                Inspect {butcherCutName ?? "Cut"} in 3D Butcher Shop →
              </Link>
            ) : null}

            <button
              onClick={() => {
                handleCopyRecipe().catch((err: unknown) => {
                  _logger.error("[RecipeClient] copy failed", err);
                });
              }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 ${
                copied
                  ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-300"
                  : "bg-white/10 border border-white/10 text-white/80 hover:bg-white/20 hover:text-amber-300"
              }`}
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  Copy Recipe
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ===== Main Content ===== */}
      <div className="max-w-5xl mx-auto px-4 pb-16 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ===== Left Column: Ingredients + Instructions ===== */}
          <div className="lg:col-span-2 space-y-8">
            {/* Adapt & Tune — dietary / flavor / time */}
            <DietaryAdaptationPanel
              recipe={recipe}
              activeMode={dietaryMode}
              onModeChange={setDietaryMode}
            />
            <FlavorTuningPanel />
            <TimeShortcutsPanel
              recipe={recipe}
              activeBudget={timeBudget}
              onBudgetChange={setTimeBudget}
            />

            {/* Ingredients */}
            <SectionCard title="Ingredients" icon="&#x1F9C2;">
              {servings !== baseServings && (
                <p className="text-sm text-amber-400/80 mb-4 italic">
                  Scaled from {baseServings} to {servings} servings
                </p>
              )}
              <p className="text-xs text-white/40 mb-3">
                Click any ingredient to explore its profile, pairings, and related recipes.
              </p>
              <ul className="space-y-1">
                {recipe.ingredients.map((ing, index) => {
                  const swap = adaptation?.swaps.find((s) => s.index === index) ?? null;
                  const displayIng = swap ? swap.to : ing;
                  const scaledAmount = displayIng.amount ? Math.round(displayIng.amount * scale * 100) / 100 : null;
                  const originalScaled = swap && ing.amount ? Math.round(ing.amount * scale * 100) / 100 : null;
                  return (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => setSelectedIngredientIndex(index)}
                        className={`w-full flex items-start gap-3 group text-left px-3 py-2 -mx-3 rounded-lg border transition-colors ${
                          swap
                            ? "bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10"
                            : "hover:bg-amber-500/5 border-transparent hover:border-amber-500/20"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full mt-2.5 shrink-0 transition-transform ${swap ? "bg-orange-400 group-hover:scale-125" : "bg-amber-400 group-hover:bg-amber-300 group-hover:scale-125"}`} />
                        <div className="flex-1 min-w-0">
                          {swap ? (
                            <>
                              <div className="text-white/40 line-through text-sm">
                                {originalScaled != null && <span>{originalScaled} </span>}
                                {ing.unit && <span>{ing.unit} </span>}
                                <span>{ing.name}</span>
                              </div>
                              <div className="text-white mt-0.5">
                                {scaledAmount != null && (
                                  <span className="text-orange-300 font-semibold">{scaledAmount} </span>
                                )}
                                {displayIng.unit && <span className="text-white/80">{displayIng.unit} </span>}
                                <span className="group-hover:text-amber-200 transition-colors underline decoration-dotted decoration-orange-400/50 underline-offset-4">
                                  {displayIng.name}
                                </span>
                                <span className="ml-2 text-xs text-orange-300/80 italic">({swap.reason})</span>
                              </div>
                            </>
                          ) : (
                            <span className="text-white">
                              {scaledAmount != null && (
                                <span className="text-amber-300 font-semibold">{scaledAmount} </span>
                              )}
                              {displayIng.unit && <span className="text-white/80">{displayIng.unit} </span>}
                              <span className="group-hover:text-amber-200 transition-colors underline decoration-dotted decoration-white/20 underline-offset-4 group-hover:decoration-amber-400/60">
                                {displayIng.name}
                              </span>
                            </span>
                          )}
                          {ing.notes && !swap && (
                            <span className="text-sm text-white/60 ml-2 italic">({ing.notes})</span>
                          )}
                        </div>
                        <span className="text-white/20 group-hover:text-amber-400 transition-colors text-sm shrink-0 mt-1" aria-hidden="true">
                          &#x2192;
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>

            {/* Instructions */}
            <SectionCard title="Instructions" icon="&#x1F4DD;">
              <AdaptedInstructionsNotice adaptation={adaptation} />
              <p className="text-xs text-white/40 mb-4">
                Highlighted <span className="text-orange-300 underline decoration-dotted decoration-orange-400/50 underline-offset-4">techniques</span> open a deep-dive. Time phrases include a built-in timer.
              </p>
              <ol className="space-y-5">
                {activeInstructions.map((instruction, index) => {
                  const analysis = timeAnalysis?.stepAnalyses[index];
                  const stepEdit = adaptation?.instructionEdits.find((e) => e.index === index);
                  const highlight =
                    stepEdit !== undefined ||
                    (analysis !== undefined &&
                      (analysis.skippable || analysis.parallelizable || analysis.timeConsuming));
                  const badge = analysis?.timeConsuming
                    ? { label: "Long idle", cls: "bg-orange-500/15 text-orange-300 border-orange-500/30" }
                    : analysis?.parallelizable
                      ? { label: "Parallelize", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" }
                      : analysis?.skippable
                        ? { label: "Optional", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
                        : null;
                  return (
                    <li key={index} className={`flex gap-4 rounded-lg transition-colors ${highlight ? "bg-amber-500/5 border border-amber-500/20 p-3 -m-3" : ""}`}>
                      <span className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center text-sm font-bold text-amber-300">
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        {(badge !== null || stepEdit !== undefined) && (
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            {stepEdit && (
                              <span className="text-xs font-medium px-2 py-0.5 rounded border bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                                Adapted: {stepEdit.swappedTerms.map((t) => `${t.from} \u2192 ${t.to}`).join(", ")}
                              </span>
                            )}
                            {badge && (
                              <span className={`text-xs font-medium px-2 py-0.5 rounded border ${badge.cls}`}>
                                {badge.label}
                              </span>
                            )}
                            {analysis?.reason && (
                              <span className="text-xs text-white/50 italic">{analysis.reason}</span>
                            )}
                          </div>
                        )}
                        <p className="text-white/80 leading-relaxed pt-0.5">
                          <InteractiveInstruction
                            text={stripStepPrefix(instruction)}
                            onTechniqueClick={setSelectedTechnique}
                          />
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </SectionCard>

            {/* Chef's Tips & Variations */}
            {((recipe.tips?.length ?? 0) > 0 ||
              (recipe.chefNotes?.length ?? 0) > 0 ||
              (recipe.variations?.length ?? 0) > 0 ||
              (recipe.commonMistakes?.length ?? 0) > 0 ||
              (recipe.technicalTips?.length ?? 0) > 0 ||
              (recipe.presentationTips?.length ?? 0) > 0) && (
              <SectionCard title="Chef's Notes & Tips" icon="&#x1F468;&#x200D;&#x1F373;">
                <div className="space-y-4">
                  {recipe.chefNotes && recipe.chefNotes.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Notes</h3>
                      <ul className="space-y-2">
                        {recipe.chefNotes.map((note, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-amber-500 shrink-0">&#x25B8;</span> {note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recipe.tips && recipe.tips.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Tips</h3>
                      <ul className="space-y-2">
                        {recipe.tips.map((tip, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-emerald-500 shrink-0">&#x2714;</span> {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recipe.technicalTips && recipe.technicalTips.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Technical Tips</h3>
                      <ul className="space-y-2">
                        {recipe.technicalTips.map((tip, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-blue-500 shrink-0">&#x2699;</span> {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recipe.commonMistakes && recipe.commonMistakes.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Common Mistakes to Avoid</h3>
                      <ul className="space-y-2">
                        {recipe.commonMistakes.map((mistake, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-red-500 shrink-0">&#x26A0;</span> {mistake}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recipe.variations && recipe.variations.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Variations</h3>
                      <ul className="space-y-2">
                        {recipe.variations.map((variation, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-purple-500 shrink-0">&#x2728;</span> {variation}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recipe.presentationTips && recipe.presentationTips.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-2">Presentation</h3>
                      <ul className="space-y-2">
                        {recipe.presentationTips.map((tip, i) => (
                          <li key={i} className="text-white/80 text-sm flex gap-2">
                            <span className="text-pink-500 shrink-0">&#x1F3A8;</span> {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Recommended Sauces */}
            {recommendedSauces.length > 0 && (
              <SectionCard title="Recommended Sauces" icon="&#x1F372;">
                <div className="flex flex-wrap gap-2">
                  {recommendedSauces.map((sauce, index) => (
                    <span key={index} className="px-3 py-1.5 glass-card-premium rounded-full border border-white/8 text-sm text-white/80">
                      {sauce}
                    </span>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>

          {/* ===== Right Column: Details & Properties ===== */}
          <div className="space-y-6">
            {/* Quick Details */}
            <SectionCard title="Details" icon="&#x1F4CB;">
              <div className="space-y-3 text-sm">
                {recipe.cuisine && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Cuisine</span>
                    <span className="text-white font-medium capitalize">{recipe.cuisine}</span>
                  </div>
                )}
                {mealTypes.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Meal Type</span>
                    <span className="text-white capitalize">{mealTypes.join(", ")}</span>
                  </div>
                )}
                {seasons.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Season</span>
                    <span className="text-white capitalize">{seasons.join(", ")}</span>
                  </div>
                )}
                {spiceLevel && (
                  <div className="flex justify-between items-center">
                    <span className="text-white/60">Spice Level</span>
                    <SpiceMeter level={spiceLevel} />
                  </div>
                )}
                {recipe.tools && recipe.tools.length > 0 && (
                  <div className="pt-2 border-t border-white/10">
                    <span className="text-white/60 block mb-1.5">Equipment</span>
                    <div className="flex flex-wrap gap-1.5">
                      {recipe.tools.map((tool, i) => (
                        <span key={i} className="px-2 py-1 bg-white/5 rounded text-xs text-white/60">{tool}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Elemental Properties */}
            <SectionCard title="Elemental Properties" icon="&#x2697;">
              <OriginalReadingsNotice hasSwaps={hasSwaps} recomputed={elementalRecomputed} />
              <div className="space-y-3">
                {(["Fire", "Water", "Earth", "Air"] as const).map((element) => (
                  <ElementalBar
                    key={element}
                    element={element}
                    value={activeElementalProperties[element]}
                  />
                ))}
              </div>
            </SectionCard>

            {/* Alchemical Scores: A# and Monica */}
            <AlchemicalScoreSection recipe={recipe} hasSwaps={hasSwaps} />

            {/* Astrological Affinities */}
            {(planets.length > 0 || signs.length > 0 || lunarPhases.length > 0) && (
              <SectionCard title="Astrological Affinities" icon="&#x2728;">
                <OriginalReadingsNotice hasSwaps={hasSwaps} />
                <div className="space-y-4">
                  {planets.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Planets</h3>
                      <div className="flex flex-wrap gap-2">
                        {planets.map((planet) => (
                          <span key={planet} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-sm text-indigo-300">
                            <span className="text-base">{PLANET_ICONS[planet] ?? ""}</span> {planet}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {signs.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Zodiac Signs</h3>
                      <div className="flex flex-wrap gap-2">
                        {signs.map((sign) => (
                          <span key={sign} className="px-2.5 py-1 bg-purple-500/10 border border-purple-500/30 rounded-lg text-sm text-purple-300 capitalize">
                            {sign}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {lunarPhases.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Lunar Phases</h3>
                      <div className="flex flex-wrap gap-2">
                        {lunarPhases.map((phase) => (
                          <span key={phase} className="px-2.5 py-1 bg-white/10/50 border border-white/10/50 rounded-lg text-sm text-white/80">
                            &#x1F319; {phase}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Nutrition */}
            {activeNutrition && (
              <SectionCard title="Nutrition Per Serving" icon="&#x1F4CA;">
                <OriginalReadingsNotice hasSwaps={hasSwaps} recomputed={nutritionRecomputed} />
                <NutritionVisualization nutrition={activeNutrition} />
              </SectionCard>
            )}

            {/* Substitutions */}
            {substitutions.length > 0 && (
              <SectionCard title="Substitutions" icon="&#x1F504;">
                <ul className="space-y-3">
                  {substitutions.map((sub, i) => (
                    <li key={i} className="text-sm">
                      <span className="text-amber-300 font-medium">{sub.original}</span>
                      <span className="text-white/60 mx-2">&#x2192;</span>
                      <span className="text-white/60">{sub.alternatives.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            )}

            {/* Pairing Recommendations */}
            {pairings && (
              <SectionCard title="Pairing Suggestions" icon="&#x1F377;">
                <div className="space-y-3">
                  {Object.entries(pairings).map(([category, items]) => (
                    <div key={category}>
                      <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5">{category}</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item, i) => (
                          <span key={i} className="px-2.5 py-1 bg-rose-500/10 border border-rose-500/20 rounded-lg text-sm text-rose-300">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Cultural Notes */}
            {recipe.cuisineIntegration?.culturalNotes && recipe.cuisineIntegration.culturalNotes.length > 0 && (
              <SectionCard title="Cultural Notes" icon="&#x1F30E;">
                <ul className="space-y-2">
                  {recipe.cuisineIntegration.culturalNotes.map((note, i) => (
                    <li key={i} className="text-sm text-white/60">{note}</li>
                  ))}
                </ul>
              </SectionCard>
            )}

            {/* Sensory Indicators */}
            {recipe.sensoryIndicators && (
              <SectionCard title="Sensory Indicators" icon="&#x1F440;">
                <div className="space-y-3 text-sm">
                  {recipe.sensoryIndicators.visual.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Visual</h3>
                      <p className="text-white/60">{recipe.sensoryIndicators.visual.join("; ")}</p>
                    </div>
                  )}
                  {recipe.sensoryIndicators.aroma.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Aroma</h3>
                      <p className="text-white/60">{recipe.sensoryIndicators.aroma.join("; ")}</p>
                    </div>
                  )}
                  {recipe.sensoryIndicators.texture.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Texture</h3>
                      <p className="text-white/60">{recipe.sensoryIndicators.texture.join("; ")}</p>
                    </div>
                  )}
                  {recipe.sensoryIndicators.sound.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Sound</h3>
                      <p className="text-white/60">{recipe.sensoryIndicators.sound.join("; ")}</p>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Flavor Profile */}
            {recipe.flavorProfile && (
              <SectionCard title="Flavor Profile" icon="&#x1F444;">
                <div className="space-y-3 text-sm">
                  {recipe.flavorProfile.primary && recipe.flavorProfile.primary.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Primary</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.flavorProfile.primary.map((f, i) => (
                          <span key={i} className="px-2 py-0.5 bg-orange-500/10 rounded text-xs text-orange-300">{f}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {recipe.flavorProfile.accent && recipe.flavorProfile.accent.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-1">Accent</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.flavorProfile.accent.map((f, i) => (
                          <span key={i} className="px-2 py-0.5 bg-yellow-500/10 rounded text-xs text-yellow-300">{f}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {recipe.flavorProfile.tasteBalance && (
                    <div>
                      <h3 className="text-xs font-semibold text-white/60 uppercase mb-2">Taste Balance</h3>
                      <div className="space-y-1.5">
                        {Object.entries(recipe.flavorProfile.tasteBalance).map(([taste, value]) => (
                          <div key={taste} className="flex items-center gap-2">
                            <span className="w-14 text-xs text-white/60 capitalize">{taste}</span>
                            <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-amber-500/60 rounded-full" style={{ width: `${((value) / 10) * 100}%` }} />
                            </div>
                            <span className="w-5 text-xs text-white/60 text-right">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {/* Dietary Tags */}
            {[recipe.isVegetarian, recipe.isVegan, recipe.isGlutenFree, recipe.isDairyFree, recipe.isNutFree, recipe.isKeto, recipe.isPaleo, recipe.isLowCarb].some(Boolean) && (
              <SectionCard title="Dietary" icon="&#x1F96C;">
                <div className="flex flex-wrap gap-2">
                  {recipe.isVegetarian && <span className="px-2.5 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-xs text-green-400">Vegetarian</span>}
                  {recipe.isVegan && <span className="px-2.5 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-xs text-green-400">Vegan</span>}
                  {recipe.isGlutenFree && <span className="px-2.5 py-1 bg-yellow-500/10 border border-yellow-500/30 rounded-full text-xs text-yellow-400">Gluten-Free</span>}
                  {recipe.isDairyFree && <span className="px-2.5 py-1 bg-blue-500/10 border border-blue-500/30 rounded-full text-xs text-blue-400">Dairy-Free</span>}
                  {recipe.isNutFree && <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-xs text-amber-400">Nut-Free</span>}
                  {recipe.isKeto && <span className="px-2.5 py-1 bg-purple-500/10 border border-purple-500/30 rounded-full text-xs text-purple-400">Keto</span>}
                  {recipe.isPaleo && <span className="px-2.5 py-1 bg-orange-500/10 border border-orange-500/30 rounded-full text-xs text-orange-400">Paleo</span>}
                  {recipe.isLowCarb && <span className="px-2.5 py-1 bg-teal-500/10 border border-teal-500/30 rounded-full text-xs text-teal-400">Low-Carb</span>}
                </div>
              </SectionCard>
            )}

            {/* Allergens */}
            {recipe.allergens && recipe.allergens.length > 0 && (
              <SectionCard title="Allergens" icon="&#x26A0;">
                <div className="flex flex-wrap gap-2">
                  {recipe.allergens.map((allergen, i) => (
                    <span key={i} className="px-2.5 py-1 bg-red-500/10 border border-red-500/30 rounded-full text-xs text-red-400">
                      {allergen}
                    </span>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Community & Historical Council */}
            <SocialSection recipeId={recipe.id} recipeName={recipe.name} recipe={recipe} />

            {orderOpen && (
              <OrderIngredientsModal
                open={orderOpen}
                onClose={() => setOrderOpen(false)}
                title={activeTitle}
                inputs={activeIngredients.map((ing) => ({
                  name: ing.name,
                  amount: typeof ing.amount === "number" ? ing.amount : 1,
                  unit: ing.unit,
                  category: ing.category,
                  optional: ing.optional,
                }))}
                scale={scale}
                source="recipe_detail"
                listTarget={`recipe:${activeCartId}`}
              />
            )}
          </div>
        </div>

        {/* ===== Ingredient Drawer ===== */}
        {selectedIngredientIndex != null && (() : JSX.Element => {
          const sel = activeIngredients[selectedIngredientIndex];
          const scaledAmount = sel?.amount ? Math.round(sel.amount * scale * 100) / 100 : undefined;
          return (
            <IngredientDrawer
              ingredientName={sel?.name ?? null}
              recipeAmount={scaledAmount}
              recipeUnit={sel?.unit}
              recipeNotes={sel?.notes}
              currentRecipeId={recipe.id}
              onClose={() => setSelectedIngredientIndex(null)}
            />
          );
        })()}

        {/* ===== Technique Modal ===== */}
        {selectedTechnique != null && (
          <TechniqueModal
            techniqueName={selectedTechnique}
            onClose={() => setSelectedTechnique(null)}
          />
        )}

        {/* Discovery and Also Recommended show for everyone. They used to be
            swapped for a "Next Cosmic Discovery" skeleton once a non-premium user
            had generated a recipe that day; the ESMS charge on generation is the
            only throttle now (owner ruling 2026-09-28). */}

        {/* ===== Discovery (elemental / alchemical / cuisine) ===== */}
        <div className="pt-8">
          <DiscoverySection recipeId={recipe.id} />
        </div>

        {/* ===== Similar Recipes (service-recommended fallback) ===== */}
        {recommendedRecipes.length > 0 && (
          <div className="pt-8">
            <h2 className="text-2xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-300">
              Also Recommended
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendedRecipes.map((rec) => (
                <RecipeCard key={rec.id} recipe={rec} />
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
