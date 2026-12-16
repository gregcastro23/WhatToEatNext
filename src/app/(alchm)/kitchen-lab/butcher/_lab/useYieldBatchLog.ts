"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  newestYieldBatchFirst,
  readYieldBatchLog,
  removeYieldBatch,
  restoreYieldBatch,
  storeYieldBatch,
  YIELD_BATCH_RECORD_PREFIX,
  type NewYieldBatch,
  type RecordedYieldBatch,
} from "@/lib/butcher/science/yieldBatchLog";

const STORAGE_READ_ERROR = "Batch history is unavailable in this browser.";
const STORAGE_WRITE_ERROR = "Batch could not be saved. Browser storage may be unavailable or full.";
const INVALID_BATCH_ERROR = "Batch could not be saved. Check the weights, prices, and lot reference.";

function createRecordId(): string {
  const randomBytes = window.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function insertRecord(records: readonly RecordedYieldBatch[], batch: RecordedYieldBatch): readonly RecordedYieldBatch[] {
  return [batch, ...records.filter(({ id }) => id !== batch.id)].sort(newestYieldBatchFirst);
}

function restoreInStorage(batch: RecordedYieldBatch): boolean {
  try {
    return restoreYieldBatch(window.localStorage, batch);
  } catch {
    return false;
  }
}

function useBatchLogSubscription(
  setRecords: Dispatch<SetStateAction<readonly RecordedYieldBatch[]>>,
  setReadError: Dispatch<SetStateAction<string | null>>,
): void {
  useEffect(() => {
    const refresh = (): void => {
      try {
        setRecords(readYieldBatchLog(window.localStorage));
        setReadError(null);
      } catch {
        setReadError(STORAGE_READ_ERROR);
      }
    };
    const onStorage = (event: StorageEvent): void => {
      if (event.key === null || event.key.startsWith(YIELD_BATCH_RECORD_PREFIX)) refresh();
    };
    window.addEventListener("storage", onStorage);
    refresh();
    return (): void => window.removeEventListener("storage", onStorage);
  }, [setRecords, setReadError]);
}

export function useYieldBatchLog(): {
  readonly records: readonly RecordedYieldBatch[];
  readonly record: (input: NewYieldBatch) => RecordedYieldBatch | null;
  readonly remove: (id: string) => boolean;
  readonly restore: (record: RecordedYieldBatch) => boolean;
  readonly error: string | null;
} {
  const [records, setRecords] = useState<readonly RecordedYieldBatch[]>([]);
  const [readError, setReadError] = useState<string | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);
  useBatchLogSubscription(setRecords, setReadError);

  const record = (input: NewYieldBatch): RecordedYieldBatch | null => {
    try {
      const saved = storeYieldBatch(window.localStorage, input, createRecordId(), Date.now());
      if (saved === null) {
        setWriteError(INVALID_BATCH_ERROR);
        return null;
      }
      setRecords((current) => insertRecord(current, saved));
      setWriteError(null);
      return saved;
    } catch {
      setWriteError(STORAGE_WRITE_ERROR);
      return null;
    }
  };

  // The entry leaves the list only after storage confirms the removal.
  // Failures are reported by the caller next to the confirmation, not in the save area.
  const remove = (id: string): boolean => {
    try {
      if (!removeYieldBatch(window.localStorage, id)) return false;
    } catch {
      return false;
    }
    setRecords((current) => current.filter((item) => item.id !== id));
    return true;
  };

  const restore = (batch: RecordedYieldBatch): boolean => {
    if (!restoreInStorage(batch)) return false;
    setRecords((current) => insertRecord(current, batch));
    return true;
  };

  return { records, record, remove, restore, error: writeError ?? readError };
}
