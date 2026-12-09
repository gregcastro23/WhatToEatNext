"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { readJson } from "@/lib/api/json";
import { revealPracticeReward } from "@/lib/economy/practiceClient";
import { upgradeLegacyEsotericReview } from "@/lib/recipes/historicalReviewUpgrade";
import {
  type CommunityTip,
  CommunityTipsResponseSchema,
  PersistResponseSchema,
  RecipeHistoryResponseSchema,
  type RecipeReflectionItem,
  RecipeSocialResponseSchema,
  ShareResponseSchema,
} from "@/lib/validation/socialResponseSchemas";
import type { Recipe } from "@/types/recipe";
import { createLogger } from "@/utils/logger";
import { RecipeAgentCouncil } from "./RecipeAgentCouncil";
import { RecipeReviewCard } from "./RecipeReviewCard";

const logger = createLogger("SocialSection");
const STORAGE_PREFIX = "alchm:recipe-social:v1:";
const COLLAPSED_REVIEW_LIST_COUNT = 3;

interface LocalSocialState {
  madeIt: boolean;
  rating: number;           // 0–5
  review: string;
  photoDataUrl?: string;    // base64 preview only
}

const DEFAULT: LocalSocialState = { madeIt: false, rating: 0, review: "" };

function readLocalState(recipeId: string): LocalSocialState {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + recipeId);
    return raw ? { ...DEFAULT, ...JSON.parse(raw) as Partial<LocalSocialState> } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function writeLocalState(recipeId: string, state: LocalSocialState): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + recipeId, JSON.stringify(state));
  } catch (err) {
    logger.warn("social state write failed:", err);
  }
}

// RecipeReviewCard extracted to ./RecipeReviewCard.tsx

interface Props {
  recipeId: string;
  /** Enables the share-to-commons offer on cooked dishes. */
  recipeName?: string;
  /** Optional full recipe object so read-time upgrader can reference dish ingredients. */
  recipe?: Recipe;
}

