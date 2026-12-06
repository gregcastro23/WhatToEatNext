"use client";

/**
 * "Your first recipe" on the owner's profile: the complimentary recipe that
 * onboarding saved to the cookbook. Nothing shows when there is none, and a
 * failed read says so.
 *
 * @file src/components/profile/FirstRecipeCard.tsx
 */

import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { readJson } from "@/lib/api/json";
import { FirstRecipeResponseSchema, type FirstRecipe } from "@/lib/validation/recipeResponseSchemas";
import { createLogger } from "@/utils/logger";

const logger = createLogger("FirstRecipeCard");

type CardState = { kind: "loading" } | { kind: "failed" } | { kind: "loaded"; recipe: FirstRecipe | null };

async function readFirstRecipe(): Promise<FirstRecipe | null> {
  const response = await fetch("/api/users/me/recipes/custom/onboarding", { credentials: "same-origin" });
  if (!response.ok) throw new Error(`The first recipe read answered ${response.status}`);
  const { recipe } = await readJson(response, (body) => FirstRecipeResponseSchema.parse(body));
  return recipe;
}

const CouldNotCheck: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div role="status" className="glass-card-premium rounded-3xl p-5 border-white/8 flex flex-wrap items-center justify-between gap-3">
    <p className="text-white/40 text-xs">We couldn&apos;t check for your first recipe just now.</p>
    <button
      type="button"
      onClick={onRetry}
      className="text-[10px] font-black text-teal-300 hover:text-teal-200 uppercase tracking-[0.3em] transition-colors"
    >
      Try again
    </button>
  </div>
);

export const FirstRecipeCard: React.FC = () => {
  const [state, setState] = useState<CardState>({ kind: "loading" });
  const requestIdRef = useRef(0);

  const load = useCallback((): void => {
    const requestId = ++requestIdRef.current;
    setState({ kind: "loading" });
    readFirstRecipe()
      .then((recipe) => {
        if (requestIdRef.current !== requestId) return;
        setState({ kind: "loaded", recipe });
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== requestId) return;
        logger.warn("Could not read the first recipe:", err);
        setState({ kind: "failed" });
      });
  }, []);

  useEffect(() => {
    load();
    return (): void => {
      requestIdRef.current += 1;
    };
  }, [load]);

  if (state.kind === "failed") return <CouldNotCheck onRetry={load} />;
  if (state.kind === "loading" || !state.recipe) return null;

  const { id, name, cuisine, description } = state.recipe;
  return (
    <section aria-label="Your first recipe" className="glass-card-premium rounded-3xl p-6 border-white/8">
      <p className="text-[10px] font-black text-teal-300/70 uppercase tracking-[0.4em] mb-2">Your first recipe</p>
      <h2 className="text-xl font-black text-white tracking-tight">{name}</h2>
      {cuisine && <p className="text-[11px] text-white/40 uppercase tracking-[0.2em] mt-1">{cuisine}</p>}
      {description && <p className="text-white/50 text-sm mt-3 max-w-2xl">{description}</p>}
      <Link
        href={`/generated-recipe/${id}`}
        className="inline-block mt-4 text-[10px] font-black text-teal-300 hover:text-teal-200 uppercase tracking-[0.3em] transition-colors"
      >
        Open recipe →
      </Link>
    </section>
  );
};
