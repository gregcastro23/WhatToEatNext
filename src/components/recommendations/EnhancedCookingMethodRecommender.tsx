"use client";

/**
 * Enhanced Cooking Method Recommender — Refined UI
 *
 * "Zen-to-Expert" experience featuring:
 * - Harmony Index scoring via Resonance Gap model
 * - Focus dropdown (Alchemical Harmony / Quickest / Stability / Flavorful)
 * - User Intent selector (Crispy / Tender / Fast / Flavorful)
 * - Alchemist's Hook descriptions & Culinary Archetypes
 * - Spider Chart (Elemental Quadrant Map) for visual comparison
 * - Color-coded Volatility Badge for Monica constant
 * - Compare mode with Delta View
 * - Tabbed expanded views (Overview / Thermodynamics / Kinetics / Conditions)
 */

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { calculateGregsEnergy } from "@/calculations/gregsEnergy";
import type { KineticMetrics } from "@/calculations/kinetics";
import {
  ConditionsTab,
  CookTimeExplorer,
  EquipmentPhysicsPanel,
  PhysicsTab,
  ReactionsTab,
} from "@/components/cooking-methods/MethodPhysicsPanels";
import { CookingEquipmentPanel } from "@/components/CookingEquipmentPanel";
import { CookingMethodPhotoThumb } from "@/components/recommendations/cooking-methods/CookingMethodPhotoThumb";
import {
  MethodAlchemyTabPanel,
  VolatilityBadge,
  classifyMonica,
} from "@/components/recommendations/cooking-methods/MethodAlchemyTabPanel";
import { MethodCompareDeltaPanel } from "@/components/recommendations/cooking-methods/MethodCompareDeltaPanel";
import {
  EMPTY_METHOD_FILTER_CHIPS,
  MethodFilterChipBar,
} from "@/components/recommendations/cooking-methods/MethodFilterChipBar";
import {
  MethodAxisBreakdownPanel,
  MethodOverallScoreBadge,
} from "@/components/recommendations/cooking-methods/MethodScoreBadge";
import {
  Chip,
  Divider,
  ELEMENT_ACCENT,
  elementAccent,
  HarmonyRing,
  InstrumentLabel,
  Readout,
} from "@/components/recommendations/instrument";
import {
  parseAlignedRecipes,
  parseCurrentMoment,
  type AlignedRecipe,
  type CurrentMomentPayload,
} from "@/components/recommendations/momentParsers";
import {
  ALCHEMICAL_PILLARS,
  calculateOptimalCookingConditions,
  calculatePillarMonicaModifiers,
  getCookingMethodThermodynamics,
} from "@/constants/alchemicalPillars";
import { useAlchemical } from "@/contexts/AlchemicalContext/hooks";
import {
  dryCookingMethods,
  wetCookingMethods,
  molecularCookingMethods,
  traditionalCookingMethods,
  transformationMethods,
} from "@/data/cooking/methods";
import { METHOD_PHYSICAL_REFERENCE } from "@/data/cooking/physicalReference";
import {
  calculateKalchm,
  calculateMonica,
} from "@/data/unified/alchemicalCalculations";
import { useUserElementalBias } from "@/hooks/useUserElementalBias";
import { readJson } from "@/lib/api/json";
import { buildMethodMetrics } from "@/lib/cooking/methodMetrics";
import {
  matchesMethodFilterChips,
  scoreCookingMethodV2,
} from "@/lib/cookingMethods/methodScoringEngine";
import { extractMethodObserverContext } from "@/lib/cookingMethods/observerTime";
import {
  classifyScoreTier,
  hasAnyActiveMethodFilter,
  type ActiveMethodFilterChips,
  type ConcreteMethodCategoryId,
  type MethodCategoryId,
  type MethodFilterChipKey,
} from "@/lib/cookingMethods/scoreTypes";
import { logger as _logger } from "@/lib/logger";
import type {
  AlchemicalProperties,
  ElementalProperties,
} from "@/types/alchemy";
import type { CookingMethodData, CookingMethodKineticProfile } from "@/types/cookingMethod";
import { getCookingMethodPillar } from "@/utils/alchemicalPillarUtils";
import {
  calculateMethodSpecificKinetics,
  getKineticProfile,
} from "@/utils/cookingMethodKinetics";
import { elementalSignature } from "@/utils/elemental/signature";
import { calculateMonicaOptimizationScore } from "@/utils/monicaKalchmCalculations";
import {
  calculateAlchemicalFromPlanets,
  type AlchemicalPlanetPositions,
} from "@/utils/planetaryAlchemyMapping";
import {
  calculateHarmonyIndex,
  type FocusMode,
  type UserIntent,
  type HarmonyResult as _HarmonyResult,
} from "@/utils/resonanceGapScoring";



// ============================================================================
// Types
// ============================================================================

interface MethodData {
  name: string;
  description: string;
  shortDescription?: string;
  culinaryArchetype?: string;
  imageUrl?: string;
  elementalEffect?: ElementalProperties;
  alchemicalProperties?: AlchemicalProperties;
  thermodynamicProperties?: {
    heat: number;
    entropy: number;
    reactivity: number;
    energy?: number;
  };
  duration?: { min: number; max: number };
  time_range?: { min: number; max: number };
  suitable_for?: string[];
  benefits?: string[];
  toolsRequired?: string[];
  commonMistakes?: string[];
  expertTips?: string[];
  regionalVariations?: Record<string, string[]>;
  kineticProfile?: CookingMethodKineticProfile;
  optimalTemperatures?: Record<string, number>;
}

export function adaptCookingMethod(m: CookingMethodData): MethodData {
  const tp = m.thermodynamicProperties;
  return {
    name: m.name,
    description: m.description,
    ...(m.shortDescription ? { shortDescription: m.shortDescription } : {}),
    ...(m.culinaryArchetype ? { culinaryArchetype: m.culinaryArchetype } : {}),
    ...(m.imageUrl ? { imageUrl: m.imageUrl } : {}),
    elementalEffect: m.elementalEffect,
    ...(tp
      ? {
          thermodynamicProperties: {
            heat: tp.heat,
            entropy: tp.entropy,
            reactivity: tp.reactivity,
            energy: tp.gregsEnergy,
          },
        }
      : {}),
    duration: m.duration,
    suitable_for: m.suitable_for,
    benefits: m.benefits,
    ...(m.toolsRequired ? { toolsRequired: m.toolsRequired } : {}),
    ...(m.commonMistakes ? { commonMistakes: m.commonMistakes } : {}),
    ...(m.expertTips ? { expertTips: m.expertTips } : {}),
    ...(m.regionalVariations ? { regionalVariations: m.regionalVariations } : {}),
    ...(m.kineticProfile ? { kineticProfile: m.kineticProfile } : {}),
    ...(m.optimalTemperatures ? { optimalTemperatures: m.optimalTemperatures } : {}),
  };
}

export function adaptCookingMethods(
  methods: Record<string, CookingMethodData>,
): Record<string, MethodData> {
  const adapted: Record<string, MethodData> = {};
  for (const [key, method] of Object.entries(methods)) {
    adapted[key] = adaptCookingMethod(method);
  }
  return adapted;
}

