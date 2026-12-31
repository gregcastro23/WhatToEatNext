/** @jest-environment jsdom */

/**
 * Integration tests for the front-page Vas Hermeticum Vessel Experiment Session
 * including Phase 2 sign-in merge, opt-in ESMS catalyst spend, 402 handling,
 * completion reward reveal, and permalink sharing.
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { discoverSurface, firePractice, revealPracticeReward } from "@/lib/economy/practiceClient";
import VesselExperimentSession from "../VesselExperimentSession";

let mockAuthStatus: "authenticated" | "unauthenticated" = "unauthenticated";

jest.mock("next-auth/react", () => ({
  useSession: (): { status: "authenticated" | "unauthenticated"; data: null } => ({
    status: mockAuthStatus,
    data: null,
  }),
}));

jest.mock("@/contexts/AlchemicalContext/hooks", () => ({
  useAlchemicalSafe: (): Record<string, unknown> => ({
    planetaryHour: "Sun",
    isDaytime: true,
    planetaryPositions: {
      Sun: { sign: "capricorn", degree: 7, minute: 14, exactLongitude: 277.23, isRetrograde: false },
      Moon: { sign: "virgo", degree: 11, minute: 39, exactLongitude: 161.65, isRetrograde: false },
    },
  }),
}));

jest.mock("@/lib/economy/practiceClient", () => ({
  discoverSurface: jest.fn(),
  firePractice: jest.fn(),
  revealPracticeReward: jest.fn(),
}));

const MOCK_PLANETARY = {
  isDiurnal: true,
  planets: [
    { name: "Sun", position: { sign: "capricorn", degree: 7, minute: 14, exactLongitude: 277.23, isRetrograde: false } },
    { name: "Moon", position: { sign: "virgo", degree: 11, minute: 39, exactLongitude: 161.65, isRetrograde: false } },
    { name: "Mars", position: { sign: "leo", degree: 2, minute: 6, exactLongitude: 122.1, isRetrograde: true } },
  ],
};

const MOCK_QUANTITIES = {
  quantities: { Spirit: 3.4, Essence: 2.1, Matter: 1.8, Substance: 2.5 },
  circuit: { elementalBalance: { Fire: 0.36, Water: 0.22, Earth: 0.24, Air: 0.18 } },
};

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockAuthStatus = "unauthenticated";
  window.localStorage.clear();
  Element.prototype.scrollIntoView = jest.fn();
  installFetchMock(
    jest.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/alchm-quantities/planetary")) return Promise.resolve(jsonRes(MOCK_PLANETARY));
      if (url.includes("/api/alchm-quantities")) return Promise.resolve(jsonRes(MOCK_QUANTITIES));
      if (url.includes("/api/economy/balance")) {
        return Promise.resolve(jsonRes({ balances: { spirit: 5, essence: 5, matter: 5, substance: 5, lastDailyClaimAt: null, lastDailyClaimAgentsAt: null, updatedAt: "2026-12-30T20:00:00.000Z" }, streak: null, canClaimDaily: false }));
      }
      return Promise.resolve(jsonRes({ success: true, experiments: [] }));
    }),
  );
});

describe("VesselExperimentSession", () => {
  it("renders Acts I–V, switches ESMS catalyst protocols, and skips auth-only calls when signed out", async () => {
    const fetchSpy = installFetchMock(
      jest.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/alchm-quantities/planetary")) return Promise.resolve(jsonRes(MOCK_PLANETARY));
        if (url.includes("/api/alchm-quantities")) return Promise.resolve(jsonRes(MOCK_QUANTITIES));
        return Promise.resolve(jsonRes({ success: true, experiments: [] }));
      }),
    );
    render(<VesselExperimentSession />);
    await waitFor(() => {
      expect(screen.getByText(/Sky Favors/i)).toHaveTextContent("Spirit");
    });

    expect(discoverSurface).not.toHaveBeenCalled();
    expect(
      fetchSpy.mock.calls.some(([arg]) => String(arg).includes("/api/economy/balance")),
    ).toBe(false);
    expect(screen.getAllByText(/Circulatio/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /Spirit catalyst/i }));
    expect(screen.getAllByText(/Distillatio/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /Substance catalyst/i }));
    expect(screen.getByLabelText("Experiment Subject")).toHaveValue(
      "Cast-Iron Seared Duck Breast & Demi-Glace Reduction",
    );
    expect(screen.getByRole("link", { name: /Open in Pan Simulator/i })).toHaveAttribute("href", expect.stringContaining("/kitchen-lab/simulator?"));
    expect(screen.getByRole("link", { name: /Cosmic Formula/i })).toHaveAttribute("href", expect.stringContaining("/cosmic-recipe?"));
  });

  it("seals the Inception Chart locally when signed out and persists to localStorage", async () => {
    render(<VesselExperimentSession />);
    await waitFor(() => {
      expect(screen.getByText(/Sky Favors/i)).toHaveTextContent("Spirit");
    });
    fireEvent.click(screen.getByRole("button", { name: /Ignite Vessel & Seal Chart of the Moment/i }));
    expect(screen.getByText(/Act III · Inception Chart Sealed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/CAP 07°14′/).length).toBeGreaterThanOrEqual(1);
    expect(firePractice).not.toHaveBeenCalled();

    const stored = window.localStorage.getItem("wten.vesselExperiments.v1");
    expect(stored).toContain("inceptionChart");
    fireEvent.click(screen.getByRole("button", { name: /Complete Stage →/i }));
    expect(screen.getByRole("status")).toHaveTextContent("1 of 4 procedure stages complete");
    fireEvent.click(screen.getByRole("button", { name: /Complete & Seal Lab Dossier/i }));
    expect(screen.getByText(/✓ Dossier Sealed/i)).toBeInTheDocument();
  });

  it("handles 402 insufficient ESMS and successful authenticated persist, completion yield, and public toggle", async () => {
    mockAuthStatus = "authenticated";
    let postAttempt = 0;
    installFetchMock(
      jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/api/alchm-quantities/planetary")) return Promise.resolve(jsonRes(MOCK_PLANETARY));
        if (url.includes("/api/alchm-quantities")) return Promise.resolve(jsonRes(MOCK_QUANTITIES));
        if (url.includes("/api/experiments/merge")) return Promise.resolve(jsonRes({ success: true, mergedCount: 0, experiments: [] }));
        if (url.endsWith("/api/experiments") && method === "GET") return Promise.resolve(jsonRes({ success: true, experiments: [] }));
        if (url.endsWith("/api/experiments") && method === "POST") {
          postAttempt += 1;
          if (postAttempt === 1) {
            return Promise.resolve(jsonRes({ success: false, reason: "insufficient_funds", message: "Insufficient Matter balance" }, 402));
          }
          const rawBody = typeof init?.body === "string" ? init.body : "{}";
          const parsed: unknown = JSON.parse(rawBody);
          const expObj = typeof parsed === "object" && parsed !== null ? Reflect.get(parsed, "experiment") : null;
          return Promise.resolve(
            jsonRes({
              success: true,
              experiment: { ...(typeof expObj === "object" && expObj !== null ? expObj : {}), shareSlug: "abcd1234efgh5678", isPublic: false, esmsSpentAxis: "Matter", esmsSpentAmount: 2 },
              economy: { spent: { axis: "Matter", amount: 2, transactionGroupId: "txn-1" } },
            }, 201),
          );
        }
        if (url.includes("/api/experiments/") && method === "PATCH") {
          const rawBody = typeof init?.body === "string" ? init.body : "{}";
          const parsed: unknown = JSON.parse(rawBody);
          const isPublic = typeof parsed === "object" && parsed !== null ? Reflect.get(parsed, "isPublic") : undefined;
          const status = typeof parsed === "object" && parsed !== null ? Reflect.get(parsed, "status") : undefined;
          return Promise.resolve(
            jsonRes({
              success: true,
              experiment: {
                id: "EXP-20261230-9999", title: "Hermetic Short-Rib Braise", hypothesis: "H",
                catalystAxis: "Matter", committedEsmsAmount: 2, protocolId: "matter-circulatio", vesselId: "dutch_oven_55qt",
                vesselState: { pressureKpa: 198, temperatureC: 118, humidityPct: 100, headspaceC: 118, sealMode: "hermetic_sealed", durationMinutes: 45 },
                status: status === "completed" ? "completed" : "active", activeStepIndex: 0, steps: [], notes: "",
                sensoryScores: { Spirit: 3, Essence: 3, Matter: 3, Substance: 3 }, shareSlug: "abcd1234efgh5678",
                isPublic: isPublic === true, esmsSpentAxis: "Matter", esmsSpentAmount: 2, completionRewardAxis: "Matter", completionRewardAmount: 2,
              },
              ...(status === "completed" ? { economy: { reward: { tokenType: "Matter", amount: 2, hint: "Yielded Matter" } } } : {}),
            }),
          );
        }
        return Promise.resolve(jsonRes({}));
      }),
    );

    render(<VesselExperimentSession />);
    await waitFor(() => {
      expect(discoverSurface).toHaveBeenCalledWith("vessel_experiment");
    });

    fireEvent.click(screen.getByRole("checkbox", { name: /Commit Real ESMS on Ignition/i }));
    fireEvent.click(screen.getByRole("button", { name: /Ignite Vessel & Seal Chart of the Moment/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Insufficient Matter balance");
    });

    // Retry ignition succeeds and reveals Cloud Saved + permalink toggle
    fireEvent.click(screen.getByRole("button", { name: /Ignite Vessel & Seal Chart of the Moment/i }));
    await waitFor(() => {
      expect(screen.getByText(/Cloud Saved/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Spent 2 Matter/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Make Shareable/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Public Link On/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Complete & Seal Lab Dossier/i }));
    await waitFor(() => {
      expect(revealPracticeReward).toHaveBeenCalledWith({ tokenType: "Matter", amount: 2, hint: "Yielded Matter" });
    });
  });
});
