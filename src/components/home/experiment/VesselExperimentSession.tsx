"use client";

/**
 * VesselExperimentSession — Front-page Vas Hermeticum cooking experiment
 * coordinator uniting Acts I–V: ESMS intention & treasury temptation, physical
 * vessel & IAPWS-IF97 parameters, sealed Chart of the Moment ignition, guided
 * 4-stage procedure with live timer, and sensory dossier archive.
 */

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState, type JSX } from "react";
import { setVesselState } from "@/components/lab/useVesselState";
import { useAlchemicalSafe } from "@/contexts/AlchemicalContext/hooks";
import { VESSELS_DERIVED, getVessel, type VesselDerived } from "@/data/cooking/vessels";
import { useTokenEconomy } from "@/hooks/useTokenEconomy";
import { readVessel, type VesselReading } from "@/lib/cooking/thermoVessel";
import { clampVesselState, type VesselState } from "@/lib/cooking/vesselState";
import { discoverSurface, firePractice } from "@/lib/economy/practiceClient";
import { computeStageTransformation, type TransformationState } from "@/utils/cauldronTransformation";
import { ExperimentInceptionChartCard } from "./ExperimentInceptionChartCard";
import { ExperimentIntroAndEsmsBar } from "./ExperimentIntroAndEsmsBar";
import { ExperimentParametersPanel } from "./ExperimentParametersPanel";
import { ExperimentProcedureAndLog } from "./ExperimentProcedureAndLog";
import { buildExperimentProcedure, getProtocolByAxis } from "./experimentProtocols";
import {
  generateExperimentId,
  loadExperimentArchive,
  saveExperimentArchive,
  type EsmsCatalystAxis,
  type ExperimentSessionRecord,
} from "./experimentTypes";
import {
  buildInceptionChartSnapshot,
  computePlanetaryHourLabel,
  fetchLiveExperimentSky,
  findDominantEsmsAxis,
  type LiveExperimentSky,
} from "./inceptionChartBuilder";

function resolveVessel(vesselId: string): VesselDerived {
  const found = getVessel(vesselId);
  if (found) return found;
  const [fallback] = VESSELS_DERIVED;
  if (!fallback) throw new Error("VESSELS_DERIVED is empty");
  return fallback;
}

