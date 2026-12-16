import { useEffect, useState } from "react";
import { z } from "zod";
import { MAX_BATCH_LOT_REFERENCE_LENGTH } from "@/lib/butcher/science/yieldBatchLog";
import type { AnatomicalCut } from "@/lib/butcher/types";

const draftValue = z.string().max(32);
const draftSchema = z.object({
  mode: z.enum(["plan", "actual"]),
  portions: draftValue,
  portionG: draftValue,
  purchasePrice: draftValue,
  sellingPrice: draftValue,
  poundFields: z.array(z.string()).default([]),
  purchasedKg: draftValue,
  usableKg: draftValue,
  trimKg: draftValue,
  boneKg: draftValue,
  otherKg: draftValue,
  lotReference: z.string().max(MAX_BATCH_LOT_REFERENCE_LENGTH).default(""),
  recordedMeasurement: z.string().max(2048).default(""),
  recordedBatchId: z.string().max(64).default(""),
});

export type YieldDraft = z.infer<typeof draftSchema>;

function defaultDraft(portionG: number): YieldDraft {
  return {
    mode: "plan", portions: "12", portionG: String(portionG), purchasePrice: "", sellingPrice: "", poundFields: [],
    purchasedKg: "", usableKg: "", trimKg: "", boneKg: "", otherKg: "",
    lotReference: "", recordedMeasurement: "", recordedBatchId: "",
  };
}

export function useYieldDraft(cut: AnatomicalCut): readonly [YieldDraft, (patch: Partial<YieldDraft>) => void] {
  const { id, typicalPortionG } = cut;
  const storageKey = `butcher-yield-draft:v1:${id}`;
  const [drafts, setDrafts] = useState<ReadonlyMap<string, YieldDraft>>(() => new Map());
  const draft = drafts.get(id) ?? defaultDraft(typicalPortionG);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved === null) return;
      const parsed = draftSchema.safeParse(JSON.parse(saved));
      if (parsed.success) {
        setDrafts((current) => current.has(id) ? current : new Map(current).set(id, parsed.data));
      }
    } catch {
      // Retain in-memory drafts if session storage is unavailable.
    }
  }, [id, storageKey]);

  const updateDraft = (patch: Partial<YieldDraft>): void => {
    const next = { ...draft, ...patch };
    setDrafts((current) => new Map(current).set(id, next));
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The draft remains available while the panel is open.
    }
  };
  return [draft, updateDraft];
}
