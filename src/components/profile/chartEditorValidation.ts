"use client";

import type { BirthData, NatalChart } from "@/types/natalChart";
import { isIanaZone } from "@/utils/astrology/ianaZone";

export interface ProfileChartSavedPayload {
  natalChart: NatalChart;
  birthData: BirthData;
  name?: string;
}

export interface ProfileChartEditorModalProps {
  open: boolean;
  onClose: () => void;
  email: string;
  initialName: string;
  initialBirthData?: BirthData;
  onSaved: (payload: ProfileChartSavedPayload) => void;
}

export interface FieldErrors {
  date?: string;
  time?: string;
  location?: string;
  timezone?: string;
}

const VALID_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const VALID_TIME_RE = /^(\d{1,2}):(\d{2})$/;

export function validateDateInput(value: string): string | undefined {
  const m = VALID_DATE_RE.exec(value.trim());
  if (!m) return "Enter a valid birth date (YYYY-MM-DD).";
  const [, yStr, mStr, dStr] = m;
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    year > 2100 ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return "Enter a valid calendar date from 1900 onward.";
  }
  return undefined;
}

export function validateTimeInput(value: string): string | undefined {
  const m = VALID_TIME_RE.exec(value.trim());
  if (!m) return "Enter a valid 24-hour local birth time (HH:MM).";
  const [, hStr, minStr] = m;
  const hour = Number(hStr);
  const minute = Number(minStr);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return "Birth time must be between 00:00 and 23:59.";
  }
  return undefined;
}

export function validateTimezoneInput(value: string): string | undefined {
  if (!isIanaZone(value.trim())) {
    return "Select a valid IANA timezone (e.g. America/Chicago, Europe/London).";
  }
  return undefined;
}

export function setFieldError(
  prev: FieldErrors,
  key: keyof FieldErrors,
  value: string | undefined,
): FieldErrors {
  const next: FieldErrors = { ...prev };
  if (value === undefined) {
    delete next[key];
  } else {
    next[key] = value;
  }
  return next;
}

export function validateChartFormFields(fields: {
  date: string;
  time: string;
  latitude: number | null;
  longitude: number | null;
  locationName: string;
  timezone: string;
}): FieldErrors | null {
  const dateErr = validateDateInput(fields.date);
  const timeErr = validateTimeInput(fields.time);
  const locErr =
    fields.latitude === null || fields.longitude === null || !fields.locationName.trim()
      ? "Search and select a birth city so coordinates can be resolved."
      : undefined;
  const tzErr = validateTimezoneInput(fields.timezone);

  if (!dateErr && !timeErr && !locErr && !tzErr) return null;
  return {
    ...(dateErr ? { date: dateErr } : {}),
    ...(timeErr ? { time: timeErr } : {}),
    ...(locErr ? { location: locErr } : {}),
    ...(tzErr ? { timezone: tzErr } : {}),
  };
}

export function persistUserProfileLocalStorage(payload: {
  email: string;
  name: string;
  birthData: BirthData;
  natalChart: NatalChart;
}): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("userProfile", JSON.stringify(payload));
}
