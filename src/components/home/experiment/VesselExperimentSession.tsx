"use client";

/**
 * VesselExperimentSession — Front-page Vas Hermeticum cooking experiment
 * coordinator uniting Acts I–V, authenticated persistence + sign-in merge,
 * optional real ESMS catalyst spend, and server-verified completion rewards.
 */

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useRef, useState, type JSX } from "react";
import { setVesselState } from "@/components/lab/useVesselState";
import { useAlchemicalSafe } from "@/contexts/AlchemicalContext/hooks";
import { VESSELS_DERIVED, getVessel, type VesselDerived } from "@/data/cooking/vessels";
import { useTokenEconomy } from "@/hooks/useTokenEconomy";
import { readVessel, type VesselReading } from "@/lib/cooking/thermoVessel";
import { clampVesselState, type VesselState } from "@/lib/cooking/vesselState";
import { discoverSurface, firePractice, revealPracticeReward } from "@/lib/economy/practiceClient";
import { computeStageTransformation, type TransformationState } from "@/utils/cauldronTransformation";
import { deletePersistedExperiment, fetchPersistedExperiments, mergeLocalExperiments, patchPersistedExperiment, persistExperiment } from "./experimentApiClient";
import { ExperimentInceptionChartCard } from "./ExperimentInceptionChartCard";
import { ExperimentIntroAndEsmsBar } from "./ExperimentIntroAndEsmsBar";
import { ExperimentParametersPanel } from "./ExperimentParametersPanel";
import { ExperimentProcedureAndLog } from "./ExperimentProcedureAndLog";
import { buildExperimentProcedure, getProtocolByAxis } from "./experimentProtocols";
import { generateExperimentId, loadExperimentArchive, saveExperimentArchive, type EsmsCatalystAxis, type ExperimentSessionRecord } from "./experimentTypes";
import { buildInceptionChartSnapshot, computePlanetaryHourLabel, fetchLiveExperimentSky, findDominantEsmsAxis, type LiveExperimentSky } from "./inceptionChartBuilder";

function resolveVessel(vesselId: string): VesselDerived {
  const found = getVessel(vesselId);
  if (found) return found;
  const [fallback] = VESSELS_DERIVED;
  if (!fallback) throw new Error("VESSELS_DERIVED is empty");
  return fallback;
}

function safePhysics(vesselState: VesselState): { readonly reading: VesselReading | null; readonly transformation: TransformationState | null } {
  try {
    const reading = readVessel(vesselState);
    return { reading, transformation: computeStageTransformation(vesselState, reading, vesselState.durationMinutes ?? 20) };
  } catch {
    return { reading: null, transformation: null };
  }
}

function createDraftSession(axis: EsmsCatalystAxis): ExperimentSessionRecord {
  const preset = getProtocolByAxis(axis);
  const vessel = resolveVessel(preset.vesselId);
  const state = clampVesselState(preset.vesselState);
  const { reading, transformation } = safePhysics(state);
  const steps = reading && transformation ? buildExperimentProcedure({ vessel, state, reading, transformation, catalystAxis: axis }) : [];
  return {
    id: generateExperimentId(new Date()), title: preset.defaultTitle, hypothesis: preset.hypothesis,
    catalystAxis: axis, committedEsmsAmount: 2, protocolId: preset.id, vesselId: vessel.id,
    vesselState: state, status: "configuring", activeStepIndex: 0, steps, notes: "",
    sensoryScores: { Spirit: 3, Essence: 3, Matter: 3, Substance: 3 },
  };
}

function upsertArchive(list: readonly ExperimentSessionRecord[], record: ExperimentSessionRecord): ExperimentSessionRecord[] {
  const next = [record, ...list.filter((r) => r.id !== record.id)].slice(0, 10);
  saveExperimentArchive(next);
  return next;
}

