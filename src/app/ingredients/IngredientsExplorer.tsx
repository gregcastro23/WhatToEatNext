"use client";

/**
 * Alchemical Pantry — dedicated ingredient discovery & Amazon sourcing page.
 *
 * Pulls from the static `allIngredients` collection, maps each item through the
 * Amazon Fresh NYC resolver, and enriches visible results with live ASIN lookup
 * when catalog credentials are available.
 */

import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeDollarSign,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ImageIcon,
  Loader2,
  MapPin,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { calculatePlanetaryHoursInfluence } from "@/calculations/core/planetaryInfluences";
import {
  AMAZON_FRESH_CATEGORIES,
  CHAKRA_ALIGNMENTS,
  getAmazonFreshAlternateSearchString,
  getAmazonFreshMapping,
  normalizeAmazonIngredientKey,
} from "@/data/amazon";
import type { AmazonFreshIngredientMapping } from "@/data/amazon";
import { resolveAsin } from "@/data/amazon/ingredientAsins";
import { useAlchemical } from "@/hooks/useAlchemical";
import { usePantry } from "@/hooks/usePantry";
import { preflightAndSubmitAmazonCart } from "@/lib/amazonCartHandoff";
import { getAmazonLink } from "@/lib/amazonUrl";
import { formatIngredientDisplayName } from "@/lib/ingredients/coverageQuality";
import {
  ingredientHref,
  ingredientSlug,
} from "@/lib/ingredients/ingredientSlug";
import {
  buildMatchRationale,
  diversifyScoredIngredients,
  evaluateSeasonality,
  getCurrentCulinarySeason,
  getPlanetaryDayRuler,
  INGREDIENT_CATEGORIES,
  matchesCategoryFilter,
  normalizeSeasonList,
  scoreIngredientForMoment,
  type SeasonalEvaluation,
  type SeasonalityInput,
} from "@/lib/ingredients/recommendationScoring";
import type { Ingredient } from "@/types";
import type {
  AmazonMatchConfidence,
  AmazonSearchResult,
} from "@/types/amazon";
import { normalizeForDisplay } from "@/utils/elemental/normalization";
import {
  classifyIngredientDiet,
  type DietaryClassification,
} from "@/utils/ingredientDietaryClassification";
import { createLogger } from "@/utils/logger";
import { looseIncludes } from "@/utils/searchNormalize";
import { getAssetUrl } from "@/utils/urlUtils";

export type ExplorerIngredient = Ingredient & {
  slug?: string;
  subcategory?: string;
  subCategory?: string;
  season?: SeasonalityInput;
};

type SortOption = "best" | "peak_season" | "cart_ready" | "alpha";
type DietaryFilter = "all" | "vegan" | "vegetarian";

const SORT_LABELS: Record<SortOption, string> = {
  best: "Best Match (Diverse)",
  peak_season: "Peak Season First",
  cart_ready: "Cart-Ready ASIN First",
  alpha: "A–Z",
};

const SORT_OPTIONS: readonly SortOption[] = ["best", "peak_season", "cart_ready", "alpha"];
const PAGE_STEP = 24;

const logger = createLogger("IngredientsExplorer");

type ElementKey = "Fire" | "Water" | "Earth" | "Air";

const ELEMENT_KEYS: readonly ElementKey[] = ["Fire", "Water", "Earth", "Air"];

const ELEMENT_META: Record<
  ElementKey,
  { icon: string; gradient: string; chip: string }
> = {
  Fire: {
    icon: "🔥",
    gradient: "from-red-400 to-orange-500",
    chip: "bg-orange-500/15 text-orange-200 border-orange-400/30",
  },
  Water: {
    icon: "💧",
    gradient: "from-blue-400 to-cyan-500",
    chip: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30",
  },
  Earth: {
    icon: "🌍",
    gradient: "from-emerald-500 to-green-600",
    chip: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30",
  },
  Air: {
    icon: "💨",
    gradient: "from-indigo-400 to-purple-500",
    chip: "bg-purple-500/15 text-purple-200 border-purple-400/30",
  },
};

const CATEGORY_CHOICES: Array<{
  id: string;
  label: string;
  icon: string;
  match: (ing: Ingredient) => boolean;
}> = [
  { id: "all", label: "All", icon: "✨", match: () => true },
  ...INGREDIENT_CATEGORIES.map((cat) => ({
    id: cat.id,
    label: cat.name,
    icon: cat.icon,
    match: (ing: Ingredient) => matchesCategoryFilter(ing.category, cat.id),
  })),
];

const SEASON_CHOICES = ["all", "spring", "summer", "autumn", "winter"] as const;
const AMAZON_CATEGORY_CHOICES = ["all", ...AMAZON_FRESH_CATEGORIES] as const;
const CHAKRA_CHOICES = ["all", ...CHAKRA_ALIGNMENTS] as const;

const PLANET_ELEMENT: Record<string, ElementKey> = {
  Sun: "Fire",
  Mars: "Fire",
  Jupiter: "Fire",
  Moon: "Water",
  Venus: "Water",
  Neptune: "Water",
  Mercury: "Air",
  Uranus: "Air",
  Saturn: "Earth",
  Pluto: "Earth",
};

const SIGN_ELEMENT: Record<string, ElementKey> = {
  aries: "Fire",
  leo: "Fire",
  sagittarius: "Fire",
  taurus: "Earth",
  virgo: "Earth",
  capricorn: "Earth",
  gemini: "Air",
  libra: "Air",
  aquarius: "Air",
  cancer: "Water",
  scorpio: "Water",
  pisces: "Water",
};

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v).trim()).filter(Boolean);
}

interface CulinaryDetails {
  flavorTags: string[];        // Primary descriptors (e.g. "warm", "earthy")
  flavorNotes?: string;        // Sentence-level guidance
  commonUses: string[];        // Dishes / applications
  cookingMethods: string[];    // bloom, sauté, infuse, etc.
  cuisines: string[];          // Cuisine affinity
  pairings: string[];          // Complementary ingredients
  substitutions: string[];     // Practical culinary swaps
  storageSummary?: string;     // Container + shelf-life guidance
  prepTips: string[];          // Quick technique notes
}

interface CulinarySource {
  culinaryProfile?: unknown;
  culinaryApplications?: unknown;
  flavorProfile?: unknown;
  notes?: unknown;
  culinaryUses?: unknown;
  uses?: unknown;
  cookingMethods?: string[];
  cuisineAffinity?: unknown;
  pairings?: unknown;
  pairingRecommendations?: unknown;
  affinities?: string[];
  substitutions?: unknown;
  storage?: unknown;
  preparationTips?: unknown;
}

/**
 * Pull culinary detail from every shape we see in the static data:
 * - top-level: flavorProfile (string or object), culinaryUses, pairings, cookingMethods
 * - culinaryProfile: { flavorProfile: { primary, secondary, notes }, cookingMethods, cuisineAffinity, preparationTips }
 * - culinaryApplications: { commonUses, pairingRecommendations: { complementary }, ... }
 */
