"use client";

import Link from "next/link";
import type { DishForkCard, MethodBadge, PanAction, ScoredRecipeMatch } from "@/lib/cooking/simulator";
import type { JSX } from "react";

const BADGE_LABEL: Readonly<Record<MethodBadge, string>> = {
  exact: "Exact method",
  chained: "Chained method",
  adjacent: "Adjacent heat",
  flexible: "Adaptable method",
};

function ForkCardHeader({ fork }: { readonly fork: DishForkCard }): JSX.Element {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <Link href={`/recipes/${encodeURIComponent(fork.recipeId)}`} prefetch={false} className="text-sm font-semibold text-white hover:text-amber-200 hover:underline sim-link">
          {fork.name}
        </Link>
        <p className="text-[11px] capitalize text-white/50">
          {fork.cuisine} · {BADGE_LABEL[fork.methodBadge]}
          {fork.totalMinutes ? ` · ${fork.totalMinutes} min` : ""}
        </p>
      </div>
      <span className="font-mono text-[11px] text-amber-200/90">{Math.round(fork.score * 100)}% fit</span>
    </div>
  );
}

function ForkBridgeRow({ fork, dispatch }: { readonly fork: DishForkCard; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Bridge ingredients for ${fork.name}`}>
      {fork.bridgeIngredients.map((chip) => (
        <button key={chip.ingredientId} type="button" onClick={() => dispatch({ type: "ADD_INGREDIENT", ingredientId: chip.ingredientId })} className="sim-btn">
          + {chip.name}
        </button>
      ))}
      {fork.suggestedSecondaryMethodId && fork.suggestedSecondaryMethodLabel ? (
        <button
          type="button"
          onClick={() => dispatch({ type: "TOGGLE_SECONDARY_METHOD", methodId: fork.suggestedSecondaryMethodId ?? "" })}
          className="sim-btn border-sky-400/35 bg-sky-500/10 text-sky-200"
        >
          + {fork.suggestedSecondaryMethodLabel}
        </button>
      ) : null}
    </div>
  );
}

function ForkCard({ fork, dispatch }: { readonly fork: DishForkCard; readonly dispatch: (action: PanAction) => void }): JSX.Element {
  const bridgeIds = fork.bridgeIngredients.map((b) => b.ingredientId);
  const handleFork = (): void => {
    dispatch({
      type: "APPLY_FORK",
      ingredientIds: bridgeIds,
      ...(fork.suggestedSecondaryMethodId ? { secondaryMethodId: fork.suggestedSecondaryMethodId } : {}),
    });
  };
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5 space-y-2.5">
      <ForkCardHeader fork={fork} />
      <ForkBridgeRow fork={fork} dispatch={dispatch} />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-white/45">
          Uses {fork.panUtilizationPct}% of pan
          {fork.remainingMissingCount > 0 ? ` · +${fork.remainingMissingCount} more after fork` : " · Nearly ready"}
        </span>
        <button type="button" onClick={handleFork} className="sim-btn sim-btn-primary">
          Fork Toward This Dish
        </button>
      </div>
    </article>
  );
}

function ClosestMatchRow({ match }: { readonly match: ScoredRecipeMatch }): JSX.Element {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5">
      <div className="min-w-0">
        <Link href={`/recipes/${encodeURIComponent(match.recipeId)}`} prefetch={false} className="text-sm font-medium text-white/90 hover:text-amber-200 hover:underline sim-link">
          {match.name}
        </Link>
        <p className="text-[11px] capitalize text-white/45">
          {match.cuisine} · {BADGE_LABEL[match.methodBadge]} · {match.matchedIngredientIds.length} matched · {match.missingCoreIds.length} missing
          {match.totalMinutes ? ` · ${match.totalMinutes} min` : ""}
          {match.caloriesPerServing ? ` · ${match.caloriesPerServing} kcal` : ""}
        </p>
      </div>
      <Link href={`/recipes/${encodeURIComponent(match.recipeId)}`} prefetch={false} className="sim-btn sim-link shrink-0">
        View Recipe →
      </Link>
    </li>
  );
}

export function DishForksPanel({
  totalRecipes,
  forks,
  closestRecipes,
  dispatch,
}: {
  readonly totalRecipes: number;
  readonly forks: readonly DishForkCard[];
  readonly closestRecipes: readonly ScoredRecipeMatch[];
  readonly dispatch: (action: PanAction) => void;
}): JSX.Element {
  return (
    <div className="space-y-4">
      <section className="sim-card space-y-3" aria-label="Dish forks">
        <div>
          <h2 className="text-sm font-semibold text-white">Steer Your Pan Toward…</h2>
          <p className="text-xs text-white/55">Diverse branching forks across cuisines and dish types. Tap one ingredient or add the whole bridge set.</p>
        </div>
        <div className="space-y-2.5">{forks.map((fork) => <ForkCard key={fork.recipeId} fork={fork} dispatch={dispatch} />)}</div>
      </section>
      <section className="sim-card space-y-3" aria-label="Closest canonical recipes">
        <h2 className="text-sm font-semibold text-white">Closest Canonical Recipes ({totalRecipes.toLocaleString()}-Recipe Corpus)</h2>
        <ul className="space-y-2">{closestRecipes.slice(0, 8).map((match) => <ClosestMatchRow key={match.recipeId} match={match} />)}</ul>
      </section>
    </div>
  );
}
