/**
 * Shareable permalink card for a sealed Vas Hermeticum Vessel Experiment.
 *
 * Lives outside the `(alchm)` route group because `(alchm)/loading.tsx` wraps
 * child pages in Suspense, flushing HTTP 200 headers before `notFound()` runs.
 * Placing it here guarantees a true HTTP 404 for missing or private slugs
 * (guarded by `src/app/__tests__/httpStatusBoundaries.test.ts`).
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildCosmicRecipeHandoffUrl,
  buildSimulatorHandoffUrl,
} from "@/components/home/experiment/experimentHandoff";
import { ExperimentInceptionChartCard } from "@/components/home/experiment/ExperimentInceptionChartCard";
import { ESMS_CATALYST_META } from "@/components/home/experiment/experimentProtocols";
import { ESMS_AXES, type ExperimentSessionRecord } from "@/components/home/experiment/experimentTypes";
import { getVessel } from "@/data/cooking/vessels";
import { auth } from "@/lib/auth/auth";
import { getExperimentByIdOrSlug } from "@/services/vesselExperimentStore";
import type { Metadata } from "next";
import type { JSX } from "react";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface PageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

async function readViewerUserId(): Promise<string | null> {
  try {
    const session = await auth();
    const id = session?.user?.id;
    return typeof id === "string" && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

function PermalinkBadges({ exp, vesselName }: { readonly exp: ExperimentSessionRecord; readonly vesselName: string }): JSX.Element {
  const meta = ESMS_CATALYST_META[exp.catalystAxis];
  const spent = (exp.esmsSpentAmount ?? 0) > 0 && exp.esmsSpentAxis ? `Spent ${exp.esmsSpentAmount} ${exp.esmsSpentAxis}` : null;
  const yielded = (exp.completionRewardAmount ?? 0) > 0 && exp.completionRewardAxis ? `+${exp.completionRewardAmount} ${exp.completionRewardAxis} Yield` : null;
  return (
    <div className="t-mono flex flex-wrap gap-2 pt-1 text-[10px]">
      <span className={`rounded-full border px-2.5 py-0.5 ${meta.borderClass} ${meta.bgClass} text-white`}>{meta.symbol} {exp.catalystAxis} ({exp.committedEsmsAmount}× focus)</span>
      <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-white/75">{vesselName} · {exp.vesselState.temperatureC}°C · {exp.vesselState.pressureKpa} kPa · {exp.vesselState.humidityPct}% RH</span>
      {spent ? <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-amber-200">{spent}</span> : null}
      {yielded ? <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-200">{yielded}</span> : null}
    </div>
  );
}

function ProcedureLogSection({ exp }: { readonly exp: ExperimentSessionRecord }): JSX.Element {
  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
      <h2 className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Procedure Log</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {exp.steps.map((s) => (
          <div key={s.index} className="rounded-lg border border-white/10 bg-black/30 p-3 space-y-1">
            <div className="t-mono text-[9.5px] uppercase tracking-[0.1em] text-amber-200/85">{s.completedAtIso ? "✓ " : ""}{s.phaseTag} · {Math.round(s.durationSeconds / 60)}m</div>
            <div className="text-sm font-semibold text-white">{s.title}</div>
            <p className="text-xs text-white/65">{s.instruction}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function SensorySection({ exp }: { readonly exp: ExperimentSessionRecord }): JSX.Element {
  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
      <h2 className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Sensory Outcome &amp; Notes</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ESMS_AXES.map((axis) => (
          <div key={axis} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-center">
            <div className="t-mono text-[9.5px] uppercase text-white/55">{axis}</div>
            <div className="t-mono text-base font-bold text-white">{exp.sensoryScores[axis]}/5</div>
          </div>
        ))}
      </div>
      {exp.notes.trim().length > 0 ? <p className="text-sm text-white/75 whitespace-pre-wrap">{exp.notes}</p> : null}
    </section>
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const exp = await getExperimentByIdOrSlug(slug, await readViewerUserId());
  if (!exp) return { title: "Vessel Experiment Not Found", robots: { index: false } };
  return { title: `${exp.title} · Vessel Experiment`, description: exp.hypothesis || "Chart-stamped Vas Hermeticum cooking experiment dossier." };
}

export default async function VesselExperimentPermalinkPage({ params }: PageProps): Promise<JSX.Element> {
  const { slug } = await params;
  const exp = await getExperimentByIdOrSlug(slug, await readViewerUserId());
  if (!exp) notFound();
  const vesselName = getVessel(exp.vesselId)?.name ?? exp.vesselId;
  return (
    <div data-alchm-route="true" className="alchm-root lab">
      <main className="min-h-screen bg-[#08080e] text-white py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <header className="space-y-2">
            <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Vas Hermeticum Dossier · {exp.id} · {exp.status.toUpperCase()}</div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">{exp.title}</h1>
            <p className="text-sm text-white/70 max-w-3xl">{exp.hypothesis}</p>
            <PermalinkBadges exp={exp} vesselName={vesselName} />
          </header>
          <ExperimentInceptionChartCard sessionId={exp.id} catalystAxis={exp.catalystAxis} committedEsmsAmount={exp.committedEsmsAmount} livePlanetaryHour={exp.inceptionChart?.planetaryHour ?? "Sun"} liveIsDiurnal={exp.inceptionChart?.isDiurnal ?? true} {...(exp.inceptionChart !== undefined ? { chart: exp.inceptionChart } : {})} />
          <ProcedureLogSection exp={exp} />
          <SensorySection exp={exp} />
          <div className="flex flex-wrap gap-2.5">
            <Link href={buildSimulatorHandoffUrl(exp)} className="t-mono rounded-lg border border-amber-400/35 bg-amber-500/10 px-4 py-2 text-[10.5px] uppercase tracking-[0.1em] text-amber-200 hover:bg-amber-500/20">Open in Pan Simulator →</Link>
            <Link href={buildCosmicRecipeHandoffUrl(exp)} className="t-mono rounded-lg border border-sky-400/35 bg-sky-500/10 px-4 py-2 text-[10.5px] uppercase tracking-[0.1em] text-sky-200 hover:bg-sky-500/20">Cosmic Formula →</Link>
            <Link href="/kitchen-lab/lab-book#vessel-experiments" className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-[10.5px] uppercase tracking-[0.1em] text-white/80 hover:bg-white/10">← Lab Book</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
