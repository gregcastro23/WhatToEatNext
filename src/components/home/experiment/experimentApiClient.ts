/**
 * Client API sync helpers for persisted Vas Hermeticum Vessel Experiments.
 * All responses pass through zero-dependency `readJson` wire parsers.
 * Zero `zod`, zero `as`, zero `!`, zero `any`.
 *
 * @file src/components/home/experiment/experimentApiClient.ts
 */

import { readJson } from "@/lib/api/json";
import {
  parseExperimentDeleteResponse,
  parseExperimentMutationResponse,
  parseExperimentsListResponse,
  type UpdateExperimentPatch,
} from "@/lib/api/parsers/vesselExperimentWireParser";
import type {
  ExperimentEconomyReceipt,
  ExperimentSessionRecord,
} from "./experimentTypes";

export type ClientSaveResult =
  | { readonly ok: true; readonly experiment: ExperimentSessionRecord; readonly economy?: ExperimentEconomyReceipt }
  | { readonly ok: false; readonly status: number; readonly reason?: string; readonly message: string };

export async function fetchPersistedExperiments(): Promise<ExperimentSessionRecord[] | null> {
  if (typeof fetch !== "function") return null;
  try {
    const res = await fetch("/api/experiments", { credentials: "include", cache: "no-store" });
    if (!res.ok) return null;
    const parsed = await readJson(res, parseExperimentsListResponse);
    return parsed.success ? parsed.experiments : null;
  } catch {
    return null;
  }
}

export async function mergeLocalExperiments(
  experiments: readonly ExperimentSessionRecord[],
): Promise<{ readonly mergedCount: number; readonly experiments: ExperimentSessionRecord[] } | null> {
  if (typeof fetch !== "function") return null;
  const sealed = experiments.filter((e) => e.inceptionChart !== undefined).slice(0, 10);
  if (sealed.length === 0) return null;
  try {
    const res = await fetch("/api/experiments/merge", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ experiments: sealed }),
    });
    if (!res.ok) return null;
    const parsed = await readJson(res, parseExperimentsListResponse);
    if (!parsed.success) return null;
    return { mergedCount: parsed.mergedCount ?? 0, experiments: parsed.experiments };
  } catch {
    return null;
  }
}

export async function persistExperiment(opts: {
  readonly experiment: ExperimentSessionRecord;
  readonly spendEsmsCatalyst: boolean;
  readonly isPublic?: boolean;
}): Promise<ClientSaveResult> {
  try {
    const res = await fetch("/api/experiments", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts),
    });
    const parsed = await readJson(res, parseExperimentMutationResponse);
    if (!res.ok || !parsed.success || !parsed.experiment) {
      return {
        ok: false,
        status: res.status,
        ...(parsed.reason !== undefined ? { reason: parsed.reason } : {}),
        message: parsed.message ?? "Unable to save experiment.",
      };
    }
    return {
      ok: true,
      experiment: parsed.experiment,
      ...(parsed.economy !== undefined ? { economy: parsed.economy } : {}),
    };
  } catch {
    return { ok: false, status: 0, message: "Network error saving experiment." };
  }
}

export async function patchPersistedExperiment(
  id: string,
  patch: UpdateExperimentPatch,
): Promise<ClientSaveResult> {
  try {
    const res = await fetch(`/api/experiments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const parsed = await readJson(res, parseExperimentMutationResponse);
    if (!res.ok || !parsed.success || !parsed.experiment) {
      return {
        ok: false,
        status: res.status,
        ...(parsed.reason !== undefined ? { reason: parsed.reason } : {}),
        message: parsed.message ?? "Unable to update experiment.",
      };
    }
    return {
      ok: true,
      experiment: parsed.experiment,
      ...(parsed.economy !== undefined ? { economy: parsed.economy } : {}),
    };
  } catch {
    return { ok: false, status: 0, message: "Network error updating experiment." };
  }
}

export async function deletePersistedExperiment(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/experiments/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!res.ok) return false;
    const parsed = await readJson(res, parseExperimentDeleteResponse);
    return parsed.success;
  } catch {
    return false;
  }
}