function safePhysics(
  vesselState: VesselState,
): { readonly reading: VesselReading | null; readonly transformation: TransformationState | null } {
  try {
    const reading = readVessel(vesselState);
    const transformation = computeStageTransformation(
      vesselState,
      reading,
      vesselState.durationMinutes ?? 20,
    );
    return { reading, transformation };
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

function upsertArchive(
  list: readonly ExperimentSessionRecord[],
  record: ExperimentSessionRecord,
): ExperimentSessionRecord[] {
  const filtered = list.filter((r) => r.id !== record.id);
  const next = [record, ...filtered].slice(0, 10);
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

function useExperimentSkyAndArchive(): { readonly liveSky: LiveExperimentSky | null; readonly archive: ExperimentSessionRecord[]; readonly setArchive: React.Dispatch<React.SetStateAction<ExperimentSessionRecord[]>> } {
  const [liveSky, setLiveSky] = useState<LiveExperimentSky | null>(null);
  const [archive, setArchive] = useState<ExperimentSessionRecord[]>([]);
  useEffect((): (() => void) => {
    discoverSurface("vessel_experiment");
    setArchive(loadExperimentArchive());
    let active = true;
    fetchLiveExperimentSky().then((sky): void => { if (active && sky) setLiveSky(sky); }).catch(() => {});
    return (): void => { active = false; };
  }, []);
  return { liveSky, archive, setArchive };
}

export function VesselExperimentSession(): JSX.Element {
  const { status: authStatus } = useSession();
  const isAuthenticated = authStatus === "authenticated";
  const alch = useAlchemicalSafe();
  const economy = useTokenEconomy();
  const { liveSky, archive, setArchive } = useExperimentSkyAndArchive();
  const [session, setSession] = useState<ExperimentSessionRecord>(() => createDraftSession("Matter"));
  const vessel = useMemo(() => resolveVessel(session.vesselId), [session.vesselId]);
  const physics = useMemo(() => safePhysics(session.vesselState), [session.vesselState]);
  const liveEsms = liveSky?.esms ?? { Spirit: 1, Essence: 1, Matter: 1, Substance: 1 };
  const handleSelectAxis = (axis: EsmsCatalystAxis): void => {
    if (session.status !== "configuring") return;
    const preset = getProtocolByAxis(axis);
    setSession((prev) => rebuildDraftSession({ ...prev, title: preset.defaultTitle, hypothesis: preset.hypothesis, protocolId: preset.id }, preset.vesselId, preset.vesselState, axis));
  };
  const handleIgnite = (): void => {
    const fallbackPositions = normalizeFallbackPositions(alch?.planetaryPositions ?? {});
    const chart = buildInceptionChartSnapshot({
      now: new Date(), liveSky,
      ...(Object.keys(fallbackPositions).length > 0 ? { fallbackPositions } : {}),
      ...(alch?.planetaryHour ? { contextPlanetaryHour: String(alch.planetaryHour) } : {}),
      ...(typeof alch?.isDaytime === "boolean" ? { contextIsDiurnal: alch.isDaytime } : {}),
    });
    const stamped: ExperimentSessionRecord = { ...session, status: "active", activeStepIndex: 0, inceptionChart: chart };
    setSession(stamped); setArchive((prev) => upsertArchive(prev, stamped)); firePractice("recommendation_acted", stamped.protocolId);
    document.getElementById("experiment-inception-chart")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const handleCompleteStep = (stepIndex: number): void => {
    const stamp = new Date().toISOString();
    const steps = session.steps.map((s) => (s.index === stepIndex ? { ...s, completedAtIso: stamp } : s));
    const updated: ExperimentSessionRecord = { ...session, steps, activeStepIndex: Math.min(steps.length - 1, stepIndex + 1) };
    setSession(updated); if (updated.inceptionChart) setArchive((prev) => upsertArchive(prev, updated));
  };
  const patchSession = (updater: (p: ExperimentSessionRecord) => ExperimentSessionRecord): void => {
    setSession((p) => { const next = updater(p); if (next.inceptionChart) setArchive((a) => upsertArchive(a, next)); return next; });
  };
  return (
    <div className="space-y-5">
      <ExperimentIntroAndEsmsBar title={session.title} hypothesis={session.hypothesis} catalystAxis={session.catalystAxis} committedEsmsAmount={session.committedEsmsAmount} dominantSkyAxis={findDominantEsmsAxis(liveEsms)} skyEsms={liveEsms} balances={economy.balances} canClaimDaily={economy.canClaimDaily} isAuthenticated={isAuthenticated} locked={session.status !== "configuring"} onSelectAxis={handleSelectAxis} onTitleChange={(title): void => setSession((p) => ({ ...p, title }))} onHypothesisChange={(hypothesis): void => setSession((p) => ({ ...p, hypothesis }))} onCommitChange={(committedEsmsAmount): void => setSession((p) => ({ ...p, committedEsmsAmount }))} onClaimDaily={(): void => { economy.claimDaily().catch(() => {}); }} />
      <ExperimentParametersPanel vessel={vessel} state={session.vesselState} reading={physics.reading} transformation={physics.transformation} status={session.status} onVesselChange={(vid): void => setSession((p) => rebuildDraftSession(p, vid, p.vesselState, p.catalystAxis))} onStatePatch={(patch): void => setSession((p) => rebuildDraftSession(p, p.vesselId, { ...p.vesselState, ...patch }, p.catalystAxis))} onIgnite={handleIgnite} onReset={(): void => setSession(createDraftSession(session.catalystAxis))} />
      <ExperimentInceptionChartCard sessionId={session.id} catalystAxis={session.catalystAxis} committedEsmsAmount={session.committedEsmsAmount} livePlanetaryHour={computePlanetaryHourLabel(new Date(), alch?.planetaryHour ? String(alch.planetaryHour) : undefined)} liveIsDiurnal={liveSky?.isDiurnal ?? alch?.isDaytime ?? true} {...(session.inceptionChart !== undefined ? { chart: session.inceptionChart } : {})} />
      <ExperimentProcedureAndLog session={session} vesselName={vessel.name} archive={archive} onCompleteStep={handleCompleteStep} onSelectStep={(activeStepIndex): void => setSession((p) => ({ ...p, activeStepIndex }))} onScoreChange={(axis, score): void => patchSession((p) => ({ ...p, sensoryScores: { ...p.sensoryScores, [axis]: score } }))} onNotesChange={(notes): void => patchSession((p) => ({ ...p, notes }))} onCompleteSession={(): void => patchSession((p) => ({ ...p, status: "completed", completedAtIso: new Date().toISOString() }))} onLoadArchived={(rec): void => setSession(rec)} onDeleteArchived={(id): void => setArchive((prev) => { const next = prev.filter((r) => r.id !== id); saveExperimentArchive(next); return next; })} />
    </div>
  );
}

export default VesselExperimentSession;
