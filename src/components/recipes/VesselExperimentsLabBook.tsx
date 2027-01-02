"use client";

/**
 * Permanent Lab Book archive view for chart-stamped Vas Hermeticum Vessel
 * Experiments (/kitchen-lab/lab-book#vessel-experiments).
 */

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState, type JSX } from "react";
import { deletePersistedExperiment, fetchPersistedExperiments, patchPersistedExperiment } from "@/components/home/experiment/experimentApiClient";
import { buildCosmicRecipeHandoffUrl, buildSimulatorHandoffUrl } from "@/components/home/experiment/experimentHandoff";
import { ESMS_CATALYST_META } from "@/components/home/experiment/experimentProtocols";
import { loadExperimentArchive, saveExperimentArchive, type ExperimentSessionRecord } from "@/components/home/experiment/experimentTypes";

function LabCardActions({ rec, isAuthenticated, copied, onCopy, onTogglePublic, onDelete }: {
  readonly rec: ExperimentSessionRecord;
  readonly isAuthenticated: boolean;
  readonly copied: boolean;
  readonly onCopy: () => void;
  readonly onTogglePublic: () => void;
  readonly onDelete: () => void;
}): JSX.Element {
  const permalink = rec.shareSlug ? `/kitchen-lab/lab-book/experiments/${rec.shareSlug}` : null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Link href={buildSimulatorHandoffUrl(rec)} className="t-mono rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.08em] text-amber-200 hover:bg-amber-500/20">Pan Simulator →</Link>
      <Link href={buildCosmicRecipeHandoffUrl(rec)} className="t-mono rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.08em] text-sky-200 hover:bg-sky-500/20">Cosmic Formula →</Link>
      {permalink ? <Link href={permalink} className="t-mono rounded-lg border border-purple-400/35 bg-purple-500/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.08em] text-purple-200 hover:bg-purple-500/20">Open Dossier</Link> : null}
      {permalink && isAuthenticated ? <button type="button" onClick={onTogglePublic} className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[10px] uppercase tracking-[0.08em] text-white/80 hover:bg-white/10">{rec.isPublic ? "Public" : "Private"}</button> : null}
      {permalink && isAuthenticated ? <button type="button" onClick={onCopy} className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[10px] uppercase tracking-[0.08em] text-white/80 hover:bg-white/10">{copied ? "✓ Copied" : "Copy Link"}</button> : null}
      <button type="button" onClick={onDelete} className="t-mono ml-auto rounded-lg border border-rose-400/25 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.08em] text-rose-300/85 hover:bg-rose-500/15">Delete</button>
    </div>
  );
}

function ExperimentLabCard({ rec, isAuthenticated, onTogglePublic, onDelete }: {
  readonly rec: ExperimentSessionRecord;
  readonly isAuthenticated: boolean;
  readonly onTogglePublic: (rec: ExperimentSessionRecord) => void;
  readonly onDelete: (id: string) => void;
}): JSX.Element {
  const meta = ESMS_CATALYST_META[rec.catalystAxis];
  const [copied, setCopied] = useState(false);
  const handleCopy = (): void => {
    if (!rec.shareSlug || typeof navigator === "undefined") return;
    navigator.clipboard.writeText(`${window.location.origin}/kitchen-lab/lab-book/experiments/${rec.shareSlug}`)
      .then((): void => { setCopied(true); window.setTimeout((): void => setCopied(false), 2000); }).catch(() => {});
  };
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="t-mono text-[10px] uppercase tracking-[0.12em] text-amber-300/90">{meta.symbol} {rec.catalystAxis} · {rec.id} · {rec.status}</div>
          <h3 className="text-base font-semibold text-white mt-0.5">{rec.title}</h3>
          <p className="text-xs text-white/60 mt-1">{rec.hypothesis}</p>
        </div>
        <div className="t-mono text-[10px] text-white/55 text-right">
          <div>{rec.vesselState.temperatureC}°C · {rec.vesselState.pressureKpa} kPa</div>
          {rec.inceptionChart ? <div>{rec.inceptionChart.planetaryHour} Hour</div> : null}
        </div>
      </div>
      <div className="t-mono text-[10px] text-white/65">Sensory: S {rec.sensoryScores.Spirit}/5 · E {rec.sensoryScores.Essence}/5 · M {rec.sensoryScores.Matter}/5 · Su {rec.sensoryScores.Substance}/5</div>
      <LabCardActions rec={rec} isAuthenticated={isAuthenticated} copied={copied} onCopy={handleCopy} onTogglePublic={(): void => onTogglePublic(rec)} onDelete={(): void => onDelete(rec.id)} />
    </article>
  );
}

