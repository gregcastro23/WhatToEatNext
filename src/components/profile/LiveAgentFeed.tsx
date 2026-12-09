"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { agentChatUrl } from "@/lib/agents/agentChatUrl";
import { ELEMENT_COLORS } from "@/lib/elementColors";
import { narrateFeedEvent } from "@/lib/feed/eventNarration";
import { feedIdPath } from "@/lib/feed/safeFeedUrls";
import { _logger } from "@/lib/logger";
import { upgradeLegacyEsotericReview } from "@/lib/recipes/historicalReviewUpgrade";
import { isProfileFeedResponse } from "@/types";
import type { ProfileFeedEvent } from "@/types";
import { isObject } from "@/utils/typeGuards";

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86_400)}d ago`;
}

interface SignaturePlacement {
  planet?: string;
  sign?: string;
  degree?: number;
}

interface PlanetarySignature {
  planetaryHour?: string;
  planetaryDay?: string;
  dominantPlanet?: string;
  dominantSign?: string;
  dominantElement?: string;
  sacredStat?: string;
  natalPositions?: SignaturePlacement[];
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function isSignaturePlacement(value: unknown): value is SignaturePlacement {
  return (
    isObject(value) &&
    (value.planet === undefined || typeof value.planet === "string") &&
    (value.sign === undefined || typeof value.sign === "string") &&
    (value.degree === undefined || typeof value.degree === "number")
  );
}

function getPlanetarySignature(
  metadata: Record<string, unknown> | null,
): PlanetarySignature | null {
  const signature = metadata?.planetarySignature;
  if (!isObject(signature)) return null;

  const res: PlanetarySignature = {};
  const hour = optionalString(signature.planetaryHour);
  if (hour) res.planetaryHour = hour;
  const day = optionalString(signature.planetaryDay);
  if (day) res.planetaryDay = day;
  const planet = optionalString(signature.dominantPlanet);
  if (planet) res.dominantPlanet = planet;
  const sign = optionalString(signature.dominantSign);
  if (sign) res.dominantSign = sign;
  const element = optionalString(signature.dominantElement);
  if (element) res.dominantElement = element;
  const stat = optionalString(signature.sacredStat);
  if (stat) res.sacredStat = stat;
  if (Array.isArray(signature.natalPositions)) {
    res.natalPositions = signature.natalPositions.filter(isSignaturePlacement);
  }
  return res;
}

function formatPlacement(placement: SignaturePlacement): string | null {
  if (!placement.planet) return null;
  const degree =
    typeof placement.degree === "number"
      ? `${placement.degree.toFixed(1)}°`
      : "";
  const sign = placement.sign ? ` ${placement.sign}` : "";
  return `${placement.planet} ${degree}${sign}`.trim();
}

async function fetchProfileFeedEvents(
  url: string,
): Promise<ProfileFeedEvent[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Feed request failed with status ${response.status}`);
  }

  const data: unknown = await response.json();
  if (!isProfileFeedResponse(data)) {
    throw new Error("Feed response did not match the expected contract");
  }
  if (!data.success) {
    throw new Error(data.message ?? "Feed request failed");
  }
  return data.events;
}

function EventSignatureBox({
  signature,
  natalPlacements,
}: {
  signature: ReturnType<typeof getPlanetarySignature>;
  natalPlacements: string[];
}): React.JSX.Element | null {
  if (!signature) return null;
  return (
    <div
      className={`mt-3 rounded-xl border px-3 py-2 ${
        ELEMENT_COLORS[signature.dominantElement ?? ""] ??
        "border-amber-400/15 bg-amber-500/10 text-amber-100/75"
      }`}
    >
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold uppercase tracking-wider">
        {(signature.planetaryHour ?? signature.dominantPlanet) && (
          <span>Hour {signature.planetaryHour ?? signature.dominantPlanet}</span>
        )}
        {signature.planetaryDay && <span>Day {signature.planetaryDay}</span>}
        {signature.sacredStat && <span>{signature.sacredStat}</span>}
        {signature.dominantElement && <span>{signature.dominantElement}</span>}
      </div>
      {natalPlacements.length > 0 && (
        <p className="mt-1.5 text-xs leading-relaxed opacity-80">
          Natal signature: {natalPlacements.join(" · ")}
        </p>
      )}
    </div>
  );
}

function EventCardBody({
  profileHref,
  displayName,
  narration,
  excerpt,
  event,
  signature,
  natalPlacements,
}: {
  profileHref: string | null;
  displayName: string;
  narration: ReturnType<typeof narrateFeedEvent>;
  excerpt: string | null;
  event: ProfileFeedEvent;
  signature: ReturnType<typeof getPlanetarySignature>;
  natalPlacements: string[];
}): React.JSX.Element {
  return (
    <div className="flex-1 min-w-0">
      <p className="text-sm text-white/80">
        {profileHref ? (
          <Link href={profileHref} className="font-bold mr-1 text-amber-300 hover:underline underline-offset-2">{displayName}</Link>
        ) : (
          <span className="font-bold mr-1">{displayName}</span>
        )}
        {narration.href ? (
          <Link href={narration.href} className="text-white/80 hover:text-white underline decoration-purple-400/30 underline-offset-2">{narration.action}</Link>
        ) : (
          <span className="text-white/60">{narration.action}</span>
        )}
      </p>
      {excerpt && <p className="mt-2 text-xs text-white/75 leading-relaxed border-l-2 border-amber-400/35 pl-3">{excerpt}</p>}
      <div className="flex items-center gap-3 mt-2">
        <span className="text-[10px] text-white/30 font-mono">{formatRelativeTime(event.createdAt)}</span>
        {event.actorIsAgent && event.actorSlug && (
          <a href={agentChatUrl(event.actorSlug)} target="_blank" rel="noopener noreferrer" className="text-[10px] text-amber-300/70 hover:text-amber-200 uppercase tracking-wider font-bold">
            Chat with Agent ✦
          </a>
        )}
      </div>
      <EventSignatureBox signature={signature} natalPlacements={natalPlacements} />
    </div>
  );
}

