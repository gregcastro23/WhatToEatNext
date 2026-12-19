/**
 * Pure pan simulation reducer, ingredient alias resolver, and quick-start presets.
 *
 * @file src/lib/cooking/simulator/reducer.ts
 */

import { resolveSimulatorMethodId } from "./methods";
import type {
  InitialSimulatorQuery,
  PanAction,
  PanSimulationState,
  SimulatedIngredient,
  SimulatorCorpus,
  SimulatorIngredientSpec,
} from "./types";

export interface SimulatorPreset {
  readonly id: string;
  readonly label: string;
  readonly cue: string;
  readonly methodId: string;
  readonly ingredients: readonly string[];
}

export const SIMULATOR_PRESETS: readonly SimulatorPreset[] = [
  {
    id: "italian-garlic-pan",
    label: "Italian Garlic Pan",
    cue: "Sauté · Olive Oil · Garlic",
    methodId: "saute",
    ingredients: ["olive_oil", "garlic"],
  },
  {
    id: "wok-chicken-base",
    label: "Wok Chicken Base",
    cue: "Stir-Fry · Peanut Oil · Garlic · Ginger · Chicken",
    methodId: "stir_frying",
    ingredients: ["peanut_oil", "garlic", "ginger", "chicken"],
  },
  {
    id: "bistro-butter-pan",
    label: "Bistro Butter Pan",
    cue: "Pan-Sear · Butter · Olive Oil · Shallot",
    methodId: "pan_sear",
    ingredients: ["unsalted_butter", "olive_oil", "shallot"],
  },
  {
    id: "simmering-soup-pot",
    label: "Simmering Soup Pot",
    cue: "Simmer · Olive Oil · Yellow Onion · Garlic",
    methodId: "simmering",
    ingredients: ["olive_oil", "yellow_onion", "garlic"],
  },
];

const INGREDIENT_ALIASES: Readonly<Record<string, string>> = {
  shallots: "shallot",
  scallions: "scallion",
  green_onion: "scallion",
  green_onions: "scallion",
  spring_onion: "scallion",
  spring_onions: "scallion",
  toasted_sesame_oil: "sesame_oil",
  neutral_oil: "vegetable_oil",
  cooking_oil: "vegetable_oil",
  butter: "unsalted_butter",
  chicken_breast: "chicken",
  chicken_breasts: "chicken",
  chicken_thigh: "chicken",
  chicken_thighs: "chicken",
  white_onion: "onion",
  lemon_juice: "lemon",
  lime_juice: "lime",
  white_wine: "dry_white_wine",
};

function normalizeLookup(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

function singularizeToken(token: string): string {
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) return token.slice(0, -1);
  return token;
}

export function resolveSimulatorIngredientId(
  corpus: SimulatorCorpus,
  rawInput: string | null | undefined,
): string | null {
  if (!rawInput) return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const norm = normalizeLookup(trimmed);
  const byId = new Map(corpus.ingredients.map((item) => [item.id, item]));

  if (byId.has(trimmed)) return trimmed;
  if (byId.has(norm)) return norm;

  const bySlug = corpus.ingredients.find((item) => item.slug === lower);
  if (bySlug) return bySlug.id;

  const byName = corpus.ingredients.find((item) => item.name.toLowerCase() === lower);
  if (byName) return byName.id;

  const aliased = INGREDIENT_ALIASES[norm];
  if (aliased && byId.has(aliased)) return aliased;

  const singular = singularizeToken(norm);
  if (byId.has(singular)) return singular;

  const aliasedSingular = INGREDIENT_ALIASES[singular];
  if (aliasedSingular && byId.has(aliasedSingular)) return aliasedSingular;

  return null;
}

function nextAddedOrder(active: readonly SimulatedIngredient[]): number {
  let max = 0;
  for (const item of active) {
    if (item.addedOrder > max) max = item.addedOrder;
  }
  return max + 1;
}

function addIngredientToState(
  state: PanSimulationState,
  spec: SimulatorIngredientSpec,
  grams?: number,
): PanSimulationState {
  if (state.activeIngredients.some((item) => item.ingredientId === spec.id)) {
    return state;
  }
  const entry: SimulatedIngredient = {
    ingredientId: spec.id,
    role: spec.role,
    grams: grams !== undefined && Number.isFinite(grams) && grams > 0 ? grams : spec.defaultGrams,
    addedOrder: nextAddedOrder(state.activeIngredients),
  };
  return {
    ...state,
    activeIngredients: [...state.activeIngredients, entry],
    excludedIngredientIds: state.excludedIngredientIds.filter((id) => id !== spec.id),
    fatSkipped: spec.role === "fat" ? false : state.fatSkipped,
  };
}

function applyForkToState(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
  ingredientIds: readonly string[],
  secondaryMethodId?: string,
): PanSimulationState {
  let next = state;
  const byId = new Map(corpus.ingredients.map((item) => [item.id, item]));
  for (const rawId of ingredientIds) {
    const id = resolveSimulatorIngredientId(corpus, rawId);
    const spec = id ? byId.get(id) : undefined;
    if (spec) next = addIngredientToState(next, spec);
  }
  if (secondaryMethodId) {
    const resolved = resolveSimulatorMethodId(secondaryMethodId, corpus.methods);
    if (resolved && resolved !== next.primaryMethodId && !next.secondaryMethodIds.includes(resolved)) {
      next = { ...next, secondaryMethodIds: [...next.secondaryMethodIds, resolved] };
    }
  }
  return next;
}

