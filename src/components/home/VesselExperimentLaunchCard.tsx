import Link from "next/link";
import type { JSX } from "react";

interface CatalystQuickLink {
  readonly axis: "Spirit" | "Essence" | "Matter" | "Substance";
  readonly symbol: string;
  readonly label: string;
  readonly detail: string;
  readonly className: string;
}

const CATALYST_QUICK_LINKS: readonly CatalystQuickLink[] = [
  {
    axis: "Spirit",
    symbol: "🝇",
    label: "Spirit · Distillatio",
    detail: "68°C · 28 kPa",
    className: "border-amber-400/35 bg-amber-500/[0.08] text-amber-100 hover:border-amber-300/60",
  },
  {
    axis: "Essence",
    symbol: "🝑",
    label: "Essence · Solutio",
    detail: "92°C · gentle steep",
    className: "border-sky-400/35 bg-sky-500/[0.08] text-sky-100 hover:border-sky-300/60",
  },
  {
    axis: "Matter",
    symbol: "🝙",
    label: "Matter · Circulatio",
    detail: "118°C · 198 kPa",
    className: "border-emerald-400/35 bg-emerald-500/[0.08] text-emerald-100 hover:border-emerald-300/60",
  },
  {
    axis: "Substance",
    symbol: "🝉",
    label: "Substance · Calcinatio",
    detail: "190°C · 14% RH",
    className: "border-purple-400/35 bg-purple-500/[0.08] text-purple-100 hover:border-purple-300/60",
  },
];

/**
 * Lightweight, zero-state homepage launcher linking to the dedicated
 * `/kitchen-lab/experiments` bench and Lab Book archive.
 */
export function VesselExperimentLaunchCard(): JSX.Element {
  return (
    <div className="space-y-4">
      <p
        style={{
          margin: 0,
          fontSize: 13.5,
          lineHeight: 1.6,
          color: "var(--fg-dim)",
          maxWidth: "68ch",
        }}
      >
        Pick an ESMS catalyst, tune temperature, IF97 pressure, and cookware
        mass on the dedicated Vas Hermeticum bench, then stamp the exact
        Inception Chart on ignition. Save runs to your Lab Book or share a
        permalink dossier with one click.
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {CATALYST_QUICK_LINKS.map((item): JSX.Element => (
          <Link
            key={item.axis}
            href={`/kitchen-lab/experiments?axis=${item.axis}`}
            className={`rounded-xl border px-3.5 py-3 transition focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${item.className}`}
          >
            <div className="text-xs font-semibold">
              {item.symbol} {item.label}
            </div>
            <div className="t-mono mt-1 text-[10px] opacity-75">
              {item.detail}
            </div>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/kitchen-lab/experiments"
          className="alchm-btn inline-flex items-center gap-1.5"
        >
          Launch Vessel Experiment →
        </Link>
        <Link
          href="/kitchen-lab/lab-book#vessel-experiments"
          className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[10.5px] uppercase tracking-[0.1em] text-white/80 transition hover:border-purple-400/40 hover:text-purple-200"
        >
          Lab Book Archive →
        </Link>
      </div>
    </div>
  );
}
