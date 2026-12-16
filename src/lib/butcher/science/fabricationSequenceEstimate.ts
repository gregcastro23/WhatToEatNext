import type { FabricationWalkthrough } from "@/data/butcher/fabricationWalkthroughs";

const WHOLE_INPUT = 10_000;
const MAX_STARTING_G = Math.floor(Number.MAX_SAFE_INTEGER / WHOLE_INPUT);

type OutputShare = { readonly basisPoints: number } & (
  | { readonly kind: "finished"; readonly cutId: string }
  | { readonly kind: "retained" | "trim" | "bone" | "loss"; readonly label: string }
);

export type FabricationEstimatedOutput = OutputShare & { readonly weightG: number };
export type FabricationPieceEstimate = Extract<FabricationEstimatedOutput, { readonly kind: "finished" }>;

export interface FabricationSequenceEstimate {
  readonly outputs: readonly FabricationEstimatedOutput[];
  readonly usableG: number;
  readonly usablePct: number;
}

function outputShares(sequence: FabricationWalkthrough): readonly OutputShare[] {
  const profile = sequence.yieldProfile;
  const outputs: OutputShare[] = sequence.steps.map(({ cutId, yieldBasisPoints }) => ({
    kind: "finished", cutId, basisPoints: yieldBasisPoints,
  }));
  if (profile.retainedCut) outputs.push({ kind: "retained", ...profile.retainedCut });
  outputs.push(
    { kind: "trim", label: "Trim", basisPoints: profile.trimBasisPoints },
    { kind: "bone", label: "Removed bone", basisPoints: profile.removedBoneBasisPoints },
    { kind: "loss", label: "Purge & cutting loss", basisPoints: profile.lossBasisPoints },
  );
  return outputs;
}

export function estimateFabricationSequence(sequence: FabricationWalkthrough, startingG: number): FabricationSequenceEstimate | null {
  if (!Number.isSafeInteger(startingG) || startingG < 1 || startingG > MAX_STARTING_G) return null;
  const shares = outputShares(sequence);
  if (shares.some(({ basisPoints }) => !Number.isInteger(basisPoints) || basisPoints < 0) ||
      shares.reduce((sum, { basisPoints }) => sum + basisPoints, 0) !== WHOLE_INPUT) return null;

  const outputs = shares.map((share) => ({ ...share, weightG: Math.floor((startingG * share.basisPoints) / WHOLE_INPUT) }));
  const gramsLeft = startingG - outputs.reduce((sum, output) => sum + output.weightG, 0);
  // Give leftover grams to the largest fractional shares so the ledger adds up on the scale.
  const remainder = ({ basisPoints }: OutputShare): number => (startingG * basisPoints) % WHOLE_INPUT;
  const roundingOrder = outputs.toSorted((a, b) => remainder(b) - remainder(a));
  for (const output of roundingOrder.slice(0, gramsLeft)) output.weightG += 1;

  const usable = outputs.filter(({ kind }) => kind === "finished" || kind === "retained");
  return {
    outputs,
    usableG: usable.reduce((sum, output) => sum + output.weightG, 0),
    usablePct: usable.reduce((sum, output) => sum + output.basisPoints, 0) / 100,
  };
}

