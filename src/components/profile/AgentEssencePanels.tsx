"use client";

import { ArrowRight, History, MessageCircle, Quote, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import React from "react";
import type { RecentActivity } from "@/app/(alchm)/profile/[userId]/AgentProfile";
import { RecentActivityItem } from "@/app/(alchm)/profile/[userId]/RecentActivityItem";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CraftedAgentProfile } from "@/lib/agents/craftedAgentTypes";
import type { AgentInteraction } from "@/lib/agents/fetchAgentProfile";

export type ActivityFilter = "all" | "reviews" | "adaptations" | "insights";

const ACTIVITY_TABS: ReadonlyArray<{ id: ActivityFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "reviews", label: "Recipe Reviews" },
  { id: "adaptations", label: "Adaptations" },
  { id: "insights", label: "Insights" },
];

function ActivityFilterControls({
  hasActivity,
  activityFilter,
  onFilterChange,
}: {
  hasActivity: boolean;
  activityFilter: ActivityFilter;
  onFilterChange: (next: ActivityFilter) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasActivity && (
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-white/5 border border-white/10" role="group" aria-label="Filter culinary activity">
          {ACTIVITY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              aria-pressed={activityFilter === tab.id}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                activityFilter === tab.id ? "bg-amber-500/20 text-amber-200 border border-amber-500/35" : "text-white/55 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <Link href="/recipes" className="text-[11px] text-purple-300 hover:text-purple-200 flex items-center gap-1 font-medium transition-colors">
        <span>Browse Catalog</span>
        <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}

function EmptyActivityPrompt({ firstName, onOpenChat }: { firstName: string; onOpenChat: () => void }): React.JSX.Element {
  return (
    <div className="p-6 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-3">
      <p className="text-xs text-white/50 max-w-md mx-auto leading-relaxed">
        {firstName} has not yet critiqued a catalog recipe. Invite {firstName} to review any dish using the Historical Council on the recipe page, or commune directly below.
      </p>
      <div className="flex justify-center gap-2">
        <Button onClick={onOpenChat} size="sm" variant="outline" className="text-xs border-purple-500/30 text-purple-300 hover:bg-purple-500/10 cursor-pointer">
          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
          <span>Commune with {firstName}</span>
        </Button>
        <Button asChild size="sm" variant="ghost" className="text-xs text-white/70 hover:text-white">
          <Link href="/recipes"><span>Explore Recipes</span></Link>
        </Button>
      </div>
    </div>
  );
}

interface ActivityListProps {
  filteredActivity: RecentActivity[];
  visibleActivity: RecentActivity[];
  hasAnyActivity: boolean;
  showAllActivity: boolean;
  onToggleShowAll: () => void;
  slug: string;
  agentName: string;
  firstName: string;
  onOpenChat: () => void;
}

function ActivityListContent(p: ActivityListProps): React.JSX.Element {
  if (p.filteredActivity.length === 0) {
    return p.hasAnyActivity ? (
      <p className="text-xs text-white/50 text-center py-4">No entries match this filter yet.</p>
    ) : (
      <EmptyActivityPrompt firstName={p.firstName} onOpenChat={p.onOpenChat} />
    );
  }
  return (
    <>
      {p.visibleActivity.map((event) => (
        <RecentActivityItem key={event.id} event={event} agentSlug={p.slug} agentName={p.agentName} />
      ))}
      {p.filteredActivity.length > 8 && (
        <button type="button" onClick={p.onToggleShowAll} className="w-full py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-xs font-semibold text-white/75 transition-colors">
          {p.showAllActivity ? "Show fewer entries" : `Show all ${p.filteredActivity.length} entries`}
        </button>
      )}
    </>
  );
}

export function AgentRecentActivityCard(props: {
  recentActivity: RecentActivity[];
  filteredActivity: RecentActivity[];
  visibleActivity: RecentActivity[];
  activityFilter: ActivityFilter;
  onFilterChange: (next: ActivityFilter) => void;
  showAllActivity: boolean;
  onToggleShowAll: () => void;
  slug: string;
  agentName: string;
  firstName: string;
  onOpenChat: () => void;
}): React.JSX.Element {
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-serif text-white flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            Recent Culinary Reflections &amp; Activity
          </CardTitle>
          <CardDescription className="text-xs text-white/50">Recipe reviews, adaptations, and kitchen notes across the catalog</CardDescription>
        </div>
        <ActivityFilterControls hasActivity={props.recentActivity.length > 0} activityFilter={props.activityFilter} onFilterChange={props.onFilterChange} />
      </CardHeader>
      <CardContent className="space-y-3">
        <ActivityListContent {...props} hasAnyActivity={props.recentActivity.length > 0} />
      </CardContent>
    </Card>
  );
}

function EssenceField({ label, text, italic }: { label: string; text: string | undefined; italic?: boolean }): React.JSX.Element | null {
  if (!text) return null;
  return (
    <div>
      <span className="text-xs text-white/40 block mb-1 uppercase tracking-wider font-mono">{label}</span>
      <p className={italic ? "text-white/70 text-xs italic leading-relaxed" : "text-white/80 leading-relaxed"}>{text}</p>
    </div>
  );
}

function EssenceCard({ agent, dominantElement, formattedPlacements }: { agent: CraftedAgentProfile; dominantElement: string; formattedPlacements: string[] }): React.JSX.Element {
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-purple-400" />
          Essence &amp; Natal Placements
        </CardTitle>
        <CardDescription className="text-xs text-white/50">Philosophical profile and chart placements powering culinary affinity</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <EssenceField label="Essence" text={agent.personality?.core?.essence} />
        <EssenceField label="Expression" text={agent.personality?.core?.expression} />
        <EssenceField label="Specialty" text={agent.abilities?.specialty} />
        <EssenceField label="Synthesis" text={agent.synthesis} italic />
        <div className="pt-2 border-t border-white/5">
          <span className="text-xs text-white/40 block mb-2 uppercase tracking-wider font-mono">Natal Chart Placements</span>
          {formattedPlacements.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {formattedPlacements.slice(0, 8).map((placement) => (
                <Badge key={placement} variant="outline" className="bg-purple-500/10 text-purple-200 border-purple-500/25 text-xs">{placement}</Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-white/55">Aligned with the {dominantElement} element ({agent.consciousness?.level ?? "Master"} tier).</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DiscourseWisdomCard({ agent }: { agent: CraftedAgentProfile }): React.JSX.Element {
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif text-white flex items-center gap-2">
          <Quote className="w-4 h-4 text-blue-400" />
          Discourse &amp; Wisdom
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {agent.quotes?.map((quote) => (
          <blockquote key={quote} className="border-l-2 border-purple-500/50 pl-4 py-1 text-xs text-white/75 italic">&ldquo;{quote}&rdquo;</blockquote>
        ))}
        {agent.coreBeliefs && agent.coreBeliefs.length > 0 && (
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-white/70 pt-2">
            {agent.coreBeliefs.slice(0, 5).map((belief) => (
              <li key={belief}>{belief}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function AlchemicalKitchenNotesCard({ agentName, firstName, onOpenChat }: { agentName: string; firstName: string; onOpenChat: () => void }): React.JSX.Element {
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          Alchemical Kitchen Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-xs text-white/70 leading-relaxed">
        <p>
          {agentName} evaluates recipes on <span className="text-amber-300 font-semibold">alchm.kitchen</span> through ingredient harmony, seasonal pacing, and historical culinary discipline.
        </p>
        <Button onClick={onOpenChat} variant="outline" size="sm" className="border-purple-500/30 text-purple-200 hover:bg-purple-500/15 cursor-pointer">
          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
          <span>Ask {firstName} for a custom pairing</span>
        </Button>
      </CardContent>
    </Card>
  );
}

export function AgentEssenceAndWisdomGrid({ agent, dominantElement, formattedPlacements, firstName, onOpenChat }: { agent: CraftedAgentProfile; dominantElement: string; formattedPlacements: string[]; firstName: string; onOpenChat: () => void }): React.JSX.Element {
  const hasWisdom = (agent.quotes?.length ?? 0) > 0 || (agent.coreBeliefs?.length ?? 0) > 0;
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <EssenceCard agent={agent} dominantElement={dominantElement} formattedPlacements={formattedPlacements} />
      {hasWisdom ? <DiscourseWisdomCard agent={agent} /> : <AlchemicalKitchenNotesCard agentName={agent.name} firstName={firstName} onOpenChat={onOpenChat} />}
    </div>
  );
}

export function AgentDiscoursesCard({ interactions }: { interactions: AgentInteraction[] }): React.JSX.Element | null {
  if (interactions.length === 0) return null;
  return (
    <Card className="glass-card-premium border-white/10 bg-black/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif text-white flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-purple-400" />
          Recent Discourses
        </CardTitle>
        <CardDescription className="text-xs text-white/50">Conversations across the Time Laboratory and culinary commons</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {interactions.slice(0, 6).map((interaction) => (
          <div key={interaction.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-[10px] bg-purple-500/10 border-purple-500/30 text-purple-200">
                  {interaction.kind === "agent_to_agent" ? "Agent-to-Agent" : "Agent-to-User"}
                </Badge>
                {interaction.counterparty.name && <span className="text-xs text-white/60">with {interaction.counterparty.name}</span>}
              </div>
              <p className="text-xs font-semibold text-white">{interaction.topic}</p>
              <p className="text-xs text-white/60 italic line-clamp-2">&ldquo;{interaction.messagePreview}&rdquo;</p>
            </div>
            <a href={interaction.chatThread} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-purple-300 hover:text-purple-200 whitespace-nowrap shrink-0">
              View Thread →
            </a>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
