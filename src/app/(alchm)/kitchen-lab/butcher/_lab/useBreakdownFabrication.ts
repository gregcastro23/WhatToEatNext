"use client";

import { useState } from "react";
import { defaultFabricationWalkthrough, type FabricationWalkthrough } from "@/data/butcher/fabricationWalkthroughs";
import type { SpeciesId } from "@/lib/butcher/types";
import type { FabricationPosition } from "./FabricationSequence";
import type { ButcherLabState } from "./useButcherLab";

interface BreakdownFabricationState {
  readonly position: FabricationPosition | null;
  readonly inspectedCutId: string | null;
  readonly toggle: () => void;
  readonly start: (sequence: FabricationWalkthrough) => void;
  readonly chooseStep: (index: number) => void;
  readonly chooseCut: (cutId: string) => void;
}

function focusedCutId({ sequence, index }: FabricationPosition): string | undefined {
  return sequence.steps[Math.min(index, sequence.steps.length - 1)]?.cutId;
}

export function useBreakdownFabrication({ lab, onSelectCut }: {
  readonly lab: ButcherLabState;
  readonly onSelectCut: (speciesId: SpeciesId, cutId: string) => void;
}): BreakdownFabricationState {
  const [position, setPosition] = useState<FabricationPosition | null>(null);
  const [inspectedCutId, setInspectedCutId] = useState<string | null>(null);
  if (position && focusedCutId(position) !== lab.cut.id) {
    setPosition(null);
    setInspectedCutId(null);
  }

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
  const chooseStep = (index: number): void => {
    if (position) moveTo(position.sequence, index);
  };
  const chooseCut = (cutId: string): void => {
    if (!position) {
      onSelectCut(lab.speciesId, cutId);
      return;
    }
    const index = position.sequence.steps.findIndex((step) => step.cutId === cutId);
    if (index === -1) return;
    if (index < position.index) setInspectedCutId(cutId);
    else chooseStep(index);
  };
  const toggle = (): void => {
    if (position) {
      lab.setHoveredCutId(null);
      setPosition(null);
      setInspectedCutId(null);
    } else {
      start(defaultFabricationWalkthrough(lab.cut));
    }
  };
  return { position, inspectedCutId, toggle, start, chooseStep, chooseCut };
}
