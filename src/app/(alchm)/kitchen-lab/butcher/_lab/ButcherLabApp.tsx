"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type JSX } from "react";
import { SystemBadge } from "@/components/lab/SystemBadge";
import { getSpeciesSpec } from "@/data/butcher/cutsCatalogue";
import type { ButcherTab, SpeciesId } from "@/lib/butcher/types";
import {
  BUTCHER_TABS,
  DEFAULT_BUTCHER_TAB,
  butcherHref,
  butcherTabFromParam,
  resolveSpeciesAndCutFromParams,
  systemForTab,
  urlForButcherCut,
  urlForButcherTab,
} from "../butcherTabs";
import { BreakdownPanel } from "./BreakdownPanel";
import { ButcherTelemetryHUD } from "./ButcherTelemetryHUD";
import { ButcherUnitControl } from "./ButcherUnitControl";
import { useButcherLab, type ButcherLabState } from "./useButcherLab";

/**
 * Breakdown is the default tab and ships with the route; the other panels
 * (production costing, the game, the thermal solver, Elements, Sources)
 * load when their tab opens, which keeps /kitchen-lab/butcher inside its
 * route-size budget.
 */
function PanelLoading(): JSX.Element {
  return <div className="bt-card text-xs text-white/50">Loading panel…</div>;
}
const ButchersBlockPanel = dynamic(() => import("./ButchersBlockPanel").then((m) => m.ButchersBlockPanel), { loading: PanelLoading });
const YieldPlanningPanel = dynamic(() => import("./YieldPlanningPanel").then((m) => m.YieldPlanningPanel), { loading: PanelLoading });
const ThermalGrainPanel = dynamic(() => import("./ThermalGrainPanel").then((m) => m.ThermalGrainPanel), { loading: PanelLoading });
const ButcherElementsPanel = dynamic(() => import("./ButcherElementsPanel").then((m) => m.ButcherElementsPanel), { loading: PanelLoading });
const ButcherSourcesPanel = dynamic(() => import("./ButcherSourcesPanel").then((m) => m.ButcherSourcesPanel), { loading: PanelLoading });

/**
 * Alchm Kitchen Butcher Shop workbench (`/kitchen-lab/butcher`).
 *
 * Keeps real meat physics (USDA proximate, shear force, collagen hydrolysis,
 * Butcher's Block scoring) strictly separated from the `alchm` Elements tab via
 * `<SystemBadge />`.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/ButcherLabApp.tsx
 */

