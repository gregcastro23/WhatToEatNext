/** @jest-environment jsdom */

/**
 * Integration tests for the front-page Vas Hermeticum Vessel Experiment Session.
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import VesselExperimentSession from "../VesselExperimentSession";

jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
}));

jest.mock("@/contexts/AlchemicalContext/hooks", () => ({
  useAlchemicalSafe: () => ({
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

function jsonRes(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  Element.prototype.scrollIntoView = jest.fn();
  installFetchMock(
    jest.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/alchm-quantities/planetary")) return Promise.resolve(jsonRes(MOCK_PLANETARY));
      if (url.includes("/api/alchm-quantities")) return Promise.resolve(jsonRes(MOCK_QUANTITIES));
      return Promise.resolve(jsonRes({}));
    }),
  );
});

describe("VesselExperimentSession", () => {
  it("renders Acts I–V, switches ESMS catalyst protocols, and updates vessel physics", async () => {
    render(<VesselExperimentSession />);

    await waitFor(() => {
      expect(screen.getByText(/Sky Favors/i)).toHaveTextContent("Spirit");
    });

    expect(screen.getByText(/Act I · Introduction & ESMS Intention/i)).toBeInTheDocument();
    expect(screen.getByText(/Act II · Vessel Apparatus & Thermodynamic Parameters/i)).toBeInTheDocument();
    expect(screen.getByText(/Act III · Chart of the Moment/i)).toBeInTheDocument();
    expect(screen.getByText(/Act IV · Guided Procedure/i)).toBeInTheDocument();
    expect(screen.getByText(/Act V · Sensory Outcome & Lab Dossier/i)).toBeInTheDocument();

    // Default Matter protocol runs Circulatio inside Dutch oven
    expect(screen.getAllByText(/Circulatio/i).length).toBeGreaterThanOrEqual(1);

    // Switching to Spirit drops pressure to 28 kPa and activates Distillatio
    fireEvent.click(screen.getByRole("button", { name: /Spirit catalyst/i }));
    expect(screen.getAllByText(/Distillatio/i).length).toBeGreaterThanOrEqual(1);

    // Switching to Substance switches to cast-iron Calcinatio protocol
    fireEvent.click(screen.getByRole("button", { name: /Substance catalyst/i }));
    expect(screen.getByLabelText("Experiment Subject")).toHaveValue(
      "Cast-Iron Seared Duck Breast & Demi-Glace Reduction",
    );
    expect(screen.getAllByText(/Calcinatio/i).length).toBeGreaterThanOrEqual(1);
  });

  it("seals the Inception Chart of the moment on ignition and persists to localStorage", async () => {
    render(<VesselExperimentSession />);

    await waitFor(() => {
      expect(screen.getByText(/Sky Favors/i)).toHaveTextContent("Spirit");
    });

    fireEvent.click(screen.getByRole("button", { name: /Ignite Vessel & Seal Chart of the Moment/i }));

    expect(screen.getByText(/Act III · Inception Chart Sealed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/CAP 07°14′/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/VIR 11°39′/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Configure New Experiment/i)).toBeInTheDocument();

    const stored = window.localStorage.getItem("wten.vesselExperiments.v1");
    expect(stored).not.toBeNull();
    expect(stored).toContain("inceptionChart");
    expect(stored).toContain("capricorn");

    // Advance procedure stage and seal completed dossier
    fireEvent.click(screen.getByRole("button", { name: /Complete Stage →/i }));
    expect(screen.getByRole("status")).toHaveTextContent("1 of 4 procedure stages complete");

    fireEvent.click(screen.getByRole("button", { name: /Complete & Seal Lab Dossier/i }));
    expect(screen.getByText(/✓ Dossier Sealed/i)).toBeInTheDocument();
  });
});