function getCulinaryDetails(ing: Ingredient): CulinaryDetails {
  const root: CulinarySource = ing;
  const profile = asObject(root.culinaryProfile);
  const apps = asObject(root.culinaryApplications);

  const flavorObj =
    asObject(profile?.flavorProfile) ?? asObject(root.flavorProfile);
  const flavorString =
    typeof root.flavorProfile === "string" ? root.flavorProfile : null;

  const flavorTags = ((): string[] => {
    if (flavorObj) {
      const primary = asStringArray(flavorObj.primary);
      const secondary = asStringArray(flavorObj.secondary);
      const merged = [...primary, ...secondary];
      if (merged.length) return Array.from(new Set(merged));
      // Numeric flavor maps (sweet/sour/etc.) — pick the strongest dimensions.
      const numeric = Object.entries(flavorObj)
        .map(([k, v]) => [k, Number(v)] as const)
        .filter(([, v]) => Number.isFinite(v) && v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k]) => k);
      return numeric;
    }
    if (flavorString) {
      return flavorString
        .split(/[,;·]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4);
    }
    return [];
  })();

  const flavorNotes =
    (flavorObj && typeof flavorObj.notes === "string"
      ? flavorObj.notes
      : undefined) ??
    (typeof root.notes === "string" ? root.notes : undefined);

  const commonUses = ((): string[] => {
    if (apps?.commonUses) return asStringArray(apps.commonUses);
    const direct =
      asStringArray(root.culinaryUses).length > 0
        ? asStringArray(root.culinaryUses)
        : asStringArray(root.uses);
    return direct;
  })();

  const cookingMethods = ((): string[] => {
    const fromProfile = asStringArray(profile?.cookingMethods);
    if (fromProfile.length) return fromProfile;
    const fromRoot = asStringArray(root.cookingMethods);
    if (fromRoot.length) return fromRoot;
    if (apps?.techniques && typeof apps.techniques === "object") {
      return Object.keys(apps.techniques);
    }
    return [];
  })();

  const cuisines = ((): string[] => {
    const fromProfile = asStringArray(profile?.cuisineAffinity);
    if (fromProfile.length) return fromProfile;
    return asStringArray(root.cuisineAffinity);
  })();

  const pairings = ((): string[] => {
    const rootPairingsObj =
      asObject(root.pairingRecommendations) ??
      asObject(apps?.pairingRecommendations);
    const complementary = asStringArray(rootPairingsObj?.complementary);
    if (complementary.length) return complementary;
    const direct =
      asStringArray(root.pairings).length > 0
        ? asStringArray(root.pairings)
        : asStringArray(root.pairingRecommendations);
    if (direct.length) return direct;
    return asStringArray(root.affinities);
  })();

  const substitutions = asStringArray(root.substitutions);

  const storageSummary = ((): string | undefined => {
    const st = asObject(root.storage);
    if (!st) return undefined;
    const parts = [st.container, st.temperature, st.duration, st.refrigerated, st.pantry]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .slice(0, 3);
    return parts.length > 0 ? parts.join(" · ") : undefined;
  })();

  const prepTips = ((): string[] => {
    const fromProfile = asStringArray(profile?.preparationTips);
    if (fromProfile.length) return fromProfile;
    return asStringArray(root.preparationTips);
  })();

  return {
    flavorTags,
    ...(flavorNotes !== undefined ? { flavorNotes } : {}),
    commonUses,
    cookingMethods,
    cuisines,
    pairings,
    substitutions,
    ...(storageSummary !== undefined ? { storageSummary } : {}),
    prepTips,
  };
}

interface DerivedIngredient {
  ingredient: ExplorerIngredient;
  displayName: string;
  dossierHref: string;
  culinary: CulinaryDetails;
  diet: DietaryClassification;
  dominant: ElementKey;
  asin: string | null;
  asinSource?: AmazonSearchResult["source"];
  amazon: AmazonFreshIngredientMapping;
  lookup?: AmazonSearchResult;
  score: number;
  isPeakInSeason: boolean;
  seasonalEval: SeasonalEvaluation;
  seasons: string[];
  rationale: string;
  lookupPending: boolean;
  searchHaystack: string[];
}

function isSortOption(val: string | null): val is SortOption {
  return val === "best" || val === "peak_season" || val === "cart_ready" || val === "alpha";
}

function isDietaryFilter(val: string | null): val is DietaryFilter {
  return val === "all" || val === "vegan" || val === "vegetarian";
}

function isElementKey(val: string | null): val is ElementKey {
  return val === "Fire" || val === "Water" || val === "Earth" || val === "Air";
}

