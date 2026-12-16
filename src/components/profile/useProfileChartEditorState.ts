"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  executeOnboarding,
  syncProfileChartFromAgents,
} from "@/app/(alchm)/profile/components/onboardingApi";
import { readJson } from "@/lib/api/json";
import { GeocodingTimezoneLookupResponseSchema } from "@/lib/validation/apiSchemas";
import type { BirthData } from "@/types/natalChart";
import {
  computeBirthMomentOffset,
  getBirthLocationLabel,
  getSupportedIanaTimezones,
  isPlaceholderCoordinates,
  parseWallClockParts,
  type BirthMomentOffset,
} from "@/utils/astrology/birthDisplay";
import {
  computeClientNatalPreview,
  type ClientNatalPreview,
} from "@/utils/astrology/clientNatalPreview";
import { isIanaZone } from "@/utils/astrology/ianaZone";
import {
  persistUserProfileLocalStorage,
  setFieldError,
  validateChartFormFields,
  type FieldErrors,
  type ProfileChartEditorModalProps,
  type ProfileChartSavedPayload,
} from "./chartEditorValidation";

function useDialogLifecycle(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  open: boolean,
  busy: boolean,
  onClose: () => void,
): void {
  useEffect((): void => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [dialogRef, open]);

  useEffect((): void => {
    dialogRef.current?.setAttribute("closedby", busy ? "none" : "any");
  }, [dialogRef, busy]);

  useEffect((): (() => void) | undefined => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return undefined;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return undefined;
    }
    const isOutside = (e: PointerEvent): boolean => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent): void => { pressedOutside = isOutside(e); };
    const onUp = (e: PointerEvent): void => {
      if (!busy && pressedOutside && isOutside(e)) onClose();
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return (): void => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [dialogRef, open, busy, onClose]);
}

async function fetchCoordinateTimezone(latitude: number, longitude: number): Promise<string | null> {
  const res = await fetch(
    `/api/geocoding?lat=${encodeURIComponent(String(latitude))}&lon=${encodeURIComponent(String(longitude))}`,
  );
  if (!res.ok) throw new Error(`Timezone lookup failed (${res.status})`);
  const data = await readJson(res, {
    parse: (v) => GeocodingTimezoneLookupResponseSchema.parse(v),
  });
  return data.timezone && isIanaZone(data.timezone) ? data.timezone : null;
}

function getInitialSavedCoords(
  initialBirthData?: BirthData,
): { lat: number; lon: number } | null {
  if (!initialBirthData) return null;
  if (isPlaceholderCoordinates(initialBirthData.latitude, initialBirthData.longitude)) return null;
  return { lat: initialBirthData.latitude, lon: initialBirthData.longitude };
}

export interface ProfileChartEditorState {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  dateInputRef: React.RefObject<HTMLInputElement | null>;
  timeInputRef: React.RefObject<HTMLInputElement | null>;
  tzInputRef: React.RefObject<HTMLInputElement | null>;
  name: string;
  setName: React.Dispatch<React.SetStateAction<string>>;
  date: string;
  setDate: React.Dispatch<React.SetStateAction<string>>;
  time: string;
  setTime: React.Dispatch<React.SetStateAction<string>>;
  latitude: number | null;
  setLatitude: React.Dispatch<React.SetStateAction<number | null>>;
  longitude: number | null;
  setLongitude: React.Dispatch<React.SetStateAction<number | null>>;
  locationName: string;
  setLocationName: React.Dispatch<React.SetStateAction<string>>;
  setDetectedTimezone: React.Dispatch<React.SetStateAction<string | null>>;
  timezone: string;
  setTimezone: React.Dispatch<React.SetStateAction<string>>;
  timezoneLocked: boolean;
  setTimezoneLocked: React.Dispatch<React.SetStateAction<boolean>>;
  locationKey: number;
  fieldErrors: FieldErrors;
  setFieldErrors: React.Dispatch<React.SetStateAction<FieldErrors>>;
  submitError: string | null;
  statusMessage: string | null;
  saving: boolean;
  syncingAgents: boolean;
  detectingTz: boolean;
  busy: boolean;
  supportedTimezones: string[];
  offsetMeta: BirthMomentOffset | null;
  livePreview: ClientNatalPreview | null;
  handleAutoDetectTimezone: () => Promise<void>;
  handleImportFromAgents: () => Promise<void>;
  handleSubmit: (e: React.FormEvent) => Promise<void>;
}

