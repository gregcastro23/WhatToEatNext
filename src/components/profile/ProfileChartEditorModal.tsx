"use client";

import { CheckCircle2, Globe2, RotateCcw, Sparkles, X } from "lucide-react";
import React, { useId } from "react";
import { LocationSearch } from "@/components/onboarding/LocationSearch";
import { isIanaZone } from "@/utils/astrology/ianaZone";
import {
  setFieldError,
  validateDateInput,
  validateTimeInput,
  validateTimezoneInput,
  type ProfileChartEditorModalProps,
} from "./chartEditorValidation";
import {
  AgentsSyncBanner,
  ProfileChartEditorLivePreview,
} from "./ProfileChartEditorLivePreview";
import {
  useProfileChartEditorState,
  type ProfileChartEditorState,
} from "./useProfileChartEditorState";

export type {
  ProfileChartEditorModalProps,
  ProfileChartSavedPayload,
} from "./chartEditorValidation";

function ModalHeader({
  headingId,
  busy,
  onClose,
}: {
  headingId: string;
  busy: boolean;
  onClose: () => void;
}): React.JSX.Element {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
      <div>
        <h1
          id={headingId}
          className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5"
        >
          <Sparkles className="h-5 w-5 text-purple-400" aria-hidden="true" />
          Edit Your Birth Chart
        </h1>
        <p className="mt-1 text-xs text-white/50">
          Update your birth date, local wall-clock time, city, and IANA timezone — changes sync with Planetary Agents.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        aria-label="Close birth chart editor"
        className="rounded-xl p-2 text-white/50 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-50"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

function BirthDateField({
  state,
  dateInputId,
  dateErrorId,
  todayIso,
}: {
  state: ProfileChartEditorState;
  dateInputId: string;
  dateErrorId: string;
  todayIso: string;
}): React.JSX.Element {
  return (
    <div>
      <label
        htmlFor={dateInputId}
        className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/50 mb-1.5"
      >
        Birth Date <span className="text-amber-400" aria-hidden="true">*</span>
      </label>
      <input
        ref={state.dateInputRef}
        id={dateInputId}
        name="birthDate"
        type="date"
        required
        min="1900-01-01"
        max={todayIso}
        value={state.date}
        disabled={state.busy}
        aria-invalid={Boolean(state.fieldErrors.date)}
        aria-describedby={state.fieldErrors.date ? dateErrorId : undefined}
        onChange={(e): void => {
          const val = e.target.value;
          state.setDate(val);
          if (state.fieldErrors.date && !validateDateInput(val)) {
            state.setFieldErrors((p) => setFieldError(p, "date", undefined));
          }
        }}
        onBlur={(e): void => {
          state.setFieldErrors((p) => setFieldError(p, "date", validateDateInput(e.target.value)));
        }}
        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
        style={{ colorScheme: "dark" }}
      />
      {state.fieldErrors.date && (
        <p id={dateErrorId} className="mt-1 text-xs text-red-300">{state.fieldErrors.date}</p>
      )}
    </div>
  );
}

function BirthTimeField({
  state,
  timeInputId,
  timeErrorId,
}: {
  state: ProfileChartEditorState;
  timeInputId: string;
  timeErrorId: string;
}): React.JSX.Element {
  return (
    <div>
      <label
        htmlFor={timeInputId}
        className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/50 mb-1.5"
      >
        Local Birth Time <span className="text-amber-400" aria-hidden="true">*</span>
      </label>
      <input
        ref={state.timeInputRef}
        id={timeInputId}
        name="birthTime"
        type="time"
        required
        value={state.time}
        disabled={state.busy}
        aria-invalid={Boolean(state.fieldErrors.time)}
        aria-describedby={state.fieldErrors.time ? timeErrorId : undefined}
        onChange={(e): void => {
          const val = e.target.value;
          state.setTime(val);
          if (state.fieldErrors.time && !validateTimeInput(val)) {
            state.setFieldErrors((p) => setFieldError(p, "time", undefined));
          }
        }}
        onBlur={(e): void => {
          state.setFieldErrors((p) => setFieldError(p, "time", validateTimeInput(e.target.value)));
        }}
        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
        style={{ colorScheme: "dark" }}
      />
      <p className="mt-1 text-[11px] text-white/35">24-hour wall-clock time at your birthplace</p>
      {state.fieldErrors.time && (
        <p id={timeErrorId} className="mt-1 text-xs text-red-300">{state.fieldErrors.time}</p>
      )}
    </div>
  );
}

function BirthCityField({
  state,
  locInputId,
}: {
  state: ProfileChartEditorState;
  locInputId: string;
}): React.JSX.Element {
  return (
    <div>
      <label
        htmlFor={locInputId}
        className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/50 mb-1.5"
      >
        Birth City &amp; Country <span className="text-amber-400" aria-hidden="true">*</span>
      </label>
      <LocationSearch
        key={state.locationKey}
        inputId={locInputId}
        hideLabel
        disabled={state.busy}
        defaultValue={state.locationName}
        placeholder="Search birth city (e.g. Chicago, IL, London, Tokyo)..."
        onLocationSelect={(loc): void => {
          state.setLatitude(loc.latitude);
          state.setLongitude(loc.longitude);
          state.setLocationName(loc.displayName);
          state.setDetectedTimezone(loc.timezone ?? null);
          state.setFieldErrors((p) => setFieldError(p, "location", undefined));
          if (!state.timezoneLocked && loc.timezone && isIanaZone(loc.timezone)) {
            state.setTimezone(loc.timezone);
            state.setFieldErrors((p) => setFieldError(p, "timezone", undefined));
          }
        }}
        onLocationClear={(): void => {
          state.setLatitude(null);
          state.setLongitude(null);
          state.setLocationName("");
          state.setDetectedTimezone(null);
        }}
      />
      {state.latitude !== null && state.longitude !== null && (
        <p className="mt-1.5 text-[11px] font-mono text-white/40">
          Coordinates: {state.latitude.toFixed(4)}, {state.longitude.toFixed(4)}
        </p>
      )}
      {state.fieldErrors.location && (
        <p className="mt-1 text-xs text-red-300">{state.fieldErrors.location}</p>
      )}
    </div>
  );
}

function BirthTimezoneField({
  state,
  tzInputId,
  tzDatalistId,
  tzErrorId,
}: {
  state: ProfileChartEditorState;
  tzInputId: string;
  tzDatalistId: string;
  tzErrorId: string;
}): React.JSX.Element {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={tzInputId} className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/50">
          Birth Timezone (IANA) <span className="text-amber-400" aria-hidden="true">*</span>
        </label>
        <button
          type="button"
          onClick={(): void => { state.handleAutoDetectTimezone().catch(() => {}); }}
          disabled={state.busy || state.detectingTz}
          className="inline-flex items-center gap-1 text-[11px] text-purple-300 hover:text-purple-200 underline disabled:opacity-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          {state.detectingTz ? "Detecting..." : "Auto-detect from location"}
        </button>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          ref={state.tzInputRef} id={tzInputId} name="birthTimezone" list={tzDatalistId} required
          value={state.timezone} disabled={state.busy} autoCorrect="off" autoCapitalize="none" spellCheck={false}
          aria-invalid={Boolean(state.fieldErrors.timezone)}
          aria-describedby={state.fieldErrors.timezone ? tzErrorId : undefined}
          onChange={(e): void => {
            const val = e.target.value;
            state.setTimezone(val);
            state.setTimezoneLocked(true);
            if (state.fieldErrors.timezone && !validateTimezoneInput(val)) {
              state.setFieldErrors((p) => setFieldError(p, "timezone", undefined));
            }
          }}
          onBlur={(e): void => {
            state.setFieldErrors((p) => setFieldError(p, "timezone", validateTimezoneInput(e.target.value)));
          }}
          placeholder="America/Chicago"
          className="flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-white/30 focus:border-purple-400 focus:outline-none"
          style={{ colorScheme: "dark" }}
        />
        <datalist id={tzDatalistId}>
          {state.supportedTimezones.map((tz) => <option key={tz} value={tz} />)}
        </datalist>
        {state.offsetMeta && (
          <span data-testid="birth-timezone-offset-badge" className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-500/15 px-3 py-2 font-mono text-xs text-purple-200 whitespace-nowrap">
            <Globe2 className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
            {state.offsetMeta.offsetLabel}
          </span>
        )}
      </div>
      {state.fieldErrors.timezone && <p id={tzErrorId} className="mt-1 text-xs text-red-300">{state.fieldErrors.timezone}</p>}
    </div>
  );
}