function rebuildDraftSession(base: ExperimentSessionRecord, nextVesselId: string, nextState: VesselState, nextAxis: EsmsCatalystAxis): ExperimentSessionRecord {
  const nextVessel = resolveVessel(nextVesselId);
  const clamped = clampVesselState(nextState);
  const nextPhys = safePhysics(clamped);
  const nextSteps = nextPhys.reading && nextPhys.transformation
    ? buildExperimentProcedure({ vessel: nextVessel, state: clamped, reading: nextPhys.reading, transformation: nextPhys.transformation, catalystAxis: nextAxis })
    : base.steps;
  setVesselState(clamped);
  return { ...base, vesselId: nextVessel.id, vesselState: clamped, catalystAxis: nextAxis, steps: nextSteps };
}

function normalizeFallbackPositions(raw: Record<string, { sign?: unknown; degree?: unknown; minute?: unknown; exactLongitude?: unknown; isRetrograde?: unknown } | undefined>): Record<string, { sign: string; degree: number; minute?: number; exactLongitude?: number; isRetrograde?: boolean }> {
  const out: Record<string, { sign: string; degree: number; minute?: number; exactLongitude?: number; isRetrograde?: boolean }> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!v?.sign) continue;
    out[k] = {
      sign: String(v.sign), degree: typeof v.degree === "number" ? v.degree : 0,
      ...(typeof v.minute === "number" ? { minute: v.minute } : {}),
      ...(typeof v.exactLongitude === "number" ? { exactLongitude: v.exactLongitude } : {}),
      ...(typeof v.isRetrograde === "boolean" ? { isRetrograde: v.isRetrograde } : {}),
    };
  }
  return out;
}

function useExperimentSkyAndSync(isAuthenticated: boolean): { readonly liveSky: LiveExperimentSky | null; readonly archive: ExperimentSessionRecord[]; readonly setArchive: React.Dispatch<React.SetStateAction<ExperimentSessionRecord[]>> } {
  const [liveSky, setLiveSky] = useState<LiveExperimentSky | null>(null);
  const [archive, setArchive] = useState<ExperimentSessionRecord[]>([]);
  const syncedAuthRef = useRef(false);
  useEffect((): (() => void) => {
    setArchive(loadExperimentArchive());
    let active = true;
    fetchLiveExperimentSky().then((sky): void => { if (active && sky) setLiveSky(sky); }).catch(() => {});
    return (): void => { active = false; };
  }, []);
  useEffect((): void => {
    if (!isAuthenticated || syncedAuthRef.current) return;
    syncedAuthRef.current = true;
    discoverSurface("vessel_experiment");
    const sync = async (): Promise<void> => {
      const merged = await mergeLocalExperiments(loadExperimentArchive());
      if (merged) { setArchive(merged.experiments.slice(0, 10)); saveExperimentArchive(merged.experiments); return; }
      const remote = await fetchPersistedExperiments();
      if (remote) { setArchive(remote.slice(0, 10)); saveExperimentArchive(remote); }
    };
    sync().catch(() => {});
  }, [isAuthenticated]);
  return { liveSky, archive, setArchive };
}

