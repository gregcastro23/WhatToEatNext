/**
 * TRANSMUTATION HUB — the cooking methods atlas, rebuilt in the
 * "Molecular Alchemy" design language from the stitch Alchemical
 * Culinary Kinetics package.
 *
 * Server-rendered methodology cards (data + curated profiles) with three
 * live client islands: hero telemetry, live transits, and the existing
 * recommender engine in the Reaction Chamber below the fold.
 */
import { Flame, FlaskConical, Zap } from "lucide-react";
import Link from "next/link";
import BakingMethodCard from "@/components/cooking-methods/hub/BakingMethodCard";
import HubTelemetry from "@/components/cooking-methods/hub/HubTelemetry";
import LiveTransits from "@/components/cooking-methods/hub/LiveTransits";
import MethodAtlas, { type MethodAtlasGroup } from "@/components/cooking-methods/hub/MethodAtlas";
import MethodCard, { methodSearchText } from "@/components/cooking-methods/hub/MethodCard";
import ReactionChamber from "@/components/cooking-methods/hub/ReactionChamber";
import { accentClass, MaChip } from "@/components/cooking-methods/primitives";
import {
  dryCookingMethods,
  molecularCookingMethods,
  rawCookingMethods,
  traditionalCookingMethods,
  transformationMethods,
  wetCookingMethods,
} from "@/data/cooking/methods";
import type { CookingMethodData } from "@/types/cookingMethod";
import type { Metadata } from "next";
import type { JSX } from "react";

const CATEGORY_GROUPS: ReadonlyArray<{
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly methods: Record<string, CookingMethodData>;
}> = [
  { id: "dry", title: "Dry heat", subtitle: "Conduction and radiation", methods: dryCookingMethods },
  { id: "wet", title: "Wet heat", subtitle: "Convection and immersion", methods: wetCookingMethods },
  { id: "molecular", title: "Molecular", subtitle: "Texture and structure", methods: molecularCookingMethods },
  { id: "traditional", title: "Traditional", subtitle: "Culturing and aging", methods: traditionalCookingMethods },
  { id: "transformation", title: "Transformation", subtitle: "Preservation and extraction", methods: transformationMethods },
  { id: "raw", title: "Raw preparation", subtitle: "Techniques without heat", methods: rawCookingMethods },
];

function buildAtlasGroups(): readonly MethodAtlasGroup[] {
  return CATEGORY_GROUPS.map(({ id, title, subtitle, methods }) => {
    const cards = Object.entries(methods).map(([key, method]) => ({
      id: key,
      searchableText: methodSearchText(key, method),
      content: <MethodCard id={key} method={method} />,
    }));
    if (id === "dry") {
      cards.push({
        id: "baking",
        searchableText: "baking bake bread sourdough cakes sponge cookies pastry dough batter oven convection sheet pan",
        content: <BakingMethodCard />,
      });
    }
    return { id, title, subtitle, cards };
  }).filter((group) => group.cards.length > 0);
}

function HubHero(): JSX.Element {
  return (
    <section className="ma-panel relative mb-12 overflow-hidden rounded-lg border-t-2 border-t-ma-cyan/50 p-6 md:p-10">
      <div className="ma-sigil-bg pointer-events-none absolute -right-24 -top-24 h-96 w-96 opacity-60" aria-hidden>
        <div className="ma-spin-slower h-full w-full rounded-full border border-ma-cyan/15" />
        <div className="absolute inset-12 rounded-full border border-dashed border-ma-cyan/10" />
      </div>
      <p className="ma-label relative z-10 mb-3 text-ma-outline">ALCHEMICAL_CULINARY_KINETICS // PHASE_SHIFT_V.04</p>
      <h1 className="ma-text-glow relative z-10 mb-3 font-grimoire text-4xl font-bold tracking-tight text-ma-ice md:text-6xl">
        TRANSMUTATION HUB
      </h1>
      <p className="relative z-10 mb-8 max-w-2xl font-mono text-sm leading-relaxed text-ma-fg-dim md:text-base">
        Select an elemental vector to initiate molecular restructuring. Live planetary telemetry ranks every methodology
        against the current sky — P=IV kinetics, Monica stability, and elemental resonance computed in real time.
      </p>
      <div className="relative z-10 mb-6 flex flex-wrap gap-3 text-sm">
        <a href="#method-atlas" className="rounded border border-ma-cyan/50 px-3 py-2 text-ma-cyan-bright hover:underline">Browse cooking methods</a>
        <a href="#reaction-chamber" className="rounded border border-ma-line px-3 py-2 text-ma-fg hover:underline">Compare methods</a>
      </div>
      <HubTelemetry />
    </section>
  );
}