function ModalFormBody({ state, onClose }: { state: ProfileChartEditorState; onClose: () => void }): React.JSX.Element {
  const nameInputId = useId();
  const dateInputId = useId();
  const timeInputId = useId();
  const locInputId = useId();
  const tzInputId = useId();
  const tzDatalistId = useId();
  const dateErrorId = useId();
  const timeErrorId = useId();
  const tzErrorId = useId();
  const todayIso = new Date().toISOString().split("T")[0] ?? "2099-12-31";

  return (
    <form onSubmit={(e): void => { state.handleSubmit(e).catch(() => {}); }} className="mt-5 space-y-5" noValidate>
      <div>
        <label htmlFor={nameInputId} className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/50 mb-1.5">Display Name</label>
        <input
          id={nameInputId} name="displayName" type="text" autoComplete="name"
          // eslint-disable-next-line jsx-a11y/no-autofocus -- Native modal dialog initial focus per Modern Web Guidance
          autoFocus
          value={state.name} disabled={state.busy} onChange={(e): void => { state.setName(e.target.value); }}
          placeholder="Practitioner"
          className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-purple-400 focus:outline-none"
          style={{ colorScheme: "dark" }}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <BirthDateField state={state} dateInputId={dateInputId} dateErrorId={dateErrorId} todayIso={todayIso} />
        <BirthTimeField state={state} timeInputId={timeInputId} timeErrorId={timeErrorId} />
      </div>
      <BirthCityField state={state} locInputId={locInputId} />
      <BirthTimezoneField state={state} tzInputId={tzInputId} tzDatalistId={tzDatalistId} tzErrorId={tzErrorId} />
      {state.livePreview && <ProfileChartEditorLivePreview livePreview={state.livePreview} />}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <button type="button" onClick={onClose} disabled={state.busy} className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold uppercase tracking-wider text-white/70 disabled:opacity-50">Cancel</button>
        <button type="submit" disabled={state.busy} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-500 text-white font-black text-xs uppercase tracking-[0.18em] hover:brightness-110 transition-all disabled:opacity-50">
          {state.saving ? "Recalculating..." : "Save & Recalculate Chart"}
        </button>
      </div>
    </form>
  );
}

