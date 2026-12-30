/**
 * Route tests for /api/experiments, /api/experiments/merge, and /api/experiments/[id].
 */

import { NextRequest } from "next/server";
import type { ExperimentSessionRecord } from "@/lib/api/parsers/vesselExperimentPrimitives";

const mockGetUser = jest.fn();
const mockRateLimit = jest.fn();
const mockDebitAll = jest.fn();
const mockCredit = jest.fn();
const mockRecognize = jest.fn();

jest.mock("@/lib/auth/validateRequest", () => ({
  getDatabaseUserFromRequest: (...args: unknown[]): unknown => mockGetUser(...args),
}));

jest.mock("@/lib/rateLimit", () => ({
  rateLimit: (...args: unknown[]): unknown => mockRateLimit(...args),
}));

jest.mock("@/services/TokenEconomyService", () => ({
  tokenEconomy: {
    debitAllTokens: (...args: unknown[]): unknown => mockDebitAll(...args),
    creditTokens: (...args: unknown[]): unknown => mockCredit(...args),
  },
}));

jest.mock("@/services/practiceRewardService", () => ({
  practiceRewardService: {
    recognize: (...args: unknown[]): unknown => mockRecognize(...args),
  },
}));

import { GET as listExperiments, POST as createExperiment } from "../route";
import { POST as mergeExperiments } from "../merge/route";
import { DELETE as removeExperiment, GET as getExperiment, PATCH as patchExperiment } from "../[id]/route";

function sampleExp(id: string): ExperimentSessionRecord {
  return {
    id,
    title: "Hermetic Short-Rib Braise",
    hypothesis: "Reflux accelerates collagen conversion.",
    catalystAxis: "Matter",
    committedEsmsAmount: 2,
    protocolId: "matter-circulatio",
    vesselId: "dutch_oven_55qt",
    vesselState: { pressureKpa: 198, temperatureC: 118, humidityPct: 100, headspaceC: 118, sealMode: "hermetic_sealed", durationMinutes: 45 },
    status: "active",
    activeStepIndex: 0,
    steps: [{ index: 0, phaseTag: "I", title: "Preheat", hermeticLatin: "Calefactio", durationSeconds: 300, instruction: "Heat.", sensoryCue: "Warm." }],
    inceptionChart: {
      capturedAtIso: "2026-12-30T20:00:00.000Z",
      isDiurnal: true,
      planetaryHour: "Sun",
      dominantSkyAxis: "Matter",
      source: "live-ephemeris",
      esms: { Spirit: 1, Essence: 1, Matter: 3, Substance: 1 },
      elements: { Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 },
      placements: [{ planet: "Sun", sign: "capricorn", degree: 8, minute: 0, exactLongitude: 278, isRetrograde: false }],
    },
    notes: "",
    sensoryScores: { Spirit: 3, Essence: 3, Matter: 3, Substance: 3 },
  };
}

function jsonReq(url: string, method: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRateLimit.mockResolvedValue({ allowed: true });
  mockGetUser.mockResolvedValue({ id: "user-1" });
});

describe("/api/experiments routes", () => {
  it("rejects unauthenticated access with 401 and invalid bodies with 400", async () => {
    mockGetUser.mockResolvedValueOnce(null);
    const unauth = await listExperiments(jsonReq("http://localhost/api/experiments", "GET"));
    expect(unauth.status).toBe(401);

    const badBody = await createExperiment(jsonReq("http://localhost/api/experiments", "POST", { nope: true }));
    expect(badBody.status).toBe(400);
  });

  it("returns 402 on insufficient ESMS catalyst balance and persists after successful debit", async () => {
    mockDebitAll.mockResolvedValueOnce({ success: false, reason: "insufficient_funds" });
    const shortRes = await createExperiment(
      jsonReq("http://localhost/api/experiments", "POST", { experiment: sampleExp("EXP-20261230-0001"), spendEsmsCatalyst: true }),
    );
    expect(shortRes.status).toBe(402);

    mockDebitAll.mockResolvedValueOnce({ success: true, transactionGroupId: "txn-123" });
    const okRes = await createExperiment(
      jsonReq("http://localhost/api/experiments", "POST", { experiment: sampleExp("EXP-20261230-0002"), spendEsmsCatalyst: true }),
    );
    expect(okRes.status).toBe(201);
    const body: unknown = await okRes.json();
    expect(body).toMatchObject({
      success: true,
      economy: { spent: { axis: "Matter", amount: 2, transactionGroupId: "txn-123" } },
    });
  });

  it("enforces owner privacy on GET/[id], grants completion reward once, merges, and deletes", async () => {
    const expId = "EXP-20261230-0003";
    const mergeRes = await mergeExperiments(
      jsonReq("http://localhost/api/experiments/merge", "POST", { experiments: [sampleExp(expId)] }),
    );
    expect(mergeRes.status).toBe(200);

    // Private to non-owners
    mockGetUser.mockResolvedValueOnce({ id: "user-2" });
    const privRes = await getExperiment(jsonReq(`http://localhost/api/experiments/${expId}`, "GET"), { params: Promise.resolve({ id: expId }) });
    expect(privRes.status).toBe(404);

    // Owner completes experiment -> reward triggered once
    mockRecognize.mockResolvedValueOnce({ rewarded: true, tokenType: "Matter", amount: 2, hint: "Yielded" });
    const completeRes = await patchExperiment(
      jsonReq(`http://localhost/api/experiments/${expId}`, "PATCH", { status: "completed", isPublic: true }),
      { params: Promise.resolve({ id: expId }) },
    );
    expect(completeRes.status).toBe(200);
    expect(mockRecognize).toHaveBeenCalledWith("user-1", "vessel_experiment_completed", expId);

    // Repeat completion does not double-reward
    await patchExperiment(
      jsonReq(`http://localhost/api/experiments/${expId}`, "PATCH", { status: "completed", notes: "Extra" }),
      { params: Promise.resolve({ id: expId }) },
    );
    expect(mockRecognize).toHaveBeenCalledTimes(1);

    // Now public to non-owners
    mockGetUser.mockResolvedValueOnce(null);
    const pubRes = await getExperiment(jsonReq(`http://localhost/api/experiments/${expId}`, "GET"), { params: Promise.resolve({ id: expId }) });
    expect(pubRes.status).toBe(200);

    // Non-owner cannot delete
    mockGetUser.mockResolvedValueOnce({ id: "user-2" });
    const badDel = await removeExperiment(jsonReq(`http://localhost/api/experiments/${expId}`, "DELETE"), { params: Promise.resolve({ id: expId }) });
    expect(badDel.status).toBe(404);

    // Owner can delete
    const okDel = await removeExperiment(jsonReq(`http://localhost/api/experiments/${expId}`, "DELETE"), { params: Promise.resolve({ id: expId }) });
    expect(okDel.status).toBe(200);
  });
});
