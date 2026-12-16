"use client";

import { Search } from "lucide-react";
import { useRef, useState, type JSX, type ReactNode } from "react";

interface AtlasCard {
  readonly id: string;
  readonly searchableText: string;
  readonly content: ReactNode;
}

export interface MethodAtlasGroup {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly cards: readonly AtlasCard[];
}

function normalizedWords(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function filterGroups(groups: readonly MethodAtlasGroup[], category: string, query: string): readonly MethodAtlasGroup[] {
  const terms = normalizedWords(query).split(" ").filter(Boolean);
  return groups.flatMap((group) => {
    if (category !== "all" && category !== group.id) return [];
    const cards = terms.length === 0 ? group.cards : group.cards.filter((card) => {
      const text = normalizedWords(card.searchableText);
      return terms.every((term) => text.includes(term));
    });
    return cards.length > 0 ? [{ ...group, cards }] : [];
  });
}

function AtlasGroup({ group }: { readonly group: MethodAtlasGroup }): JSX.Element {
  return (
    <section id={group.id} className="scroll-mt-28" aria-labelledby={`method-group-${group.id}`}>
      <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id={`method-group-${group.id}`} className="font-grimoire text-2xl text-ma-fg">{group.title}</h3>
        <span className="ma-label text-ma-outline">{group.subtitle}</span>
      </header>
      <div className="space-y-5">
        {group.cards.map((card) => <div key={card.id}>{card.content}</div>)}
      </div>
    </section>
  );
}

export default function MethodAtlas({ groups }: { readonly groups: readonly MethodAtlasGroup[] }): JSX.Element {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const matchingGroups = filterGroups(groups, category, query);
  const count = matchingGroups.reduce((total, group) => total + group.cards.length, 0);
  const clear = (): void => {
    setQuery("");
    setCategory("all");
    searchRef.current?.focus();
  };

  return (
    <section id="method-atlas" className="scroll-mt-28 space-y-7" aria-labelledby="method-atlas-heading">
      <div className="ma-panel rounded-lg p-4 sm:p-5">
        <h2 id="method-atlas-heading" className="mb-4 font-grimoire text-2xl text-ma-fg">Browse cooking methods</h2>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.4fr)]">
          <label className="grid min-w-0 gap-1.5 text-sm text-ma-fg">
            Search methods
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ma-outline" aria-hidden="true" />
              <input ref={searchRef} type="search" className="ma-atlas-input w-full pl-9" placeholder="Technique, ingredient, or equipment" value={query} onChange={(event) => setQuery(event.target.value)} />
            </span>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm text-ma-fg">
            Category
            <select className="ma-atlas-input w-full px-3" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-3 flex min-h-7 flex-wrap items-center justify-between gap-2 text-sm text-ma-fg-dim">
          <p role="status">{count === 0 ? "No cooking methods match." : `${count} ${count === 1 ? "method" : "methods"}`}</p>
          {query !== "" || category !== "all" ? (
            <button type="button" className="rounded px-2 py-1 text-ma-cyan-bright hover:underline focus-visible:outline focus-visible:outline-2" onClick={clear}>Clear filters</button>
          ) : null}
        </div>
      </div>
      {matchingGroups.map((group) => <AtlasGroup key={group.id} group={group} />)}
    </section>
  );
}