function renderEventCard(event: ProfileFeedEvent, userId: string): React.JSX.Element {
  const signature = event.actorIsAgent ? getPlanetarySignature(event.metadataPayload) : null;
  const natalPlacements = signature?.natalPositions?.map(formatPlacement).filter((p): p is string => Boolean(p)).slice(0, 4) ?? [];
  const narration = narrateFeedEvent(event.eventType, event.metadataPayload);
  const displayName = event.actorName ?? "They";
  const profileTarget = event.actorSlug ?? (userId || null);
  const profileHref =
    displayName !== "Anonymous Alchemist" ? (feedIdPath("/profile", profileTarget) ?? null) : null;
  const excerpt = extractEventExcerpt(event);
  return (
    <motion.div
      key={event.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card-premium rounded-2xl p-5 transition-all flex items-start gap-4 ${
        event.actorIsAgent ? "border-amber-500/20 hover:border-amber-400/35" : "border-white/8 hover:border-purple-500/20"
      }`}
    >
      <div className="w-10 h-10 rounded-full glass-base flex items-center justify-center text-xl shrink-0 border border-white/5 overflow-hidden">
        {event.actorImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={event.actorImage} alt="Avatar" className="w-full h-full object-cover" />
        ) : (
          narration.icon
        )}
      </div>
      <EventCardBody profileHref={profileHref} displayName={displayName} narration={narration} excerpt={excerpt} event={event} signature={signature} natalPlacements={natalPlacements} />
    </motion.div>
  );
}

function extractEventExcerpt(event: ProfileFeedEvent): string | null {
  const meta = event.metadataPayload;
  if (!meta) return null;
  for (const key of ["review", "comment", "reflection", "insightContent"]) {
    const val = meta[key];
    if (typeof val === "string" && val.trim().length > 0) {
      if (event.actorIsAgent && event.eventType === "recipe_review") {
        const recipeName = typeof meta.recipeName === "string" ? meta.recipeName : undefined;
        return upgradeLegacyEsotericReview({
          review: val,
          ...(recipeName ? { recipeName } : {}),
          ...(event.actorSlug ? { agentSlug: event.actorSlug } : {}),
          ...(event.actorName ? { agentName: event.actorName } : {}),
        });
      }
      return val.trim();
    }
  }
  return null;
}

function useLiveFeedPoll(
  userId: string,
  initialEvents: ProfileFeedEvent[],
): { events: ProfileFeedEvent[]; loadingMore: boolean; hasMore: boolean; loadMore: () => Promise<void> } {
  const [events, setEvents] = useState<ProfileFeedEvent[]>(initialEvents);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialEvents.length >= 20);
  const refreshEvents = useCallback(async (): Promise<void> => {
    try {
      const next = await fetchProfileFeedEvents(`/api/users/${userId}/feed?limit=20`);
      setEvents(next);
      setHasMore(next.length >= 20);
    } catch (e) {
      _logger.error("[LiveAgentFeed] Failed to refresh events", e);
    }
  }, [userId]);
  const loadMore = async (): Promise<void> => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchProfileFeedEvents(`/api/users/${userId}/feed?limit=20&offset=${events.length}`);
      if (next.length > 0) setEvents((prev) => [...prev, ...next]);
      setHasMore(next.length >= 20);
    } catch (e) {
      _logger.error("[LiveAgentFeed] Failed to load more events", e);
    } finally {
      setLoadingMore(false);
    }
  };
  useEffect(() => {
    const id = window.setInterval(() => {
      refreshEvents().catch((e) => _logger.warn("[LiveAgentFeed] Poll tick failed", e));
    }, 30_000);
    return (): void => window.clearInterval(id);
  }, [refreshEvents]);
  return { events, loadingMore, hasMore, loadMore };
}

export function LiveAgentFeed({ userId, initialEvents }: { userId: string; initialEvents: ProfileFeedEvent[] }): React.JSX.Element {
  const { events, loadingMore, hasMore, loadMore } = useLiveFeedPoll(userId, initialEvents);
  if (events.length === 0) {
    return (
      <div className="glass-card-premium rounded-3xl p-10 text-center border-white/8">
        <p className="text-white/40">No recorded actions yet.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <AnimatePresence>{events.map((event) => renderEventCard(event, userId))}</AnimatePresence>
      {hasMore && (
        <div className="pt-4 flex justify-center">
          <button onClick={() => { loadMore().catch((e) => _logger.warn("[LiveAgentFeed] Load more failed", e)); }} disabled={loadingMore} className="px-6 py-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/60 text-xs font-bold uppercase tracking-widest transition-colors disabled:opacity-50">
            {loadingMore ? "Loading..." : "Load More Actions"}
          </button>
        </div>
      )}
    </div>
  );
}