function FeaturedVesselSection(): JSX.Element {
  return (
    <section className={`${accentClass("ember")} ma-panel ma-glow-border mb-12 overflow-hidden rounded-lg`}>
      <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Flame className="h-5 w-5 text-[var(--ma-accent)]" aria-hidden />
            <span className="ma-label text-[var(--ma-accent-soft)]">FEATURED_TOOL</span>
            <MaChip tone="accent">VESSEL_SIMULATOR</MaChip>
          </div>
          <h2 className="font-grimoire text-2xl text-ma-fg md:text-3xl">Hermetic Vessel — Pressure, Steam &amp; Vapour</h2>
          <p className="mt-2 font-mono text-sm leading-relaxed text-ma-fg-dim">
            Seal the pot, open it, or pull a vacuum, and watch the boiling point, latent heat and vapour exchange move
            with it — computed from the IAPWS-IF97 steam tables. The same vessel drives the staged ingredient circuit
            on the alchm lab.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/kitchen-lab/simulator" className="ma-label inline-flex shrink-0 items-center gap-2 rounded border border-ma-cyan/50 px-5 py-3 text-ma-cyan-bright transition-colors hover:bg-ma-cyan/10">
            SIMULATE_IN_PAN
          </Link>
          <Link href="/kitchen-lab/physics?tab=vessel" className="ma-label inline-flex shrink-0 items-center gap-2 rounded border border-[var(--ma-accent)]/50 px-5 py-3 text-[var(--ma-accent-soft)] transition-colors hover:bg-[rgba(var(--ma-accent-rgb),0.1)]">
            <Zap className="h-4 w-4" aria-hidden />
            OPEN_VESSEL
          </Link>
        </div>
      </div>
    </section>
  );
}

function ReactionChamberSection(): JSX.Element {
  return (
    <section id="reaction-chamber" className="mt-16 scroll-mt-28">
      <header className="ma-rule mb-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-3">
        <FlaskConical className="h-5 w-5 shrink-0 text-ma-cyan" aria-hidden />
        <h2 className="min-w-0 font-grimoire text-2xl text-ma-fg md:text-3xl">REACTION_CHAMBER</h2>
        <span className="ma-label min-w-0 break-words text-ma-outline">DEEP_ANALYSIS // LIVE_ENGINE</span>
      </header>
      <div className="ma-panel rounded-lg p-2 md:p-4">
        <ReactionChamber />
      </div>
    </section>
  );
}

export const metadata: Metadata = {
  alternates: { canonical: "/cooking-methods" },
};

export default function CookingMethodsPage(): JSX.Element {
  const atlas = buildAtlasGroups();
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <HubHero />
      <FeaturedVesselSection />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-9">
          <MethodAtlas groups={atlas} />
        </div>
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-6">
            <LiveTransits />
          </div>
        </aside>
      </div>
      <ReactionChamberSection />
      <footer className="ma-rule mt-16 border-b-0 border-t pt-8 text-center">
        <p className="ma-label text-ma-outline opacity-70">THE LAW OF EQUIVALENT EXCHANGE APPLIES</p>
      </footer>
    </div>
  );
}
