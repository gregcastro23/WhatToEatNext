import { Eye } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { accentClass, ElementIcon, MaChip, MaDataReadout } from "@/components/cooking-methods/primitives";
import { METHOD_PHYSICAL_REFERENCE } from "@/data/cooking/physicalReference";
import { getAlchemicalProfile } from "@/data/cooking/profiles";
import type { CookingMethodData } from "@/types/cookingMethod";
import { elementalSignature, type ElementalSignature } from "@/utils/elemental/signature";
import type { JSX } from "react";

function displayNameForId(id: string, method: CookingMethodData): string {
  const profile = getAlchemicalProfile(id);
  return (profile?.displayName ?? method.name).replace(/_/g, " ");
}

function MethodCardVisual({
  id,
  name,
  signature,
  image,
  imageAlt,
}: {
  readonly id: string;
  readonly name: string;
  readonly signature: ElementalSignature;
  readonly image: string | undefined;
  readonly imageAlt: string | undefined;
}): JSX.Element {
  return (
    <div className="relative h-44 shrink-0 border-b border-ma-line/20 md:h-auto md:w-2/5 md:border-b-0 md:border-r">
      {image ? (
        <>
          <Image src={image} alt={imageAlt ?? `${name} culinary method photograph`} fill sizes="(max-width: 768px) 100vw, 320px" className="object-cover opacity-90 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="absolute inset-0 bg-gradient-to-t from-ma-bg/80 via-transparent to-transparent" />
        </>
      ) : (
        <div className="ma-sigil-bg flex h-full min-h-[176px] items-center justify-center" data-method-id={id}>
          <div className="relative flex h-28 w-28 items-center justify-center">
            <div className="ma-spin-slower absolute inset-0 rounded-full border border-[var(--ma-accent)]/30" />
            <div className="absolute inset-3 rounded-full border border-dashed border-ma-line/60" />
            <ElementIcon element={signature.dominant} className="h-9 w-9 text-[var(--ma-accent-soft)]" />
          </div>
        </div>
      )}
    </div>
  );
}

function MethodCardBody({
  id,
  name,
  method,
  signature,
}: {
  readonly id: string;
  readonly name: string;
  readonly method: CookingMethodData;
  readonly signature: ElementalSignature;
}): JSX.Element {
  const profile = getAlchemicalProfile(id);
  const topElements = signature.ranked.slice(0, 2);
  const reference = METHOD_PHYSICAL_REFERENCE[id];
  const summary = method.shortDescription ?? `${method.description.split(". ")[0]}.`;

  return (
    <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
      <div>
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <h4 className="font-grimoire text-xl text-ma-fg md:text-2xl">{name.toUpperCase()}</h4>
          <div className="flex flex-wrap gap-1.5">
            {topElements.map((entry) => (
              <MaChip key={entry.element} tone="accent">
                <ElementIcon element={entry.element} className="h-3 w-3" />+{entry.element.toUpperCase()}
              </MaChip>
            ))}
          </div>
        </div>
        {profile ? <p className="mb-2 font-grimoire italic text-[var(--ma-accent-soft)]">{profile.epithet}</p> : null}
        <p className="mb-4 font-mono text-sm leading-relaxed text-ma-fg-dim">{summary}</p>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <MaDataReadout label="VOLTAGE (TEMP)" value={profile?.kinetics.voltage ?? "—"} valueClassName="text-ma-fg text-sm md:text-base" />
          <MaDataReadout label="CURRENT (FLUX)" value={profile?.kinetics.current ?? "—"} valueClassName="text-ma-fg text-sm md:text-base" />
          {reference ? (
            <MaDataReadout label="ENVELOPE" value={`${reference.temperatureF.ideal}°F / ${Math.round(((reference.temperatureF.ideal - 32) * 5) / 9)}°C`} valueClassName="text-ma-fg text-sm md:text-base" className="col-span-2 md:col-span-1" />
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/cooking-methods/${id}`} aria-label={`View method ${name}`} className="ma-label inline-flex items-center gap-2 rounded border border-[var(--ma-accent)]/50 px-4 py-2.5 text-[var(--ma-accent-soft)] transition-colors hover:bg-[rgba(var(--ma-accent-rgb),0.08)]">
          <Eye className="h-4 w-4" aria-hidden />
          View method
        </Link>
      </div>
    </div>
  );
}

export function methodSearchText(id: string, method: CookingMethodData): string {
  return [id, displayNameForId(id, method), method.shortDescription ?? method.description, ...method.suitable_for, ...(method.toolsRequired ?? [])].join(" ");
}

export default function MethodCard({ id, method }: { readonly id: string; readonly method: CookingMethodData }): JSX.Element {
  const profile = getAlchemicalProfile(id);
  const name = displayNameForId(id, method);
  const signature = elementalSignature(method.elementalEffect);
  return (
    <article className={`${accentClass(profile?.accent)} ma-panel ma-panel-hover group flex flex-col overflow-hidden rounded-lg md:flex-row`}>
      <MethodCardVisual id={id} name={name} signature={signature} image={profile?.image} imageAlt={profile?.imageAlt} />
      <MethodCardBody id={id} name={name} method={method} signature={signature} />
    </article>
  );
}
