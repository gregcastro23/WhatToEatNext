import { ArrowLeft, ArrowRight, FlaskConical } from "lucide-react";
import Link from "next/link";
import { bakingHref, DEFAULT_GOOD_ID } from "@/app/(alchm)/kitchen-lab/baking/bakingTabs";
import { accentClass } from "@/components/cooking-methods/primitives";
import { BROWN_BUTTER_COOKIE, GENOISE_SPONGE, SOURDOUGH_COUNTRY_LOAF } from "@/data/baking/presets";
import type { Metadata } from "next";
import type { JSX } from "react";

const experiments = [
  {
    preset: SOURDOUGH_COUNTRY_LOAF,
    note: "Vary the duration of steam and compare when the surface dries and starts to brown.",
  },
  {
    preset: GENOISE_SPONGE,
    note: "Change the batter depth and compare how quickly the center heats.",
  },
  {
    preset: BROWN_BUTTER_COOKIE,
    note: "Change the baking sheet material and compare the crust temperature and browning readout.",
  },
];

export const metadata: Metadata = {
  title: "Baking Method Guide",
  description: "Learn what changes as dough and batter bake, then compare oven settings in the Baking Lab.",
  alternates: { canonical: "/cooking-methods/baking" },
};

function OvenExperiments(): JSX.Element {
  return (
    <section aria-labelledby="baking-experiments">
      <h2 id="baking-experiments" className="mb-4 font-grimoire text-2xl text-ma-fg md:text-3xl">Try an oven comparison</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {experiments.map(({ preset, note }) => (
          <article key={preset.id} className="ma-panel flex flex-col items-start gap-3 rounded-lg p-5">
            <h3 className="font-grimoire text-xl text-ma-fg">{preset.name}</h3>
            <p className="flex-1 font-mono text-sm leading-relaxed text-ma-fg-dim">{note}</p>
            <Link
              href={bakingHref("oven", preset.id)}
              aria-label={`Simulate ${preset.name}`}
              className="inline-flex items-center gap-2 rounded border border-ma-line px-3 py-2 text-sm text-[var(--ma-accent-soft)] hover:underline"
            >
              Open preset <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function BakingMethodPage(): JSX.Element {
  return (
    <div className={`${accentClass("ember")} mx-auto w-full max-w-5xl space-y-8 px-4 py-8 md:px-8 md:py-12`}>
      <Link
        href="/cooking-methods#method-atlas"
        className="inline-flex items-center gap-2 text-sm text-ma-fg-dim hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Cooking methods
      </Link>
      <header className="ma-panel rounded-lg border-t-2 border-t-[var(--ma-accent)]/60 p-6 md:p-10">
        <p className="ma-label mb-2 text-[var(--ma-accent-soft)]">Dry heat</p>
        <h1 className="mb-3 font-grimoire text-4xl text-ma-fg md:text-6xl">Baking</h1>
        <p className="mb-6 max-w-2xl font-mono text-sm leading-relaxed text-ma-fg-dim md:text-base">
          Oven heat sets the inside of a dough or batter while its surface dries and browns.
          Track the center and crust separately to see how a change in oven settings affects each.
        </p>
        <Link
          href={bakingHref("oven", DEFAULT_GOOD_ID)}
          className="inline-flex items-center gap-2 rounded border border-[var(--ma-accent)]/50 px-4 py-2.5 text-sm text-[var(--ma-accent-soft)] hover:underline"
        >
          <FlaskConical className="h-4 w-4" aria-hidden />
          Open Baking Lab oven simulator
        </Link>
        <p className="mt-4 text-xs text-ma-fg-dim">
          <a className="underline underline-offset-2" href="https://pubmed.ncbi.nlm.nih.gov/30482042/">
            Bread-baking study on crust and crumb moisture
          </a>
        </p>
      </header>
      <OvenExperiments />
    </div>
  );
}
