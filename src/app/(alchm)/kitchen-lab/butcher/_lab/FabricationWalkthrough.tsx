"use client";

import { useEffect, useMemo, useRef, type JSX } from "react";
import type { CarcassFabricationView, FabricationWalkthrough } from "@/data/butcher/fabricationWalkthroughs";
import {
  estimateFabricationSequence,
  type FabricationPieceEstimate,
  type FabricationSequenceEstimate,
} from "@/lib/butcher/science/fabricationSequenceEstimate";
import type { SpeciesId } from "@/lib/butcher/types";
import { useButcherUnit } from "./ButcherUnitControl";
import { FabricationSequence, FabricationSetup, type FabricationPosition } from "./FabricationSequence";
import { FabricationWeightBreakdown } from "./FabricationWeightBreakdown";
import { useBreakdownFabrication } from "./useBreakdownFabrication";
import { useFabricationWeight } from "./useFabricationWeight";
import type { ButcherLabState } from "./useButcherLab";

export interface FabricationWalkthroughSession {
  readonly position: FabricationPosition;
  readonly fabrication: CarcassFabricationView;
  readonly inspectedCutId: string | null;
  readonly inspectedPieceEstimate: FabricationPieceEstimate | undefined;
  readonly startingWeight: string;
  readonly estimate: FabricationSequenceEstimate | null;
  readonly start: (sequence: FabricationWalkthrough) => void;
  readonly chooseCut: (cutId: string) => void;
  readonly updateWeight: (value: string) => void;
}

export function FabricationWalkthroughTop({ session }: {
  readonly session: FabricationWalkthroughSession | null;
}): JSX.Element | null {
  if (session === null) return null;
  return (
    <>
      <FabricationSetup
        sequence={session.position.sequence}
        onChange={session.start}
        startingWeight={session.startingWeight}
        invalidWeight={session.startingWeight !== "" && !session.estimate}
        onWeightChange={session.updateWeight}
      />
      {session.estimate ? (
        <FabricationWeightBreakdown estimate={session.estimate} profile={session.position.sequence.yieldProfile} />
      ) : null}
    </>
  );
}

export function FabricationWalkthroughSection({
  lab,
  onSelectCut,
  onSessionChange,
  onExit,
}: {
  readonly lab: ButcherLabState;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onSessionChange: (session: FabricationWalkthroughSession) => void;
  readonly onExit: () => void;
}): JSX.Element {
  const { position, inspectedCutId, start, chooseStep, chooseCut } = useBreakdownFabrication({ lab, onSelectCut, onExit });
  const { grams: startingG, text: startingWeight, update: updateWeight } = useFabricationWeight(position.sequence.id, useButcherUnit());
  const estimate = useMemo(
    () => (startingG === null ? null : estimateFabricationSequence(position.sequence, startingG)),
    [position.sequence, startingG],
  );
  const inspectedPieceEstimate = useMemo(
    () => estimate?.outputs.find((output): output is FabricationPieceEstimate => output.kind === "finished" && output.cutId === inspectedCutId),
    [estimate, inspectedCutId],
  );
  const fabrication = useMemo<CarcassFabricationView>(() => {
    const cutIds = position.sequence.steps.map((step) => step.cutId);
    return { cutIds, completedCutIds: cutIds.slice(0, position.index), activePlane: position.sequence.steps[position.index]?.cutPlane ?? null };
  }, [position]);
  const actionsRef = useRef({ start, chooseCut, updateWeight });
  actionsRef.current = { start, chooseCut, updateWeight };
  const actions = useMemo(() => ({
    start: (sequence: FabricationWalkthrough): void => actionsRef.current.start(sequence),
    chooseCut: (cutId: string): void => actionsRef.current.chooseCut(cutId),
    updateWeight: (value: string): void => actionsRef.current.updateWeight(value),
  }), []);
  const session = useMemo<FabricationWalkthroughSession>(
    () => ({ position, fabrication, inspectedCutId, inspectedPieceEstimate, startingWeight, estimate, ...actions }),
    [position, fabrication, inspectedCutId, inspectedPieceEstimate, startingWeight, estimate, actions],
  );
  useEffect(() => {
    onSessionChange(session);
  }, [onSessionChange, session]);
  return (
    <FabricationSequence position={position} cut={lab.cut} onSelect={chooseStep} onChooseCut={chooseCut} inspectedCutId={inspectedCutId} />
  );
}