function useEditorFormFields(
  open: boolean,
  initialName: string,
  initialBirthData: BirthData | undefined,
  closeTimerRef: React.RefObject<ReturnType<typeof setTimeout> | null>,
) {
  const [name, setName] = useState(initialName);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationName, setLocationName] = useState("");
  const [detectedTimezone, setDetectedTimezone] = useState<string | null>(null);
  const [timezone, setTimezone] = useState("");
  const [timezoneLocked, setTimezoneLocked] = useState(false);
  const [locationKey, setLocationKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect((): void => {
    if (!open) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const wall = parseWallClockParts(initialBirthData?.dateTime);
    const coords = getInitialSavedCoords(initialBirthData);
    const rawTz = initialBirthData?.timezone;
    const savedTz = typeof rawTz === "string" && isIanaZone(rawTz) ? rawTz : "";
    setName(initialName);
    setDate(wall?.dateInput ?? "");
    setTime(wall?.timeInput ?? "");
    setLatitude(coords ? coords.lat : null);
    setLongitude(coords ? coords.lon : null);
    setLocationName(getBirthLocationLabel(initialBirthData?.location) ?? "");
    setDetectedTimezone(savedTz || null);
    setTimezone(savedTz);
    setTimezoneLocked(false);
    setFieldErrors({});
    setSubmitError(null);
    setStatusMessage(null);
    setLocationKey((k) => k + 1);
  }, [open, initialName, initialBirthData, closeTimerRef]);

  return {
    name, setName, date, setDate, time, setTime, latitude, setLatitude,
    longitude, setLongitude, locationName, setLocationName,
    detectedTimezone, setDetectedTimezone, timezone, setTimezone,
    timezoneLocked, setTimezoneLocked, locationKey, setLocationKey,
    fieldErrors, setFieldErrors, submitError, setSubmitError,
    statusMessage, setStatusMessage,
  };
}

function createAutoDetectHandler(params: {
  detectedTimezone: string | null;
  latitude: number | null;
  longitude: number | null;
  applyResolvedZone: (zone: string) => void;
  setFieldErrors: React.Dispatch<React.SetStateAction<FieldErrors>>;
  setSubmitError: React.Dispatch<React.SetStateAction<string | null>>;
  setDetectingTz: React.Dispatch<React.SetStateAction<boolean>>;
}): () => Promise<void> {
  return async (): Promise<void> => {
    params.setSubmitError(null);
    if (params.detectedTimezone && isIanaZone(params.detectedTimezone)) {
      params.applyResolvedZone(params.detectedTimezone);
      return;
    }
    if (params.latitude === null || params.longitude === null) {
      params.setFieldErrors((p) => setFieldError(p, "location", "Select a birth city first to auto-detect its timezone."));
      return;
    }
    params.setDetectingTz(true);
    try {
      const zone = await fetchCoordinateTimezone(params.latitude, params.longitude);
      if (zone) params.applyResolvedZone(zone);
      else params.setFieldErrors((p) => setFieldError(p, "timezone", "Could not detect a timezone for those coordinates. Please choose one from the list."));
    } catch {
      params.setSubmitError("Unable to auto-detect timezone right now. You can enter or pick an IANA zone manually.");
    } finally {
      params.setDetectingTz(false);
    }
  };
}