function useIgniteHandler(opts: {
  readonly isAuthenticated: boolean;
  readonly spendRealEsms: boolean;
  readonly liveSky: LiveExperimentSky | null;
  readonly session: ExperimentSessionRecord;
  readonly alch: ReturnType<typeof useAlchemicalSafe>;
  readonly setEconomyError: (msg: string | null) => void;
  readonly setSession: React.Dispatch<React.SetStateAction<ExperimentSessionRecord>>;
  readonly setArchive: React.Dispatch<React.SetStateAction<ExperimentSessionRecord[]>>;
  readonly refreshEconomy: () => Promise<void>;
  readonly applySaved: (saved: ExperimentSessionRecord, reward?: { readonly tokenType: string; readonly amount: number; readonly hint: string }) => void;
}): () => void {
  return (): void => {
    opts.setEconomyError(null);
    const fallbackPositions = normalizeFallbackPositions(opts.alch?.planetaryPositions ?? {});
    const chart = buildInceptionChartSnapshot({
      now: new Date(), liveSky: opts.liveSky,
      ...(Object.keys(fallbackPositions).length > 0 ? { fallbackPositions } : {}),
      ...(opts.alch?.planetaryHour ? { contextPlanetaryHour: String(opts.alch.planetaryHour) } : {}),
      ...(typeof opts.alch?.isDaytime === "boolean" ? { contextIsDiurnal: opts.alch.isDaytime } : {}),
    });
    const stamped: ExperimentSessionRecord = { ...opts.session, status: "active", activeStepIndex: 0, inceptionChart: chart };
    if (!opts.isAuthenticated) {
      opts.setSession(stamped); opts.setArchive((prev) => upsertArchive(prev, stamped));
      document.getElementById("experiment-inception-chart")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const run = async (): Promise<void> => {
      const res = await persistExperiment({ experiment: stamped, spendEsmsCatalyst: opts.spendRealEsms });
      if (!res.ok) { opts.setEconomyError(res.message); if (res.status === 402) return; opts.setSession(stamped); opts.setArchive((prev) => upsertArchive(prev, stamped)); }
      else { opts.applySaved(res.experiment, res.economy?.reward); if (res.economy?.spent) opts.refreshEconomy().catch(() => {}); firePractice("recommendation_acted", stamped.protocolId); }
      document.getElementById("experiment-inception-chart")?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    run().catch(() => {});
  };
}

export interface VesselExperimentSessionProps {
  readonly initialAxis?: EsmsCatalystAxis;
}

export function VesselExperimentSession({
  initialAxis = "Matter",
}: VesselExperimentSessionProps = {}): JSX.Element {
  const isAuthenticated = useSession().status === "authenticated";
  const alch = useAlchemicalSafe();
  const economy = useTokenEconomy({ enabled: isAuthenticated });
  const { liveSky, archive, setArchive } = useExperimentSkyAndSync(isAuthenticated);
  const [session, setSession] = useState<ExperimentSessionRecord>((): ExperimentSessionRecord => createDraftSession(initialAxis));
  const [spendRealEsms, setSpendRealEsms] = useState(false);
  const [economyError, setEconomyError] = useState<string | null>(null);
  const vessel = useMemo((): VesselDerived => resolveVessel(session.vesselId), [session.vesselId]);
  const physics = useMemo(() => safePhysics(session.vesselState), [session.vesselState]);
  const liveEsms = liveSky?.esms ?? { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 };
  const applySaved = (saved: ExperimentSessionRecord, reward?: { readonly tokenType: string; readonly amount: number; readonly hint: string }): void => {
    setSession(saved); setArchive((prev) => upsertArchive(prev, saved));
    if (reward) { revealPracticeReward({ tokenType: reward.tokenType, amount: reward.amount, hint: reward.hint }); economy.refresh().catch(() => {}); }
  };
  const handleIgnite = useIgniteHandler({ isAuthenticated, spendRealEsms, liveSky, session, alch, setEconomyError, setSession, setArchive, refreshEconomy: economy.refresh, applySaved });
  const patchAndSync = (updater: (p: ExperimentSessionRecord) => ExperimentSessionRecord, syncPatch?: (n: ExperimentSessionRecord) => void): void => {
    setSession((p) => { const next = updater(p); if (next.inceptionChart) setArchive((a) => upsertArchive(a, next)); if (isAuthenticated && next.shareSlug && syncPatch) syncPatch(next); return next; });
  };
  const handleCompleteSession = (): void => {
    const completedAtIso = new Date().toISOString();
    if (isAuthenticated && session.shareSlug) { patchPersistedExperiment(session.id, { status: "completed", completedAtIso, notes: session.notes, sensoryScores: session.sensoryScores }).then((res): void => { if (res.ok) applySaved(res.experiment, res.economy?.reward); }).catch(() => {}); return; }
    patchAndSync((p) => ({ ...p, status: "completed", completedAtIso }));
  };
  const handleTogglePublic = (): void => {
    if (isAuthenticated && session.shareSlug) patchPersistedExperiment(session.id, { isPublic: !session.isPublic }).then((res): void => { if (res.ok) applySaved(res.experiment); }).catch(() => {});
  };
  return (
    <div className="space-y-5">
      <ExperimentIntroAndEsmsBar title={session.title} hypothesis={session.hypothesis} catalystAxis={session.catalystAxis} committedEsmsAmount={session.committedEsmsAmount} spendRealEsms={spendRealEsms} economyError={economyError} dominantSkyAxis={findDominantEsmsAxis(liveEsms)} skyEsms={liveEsms} balances={economy.balances} canClaimDaily={economy.canClaimDaily} isAuthenticated={isAuthenticated} locked={session.status !== "configuring"} onSelectAxis={(axis): void => { if (session.status !== "configuring") return; const preset = getProtocolByAxis(axis); setEconomyError(null); setSession((prev) => rebuildDraftSession({ ...prev, title: preset.defaultTitle, hypothesis: preset.hypothesis, protocolId: preset.id }, preset.vesselId, preset.vesselState, axis)); }} onTitleChange={(title): void => setSession((p) => ({ ...p, title }))} onHypothesisChange={(hypothesis): void => setSession((p) => ({ ...p, hypothesis }))} onCommitChange={(committedEsmsAmount): void => setSession((p) => ({ ...p, committedEsmsAmount }))} onSpendRealEsmsChange={setSpendRealEsms} onClaimDaily={(): void => { economy.claimDaily().catch(() => {}); }} />
      <ExperimentParametersPanel vessel={vessel} state={session.vesselState} reading={physics.reading} transformation={physics.transformation} status={session.status} onVesselChange={(vid): void => setSession((p) => rebuildDraftSession(p, vid, p.vesselState, p.catalystAxis))} onStatePatch={(patch): void => setSession((p) => rebuildDraftSession(p, p.vesselId, { ...p.vesselState, ...patch }, p.catalystAxis))} onIgnite={handleIgnite} onReset={(): void => { setEconomyError(null); setSession(createDraftSession(session.catalystAxis)); }} />
      <ExperimentInceptionChartCard sessionId={session.id} catalystAxis={session.catalystAxis} committedEsmsAmount={session.committedEsmsAmount} livePlanetaryHour={computePlanetaryHourLabel(new Date(), alch?.planetaryHour ? String(alch.planetaryHour) : undefined)} liveIsDiurnal={liveSky?.isDiurnal ?? alch?.isDaytime ?? true} {...(session.inceptionChart !== undefined ? { chart: session.inceptionChart } : {})} />
      <ExperimentProcedureAndLog session={session} vesselName={vessel.name} archive={archive} isAuthenticated={isAuthenticated} onCompleteStep={(idx): void => { const stamp = new Date().toISOString(); patchAndSync((p) => ({ ...p, steps: p.steps.map((s) => (s.index === idx ? { ...s, completedAtIso: stamp } : s)), activeStepIndex: Math.min(p.steps.length - 1, idx + 1) }), (n) => { patchPersistedExperiment(n.id, { steps: n.steps, activeStepIndex: n.activeStepIndex }).catch(() => {}); }); }} onSelectStep={(activeStepIndex): void => setSession((p) => ({ ...p, activeStepIndex }))} onScoreChange={(axis, score): void => patchAndSync((p) => ({ ...p, sensoryScores: { ...p.sensoryScores, [axis]: score } }), (n) => { patchPersistedExperiment(n.id, { sensoryScores: n.sensoryScores }).catch(() => {}); })} onNotesChange={(notes): void => patchAndSync((p) => ({ ...p, notes }), (n) => { patchPersistedExperiment(n.id, { notes: n.notes }).catch(() => {}); })} onCompleteSession={handleCompleteSession} onTogglePublic={handleTogglePublic} onLoadArchived={(rec): void => setSession(rec)} onDeleteArchived={(id): void => { setArchive((prev) => { const next = prev.filter((r) => r.id !== id); saveExperimentArchive(next); return next; }); if (isAuthenticated) deletePersistedExperiment(id).catch(() => {}); }} />
    </div>
  );
}

export default VesselExperimentSession;
