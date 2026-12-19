"use client";

import Link from "next/link";
import { useState, type JSX } from "react";
import {
  QUICK_SECONDARY_IDS,
  SIMULATOR_PRESETS,
  type PanAction,
  type PanSimulationState,
  type SimulatorCorpus,
  type SimulatorMethodSpec,
} from "@/lib/cooking/simulator";
import { simulatorToBuilderHref } from "@/lib/recipe-builder/prefillLink";

interface TechniqueBarProps {
  readonly corpus: SimulatorCorpus;
  readonly state: PanSimulationState;
  readonly dispatch: (action: PanAction) => void;
  readonly onPreset: (methodId: string, ingredientIds: readonly string[]) => void;
}

function MethodPickerGrid({ methods, activeId, onPick }: { readonly methods: readonly SimulatorMethodSpec[]; readonly activeId: string | null; readonly onPick: (id: string) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4" role="group" aria-label="Cooking methods">
      {methods.map((m) => (
        <button key={m.id} type="button" aria-pressed={activeId === m.id} onClick={() => onPick(m.id)} className="sim-method-card">
          <span className="flex w-full items-baseline justify-between gap-2"><span className="text-sm font-semibold text-white">{m.label}</span><span className="font-mono text-[10px] text-amber-200/80">{m.mediumC} °C</span></span>
          <span className="text-xs leading-snug text-white/55">{m.shortCue}</span>
        </button>
      ))}
    </div>
  );
}

function StarterPicker({ featured, dispatch, onPreset }: { readonly featured: readonly SimulatorMethodSpec[]; readonly dispatch: (action: PanAction) => void; readonly onPreset: (methodId: string, ingredientIds: readonly string[]) => void }): JSX.Element {
  return (
    <section className="sim-card space-y-5">
      <div>
        <span className="sim-stage-pill">Step 1 · Heat the vessel</span>
        <h2 className="mt-2 text-xl font-semibold text-white">Pick how you want to cook</h2>
        <p className="mt-1 text-sm text-white/60">Start with a cooking method and we will guide you from fat and aromatics into real dishes — you can swap methods or add finishing techniques anytime without losing your pan.</p>
      </div>
      <MethodPickerGrid methods={featured} activeId={null} onPick={(methodId) => dispatch({ type: "SET_PRIMARY_METHOD", methodId })} />
      <div className="border-t border-white/10 pt-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">Or jump in with a starter pan</p>
        <div className="flex flex-wrap gap-2">
          {SIMULATOR_PRESETS.map((preset) => (
            <button key={preset.id} type="button" onClick={() => onPreset(preset.methodId, preset.ingredients)} className="sim-btn">
              <span className="font-semibold text-amber-200">{preset.label}</span>
              <span className="hidden text-white/50 sm:inline">· {preset.cue}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function SecondaryChips({ corpus, state, dispatch }: { readonly corpus: SimulatorCorpus; readonly state: PanSimulationState; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  const candidates = QUICK_SECONDARY_IDS.filter((id) => id !== state.primaryMethodId && !state.secondaryMethodIds.includes(id));
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Secondary techniques">
      <span className="mr-1 text-[11px] uppercase tracking-wider text-white/40">Chain:</span>
      {state.secondaryMethodIds.map((id) => {
        const spec = corpus.methods.find((m) => m.id === id);
        return spec ? <button key={id} type="button" aria-label={`Remove secondary technique ${spec.label}`} onClick={() => dispatch({ type: "REMOVE_SECONDARY_METHOD", methodId: id })} className="sim-btn sim-btn-primary"><span>{spec.label}</span><span aria-hidden="true">−</span></button> : null;
      })}
      {candidates.map((id) => {
        const spec = corpus.methods.find((m) => m.id === id);
        return spec ? <button key={id} type="button" onClick={() => dispatch({ type: "TOGGLE_SECONDARY_METHOD", methodId: id })} className="sim-btn"><span aria-hidden="true">+</span><span>{spec.label}</span></button> : null;
      })}
    </div>
  );
}

function computeBuilderHref(corpus: SimulatorCorpus, state: PanSimulationState): string {
  const ingById = new Map(corpus.ingredients.map((i) => [i.id, i]));
  const primary = corpus.methods.find((m) => m.id === state.primaryMethodId);
  const ings = state.activeIngredients.map((item) => ingById.get(item.ingredientId)?.name).filter((n): n is string => Boolean(n));
  const methods = [primary, ...state.secondaryMethodIds.map((id) => corpus.methods.find((m) => m.id === id))]
    .map((m) => m?.builderMethodLabel)
    .filter((l): l is string => Boolean(l));
  return simulatorToBuilderHref(ings, [...new Set(methods)]);
}

function ActiveBarHeader({
  primaryLabel,
  mediumC,
  swapOpen,
  builderHref,
  onToggleSwap,
  onReset,
}: {
  readonly primaryLabel: string;
  readonly mediumC: number | null;
  readonly swapOpen: boolean;
  readonly builderHref: string;
  readonly onToggleSwap: () => void;
  readonly onReset: () => void;
}): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="sim-stage-pill">Primary method</span>
        <span className="text-base font-semibold text-white">{primaryLabel}</span>
        {mediumC !== null ? <span className="font-mono text-xs text-amber-200/80">{mediumC} °C</span> : null}
        <button type="button" aria-expanded={swapOpen} onClick={onToggleSwap} className="sim-btn">{swapOpen ? "Close method picker" : "Swap Primary Method"}</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onReset} className="sim-btn">Reset Pan</button>
        <Link href={builderHref} prefetch={false} className="sim-btn sim-btn-primary sim-link">Open in Recipe Builder →</Link>
      </div>
    </div>
  );
}

export function TechniqueBar({ corpus, state, dispatch, onPreset }: TechniqueBarProps): JSX.Element {
  const [swapOpen, setSwapOpen] = useState(false);
  const featured = corpus.methods.filter((m) => m.isFeaturedStarter);
  if (!state.primaryMethodId) return <StarterPicker featured={featured} dispatch={dispatch} onPreset={onPreset} />;
  const primary = corpus.methods.find((m) => m.id === state.primaryMethodId) ?? null;
  const builderHref = computeBuilderHref(corpus, state);
  return (
    <section className="sim-card space-y-3" aria-label="Active cooking technique">
      <ActiveBarHeader
        primaryLabel={primary?.label ?? state.primaryMethodId}
        mediumC={primary?.mediumC ?? null}
        swapOpen={swapOpen}
        builderHref={builderHref}
        onToggleSwap={() => setSwapOpen((prev) => !prev)}
        onReset={() => dispatch({ type: "RESET_PAN", keepMethod: false })}
      />
      <SecondaryChips corpus={corpus} state={state} dispatch={dispatch} />
      {swapOpen ? (
        <div className="border-t border-white/10 pt-3">
          <p className="mb-2 text-xs text-white/55">Swap primary method — every ingredient currently in your pan stays put and recipes re-rank smoothly.</p>
          <MethodPickerGrid methods={featured} activeId={state.primaryMethodId} onPick={(id) => { dispatch({ type: "SET_PRIMARY_METHOD", methodId: id }); setSwapOpen(false); }} />
        </div>
      ) : null}
    </section>
  );
}
