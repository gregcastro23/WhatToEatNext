"use client";

import { useCallback, useEffect, useMemo, useReducer, useState, type JSX } from "react";
import {
  createInitialPanState,
  evaluatePanSimulation,
  reducePanState,
  type InitialSimulatorQuery,
  type PanAction,
  type PanSimulationEvaluation,
  type PanSimulationState,
  type SimulatorCorpus,
} from "@/lib/cooking/simulator";
import { DishForksPanel } from "./DishForksPanel";
import { PanTelemetryPanel } from "./PanTelemetryPanel";
import { PanWorkspace } from "./PanWorkspace";
import { TechniqueBar } from "./TechniqueBar";

interface SimulatorExperimentContext {
  readonly expId?: string;
  readonly expTitle?: string;
  readonly tempC?: string;
  readonly pressureKpa?: string;
}

interface CookingSimulatorAppProps {
  readonly corpus: SimulatorCorpus;
  readonly initialQuery?: InitialSimulatorQuery;
  readonly experimentContext?: SimulatorExperimentContext;
}

function buildQueryString(state: PanSimulationState): string {
  const params = new URLSearchParams();
  if (state.primaryMethodId) params.set("method", state.primaryMethodId);
  if (state.secondaryMethodIds.length > 0) params.set("secondary", state.secondaryMethodIds.join(","));
  if (state.activeIngredients.length > 0) params.set("ingredients", state.activeIngredients.map((i) => i.ingredientId).join(","));
  if (state.excludedIngredientIds.length > 0) params.set("exclude", state.excludedIngredientIds.join(","));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function SimulatorHeader({ totalRecipes }: { readonly totalRecipes: number }): JSX.Element {
  return (
    <header className="space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/80">
        Kitchen Lab · Guided Pan Simulator
      </p>
      <h2 className="text-2xl font-semibold tracking-tight text-white">Cook With What You Have</h2>
      <p className="max-w-3xl text-sm text-white/60">
        Heat the vessel first, build layer by layer, remove or exclude anything you lack, and watch {totalRecipes.toLocaleString()} canonical recipes converge into actionable dish forks in real time.
      </p>
    </header>
  );
}

function ActivePanGrid({
  corpus,
  state,
  evaluation,
  dispatch,
}: {
  readonly corpus: SimulatorCorpus;
  readonly state: PanSimulationState;
  readonly evaluation: PanSimulationEvaluation;
  readonly dispatch: (action: PanAction) => void;
}): JSX.Element {
  return (
    <>
      <div className="sim-grid">
        <PanWorkspace corpus={corpus} state={state} evaluation={evaluation} dispatch={dispatch} />
        <DishForksPanel totalRecipes={corpus.totalRecipes} forks={evaluation.forks} closestRecipes={evaluation.closestRecipes} dispatch={dispatch} />
      </div>
      <PanTelemetryPanel telemetry={evaluation.telemetry} />
    </>
  );
}

function ExperimentSeedBanner({
  context,
  onDismiss,
}: {
  readonly context: SimulatorExperimentContext;
  readonly onDismiss: () => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
      <span>
        <strong>Seeded from Vessel Experiment</strong>
        {context.expId ? ` (${context.expId})` : ""}
        {context.expTitle ? ` · ${context.expTitle}` : ""}
        {context.tempC ? ` · ${context.tempC}°C` : ""}
        {context.pressureKpa ? ` · ${context.pressureKpa} kPa` : ""}
      </span>
      <button type="button" onClick={onDismiss} className="rounded border border-amber-300/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-100 hover:bg-amber-400/20">
        Dismiss
      </button>
    </div>
  );
}

export function CookingSimulatorApp({ corpus, initialQuery, experimentContext }: CookingSimulatorAppProps): JSX.Element {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [state, dispatch] = useReducer(
    (prev: PanSimulationState, action: PanAction): PanSimulationState => reducePanState(corpus, prev, action),
    initialQuery,
    (q) => createInitialPanState(corpus, q),
  );
  const evaluation = useMemo(() => evaluatePanSimulation(corpus, state), [corpus, state]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${buildQueryString(state)}`);
    } catch {
      // Ignore restricted history contexts
    }
  }, [state]);

  const handlePreset = useCallback((methodId: string, ingredientIds: readonly string[]): void => {
    dispatch({ type: "RESET_PAN", keepMethod: false });
    dispatch({ type: "SET_PRIMARY_METHOD", methodId });
    dispatch({ type: "APPLY_FORK", ingredientIds });
  }, []);

  return (
    <div className="sim-shell space-y-5">
      <SimulatorHeader totalRecipes={corpus.totalRecipes} />
      {experimentContext && !bannerDismissed ? (
        <ExperimentSeedBanner context={experimentContext} onDismiss={(): void => setBannerDismissed(true)} />
      ) : null}
      <TechniqueBar corpus={corpus} state={state} dispatch={dispatch} onPreset={handlePreset} />
      <div role="status" aria-live="polite" className="sr-only">
        {state.activeIngredients.length} ingredients in pan. Top fork: {evaluation.forks[0]?.name ?? "none"}.
      </div>
      {state.primaryMethodId ? <ActivePanGrid corpus={corpus} state={state} evaluation={evaluation} dispatch={dispatch} /> : null}
    </div>
  );
}
