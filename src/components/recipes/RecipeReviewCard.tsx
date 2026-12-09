"use client";

import Link from "next/link";
import React from "react";

const LONG_REVIEW_CHAR_THRESHOLD = 260;

export interface ReviewCardProps {
  id: string;
  authorName: string;
  profileHref: string | null;
  roleLabel: string;
  isAgent: boolean;
  rating: number | null;
  fallbackBadge: string;
  body: string;
  postedAt: string;
  expanded: boolean;
  onToggleExpand: (id: string) => void;
}

function formatRelativeDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86_400 * 30) return `${Math.floor(diffSec / 86_400)}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function authorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return (parts[0]?.charAt(0) ?? "A").toUpperCase();
  return `${parts[0]?.charAt(0) ?? ""}${parts[parts.length - 1]?.charAt(0) ?? ""}`.toUpperCase();
}

function ReviewRatingBadge({ rating, fallbackBadge }: { rating: number | null; fallbackBadge: string }): React.JSX.Element {
  if (typeof rating === "number" && rating > 0) {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-xs text-amber-200 font-semibold tabular-nums">
        <span className="text-amber-400">{"\u2605"}</span> {rating}/5
      </span>
    );
  }
  return (
    <span className="inline-block whitespace-nowrap text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300/80 border border-amber-500/20 font-medium">
      {fallbackBadge}
    </span>
  );
}

function ReviewAuthorMeta({
  roleLabel,
  isAgent,
  dateLabel,
  profileHref,
}: {
  roleLabel: string;
  isAgent: boolean;
  dateLabel: string;
  profileHref: string | null;
}): React.JSX.Element {
  const badgeStyle = isAgent
    ? "bg-amber-500/15 text-amber-200 border-amber-500/30"
    : "bg-white/5 text-white/65 border-white/15";
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-1">
      <span className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider leading-none border ${badgeStyle}`}>
        {roleLabel}
      </span>
      {dateLabel && <span className="text-[10px] text-white/40 whitespace-nowrap">{dateLabel}</span>}
      {profileHref && isAgent && (
        <Link href={profileHref} className="text-[10px] text-amber-300/75 hover:text-amber-200 whitespace-nowrap font-medium">
          Palate &amp; Habits →
        </Link>
      )}
    </div>
  );
}

function ReviewCardHeader({
  authorName,
  profileHref,
  roleLabel,
  isAgent,
  rating,
  fallbackBadge,
  dateLabel,
}: {
  authorName: string;
  profileHref: string | null;
  roleLabel: string;
  isAgent: boolean;
  rating: number | null;
  fallbackBadge: string;
  dateLabel: string;
}): React.JSX.Element {
  const avatarTone = isAgent ? "bg-amber-500/15 border-amber-400/35 text-amber-200" : "bg-purple-500/15 border-purple-400/30 text-purple-200";
  return (
    <header className="flex items-start justify-between gap-2.5">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span aria-hidden="true" className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold border ${avatarTone}`}>
          {authorInitials(authorName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {profileHref ? (
              <Link href={profileHref} className="text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors truncate underline-offset-2 hover:underline" title={`View ${authorName}'s culinary profile`}>
                {authorName}
              </Link>
            ) : (
              <span className="text-sm font-semibold text-white/80 truncate">{authorName}</span>
            )}
          </div>
          <ReviewAuthorMeta roleLabel={roleLabel} isAgent={isAgent} dateLabel={dateLabel} profileHref={profileHref} />
        </div>
      </div>
      <div className="shrink-0"><ReviewRatingBadge rating={rating} fallbackBadge={fallbackBadge} /></div>
    </header>
  );
}

export function RecipeReviewCard({
  id,
  authorName,
  profileHref,
  roleLabel,
  isAgent,
  rating,
  fallbackBadge,
  body,
  postedAt,
  expanded,
  onToggleExpand,
}: ReviewCardProps): React.JSX.Element {
  const isLong = body.length > LONG_REVIEW_CHAR_THRESHOLD;
  const displayBody = isLong && !expanded ? `${body.slice(0, LONG_REVIEW_CHAR_THRESHOLD).trimEnd()}…` : body;
  const cardTone = isAgent
    ? "bg-amber-500/[0.06] border-amber-500/20 hover:border-amber-400/35"
    : "bg-white/[0.04] border-white/10 hover:border-white/20";

  return (
    <li className="list-none">
      <article className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${cardTone}`}>
        <ReviewCardHeader
          authorName={authorName}
          profileHref={profileHref}
          roleLabel={roleLabel}
          isAgent={isAgent}
          rating={rating}
          fallbackBadge={fallbackBadge}
          dateLabel={formatRelativeDate(postedAt)}
        />
        <p className="text-[13px] text-white/85 leading-relaxed break-words">{displayBody}</p>
        {isLong && (
          <footer className="pt-0.5">
            <button type="button" onClick={() => onToggleExpand(id)} aria-expanded={expanded} className="text-[11px] font-semibold text-amber-300/85 hover:text-amber-200 transition-colors">
              {expanded ? "Show less" : "Read more"}
            </button>
          </footer>
        )}
      </article>
    </li>
  );
}