function SignInNotice(): JSX.Element {
  return (
    <div className="rounded-xl border border-purple-400/25 bg-purple-500/[0.06] px-4 py-3 text-xs text-purple-100/90 flex flex-wrap items-center justify-between gap-2">
      <span>Showing experiments saved in this browser. Sign in to persist them permanently and share permalink dossiers.</span>
      <Link href="/login?callbackUrl=/kitchen-lab/lab-book%23vessel-experiments" className="t-mono rounded border border-purple-300/40 px-2.5 py-1 text-[10px] uppercase tracking-wider text-purple-100 hover:bg-purple-400/20">Sign In →</Link>
    </div>
  );
}

function useLabBookRecords(isAuthenticated: boolean): { readonly records: ExperimentSessionRecord[]; readonly loading: boolean; readonly setRecords: React.Dispatch<React.SetStateAction<ExperimentSessionRecord[]>> } {
  const [records, setRecords] = useState<ExperimentSessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect((): (() => void) => {
    let active = true;
    const load = async (): Promise<void> => {
      if (isAuthenticated) {
        const remote = await fetchPersistedExperiments();
        if (active && remote) { setRecords(remote); setLoading(false); return; }
      }
      if (active) { setRecords(loadExperimentArchive()); setLoading(false); }
    };
    load().catch(() => { if (active) setLoading(false); });
    return (): void => { active = false; };
  }, [isAuthenticated]);
  return { records, loading, setRecords };
}

export function VesselExperimentsLabBook(): JSX.Element {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const { records, loading, setRecords } = useLabBookRecords(isAuthenticated);
  const handleTogglePublic = (rec: ExperimentSessionRecord): void => {
    patchPersistedExperiment(rec.id, { isPublic: !rec.isPublic })
      .then((res): void => { if (res.ok) setRecords((prev) => prev.map((r) => (r.id === rec.id ? res.experiment : r))); }).catch(() => {});
  };
  const handleDelete = (id: string): void => {
    setRecords((prev) => { const next = prev.filter((r) => r.id !== id); saveExperimentArchive(next); return next; });
    if (isAuthenticated) deletePersistedExperiment(id).catch(() => {});
  };
  return (
    <section id="vessel-experiments" className="max-w-4xl mx-auto px-4 mt-12 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-amber-400 font-bold">Vas Hermeticum · Archive</p>
          <h2 className="text-xl font-semibold text-white/90">Vessel Experiments</h2>
        </div>
        <Link href="/kitchen-lab/experiments" className="t-mono rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.1em] text-amber-200 hover:bg-amber-500/20">New Experiment →</Link>
      </div>
      {!isAuthenticated ? <SignInNotice /> : null}
      {loading ? <p className="text-xs text-white/50">Loading experiments…</p> : null}
      {!loading && records.length === 0 ? <p className="text-sm text-white/55">No sealed vessel experiments yet.</p> : null}
      <div className="space-y-3">{records.map((rec) => <ExperimentLabCard key={rec.id} rec={rec} isAuthenticated={isAuthenticated} onTogglePublic={handleTogglePublic} onDelete={handleDelete} />)}</div>
    </section>
  );
}

export default VesselExperimentsLabBook;