function computeTransformedESMS(
  baseESMS: { Spirit: number; Essence: number; Matter: number; Substance: number },
  pillar: ReturnType<typeof getCookingMethodPillar>,
): { Spirit: number; Essence: number; Matter: number; Substance: number } {
  if (!pillar) return baseESMS;
  return {
    Spirit: baseESMS.Spirit + (pillar.effects.Spirit || 0),
    Essence: baseESMS.Essence + (pillar.effects.Essence || 0),
    Matter: baseESMS.Matter + (pillar.effects.Matter || 0),
    Substance: baseESMS.Substance + (pillar.effects.Substance || 0),
  };
}

interface CategoryConfig {
  id: ConcreteMethodCategoryId;
  name: string;
  icon: string;
  methods: Record<string, MethodData>;
}

const ALL_METHODS_TAB: { id: MethodCategoryId; name: string; icon: string } = {
  id: "all",
  name: "All Methods",
  icon: "✦",
};

/**
 * Tab order encodes the editorial ruling behind this surface: physical
 * behaviour first, alchemical quantities last and clearly labelled.
 *
 * The alchemical layer is not removed — it drives matching against the sky and
 * is genuinely load-bearing — but it no longer sets, or appears alongside, any
 * number a cook would act on. See `src/lib/cooking/thermo.ts` for what the old
 * arrangement was producing.
 */
type ExpandedTab =
  | "overview"
  | "physics"
  | "reactions"
  | "conditions"
  | "equipment"
  | "alchemy"
  | "recipes";

const categories: CategoryConfig[] = [

  { id: "dry", name: "Dry Heat", icon: "🔥", methods: adaptCookingMethods(dryCookingMethods) },
  { id: "wet", name: "Wet Heat", icon: "💧", methods: adaptCookingMethods(wetCookingMethods) },
  { id: "molecular", name: "Molecular", icon: "🧪", methods: adaptCookingMethods(molecularCookingMethods) },
  { id: "traditional", name: "Traditional", icon: "🏺", methods: adaptCookingMethods(traditionalCookingMethods) },
  { id: "transformation", name: "Transformation", icon: "⚗️", methods: adaptCookingMethods(transformationMethods) },
];

// ============================================================================
// Constants & Helpers
// ============================================================================

const DEFAULT_PLANETARY_POSITIONS = {
  Sun: "Leo" as const, Moon: "Cancer" as const, Mercury: "Gemini" as const,
  Venus: "Taurus" as const, Mars: "Aries" as const, Jupiter: "Sagittarius" as const,
  Saturn: "Capricorn" as const, Uranus: "Aquarius" as const,
  Neptune: "Pisces" as const, Pluto: "Scorpio" as const,
};

const FOCUS_OPTIONS: Array<{ key: FocusMode; label: string; desc: string }> = [
  { key: "harmony", label: "Alchemical Harmony", desc: "Overall resonance" },
  { key: "quickest", label: "Quickest Transformation", desc: "Speed-first" },
  { key: "stability", label: "Highest Stability", desc: "Low volatility" },
  { key: "flavorful", label: "Most Flavorful", desc: "Max flavor" },
];

const INTENT_OPTIONS: Array<{ key: UserIntent; label: string; icon: string }> = [
  { key: null, label: "Any", icon: "✨" },
  { key: "crispy", label: "Crispy", icon: "🍞" },
  { key: "tender", label: "Tender", icon: "🍖" },
  { key: "fast", label: "Fast", icon: "⚡" },
  { key: "flavorful", label: "Flavorful", icon: "🌿" },
];

function extractZodiacSignType(position: unknown): string {
  if (!position) return "Aries";
  if (typeof position === "string") return position;
  if (typeof position === "object") {
    const posObj = position as Record<string, unknown>;
    if (typeof posObj.sign === "string") {
      return posObj.sign.charAt(0).toUpperCase() + posObj.sign.slice(1).toLowerCase();
    }
  }
  return "Aries";
}

function normalizePlanetaryPositions(contextPositions: Record<string, unknown> | undefined): Record<string, string> {
  if (!contextPositions || Object.keys(contextPositions).length === 0) return DEFAULT_PLANETARY_POSITIONS;
  const normalized: Record<string, string> = {};
  const planets = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
  for (const planet of planets) {
    const position = contextPositions[planet] ?? contextPositions[planet.toLowerCase()];
    normalized[planet] = extractZodiacSignType(position);
  }
  return normalized;
}

function getPillarColors(pillarId: number): { bg: string; text: string; border: string; accent: string } {
  const map: Record<number, { bg: string; text: string; border: string; accent: string }> = {
    1: { bg: "bg-blue-500/10", text: "text-blue-300", border: "border-blue-400/35", accent: "#3b82f6" },
    2: { bg: "bg-cyan-500/10", text: "text-cyan-300", border: "border-cyan-400/35", accent: "#06b6d4" },
    3: { bg: "bg-sky-500/10", text: "text-sky-300", border: "border-sky-400/35", accent: "#0ea5e9" },
    4: { bg: "bg-indigo-500/10", text: "text-indigo-300", border: "border-indigo-400/35", accent: "#6366f1" },
    5: { bg: "bg-purple-500/10", text: "text-purple-300", border: "border-purple-400/35", accent: "#a855f7" },
    6: { bg: "bg-yellow-500/10", text: "text-yellow-300", border: "border-yellow-400/35", accent: "#eab308" },
    7: { bg: "bg-red-500/10", text: "text-red-300", border: "border-red-400/35", accent: "#ef4444" },
    8: { bg: "bg-green-500/10", text: "text-green-300", border: "border-green-400/35", accent: "#22c55e" },
    9: { bg: "bg-teal-500/10", text: "text-teal-300", border: "border-teal-400/35", accent: "#14b8a6" },
    10: { bg: "bg-orange-500/10", text: "text-orange-300", border: "border-orange-400/35", accent: "#f97316" },
    11: { bg: "bg-pink-500/10", text: "text-pink-300", border: "border-pink-400/35", accent: "#ec4899" },
    12: { bg: "bg-emerald-500/10", text: "text-emerald-300", border: "border-emerald-400/35", accent: "#10b981" },
    13: { bg: "bg-violet-500/10", text: "text-violet-300", border: "border-violet-400/35", accent: "#8b5cf6" },
    14: { bg: "bg-amber-500/10", text: "text-amber-300", border: "border-amber-400/35", accent: "#f59e0b" },
  };
  return map[pillarId] ?? { bg: "bg-white/[0.03]", text: "text-alchm-fg-dim", border: "border-alchm-line-hi", accent: "#6E6884" };
}

// ============================================================================
// SVG Spider Chart — Elemental Quadrant Map
// ============================================================================

/**
 * `[CHANGED]` Both charts drew their rings and spokes in `#e5e7eb` / `#d1d5db`
 * — Tailwind's grey-200/300, chosen for a white page. On `#07060B` those are
 * near-white, so the graticule out-shouted the data polygon it was meant to
 * sit behind. Rings and spokes are now white at 8–14%, which is the same
 * hairline weight the panels use, and the axis dots carry the colour.
 */
const CHART_RING = "rgba(255,255,255,0.14)";
const CHART_SPOKE = "rgba(255,255,255,0.22)";