export function ProfileChartEditorModal(props: ProfileChartEditorModalProps): React.JSX.Element {
  const { open, onClose } = props;
  const headingId = useId();
  const state = useProfileChartEditorState(props);

  return (
    <dialog
      ref={state.dialogRef}
      aria-labelledby={headingId}
      onCancel={(e): void => { if (state.busy) e.preventDefault(); }}
      onClose={(): void => { if (state.dialogRef.current) state.dialogRef.current.returnValue = ""; onClose(); }}
      className="profile-chart-dialog m-auto max-h-[92vh] w-[min(96vw,44rem)] overflow-y-auto rounded-3xl border border-purple-500/25 bg-[#0a0912] p-0 text-white shadow-2xl"
    >
      {open && (
        <div className="p-6 sm:p-8">
          <ModalHeader headingId={headingId} busy={state.busy} onClose={onClose} />
          <AgentsSyncBanner busy={state.busy} syncingAgents={state.syncingAgents} onImport={(): void => { state.handleImportFromAgents().catch(() => {}); }} />
          {state.submitError && <div role="alert" className="mt-4 rounded-2xl border border-red-500/35 bg-red-950/60 px-4 py-3 text-xs text-red-200">{state.submitError}</div>}
          {state.statusMessage && (
            <div role="status" aria-live="polite" className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-950/60 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{state.statusMessage}</span>
            </div>
          )}
          <ModalFormBody state={state} onClose={onClose} />
        </div>
      )}
    </dialog>
  );
}
