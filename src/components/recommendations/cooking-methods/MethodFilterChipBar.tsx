"use client";

import React, { type JSX } from "react";
import { InstrumentLabel } from "@/components/recommendations/instrument";
import {
  countActiveMethodFilters,
  EMPTY_METHOD_FILTER_CHIPS,
  METHOD_FILTER_CHIP_DEFS,
  type ActiveMethodFilterChips,
  type MethodFilterChipKey,
} from "@/lib/cookingMethods/scoreTypes";

interface MethodFilterChipBarProps {
  activeChips: ActiveMethodFilterChips;
  onToggleChip: (key: MethodFilterChipKey) => void;
  onReset: () => void;
}

export function MethodFilterChipBar({
  activeChips,
  onToggleChip,
  onReset,
}: MethodFilterChipBarProps): JSX.Element {
  const activeCount = countActiveMethodFilters(activeChips);

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-alchm-line pt-3">
      <InstrumentLabel>Filters</InstrumentLabel>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Cooking method physics filters">
        {METHOD_FILTER_CHIP_DEFS.map((chip) => {
          const isSelected = activeChips[chip.key];
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => onToggleChip(chip.key)}
              title={chip.description}
              aria-pressed={isSelected}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "border-alchm-line text-alchm-fg-mute hover:border-alchm-line-hi hover:text-alchm-fg-dim"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
      {activeCount > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="ml-auto rounded-full border border-alchm-line-hi px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-alchm-fg-mute transition-colors hover:text-alchm-fg"
        >
          Clear ({activeCount})
        </button>
      )}
    </div>
  );
}

export { EMPTY_METHOD_FILTER_CHIPS };
