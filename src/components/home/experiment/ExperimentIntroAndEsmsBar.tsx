"use client";

/**
 * Act I — Experiment Intro, Live Sky ESMS Resonance, Treasury Temptation Bar,
 * 4 Interactive ESMS Catalyst Cards, and Editable Hypothesis.
 */

import Link from "next/link";
import type { TokenBalances } from "@/types";
import { ESMS_CATALYST_META, EXPERIMENT_PROTOCOLS } from "./experimentProtocols";
import { ESMS_AXES, type EsmsCatalystAxis, type EsmsValues } from "./experimentTypes";
import type { JSX } from "react";

export interface ExperimentIntroProps {
  readonly title: string;
  readonly hypothesis: string;
  readonly catalystAxis: EsmsCatalystAxis;
  readonly committedEsmsAmount: number;
  readonly spendRealEsms: boolean;
  readonly economyError: string | null;
  readonly dominantSkyAxis: EsmsCatalystAxis;
  readonly skyEsms: EsmsValues;
  readonly balances: TokenBalances | null;
  readonly canClaimDaily: boolean;
  readonly isAuthenticated: boolean;
  readonly locked: boolean;
  readonly onSelectAxis: (axis: EsmsCatalystAxis) => void;
  readonly onTitleChange: (value: string) => void;
  readonly onHypothesisChange: (value: string) => void;
  readonly onCommitChange: (amount: number) => void;
  readonly onSpendRealEsmsChange: (enabled: boolean) => void;
  readonly onClaimDaily: () => void;
}

function TreasuryActions({ isAuthenticated, canClaimDaily, onClaimDaily }: { readonly isAuthenticated: boolean; readonly canClaimDaily: boolean; readonly onClaimDaily: () => void }): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isAuthenticated && canClaimDaily ? (
        <button type="button" onClick={onClaimDaily} className="t-mono rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-200 hover:bg-emerald-500/30 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
          Claim Free Daily ESMS
        </button>
      ) : null}
      {!isAuthenticated ? (
        <Link href="/login?callbackUrl=%2Fkitchen-lab%2Fexperiments" className="t-mono rounded-lg border border-purple-400/40 bg-purple-500/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-purple-200 hover:bg-purple-500/25 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
          Sign In to Earn Daily ESMS →
        </Link>
      ) : null}
      <Link href="/cosmic-recipe" className="t-mono rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.1em] text-amber-200 hover:bg-amber-400/20 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
        Spend ESMS: AI Formula →
      </Link>
      <Link href="/vessel" className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-white/75 hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2">
        Vault →
      </Link>
    </div>
  );
}

function FocusStepper({ committedEsmsAmount, locked, onCommitChange }: { readonly committedEsmsAmount: number; readonly locked: boolean; readonly onCommitChange: (n: number) => void }): JSX.Element {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="ESMS catalyst focus commitment">
      <span className="t-mono text-[10px] uppercase tracking-[0.08em] text-white/55">Catalyst Focus:</span>
      {[1, 2, 3, 5].map((n) => (
        <button key={n} type="button" disabled={locked} aria-pressed={committedEsmsAmount === n} onClick={(): void => onCommitChange(n)} className={`t-mono rounded border px-2 py-0.5 text-[10px] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${committedEsmsAmount === n ? "border-amber-400/70 bg-amber-400/20 text-amber-100" : "border-white/15 bg-white/[0.03] text-white/60 hover:text-white disabled:opacity-45"}`}>
          {n}×
        </button>
      ))}
    </div>
  );
}

