"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState, type JSX } from "react";
import { useOptionalRecipeBuilder } from "@/contexts/RecipeBuilderContext";
import { useOptionalRecipeQueue } from "@/contexts/RecipeQueueContext";
import { safeReadJson } from "@/lib/api/json";
import {
  parseQueueableRecipeResponse,
  synthesizeFallbackQueueRecipe,
} from "@/lib/api/parsers/queueableRecipeWireParser";
import type { ScoredCuisineRecipeWire } from "@/lib/cuisines/types";
import { cookHref } from "@/lib/recipe-builder/prefillLink";
import { OverallScoreBadge, SubScoreBreakdownPanel } from "./ScoreBadge";

function NutritionBadges({ recipe }: { recipe: ScoredCuisineRecipeWire }): JSX.Element {
  const { nutrition } = recipe;
  if (!nutrition.hasVerifiedNutrition) {
    return (
      <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/40">
        Nutrition unverified
      </span>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-white/70">
      {nutrition.calories !== null && (
        <span className="rounded bg-white/5 px-1.5 py-0.5">{nutrition.calories} kcal</span>
      )}
      {nutrition.proteinG !== null && (
        <span className="rounded bg-white/5 px-1.5 py-0.5">
          {Math.round(nutrition.proteinG)}g protein
        </span>
      )}
      {nutrition.hasVerifiedSodium && nutrition.sodiumMg !== null ? (
        <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-200">
          {Math.round(nutrition.sodiumMg)} mg Na
        </span>
      ) : (
        <span className="rounded bg-white/5 px-1.5 py-0.5 text-white/40">Na unverified</span>
      )}
    </div>
  );
}

function DietTags({ recipe }: { recipe: ScoredCuisineRecipeWire }): JSX.Element | null {
  const tags: string[] = [];
  if (recipe.diet.vegan) tags.push("Vegan");
  else if (recipe.diet.vegetarian) tags.push("Vegetarian");
  if (recipe.diet.glutenFree) tags.push("GF");
  if (recipe.diet.dairyFree) tags.push("DF");
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full border border-teal-400/30 bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold text-teal-200"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}

function BuilderActionButton({ recipe }: { recipe: ScoredCuisineRecipeWire }): JSX.Element {
  const router = useRouter();
  const builder = useOptionalRecipeBuilder();

  const handleBuilder = (): void => {
    if (!builder) return;
    if (!builder.hasCuisine(recipe.cuisine)) builder.addCuisine(recipe.cuisine);
    for (const ing of recipe.keyIngredients.slice(0, 3)) {
      if (!builder.hasIngredient(ing)) builder.addIngredient({ name: ing });
    }
    router.push("/recipe-builder");
  };

  if (!builder) {
    return (
      <Link
        href={cookHref(recipe.keyIngredients[0] ?? recipe.name)}
        className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
      >
        + Builder
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={handleBuilder}
      className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
    >
      + Builder
    </button>
  );
}

function CardActionFooter({ recipe }: { recipe: ScoredCuisineRecipeWire }): JSX.Element {
  const queue = useOptionalRecipeQueue();
  const [queueBusy, setQueueBusy] = useState(false);
  const inQueue = queue?.isInQueue(recipe.id) ?? false;
  const href = `/recipes/${encodeURIComponent(recipe.id)}`;

  const handleQueue = async (): Promise<void> => {
    if (!queue || queueBusy || inQueue) return;
    setQueueBusy(true);
    try {
      const response = await fetch(`/api/recipes/${encodeURIComponent(recipe.id)}`).catch(() => null);
      const fetched = response?.ok
        ? await safeReadJson(response, null, parseQueueableRecipeResponse)
        : null;
      queue.addToQueue(fetched ?? synthesizeFallbackQueueRecipe(recipe), {
        notes: `${recipe.cuisine} · Overall Score ${recipe.overallScore.toFixed(1)}`,
      });
    } finally {
      setQueueBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2">
      <Link href={href} className="text-[11px] font-semibold text-purple-300 hover:text-purple-200">
        View recipe →
      </Link>
      <div className="flex items-center gap-1.5">
        {queue && (
          <button
            type="button"
            disabled={queueBusy || inQueue}
            onClick={() => {
              handleQueue().catch(() => {});
            }}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              inQueue
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-white/15 bg-white/5 text-white/80 hover:border-purple-400/40 hover:text-white"
            }`}
          >
            {inQueue ? "✓ Queued" : queueBusy ? "Saving…" : "Queue"}
          </button>
        )}
        <BuilderActionButton recipe={recipe} />
      </div>
    </div>
  );
}

function RecipeThumbnail({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl: string;
}): JSX.Element {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0c14]">
      <Image
        src={imageUrl}
        alt={name}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b14] via-[#0b0b14]/20 to-transparent" />
    </div>
  );
}

export function MatchedRecipeCard({ recipe }: { recipe: ScoredCuisineRecipeWire }): JSX.Element {
  const href = `/recipes/${encodeURIComponent(recipe.id)}`;
  return (
    <article className="group flex flex-col justify-between gap-2.5 overflow-hidden rounded-xl border border-white/10 bg-[#0b0b14]/90 transition-colors hover:border-purple-400/40">
      <div>
        {recipe.imageUrl && (
          <RecipeThumbnail name={recipe.name} imageUrl={recipe.imageUrl} />
        )}
        <div className="space-y-2 p-3.5 pb-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={href}
                className="line-clamp-2 text-sm font-bold text-white hover:text-purple-200 hover:underline"
              >
                {recipe.name}
              </Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-white/50">
                <span>{recipe.cuisine}</span>
                {recipe.regionalVariant && <span>· {recipe.regionalVariant}</span>}
                <span>· {recipe.primaryProtein}</span>
                {recipe.totalMinutes !== null && <span>· {recipe.totalMinutes} min</span>}
              </div>
            </div>
            <OverallScoreBadge
              score={recipe.overallScore}
              tier={recipe.tier}
              tierLabel={recipe.tierLabel}
              compact
            />
          </div>
          <SubScoreBreakdownPanel breakdown={recipe.breakdown} compact />
          <NutritionBadges recipe={recipe} />
          <DietTags recipe={recipe} />
        </div>
      </div>
      <div className="px-3.5 pb-3.5">
        <CardActionFooter recipe={recipe} />
      </div>
    </article>
  );
}
