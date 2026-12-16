"use client";

import { useEffect, useId, useRef, useState, type JSX, type KeyboardEvent, type RefObject } from "react";
import type { RecordedYieldBatch } from "@/lib/butcher/science/yieldBatchLog";

/**
 * Two-step, inline deletion for one measured batch. The first button only
 * opens a confirmation that names the record (cut, lot, saved time); the
 * record is deleted when the second "Delete batch" button succeeds. A failed
 * deletion keeps the confirmation open with the entry still in the log.
 *
 * @file src/app/(alchm)/kitchen-lab/butcher/_lab/BatchDeleteControl.tsx
 */

const SAVED_AT = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const DELETE_FAILED = "The batch could not be deleted. It is still in the log.";

function ConfirmationFacts({ record }: { readonly record: RecordedYieldBatch }): JSX.Element {
  const savedAt = new Date(record.recordedAtMs);
  return (
    <dl className="bt-yield-log__confirm-facts">
      <div>
        <dt>Cut</dt>
        <dd>{record.cutName}</dd>
      </div>
      {record.lotReference ? (
        <div>
          <dt>Lot</dt>
          <dd>{record.lotReference}</dd>
        </div>
      ) : null}
      <div>
        <dt>Saved</dt>
        <dd><time dateTime={savedAt.toISOString()}>{SAVED_AT.format(savedAt)}</time></dd>
      </div>
    </dl>
  );
}

function ConfirmationPanel(p: {
  readonly record: RecordedYieldBatch;
  readonly failed: boolean;
  readonly cancelRef: RefObject<HTMLButtonElement | null>;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}): JSX.Element {
  const titleId = useId();
  const cancelOnEscape = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    p.onCancel();
  };
  return (
    <div className="bt-yield-log__confirm" role="group" aria-labelledby={titleId}>
      <p id={titleId} className="bt-yield-log__confirm-title">Delete this measured batch?</p>
      <ConfirmationFacts record={p.record} />
      <p className="bt-yield-log__confirm-note">Deleted weights can&apos;t be recovered.</p>
      <p className="bt-yield-log__confirm-error" aria-live="polite">{p.failed ? DELETE_FAILED : ""}</p>
      <div className="bt-yield-log__confirm-actions">
        <button ref={p.cancelRef} type="button" className="bt-btn" onClick={p.onCancel} onKeyDown={cancelOnEscape}>
          Cancel
        </button>
        <button type="button" className="bt-yield-log__delete is-confirm" onClick={p.onConfirm} onKeyDown={cancelOnEscape}>
          Delete batch
        </button>
      </div>
    </div>
  );
}

export function BatchDeleteControl(p: {
  readonly record: RecordedYieldBatch;
  readonly onDeleteRecord: (id: string) => boolean;
}): JSX.Element {
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // Cancel is the safe default when the confirmation opens; focus goes back to the trigger when it closes.
  useEffect(() => {
    if (confirming) {
      cancelRef.current?.focus();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [confirming]);

  const cancel = (): void => {
    returnFocus.current = true;
    setFailed(false);
    setConfirming(false);
  };
  const confirmDelete = (): void => {
    if (!p.onDeleteRecord(p.record.id)) setFailed(true);
  };

  if (confirming) {
    return <ConfirmationPanel record={p.record} failed={failed} cancelRef={cancelRef} onCancel={cancel} onConfirm={confirmDelete} />;
  }
  return (
    <button ref={triggerRef} type="button" className="bt-yield-log__delete" onClick={() => setConfirming(true)}>
      Delete batch…
    </button>
  );
}