function createImportHandler(params: {
  email: string;
  initialName: string;
  currentName: string;
  setDate: React.Dispatch<React.SetStateAction<string>>;
  setTime: React.Dispatch<React.SetStateAction<string>>;
  setLatitude: React.Dispatch<React.SetStateAction<number | null>>;
  setLongitude: React.Dispatch<React.SetStateAction<number | null>>;
  setLocationName: React.Dispatch<React.SetStateAction<string>>;
  setName: React.Dispatch<React.SetStateAction<string>>;
  setLocationKey: React.Dispatch<React.SetStateAction<number>>;
  setFieldErrors: React.Dispatch<React.SetStateAction<FieldErrors>>;
  setSubmitError: React.Dispatch<React.SetStateAction<string | null>>;
  setStatusMessage: React.Dispatch<React.SetStateAction<string | null>>;
  setSyncingAgents: React.Dispatch<React.SetStateAction<boolean>>;
  applyResolvedZone: (zone: string) => void;
  onSaved: (payload: ProfileChartSavedPayload) => void;
  scheduleClose: () => void;
}): () => Promise<void> {
  return async (): Promise<void> => {
    params.setSubmitError(null);
    params.setStatusMessage(null);
    params.setSyncingAgents(true);
    try {
      const res = await syncProfileChartFromAgents();
      if (!res.success || !res.natalChart) {
        params.setSubmitError(res.message ?? "No birth chart found on Planetary Agents for your account.");
        return;
      }
      const bd = res.birthData ?? res.natalChart.birthData;
      const wall = parseWallClockParts(bd.dateTime);
      if (wall) { params.setDate(wall.dateInput); params.setTime(wall.timeInput); }
      params.setLatitude(bd.latitude);
      params.setLongitude(bd.longitude);
      params.setLocationName(getBirthLocationLabel(bd.location) ?? "");
      if (bd.timezone && isIanaZone(bd.timezone)) params.applyResolvedZone(bd.timezone);
      if (res.name) params.setName(res.name);
      params.setLocationKey((k) => k + 1);
      params.setFieldErrors({});
      const resolvedName = res.name ?? (params.currentName.trim() || params.initialName);
      persistUserProfileLocalStorage({ email: params.email, name: resolvedName, birthData: bd, natalChart: res.natalChart });
      params.onSaved({ natalChart: res.natalChart, birthData: bd, ...(resolvedName ? { name: resolvedName } : {}) });
      params.setStatusMessage("Imported birth chart from Planetary Agents.");
      params.scheduleClose();
    } finally {
      params.setSyncingAgents(false);
    }
  };
}

function createSubmitHandler(params: {
  email: string;
  initialName: string;
  name: string;
  date: string;
  time: string;
  latitude: number | null;
  longitude: number | null;
  locationName: string;
  timezone: string;
  dateInputRef: React.RefObject<HTMLInputElement | null>;
  timeInputRef: React.RefObject<HTMLInputElement | null>;
  tzInputRef: React.RefObject<HTMLInputElement | null>;
  setFieldErrors: React.Dispatch<React.SetStateAction<FieldErrors>>;
  setSubmitError: React.Dispatch<React.SetStateAction<string | null>>;
  setStatusMessage: React.Dispatch<React.SetStateAction<string | null>>;
  setSaving: React.Dispatch<React.SetStateAction<boolean>>;
  onSaved: (payload: ProfileChartSavedPayload) => void;
  scheduleClose: () => void;
}): (e: React.FormEvent) => Promise<void> {
  return async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    params.setSubmitError(null);
    params.setStatusMessage(null);
    const errors = validateChartFormFields(params);
    if (errors) {
      params.setFieldErrors(errors);
      params.setSubmitError(errors.date ?? errors.time ?? errors.location ?? errors.timezone ?? "Please fix the highlighted fields.");
      if (errors.date) params.dateInputRef.current?.focus();
      else if (errors.time) params.timeInputRef.current?.focus();
      else if (errors.timezone) params.tzInputRef.current?.focus();
      return;
    }
    if (params.latitude === null || params.longitude === null) return;
    const resolvedName = params.name.trim() || params.initialName || "Practitioner";
    params.setSaving(true);
    try {
      const res = await executeOnboarding(
        params.email,
        resolvedName,
        { displayName: params.locationName.trim(), latitude: params.latitude, longitude: params.longitude, timezone: params.timezone.trim() },
        `${params.date.trim()}T${params.time.trim()}`,
        params.timezone.trim(),
      );
      if (!res.success || !res.natalChart) {
        params.setSubmitError(res.message ?? "Unable to recalculate your birth chart.");
        return;
      }
      const savedBirthData = res.natalChart.birthData;
      persistUserProfileLocalStorage({ email: params.email, name: resolvedName, birthData: savedBirthData, natalChart: res.natalChart });
      params.onSaved({ natalChart: res.natalChart, birthData: savedBirthData, name: resolvedName });
      params.setStatusMessage("Birth chart updated! Refreshing your blueprint...");
      params.scheduleClose();
    } catch (err: unknown) {
      params.setSubmitError(err instanceof Error ? err.message : "An error occurred while updating your chart.");
    } finally {
      params.setSaving(false);
    }
  };
}

