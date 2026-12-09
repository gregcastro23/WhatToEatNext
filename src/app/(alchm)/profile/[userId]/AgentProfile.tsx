"use client";

import {
  BookOpen,
  Bot,
  Droplets,
  ExternalLink,
  Flame,
  Globe,
  MessageCircle,
  Mountain,
  Wind,
  X,
} from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import {
  AgentCulinaryPalateCard,
  AgentEatingHabitsCard,
} from "@/components/profile/AgentCulinaryPanels";
import {
  type ActivityFilter,
  AgentDiscoursesCard,
  AgentEssenceAndWisdomGrid,
  AgentRecentActivityCard,
} from "@/components/profile/AgentEssencePanels";
import { AgentVesselCard, type AgentVesselData } from "@/components/profile/AgentVesselCard";
import type { NatalPlacement, TasteGraphData } from "@/components/profile/blocks/types";
import { BreakBreadButton } from "@/components/profile/tables/BreakBreadButton";
import { FollowButton } from "@/components/profile/tables/FollowButton";
import PlanetaryAgentChat from "@/components/time-laboratory/planetary-agent-chat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { agentChatUrl, agentSlugFromEmail } from "@/lib/agents/agentChatUrl";
import { toClassicalElement } from "@/lib/agents/consciousnessAxes";
import type { CraftedAgentProfile } from "@/lib/agents/craftedAgentTypes";
import {
  deriveAgentCookingAffinities,
  deriveAgentDietaryProtocol,
  deriveAgentPalateValues,
} from "@/lib/agents/culinaryAgentProfile";
import type { AgentAction, AgentArtifact, AgentInteraction } from "@/lib/agents/fetchAgentProfile";
import { computeAgentProgression } from "@/lib/agents/levelingService";
import { resolveAgentAppearance } from "@/lib/agents/vessel-appearance-manifest";
import { getServiceUrlSafe } from "@/lib/serviceUrls";
import type { ProfileSocialBlock } from "@/types/social";

export interface RecentActivity {
  id: string;
  eventType: string;
  metadataPayload: Record<string, unknown> | null;
  createdAt: string;
}