export function IngredientsExplorer({
  ingredients,
}: {
  ingredients: ExplorerIngredient[];
}): React.JSX.Element {
  const { planetaryPositions, isDaytime, isLoading: alchemyLoading } = useAlchemical();
  const [mountNow] = useState(() => new Date());

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [amazonCategory, setAmazonCategory] =
    useState<(typeof AMAZON_CATEGORY_CHOICES)[number]>("all");
  const [chakra, setChakra] =
    useState<(typeof CHAKRA_CHOICES)[number]>("all");
  const [element, setElement] = useState<"all" | ElementKey>("all");
  const [season, setSeason] = useState<(typeof SEASON_CHOICES)[number]>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [peakSeasonOnly, setPeakSeasonOnly] = useState(false);
  const [inPantryOnly, setInPantryOnly] = useState(false);
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("best");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_STEP);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [basketNames, setBasketNames] = useState<Set<string>>(() => new Set());
  const [amazonLookups, setAmazonLookups] = useState<Record<string, AmazonSearchResult>>({});
  const [lookupStatus, setLookupStatus] =
    useState<"idle" | "loading" | "rate_limited" | "error">("idle");
  const requestedLookups = useRef<Set<string>>(new Set());
  const urlHydratedRef = useRef(false);

  const { hasItem, addItem, removeItem, items } = usePantry();

  // Hydrate filters & sort from URL query params once on mount (static-prerender safe)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q");
    const catParam = params.get("category");
    const aisleParam = params.get("aisle");
    const chakraParam = params.get("chakra");
    const elParam = params.get("element");
    const seasonParam = params.get("season");
    const sortParam = params.get("sort");
    const dietParam = params.get("diet");

    if (qParam) setSearch(qParam);
    if (catParam && CATEGORY_CHOICES.some((c) => c.id === catParam)) setCategory(catParam);
    const matchedAisle = aisleParam
      ? AMAZON_CATEGORY_CHOICES.find((c) => c === aisleParam)
      : undefined;
    if (matchedAisle) setAmazonCategory(matchedAisle);
    const matchedChakra = chakraParam
      ? CHAKRA_CHOICES.find((c) => c === chakraParam)
      : undefined;
    if (matchedChakra) setChakra(matchedChakra);
    if (isElementKey(elParam)) setElement(elParam);
    const matchedSeason = seasonParam
      ? SEASON_CHOICES.find((c) => c === seasonParam)
      : undefined;
    if (matchedSeason) setSeason(matchedSeason);
    if (params.get("verified") === "1") setVerifiedOnly(true);
    if (params.get("peak") === "1") setPeakSeasonOnly(true);
    if (params.get("pantry") === "1") setInPantryOnly(true);
    if (isDietaryFilter(dietParam)) setDietaryFilter(dietParam);
    if (isSortOption(sortParam)) setSortBy(sortParam);
    if (
      aisleParam ||
      chakraParam ||
      elParam ||
      seasonParam ||
      params.get("verified") === "1"
    ) {
      setMoreFiltersOpen(true);
    }
    urlHydratedRef.current = true;
  }, []);

  // Sync non-default filters back to URL via replaceState for shareable links
  useEffect(() => {
    if (!urlHydratedRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (category !== "all") params.set("category", category);
    if (amazonCategory !== "all") params.set("aisle", amazonCategory);
    if (chakra !== "all") params.set("chakra", chakra);
    if (element !== "all") params.set("element", element);
    if (season !== "all") params.set("season", season);
    if (verifiedOnly) params.set("verified", "1");
    if (peakSeasonOnly) params.set("peak", "1");
    if (inPantryOnly) params.set("pantry", "1");
    if (dietaryFilter !== "all") params.set("diet", dietaryFilter);
    if (sortBy !== "best") params.set("sort", sortBy);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    search,
    category,
    amazonCategory,
    chakra,
    element,
    season,
    verifiedOnly,
    peakSeasonOnly,
    inPantryOnly,
    dietaryFilter,
    sortBy,
  ]);

  // Reset pagination when any filter or sort option changes
  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
  }, [
    search,
    category,
    amazonCategory,
    chakra,
    element,
    season,
    verifiedOnly,
    peakSeasonOnly,
    inPantryOnly,
    dietaryFilter,
    sortBy,
  ]);

  const pantryToggle = useCallback(
    (ing: Ingredient) => {
      const existing = items.find(
        (i) => i.name.toLowerCase() === ing.name.toLowerCase(),
      );
      if (existing) {
        removeItem(existing.id);
      } else {
        addItem({
          name: ing.name,
          quantity: 1,
          unit: "unit",
          category: ing.category || "other",
        });
      }
    },
    [items, addItem, removeItem],
  );

  const toggleBasket = useCallback((name: string) => {
    setBasketNames((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const clearBasket = useCallback(() => {
    setBasketNames(new Set());
  }, []);

  const resetAllFilters = useCallback(() => {
    setSearch("");
    setCategory("all");
    setAmazonCategory("all");
    setChakra("all");
    setElement("all");
    setSeason("all");
    setVerifiedOnly(false);
    setPeakSeasonOnly(false);
    setInPantryOnly(false);
    setDietaryFilter("all");
    setSortBy("best");
  }, []);

  // Compute live alchemical resonance from planetary positions
  const resonance = useMemo<Record<ElementKey, number>>(() => {
    const weights: Record<ElementKey, number> = {
      Fire: 0,
      Water: 0,
      Earth: 0,
      Air: 0,
    };
    for (const [planet, pos] of Object.entries(planetaryPositions)) {
      const planetEl = PLANET_ELEMENT[planet];
      if (planetEl !== undefined) weights[planetEl] += 0.4;
      const sign = (pos as { sign?: string } | undefined)?.sign;
      if (sign) {
        const signEl = SIGN_ELEMENT[String(sign).toLowerCase()];
        if (signEl !== undefined) weights[signEl] += 0.6;
      }
    }
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    if (sum <= 0) return { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 };
    (Object.keys(weights) as ElementKey[]).forEach((k) => {
      weights[k] = weights[k] / sum;
    });
    return weights;
  }, [planetaryPositions]);

  const dominantTransitElement = useMemo<ElementKey>(
    () =>
      (Object.entries(resonance) as Array<[ElementKey, number]>).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] ?? "Fire",
    [resonance],
  );

  const skyContext = useMemo(() => {
    const sunSign = (planetaryPositions.Sun ?? planetaryPositions.sun)?.sign;
    const { hourRuler } = calculatePlanetaryHoursInfluence(mountNow);
    const dayRuler = getPlanetaryDayRuler(mountNow);
    return {
      currentElementals: resonance,
      ...(typeof sunSign === "string" ? { zodiacSign: sunSign } : {}),
      planetaryPositions,
      isDaytime,
      hourRuler,
      dayRuler,
      date: mountNow,
    };
  }, [isDaytime, mountNow, planetaryPositions, resonance]);

  const derived = useMemo<DerivedIngredient[]>(() => {
    const currentSeason = getCurrentCulinarySeason(mountNow);
    return ingredients.map((ing) => {
      const displayName = formatIngredientDisplayName(ing.name);
      const dossierHref = ingredientHref(ing.slug ?? ingredientSlug(ing.name));
      const culinary = getCulinaryDetails(ing);
      const diet = classifyIngredientDiet(ing);
      const rawSeason = ing.seasonality ?? ing.season;
      const seasons = normalizeSeasonList(rawSeason);
      const seasonalEval = evaluateSeasonality(rawSeason, currentSeason);
      const lookupKey = normalizeAmazonIngredientKey(ing.name || "");
      const staticAsin = resolveAsin(ing.name || "");
      const liveLookup = amazonLookups[lookupKey];
      const asin = staticAsin ?? liveLookup?.asin ?? null;
      const amazon = getAmazonFreshMapping(ing, asin);

      const scored = scoreIngredientForMoment(
        {
          name: ing.name,
          category: ing.category,
          ...(ing.subcategory ? { subcategory: ing.subcategory } : {}),
          elementalProperties: ing.elementalProperties,
          ...(ing.qualities ? { qualities: ing.qualities } : {}),
          ...(rawSeason !== undefined ? { seasonality: rawSeason } : {}),
        },
        skyContext,
      );
      const rationale = buildMatchRationale(scored, skyContext);
      const asinSource = staticAsin ? "verified_static_asin_map" : liveLookup?.source;
      const searchHaystack = [
        ing.name,
        displayName,
        ing.category,
        ing.subcategory,
        ing.description,
        amazon.optimizedSearchString,
        amazon.primaryBrand,
        amazon.categoryNode,
        amazon.chakraAlignment,
        ...culinary.flavorTags,
        ...culinary.cookingMethods,
        ...culinary.pairings,
        ...culinary.substitutions,
        ...culinary.commonUses,
      ].filter((field): field is string => typeof field === "string" && field.length > 0);

      return {
        ingredient: ing,
        displayName,
        dossierHref,
        culinary,
        diet,
        dominant: scored.dominantElement,
        asin,
        ...(asinSource !== undefined ? { asinSource } : {}),
        amazon,
        ...(liveLookup !== undefined ? { lookup: liveLookup } : {}),
        score: scored.score,
        isPeakInSeason: scored.isInSeason,
        seasonalEval,
        seasons,
        rationale,
        lookupPending: lookupStatus === "loading" && !staticAsin && !liveLookup,
        searchHaystack,
      };
    });
  }, [amazonLookups, ingredients, lookupStatus, mountNow, skyContext]);

  // Pre-category filtering so each category pill shows live matching counts
  const baseFiltered = useMemo(() => {
    const trimmedSearch = search.trim();
    return derived.filter(
      ({ ingredient, diet, dominant, amazon, asin, isPeakInSeason, seasons, searchHaystack }) => {
        if (amazonCategory !== "all" && amazon.categoryNode !== amazonCategory) return false;
        if (chakra !== "all" && amazon.chakraAlignment !== chakra) return false;
        if (element !== "all" && dominant !== element) return false;
        if (season !== "all" && !seasons.includes(season)) return false;
        if (verifiedOnly && !asin) return false;
        if (peakSeasonOnly && !isPeakInSeason) return false;
        if (inPantryOnly && !hasItem(ingredient.name)) return false;
        if (dietaryFilter === "vegan" && diet.isVegan !== "compliant") return false;
        if (
          dietaryFilter === "vegetarian" &&
          diet.isVegetarian !== "compliant" &&
          diet.isVegan !== "compliant"
        ) {
          return false;
        }
        if (trimmedSearch && !searchHaystack.some((field) => looseIncludes(field, trimmedSearch))) {
          return false;
        }
        return true;
      },
    );
  }, [
    amazonCategory,
    chakra,
    derived,
    dietaryFilter,
    element,
    hasItem,
    inPantryOnly,
    peakSeasonOnly,
    search,
    season,
    verifiedOnly,
  ]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: baseFiltered.length };
    for (const choice of CATEGORY_CHOICES) {
      if (choice.id === "all") continue;
      counts[choice.id] = baseFiltered.filter((d) => choice.match(d.ingredient)).length;
    }
    return counts;
  }, [baseFiltered]);

  const filtered = useMemo(() => {
    const cat = CATEGORY_CHOICES.find((c) => c.id === category) ?? CATEGORY_CHOICES[0];
    const matches = cat
      ? baseFiltered.filter((d) => cat.match(d.ingredient))
      : [...baseFiltered];

    if (sortBy === "alpha") {
      return [...matches].sort((a, b) => a.displayName.localeCompare(b.displayName));
    }
    if (sortBy === "cart_ready") {
      return [...matches].sort((a, b) => {
        if (Boolean(a.asin) !== Boolean(b.asin)) return a.asin ? -1 : 1;
        return b.score - a.score;
      });
    }
    if (sortBy === "peak_season") {
      return [...matches].sort((a, b) => {
        if (a.isPeakInSeason !== b.isPeakInSeason) return a.isPeakInSeason ? -1 : 1;
        return b.score - a.score;
      });
    }

    // Default "best": unified moment alignment + cross-category / family MMR diversity
    const byScore = [...matches].sort((a, b) => b.score - a.score);
    if (search.trim()) {
      return byScore;
    }

    const wrapped = byScore.map((d) => ({
      name: d.ingredient.name,
      category: d.ingredient.category,
      ...(d.ingredient.subcategory ? { subcategory: d.ingredient.subcategory } : {}),
      compatibilityScore: d.score,
      dominantElement: d.dominant,
      raw: d,
    }));
    return diversifyScoredIngredients(wrapped, {
      selectedCategory: category === "all" ? null : category,
      topWindow: Math.max(visibleLimit, 48),
    }).map((item) => item.raw);
  }, [baseFiltered, category, search, sortBy, visibleLimit]);

  const visibleCards = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);

  useEffect(() => {
    const candidates = visibleCards
      .filter((d) => !d.asin)
      .map((d) => d.ingredient.name)
      .filter((name): name is string => Boolean(name))
      .filter((name) => {
        const key = normalizeAmazonIngredientKey(name);
        const live = amazonLookups[key];
        return !live && !requestedLookups.current.has(key);
      })
      .slice(0, 36);

    if (candidates.length === 0) return;

    let cancelled = false;
    candidates.forEach((name) => requestedLookups.current.add(normalizeAmazonIngredientKey(name)));
    setLookupStatus("loading");

    fetch("/api/amazon/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients: candidates }),
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          results?: AmazonSearchResult[];
        };
        if (!res.ok) {
          if (res.status === 503) setLookupStatus("rate_limited");
          else setLookupStatus("error");
          return;
        }
        if (cancelled || !Array.isArray(body.results)) return;
        setAmazonLookups((prev) => {
          const next = { ...prev };
          body.results?.forEach((result) => {
            next[normalizeAmazonIngredientKey(result.ingredient)] = result;
          });
          return next;
        });
        setLookupStatus("idle");
      })
      .catch(() => {
        if (!cancelled) setLookupStatus("error");
      });

    return (): void => {
      cancelled = true;
    };
  }, [amazonLookups, visibleCards]);

  const verifiedCount = derived.filter((d) => d.asin).length;
  const optimizedCount = derived.length;
  const visibleCount = filtered.length;

  const basketDerived = useMemo(
    () => derived.filter((d) => basketNames.has(d.ingredient.name)),
    [basketNames, derived],
  );
  const cartReadyItems = useMemo(
    () =>
      basketDerived
        .filter((d): d is DerivedIngredient & { asin: string } => Boolean(d.asin))
        .map((d) => ({
          asin: d.asin,
          name: d.ingredient.name,
          price: d.lookup?.price,
          chakra: d.amazon.chakraAlignment,
          category: d.amazon.categoryNode,
        })),
    [basketDerived],
  );
  const pantryAsinItems = useMemo(
    () => derived.filter((d) => Boolean(d.asin) && hasItem(d.ingredient.name)),
    [derived, hasItem],
  );
  const pricedCartItems = useMemo(
    () =>
      cartReadyItems
        .map((item) => parseAmazonPrice(item.price))
        .filter((price): price is number => price !== null),
    [cartReadyItems],
  );
  const estimatedCartTotal = pricedCartItems.reduce((sum, price) => sum + price, 0);

  const fillBasketTopMatches = useCallback(() => {
    const picks = visibleCards
      .filter((d) => Boolean(d.asin))
      .slice(0, 6)
      .map((d) => d.ingredient.name);
    if (picks.length > 0) {
      setBasketNames(new Set(picks));
    }
  }, [visibleCards]);

  const fillBasketFromPantry = useCallback(() => {
    const picks = pantryAsinItems.map((d) => d.ingredient.name);
    if (picks.length > 0) {
      setBasketNames(new Set(picks));
    }
  }, [pantryAsinItems]);

  const sendVisibleToFreshCart = useCallback(
    (cartType: "fresh" | "standard" = "fresh") => {
      preflightAndSubmitAmazonCart({
        source: "ingredients_storefront",
        cartType,
        items: cartReadyItems.map((item) => ({
          asin: item.asin,
          qty: 1,
          name: item.name,
          chakra: item.chakra,
          category: item.category,
          ...(item.price !== undefined ? { price: item.price } : {}),
        })),
        metadata: {
          visibleCount,
          filteredCount: filtered.length,
          basketSelectedCount: basketNames.size,
          estimatedCartTotal,
        },
      }).catch((error) => {
        logger.error("[ingredients] Fresh cart preflight failed:", error);
      });
    },
    [basketNames.size, cartReadyItems, estimatedCartTotal, filtered.length, visibleCount],
  );

  const secondaryFilterCount =
    (amazonCategory !== "all" ? 1 : 0) +
    (chakra !== "all" ? 1 : 0) +
    (element !== "all" ? 1 : 0) +
    (season !== "all" ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  const hasAnyActiveFilter =
    Boolean(search.trim()) ||
    category !== "all" ||
    secondaryFilterCount > 0 ||
    peakSeasonOnly ||
    inPantryOnly ||
    dietaryFilter !== "all" ||
    sortBy !== "best";

  const remainingCount = Math.max(0, filtered.length - visibleCards.length);

  return (
    <main className="min-h-screen bg-[#08080e] text-white">
      {/* Quiet texture field */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:64px_64px] opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#12101d] via-[#08080e] to-[#07110d]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-10 pb-36">
        <motion.header
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-900/30 border border-emerald-500/30 text-emerald-200 text-xs font-semibold mb-5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> NYC 10001 Amazon Fresh Intelligence
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-amber-200 to-emerald-300">
            Source by Fresh Aisle
          </h1>
          <p className="mt-3 text-base md:text-lg text-white/60 max-w-2xl leading-relaxed">
            Discover culinary ingredients ranked by live elemental and planetary transits,
            with authentic flavor profiles, cooking methods, pairings, substitutions, and Fresh routing.
          </p>

          <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatTile label="Ingredients" value={ingredients.length} accent="purple" />
            <StatTile label="Matching" value={visibleCount} accent="amber" />
            <StatTile label="Fresh Optimized" value={optimizedCount} accent="emerald" />
            <StatTile
              label="Verified ASINs"
              value={lookupStatus === "loading" ? `${verifiedCount}+` : verifiedCount}
              accent="emerald"
            />
            <StatTile
              label="Transit Element"
              value={`${ELEMENT_META[dominantTransitElement].icon} ${dominantTransitElement}`}
              accent="purple"
              loading={alchemyLoading}
            />
          </div>
        </motion.header>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="rounded-3xl border border-white/10 bg-[#0c0c14]/70 backdrop-blur-xl p-5 md:p-6 shadow-2xl shadow-purple-900/10 mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <label className="flex-1 relative">
              <span className="sr-only">Search ingredients, flavors, methods, or pairings</span>
              <input
                type="search"
                placeholder="Search ingredient, flavor (umami, smoky), method, pairing..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-11 pr-10 py-3 text-white placeholder-white/35 focus:outline-none focus:ring-2 focus:ring-purple-400/40 focus:border-purple-400/40 transition"
              />
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/45 hover:text-white transition"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </label>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="ingredients-sort" className="text-xs uppercase tracking-wider text-white/45">
                Sort
              </label>
              <select
                id="ingredients-sort"
                aria-label="Sort ingredients"
                value={sortBy}
                onChange={(e) => {
                  if (isSortOption(e.target.value)) setSortBy(e.target.value);
                }}
                className="bg-black/50 border border-white/15 rounded-xl px-3 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-400/40"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0c0c14] text-white">
                    {SORT_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick toggles */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Pill
              active={peakSeasonOnly}
              onClick={() => setPeakSeasonOnly((prev) => !prev)}
            >
              🌱 Peak Season
            </Pill>
            <Pill
              active={inPantryOnly}
              onClick={() => setInPantryOnly((prev) => !prev)}
            >
              🧺 In Pantry ({items.length})
            </Pill>
            <Pill
              active={dietaryFilter === "vegan"}
              onClick={() =>
                setDietaryFilter((prev) => (prev === "vegan" ? "all" : "vegan"))
              }
            >
              🌿 Vegan
            </Pill>
            <Pill
              active={dietaryFilter === "vegetarian"}
              onClick={() =>
                setDietaryFilter((prev) =>
                  prev === "vegetarian" ? "all" : "vegetarian",
                )
              }
            >
              🥬 Vegetarian
            </Pill>
            <Pill
              active={verifiedOnly}
              onClick={() => setVerifiedOnly((prev) => !prev)}
            >
              ✅ Cart ASIN Ready
            </Pill>
            {hasAnyActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/75 hover:border-white/30 hover:text-white transition"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </button>
            )}
          </div>

          {lookupStatus !== "idle" && (
            <div className="mt-3 text-xs text-white/45">
              {lookupStatus === "loading" && "Resolving visible ingredients against the Amazon catalog..."}
              {lookupStatus === "rate_limited" && "Amazon catalog lookup is rate-limited. Optimized Fresh links remain available."}
              {lookupStatus === "error" && "Amazon catalog lookup failed. Optimized Fresh links remain available."}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <FilterRow label="Type">
              {CATEGORY_CHOICES.map((c) => {
                const count = categoryCounts[c.id] ?? 0;
                return (
                  <Pill
                    key={c.id}
                    active={category === c.id}
                    onClick={() => setCategory(c.id)}
                  >
                    <span className="mr-1.5" aria-hidden="true">{c.icon}</span>
                    {c.label}
                    <span className="ml-1.5 text-[11px] opacity-65">({count})</span>
                  </Pill>
                );
              })}
            </FilterRow>

            <details
              open={moreFiltersOpen}
              onToggle={(e) => setMoreFiltersOpen(e.currentTarget.open)}
              className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wider text-white/65 hover:text-white transition">
                <span>
                  More filters (Fresh Aisle, Chakra, Element, Season)
                  {secondaryFilterCount > 0 ? ` · ${secondaryFilterCount} active` : ""}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    moreFiltersOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </summary>
              <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                <FilterRow label="Aisle">
                  {AMAZON_CATEGORY_CHOICES.map((c) => (
                    <Pill
                      key={c}
                      active={amazonCategory === c}
                      onClick={() => setAmazonCategory(c)}
                    >
                      {c === "all" ? "All Fresh" : c}
                    </Pill>
                  ))}
                </FilterRow>

                <FilterRow label="Chakra">
                  {CHAKRA_CHOICES.map((c) => (
                    <Pill
                      key={c}
                      active={chakra === c}
                      onClick={() => setChakra(c)}
                    >
                      {c === "all" ? "All Chakras" : c.replace("/", " / ")}
                    </Pill>
                  ))}
                </FilterRow>

                <FilterRow label="Element">
                  <Pill active={element === "all"} onClick={() => setElement("all")}>
                    ✨ All
                  </Pill>
                  {ELEMENT_KEYS.map((el) => (
                    <Pill
                      key={el}
                      active={element === el}
                      onClick={() => setElement(el)}
                    >
                      <span className="mr-1.5" aria-hidden="true">{ELEMENT_META[el].icon}</span>
                      {el}
                    </Pill>
                  ))}
                </FilterRow>

                <FilterRow label="Season">
                  {SEASON_CHOICES.map((s) => (
                    <Pill key={s} active={season === s} onClick={() => setSeason(s)}>
                      {s === "all" ? "🗓️ Any" : s.charAt(0).toUpperCase() + s.slice(1)}
                    </Pill>
                  ))}
                </FilterRow>
              </div>
            </details>
          </div>
        </motion.div>

        {/* Single accessible live announcement (never on the grid container) */}
        <p role="status" className="sr-only">
          Showing {visibleCards.length} of {filtered.length} matching ingredients, sorted by{" "}
          {SORT_LABELS[sortBy]}.
        </p>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-16 text-center">
            <div className="text-5xl mb-4" aria-hidden="true">🥄</div>
            <p className="text-lg font-semibold text-white/80">Nothing matches that combination</p>
            <p className="text-sm text-white/50 mt-1">
              Loosen a filter, switch categories, or clear your search query.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-500/25 transition"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {visibleCards.map((d, index) => (
              <IngredientCard
                key={d.ingredient.id ?? d.ingredient.name}
                data={d}
                deferRender={index >= 8}
                expanded={activeName === d.ingredient.name}
                onToggle={() =>
                  setActiveName((prev) =>
                    prev === d.ingredient.name ? null : d.ingredient.name,
                  )
                }
                inPantry={hasItem(d.ingredient.name)}
                onPantryToggle={() => pantryToggle(d.ingredient)}
                inBasket={basketNames.has(d.ingredient.name)}
                onBasketToggle={() => toggleBasket(d.ingredient.name)}
              />
            ))}
          </div>
        )}

        {remainingCount > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-500/15 px-5 py-2.5 text-sm font-semibold text-amber-100 hover:bg-amber-500/25 transition"
            >
              Load {Math.min(PAGE_STEP, remainingCount)} more ({remainingCount} remaining)
            </button>
            {remainingCount <= 72 && (
              <button
                type="button"
                onClick={() => setVisibleLimit(filtered.length)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white/75 hover:border-white/30 hover:text-white transition"
              >
                Show all {filtered.length}
              </button>
            )}
          </div>
        )}

        <div className="mt-12 text-center text-xs text-white/30">
          Amazon links use our affiliate tag — using them supports the project at no cost to you.{" "}
          <Link href="/pantry" className="text-emerald-300/70 hover:text-emerald-200 underline">
            Visit your pantry →
          </Link>
        </div>
      </div>
      <ChakraCartBar
        selectedCount={basketNames.size}
        itemCount={cartReadyItems.length}
        pricedCount={pricedCartItems.length}
        pantryAsinCount={pantryAsinItems.length}
        estimatedTotal={estimatedCartTotal}
        loading={lookupStatus === "loading"}
        onPickTop={fillBasketTopMatches}
        onUsePantry={fillBasketFromPantry}
        onClear={clearBasket}
        onCheckout={sendVisibleToFreshCart}
      />
    </main>
  );
}