export function useProfileChartEditorState(
  props: ProfileChartEditorModalProps,
): ProfileChartEditorState {
  const { open, onClose, email, initialName, initialBirthData, onSaved } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);
  const tzInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fields = useEditorFormFields(open, initialName, initialBirthData, closeTimerRef);
  const [saving, setSaving] = useState(false);
  const [syncingAgents, setSyncingAgents] = useState(false);
  const [detectingTz, setDetectingTz] = useState(false);

  const supportedTimezones = useMemo(() => getSupportedIanaTimezones(), []);
  const busy = saving || syncingAgents;
  useEffect(() => (): void => { if (closeTimerRef.current) clearTimeout(closeTimerRef.current); }, []);
  useDialogLifecycle(dialogRef, open, busy, onClose);

  const offsetMeta = useMemo(
    () => (fields.date && fields.time && isIanaZone(fields.timezone) ? computeBirthMomentOffset(`${fields.date}T${fields.time}`, fields.timezone) : null),
    [fields.date, fields.time, fields.timezone],
  );
  const livePreview = useMemo(
    () => computeClientNatalPreview({ date: fields.date, time: fields.time, latitude: fields.latitude, longitude: fields.longitude, timezone: fields.timezone }),
    [fields.date, fields.time, fields.latitude, fields.longitude, fields.timezone],
  );
  const applyResolvedZone = (zone: string): void => {
    fields.setDetectedTimezone(zone);
    fields.setTimezone(zone);
    fields.setTimezoneLocked(false);
    fields.setFieldErrors((prev) => setFieldError(prev, "timezone", undefined));
  };
  const scheduleClose = (): void => { closeTimerRef.current = setTimeout(onClose, 450); };

  const handleAutoDetectTimezone = createAutoDetectHandler({
    detectedTimezone: fields.detectedTimezone,
    latitude: fields.latitude,
    longitude: fields.longitude,
    applyResolvedZone,
    setFieldErrors: fields.setFieldErrors,
    setSubmitError: fields.setSubmitError,
    setDetectingTz,
  });
  const handleImportFromAgents = createImportHandler({
    email,
    initialName,
    currentName: fields.name,
    ...fields,
    setSyncingAgents,
    applyResolvedZone,
    onSaved,
    scheduleClose,
  });
  const handleSubmit = createSubmitHandler({
    email,
    initialName,
    ...fields,
    dateInputRef,
    timeInputRef,
    tzInputRef,
    setSaving,
    onSaved,
    scheduleClose,
  });

  return {
    dialogRef, dateInputRef, timeInputRef, tzInputRef, ...fields,
    saving, syncingAgents, detectingTz, busy, supportedTimezones,
    offsetMeta, livePreview, handleAutoDetectTimezone, handleImportFromAgents, handleSubmit,
  };
}
