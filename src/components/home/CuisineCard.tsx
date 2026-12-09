"use client";

import Image from "next/image";
import Link from "next/link";
import React, { type JSX } from "react";
import type { CuisineFlavorVector, ScoredCuisineWire } from "@/lib/cuisines/types";
import { firePractice } from "@/lib/economy/practiceClient";
import { CompactCuisineCard } from "./cuisines/CompactCuisineCard";
import { OverallScoreBadge, SubScoreBreakdownPanel } from "./cuisines/ScoreBadge";

export type DynamicCuisineRecommendation = ScoredCuisineWire;

const PLANET_ICONS: Readonly<Record<string, string>> = {
  Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀",
  Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅",
};

const PLANET_BADGE: Readonly<Record<string, string>> = {
  Sun: "text-amber-200 bg-amber-500/10 border-amber-400/30",
  Moon: "text-blue-200 bg-blue-500/10 border-blue-400/30",
  Mercury: "text-slate-200 bg-slate-500/10 border-slate-400/30",
  Venus: "text-pink-200 bg-pink-500/10 border-pink-400/30",
  Mars: "text-red-200 bg-red-500/10 border-red-400/30",
  Jupiter: "text-orange-200 bg-orange-500/10 border-orange-400/30",
  Saturn: "text-slate-300 bg-slate-600/15 border-slate-500/30",
  Uranus: "text-cyan-200 bg-cyan-500/10 border-cyan-400/30",
};

const FLAVOR_AXES: ReadonlyArray<{
  key: keyof CuisineFlavorVector;
  label: string;
  color: string;
}> = [
  { key: "spicy", label: "Spicy", color: "#ef4444" },
  { key: "umami", label: "Umami", color: "#a855f7" },
  { key: "salty", label: "Salty", color: "#0ea5e9" },
  { key: "sweet", label: "Sweet", color: "#f59e0b" },
  { key: "sour", label: "Sour", color: "#84cc16" },
  { key: "bitter", label: "Bitter", color: "#10b981" },
];

function FlavorBars({ flavorProfile }: { flavorProfile: CuisineFlavorVector }): JSX.Element {
  return (
    <div className="space-y-1 pt-1">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-purple-300/70">
        Flavor Profile
      </p>
      {FLAVOR_AXES.map(({ key, label, color }) => {
        const score = Math.round(Math.max(0, Math.min(1, flavorProfile[key])) * 100);
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] font-medium uppercase tracking-wider text-white/45">
              {label}
            </span>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 flex-1 rounded-full bg-white/5" aria-hidden>
              <rect x="0" y="0" width={score} height="4" rx="2" fill={color} />
            </svg>
            <span className="w-6 text-right font-mono text-[10px] tabular-nums text-white/50">{score}</span>
          </div>
        );
      })}
    </div>
  );
}

interface CuisineCardProps {
  cuisine: ScoredCuisineWire;
  rank: number;
  compact?: boolean;
  selectedCuisine?: string | null;
  focusedCuisine?: string | null;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine?: (cuisineName: string | null) => void;
}


