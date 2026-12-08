"use client";

/**
 * LiveTransits — lazy-loads the right-rail live transit panel (and its Zod
 * schema) off the initial /cooking-methods bundle, matching ReactionChamber.tsx.
 */
import dynamic from "next/dynamic";
import React from "react";

const LiveTransitsClient = dynamic(() => import("./LiveTransitsClient"), {
  ssr: false,
  loading: (): React.JSX.Element => (
    <div className="ma-panel rounded-lg p-5">
      <h3 className="ma-rule ma-label mb-4 flex items-center gap-2 pb-3 text-ma-cyan-bright">
        LIVE_TRANSITS
      </h3>
      <p className="font-mono text-xs text-ma-outline">AWAITING_SIGNAL…</p>
    </div>
  ),
});

export default function LiveTransits(): React.JSX.Element {
  return <LiveTransitsClient />;
}
