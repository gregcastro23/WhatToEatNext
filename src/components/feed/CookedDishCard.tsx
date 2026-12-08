"use client";

/**
 * Cooked-it dish card — how a shared Work appears in the commons.
 *
 * Identity (PR 4): when the event actor is REVEALED (the identity resolver
 * says so), the real name + avatar head the card and the chart-persona
 * demotes to the signature line. When concealed (per-post anonymous / legacy
 * default), the original pure-persona rendering is unchanged.
 *
 * Engagement (PR 5): the bespoke single-spark button is replaced by
 * FeedEngagementBar — all five elemental reaction kinds, per-kind toggle, and
 * (from Commit 2) a comment toggle. The server anchors both invisible rewards
 * to the reaction row (reactor's feed_reaction, poster's work_resonated).
 */

import Link from "next/link";
import { type JSX } from "react";
import { FeedEngagementBar } from "@/components/feed/FeedEngagementBar";
import { feedIdPath, feedPhotoUrl } from "@/lib/feed/safeFeedUrls";

interface CookedCardMeta {
  recipeName?: string;
  recipeId?: string;
  rating?: number;
  persona?: string;
  signature?: string | null;
  transitLine?: string;
  photoUrl?: string | null;
  tableKey?: string | null;
}

interface CookedDishCardProps {
  eventId: string;
  createdAtLabel: string;
  meta: CookedCardMeta;
  /** Per-kind reaction counts (lowercase keys) from the feed payload. */
  reactionCounts?: Record<string, number>;
  /** The viewer's current reaction kinds (lowercase), from the bootstrap call. */
  viewerKinds?: string[];
  commentCount?: number;
  /** Real identity — pass ONLY when the feed event's actor is revealed. */
  actorId?: string;
  actorName?: string;
  actorImage?: string;
}

export function CookedDishCard({
  eventId,
  createdAtLabel,
  meta,
  reactionCounts,
  viewerKinds,
  commentCount,
  actorId,
  actorName,
  actorImage,
}: CookedDishCardProps): JSX.Element {
  const dish = meta.recipeName ?? "a dish";
  const recipeHref = feedIdPath("/recipes", meta.recipeId);
  const photoUrl = feedPhotoUrl(meta.photoUrl);

  // Revealed = real identity heads the card; persona joins the transit line.
  const revealed = Boolean(actorId && actorName);
  const personaLine = [meta.persona, meta.transitLine ?? "made under today's sky"]
    .filter(Boolean)
    .join(" · ");

  return (
    <div id={`event-${eventId}`} className="glass-card-premium rounded-2xl overflow-hidden border-white/8 hover:border-purple-500/20 transition-all scroll-mt-24">
      {photoUrl && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={photoUrl}
          alt={dish}
          loading="lazy"
          className="w-full max-h-72 object-cover border-b border-white/5"
        />
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="text-sm text-white/85">
              {revealed ? (
                <Link
                  href={`/profile/${actorId}`}
                  className="inline-flex items-center gap-2 align-middle font-bold text-white underline-offset-2 hover:underline hover:text-purple-200 mr-1"
                >
                  {actorImage && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={actorImage}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover border border-white/10"
                    />
                  )}
                  {actorName}
                </Link>
              ) : (
                <span className="font-bold text-purple-200">{meta.persona ?? "An alchemist of the kitchen"}</span>
              )}{" "}
              made{" "}
              {recipeHref ? (
                <Link href={recipeHref} className="font-semibold text-white underline decoration-purple-400/30 underline-offset-2 hover:text-purple-100">
                  {dish}
                </Link>
              ) : (
                <span className="font-semibold text-white">{dish}</span>
              )}
              {typeof meta.rating === "number" && meta.rating > 0 && (
                <span className="text-amber-300/90"> · {"★".repeat(Math.min(5, meta.rating))}</span>
              )}
            </p>
            <p className="text-[11px] text-white/40 mt-1 italic">
              {revealed ? personaLine : meta.transitLine ?? "made under today's sky"}
            </p>
          </div>
          {meta.signature && (
            <span className="shrink-0 text-[9px] font-black uppercase tracking-[0.14em] text-cyan-300/90 border border-cyan-500/25 rounded-full px-2.5 py-1">
              {meta.signature}
            </span>
          )}
        </div>

        <div className="mt-3">
          <FeedEngagementBar
            eventId={eventId}
            {...(reactionCounts ? { initialCounts: reactionCounts } : {})}
            {...(viewerKinds ? { viewerKinds } : {})}
            {...(commentCount !== undefined ? { commentCount } : {})}
            trailing={
              <>
                {meta.tableKey && (
                  <span className="text-[9px] font-mono uppercase tracking-widest text-purple-300/70">
                    {meta.tableKey.startsWith("full-moon") ? "🌕 Full Moon Feast" : "🌑 New Moon Table"}
                  </span>
                )}
                <span className="text-[10px] text-white/30 font-mono">{createdAtLabel}</span>
              </>
            }
          />
        </div>
      </div>
    </div>
  );
}