function TabNav({
  tab,
  onSelect,
}: {
  readonly tab: ButcherTab;
  readonly onSelect: (next: ButcherTab) => void;
}): JSX.Element {
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLButtonElement>('button[aria-current="page"]');
    if (!nav || !active) return;
    const edge = active.offsetLeft + active.offsetWidth;
    if (active.offsetLeft < nav.scrollLeft) nav.scrollLeft = active.offsetLeft;
    if (edge > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = edge - nav.clientWidth;
  }, [tab]);

  return (
    <nav ref={navRef} className="bt-tabs" aria-label="Butcher Shop sections">
      {BUTCHER_TABS.map(([id, label, , system]) => (
        <button
          key={id}
          id={`bt-tab-${id}`}
          type="button"
          data-system={system}
          onClick={() => onSelect(id)}
          aria-current={tab === id ? "page" : undefined}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

function Panel({
  tab,
  lab,
  onSelectTab,
  onSelectSpecies,
  onSelectCut,
}: {
  readonly tab: ButcherTab;
  readonly lab: ButcherLabState;
  readonly onSelectTab: (next: ButcherTab) => void;
  readonly onSelectSpecies: (speciesId: SpeciesId) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): JSX.Element {
  switch (tab) {
    case "breakdown":
      return <BreakdownPanel lab={lab} onSelectSpecies={onSelectSpecies} onSelectCut={onSelectCut} onPlanYield={() => {
        onSelectTab("yield");
        document.getElementById("bt-tab-yield")?.focus();
      }} />;
    case "yield":
      return (
        <YieldPlanningPanel
          cut={lab.cut}
          onSelectSpecies={onSelectSpecies}
          onSelectCut={onSelectCut}
          onInspectBreakdown={() => {
            onSelectTab("breakdown");
            document.getElementById("bt-tab-breakdown")?.focus();
          }}
        />
      );
    case "game":
      return <ButchersBlockPanel lab={lab} onSelectSpecies={onSelectSpecies} onSelectCut={onSelectCut} />;
    case "thermal":
      return <ThermalGrainPanel lab={lab} />;
    case "elements":
      return <ButcherElementsPanel lab={lab} />;
    case "sources":
      return <ButcherSourcesPanel lab={lab} />;
  }
}

function ButcherLabBody({
  tab,
  lab,
  hint,
  onSelectSpecies,
  onSelectCut,
  onSelectTab,
}: {
  readonly tab: ButcherTab;
  readonly lab: ButcherLabState;
  readonly hint: string | undefined;
  readonly onSelectSpecies: (speciesId: SpeciesId) => void;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onSelectTab: (next: ButcherTab) => void;
}): JSX.Element {
  const panelLabel = BUTCHER_TABS.find(([id]) => id === tab)?.[1] ?? "Butcher Panel";
  const showTelemetry = tab !== "elements" && tab !== "yield";
  return (
    <>
      {hint ? <p className="px-5 pt-3 text-xs text-white/55">{hint}</p> : null}
      <div className={showTelemetry ? "bt-grid" : "bt-grid bt-grid--single"}>
        <section aria-label={panelLabel}>
          <Panel tab={tab} lab={lab} onSelectSpecies={onSelectSpecies} onSelectCut={onSelectCut} onSelectTab={onSelectTab} />
        </section>
        {showTelemetry ? (
          <aside id="bt-hud" className="bt-hud" aria-label="Real-physics cut telemetry">
            <ButcherTelemetryHUD cut={lab.cut} onShowElements={() => onSelectTab("elements")} />
          </aside>
        ) : null}
      </div>
    </>
  );
}

/**
 * `useSearchParams()` is typed nullable by Next's pages-router compatibility
 * types (what `tsc` sees after `next typegen`) but non-null in the ESLint
 * program, so the null guard lives behind a parameter that says so honestly.
 */
function readParam(params: { readonly get: (name: string) => string | null } | null, name: string): string | null {
  return params ? params.get(name) : null;
}

export function ButcherLabApp(): JSX.Element {
  const params = useSearchParams();
  const urlTab = butcherTabFromParam(readParam(params, "tab"));
  const [tab, setTab] = useState<ButcherTab>(urlTab);
  useEffect(() => {
    setTab(urlTab);
  }, [urlTab]);

  const resolved = resolveSpeciesAndCutFromParams(readParam(params, "species"), readParam(params, "cut"));
  const lab = useButcherLab(resolved.speciesId, resolved.cutId);

  const selectTab = (next: ButcherTab): void => {
    if (next === tab) return;
    setTab(next);
    window.history.pushState(null, "", urlForButcherTab(window.location.href, next));
  };
  const selectCut = (nextSpeciesId: SpeciesId, nextCutId: string): void => {
    lab.syncFromCut(nextSpeciesId, nextCutId);
    window.history.replaceState(null, "", urlForButcherCut(window.location.href, nextSpeciesId, nextCutId));
  };
  const selectSpecies = (nextSpeciesId: SpeciesId): void => {
    selectCut(nextSpeciesId, getSpeciesSpec(nextSpeciesId).defaultCutId);
  };

  const system = systemForTab(tab);
  const hint = BUTCHER_TABS.find(([id]) => id === tab)?.[2];

  return (
    <div className="bt-root">
      {tab === "yield" ? null : (
        <div className="px-5 pt-5">
          <SystemBadge
            system={system}
            variant="banner"
            counterpartHref={system === "real" ? butcherHref("elements", lab.speciesId, lab.cut.id) : butcherHref(DEFAULT_BUTCHER_TAB, lab.speciesId, lab.cut.id)}
            counterpartLabel={system === "real" ? "Read this cut as Fire · Water · Earth · Air" : "Back to real meat physics & 3D breakdown"}
          />
        </div>
      )}
      <TabNav tab={tab} onSelect={selectTab} />
      <ButcherUnitControl>
        <ButcherLabBody tab={tab} lab={lab} hint={hint} onSelectSpecies={selectSpecies} onSelectCut={selectCut} onSelectTab={selectTab} />
      </ButcherUnitControl>
    </div>
  );
}