export interface Balances {
  spirit: number;
  essence: number;
  matter: number;
  substance: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AgentProfileProps {
  agent: CraftedAgentProfile;
  balances: Balances;
  handle?: string | null;
  vessel?: AgentVesselData | null;
  interactions?: AgentInteraction[];
  actions?: AgentAction[];
  artifacts?: AgentArtifact[];
  recentActivity?: RecentActivity[];
  userId?: string;
  viewer?: { follows: boolean; followedBy: boolean; isCommensal: boolean } | null;
  social?: ProfileSocialBlock;
  tasteGraph?: TasteGraphData;
  natalPositions?: NatalPlacement[];
  onOpenFollowers?: () => void;
}

interface ElementColorConfig {
  bg: string;
  text: string;
  border: string;
}

const DEFAULT_ELEMENT_COLOR: ElementColorConfig = {
  bg: "bg-amber-500/10",
  text: "text-amber-400",
  border: "border-amber-500/30",
};

const ELEMENT_COLORS: Record<string, ElementColorConfig> = {
  Fire: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/30" },
  Water: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/30" },
  Air: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
  Earth: { bg: "bg-purple-500/10", text: "text-purple-400", border: "border-purple-500/30" },
};

const TOKEN_CHIPS = [
  { key: "spirit", label: "Spirit", symbol: "🝇", color: "text-amber-400" },
  { key: "essence", label: "Essence", symbol: "🝑", color: "text-blue-400" },
  { key: "matter", label: "Matter", symbol: "🝙", color: "text-emerald-400" },
  { key: "substance", label: "Substance", symbol: "🝉", color: "text-purple-400" },
] as const;

type ActivityTabFilter = ActivityFilter;

function formatNatalPlacement(placement: NatalPlacement): string | null {
  if (!placement.planet) return null;
  const degree = typeof placement.degree === "number" ? `${placement.degree.toFixed(1)}°` : "";
  const sign = placement.sign ? ` ${placement.sign}` : "";
  return `${placement.planet} ${degree}${sign}`.trim();
}

export default function AgentProfile(props: AgentProfileProps): React.ReactElement {
  const {
    agent,
    balances,
    handle,
    interactions = [],
    actions = [],
    artifacts = [],
    recentActivity = [],
    userId,
    social,
    tasteGraph,
    natalPositions = [],
    onOpenFollowers,
  } = props;

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityTabFilter>("all");
  const [showAllActivity, setShowAllActivity] = useState(false);

  const accent = agent.appearance?.color ?? "#a855f7";
  const slug = handle ? agentSlugFromEmail(handle) : (userId ?? "agent");
  const asolUiUrl = getServiceUrlSafe("agentsUi");
  const chatUrl = agentChatUrl(slug);
  const galleryUrl = `${asolUiUrl}/gallery/chat/${encodeURIComponent(slug)}`;

  const dominantElement = toClassicalElement(agent.consciousness?.dominantElement);
  const elementStyle: ElementColorConfig =
    ELEMENT_COLORS[dominantElement] ?? DEFAULT_ELEMENT_COLOR;

  const firstName = agent.name.split(" ")[0] ?? agent.name;
  const isDbUuid = Boolean(userId && UUID_RE.test(userId));
  const viewerState = social?.viewer ?? props.viewer ?? null;

  const palateValues = useMemo(
    () => deriveAgentPalateValues({ agent, dominantElement, ...(tasteGraph ? { tasteGraph } : {}) }),
    [agent, dominantElement, tasteGraph],
  );
  const { protocols, avoidedFoods } = useMemo(
    () => deriveAgentDietaryProtocol(slug, agent.historicalDiet),
    [slug, agent.historicalDiet],
  );
  const cookingAffinities = useMemo(
    () => deriveAgentCookingAffinities(agent, dominantElement, tasteGraph),
    [agent, dominantElement, tasteGraph],
  );
  const formattedPlacements = useMemo(
    () => natalPositions.map(formatNatalPlacement).filter((p): p is string => Boolean(p)),
    [natalPositions],
  );

  const reviewCount = useMemo(
    () => recentActivity.filter((e) => e.eventType === "recipe_review").length,
    [recentActivity],
  );

  const filteredActivity = useMemo(() => {
    if (activityFilter === "reviews") {
      return recentActivity.filter((e) => e.eventType === "recipe_review");
    }
    if (activityFilter === "adaptations") {
      return recentActivity.filter(
        (e) => e.eventType === "recipe_adapted" || typeof e.metadataPayload?.versionId === "string",
      );
    }
    if (activityFilter === "insights") {
      return recentActivity.filter((e) => e.eventType === "insight");
    }
    return recentActivity;
  }, [activityFilter, recentActivity]);

  const visibleActivity = showAllActivity ? filteredActivity : filteredActivity.slice(0, 8);

  const resolvedVessel: AgentVesselData = props.vessel ?? ((): AgentVesselData => {
    const appearance = resolveAgentAppearance(slug);
    const rawChart = agent.consciousness?.natalChart;
    const progression = computeAgentProgression({
      id: slug,
      name: agent.name,
      consciousness: {
        dominantElement,
        ...(isRecord(rawChart) ? { natalChart: rawChart } : {}),
        alchemicalElements: {
          spirit: balances.spirit,
          essence: balances.essence,
          matter: balances.matter,
          substance: balances.substance,
        },
      },
    });
    return {
      level: progression.vesselLevel,
      totalXp: progression.totalXp,
      xpToNextLevel: progression.xpToNextLevel,
      levelBoost: progression.levelBoost,
      baseOverall: progression.baseOverall,
      trainedOverall: progression.trainedOverall,
      currentOverall: progression.currentOverall,
      transitDelta: progression.transitDelta,
      progressionStatus: progression.progressionStatus,
      archetype: progression.archetype,
      stats: progression.stats,
      statDeltas: progression.statDeltas,
      appearance,
    };
  })();

  const [primaryProtocol] = protocols;

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* ── Hero Profile Card ── */}
      <Card className="glass-card-premium border-white/10 bg-black/50 backdrop-blur-xl relative overflow-hidden shadow-2xl">
        <div
          className="absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: accent }}
        />

