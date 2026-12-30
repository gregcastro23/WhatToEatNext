"use client";

/**
 * Act V — ESMS Sensory Outcome Scorecard, Markdown Lab Dossier Export,
 * and Chart-Stamped Experiment Archive Switcher.
 */

import Link from "next/link";
import { useState, type JSX } from "react";
import { ESMS_CATALYST_META, formatExperimentMarkdownDossier } from "./experimentProtocols";
import {
  ESMS_AXES,
  type EsmsCatalystAxis,
  type EsmsValues,
  type ExperimentSessionRecord,
} from "./experimentTypes";

export interface ExperimentSensoryAndArchiveProps {
  readonly session: ExperimentSessionRecord;
  readonly vesselName: string;
  readonly archive: readonly ExperimentSessionRecord[];
  readonly onScoreChange: (axis: EsmsCatalystAxis, score: number) => void;
  readonly onNotesChange: (notes: string) => void;
  readonly onCompleteSession: () => void;
  readonly onLoadArchived: (record: ExperimentSessionRecord) => void;
  readonly onDeleteArchived: (id: string) => void;
}

function AxisScoreCard({
  axis,
  score,
  onScoreChange,
}: {
  readonly axis: EsmsCatalystAxis;
  readonly score: number;
  readonly onScoreChange: (axis: EsmsCatalystAxis, score: number) => void;
}): JSX.Element {
  const meta = ESMS_CATALYST_META[axis];
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white/90">{meta.symbol} {meta.sensoryLabel}</span>
        <span className="t-mono text-[10px] text-white/55">{score}/5</span>
      </div>
      <div className="flex gap-1.5" role="group" aria-label={`${axis} sensory score`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={score === n}
            onClick={(): void => onScoreChange(axis, n)}
            className={`t-mono flex-1 rounded border py-1 text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${
              score === n ? `${meta.borderClass} ${meta.bgClass} text-white font-bold` : "border-white/15 bg-white/[0.03] text-white/55 hover:text-white"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function SensoryScorecard({
  scores,
  notes,
  onScoreChange,
  onNotesChange,
}: {
  readonly scores: EsmsValues;
  readonly notes: string;
  readonly onScoreChange: (axis: EsmsCatalystAxis, score: number) => void;
  readonly onNotesChange: (notes: string) => void;
}): JSX.Element {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ESMS_AXES.map((axis) => (
          <AxisScoreCard key={axis} axis={axis} score={scores[axis]} onScoreChange={onScoreChange} />
        ))}
      </div>
      <div className="lg:col-span-5">
        <label htmlFor="exp-notes-area" className="t-mono block text-[10px] uppercase tracking-[0.12em] text-white/55 mb-1">
          Bench Notes &amp; Deviations
        </label>
        <textarea
          id="exp-notes-area"
          rows={4}
          value={notes}
          onChange={(e): void => onNotesChange(e.target.value)}
          placeholder="Record aroma notes, exact fond color, seasoning adjustments, or how the dish landed against the chart…"
          className="w-full rounded-lg border border-white/15 bg-black/35 px-3 py-2 text-xs text-white/90 placeholder:text-white/35 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
        />
      </div>
    </div>
  );
}

function ArchiveStrip({
  archive,
  onLoadArchived,
  onDeleteArchived,
}: {
  readonly archive: readonly ExperimentSessionRecord[];
  readonly onLoadArchived: (record: ExperimentSessionRecord) => void;
  readonly onDeleteArchived: (id: string) => void;
}): JSX.Element | null {
  if (archive.length === 0) return null;
  return (
    <div className="border-t border-white/10 pt-3 space-y-2">
      <div className="t-mono text-[9.5px] uppercase tracking-[0.12em] text-white/50">
        Saved Chart-Stamped Experiments ({archive.length})
      </div>
      <div className="flex flex-wrap gap-2">
        {archive.map((rec) => (
          <div key={rec.id} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[10.5px]">
            <button type="button" onClick={(): void => onLoadArchived(rec)} className="t-mono text-white/80 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
              {ESMS_CATALYST_META[rec.catalystAxis].symbol} {rec.id} · {rec.title.slice(0, 24)}
            </button>
            <button type="button" aria-label={`Delete experiment ${rec.id}`} onClick={(): void => onDeleteArchived(rec.id)} className="text-white/40 hover:text-rose-400 px-0.5 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExperimentSensoryAndArchive(
  props: ExperimentSensoryAndArchiveProps,
): JSX.Element {
  const { session, vesselName, archive } = props;
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    if (typeof navigator === "undefined" || typeof navigator.clipboard.writeText !== "function") return;
    navigator.clipboard
      .writeText(formatExperimentMarkdownDossier(session, vesselName))
      .then((): void => { setCopied(true); window.setTimeout((): void => setCopied(false), 2400); })
      .catch(() => {});
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
      <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Act V · Sensory Outcome &amp; Lab Dossier</div>
      <SensoryScorecard scores={session.sensoryScores} notes={session.notes} onScoreChange={props.onScoreChange} onNotesChange={props.onNotesChange} />
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button type="button" disabled={session.status !== "active"} onClick={props.onCompleteSession} className="t-mono rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
          {session.status === "completed" ? "✓ Dossier Sealed" : "Complete & Seal Lab Dossier"}
        </button>
        <button type="button" onClick={handleCopy} className="t-mono rounded-lg border border-white/15 bg-white/[0.05] px-4 py-2 text-[10.5px] uppercase tracking-[0.1em] text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
          {copied ? "✓ Copied Dossier" : "Copy Markdown Lab Report"}
        </button>
        <Link href="/kitchen-lab/lab-book" className="t-mono rounded-lg border border-purple-400/35 bg-purple-500/10 px-4 py-2 text-[10.5px] uppercase tracking-[0.1em] text-purple-200 hover:bg-purple-500/20 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
          Paste into Lab Book →
        </Link>
      </div>
      <ArchiveStrip archive={archive} onLoadArchived={props.onLoadArchived} onDeleteArchived={props.onDeleteArchived} />
    </div>
  );
}