export function createEmptyPanState(): PanSimulationState {
  return {
    primaryMethodId: null,
    secondaryMethodIds: [],
    activeIngredients: [],
    excludedIngredientIds: [],
    fatSkipped: false,
  };
}

export function createInitialPanState(
  corpus: SimulatorCorpus,
  query?: InitialSimulatorQuery,
): PanSimulationState {
  let state = createEmptyPanState();
  if (!query) return state;

  const primary = resolveSimulatorMethodId(query.method, corpus.methods);
  if (primary) state = { ...state, primaryMethodId: primary };

  const secondaryIds: string[] = [];
  for (const rawSec of query.secondary ?? []) {
    const resolved = resolveSimulatorMethodId(rawSec, corpus.methods);
    if (resolved && resolved !== state.primaryMethodId && !secondaryIds.includes(resolved)) {
      secondaryIds.push(resolved);
    }
  }
  if (secondaryIds.length > 0) state = { ...state, secondaryMethodIds: secondaryIds };

  const byId = new Map(corpus.ingredients.map((item) => [item.id, item]));
  for (const rawIng of query.ingredients ?? []) {
    const resolved = resolveSimulatorIngredientId(corpus, rawIng);
    const spec = resolved ? byId.get(resolved) : undefined;
    if (spec) state = addIngredientToState(state, spec);
  }

  for (const rawExcl of query.exclude ?? []) {
    const resolved = resolveSimulatorIngredientId(corpus, rawExcl);
    if (resolved && !state.excludedIngredientIds.includes(resolved)) {
      state = {
        ...state,
        activeIngredients: state.activeIngredients.filter((item) => item.ingredientId !== resolved),
        excludedIngredientIds: [...state.excludedIngredientIds, resolved],
      };
    }
  }

  return state;
}

function handleMethodAction(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
  action: Extract<PanAction, { type: "SET_PRIMARY_METHOD" | "TOGGLE_SECONDARY_METHOD" | "REMOVE_SECONDARY_METHOD" }>,
): PanSimulationState {
  const resolved = resolveSimulatorMethodId(action.methodId, corpus.methods);
  if (!resolved) return state;
  if (action.type === "SET_PRIMARY_METHOD") {
    return {
      ...state,
      primaryMethodId: resolved,
      secondaryMethodIds: state.secondaryMethodIds.filter((id) => id !== resolved),
    };
  }
  if (action.type === "REMOVE_SECONDARY_METHOD") {
    return {
      ...state,
      secondaryMethodIds: state.secondaryMethodIds.filter((id) => id !== resolved),
    };
  }
  if (resolved === state.primaryMethodId) return state;
  const exists = state.secondaryMethodIds.includes(resolved);
  return {
    ...state,
    secondaryMethodIds: exists
      ? state.secondaryMethodIds.filter((id) => id !== resolved)
      : [...state.secondaryMethodIds, resolved],
  };
}

export function reducePanState(
  corpus: SimulatorCorpus,
  state: PanSimulationState,
  action: PanAction,
): PanSimulationState {
  switch (action.type) {
    case "SET_PRIMARY_METHOD":
    case "TOGGLE_SECONDARY_METHOD":
    case "REMOVE_SECONDARY_METHOD":
      return handleMethodAction(corpus, state, action);
    case "ADD_INGREDIENT": {
      const id = resolveSimulatorIngredientId(corpus, action.ingredientId);
      const spec = id ? corpus.ingredients.find((item) => item.id === id) : undefined;
      return spec ? addIngredientToState(state, spec, action.grams) : state;
    }
    case "REMOVE_INGREDIENT":
      return {
        ...state,
        activeIngredients: state.activeIngredients.filter((item) => item.ingredientId !== action.ingredientId),
      };
    case "EXCLUDE_INGREDIENT": {
      const id = resolveSimulatorIngredientId(corpus, action.ingredientId) ?? action.ingredientId;
      const already = state.excludedIngredientIds.includes(id);
      return {
        ...state,
        activeIngredients: state.activeIngredients.filter((item) => item.ingredientId !== id),
        excludedIngredientIds: already ? state.excludedIngredientIds : [...state.excludedIngredientIds, id],
      };
    }
    case "UNEXCLUDE_INGREDIENT":
      return {
        ...state,
        excludedIngredientIds: state.excludedIngredientIds.filter((id) => id !== action.ingredientId),
      };
    case "SKIP_FAT_STAGE":
      return { ...state, fatSkipped: action.skipped ?? true };
    case "APPLY_FORK":
      return applyForkToState(corpus, state, action.ingredientIds, action.secondaryMethodId);
    case "RESET_PAN":
      return action.keepMethod
        ? { ...createEmptyPanState(), primaryMethodId: state.primaryMethodId }
        : createEmptyPanState();
  }
}
