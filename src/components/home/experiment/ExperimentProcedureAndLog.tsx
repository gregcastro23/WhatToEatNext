"use client";

/**
 * Acts IV & V — Guided 4-Stage Procedure with Live Countdown Timer,
 * Styled Semantic `<progress>` Bar, and delegates Act V sensory scorecard +
 * archive to `ExperimentSensoryAndArchive`.
 */

import { useEffect, useState, type JSX } from "react";
import { ExperimentSensoryAndArchive } from "./ExperimentSensoryAndArchive";
import type {
  EsmsCatalystAxis,
  ExperimentProcedureStep,
  ExperimentSessionRecord,
  ExperimentSessionStatus,
} from "./experimentTypes";

export interface ExperimentProcedureAndLogProps {
  readonly session: ExperimentSessionRecord;
  readonly vesselName: string;
  readonly archive: readonly ExperimentSessionRecord[];
  readonly isAuthenticated: boolean;
  readonly onCompleteStep: (stepIndex: number) => void;
  readonly onSelectStep: (stepIndex: number) => void;
  readonly onScoreChange: (axis: EsmsCatalystAxis, score: number) => void;
  readonly onNotesChange: (notes: string) => void;
  readonly onCompleteSession: () => void;
  readonly onTogglePublic: () => void;
  readonly onLoadArchived: (record: ExperimentSessionRecord) => void;
  readonly onDeleteArchived: (id: string) => void;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function StageTimerBar({ step, status, onCompleteStep }: { readonly step: ExperimentProcedureStep; readonly status: ExperimentSessionStatus; readonly onCompleteStep: (index: number) => void }): JSX.Element {
  const [remaining, setRemaining] = useState(step.durationSeconds);
  const [running, setRunning] = useState(false);
  useEffect((): void => { setRemaining(step.durationSeconds); setRunning(false); }, [step.index, step.durationSeconds]);
  useEffect((): (() => void) => {
    if (!running) return (): void => undefined;
    const timer = window.setInterval((): void => setRemaining((prev) => (prev > 0 ? prev - 1 : 0)), 1000);
    return (): void => window.clearInterval(timer);
  }, [running]);
  const canRun = status === "active" && !step.completedAtIso;
  return (
    <div className="rounded-xl border border-amber-400/25 bg-black/40 p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="t-mono text-[9.5px] uppercase tracking-[0.12em] text-amber-300">Active Bench Timer · {step.phaseTag}</div>
        <div className="t-mono text-2xl font-bold text-white mt-0.5" aria-live="off">{formatClock(remaining)}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!canRun} onClick={(): void => setRunning((r) => !r)} className="t-mono rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-100 hover:bg-amber-400/25 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">{running ? "Pause" : "Start Timer"}</button>
        <button type="button" disabled={!canRun} onClick={(): void => setRemaining((r) => r + 60)} className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-white/75 hover:bg-white/10 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">+1m</button>
        <button type="button" disabled={!canRun} onClick={(): void => { setRunning(false); setRemaining(step.durationSeconds); }} className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-white/75 hover:bg-white/10 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">Reset</button>
        <button type="button" disabled={status === "configuring" || Boolean(step.completedAtIso)} onClick={(): void => { setRunning(false); onCompleteStep(step.index); }} className="t-mono rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">{step.completedAtIso ? "Stage Complete" : "Complete Stage →"}</button>
      </div>
    </div>
  );
}

function StepGrid({ steps, activeIdx, onSelect }: { readonly steps: readonly ExperimentProcedureStep[]; readonly activeIdx: number; readonly onSelect: (i: number) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {steps.map((step) => {
        const isDone = Boolean(step.completedAtIso);
        const cls = isDone ? "border-emerald-400/35 bg-emerald-500/[0.06]" : step.index === activeIdx ? "border-amber-400/45 bg-amber-500/[0.06]" : "border-white/10 bg-black/25";
        return (
          <div key={step.index} className={`rounded-xl border p-3.5 space-y-1.5 transition-colors ${cls}`}>
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={(): void => onSelect(step.index)} className="t-mono text-left text-[9.5px] uppercase tracking-[0.1em] text-amber-200/90 hover:underline focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">{step.phaseTag} · {Math.round(step.durationSeconds / 60)}m</button>
              <span className="t-mono text-[9.5px] text-white/50">{isDone ? "✓ Done" : step.hermeticLatin}</span>
            </div>
            <h4 className="text-sm font-bold text-white">{step.title}</h4>
            <p className="text-xs leading-relaxed text-white/70">{step.instruction}</p>
            <p className="text-[11px] italic text-white/50">Cue: {step.sensoryCue}</p>
          </div>
        );
      })}
    </div>
  );
}

export function ExperimentProcedureAndLog(props: ExperimentProcedureAndLogProps): JSX.Element {
  const { session } = props;
  const completedCount = session.steps.filter((s) => Boolean(s.completedAtIso)).length;
  const activeStep = session.steps[session.activeStepIndex] ?? session.steps[0];
  const progressText = `${completedCount} of ${session.steps.length} procedure stages complete`;
  return (
    <div className="space-y-5">
      <style>{`
        .alchm-exp-progress { appearance: none; border: 0 solid; overflow: clip; width: 100%; height: 8px; border-radius: 999px; background: rgba(255,255,255,0.1); }
        .alchm-exp-progress::-webkit-progress-bar { background: transparent; }
        .alchm-exp-progress::-webkit-progress-value { background: linear-gradient(90deg, #f59e0b, #a855f7, #34d399); border-radius: 999px; transition: inline-size 0.3s ease; }
        .alchm-exp-progress::-moz-progress-bar { background: linear-gradient(90deg, #f59e0b, #a855f7, #34d399); border-radius: 999px; transition: inline-size 0.3s ease; }
      `}</style>
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Act IV · Guided Procedure</div>
          <span role="status" className="t-mono text-[10.5px] text-white/65">{progressText}</span>
        </div>
        <progress className="alchm-exp-progress" value={completedCount} max={session.steps.length} aria-label="Experiment procedure progress" aria-valuetext={progressText} />
        {activeStep ? <StageTimerBar step={activeStep} status={session.status} onCompleteStep={props.onCompleteStep} /> : null}
        <StepGrid steps={session.steps} activeIdx={session.activeStepIndex} onSelect={props.onSelectStep} />
      </div>
      <ExperimentSensoryAndArchive session={props.session} vesselName={props.vesselName} archive={props.archive} isAuthenticated={props.isAuthenticated} onScoreChange={props.onScoreChange} onNotesChange={props.onNotesChange} onCompleteSession={props.onCompleteSession} onTogglePublic={props.onTogglePublic} onLoadArchived={props.onLoadArchived} onDeleteArchived={props.onDeleteArchived} />
    </div>
  );
}