function SpendToggleControl({
  catalystAxis,
  committedEsmsAmount,
  spendRealEsms,
  isAuthenticated,
  locked,
  onChange,
}: {
  readonly catalystAxis: EsmsCatalystAxis;
  readonly committedEsmsAmount: number;
  readonly spendRealEsms: boolean;
  readonly isAuthenticated: boolean;
  readonly locked: boolean;
  readonly onChange: (enabled: boolean) => void;
}): JSX.Element | null {
  if (!isAuthenticated) return null;
  const meta = ESMS_CATALYST_META[catalystAxis];
  return (
    <label className="inline-flex items-center gap-2 text-[10.5px] text-white/80 cursor-pointer">
      <input
        type="checkbox"
        checked={spendRealEsms}
        disabled={locked}
        onChange={(e): void => onChange(e.target.checked)}
        className="rounded border-white/25 bg-black/40 text-amber-400 focus:ring-amber-400"
      />
      <span className="t-mono">
        Commit Real ESMS on Ignition ({committedEsmsAmount} {meta.symbol} {catalystAxis})
      </span>
    </label>
  );
}

function EsmsTreasuryStrip(p: {
  readonly catalystAxis: EsmsCatalystAxis;
  readonly dominantSkyAxis: EsmsCatalystAxis;
  readonly skyEsms: EsmsValues;
  readonly balances: TokenBalances | null;
  readonly canClaimDaily: boolean;
  readonly isAuthenticated: boolean;
  readonly committedEsmsAmount: number;
  readonly spendRealEsms: boolean;
  readonly economyError: string | null;
  readonly locked: boolean;
  readonly onCommitChange: (amount: number) => void;
  readonly onSpendRealEsmsChange: (enabled: boolean) => void;
  readonly onClaimDaily: () => void;
}): JSX.Element {
  const domMeta = ESMS_CATALYST_META[p.dominantSkyAxis];
  return (
    <div className="rounded-xl border border-amber-400/25 bg-gradient-to-r from-amber-500/[0.07] via-purple-500/[0.06] to-sky-500/[0.06] p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="t-mono rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-200">
            Sky Favors {domMeta.symbol} {p.dominantSkyAxis}
          </span>
          <span className="t-mono text-[10.5px] text-white/65">
            {ESMS_AXES.map((ax) => `${ESMS_CATALYST_META[ax].symbol} ${p.skyEsms[ax].toFixed(2)}`).join(" · ")}
          </span>
        </div>
        <TreasuryActions isAuthenticated={p.isAuthenticated} canClaimDaily={p.canClaimDaily} onClaimDaily={p.onClaimDaily} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5 text-[11px] text-white/70">
        {p.balances ? (
          <span className="t-mono">
            Your Vessel Balance: <span className="text-amber-200">🝇 {p.balances.spirit.toFixed(1)}</span> · <span className="text-sky-200">🝑 {p.balances.essence.toFixed(1)}</span> · <span className="text-emerald-200">🝙 {p.balances.matter.toFixed(1)}</span> · <span className="text-purple-200">🝉 {p.balances.substance.toFixed(1)}</span>
          </span>
        ) : (
          <span>Free Bench Mode — the Vessel runs client-side for free. Earn ESMS by cooking, claiming daily yield, or minting AI formulas.</span>
        )}
        <FocusStepper committedEsmsAmount={p.committedEsmsAmount} locked={p.locked} onCommitChange={p.onCommitChange} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SpendToggleControl catalystAxis={p.catalystAxis} committedEsmsAmount={p.committedEsmsAmount} spendRealEsms={p.spendRealEsms} isAuthenticated={p.isAuthenticated} locked={p.locked} onChange={p.onSpendRealEsmsChange} />
        {p.economyError ? <span role="alert" className="t-mono text-[10.5px] text-rose-300">{p.economyError}</span> : null}
      </div>
    </div>
  );
}

