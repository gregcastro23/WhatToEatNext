"use client";

/**
 * Act III — The Sealed Inception Chart ("Chart of the Moment").
 * Shows a live electional preview before ignition, then permanently freezes
 * the PlanetaryChart wheel, 10-planet placement grid, ESMS vector, and
 * planetary hour stamp at the exact instant the experiment begins.
 */

import { useMemo, type JSX } from "react";
import { PlanetaryChart } from "@/components/PlanetaryChart";
import { getPlanetSymbol, getZodiacAbbrev, getZodiacGlyph, toChartZodiacSign } from "@/utils/chartRendering";
import { ESMS_CATALYST_META } from "./experimentProtocols";
import {
  ESMS_AXES,
  type EsmsCatalystAxis,
  type InceptionChartSnapshot,
} from "./experimentTypes";
import { inceptionPlacementsToChartRecord } from "./inceptionChartBuilder";

export interface ExperimentInceptionChartCardProps {
  readonly sessionId: string;
  readonly catalystAxis: EsmsCatalystAxis;
  readonly committedEsmsAmount: number;
  readonly livePlanetaryHour: string;
  readonly liveIsDiurnal: boolean;
  readonly chart?: InceptionChartSnapshot;
}

const ELEMENT_COLORS: Record<string, string> = {
  Fire: "bg-red-400",
  Water: "bg-sky-400",
  Earth: "bg-emerald-400",
  Air: "bg-purple-400",
};

function PlacementSnapshotGrid({ chart }: { readonly chart: InceptionChartSnapshot }): JSX.Element {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {chart.placements.map((p) => {
        const sign = toChartZodiacSign(p.sign);
        return (
          <div key={p.planet} className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-white/90"><span className="mr-1 text-amber-300">{getPlanetSymbol(p.planet)}</span>{p.planet}</span>
            <span className="t-mono text-[10px] text-white/65">
              {getZodiacGlyph(sign)} {getZodiacAbbrev(sign)} {String(p.degree).padStart(2, "0")}°{String(p.minute).padStart(2, "0")}′{p.isRetrograde ? <span className="text-rose-400"> ℞</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EsmsAndElements({ chart }: { readonly chart: InceptionChartSnapshot }): JSX.Element {
  const totalEl = chart.elements.Fire + chart.elements.Water + chart.elements.Earth + chart.elements.Air || 1;
  const elements: ReadonlyArray<{ readonly name: "Fire" | "Water" | "Earth" | "Air"; readonly pct: number }> = [
    { name: "Fire", pct: (chart.elements.Fire / totalEl) * 100 },
    { name: "Water", pct: (chart.elements.Water / totalEl) * 100 },
    { name: "Earth", pct: (chart.elements.Earth / totalEl) * 100 },
    { name: "Air", pct: (chart.elements.Air / totalEl) * 100 },
  ];
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ESMS_AXES.map((axis) => {
          const meta = ESMS_CATALYST_META[axis];
          return (
            <div key={axis} className={`rounded-lg border px-2.5 py-2 ${meta.borderClass} ${meta.bgClass}`}>
              <div className="t-mono text-[9.5px] uppercase tracking-[0.08em] text-white/65">{meta.symbol} {axis}</div>
              <div className="t-mono text-sm font-bold text-white mt-0.5">{chart.esms[axis].toFixed(2)}</div>
            </div>
          );
        })}
      </div>
      <div className="space-y-1.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
          {elements.map((el) => <div key={el.name} className={ELEMENT_COLORS[el.name] ?? "bg-white/40"} style={{ width: `${el.pct}%` }} title={`${el.name}: ${el.pct.toFixed(0)}%`} />)}
        </div>
        <div className="t-mono flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/60">
          {elements.map((el) => <span key={el.name}>{el.name} {el.pct.toFixed(0)}%</span>)}
        </div>
      </div>
    </>
  );
}

function SealedChartBody({ chart }: { readonly chart: InceptionChartSnapshot }): JSX.Element {
  const chartRecord = useMemo(() => inceptionPlacementsToChartRecord(chart.placements), [chart.placements]);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
      <div className="lg:col-span-5 flex justify-center">
        {chart.placements.length > 0 ? (
          <PlanetaryChart positions={chartRecord} isDiurnal={chart.isDiurnal} size={260} />
        ) : (
          <div className="rounded-full border border-dashed border-amber-400/30 p-10 text-center text-xs text-white/55">Sky chart timestamp sealed</div>
        )}
      </div>
      <div className="lg:col-span-7 space-y-4">
        <PlacementSnapshotGrid chart={chart} />
        <EsmsAndElements chart={chart} />
      </div>
    </div>
  );
}

export function ExperimentInceptionChartCard(props: ExperimentInceptionChartCardProps): JSX.Element {
  const { chart } = props;
  const meta = ESMS_CATALYST_META[props.catalystAxis];
  const shell = chart ? "border-amber-400/45 bg-gradient-to-br from-amber-500/[0.08] via-[#0b0912] to-purple-500/[0.07]" : "border-dashed border-white/20 bg-white/[0.02]";
  const badge = chart
    ? `Sealed ${new Date(chart.capturedAtIso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
    : "Unsealed Preview";
  const badgeCls = chart ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 font-bold" : "border-white/15 bg-white/[0.04] text-white/55";
  return (
    <div id="experiment-inception-chart" className={`rounded-xl border p-4 sm:p-5 space-y-4 scroll-mt-24 ${shell}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
            {chart ? "Act III · Inception Chart Sealed" : "Act III · Chart of the Moment (Awaiting Ignition)"}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/75">
            <span className="t-mono font-semibold text-white">{props.sessionId}</span><span>·</span>
            <span>{meta.symbol} {props.catalystAxis} ({props.committedEsmsAmount}× ESMS focus)</span><span>·</span>
            <span>{(chart?.isDiurnal ?? props.liveIsDiurnal) ? "Diurnal Sect" : "Nocturnal Sect"} · {chart?.planetaryHour ?? props.livePlanetaryHour} Hour</span>
          </div>
        </div>
        <span className={`t-mono rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.1em] ${badgeCls}`}>{badge}</span>
      </div>
      {chart ? <SealedChartBody chart={chart} /> : <p className="text-sm leading-relaxed text-white/60">When you click <strong className="text-amber-200">Ignite Vessel &amp; Seal Chart of the Moment</strong> above, the exact planetary longitudes, sect, planetary hour, and ESMS quantities of that second will freeze here as the permanent birth chart of your dish.</p>}
    </div>
  );
}