export function SocialSection({ recipeId, recipeName, recipe }: Props): React.JSX.Element {
  const { data: session, status } = useSession();
  const isAuthed = status === "authenticated";

  const [state, setState] = useState<LocalSocialState>(DEFAULT);
  const [hydrated, setHydrated] = useState(false);
  const [madeCount, setMadeCount] = useState<number>(0);
  const [tips, setTips] = useState<CommunityTip[]>([]);
  const [agentReflections, setAgentReflections] = useState<RecipeReflectionItem[]>([]);
  const [tipsRefresh, setTipsRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "sharing" | "shared">("idle");
  const [showAllCouncil, setShowAllCouncil] = useState(false);
  const [showAllTips, setShowAllTips] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      if (window.localStorage.getItem(`alchm:cooked-shared:${recipeId}`)) setShareState("shared");
    } catch {
      /* private mode */
    }
  }, [recipeId]);

  const toggleCardExpanded = (id: string): void => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // The moment of pride: cooked + photographed → one-tap offer to post the
  // dish card (chart-persona identity, never a real name) to the commons.
  const shareToCommons = async (): Promise<void> => {
    if (!recipeName || !state.photoDataUrl || shareState !== "idle") return;
    setShareState("sharing");
    try {
      const res = await fetch("/api/feed/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareType: "cooked",
          payload: {
            recipeName,
            recipeId,
            rating: state.rating || undefined,
            photoDataUrl: state.photoDataUrl,
          },
        }),
      });
      const json = await readJson(res, { parse: ShareResponseSchema.parse });
      if (json.success) {
        setShareState("shared");
        try {
          window.localStorage.setItem(`alchm:cooked-shared:${recipeId}`, "1");
        } catch {
          /* private mode */
        }
      } else {
        setShareState("idle");
      }
    } catch {
      setShareState("idle");
    }
  };

  // Debounce review saves so each keystroke doesn't POST.
  const reviewDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial load: pull remote state when authed; otherwise localStorage.
  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      // Always keep a local snapshot as instant fallback.
      const local = readLocalState(recipeId);
      if (!cancelled) setState(local);

      if (status === "loading") return;

      try {
        const res = await fetch(`/api/users/me/recipes/${encodeURIComponent(recipeId)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = await readJson(res, { parse: RecipeSocialResponseSchema.parse });
        if (cancelled) return;
        if (data.authenticated) {
          const remote: LocalSocialState = {
            madeIt: !!data.madeIt,
            rating: typeof data.rating === "number" ? data.rating : 0,
            review: typeof data.review === "string" ? data.review : "",
            ...(local.photoDataUrl !== undefined ? { photoDataUrl: local.photoDataUrl } : {}),
          };
          setState(remote);
          writeLocalState(recipeId, remote);
        }
        if (typeof data.madeCount === "number") setMadeCount(data.madeCount);
      } catch (err) {
        logger.warn("social load failed, using localStorage:", err);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }
    load().catch(() => {});
    return (): void => {
      cancelled = true;
    };
  }, [recipeId, status]);

  // Community tips & historical agent reflections
  useEffect(() => {
    let cancelled = false;
    async function loadTips(): Promise<void> {
      const encoded = encodeURIComponent(recipeId);
      const [tipsRes, historyRes] = await Promise.allSettled([
        fetch(`/api/recipes/${encoded}/community-tips`, { cache: "no-store" }),
        fetch(`/api/recipes/${encoded}/history?authorType=agent&limit=10`, { cache: "no-store" }),
      ]);

      const isActive = (): boolean => !cancelled;
      if (isActive() && tipsRes.status === "fulfilled" && tipsRes.value.ok) {
        try {
          const data = await readJson(tipsRes.value, { parse: CommunityTipsResponseSchema.parse });
          if (isActive() && Array.isArray(data.tips)) setTips(data.tips);
        } catch {
          // silent — community tips are non-critical
        }
      }

      if (isActive() && historyRes.status === "fulfilled" && historyRes.value.ok) {
        try {
          const hist = await readJson(historyRes.value, { parse: RecipeHistoryResponseSchema.parse });
          if (isActive() && Array.isArray(hist.items)) setAgentReflections(hist.items);
        } catch {
          // silent — historical reflections are non-critical
        }
      }
    }
    loadTips().catch(() => {});
    return (): void => {
      cancelled = true;
    };
  }, [recipeId, tipsRefresh]);

  async function persistRemote(next: LocalSocialState): Promise<void> {
    if (!isAuthed) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/users/me/recipes/${encodeURIComponent(recipeId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          madeIt: next.madeIt,
          rating: next.rating,
          review: next.review,
        }),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = await readJson(res, { parse: PersistResponseSchema.parse });
      if (typeof data.madeCount === "number") setMadeCount(data.madeCount);
      // A genuine first "I made this" quietly earns — the server decides; we
      // just hand the moment to the global delight host.
      if (data.reward && typeof data.reward.amount === "number" && data.reward.amount > 0) {
        revealPracticeReward(data.reward);
      }
    } catch (err) {
      logger.warn("social save failed (cached locally):", err);
    } finally {
      setSaving(false);
    }
  }

  const update = (partial: Partial<LocalSocialState>, opts?: { debounceRemote?: boolean }): void => {
    setState((curr) => {
      const next = { ...curr, ...partial };
      writeLocalState(recipeId, next);

      if (isAuthed) {
        if (opts?.debounceRemote) {
          if (reviewDebounce.current) clearTimeout(reviewDebounce.current);
          reviewDebounce.current = setTimeout(() => {
            persistRemote(next).catch(() => {});
          }, 600);
        } else {
          persistRemote(next).catch(() => {});
        }
      }
      return next;
    });
  };

  // Optimistic made-count adjustment for unauthed users so they see +1 feedback.
  const displayedMadeCount = useMemo((): number => {
    if (isAuthed) return madeCount;
    return madeCount + (state.madeIt ? 1 : 0);
  }, [isAuthed, madeCount, state.madeIt]);

  const councilAverage = useMemo((): string | null => {
    const scored = agentReflections
      .map((item) => item.score)
      .filter((s): s is number => typeof s === "number" && s > 0);
    if (scored.length === 0) return null;
    const avg = scored.reduce((sum, s) => sum + s, 0) / scored.length;
    return (Math.round(avg * 10) / 10).toFixed(1);
  }, [agentReflections]);

  const visibleReflections = showAllCouncil
    ? agentReflections
    : agentReflections.slice(0, COLLAPSED_REVIEW_LIST_COUNT);

  const visibleTips = showAllTips
    ? tips
    : tips.slice(0, COLLAPSED_REVIEW_LIST_COUNT);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (): void => {
      if (typeof reader.result === "string") {
        update({ photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = (): void => {
    setState((curr) => {
      const { photoDataUrl: _removed, ...rest } = curr;
      writeLocalState(recipeId, rest);
      if (isAuthed) {
        persistRemote(rest).catch(() => {});
      }
      return rest;
    });
  };

  if (!hydrated) {
    return (
      <div className="glass-card-premium rounded-2xl border border-white/8 p-6">
        <div className="h-5 w-32 bg-white/5 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="glass-card-premium rounded-2xl border border-white/8 p-6 space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-300 flex items-center gap-2">
            <span className="not-italic text-xl">{"\u{1F465}"}</span>
            Community
          </h2>
          <p className="text-xs text-white/60 mt-1">
            <span className="text-amber-300 font-semibold">{displayedMadeCount}</span>{" "}
            {displayedMadeCount === 1 ? "cook has" : "cooks have"} made this recipe
          </p>
        </div>
        <button
          type="button"
          onClick={() => { update({ madeIt: !state.madeIt }); }}
          disabled={saving}
          className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors disabled:opacity-60 ${
            state.madeIt
              ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-200 hover:bg-amber-500/20"
          }`}
        >
          {state.madeIt ? "\u2713 You made this" : "I made this!"}
        </button>
      </div>

      {!isAuthed && (
        <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white/70">
          <Link href="/login" className="text-amber-300 hover:text-amber-200 font-semibold">
            Sign in
          </Link>{" "}
          to save your notes across devices. For now they live on this device only.
        </div>
      )}

      {/* Rating */}
      <div>
        <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Your rating</h3>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= state.rating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={state.rating === star}
                onClick={() => { update({ rating: state.rating === star ? 0 : star }); }}
                className={`text-2xl transition-transform hover:scale-110 ${filled ? "text-amber-400" : "text-white/20 hover:text-amber-500/60"}`}
              >
                {"\u2605"}
              </button>
            );
          })}
          {state.rating > 0 && (
            <span className="ml-2 text-xs text-white/50">{state.rating}/5</span>
          )}
        </div>
      </div>

      {/* Review */}
      <div>
        <label htmlFor="review" className="block text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Short review</label>
        <textarea
          id="review"
          value={state.review}
          onChange={(e) => { update({ review: e.target.value.slice(0, 500) }, { debounceRemote: true }); }}
          placeholder={isAuthed ? "How did it turn out?" : "How did it turn out? (stored locally)"}
          rows={3}
          className="w-full glass-card-premium border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-amber-500/50 resize-none"
        />
        <p className="text-xs text-white/40 mt-1 text-right">{state.review.length}/500</p>
      </div>

      {/* Photo */}
      <div>
        <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Your photo</h3>
        {state.photoDataUrl ? (
          <div className="relative inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={state.photoDataUrl} alt="Your upload" className="rounded-lg max-h-48 border border-white/10" />
            <button
              type="button"
              onClick={clearPhoto}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white/80 hover:text-rose-300 text-xs"
              aria-label="Remove photo"
            >
              &#x2715;
            </button>
          </div>
        ) : null}
        {state.photoDataUrl && isAuthed && state.madeIt && recipeName && (
          <div className="mt-3">
            {shareState === "shared" ? (
              <p className="text-xs text-emerald-300/90">✨ Shared to the commons — your work cooks under its own stars now.</p>
            ) : (
              <button
                type="button"
                onClick={() => { shareToCommons().catch(() => {}); }}
                disabled={shareState === "sharing"}
                className="px-4 py-2 rounded-xl text-sm font-medium border bg-purple-500/10 border-purple-500/30 text-purple-200 hover:bg-purple-500/20 transition-colors disabled:opacity-60"
              >
                {shareState === "sharing" ? "Sharing…" : "Share to the commons ✨"}
              </button>
            )}
            <p className="text-[10px] text-white/35 mt-1.5">
              Posts appear under your chart-persona — never your name.
            </p>
          </div>
        )}
        {!state.photoDataUrl && (
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-white/5 border border-dashed border-white/15 text-sm text-white/60 hover:text-amber-200 hover:border-amber-500/40 cursor-pointer transition-colors">
            <span className="text-lg">{"\u{1F4F7}"}</span>
            Add a photo
            <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
          </label>
        )}
        <p className="text-xs text-white/40 mt-1 italic">Photo stored locally on your device.</p>
      </div>

      {/* On-Demand Historical Agent Council Critique */}
      <RecipeAgentCouncil
        recipeId={recipeId}
        {...(recipeName ? { recipeName } : {})}
        onCritiquePublished={() => setTipsRefresh((current) => current + 1)}
      />

      {/* Historical agent ratings & reflections from recipe_reflections */}
      {agentReflections.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider">
              Historical Council Ratings &amp; Notes
            </h3>
            {councilAverage && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 text-[11px] font-semibold text-amber-200 tabular-nums">
                <span className="text-amber-400">{"\u2605"}</span> {councilAverage} avg ({agentReflections.length})
              </span>
            )}
          </div>
          <p className="text-[11px] text-white/45">
            Click any reviewer to explore their culinary palate, staples, and eating habits.
          </p>
          <ul className="space-y-2.5">
            {visibleReflections.map((refItem) => {
              const authorSlugOrId = refItem.author.slug ?? refItem.author.id;
              const authorHref = authorSlugOrId ? `/profile/${encodeURIComponent(authorSlugOrId)}` : null;
              const upgradedBody = upgradeLegacyEsotericReview({
                review: refItem.review,
                ...(recipeName ? { recipeName } : {}),
                ...(refItem.author.slug ? { agentSlug: refItem.author.slug } : {}),
                agentName: refItem.author.name,
                ...(recipe ? { recipe } : {}),
              });

              return (
                <RecipeReviewCard
                  key={refItem.id}
                  id={`council-${refItem.id}`}
                  authorName={refItem.author.name}
                  profileHref={authorHref}
                  roleLabel="Historical Agent"
                  isAgent
                  rating={typeof refItem.score === "number" && refItem.score > 0 ? refItem.score : null}
                  fallbackBadge="Council Critique"
                  body={upgradedBody}
                  postedAt={refItem.createdAt}
                  expanded={!!expandedCards[`council-${refItem.id}`]}
                  onToggleExpand={toggleCardExpanded}
                />
              );
            })}
          </ul>
          {agentReflections.length > COLLAPSED_REVIEW_LIST_COUNT && (
            <button
              type="button"
              onClick={() => setShowAllCouncil((prev) => !prev)}
              aria-expanded={showAllCouncil}
              className="w-full py-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.04] hover:bg-amber-500/10 text-xs font-semibold text-amber-200 transition-colors"
            >
              {showAllCouncil
                ? "Show fewer council notes"
                : `Show all ${agentReflections.length} council notes`}
            </button>
          )}
        </div>
      )}

      {/* Community tips — real feed from user_recipe_interactions */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-white/60 uppercase tracking-wider">Community Tips</h3>
        {tips.length === 0 ? (
          <p className="text-xs text-white/40 italic">
            No reviews yet. Be the first to rate 4+ stars and leave a note.
          </p>
        ) : (
          <>
            <ul className="space-y-2.5">
              {visibleTips.map((t, i) => {
                const profileTarget = t.authorSlug ?? t.authorId ?? null;
                const isAnon = t.author === "Anonymous cook" || !profileTarget;
                const profileHref = isAnon ? null : `/profile/${encodeURIComponent(profileTarget)}`;

                return (
                  <RecipeReviewCard
                    key={`${t.author}-${t.postedAt}-${i}`}
                    id={`tip-${i}-${t.postedAt}`}
                    authorName={t.author}
                    profileHref={profileHref}
                    roleLabel={t.isAgent ? "Historical Agent" : "Community Cook"}
                    isAgent={Boolean(t.isAgent)}
                    rating={typeof t.rating === "number" && t.rating > 0 ? t.rating : null}
                    fallbackBadge="Alchemical Tip"
                    body={t.tip}
                    postedAt={t.postedAt}
                    expanded={!!expandedCards[`tip-${i}-${t.postedAt}`]}
                    onToggleExpand={toggleCardExpanded}
                  />
                );
              })}
            </ul>
            {tips.length > COLLAPSED_REVIEW_LIST_COUNT && (
              <button
                type="button"
                onClick={() => setShowAllTips((prev) => !prev)}
                aria-expanded={showAllTips}
                className="w-full py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-white/75 transition-colors"
              >
                {showAllTips ? "Show fewer tips" : `Show all ${tips.length} community tips`}
              </button>
            )}
          </>
        )}
      </div>

      {session?.user?.email ? (
        <p className="text-[11px] text-white/30">
          Signed in as {session.user.email}. Changes sync to your account.
        </p>
      ) : null}
    </div>
  );
}