function CatalystCards({ catalystAxis, dominantSkyAxis, locked, onSelectAxis }: { readonly catalystAxis: EsmsCatalystAxis; readonly dominantSkyAxis: EsmsCatalystAxis; readonly locked: boolean; readonly onSelectAxis: (axis: EsmsCatalystAxis) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="group" aria-label="Choose ESMS experiment catalyst">
      {EXPERIMENT_PROTOCOLS.map((preset) => {
        const meta = ESMS_CATALYST_META[preset.catalystAxis];
        const active = catalystAxis === preset.catalystAxis;
        return (
          <button key={preset.id} type="button" disabled={locked} aria-pressed={active} aria-label={`${preset.catalystAxis} catalyst — ${meta.tagline}`} onClick={(): void => onSelectAxis(preset.catalystAxis)} className={`text-left rounded-xl border p-3.5 transition-all focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${active ? `${meta.borderClass} ${meta.bgClass} ring-1 ring-white/15` : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.04]"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-bold" style={{ color: meta.accentHex }}>{meta.symbol} {preset.catalystAxis}</span>
              {dominantSkyAxis === preset.catalystAxis ? <span className="t-mono rounded-full border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.08em] text-amber-200">Sky Pick</span> : null}
            </div>
            <div className="mt-1 text-xs font-semibold text-white/90">{meta.tagline}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-white/55">{meta.culinaryPromise}</p>
            <div className="t-mono mt-2 text-[9.5px] text-white/45">{preset.vesselState.temperatureC}°C · {preset.vesselState.pressureKpa} kPa · {preset.vesselState.durationMinutes ?? 20}m</div>
          </button>
        );
      })}
    </div>
  );
}

function SubjectInputs({ title, hypothesis, locked, onTitleChange, onHypothesisChange }: { readonly title: string; readonly hypothesis: string; readonly locked: boolean; readonly onTitleChange: (v: string) => void; readonly onHypothesisChange: (v: string) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
      <div className="md:col-span-5">
        <label htmlFor="exp-title-input" className="t-mono block text-[10px] uppercase tracking-[0.12em] text-white/55 mb-1">Experiment Subject</label>
        <input id="exp-title-input" type="text" disabled={locked} value={title} maxLength={90} onChange={(e): void => onTitleChange(e.target.value)} className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 disabled:opacity-60" />
      </div>
      <div className="md:col-span-7">
        <label htmlFor="exp-hypothesis-input" className="t-mono block text-[10px] uppercase tracking-[0.12em] text-white/55 mb-1">Working Hypothesis</label>
        <input id="exp-hypothesis-input" type="text" disabled={locked} value={hypothesis} maxLength={220} onChange={(e): void => onHypothesisChange(e.target.value)} className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 disabled:opacity-60" />
      </div>
    </div>
  );
}

export function ExperimentIntroAndEsmsBar(props: ExperimentIntroProps): JSX.Element {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <div className="t-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">Act I · Introduction &amp; ESMS Intention</div>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-white/75">
          Every great dish begins as a physical experiment under a specific sky. Pick an <strong className="text-white">ESMS catalyst</strong> to tune the <strong className="text-white">Vas Hermeticum</strong> (temperature, pressure, humidity, and cookware mass). When you ignite the vessel, the <strong className="text-amber-200">exact chart of that moment</strong> is permanently sealed onto your procedure, creating a repeatable culinary record.
        </p>
      </div>
      <EsmsTreasuryStrip catalystAxis={props.catalystAxis} dominantSkyAxis={props.dominantSkyAxis} skyEsms={props.skyEsms} balances={props.balances} canClaimDaily={props.canClaimDaily} isAuthenticated={props.isAuthenticated} committedEsmsAmount={props.committedEsmsAmount} spendRealEsms={props.spendRealEsms} economyError={props.economyError} locked={props.locked} onCommitChange={props.onCommitChange} onSpendRealEsmsChange={props.onSpendRealEsmsChange} onClaimDaily={props.onClaimDaily} />
      <CatalystCards catalystAxis={props.catalystAxis} dominantSkyAxis={props.dominantSkyAxis} locked={props.locked} onSelectAxis={props.onSelectAxis} />
      <SubjectInputs title={props.title} hypothesis={props.hypothesis} locked={props.locked} onTitleChange={props.onTitleChange} onHypothesisChange={props.onHypothesisChange} />
    </div>
  );
}
