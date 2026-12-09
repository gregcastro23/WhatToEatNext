"use client";

import { Ban, Compass, Globe, Heart, Star, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import React from "react";
import { PalateRadar } from "@/components/ui/alchm/UserVisuals";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CraftedAgentProfile } from "@/lib/agents/craftedAgentTypes";
import { buildIngredientExploreHref } from "@/lib/agents/culinaryAgentProfile";

export interface PalateAxisValues {
  spicy: number;
  sweet: number;
  umami: number;
  acidic: number;
  bitter: number;
}

export interface DietaryProtocolTag {
  label: string;
  modifier: string;
  tone: string;
}

export interface CulinaryAffinityData {
  cuisines: string[];
  techniques: string[];
  diningStyle: string;
}

const PALATE_AXES: Array<{ key: keyof PalateAxisValues; label: string; barClass: string }> = [
  { key: "spicy", label: "Spicy / Warmth", barClass: "bg-orange-400" },
  { key: "sweet", label: "Sweet / Aromatic", barClass: "bg-emerald-400" },
  { key: "umami", label: "Umami / Savory", barClass: "bg-purple-400" },
  { key: "acidic", label: "Acidic / Bright", barClass: "bg-sky-400" },
  { key: "bitter", label: "Bitter / Herbal", barClass: "bg-amber-400" },
];

