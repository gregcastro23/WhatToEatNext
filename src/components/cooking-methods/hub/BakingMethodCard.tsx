import { Eye, FlaskConical } from "lucide-react";
import Link from "next/link";
import { accentClass, ElementIcon, MaChip, MaDataReadout } from "@/components/cooking-methods/primitives";
import { getCookingMethodPillar } from "@/constants/alchemicalPillars";
import { BROWN_BUTTER_COOKIE, GENOISE_SPONGE, SOURDOUGH_COUNTRY_LOAF } from "@/data/baking/presets";
import type { Element } from "@/types/celestial";
import type { JSX } from "react";

/** Baking has no method record to read elements from, so they come from its pillar. */
function bakingElements(): readonly Element[] {
  const pillar = getCookingMethodPillar("baking")?.elementalAssociations;
  if (!pillar) return [];
  return pillar.secondary ? [pillar.primary, pillar.secondary] : [pillar.primary];
}

const toFahrenheit = (celsius: number): number => Math.round((celsius * 9) / 5 + 32);

/** Coolest to hottest oven among the loaf, sponge and cookie the baking guide opens. */
function ovenRange(): string {
  const ovens = [SOURDOUGH_COUNTRY_LOAF, GENOISE_SPONGE, BROWN_BUTTER_COOKIE].map((preset) => preset.oven.ovenC);
  const low = Math.min(...ovens);
  const high = Math.max(...ovens);
  return `${toFahrenheit(low)}–${toFahrenheit(high)}°F / ${low}–${high}°C`;
}

function BakingCardVisual(): JSX.Element {
  return (
    <div className="relative h-44 shrink-0 border-b border-ma-line/20 md:h-auto md:w-2/5 md:border-b-0 md:border-r">
      <div className="ma-sigil-bg flex h-full min-h-[176px] items-center justify-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <div className="ma-spin-slower absolute inset-0 rounded-full border border-[var(--ma-accent)]/30" />
          <div className="absolute inset-3 rounded-full border border-dashed border-ma-line/60" />
          <ElementIcon element="Fire" className="h-9 w-9 text-[var(--ma-accent-soft)]" />
        </div>
      </div>
    </div>
  );
}

export default function BakingMethodCard(): JSX.Element {
  return (
    <article className={`${accentClass("ember")} ma-panel ma-panel-hover flex flex-col overflow-hidden rounded-lg md:flex-row`}>
      <BakingCardVisual />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
        <div>
          <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
            <h4 className="font-grimoire text-xl text-ma-fg md:text-2xl">BAKING</h4>
            <div className="flex flex-wrap gap-1.5">
              {bakingElements().map((element) => (
                <MaChip key={element} tone="accent">
                  <ElementIcon element={element} className="h-3 w-3" />+{element.toUpperCase()}
                </MaChip>
              ))}
            </div>
          </div>
          <p className="mb-4 font-mono text-sm leading-relaxed text-ma-fg-dim">
            Use oven heat to set dough or batter and brown its surface. Compare how
            temperature, airflow and pan geometry affect a loaf, sponge or cookie.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <MaDataReadout label="ENVELOPE" value={ovenRange()} valueClassName="text-ma-fg text-sm md:text-base" />
            <MaDataReadout label="MODES" value="Loaf · Sponge · Cookie" valueClassName="text-ma-fg text-sm md:text-base" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/cooking-methods/baking" aria-label="View method Baking" className="ma-label inline-flex items-center gap-2 rounded border border-[var(--ma-accent)]/50 px-4 py-2.5 text-[var(--ma-accent-soft)] hover:underline">
            <Eye className="h-4 w-4" aria-hidden />
            View method
          </Link>
          <Link href="/kitchen-lab/baking?tab=oven" className="ma-label inline-flex items-center gap-2 rounded border border-ma-line px-4 py-2.5 text-ma-fg-dim hover:underline">
            <FlaskConical className="h-4 w-4" aria-hidden />
            Open Baking Lab
          </Link>
        </div>
      </div>
    </article>
  );
}