function parseAmazonPrice(price?: string | number): number | null {
  if (typeof price === "number") return Number.isFinite(price) ? price : null;
  if (!price) return null;
  const match = price.replace(/,/g, "").match(/\d+(\.\d{1,2})?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function getCardAmazonState(data: DerivedIngredient): {
  brand: string;
  searchString: string;
  substituted: boolean;
  substitutedBrand?: string;
  confidence: AmazonMatchConfidence;
  productTitle?: string;
  productImageUrl?: string;
  price?: string | number;
  inStock?: boolean;
} {
  const fallbackBrand = data.amazon.alternateBrands?.[0];
  const suggestFallbackBrand = Boolean(data.lookup && !data.asin && fallbackBrand);
  const substitutedBrand =
    data.lookup?.substitutedBrand ??
    (suggestFallbackBrand ? fallbackBrand : undefined);
  const searchString =
    data.lookup?.amazonOptimizedSearchString ??
    (substitutedBrand
      ? getAmazonFreshAlternateSearchString(data.amazon, substitutedBrand)
      : data.amazon.optimizedSearchString);

  return {
    brand: substitutedBrand ?? data.lookup?.primaryBrandSelected ?? data.amazon.primaryBrand,
    searchString,
    substituted: Boolean(data.lookup?.substituted ?? suggestFallbackBrand),
    ...(substitutedBrand !== undefined ? { substitutedBrand } : {}),
    confidence:
      data.asinSource === "verified_static_asin_map"
        ? "high"
        : data.lookup?.matchConfidence ?? "low",
    ...(data.lookup?.title !== undefined ? { productTitle: data.lookup.title } : {}),
    ...(data.lookup?.imageUrl !== undefined ? { productImageUrl: data.lookup.imageUrl } : {}),
    ...(data.lookup?.price !== undefined ? { price: data.lookup.price } : {}),
    ...(data.lookup?.inStock !== undefined ? { inStock: data.lookup.inStock } : {}),
  };
}

/* ----------------------------- Subcomponents ----------------------------- */

const TAG_TONES: Record<string, string> = {
  amber: "bg-amber-500/10 text-amber-100 border-amber-400/20",
  rose: "bg-rose-500/10 text-rose-100 border-rose-400/20",
  emerald: "bg-emerald-500/10 text-emerald-100 border-emerald-400/20",
  purple: "bg-purple-500/10 text-purple-100 border-purple-400/20",
};

function Tag({
  tone,
  children,
}: {
  tone: keyof typeof TAG_TONES;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded-md border capitalize ${TAG_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

function SectionLabel({ icon, label }: { icon: string; label: string }): React.JSX.Element {
  return (
    <div className="text-[11px] uppercase tracking-wider text-white/45 mb-1.5 flex items-center gap-1.5">
      <span>{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function CulinarySection({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div>
      <SectionLabel icon={icon} label={label} />
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function FilterRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      <span className="text-xs uppercase tracking-wider text-white/40 sm:w-20 shrink-0">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`text-sm px-3 py-1.5 rounded-full border transition-all ${
        active
          ? "bg-gradient-to-r from-purple-500/30 via-amber-500/20 to-emerald-500/30 border-amber-300/40 text-white shadow-md shadow-amber-500/10"
          : "border-white/10 text-white/60 hover:text-white hover:border-white/30 bg-white/[0.02]"
      }`}
    >
      {children}
    </button>
  );
}

function StatTile({
  label,
  value,
  accent,
  loading,
}: {
  label: string;
  value: string | number;
  accent: "purple" | "amber" | "emerald";
  loading?: boolean;
}): React.JSX.Element {
  const accents: Record<string, string> = {
    purple: "from-purple-500/20 to-purple-700/10 border-purple-400/20",
    amber: "from-amber-500/20 to-orange-700/10 border-amber-400/20",
    emerald: "from-emerald-500/20 to-emerald-700/10 border-emerald-400/20",
  };
  return (
    <div
      className={`rounded-2xl border bg-gradient-to-br ${accents[accent]} backdrop-blur-sm p-4`}
    >
      <div className="text-xs uppercase tracking-wider text-white/50">{label}</div>
      <div className="mt-1 text-2xl font-bold text-white">
        {loading ? <span className="opacity-50">…</span> : value}
      </div>
    </div>
  );
}

function ChakraCartBar({
  selectedCount,
  itemCount,
  pricedCount,
  pantryAsinCount,
  estimatedTotal,
  loading,
  onPickTop,
  onUsePantry,
  onClear,
  onCheckout,
}: {
  selectedCount: number;
  itemCount: number;
  pricedCount: number;
  pantryAsinCount: number;
  estimatedTotal: number;
  loading: boolean;
  onPickTop: () => void;
  onUsePantry: () => void;
  onClear: () => void;
  onCheckout: (cartType: "fresh" | "standard") => void;
}): React.JSX.Element {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#07070c]/90 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-200">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-white">
              Chakra Shopping Basket
            </div>
            <div className="text-xs text-white/55">
              {selectedCount === 0
                ? "Select cards with + Basket or pick a quick starter below"
                : `${selectedCount} selected · ${itemCount} ASIN ready${
                    pricedCount > 0 ? ` · ${pricedCount} priced` : ""
                  }`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedCount === 0 ? (
            <>
              <button
                type="button"
                onClick={onPickTop}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 transition"
              >
                Pick Top 6 Matches
              </button>
              {pantryAsinCount > 0 && (
                <button
                  type="button"
                  onClick={onUsePantry}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25 transition"
                >
                  Use Pantry ({pantryAsinCount})
                </button>
              )}
            </>
          ) : (
            <>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-right">
                <div className="text-[10px] uppercase tracking-wider text-white/35">
                  Estimated Total
                </div>
                <div className="text-sm font-bold text-emerald-100">
                  {pricedCount > 0 ? formatCurrency(estimatedTotal) : "Pending"}
                </div>
              </div>
              <button
                type="button"
                onClick={onClear}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/75 hover:text-white transition"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={itemCount === 0}
                onClick={() => onCheckout("fresh")}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                Send to Fresh
              </button>
              <button
                type="button"
                disabled={itemCount === 0}
                onClick={() => onCheckout("standard")}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-bold text-black shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                Send to Amazon
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfidenceBadge({
  confidence,
  pending,
}: {
  confidence: AmazonMatchConfidence;
  pending: boolean;
}): React.JSX.Element {
  if (pending) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/50">
        <Loader2 className="h-3 w-3 animate-spin" />
        Resolving
      </span>
    );
  }

  const label =
    confidence === "high"
      ? "High Match"
      : confidence === "medium"
        ? "Medium Match"
        : "Fresh Search";
  const tone =
    confidence === "high"
      ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
      : confidence === "medium"
        ? "border-cyan-400/30 bg-cyan-500/15 text-cyan-100"
        : "border-amber-400/25 bg-amber-500/10 text-amber-100";
  const Icon =
    confidence === "high"
      ? ShieldCheck
      : confidence === "medium"
        ? PackageCheck
        : ExternalLink;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${tone}`}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}

function IngredientCard({
  data,
  deferRender,
  expanded,
  onToggle,
  inPantry,
  onPantryToggle,
  inBasket,
  onBasketToggle,
}: {
  data: DerivedIngredient;
  deferRender: boolean;
  expanded: boolean;
  onToggle: () => void;
  inPantry: boolean;
  onPantryToggle: () => void;
  inBasket: boolean;
  onBasketToggle: () => void;
}): React.JSX.Element {
  const {
    ingredient,
    displayName,
    dossierHref,
    culinary,
    dominant,
    asin,
    asinSource,
    amazon,
    score,
    isPeakInSeason,
    seasonalEval,
    seasons,
    rationale,
  } = data;
  const meta = ELEMENT_META[dominant];
  const cardAmazon = getCardAmazonState(data);
  const cardPrice = parseAmazonPrice(cardAmazon.price);
  const [imgFailed, setImgFailed] = useState(false);
  const detailsPanelId = useId();
  const ingredientImageUrl = getAssetUrl(
    typeof (ingredient as { image_url?: unknown }).image_url === "string"
      ? (ingredient as { image_url: string }).image_url
      : typeof (ingredient as { imageUrl?: unknown }).imageUrl === "string"
        ? (ingredient as { imageUrl: string }).imageUrl
        : undefined
  );
  const displayImageUrl = ingredientImageUrl ?? cardAmazon.productImageUrl;
  const normalized = normalizeForDisplay(
    ingredient.elementalProperties,
  );
  const cardStyle: React.CSSProperties | undefined = deferRender
    ? {
        contentVisibility: "auto",
        containIntrinsicSize: "auto none auto 540px",
      }
    : undefined;

  return (
    <article
      style={cardStyle}
      className="group relative rounded-2xl border border-white/10 bg-[#0c0c14]/75 backdrop-blur-xl overflow-hidden hover:border-white/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-900/20"
    >
      <div className={`absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b ${meta.gradient} opacity-60`} />

      <div className="relative aspect-[4/3] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.10),rgba(255,255,255,0.02)_48%,rgba(0,0,0,0.22))]">
        {displayImageUrl && !imgFailed ? (
          <Image
            src={displayImageUrl}
            alt={cardAmazon.productTitle ?? displayName}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
            onError={() => setImgFailed(true)}
            className={`transition-transform duration-500 group-hover:scale-105 ${
              ingredientImageUrl ? "object-cover" : "object-contain p-5"
            }`}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <div
              className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.gradient} text-white/90 shadow-lg shadow-black/20`}
            >
              <ImageIcon className="h-9 w-9" aria-hidden="true" />
            </div>
          </div>
        )}
        {data.lookupPending && (
          <div className="absolute inset-0 bg-white/[0.03]">
            <div className="absolute inset-x-6 bottom-6 h-3 rounded bg-white/[0.08] animate-pulse" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <ConfidenceBadge
            confidence={cardAmazon.confidence}
            pending={data.lookupPending}
          />
          {cardAmazon.substituted && (
            <span className="inline-flex items-center gap-1 rounded-full border border-purple-300/25 bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-100">
              <Shuffle className="h-3 w-3" aria-hidden="true" />
              Substituted
            </span>
          )}
        </div>
        <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
          {Math.round(score * 100)}% match
        </span>
      </div>

      <div className="p-4">
        <div className="min-h-[9rem]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-white line-clamp-1">
                <Link
                  href={dossierHref}
                  className="hover:text-amber-200 transition-colors"
                >
                  {displayName}
                </Link>
              </h3>
              <div className="mt-0.5 text-[11px] text-amber-200/80 line-clamp-1">
                {rationale}
              </div>
              <div className="mt-0.5 text-[11px] text-white/40 line-clamp-1">
                {amazon.categoryNode}
                <span className="mx-1 text-white/25">/</span>
                {cardAmazon.brand}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/15 bg-emerald-500/10 px-2 py-1 text-sm font-bold text-emerald-100">
                <BadgeDollarSign className="h-3.5 w-3.5" aria-hidden="true" />
                {cardPrice !== null
                  ? formatCurrency(cardPrice)
                  : data.lookupPending
                    ? "..."
                    : "Fresh"}
              </div>
            </div>
          </div>

          <p className="mt-2 min-h-10 text-sm leading-snug text-white/68 line-clamp-2">
            {cardAmazon.productTitle ?? culinary.flavorNotes ?? cardAmazon.searchString}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {asin && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Cart ASIN
              </span>
            )}
            {cardAmazon.inStock === false && (
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Offer unavailable
              </span>
            )}
            {isPeakInSeason ? (
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                Peak Season
              </span>
            ) : !seasonalEval.isYearRound && seasons.length > 0 ? (
              seasons.slice(0, 2).map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] capitalize text-white/45"
                >
                  {s}
                </span>
              ))
            ) : null}
          </div>
        </div>

        {culinary.flavorTags.length > 0 && (
          <div className="mt-3 flex min-h-6 flex-wrap gap-1.5">
            {culinary.flavorTags.slice(0, 5).map((t, i) => (
              <span
                key={i}
                className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-100 border border-amber-400/20 capitalize"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {(culinary.cookingMethods.length > 0 || culinary.pairings.length > 0) && (
          <div className="mt-2.5 space-y-1 text-[11px] text-white/60">
            {culinary.cookingMethods.length > 0 && (
              <div className="truncate">
                <span className="text-white/35">Cook: </span>
                {culinary.cookingMethods.slice(0, 3).join(" · ")}
              </div>
            )}
            {culinary.pairings.length > 0 && (
              <div className="truncate">
                <span className="text-white/35">Pairs: </span>
                {culinary.pairings.slice(0, 4).join(", ")}
              </div>
            )}
          </div>
        )}

        <div className="mt-3 rounded-lg border border-white/5 bg-black/20 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-white/35">
              Amazon Fresh Query
            </span>
            <span className="text-[10px] text-purple-200/70">
              {amazon.chakraAlignment}
            </span>
          </div>
          <div className="mt-1 min-h-4 text-xs text-white/70 line-clamp-1">
            {cardAmazon.searchString}
          </div>
          {cardAmazon.substitutedBrand && (
            <div className="mt-1 text-[10px] text-purple-200/70">
              Showing alternate brand: {cardAmazon.substitutedBrand}
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
          <button
            type="button"
            onClick={onPantryToggle}
            className={`min-h-10 rounded-xl border px-2.5 text-xs font-bold transition-all inline-flex items-center justify-center gap-1 ${
              inPantry
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-red-500/10 hover:text-red-300 hover:border-red-400/30"
                : "bg-white/5 text-white/55 border-white/10 hover:bg-emerald-500/15 hover:text-emerald-300 hover:border-emerald-400/30"
            }`}
            title={inPantry ? "Remove from pantry" : "Add to pantry"}
          >
            {inPantry ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {inPantry ? "Pantry" : "Pantry"}
          </button>
          <button
            type="button"
            aria-pressed={inBasket}
            onClick={onBasketToggle}
            className={`min-h-10 rounded-xl border px-2.5 text-xs font-bold transition-all inline-flex items-center justify-center gap-1 ${
              inBasket
                ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                : "bg-white/[0.04] text-white/65 border-white/10 hover:border-amber-300/35 hover:text-amber-100"
            }`}
            title={inBasket ? "Remove from Chakra Basket" : "Add to Chakra Basket"}
          >
            <ShoppingBasket className="h-3.5 w-3.5" aria-hidden="true" />
            {inBasket ? "Added" : "Basket"}
          </button>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsPanelId}
            onClick={onToggle}
            className="min-h-10 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/65 transition hover:border-white/25 hover:text-white"
          >
            Details
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <a
            href={getAmazonLink(cardAmazon.searchString, asin, {
              searchIndex: "amazonfresh",
            })}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all ${
              asin
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/10"
                : "bg-white/5 text-white/80 border border-white/10 hover:bg-white/10"
            }`}
          >
            {asin ? <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" /> : <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
            Fresh {asin ? "Cart" : "Find"}
          </a>
          <a
            href={getAmazonLink(cardAmazon.searchString, asin)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all ${
              asin
                ? "bg-amber-500 hover:bg-amber-600 text-black shadow-md shadow-amber-500/10"
                : "bg-white/5 text-white/80 border border-white/10 hover:bg-white/10"
            }`}
          >
            {asin ? <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" /> : <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
            Amazon {asin ? "Cart" : "Find"}
          </a>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={detailsPanelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="p-4 space-y-4">
              <Link
                href={dossierHref}
                className="flex items-center justify-between rounded-xl border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/20 transition"
              >
                <span>Open full dossier &amp; recipes</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              {culinary.cookingMethods.length > 0 && (
                <CulinarySection icon="Method" label="Cooking Methods">
                  {culinary.cookingMethods.slice(0, 6).map((method, i) => (
                    <Tag key={i} tone="purple">
                      {method}
                    </Tag>
                  ))}
                </CulinarySection>
              )}

              {culinary.commonUses.length > 0 && (
                <CulinarySection icon="Use" label="Common Uses">
                  {culinary.commonUses.slice(0, 8).map((u, i) => (
                    <Tag key={i} tone="amber">
                      {u}
                    </Tag>
                  ))}
                </CulinarySection>
              )}

              {culinary.cuisines.length > 0 && (
                <CulinarySection icon="Cuisine" label="Cuisine Affinity">
                  {culinary.cuisines.slice(0, 6).map((c, i) => (
                    <Tag key={i} tone="rose">
                      {c}
                    </Tag>
                  ))}
                </CulinarySection>
              )}

              {culinary.pairings.length > 0 && (
                <CulinarySection icon="Pairs" label="Pairs With">
                  {culinary.pairings.slice(0, 8).map((p, i) => (
                    <Tag key={i} tone="emerald">
                      {p}
                    </Tag>
                  ))}
                </CulinarySection>
              )}

              {culinary.substitutions.length > 0 && (
                <CulinarySection icon="Swap" label="Substitutes">
                  {culinary.substitutions.slice(0, 6).map((sub, i) => (
                    <Tag key={i} tone="amber">
                      {sub}
                    </Tag>
                  ))}
                </CulinarySection>
              )}

              {culinary.storageSummary && (
                <div>
                  <SectionLabel icon="Keep" label="Storage" />
                  <p className="text-[12px] text-white/65 leading-snug">
                    {culinary.storageSummary}
                  </p>
                </div>
              )}

              {culinary.prepTips.length > 0 && (
                <div>
                  <SectionLabel icon="Prep" label="Preparation" />
                  <ul className="space-y-1">
                    {culinary.prepTips.slice(0, 4).map((tip, i) => (
                      <li
                        key={i}
                        className="text-[12px] text-white/65 leading-snug flex gap-2"
                      >
                        <span className="text-white/30 shrink-0">-</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-lg bg-emerald-500/[0.04] border border-emerald-400/10 px-3 py-3">
                <SectionLabel icon="Fresh" label="Fulfillment Mapping" />
                <dl className="grid grid-cols-1 gap-2 text-[12px]">
                  <div>
                    <dt className="text-white/35">Category node</dt>
                    <dd className="text-white/70">{amazon.categoryNode}</dd>
                  </div>
                  <div>
                    <dt className="text-white/35">Selected brand</dt>
                    <dd className="text-white/70">{cardAmazon.brand}</dd>
                  </div>
                  <div>
                    <dt className="text-white/35">Fulfillment signal</dt>
                    <dd className="text-white/70">{amazon.fulfillmentSignal}</dd>
                  </div>
                  {asinSource && (
                    <div>
                      <dt className="text-white/35">Catalog source</dt>
                      <dd className="text-white/70">{asinSource.replace(/_/g, " ")}</dd>
                    </div>
                  )}
                </dl>
                <p className="mt-2 text-[11px] leading-snug text-white/45">
                  {amazon.rationale}
                </p>
              </div>

              <details className="group/detail rounded-lg bg-white/[0.02] border border-white/5 px-3 py-2">
                <summary className="cursor-pointer text-[10px] uppercase tracking-wider text-white/35 hover:text-white/60 transition flex items-center justify-between">
                  <span>Alchemical Signature</span>
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/detail:rotate-180" />
                </summary>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {(Object.entries(normalized) as Array<[ElementKey, number]>)
                    .sort((a, b) => b[1] - a[1])
                    .map(([el, val]) => (
                      <div key={el} className="text-center">
                        <div className="text-xs">{ELEMENT_META[el].icon}</div>
                        <div className="text-[10px] text-white/40">
                          {(val * 100).toFixed(0)}%
                        </div>
                      </div>
                    ))}
                </div>
              </details>

              <AsinFeedback ingredientName={ingredient.name} hasAsin={Boolean(asin)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

function AsinFeedback({
  ingredientName,
  hasAsin,
}: {
  ingredientName: string;
  hasAsin: boolean;
}): React.JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [asin, setAsin] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "err">("idle");
  const [message, setMessage] = useState<string | null>(null);

  if (hasAsin && !open) {
    return null;
  }

  async function submit(): Promise<void> {
    setStatus("saving");
    setMessage(null);
    try {
      const res = await fetch("/api/amazon/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredientName, asin: asin.trim().toUpperCase() }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      setStatus("ok");
      setMessage("Thanks — ASIN submitted for review.");
      setAsin("");
    } catch (err) {
      setStatus("err");
      setMessage(err instanceof Error ? err.message : "Could not submit.");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-[11px] text-purple-300/80 hover:text-purple-200 underline"
      >
        Suggest an ASIN for this ingredient
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-purple-400/20 bg-purple-500/5 p-3 space-y-2">
      <div className="text-[11px] text-purple-200/80">
        Found a good Amazon match? Paste the 10-character ASIN.
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={asin}
          onChange={(e) => setAsin(e.target.value)}
          placeholder="B0XXXXXXXX"
          maxLength={10}
          className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-purple-400/40"
        />
        <button
          onClick={() => { submit().catch(() => {}); }}
          disabled={status === "saving" || asin.trim().length !== 10}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-purple-500/30 border border-purple-400/40 text-white hover:bg-purple-500/40 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {status === "saving" ? "…" : "Submit"}
        </button>
      </div>
      {message && (
        <div
          className={`text-[11px] ${
            status === "ok" ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {message}
        </div>
      )}
    </div>
  );
}
