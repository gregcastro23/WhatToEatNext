"use client";

import React from "react";
import { RecipeCard } from "@/components/RecipeCard";
import type { IgniteRecipeStatus } from "@/lib/api/parsers/igniteWireParser";
import type { Recipe } from "@/types/recipe";

/** What the reveal says without a recipe, and the button that asks again. */
const NOTICES: Record<Exclude<IgniteRecipeStatus, "ready">, { text: string; askAgain?: string }> = {
  pending: {
    text: "Your recipe is still brewing. Check again before you leave, or you may miss it.",
    askAgain: "Check again",
  },
  retry: { text: "We couldn't brew your recipe this time.", askAgain: "Try again" },
  unchecked: { text: "We couldn't reach your recipe just now.", askAgain: "Try again" },
  complimentary_used: {
    text: "Today's complimentary recipe has already been used.",
  },
  unavailable: { text: "Your recipe isn't available right now." },
};

interface RecipeRevealProps {
  recipe: Recipe | null;
  status: IgniteRecipeStatus;
  /** The server's own words, shown instead of the usual notice. */
  message: string | undefined;
  isAsking: boolean;
  onAskAgain: () => void;
}

/** The complimentary recipe on the onboarding reveal, or why there is none yet. */
export function RecipeReveal({
  recipe,
  status,
  message,
  isAsking,
  onAskAgain,
}: RecipeRevealProps): React.JSX.Element {
  if (recipe) {
    return (
      <div className="w-full max-w-sm">
        <RecipeCard recipe={recipe} />
      </div>
    );
  }
  const { text, askAgain } = NOTICES[status === "ready" ? "retry" : status];
  return (
    <div
      role="status"
      className="h-60 w-full rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col items-center justify-center gap-4 px-6 text-center text-xs text-white/50 font-mono"
    >
      <p>{message ?? text}</p>
      {askAgain ? (
        <button
          type="button"
          onClick={onAskAgain}
          disabled={isAsking}
          className="px-5 py-2.5 rounded-xl border border-teal-400/30 text-teal-300 font-black uppercase tracking-[0.2em] hover:bg-teal-400/10 disabled:opacity-50"
        >
          {isAsking ? "Brewing..." : askAgain}
        </button>
      ) : (
        <p className="text-white/30">You can make more in the Cosmic Recipe generator.</p>
      )}
    </div>
  );
}
