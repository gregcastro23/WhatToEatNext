/**
 * Tailwind class tokens shared by the /shop components, in place of the old
 * inline <style> block and its !important overrides. Text colours are chosen
 * for WCAG AA on the dark canvas: slate-300 (#cbd5e1) for body copy and
 * slate-400 (#94a3b8, about 7:1) for meta labels; nothing uses #718096.
 */

export const SHOP_CARD =
  "rounded-2xl border border-violet-500/15 bg-[rgba(18,16,26,0.55)] p-5 backdrop-blur-xl transition-colors hover:border-violet-500/30 sm:p-6";

export const SHOP_PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-violet-600 to-violet-900 px-4 py-2.5 text-sm font-medium text-white shadow-[0_4px_14px_rgba(124,58,237,0.4)] transition hover:from-violet-500 hover:to-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";

export const SHOP_SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-400/40 px-3 py-2 text-[13px] text-violet-100 transition hover:border-violet-300 hover:bg-violet-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";

export const SHOP_LINK =
  "text-violet-300 underline-offset-4 hover:text-violet-200 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300";

export const SHOP_CHIP =
  "whitespace-nowrap rounded-full border border-violet-400/40 px-2 py-0.5 font-mono text-[10px] tracking-wider text-violet-200";

export const SHOP_META = "font-mono text-[11px] uppercase tracking-[0.08em] text-slate-400";