function PalateBreakdownRows({ palateValues }: { palateValues: PalateAxisValues }): React.JSX.Element {
  return (
    <div className="flex-1 w-full space-y-2">
      {PALATE_AXES.map((axis) => {
        const pct = Math.round(palateValues[axis.key] * 100);
        return (
          <div key={axis.key} className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-white/75">{axis.label}</span>
              <span className="font-mono text-white/55 tabular-nums">{pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className={`h-full rounded-full ${axis.barClass}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProtocolToneBadge({ modifier, tone }: { modifier: string; tone: string }): React.JSX.Element {
  const toneClass =
    tone === "strict"
      ? "bg-purple-500/20 text-purple-200 border border-purple-500/35"
      : tone === "avoid"
        ? "bg-red-500/15 text-red-200 border border-red-500/30"
        : "bg-amber-500/15 text-amber-200 border border-amber-500/30";
  return <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${toneClass}`}>{modifier}</span>;
}

function ProtocolBadgesBlock({
  protocols,
  avoidedFoods,
}: {
  protocols: DietaryProtocolTag[];
  avoidedFoods: string[];
}): React.JSX.Element {
  return (
    <>
      <div>
        <span className="text-[10px] text-purple-300/80 block mb-2 uppercase tracking-widest font-mono font-semibold">Dietary Protocol</span>
        <div className="flex flex-wrap gap-2">
          {protocols.map((proto) => (
            <span key={`${proto.label}-${proto.modifier}`} className="px-2.5 py-1 rounded-full text-xs border border-white/10 bg-white/[0.03] text-white/85 inline-flex items-center gap-1.5 font-mono">
              <span>{proto.label}</span>
              <ProtocolToneBadge modifier={proto.modifier} tone={proto.tone} />
            </span>
          ))}
        </div>
      </div>
      {avoidedFoods.length > 0 && (
        <div>
          <span className="text-[10px] text-red-300/80 mb-1.5 uppercase tracking-widest font-mono font-semibold flex items-center gap-1">
            <Ban className="w-3 h-3 inline text-red-400" />
            Avoided Foods &amp; Restrictions
          </span>
          <div className="flex flex-wrap gap-1.5">
            {avoidedFoods.map((food) => (
              <Badge key={food} variant="outline" className="bg-red-500/10 border-red-500/30 text-red-200 text-xs">{food}</Badge>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function AffinitiesSection({ affinities }: { affinities: CulinaryAffinityData }): React.JSX.Element {
  return (
    <div className="pt-2 border-t border-white/5 space-y-2.5">
      {affinities.cuisines.length > 0 && (
        <div>
          <span className="text-[10px] text-white/45 block mb-1.5 uppercase tracking-widest font-mono">Traditions &amp; Cuisines</span>
          <div className="flex flex-wrap gap-1.5">
            {affinities.cuisines.map((c) => (
              <Link key={c} href={`/recipes?cuisine=${encodeURIComponent(c.toLowerCase().replace(/\s+/g, "-"))}`} className="px-2.5 py-1 rounded-full text-xs border border-amber-500/25 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 transition-colors">
                {c}
              </Link>
            ))}
          </div>
        </div>
      )}
      <div>
        <span className="text-[10px] text-white/45 block mb-1.5 uppercase tracking-widest font-mono">Favored Kitchen Techniques</span>
        <div className="flex flex-wrap gap-1.5">
          {affinities.techniques.map((t) => (
            <span key={t} className="px-2.5 py-1 rounded-full text-xs border border-white/10 bg-white/[0.03] text-white/75">{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AgentCulinaryPalateCard({
  palateValues,
  protocols,
  avoidedFoods,
  cookingAffinities,
}: {
  palateValues: PalateAxisValues;
  protocols: DietaryProtocolTag[];
  avoidedFoods: string[];
  cookingAffinities: CulinaryAffinityData;
}): React.JSX.Element {
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif text-white flex items-center gap-2">
          <Compass className="w-4 h-4 text-purple-400" />
          Culinary Palate DNA &amp; Dietary Protocol
        </CardTitle>
        <CardDescription className="text-xs text-white/50">Flavor balance profile, dining restrictions, and favored kitchen craft</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="shrink-0"><PalateRadar values={palateValues} size={200} /></div>
          <PalateBreakdownRows palateValues={palateValues} />
        </div>
        <ProtocolBadgesBlock protocols={protocols} avoidedFoods={avoidedFoods} />
        <AffinitiesSection affinities={cookingAffinities} />
      </CardContent>
    </Card>
  );
}

function LinkedIngredientPills({
  title,
  icon,
  titleClass,
  pillClass,
  items,
}: {
  title: string;
  icon: React.ReactNode;
  titleClass: string;
  pillClass: string;
  items: string[];
}): React.JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <div>
      <span className={`text-[10px] mb-1.5 uppercase tracking-widest font-mono font-semibold flex items-center gap-1 ${titleClass}`}>
        {icon}
        {title}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <Link key={item} href={buildIngredientExploreHref(item)} className={pillClass}>{item}</Link>
        ))}
      </div>
    </div>
  );
}

function DietLoreBlocks({
  beverages,
  foodLore,
}: {
  beverages: string[] | undefined;
  foodLore: string | undefined;
}): React.JSX.Element | null {
  if ((!beverages || beverages.length === 0) && !foodLore) return null;
  return (
    <>
      {beverages && beverages.length > 0 && (
        <div>
          <span className="text-[10px] text-cyan-300/80 block mb-1 uppercase tracking-widest font-mono font-semibold">🝑 Table Beverages</span>
          <p className="text-white/75 text-xs">{beverages.join(" · ")}</p>
        </div>
      )}
      {foodLore && (
        <div className="rounded-xl p-3 bg-white/[0.03] border border-white/5">
          <span className="text-[10px] text-purple-300/80 block mb-1 uppercase tracking-widest font-mono font-semibold">📜 Culinary Lore &amp; Dining Context</span>
          <p className="text-white/75 text-xs leading-relaxed italic">{foodLore}</p>
        </div>
      )}
    </>
  );
}

export function AgentEatingHabitsCard({
  agent,
  diningStyle,
}: {
  agent: CraftedAgentProfile;
  diningStyle: string;
}): React.JSX.Element {
  const diet = agent.historicalDiet;
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base font-serif text-white flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-amber-400" />
            Eating Habits, Pantry Staples &amp; Table Lore
          </CardTitle>
          {diet?.culturalCuisine && (
            <Badge variant="outline" className="bg-amber-500/10 text-amber-300 border-amber-500/30 text-xs font-serif shrink-0">
              <Globe className="w-3 h-3 mr-1 inline" />
              {diet.culturalCuisine}
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs text-white/50">Historical eating habits, favorite dishes, and pantry staples (click any item to explore recipes)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="rounded-xl p-3.5 bg-white/5 border border-white/5 space-y-1.5">
          <span className="text-[10px] text-amber-300/80 block uppercase tracking-widest font-mono font-semibold">✦ Eating Habits &amp; Philosophy</span>
          <p className="text-white/85 text-xs sm:text-sm leading-relaxed italic">&ldquo;{diet?.dietaryPhilosophy ?? diningStyle}&rdquo;</p>
          {diet?.dietaryPhilosophy && <p className="text-[11px] text-white/55">{diningStyle}</p>}
        </div>
        <LinkedIngredientPills
          title="Canonical Pantry Staples"
          icon={<Heart className="w-3 h-3 inline text-emerald-400" />}
          titleClass="text-emerald-300/80"
          pillClass="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-200 text-xs transition-colors"
          items={diet?.staples ?? []}
        />
        <LinkedIngredientPills
          title="Favorite Preparations"
          icon={<Star className="w-3 h-3 inline text-amber-400" />}
          titleClass="text-amber-300/80"
          pillClass="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-amber-200 text-xs transition-colors"
          items={diet?.favoriteFoods ?? []}
        />
        <DietLoreBlocks beverages={diet?.beverages} foodLore={diet?.foodLore} />
      </CardContent>
    </Card>
  );
}
