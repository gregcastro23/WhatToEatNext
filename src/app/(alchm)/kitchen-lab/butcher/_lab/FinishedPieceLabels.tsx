import { getCutById } from "@/data/butcher/cutsCatalogue";
import { FABRICATION_WALKTHROUGHS } from "@/data/butcher/fabricationWalkthroughs";
import type { JSX, RefObject } from "react";

const boardLabels = new Map<string, string>(FABRICATION_WALKTHROUGHS.flatMap((sequence) => sequence.steps.flatMap((step) =>
  "boardLabel" in step ? [[step.cutId, step.boardLabel] as const] : [],
)));

export function FinishedPieceLabels({ layerRef, cutIds, inspectedCutId, onSelect }: {
  readonly layerRef: RefObject<HTMLDivElement | null>;
  readonly cutIds: readonly string[];
  readonly inspectedCutId: string | null | undefined;
  readonly onSelect: (cutId: string) => void;
}): JSX.Element | null {
  if (!cutIds.length) return null;
  return (
    <div ref={layerRef} className="bt-fab-board-labels" role="group" aria-label="Finished pieces on the butcher block">
      {cutIds.map((id) => {
        const cut = getCutById(id);
        return cut ? (
          <button
            key={id} type="button" data-board-cut={id} aria-label={`Inspect ${cut.name}`}
            aria-pressed={inspectedCutId === id} onClick={() => onSelect(id)}
          >
            {boardLabels.get(id) ?? cut.name}
          </button>
        ) : null;
      })}
    </div>
  );
}