function ElementalSpider({ effect, size = 100 }: { effect: Record<string, number>; size?: number }): React.ReactElement {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.38;
  const axes = [
    { key: "Fire", label: "🔥", value: effect.Fire ?? 0, color: ELEMENT_ACCENT.Fire },
    { key: "Air", label: "💨", value: effect.Air ?? 0, color: ELEMENT_ACCENT.Air },
    { key: "Water", label: "💧", value: effect.Water ?? 0, color: ELEMENT_ACCENT.Water },
    { key: "Earth", label: "🌍", value: effect.Earth ?? 0, color: ELEMENT_ACCENT.Earth },
  ];
  const n = axes.length;
  const angleStep = (2 * Math.PI) / n;

  const points = axes.map((a, i) => {
    const angle = -Math.PI / 2 + i * angleStep;
    return {
      x: cx + r * a.value * Math.cos(angle),
      y: cy + r * a.value * Math.sin(angle),
      // `[FIXED]` The label radius was a FIXED `r + 14`. At the 80 px size this
      // chart is actually rendered at, r is 30.4, so labels landed at ±4.4 —
      // outside the `0 0 80 80` viewBox on all four axes, and every one of them
      // was clipped away. Measured in the DOM: x = -4.4 and 84.4, y = -4.4 and
      // 84.4. Scaling the offset with the chart keeps them inside at any size.
      lx: cx + (r + size * 0.09) * Math.cos(angle),
      ly: cy + (r + size * 0.09) * Math.sin(angle),
      ...a,
    };
  });

  const polygon = points.map(p => `${p.x},${p.y}`).join(" ");
  const rings = [0.25, 0.5, 0.75, 1.0];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
      {rings.map(ring => (
        <polygon
          key={ring}
          points={Array.from({ length: n }, (_, i) => {
            const angle = -Math.PI / 2 + i * angleStep;
            return `${cx + r * ring * Math.cos(angle)},${cy + r * ring * Math.sin(angle)}`;
          }).join(" ")}
          fill="none" stroke={CHART_RING} strokeWidth="0.5"
        />
      ))}
      {axes.map((_, i) => {
        const angle = -Math.PI / 2 + i * angleStep;
        return <line key={i} x1={cx} y1={cy} x2={cx + r * Math.cos(angle)} y2={cy + r * Math.sin(angle)} stroke={CHART_SPOKE} strokeWidth="0.5" />;
      })}
      <polygon points={polygon} fill="rgba(192, 140, 255, 0.18)" stroke="#C08CFF" strokeWidth="1.5" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3" fill={p.color} />
          <text x={p.lx} y={p.ly} textAnchor="middle" dominantBaseline="middle" className="text-[10px]" fill={p.color}>{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

// ============================================================================
// Component Props
// ============================================================================

interface EnhancedCookingMethodRecommenderProps {
  onDoubleClickMethod?: (methodName: string) => void;
}

// ============================================================================
// Main Component
// ============================================================================

export default function EnhancedCookingMethodRecommender({ onDoubleClickMethod }: EnhancedCookingMethodRecommenderProps = {}): React.ReactElement {
  const [selectedCategory, setSelectedCategory] = useState<MethodCategoryId>("all");
  const [activeFilterChips, setActiveFilterChips] = useState<ActiveMethodFilterChips>(EMPTY_METHOD_FILTER_CHIPS);
  const [expandedMethod, setExpandedMethod] = useState<string | null>(null);
  const [expandedTab, setExpandedTab] = useState<ExpandedTab>("overview");
  const [focusMode, setFocusMode] = useState<FocusMode>("harmony");
  const [userIntent, setUserIntent] = useState<UserIntent>(null);
  // Visitor's elemental bias (chart/table) — adds the "Personal" harmony
  // dimension; null keeps scoring bit-identical to unpersonalized.
  const { bias: userBias, source: biasSource } = useUserElementalBias();
  const [showPillarsGuide, setShowPillarsGuide] = useState(false);
  const [planetaryPositions, setPlanetaryPositions] = useState<Record<string, string>>(DEFAULT_PLANETARY_POSITIONS);
  const [positionsSource, setPositionsSource] = useState<"real" | "fallback">("fallback");
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelections, setCompareSelections] = useState<string[]>([]);
  const [currentMoment, setCurrentMoment] = useState<CurrentMomentPayload | null>(null);
  const [momentStatus, setMomentStatus] = useState<"loading" | "ready" | "error">("loading");
  const [alignedRecipes, setAlignedRecipes] = useState<AlignedRecipe[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
  const [fetchedMethodRecipes, setFetchedMethodRecipes] = useState<Record<string, AlignedRecipe[] | undefined>>({});

  // Get planetary positions from AlchemicalContext
  const { planetaryPositions: contextPlanetaryPositions, refreshPlanetaryPositions } = useAlchemical();

  useEffect(() => {
    if (Object.keys(contextPlanetaryPositions).length > 0) {
      const normalized = normalizePlanetaryPositions(contextPlanetaryPositions);
      setPlanetaryPositions(normalized);
      setPositionsSource("real");
    }
  }, [contextPlanetaryPositions]);

  // Kick off one refresh on mount only. The provider already polls every 30
  // minutes, so we don't need to re-fetch on every context change (which was
  // previously thrashing /api/astrologize).
  useEffect(() => {
    refreshPlanetaryPositions()
      .then((positions) => {
        if (Object.keys(positions).length > 0) {
          setPlanetaryPositions(normalizePlanetaryPositions(positions));
          setPositionsSource("real");
        }
      })
      .catch(() => {
        _logger.warn("[EnhancedCookingMethodRecommender] Failed to refresh planetary positions").catch(() => {});
      });
  }, [refreshPlanetaryPositions]);

  useEffect(() => {
    let cancelled = false;

    const fetchCurrentMoment = async (): Promise<void> => {
      try {
        const response = await fetch("/api/alchm-quantities", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await readJson(response, { parse: parseCurrentMoment });
        if (!cancelled && data) {
          setCurrentMoment(data);
          setMomentStatus("ready");
        }
      } catch {
        if (!cancelled) setMomentStatus("error");
      }
    };

    fetchCurrentMoment().catch(() => {});
    const interval = setInterval(() => {
      fetchCurrentMoment().catch(() => {});
    }, 60000);

    return (): void => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);


  // ── Compute all methods with full Overall Score v2 + Harmony Index ──
  const handleToggleFilterChip = useCallback((key: MethodFilterChipKey): void => {
    setActiveFilterChips((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const currentMethods = useMemo(() => {
    const activeCategories =
      selectedCategory === "all"
        ? categories
        : categories.filter((cat) => cat.id === selectedCategory);
    if (activeCategories.length === 0) return [];

    const observer = extractMethodObserverContext();
    const esmsPositions: AlchemicalPlanetPositions =
      Object.keys(contextPlanetaryPositions).length > 0
        ? (Object.fromEntries(
            Object.entries(contextPlanetaryPositions).filter(
              ([, position]) => position != null,
            ),
          ) as AlchemicalPlanetPositions)
        : planetaryPositions;
    const planetaryDerivedESMS = calculateAlchemicalFromPlanets(
      esmsPositions,
      observer.isDiurnal,
    );
    const baseAlchemicalProperties = currentMoment?.quantities
      ? {
        Spirit: currentMoment.quantities.Spirit,
        Essence: currentMoment.quantities.Essence,
        Matter: currentMoment.quantities.Matter,
        Substance: currentMoment.quantities.Substance,
      }
      : planetaryDerivedESMS;
    const targetElemental: ElementalProperties = currentMoment?.circuit.elementalBalance ?? {
      Fire: 0.25,
      Water: 0.25,
      Earth: 0.25,
      Air: 0.25,
    };
    const highStress =
      currentMoment?.circuit.forceClassification === "accelerating" &&
      currentMoment.circuit.forceMagnitude > 0.25;

    const methods = activeCategories.flatMap((cat) =>
      Object.entries(cat.methods).flatMap(([id, method]) => {
      // Thermodynamics gate — FIRST, because everything below it is scored.
      //
      // `[MEASURED 2026-08-17]` This chain used to end in
      // `|| { heat: 0.5, entropy: 0.5, reactivity: 0.5 }`. Those literals fed
      // monica, kinetics, and calculateHarmonyIndex — whose harmonyIndex is
      // the sort key at the bottom of this memo — so a method with no
      // thermodynamic data would have been ranked as though it were exactly
      // average in every dimension. The same absence was already handled
      // honestly three other times in this file (optimalConditions below,
      // the Alchemy panel, and the compare view's em dashes); line 669 was
      // the lone outlier, and the only one that moved list position.
      //
      // A ranking cannot honestly place an item it cannot score, so an
      // un-scoreable method is omitted rather than given invented merit.
      // This is a guard, not a code path in use: all 26 methods across all
      // five registries carry their own thermodynamicProperties, which
      // `methodRankingProvenance.test.ts` enforces — the registries are
      // handed in through an `as Record<string, MethodData>` cast, so the
      // optional field on MethodData cannot enforce it at compile time.
      const methodThermo = method.thermodynamicProperties ?? getCookingMethodThermodynamics(id);
      if (!methodThermo) return [];

      const pillar = getCookingMethodPillar(id);
      const baseESMS = {
        Spirit: baseAlchemicalProperties.Spirit,
        Essence: baseAlchemicalProperties.Essence,
        Matter: baseAlchemicalProperties.Matter,
        Substance: baseAlchemicalProperties.Substance,
      };
      const transformedESMS = computeTransformedESMS(baseESMS, pillar);

      if (!method.elementalEffect) return [];
      const { elementalEffect } = method;

      const { gregsEnergy } = calculateGregsEnergy({
        Spirit: transformedESMS.Spirit, Essence: transformedESMS.Essence,
        Matter: transformedESMS.Matter, Substance: transformedESMS.Substance,
        Fire: elementalEffect.Fire, Water: elementalEffect.Water,
        Air: elementalEffect.Air, Earth: elementalEffect.Earth,
      });

      const kalchm = calculateKalchm(transformedESMS);
      const { reactivity } = methodThermo;
      const monica = kalchm ? calculateMonica(gregsEnergy, reactivity, kalchm) : null;
      const monicaModifiers = monica !== null ? calculatePillarMonicaModifiers(monica) : { temperatureAdjustment: 0, timingAdjustment: 0, intensityModifier: "neutral" as const };
      const optimalConditions = method.thermodynamicProperties && monica !== null ? calculateOptimalCookingConditions(monica, method.thermodynamicProperties) : null;

      const methodKineticProfile = method.kineticProfile;
      const kinetics = computeMethodKinetics({
        methodId: id,
        elementalEffect,
        transformedESMS,
        thermodynamics: methodThermo,
        gregsEnergy,
        monica,
        ...(methodKineticProfile ? { kineticProfile: methodKineticProfile } : {}),
        planetaryPositions: Object.keys(contextPlanetaryPositions).length > 0 ? contextPlanetaryPositions : planetaryPositions,
      });

      const monicaScoreResult = calculateMonicaOptimizationScore(
        [id],
        baseAlchemicalProperties,
        elementalEffect,
      );

      const kProfile = getKineticProfile(id, methodKineticProfile);
      const referenceProfile = METHOD_PHYSICAL_REFERENCE[id];
      // Physical behaviour — independent of everything above it. Null only when
      // a method has no physics profile, which a coverage test forbids.
      const physicsMetrics = buildMethodMetrics(id);


      // `thermoAlignmentScore` and `kineticAlignmentScore` were computed here
      // and returned on every method object, and NOTHING ever read either one
      // (verified repo-wide: the only occurrences were this computation and
      // the property). Their supporting `projHeat`/`projEntropy`/
      // `projReactivity` projections and the two power proxies went with them.
      // Computed-but-never-rendered scores read as coverage on inspection
      // while proving nothing, so they are gone rather than wired up: neither
      // had a designed place in the UI.

      // Calculate Harmony Index via Resonance Gap model
      const duration = method.duration ?? method.time_range;
      const harmony = calculateHarmonyIndex(
        {
          transformedESMS,
          elementalEffect,
          thermodynamics: methodThermo,
          gregsEnergy,
          kalchm,
          monica,
          ...(duration ? { duration } : {}),
          ...(typeof kinetics?.power === "number" && Number.isFinite(kinetics.power) ? { kineticPower: kinetics.power } : {}),
          ...(userBias ? { userElementalBias: userBias } : {}),
        },
        userIntent,
        { highStress },
        focusMode,
      );

      const methodThermoFull = {
        heat: methodThermo.heat,
        entropy: methodThermo.entropy,
        reactivity: methodThermo.reactivity,
        gregsEnergy,
      };

      if (
        !matchesMethodFilterChips(
          {
            id,
            categoryId: cat.id,
            thermodynamics: methodThermoFull,
            ...(duration ? { duration } : {}),
            ...(kProfile ? { kineticVelocityFactor: kProfile.velocityFactor } : {}),
          },
          activeFilterChips,
        )
      ) {
        return [];
      }

      const v2Score = scoreCookingMethodV2({
        methodId: id,
        methodName: method.name,
        category: cat.id,
        elementalEffect,
        thermodynamics: methodThermoFull,
        gregsEnergy,
        monica,
        ...(duration ? { duration } : {}),
        ...(methodKineticProfile ? { kineticProfile: methodKineticProfile } : {}),
        ...(kinetics
          ? {
              kineticResistance: kinetics.kineticResistance ?? kinetics.inertia,
              kineticPower: kinetics.power,
            }
          : {}),
        transformedESMS,
        ...(method.toolsRequired ? { toolsRequired: method.toolsRequired } : {}),
        targetElemental,
        targetESMS: baseAlchemicalProperties,
        userElementalBias: userBias,
        focusMode,
        userIntent,
        highStress,
      });

      return [{
        id, ...method,
        thermodynamicProperties: methodThermoFull,
        categoryId: cat.id,
        categoryLabel: cat.name,
        elementalEffect,
        alchemicalProperties: transformedESMS,
        baseESMS,
        pillar,
        kalchm, monica,
        monicaClass: classifyMonica(monica),
        monicaModifiers,
        gregsEnergy,
        optimalConditions,
        kinetics,
        monicaScoreResult,
        kProfile,
        harmony,
        v2Score,
        referenceProfile,
        physicsMetrics,
      }];
    }),
    );

    return methods.sort(
      (a, b) =>
        b.v2Score.overallScore - a.v2Score.overallScore ||
        b.harmony.harmonyIndex - a.harmony.harmonyIndex,
    );
  }, [
    selectedCategory,
    activeFilterChips,
    planetaryPositions,
    contextPlanetaryPositions,
    focusMode,
    userIntent,
    currentMoment,
    userBias,
  ]);


  const loadAlignedRecipes = useCallback(async (methodId: string): Promise<void> => {
    const existing = fetchedMethodRecipes[methodId];
    if (existing) {
      setAlignedRecipes(existing);
      return;
    }
    setIsLoadingRecipes(true);
    try {
      const heat = currentMoment?.heat ?? 0.5;
      const entropy = currentMoment?.entropy ?? 0.5;
      const reactivity = currentMoment?.reactivity ?? 0.5;
      const res = await fetch(`/api/recommendations/recipes?method=${methodId}&heat=${heat}&entropy=${entropy}&reactivity=${reactivity}`);
      const recipes = await readJson(res, { parse: parseAlignedRecipes });
      if (recipes) {
        setAlignedRecipes(recipes);
        setFetchedMethodRecipes(prev => ({ ...prev, [methodId]: recipes }));
      }
    } catch (err) {
      _logger.warn("Failed to fetch aligned recipes", err).catch(() => {});
    } finally {
      setIsLoadingRecipes(false);
    }
  }, [currentMoment, fetchedMethodRecipes]);

  const toggleMethod = useCallback((methodId: string) => {
    if (compareMode) {
      setCompareSelections(prev => {
        if (prev.includes(methodId)) return prev.filter(id => id !== methodId);
        if (prev.length >= 2) return [prev[1] ?? methodId, methodId];
        return [...prev, methodId];
      });
      return;
    }
    if (expandedMethod === methodId) {
      setExpandedMethod(null);
    } else {
      setExpandedMethod(methodId);
      setExpandedTab("overview");
    }
  }, [compareMode, expandedMethod]);

  const formatDuration = (method: MethodData): string => {
    const t = method.duration ?? method.time_range;
    if (!t) return "Variable";
    if (t.min >= 1440) return `${Math.floor(t.min / 1440)}-${Math.floor(t.max / 1440)} days`;
    if (t.min >= 60) return `${Math.floor(t.min / 60)}-${Math.floor(t.max / 60)} hrs`;
    return `${t.min}-${t.max} min`;
  };

  const category = categories.find((cat) => cat.id === selectedCategory);

  // Compare mode data
  const compareData = useMemo(() => {
    if (!compareMode || compareSelections.length !== 2) return null;
    const [a, b] = compareSelections.map(id => currentMethods.find(m => m.id === id));
    if (!a || !b) return null;
    return { a, b };
  }, [compareMode, compareSelections, currentMethods]);

  // ============================================================================
  // RENDER: Tabs for expanded view
  // ============================================================================

  useEffect(() => {
    if (expandedTab === "recipes" && expandedMethod) {
      loadAlignedRecipes(expandedMethod).catch(() => {});
    }
  }, [expandedTab, expandedMethod, loadAlignedRecipes]);


  const tabs: Array<{ key: ExpandedTab; label: string; icon: string }> = [
    { key: "overview", label: "Overview", icon: "📋" },
    { key: "physics", label: "Heat Transfer", icon: "🌡️" },
    { key: "reactions", label: "Reactions", icon: "🧫" },
    { key: "conditions", label: "Conditions", icon: "🎯" },
    { key: "equipment", label: "Equipment", icon: "🍳" },
    { key: "alchemy", label: "Alchemy", icon: "🔮" },
    { key: "recipes", label: "Aligned Recipes", icon: "🍱" },
  ];

  const renderRecipesTab = (method: (typeof currentMethods)[0]): React.ReactElement => (
      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-transparent/5 p-5 shadow-sm">
          <h4 className="text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
            <span>🍱</span> Current Moment Aligned Recipes
          </h4>
          <p className="text-xs text-gray-400 mb-4">Recipes using {method.name} that perfectly target current live thermodynamic constraints.</p>

          {isLoadingRecipes && <div className="text-sm text-gray-500 animate-pulse">Scanning recipe calculus...</div>}

          {!isLoadingRecipes && alignedRecipes.length === 0 && (
            <div className="text-sm text-gray-500">No perfectly aligned recipes found for this specific technique.</div>
          )}

          {!isLoadingRecipes && alignedRecipes.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {alignedRecipes.map(recipe => (
                <div key={recipe.id} className="group relative flex flex-col justify-between rounded-lg border border-white/5 bg-transparent/5 p-4 hover:border-purple-500/50 hover:bg-transparent/10 transition-colors">
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <h5 className="font-semibold text-gray-200 text-sm">{recipe.name}</h5>
                      {(() => {
                        const score = Math.max(
                          0,
                          Math.min(100, recipe.matchScore <= 1 ? recipe.matchScore * 100 : recipe.matchScore),
                        );
                        const tier = classifyScoreTier(score);
                        return (
                          <MethodOverallScoreBadge
                            score={score}
                            tier={tier.tier}
                            tierLabel={tier.label}
                            compact
                          />
                        );
                      })()}
                    </div>
                    <div className="text-xs text-brand text-purple-400">{recipe.cuisine ?? "Global"}</div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    {recipe.elementalProperties && (
                      <div className="flex gap-1">
                        {Object.entries(recipe.elementalProperties).map(([el, val]) => (
                          <span key={el} className="text-[10px] bg-black/40 px-1.5 rounded text-gray-400">{el} {Number(val).toFixed(2)}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );

  // ============================================================================
  // RENDER: Overview Tab
  // ============================================================================
  const renderOverviewTab = (method: (typeof currentMethods)[0]): React.ReactElement => {
    const { pillar, v2Score, physicsMetrics: physics } = method;
    const pillarColors = pillar ? getPillarColors(pillar.id) : null;


    return (
      <div className="space-y-4">
        {/* Overall Score + 5-Axis Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-transparent p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h4 className="text-sm font-bold text-gray-300">Overall Score</h4>
              <MethodOverallScoreBadge
                score={v2Score.overallScore}
                tier={v2Score.tier}
                tierLabel={v2Score.tierLabel}
              />
            </div>
            <div className="flex items-start gap-5">
              <HarmonyRing value={v2Score.overallScore} size={80} />
              <div className="flex-1">
                <MethodAxisBreakdownPanel breakdown={v2Score.breakdown} />
                {v2Score.reasons.length > 0 && (
                  <p className="mt-2.5 text-[11px] text-gray-400">
                    {v2Score.reasons.join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Physical character.
              `[CHANGED 2026-08-16]` This card used to be "Transformation
              Overview" — Kalchm, Greg's Energy and a volatility badge. Those
              are correspondence quantities and now live in the Alchemy tab; the
              headline card leads with what the method physically does. */}
          <div className="rounded-xl border border-white/10 bg-transparent p-5 shadow-sm">
            <h4 className="text-sm font-bold text-gray-300 mb-3">Physical character</h4>
            {physics ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-gray-500">Paced by</div>
                  <div className="mt-0.5 text-sm font-bold capitalize text-gray-200">
                    {physics.rateLimiter.replace(/-/g, " ")}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Medium</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-sky-300">
                    {Math.round(physics.medium.fahrenheit)}°F
                    <span className="ml-1 text-[11px] font-normal text-gray-500">
                      {Math.round(physics.medium.celsius)}°C
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Transfer coefficient</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-amber-300">
                    {physics.transfer ? (
                      <>
                        {physics.transfer.typical.toLocaleString()}
                        <span className="ml-1 text-[11px] font-normal text-gray-500">W·m⁻²·K⁻¹</span>
                      </>
                    ) : (
                      <span className="text-gray-500">not heat-limited</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Browning</div>
                  <div className="mt-0.5 text-sm font-bold text-gray-200">
                    {physics.browning.available ? "Reachable" : "Unreachable"}
                  </div>
                </div>
                {physics.reference.result && (
                  <div className="col-span-2 border-t border-white/5 pt-2">
                    <div className="text-xs text-gray-500">
                      25 mm slab, 5 °C → 60 °C core
                    </div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums text-gray-200">
                      {physics.reference.result.minutes.toFixed(0)} min
                      {physics.reference.z !== null && (
                        <span className="ml-2 font-mono text-[11px] font-normal text-gray-500">
                          z = {physics.reference.z >= 0 ? "+" : ""}
                          {physics.reference.z.toFixed(2)} vs comparable methods
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {pillar && (
                  <div className="col-span-2">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${pillarColors?.bg} ${pillarColors?.text}`}>
                      Pillar #{pillar.id} {pillar.name}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-500">No physics profile registered for this method.</p>
            )}
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {method.suitable_for && method.suitable_for.length > 0 && (
            <div className="rounded-alchm border border-alchm-line bg-white/[0.02] p-4">
              <InstrumentLabel>Suitable for</InstrumentLabel>
              <div className="mt-2 flex flex-wrap gap-1">
                {method.suitable_for.slice(0, 6).map((item, i) => (
                  <span key={i} className="rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-200">{item}</span>
                ))}
              </div>
            </div>
          )}
          {method.benefits && method.benefits.length > 0 && (
            <div className="rounded-alchm border border-alchm-line bg-white/[0.02] p-4">
              <InstrumentLabel>Benefits</InstrumentLabel>
              <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-alchm-fg-dim">
                {method.benefits.slice(0, 3).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          )}
          {method.expertTips && method.expertTips.length > 0 && (
            <div className="rounded-alchm border border-alchm-line bg-white/[0.02] p-4">
              <InstrumentLabel>Expert tips</InstrumentLabel>
              <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-alchm-fg-dim">
                {method.expertTips.slice(0, 2).map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderConditionsTab = (method: (typeof currentMethods)[0]): React.ReactElement => {
    const reference = method.referenceProfile;
    if (!method.physicsMetrics) {
      return (
        <p className="py-8 text-center text-sm text-gray-500">
          No physics profile registered for this method.
        </p>
      );
    }
    const optTemps = method.optimalTemperatures;
    return (
      <ConditionsTab
        metrics={method.physicsMetrics}
        {...(reference ? { reference } : {})}
        {...(optTemps ? { optimalTemperatures: optTemps } : {})}
      />
    );
  };

  const renderMissingPhysics = (name: string): React.ReactElement => (
    <p className="py-8 text-center text-sm text-gray-500">
      No physics profile registered for {name}.
    </p>
  );

  const renderPhysicsTab = (method: (typeof currentMethods)[0]): React.ReactElement =>
    method.physicsMetrics ? (
      <div className="space-y-4">
        <PhysicsTab metrics={method.physicsMetrics} />
        <CookTimeExplorer metrics={method.physicsMetrics} />
      </div>
    ) : (
      renderMissingPhysics(method.name)
    );

  const renderReactionsTab = (method: (typeof currentMethods)[0]): React.ReactElement =>
    method.physicsMetrics ? (
      <ReactionsTab
        metrics={method.physicsMetrics}
        {...(method.referenceProfile ? { reference: method.referenceProfile } : {})}
      />
    ) : (
      renderMissingPhysics(method.name)
    );

  const renderEquipmentTab = (method: (typeof currentMethods)[0]): React.ReactElement => (
    <div className="space-y-4">
      {method.physicsMetrics ? (
        <EquipmentPhysicsPanel metrics={method.physicsMetrics} />
      ) : (
        renderMissingPhysics(method.name)
      )}
      {method.toolsRequired && method.toolsRequired.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 shadow-sm">
          <h4 className="text-sm font-bold text-gray-200">Tools this method needs</h4>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {method.toolsRequired.map((tool, i) => (
              <span key={i} className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-gray-300">
                {tool}
              </span>
            ))}
          </div>
        </div>
      )}
      <CookingEquipmentPanel methodKey={method.id} methodName={method.name} />
    </div>
  );

  // ============================================================================
  // MAIN RENDER
  // ============================================================================
  return (
    <div className="space-y-6 px-2 py-4 md:px-6">
      {/* ── Masthead ── */}
      <header className="flex flex-col gap-4 border-b border-alchm-line pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-4xl font-semibold leading-none tracking-tight text-alchm-fg md:text-5xl">
            Cooking Methods
          </h2>
          <p className="mt-2 font-mono text-[10px] uppercase leading-none tracking-[0.12em] text-alchm-fg-mute">
            Measured thermophysics · ranked against the live sky
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {userBias && (
            <Chip tone="accent">
              Tuned to your {biasSource === "chart" ? "chart" : "table"}
            </Chip>
          )}
          <Chip tone={positionsSource === "real" ? "live" : "stale"} pulse={positionsSource === "real"}>
            {positionsSource === "real" ? "Live planetary data" : "Fallback positions"}
          </Chip>
          <button
            type="button"
            onClick={() => setShowPillarsGuide(!showPillarsGuide)}
            className="rounded-full border border-alchm-line-hi px-2.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.1em] text-alchm-fg-mute transition-colors hover:border-alchm-violet/40 hover:text-alchm-violet-bright"
          >
            {showPillarsGuide ? "Hide" : "Show"} 14 pillars
          </button>
        </div>
      </header>

      {/* Pillars Guide (collapsible) */}
      {showPillarsGuide && (
        <div className="rounded-alchm border border-alchm-line bg-white/[0.02] p-5 backdrop-blur-xl">
          <InstrumentLabel className="text-alchm-violet-bright">The 14 alchemical pillars</InstrumentLabel>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
            {ALCHEMICAL_PILLARS.map((pillar) => {
              const c = getPillarColors(pillar.id);
              return (
                <div key={pillar.id} className={`rounded-lg border ${c.border} ${c.bg} p-2.5 text-center`}>
                  <div className={`text-xs font-bold ${c.text}`}>{pillar.id}. {pillar.name}</div>
                  <div className="mt-1 font-mono text-[10px] tabular-nums text-alchm-fg-mute">
                    {Object.entries(pillar.effects).map(([p, v]) => `${p[0]}${v > 0 ? "+" : ""}${v}`).join(" ")}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Current moment ──
          `[CHANGED]` This was four pastel cards (purple-50 / amber-50 / rose-50 /
          cyan-50) that read as a colour key rather than a readout. It is one
          strip now, divided by hairlines: the same instrument grammar as the
          per-method physics strips below, so the eye learns one pattern. */}
      <section className="overflow-x-auto rounded-alchm border border-alchm-line bg-white/[0.02] p-4 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <InstrumentLabel>Current moment</InstrumentLabel>
          <Chip
            tone={momentStatus === "ready" ? "live" : momentStatus === "loading" ? "neutral" : "warn"}
            pulse={momentStatus === "ready"}
          >
            {momentStatus === "ready"
              ? "/api/alchm-quantities"
              : momentStatus === "loading"
                ? "Connecting…"
                : "Unavailable"}
          </Chip>
        </div>
        {currentMoment ? (
          <div className="flex min-w-max items-start gap-6">
            <div className="flex flex-col gap-2">
              <InstrumentLabel>ESMS</InstrumentLabel>
              <div className="flex gap-3 font-mono text-[13px] font-bold tabular-nums text-alchm-fg">
                <span><span className="text-alchm-fg-mute">S</span> {currentMoment.quantities.Spirit.toFixed(2)}</span>
                <span><span className="text-alchm-fg-mute">E</span> {currentMoment.quantities.Essence.toFixed(2)}</span>
                <span><span className="text-alchm-fg-mute">M</span> {currentMoment.quantities.Matter.toFixed(2)}</span>
                <span><span className="text-alchm-fg-mute">Su</span> {currentMoment.quantities.Substance.toFixed(2)}</span>
              </div>
            </div>
            <Divider />
            <div className="flex flex-col gap-2">
              <InstrumentLabel>Elemental</InstrumentLabel>
              <div className="flex gap-3 font-mono text-[13px] font-bold tabular-nums">
                {(["Fire", "Water", "Earth", "Air"] as const).map((el) => (
                  <span key={el} style={{ color: ELEMENT_ACCENT[el] }}>
                    <span className="text-alchm-fg-mute">{el.slice(0, 2)}</span>{" "}
                    {currentMoment.circuit.elementalBalance[el].toFixed(3)}
                  </span>
                ))}
              </div>
            </div>
            <Divider />
            <div className="flex flex-col gap-2">
              <InstrumentLabel>Thermodynamic</InstrumentLabel>
              <div className="flex gap-3 font-mono text-[13px] font-bold tabular-nums text-alchm-fg">
                <span><span className="text-alchm-fg-mute">H</span> {currentMoment.heat.toFixed(3)}</span>
                <span><span className="text-alchm-fg-mute">S</span> {currentMoment.entropy.toFixed(3)}</span>
                <span><span className="text-alchm-fg-mute">R</span> {currentMoment.reactivity.toFixed(3)}</span>
                <span><span className="text-alchm-fg-mute">M</span> {currentMoment.monica.toFixed(3)}</span>
              </div>
            </div>
            <Divider />
            <div className="flex flex-col gap-2">
              <InstrumentLabel>Circuit</InstrumentLabel>
              <div className="flex items-baseline gap-3 font-mono text-[13px] font-bold tabular-nums text-alchm-fg">
                <span><span className="text-alchm-fg-mute">P</span> {currentMoment.circuit.power.toFixed(4)}</span>
                <span><span className="text-alchm-fg-mute">F</span> {currentMoment.circuit.forceMagnitude.toFixed(4)}</span>
                <span className="font-normal text-[10px] uppercase tracking-[0.1em] text-alchm-fg-mute">
                  {currentMoment.circuit.forceClassification} · {currentMoment.circuit.thermalDirection}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <p className="font-mono text-[11px] text-alchm-fg-mute">
            Using planetary fallback values while current-moment metrics load.
          </p>
        )}
      </section>

      {/* ── Category rail ── */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-alchm-line">
        {[ALL_METHODS_TAB, ...categories].map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => { setSelectedCategory(cat.id); setExpandedMethod(null); setCompareSelections([]); }}
            className={`-mb-px border-b-2 pb-2.5 font-mono text-[11px] uppercase leading-none tracking-[0.12em] transition-colors ${selectedCategory === cat.id
              ? "border-alchm-violet text-alchm-violet-bright"
              : "border-transparent text-alchm-fg-mute hover:text-alchm-fg-dim"
              }`}
          >
            <span className="mr-1.5">{cat.icon}</span>{cat.name}
          </button>
        ))}
      </div>

      {/* ── Control bar ── */}
      <div className="space-y-3 rounded-alchm border border-alchm-line bg-white/[0.02] p-4 backdrop-blur-xl">
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <label htmlFor="cooking-method-focus">
              <InstrumentLabel>Focus</InstrumentLabel>
            </label>
            <select
              id="cooking-method-focus"
              value={focusMode}
              onChange={(e) => {
                const match = FOCUS_OPTIONS.find((opt) => opt.key === e.target.value);
                if (match) setFocusMode(match.key);
              }}
              className="rounded-lg border border-alchm-line-hi bg-alchm-bg-elev px-3 py-1.5 text-xs font-medium text-alchm-fg-dim outline-none transition-colors focus:border-alchm-violet/50 focus:ring-1 focus:ring-alchm-violet/40"
            >
              {FOCUS_OPTIONS.map(({ key, label }) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InstrumentLabel>Intent</InstrumentLabel>
            <div className="flex flex-wrap gap-1.5">
              {INTENT_OPTIONS.map(({ key, label, icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setUserIntent(key)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${userIntent === key
                    ? "border-alchm-violet/45 bg-alchm-violet/10 text-alchm-violet-bright"
                    : "border-alchm-line text-alchm-fg-mute hover:border-alchm-line-hi hover:text-alchm-fg-dim"
                    }`}
                >
                  {icon} {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => { setCompareMode(!compareMode); if (compareMode) setCompareSelections([]); }}
            className={`rounded-lg border px-3 py-1.5 font-mono text-[10px] uppercase leading-none tracking-[0.1em] transition-colors ${compareMode
              ? "border-alchm-violet/45 bg-alchm-violet/15 text-alchm-violet-bright"
              : "border-alchm-line text-alchm-fg-mute hover:border-alchm-line-hi hover:text-alchm-fg-dim"
              }`}
          >
            {compareMode ? "✔ Compare on" : "↔ Compare"}
          </button>
        </div>

        <MethodFilterChipBar
          activeChips={activeFilterChips}
          onToggleChip={handleToggleFilterChip}
          onReset={() => setActiveFilterChips(EMPTY_METHOD_FILTER_CHIPS)}
        />
      </div>

      {/* ── Category subtitle ── */}
      {/* `flex-wrap` is load-bearing at 375 px: unwrapped, the three items
          competed for one line, the heading collapsed to "Dry" and the focus
          label overlapped it. */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-1">
        <h3 className="whitespace-nowrap font-display text-2xl text-alchm-fg">
          {selectedCategory === "all" ? ALL_METHODS_TAB.name : category?.name}
        </h3>
        <span className="ml-auto whitespace-nowrap font-mono text-[10px] font-bold tabular-nums tracking-[0.1em] text-alchm-fg-mute">
          {String(currentMethods.length).padStart(2, "0")}_METHODS
        </span>
        <InstrumentLabel className="w-full">
          Focus: {FOCUS_OPTIONS.find(f => f.key === focusMode)?.label}
          {userIntent && ` · Intent: ${userIntent}`}
        </InstrumentLabel>
      </div>

      {/* Compare Delta View */}
      {compareMode && (
        <MethodCompareDeltaPanel
          a={compareData?.a ?? null}
          b={compareData?.b ?? null}
          selectedCount={compareSelections.length}
          onClose={() => { setCompareMode(false); setCompareSelections([]); }}
        />
      )}

      {/* Methods */}
      <div className="space-y-4">
        {currentMethods.length === 0 && hasAnyActiveMethodFilter(activeFilterChips) && (
          <div className="rounded-alchm border border-dashed border-alchm-line-hi bg-white/[0.02] p-8 text-center">
            <p className="text-sm text-alchm-fg-dim">
              No cooking methods match the active physics filter combination.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilterChips(EMPTY_METHOD_FILTER_CHIPS)}
              className="mt-3 rounded-full border border-alchm-line-hi px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-alchm-fg-mute transition-colors hover:text-alchm-fg"
            >
              Reset filters
            </button>
          </div>
        )}
        {currentMethods.map((method, idx) => {
          const isExpanded = expandedMethod === method.id;
          const isCompareSelected = compareSelections.includes(method.id);
          const pillarColors = method.pillar ? getPillarColors(method.pillar.id) : null;

          const physics = method.physicsMetrics;
          // The row's colour identity. Derived from the same canonical helper
          // the /cooking-methods atlas uses, so a method is the same colour on
          // both surfaces instead of each page inventing its own mapping.
          const accent = elementAccent(elementalSignature(method.elementalEffect).dominant);

          return (
            <div
              key={method.id}
              className={`group overflow-hidden rounded-alchm border backdrop-blur-xl transition-colors duration-200 ${isCompareSelected
                ? "border-alchm-violet/50 bg-alchm-violet/[0.06]"
                : isExpanded
                  ? "border-alchm-line-hi bg-white/[0.035]"
                  : "border-alchm-line bg-white/[0.02] hover:border-alchm-line-hi"
                }`}
              style={{ boxShadow: `inset 2px 0 0 0 ${accent}` }}
            >
              {/* -- Collapsed row (always visible) -- */}
              <div
                className="cursor-pointer p-4 md:p-5"
                onClick={() => toggleMethod(method.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggleMethod(method.id);
                  }
                }}
                onDoubleClick={() => onDoubleClickMethod?.(method.name)}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
              >

                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <CookingMethodPhotoThumb
                    methodId={method.id}
                    methodName={method.name}
                    {...(method.imageUrl ? { imageUrl: method.imageUrl } : {})}
                    accentColor={accent}
                  />
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <span className="font-mono text-2xl font-bold tabular-nums leading-none text-alchm-fg-faint">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <HarmonyRing value={method.v2Score.overallScore} size={44} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Normalised on READ, never renamed at the source: the
                          corpus keys are snake_case and `method.name` carries
                          them through verbatim, so "Sous_vide" was rendering
                          with the underscore intact in a 24 px display serif.
                          The atlas at /cooking-methods already does this same
                          replace; the id itself stays untouched because 27
                          registries key off it. */}
                      <h4 className="font-display text-2xl capitalize leading-none text-alchm-fg">
                        {method.name.replace(/_/g, " ")}
                      </h4>
                      <MethodOverallScoreBadge
                        score={method.v2Score.overallScore}
                        tier={method.v2Score.tier}
                        tierLabel={method.v2Score.tierLabel}
                        compact
                      />
                      {selectedCategory === "all" && (
                        <span className="rounded-full border border-alchm-line-hi px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-alchm-fg-mute">
                          {method.categoryLabel}
                        </span>
                      )}
                      {method.culinaryArchetype && (
                        <span className="rounded-full border border-alchm-line-hi px-2 py-0.5 text-[10px] font-medium italic text-alchm-fg-mute">
                          {method.culinaryArchetype}
                        </span>
                      )}
                      {method.pillar && (
                        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${pillarColors?.bg} ${pillarColors?.text} ${pillarColors?.border}`}>
                          #{method.pillar.id}
                        </span>
                      )}
                      <VolatilityBadge monica={method.monica} />
                    </div>

                    <p className="mt-1.5 line-clamp-1 text-[13px] italic text-alchm-fg-dim">
                      {method.shortDescription ?? method.description}
                    </p>
                    <div className="mt-1.5">
                      <MethodAxisBreakdownPanel breakdown={method.v2Score.breakdown} compact />
                    </div>

                    {/* Physics strip.
                        `[CHANGED 2026-08-16]` This row used to read
                        "⚡ −12.92 · ⚙️ P=0.28 · 🌡️ 87% thermo · ⚡ 77% kinetic" —
                        four alchemical scores in the most-read line on the card,
                        two of them wearing physics units they do not have. It now
                        leads with what the method physically does; the alchemical
                        scores are one tab away, labelled as such.

                        `[CHANGED]` The values are now label-over-value readouts
                        with their z against the corpus, rather than emoji-prefixed
                        run-on text. Each cell states its own absence: a method
                        with no reference geometry shows the engine's own
                        `unavailableReason`, never a filled-in number. */}
                    <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3">
                      <Readout label="Duration" value={formatDuration(method)} />
                      {physics ? (
                        <>
                          <Readout
                            label="Paced by"
                            value={physics.rateLimiter.replace(/-/g, " ")}
                            className="capitalize"
                          />
                          <Readout
                            label="Medium"
                            tone="heat"
                            value={`${Math.round(physics.medium.fahrenheit)}°F`}
                            unit={`${Math.round(physics.medium.celsius)}°C`}
                          />
                          <Readout
                            label="Transfer"
                            tone="transfer"
                            {...(physics.transfer ? { value: physics.transfer.typical.toLocaleString(), unit: "W·m⁻²·K⁻¹" } : {})}
                            {...(physics.transfer?.z != null ? { z: physics.transfer.z } : {})}
                            absent={physics.transfer ? null : "not heat-limited"}
                          />
                          <Readout
                            label="To core"
                            tone="time"
                            {...(physics.reference.result ? { value: `${physics.reference.result.minutes.toFixed(0)} min` } : {})}
                            {...(physics.reference.result && physics.reference.z != null ? { z: physics.reference.z } : {})}
                            absent={physics.reference.result ? null : physics.reference.unavailableReason}
                          />
                          <Readout
                            label="Browning"
                            tone={physics.browning.available ? "browning" : "default"}
                            value={physics.browning.available ? "reachable" : "unreachable"}
                          />
                        </>
                      ) : (
                        <Readout label="Physics" absent="no profile registered" />
                      )}
                    </div>
                  </div>

                  <div className="hidden shrink-0 md:block">
                    <ElementalSpider effect={method.elementalEffect} size={80} />
                  </div>
                  </div>
                </div>
              </div>

              {/* -- Expanded view -- */}
              {isExpanded && !compareMode && (
                <div className="border-t border-alchm-line px-4 pb-5 md:px-5">
                  {/* Tab rail */}
                  <div className="mb-4 flex gap-6 overflow-x-auto border-b border-alchm-line">
                    {tabs.map((tab) => (
                      <button
                        key={tab.key}
                        onClick={(e) => { e.stopPropagation(); setExpandedTab(tab.key); }}
                        className={`-mb-px shrink-0 border-b-2 py-3 font-mono text-[10px] uppercase leading-none tracking-[0.12em] transition-colors ${expandedTab === tab.key
                          ? "border-alchm-violet text-alchm-violet-bright"
                          : "border-transparent text-alchm-fg-mute hover:text-alchm-fg-dim"
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab content */}
                  {expandedTab === "overview" && renderOverviewTab(method)}
                  {expandedTab === "physics" && renderPhysicsTab(method)}
                  {expandedTab === "reactions" && renderReactionsTab(method)}
                  {expandedTab === "conditions" && renderConditionsTab(method)}
                  {expandedTab === "equipment" && renderEquipmentTab(method)}
                  {expandedTab === "alchemy" && <MethodAlchemyTabPanel method={method} />}
                  {expandedTab === "recipes" && renderRecipesTab(method)}
                </div>
              )}

              {/* Expand indicator */}
              {!compareMode && (
                <div className="pb-2 text-center">
                  <span className="font-mono text-[10px] tracking-[0.1em] text-alchm-fg-faint">
                    {isExpanded ? "▲ COLLAPSE" : "▼ EXPAND"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <footer className="border-t border-alchm-line pt-5 text-center">
        <InstrumentLabel>
          Physics from published correlations · alchemical layer ranks, never prescribes
        </InstrumentLabel>
      </footer>
    </div>
  );
}

function computeMethodKinetics(
  params: Parameters<typeof calculateMethodSpecificKinetics>[0],
): KineticMetrics | null {
  try {
    return calculateMethodSpecificKinetics(params);
  } catch {
    return null;
  }
}
