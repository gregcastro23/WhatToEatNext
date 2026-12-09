import { ArrowRight } from "lucide-react";
import Link from "next/link";
import React from "react";
import { Badge } from "@/components/ui/badge";
import { narrateFeedEvent } from "@/lib/feed/eventNarration";
import { feedIdPath, feedVersionPath } from "@/lib/feed/safeFeedUrls";
import { upgradeLegacyEsotericReview } from "@/lib/recipes/historicalReviewUpgrade";
import type { RecentActivity } from "./AgentProfile";

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86_400 * 30) return `${Math.floor(diffSec / 86_400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function resolveActivityHref(
  meta: Record<string, unknown> | null,
  narrationHref?: string,
): string | undefined {
  const versionHref = feedVersionPath(meta?.versionPath, meta?.versionId);
  if (versionHref) return versionHref;
  if (meta?.mcpCatalog === false) return undefined;
  if (narrationHref) return narrationHref;
  const recipeId =
    (typeof meta?.recipeId === "string" && meta.recipeId) ||
    (typeof meta?.recipe_id === "string" && meta.recipe_id) ||
    undefined;
  return feedIdPath("/recipes", recipeId);
}

function resolveActivityTitle(
  meta: Record<string, unknown> | null,
  fallbackLabel: string,
): string {
  const versionName = typeof meta?.versionName === "string" ? meta.versionName : undefined;
  if (versionName) return versionName;
  const recipeName =
    (typeof meta?.recipeName === "string" && meta.recipeName) ||
    (typeof meta?.insightTitle === "string" && meta.insightTitle) ||
    (typeof meta?.title === "string" && meta.title) ||
    (typeof meta?.dishName === "string" && meta.dishName) ||
    undefined;
  return recipeName ?? fallbackLabel;
}

interface ActivityBadgesProps {
  isAdapted: boolean;
  isCritique: boolean;
  isTransmuted: boolean;
  verifiedRating: number | null;
  contentState: string | undefined;
}

function ActivityBadges({
  isAdapted,
  isCritique,
  isTransmuted,
  verifiedRating,
  contentState,
}: ActivityBadgesProps): React.ReactElement {
  return (
    <>
      {verifiedRating !== null && (
        <Badge
          variant="outline"
          className="text-[10px] bg-amber-500/15 border-amber-500/35 text-amber-200 py-0 tabular-nums whitespace-nowrap"
        >
          {"\u2605"} {verifiedRating}/5
        </Badge>
      )}
      {isAdapted && (
        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 border-emerald-500/30 text-emerald-300 py-0">
          Saved Adaptation
        </Badge>
      )}
      {isCritique && (
        <Badge variant="outline" className="text-[10px] bg-purple-500/10 border-purple-500/30 text-purple-300 py-0">
          Critique
        </Badge>
      )}
      {contentState === "curated" && (
        <Badge variant="outline" className="text-[10px] bg-blue-500/10 border-blue-500/30 text-blue-300 py-0">
          Curated
        </Badge>
      )}
      {contentState === "live" && (
        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 border-emerald-500/30 text-emerald-300 py-0">
          Live
        </Badge>
      )}
      {contentState === "gateway_degraded" && (
        <Badge variant="outline" className="text-[10px] bg-amber-500/10 border-amber-500/30 text-amber-300 py-0">
          Degraded
        </Badge>
      )}
      {isTransmuted && (
        <Badge variant="outline" className="text-[10px] bg-amber-500/10 border-amber-500/30 text-amber-300 py-0">
          Transmuted
        </Badge>
      )}
    </>
  );
}

function ActivityItemHeader({
  narration,
  href,
  displayTitle,
  badges,
  createdAt,
}: {
  narration: { icon: string; action: string };
  href: string | undefined;
  displayTitle: string;
  badges: React.ReactElement;
  createdAt: string;
}): React.ReactElement {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="text-base select-none">{narration.icon}</span>
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            {href ? (
              <Link
                href={href}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors flex items-center gap-1"
              >
                <span>{displayTitle}</span>
                <ArrowRight className="w-3 h-3 opacity-60" />
              </Link>
            ) : (
              <span className="text-xs font-medium text-white/90">
                {displayTitle}
              </span>
            )}
            {badges}
          </div>
          <p className="text-[11px] text-white/60">{narration.action}</p>
        </div>
      </div>
      <span className="text-[10px] text-white/40 font-mono shrink-0">
        {formatRelativeTime(createdAt)}
      </span>
    </div>
  );
}

function resolveActivityReviewText(
  meta: Record<string, unknown> | null,
): string | undefined {
  for (const key of ["review", "comment", "reflection", "insightContent"]) {
    const val = meta?.[key];
    if (typeof val === "string" && val.length > 0) return val;
  }
  return undefined;
}

function isCritiqueEvent(
  eventType: string,
  meta: Record<string, unknown> | null,
): boolean {
  const source = meta?.source;
  return (
    eventType === "recipe_review" ||
    source === "catalog_critique" ||
    source === "catalog_review"
  );
}

function resolveVerifiedRating(eventType: string, meta: Record<string, unknown> | null): number | null {
  if (eventType !== "recipe_review" || meta?.source !== "historical_reflection") return null;
  return typeof meta.rating === "number" && Number.isFinite(meta.rating) && meta.rating > 0 ? meta.rating : null;
}

export function RecentActivityItem({
  event,
  agentSlug,
  agentName,
}: {
  event: RecentActivity;
  agentSlug?: string;
  agentName?: string;
}): React.ReactElement {
  const meta = event.metadataPayload;
  const narration = narrateFeedEvent(event.eventType, meta);
  const href = resolveActivityHref(meta, narration.href);
  const displayTitle = resolveActivityTitle(meta, narration.label);
  const rawReviewText = resolveActivityReviewText(meta);
  const reviewText =
    rawReviewText && event.eventType === "recipe_review"
      ? upgradeLegacyEsotericReview({
          review: rawReviewText,
          recipeName: displayTitle,
          ...(agentSlug ? { agentSlug } : {}),
          ...(agentName ? { agentName } : {}),
        })
      : rawReviewText;
  const verifiedRating = resolveVerifiedRating(event.eventType, meta);

  return (
    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors space-y-2">
      <ActivityItemHeader
        narration={narration}
        href={href}
        displayTitle={displayTitle}
        createdAt={event.createdAt}
        badges={
          <ActivityBadges
            isAdapted={event.eventType === "recipe_adapted" || typeof meta?.versionId === "string"}
            isCritique={isCritiqueEvent(event.eventType, meta)}
            isTransmuted={event.eventType === "recipe_generation"}
            verifiedRating={verifiedRating}
            contentState={typeof meta?.contentState === "string" ? meta.contentState : undefined}
          />
        }
      />
      {reviewText && (
        <blockquote className="text-xs text-white/80 italic pl-3 border-l-2 border-purple-500/40 bg-white/[0.01] py-1 rounded-r leading-relaxed">
          &ldquo;{reviewText}&rdquo;
        </blockquote>
      )}
    </div>
  );
}