function CardHeroHeader({ cuisine, rank, icon }: { cuisine: ScoredCuisineWire; rank: number; icon: string }): JSX.Element {
  return (
    <div className="relative h-28 overflow-hidden border-b border-white/5 bg-[#12101e]">
      {cuisine.imageUrl && (
        <Image
          src={cuisine.imageUrl}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover opacity-55"
          priority={rank <= 3}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c14]/90 via-[#0c0c14]/40 to-transparent" />
      <div className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-purple-500 to-pink-500 text-xs font-black text-white">
        #{rank}
      </div>
      <div className="absolute right-3 top-3 z-10">
        <OverallScoreBadge score={cuisine.overallScore} tier={cuisine.tier} tierLabel={cuisine.tierLabel} />
      </div>
      <div className="absolute bottom-3 left-4 right-4 z-10 flex items-baseline justify-between gap-2">
        <h3 className="text-xl font-extrabold tracking-tight text-white">{cuisine.cuisine}</h3>
        <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">
          {icon} {cuisine.region}
        </span>
      </div>
    </div>
  );
}

function OrderCuisineAction({
  cuisineName,
  slug,
  acted,
  onSelectCuisine,
}: {
  cuisineName: string;
  slug: string;
  acted: () => void;
  onSelectCuisine?: (cuisineName: string | null) => void;
}): JSX.Element {
  if (onSelectCuisine) {
    return (
      <button
        type="button"
        onClick={() => {
          acted();
          onSelectCuisine(cuisineName);
        }}
        className="rounded-xl border border-purple-400/40 bg-gradient-to-br from-purple-500 to-pink-600 px-2 py-2 text-[10px] font-black uppercase tracking-wider text-white"
      >
        Order It
      </button>
    );
  }
  return (
    <Link
      href={`/restaurants?cuisine=${slug}`}
      onClick={acted}
      className="flex items-center justify-center rounded-xl border border-purple-400/40 bg-gradient-to-br from-purple-500 to-pink-600 px-2 py-2 text-[10px] font-black uppercase tracking-wider text-white"
    >
      Order It
    </Link>
  );
}

function CardFooterActions({
  cuisine,
  isFocused,
  onSelectCuisine,
  onFocusCuisine,
}: {
  cuisine: ScoredCuisineWire;
  isFocused: boolean;
  onSelectCuisine?: (cuisineName: string | null) => void;
  onFocusCuisine?: (cuisineName: string | null) => void;
}): JSX.Element {
  const slug = encodeURIComponent(cuisine.cuisine.toLowerCase());
  const acted = (): void => { firePractice("recommendation_acted", `cuisine:${cuisine.cuisine}`); };
  const dishSummary = cuisine.qualifyingRecipeCount > 0
    ? `${cuisine.qualifyingRecipeCount} / ${cuisine.totalRecipeCount} qualifying dishes`
    : `0 qualifying dishes (${cuisine.totalRecipeCount} total)`;
  return (
    <div className="space-y-2.5 border-t border-white/5 px-4 pb-4 pt-3">
      <div className="flex items-center justify-between text-[11px] text-white/50">
        <span>{dishSummary}</span>
        <span className="font-mono text-[10px] uppercase">{cuisine.optimalTiming}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {onFocusCuisine && (
          <button
            type="button"
            disabled={cuisine.qualifyingRecipeCount === 0}
            onClick={() => onFocusCuisine(isFocused ? null : cuisine.cuisine)}
            className="rounded-xl border border-purple-400/35 bg-purple-500/15 px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-purple-100 hover:bg-purple-500/25 disabled:opacity-40"
          >
            {isFocused ? "Focused" : "Dishes"}
          </button>
        )}
        <Link href={`/recipes?cuisine=${slug}`} onClick={acted} className="flex items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500 to-orange-600 px-2 py-2 text-[10px] font-black uppercase tracking-wider text-white">
          Cook It
        </Link>
        <OrderCuisineAction cuisineName={cuisine.cuisine} slug={slug} acted={acted} {...(onSelectCuisine ? { onSelectCuisine } : {})} />
      </div>
    </div>
  );
}

export function CuisineCard(props: CuisineCardProps): JSX.Element {
  const { cuisine, rank, compact, selectedCuisine, focusedCuisine, onSelectCuisine, onFocusCuisine } = props;
  const icon = PLANET_ICONS[cuisine.planet] ?? "☉";
  const isSelected = selectedCuisine === cuisine.cuisine;
  if (compact) {
    return (
      <CompactCuisineCard
        cuisine={cuisine}
        planetIcon={icon}
        isSelected={isSelected}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
        {...(onFocusCuisine ? { onFocusCuisine } : {})}
      />
    );
  }
  const planetBadge = PLANET_BADGE[cuisine.planet] ?? PLANET_BADGE.Sun;
  const isFocused = focusedCuisine === cuisine.cuisine;

  return (
    <article
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br from-[#0c0c14]/95 to-[#16101e]/90 transition-all ${
        isSelected || isFocused ? "border-purple-400 shadow-[0_0_24px_rgba(192,132,252,0.2)]" : "border-white/10"
      } ${cuisine.qualifyingRecipeCount === 0 ? "opacity-65" : ""}`}
    >
      <div>
        <CardHeroHeader cuisine={cuisine} rank={rank} icon={icon} />
        <div className="space-y-2.5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${planetBadge}`}>
              {icon} {cuisine.planet} Ruled{cuisine.isRetrograde ? " · Rx" : ""}
            </span>
            <span className="font-mono text-[10px] text-white/55">
              {cuisine.dominantElement} · {cuisine.dominantEsms}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-white/75">{cuisine.reasoning}</p>
          <p className="text-[11px] italic text-white/50">{cuisine.culturalPrinciple}</p>
          <SubScoreBreakdownPanel breakdown={cuisine.breakdown} />
          <FlavorBars flavorProfile={cuisine.flavorProfile} />
        </div>
      </div>
      <CardFooterActions
        cuisine={cuisine}
        isFocused={isFocused}
        {...(onSelectCuisine ? { onSelectCuisine } : {})}
        {...(onFocusCuisine ? { onFocusCuisine } : {})}
      />
    </article>
  );
}

export function CuisineCardSkeleton(): JSX.Element {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-[#0c0c14]/80">
      <div className="h-28 bg-white/5" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-1/2 rounded bg-white/5" />
        <div className="h-4 w-full rounded bg-white/5" />
        <div className="h-20 w-full rounded bg-white/5" />
      </div>
    </div>
  );
}

export default CuisineCard;
