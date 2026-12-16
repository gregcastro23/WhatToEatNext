import { useRef, useState, type RefObject } from "react";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

export function useBatchLogDeletion(
  records: readonly RecordedYieldBatch[],
  remove: (id: string) => boolean,
  restore: (record: RecordedYieldBatch) => boolean,
): {
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly notice: string;
  readonly deleteRecord: (id: string) => boolean;
  readonly undoDelete: () => void;
  readonly canUndo: boolean;
} {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [deleted, setDeleted] = useState<RecordedYieldBatch | null>(null);
  const [notice, setNotice] = useState("");
  const deleteRecord = (id: string): boolean => {
    const batch = records.find((item) => item.id === id);
    if (!batch || !remove(id)) return false;
    const lot = batch.lotReference ? `, lot ${batch.lotReference}` : "";
    setDeleted(batch);
    setNotice(`Deleted ${batch.cutName} batch${lot}.`);
    headingRef.current?.focus();
    return true;
  };
  const undoDelete = (): void => {
    if (!deleted) return;
    if (!restore(deleted)) {
      setNotice("The batch could not be restored. Try Undo delete again.");
      return;
    }
    const lot = deleted.lotReference ? `, lot ${deleted.lotReference}` : "";
    setDeleted(null);
    setNotice(`Restored ${deleted.cutName} batch${lot}.`);
    headingRef.current?.focus();
  };
  return { headingRef, notice, deleteRecord, undoDelete, canUndo: deleted !== null };
}
