"use client";

import Link from "next/link";
import { useId, useMemo, useState, type JSX, type KeyboardEvent } from "react";
import type {
  CulinaryRole,
  GuidedIngredientPrompt,
  PanAction,
  PanSimulationEvaluation,
  PanSimulationState,
  SimulatedIngredient,
  SimulatorCorpus,
  SimulatorIngredientSpec,
} from "@/lib/cooking/simulator";

const ROLE_ORDER: readonly CulinaryRole[] = ["fat", "aromatic", "anchor", "liquid_sauce", "herb_spice_finish"];
const ROLE_LABELS: Readonly<Record<CulinaryRole, string>> = {
  fat: "Fat / Medium",
  aromatic: "Aromatics",
  anchor: "Main Anchors",
  liquid_sauce: "Liquids & Sauces",
  herb_spice_finish: "Herbs, Spices & Finishes",
};

interface PanWorkspaceProps {
  readonly corpus: SimulatorCorpus;
  readonly state: PanSimulationState;
  readonly evaluation: PanSimulationEvaluation;
  readonly dispatch: (action: PanAction) => void;
}

function ActiveRoleGroup({
  role,
  items,
  ingById,
  dispatch,
}: {
  readonly role: CulinaryRole;
  readonly items: readonly SimulatedIngredient[];
  readonly ingById: ReadonlyMap<string, SimulatorIngredientSpec>;
  readonly dispatch: (action: PanAction) => void;
}): JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">{ROLE_LABELS[role]}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const spec = ingById.get(item.ingredientId);
          const name = spec?.name ?? item.ingredientId;
          return (
            <div key={item.ingredientId} className="sim-chip-group">
              <Link href={`/ingredients/${encodeURIComponent(spec?.slug ?? item.ingredientId)}`} prefetch={false} className="sim-chip-main sim-link">
                <span>{name}</span>
                <span className="font-mono text-[10px] text-white/45">{Math.round(item.grams)} g</span>
              </Link>
              <button type="button" aria-label={`Remove ${name} from pan`} onClick={() => dispatch({ type: "REMOVE_INGREDIENT", ingredientId: item.ingredientId })} className="sim-chip-exclude">−</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActivePanList({ state, ingById, dispatch }: { readonly state: PanSimulationState; readonly ingById: ReadonlyMap<string, SimulatorIngredientSpec>; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  if (state.activeIngredients.length === 0) {
    return <p className="rounded-lg border border-dashed border-white/15 px-3 py-4 text-xs text-white/50">Your pan is heated and empty. Tap a guided suggestion below or search your fridge/pantry to start cooking.</p>;
  }
  return (
    <div className="space-y-2.5">
      {ROLE_ORDER.map((role) => (
        <ActiveRoleGroup key={role} role={role} items={state.activeIngredients.filter((i) => i.role === role)} ingById={ingById} dispatch={dispatch} />
      ))}
    </div>
  );
}

function PromptChip({ prompt, dispatch }: { readonly prompt: GuidedIngredientPrompt; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  return (
    <div className="sim-chip-group">
      <button type="button" onClick={() => dispatch({ type: "ADD_INGREDIENT", ingredientId: prompt.ingredientId })} className="sim-chip-main">
        <span className="font-medium text-amber-100">+ {prompt.name}?</span>
        <span className="text-[10px] text-white/45">{prompt.reason}</span>
      </button>
      <button type="button" aria-label={`Exclude ${prompt.name} (don't have)`} onClick={() => dispatch({ type: "EXCLUDE_INGREDIENT", ingredientId: prompt.ingredientId })} className="sim-chip-exclude">✕</button>
    </div>
  );
}

function SearchResultsList({ matches, onAdd, onExclude }: { readonly matches: readonly SimulatorIngredientSpec[]; readonly onAdd: (id: string) => void; readonly onExclude: (id: string) => void }): JSX.Element | null {
  if (matches.length === 0) return null;
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2" aria-label="Matching ingredients">
      {matches.map((ing) => (
        <li key={ing.id} className="sim-chip-group justify-between">
          <button type="button" onClick={() => onAdd(ing.id)} className="sim-chip-main flex-1">
            <span>+ {ing.name}</span>
            <span className="text-[10px] text-white/40">{ROLE_LABELS[ing.role]}</span>
          </button>
          <button type="button" aria-label={`Exclude ${ing.name} (don't have)`} onClick={() => onExclude(ing.id)} className="sim-chip-exclude">✕</button>
        </li>
      ))}
    </ul>
  );
}

function PantrySearch({ corpus, state, dispatch }: { readonly corpus: SimulatorCorpus; readonly state: PanSimulationState; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const activeSet = useMemo(() => new Set(state.activeIngredients.map((i) => i.ingredientId)), [state.activeIngredients]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? corpus.ingredients.filter((ing) => !activeSet.has(ing.id) && (ing.name.toLowerCase().includes(q) || ing.id.includes(q))).sort((a, b) => b.docFreq - a.docFreq).slice(0, 8) : [];
  }, [activeSet, corpus.ingredients, query]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (matches[0]) { dispatch({ type: "ADD_INGREDIENT", ingredientId: matches[0].id }); setQuery(""); }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-[11px] font-semibold uppercase tracking-wider text-white/55">Add anything from your fridge or pantry</label>
      <input id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={handleKeyDown} placeholder="Search garlic, chicken, capers, soy sauce…" className="sim-input" />
      <SearchResultsList
        matches={matches}
        onAdd={(id) => { dispatch({ type: "ADD_INGREDIENT", ingredientId: id }); setQuery(""); }}
        onExclude={(id) => { dispatch({ type: "EXCLUDE_INGREDIENT", ingredientId: id }); setQuery(""); }}
      />
    </div>
  );
}

function ExcludedList({ ids, ingById, dispatch }: { readonly ids: readonly string[]; readonly ingById: ReadonlyMap<string, SimulatorIngredientSpec>; readonly dispatch: (action: PanAction) => void }): JSX.Element | null {
  if (ids.length === 0) return null;
  return (
    <div className="border-t border-white/10 pt-3">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-rose-200/80">Routing around (Don&apos;t Have)</p>
      <div className="flex flex-wrap gap-1.5">
        {ids.map((id) => {
          const name = ingById.get(id)?.name ?? id;
          return (
            <button key={id} type="button" aria-label={`Restore ${name}`} onClick={() => dispatch({ type: "UNEXCLUDE_INGREDIENT", ingredientId: id })} className="sim-btn border-rose-400/35 bg-rose-500/10 text-rose-100">
              <span>{name}</span><span aria-hidden="true">↺</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PanWorkspace({ corpus, state, evaluation, dispatch }: PanWorkspaceProps): JSX.Element {
  const ingById = useMemo(() => new Map(corpus.ingredients.map((item) => [item.id, item])), [corpus.ingredients]);
  return (
    <div className="space-y-4">
      <section className="sim-card space-y-3" aria-label="In your pan">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">In the Pan ({state.activeIngredients.length})</h2>
          {state.activeIngredients.length > 0 ? <button type="button" onClick={() => dispatch({ type: "RESET_PAN", keepMethod: true })} className="sim-btn">Empty pan</button> : null}
        </div>
        <ActivePanList state={state} ingById={ingById} dispatch={dispatch} />
      </section>
      <section className="sim-card space-y-3" aria-label="Guided next steps">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><span className="sim-stage-pill">{evaluation.stageTitle}</span><p className="mt-1.5 text-xs text-white/60">{evaluation.stageSubtitle}</p></div>
          {evaluation.stage === "fat" ? <button type="button" onClick={() => dispatch({ type: "SKIP_FAT_STAGE", skipped: true })} className="sim-btn">Skip fat / dry or broth start</button> : null}
        </div>
        <div className="flex flex-wrap gap-2">{evaluation.prompts.map((p) => <PromptChip key={p.ingredientId} prompt={p} dispatch={dispatch} />)}</div>
      </section>
      <section className="sim-card space-y-3" aria-label="Pantry search and exclusions">
        <PantrySearch corpus={corpus} state={state} dispatch={dispatch} />
        <ExcludedList ids={state.excludedIngredientIds} ingById={ingById} dispatch={dispatch} />
      </section>
    </div>
  );
}
