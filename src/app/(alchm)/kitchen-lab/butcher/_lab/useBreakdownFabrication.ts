"use client";

import { useEffect, useRef, useState } from "react";
import { defaultFabricationWalkthrough, type FabricationWalkthrough } from "@/data/butcher/fabricationWalkthroughs";
import type { SpeciesId } from "@/lib/butcher/types";
import type { FabricationPosition } from "./FabricationSequence";
import type { ButcherLabState } from "./useButcherLab";

export interface BreakdownFabricationState {
  readonly position: FabricationPosition;
  readonly inspectedCutId: string | null;
  readonly start: (sequence: FabricationWalkthrough) => void;
  readonly chooseStep: (index: number) => void;
  readonly chooseCut: (cutId: string) => void;
}

function focusedCutId({ sequence, index }: FabricationPosition): string | undefined {
  return sequence.steps[Math.min(index, sequence.steps.length - 1)]?.cutId;
}

export function useBreakdownFabrication({ lab, onSelectCut, onExit }: {
  readonly lab: ButcherLabState;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
  readonly onExit: () => void;
}): BreakdownFabricationState {
  const [position, setPosition] = useState<FabricationPosition>(() => ({
    sequence: defaultFabricationWalkthrough(lab.cut),
    index: 0,
  }));
  const [inspectedCutId, setInspectedCutId] = useState<string | null>(null);
  const syncedRef = useRef(false);
  const callbacksRef = useRef({ onSelectCut, onExit, clearHover: (): void => lab.setHoveredCutId(null) });
  callbacksRef.current = { onSelectCut, onExit, clearHover: (): void => lab.setHoveredCutId(null) };

  useEffect(() => {
    const expectedCutId = focusedCutId(position);
    if (!syncedRef.current) {
      if (expectedCutId && expectedCutId !== lab.cut.id) {
        callbacksRef.current.clearHover();
        callbacksRef.current.onSelectCut(position.sequence.speciesId, expectedCutId);
      } else {
        syncedRef.current = true;
      }
      return;
    }
    if (expectedCutId !== lab.cut.id) callbacksRef.current.onExit();
  }, [position, lab.cut.id]);

  const moveTo = (sequence: FabricationWalkthrough, index: number): void => {
    if (index < 0 || index > sequence.steps.length) return;
    const cutId = focusedCutId({ sequence, index });
    if (!cutId) return;
    lab.setHoveredCutId(null);
    if (cutId !== lab.cut.id) onSelectCut(sequence.speciesId, cutId);
    if (!sequence.steps.slice(0, index).some((step) => step.cutId === inspectedCutId)) setInspectedCutId(null);
    setPosition({ sequence, index });
  };
  const start = (sequence: FabricationWalkthrough): void => moveTo(sequence, 0);
  const chooseStep = (index: number): void => moveTo(position.sequence, index);
  const chooseCut = (cutId: string): void => {
    const index = position.sequence.steps.findIndex((step) => step.cutId === cutId);
    if (index === -1) return;
    if (index < position.index) setInspectedCutId(cutId);
    else chooseStep(index);
  };
  return { position, inspectedCutId, start, chooseStep, chooseCut };
}