        <CardHeader className="p-6 md:p-8 space-y-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start md:items-center gap-5">
              <div
                className="w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center text-3xl font-serif font-bold text-white shadow-lg border border-white/15 shrink-0 overflow-hidden relative"
                style={{
                  background: `linear-gradient(135deg, ${accent}33, ${accent}88)`,
                  borderColor: `${accent}66`,
                }}
              >
                {resolvedVessel.appearance?.portraitSvgDataUri ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={resolvedVessel.appearance.portraitSvgDataUri}
                    alt={`${agent.name} Cameo`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{agent.appearance?.symbol ?? agent.name.charAt(0)}</span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl md:text-3xl font-serif font-bold text-white tracking-tight">
                    {agent.name}
                  </h1>
                  <Badge
                    variant="outline"
                    className="bg-purple-500/20 text-purple-200 border-purple-500/40 text-xs font-bold font-mono"
                  >
                    LVL {resolvedVessel.level}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="bg-cyan-500/10 text-cyan-300 border-cyan-500/30 text-xs font-mono font-bold"
                  >
                    {resolvedVessel.currentOverall} OVR
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`${elementStyle.bg} ${elementStyle.text} ${elementStyle.border} text-xs font-medium uppercase tracking-wider`}
                  >
                    {dominantElement === "Fire" && <Flame className="w-3 h-3 mr-1 inline" />}
                    {dominantElement === "Water" && <Droplets className="w-3 h-3 mr-1 inline" />}
                    {dominantElement === "Air" && <Wind className="w-3 h-3 mr-1 inline" />}
                    {dominantElement === "Earth" && <Mountain className="w-3 h-3 mr-1 inline" />}
                    {dominantElement}
                  </Badge>
                  <Badge variant="outline" className="bg-purple-500/10 text-purple-300 border-purple-500/30 text-xs font-semibold">
                    <Bot className="w-3 h-3 mr-1 inline" />
                    Historical Agent
                  </Badge>
                  {agent.historicalDiet?.culturalCuisine && (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-200 border-amber-500/30 text-xs">
                      <Globe className="w-3 h-3 mr-1 inline" />
                      {agent.historicalDiet.culturalCuisine}
                    </Badge>
                  )}
                  {primaryProtocol && (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-200 border-emerald-500/30 text-xs">
                      {primaryProtocol.label}
                    </Badge>
                  )}
                </div>

                {agent.title && <p className="text-white/70 text-sm font-medium">{agent.title}</p>}
                {handle && <p className="text-white/40 text-xs font-mono">{handle}</p>}
                {agent.era && <p className="text-white/50 text-xs italic">{agent.era}</p>}
              </div>
            </div>

            {/* In-App Commune, Social & ASOL Handoff CTAs */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
              <Button
                onClick={() => setIsChatOpen(true)}
                className="bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-indigo-500 text-white font-medium shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                <span>Commune with {firstName}</span>
              </Button>
              {isDbUuid && userId && (
                <div className="flex flex-wrap gap-2">
                  <FollowButton targetUserId={userId} viewer={viewerState} className="flex-1" />
                  <BreakBreadButton
                    inviteUserId={userId}
                    tablesAvailable={social?.tablesHosted !== null && social?.tablesHosted !== undefined}
                    className="flex-1"
                  />
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-white/10 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white flex-1 text-xs"
                >
                  <a href={chatUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5">
                    <span>ASOL Chat</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-white/10 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white flex-1 text-xs"
                >
                  <a href={galleryUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5">
                    <Globe className="w-3 h-3" />
                    <span>Gallery</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </Button>
              </div>
            </div>
          </div>

          {/* Social & Culinary Stats Bar */}
          {social && (
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl p-3 bg-white/[0.04] border border-white/8 text-center">
                <span className="block text-lg font-black text-amber-300 tabular-nums">{reviewCount}</span>
                <span className="text-[10px] uppercase tracking-widest text-white/50 font-semibold">
                  Recipe Reviews
                </span>
              </div>
              {onOpenFollowers ? (
                <button
                  type="button"
                  onClick={onOpenFollowers}
                  className="rounded-xl p-3 bg-white/[0.04] border border-white/8 hover:border-white/25 transition-colors text-center"
                >
                  <span className="block text-lg font-black text-white tabular-nums">{social.followers}</span>
                  <span className="text-[10px] uppercase tracking-widest text-white/50 font-semibold">
                    Followers
                  </span>
                </button>
              ) : (
                <div className="rounded-xl p-3 bg-white/[0.04] border border-white/8 text-center">
                  <span className="block text-lg font-black text-white tabular-nums">{social.followers}</span>
                  <span className="text-[10px] uppercase tracking-widest text-white/50 font-semibold">
                    Followers
                  </span>
                </div>
              )}
              <Link
                href="/commensal"
                className="rounded-xl p-3 bg-white/[0.04] border border-white/8 hover:border-white/25 transition-colors text-center"
              >
                <span className="block text-lg font-black text-white tabular-nums">{social.commensals}</span>
                <span className="text-[10px] uppercase tracking-widest text-white/50 font-semibold">
                  Commensals
                </span>
              </Link>
            </div>
          )}

          {/* Token Balances strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {TOKEN_CHIPS.map((chip) => {
              const val = balances[chip.key];
              return (
                <div
                  key={chip.key}
                  className="rounded-xl p-3 bg-white/5 border border-white/5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{chip.symbol}</span>
                    <span className="text-xs text-white/60 font-medium">{chip.label}</span>
                  </div>
                  <span className={`text-sm font-mono font-semibold ${chip.color}`}>{val.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </CardHeader>
      </Card>

      {/* ── Front-and-Center Culinary Profile Suite ── */}
      <div className="grid md:grid-cols-2 gap-6">
        <AgentCulinaryPalateCard
          palateValues={palateValues}
          protocols={protocols}
          avoidedFoods={avoidedFoods}
          cookingAffinities={cookingAffinities}
        />
        <AgentEatingHabitsCard agent={agent} diningStyle={cookingAffinities.diningStyle} />
      </div>

      <AgentRecentActivityCard
        recentActivity={recentActivity}
        filteredActivity={filteredActivity}
        visibleActivity={visibleActivity}
        activityFilter={activityFilter}
        onFilterChange={setActivityFilter}
        showAllActivity={showAllActivity}
        onToggleShowAll={() => setShowAllActivity((prev) => !prev)}
        slug={slug}
        agentName={agent.name}
        firstName={firstName}
        onOpenChat={() => setIsChatOpen(true)}
      />

      <AgentEssenceAndWisdomGrid
        agent={agent}
        dominantElement={dominantElement}
        formattedPlacements={formattedPlacements}
        firstName={firstName}
        onOpenChat={() => setIsChatOpen(true)}
      />

      <AgentDiscoursesCard interactions={interactions} />

      {/* ── Recent Kitchen Actions / Artifacts (if any) ── */}
      {(artifacts.length > 0 || actions.length > 0) && (
        <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Culinary Record
            </CardTitle>
            <CardDescription className="text-xs text-white/50">Artifacts and alchemical actions in this kitchen</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {artifacts.map((artifact) => (
              <div
                key={artifact.id}
                className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 text-xs"
              >
                <div>
                  <p className="text-white font-medium">{artifact.title}</p>
                  <p className="text-white/50">{artifact.summary}</p>
                </div>
                <Badge variant="outline" className="text-[10px] text-white/40 uppercase">
                  {artifact.kind}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── Historical Alchemical Vessel & Cosmic Likeness Chamber ── */}
      <AgentVesselCard
        vessel={resolvedVessel}
        agentName={agent.name}
        dominantElement={dominantElement}
        accentColor={accent}
      />

      {/* ── Time Laboratory Commune Modal ── */}
      {isChatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-3xl border border-white/15 shadow-2xl bg-[#090912] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow"
                  style={{
                    background: `linear-gradient(135deg, ${accent}66, ${accent}cc)`,
                  }}
                >
                  {agent.appearance?.symbol ?? agent.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <span>Communing with {agent.name}</span>
                    <Badge variant="outline" className="text-[10px] bg-purple-500/10 text-purple-300 border-purple-500/30">
                      Live
                    </Badge>
                  </h3>
                  <p className="text-[10px] text-white/40 font-mono">Time Laboratory · {agent.title ?? "Perpetual Steward"}</p>
                </div>
              </div>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition-colors cursor-pointer"
                aria-label="Close Chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <PlanetaryAgentChat
                agent={{
                  id: slug,
                  name: agent.name,
                  description: agent.title ?? agent.personality?.core?.essence ?? "Historical Alchemist",
                  planetaryRuler: "Sun",
                  element: dominantElement,
                  consciousnessLevel: agent.consciousness?.level ?? "Master",
                  activationStrength: 100,
                  dignity: "Perpetual",
                }}
                {...(userId ? { userId } : {})}
                onClose={() => setIsChatOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
