/** @jest-environment jsdom */

/**
 * Tests for the upgraded PlanetaryChart wheel, PlanetaryContributionsChart
 * explicit current placements surface, and the strict ordering invariant:
 * Historical Return ALWAYS renders after Current Chart Placements.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import AlchmKitchenHome from "@/app/(alchm)/HomePageClient";
import HistoricalEchoes from "@/components/HistoricalEchoes";
import { PlanetaryChart } from "@/components/PlanetaryChart";
import PlanetaryContributionsChart from "@/components/PlanetaryContributionsChart";
import type { PlanetaryPosition } from "@/types/celestial";
import { installFetchMock } from "../../__tests__/helpers/fetchMock";

let mockAlchPositions: Record<string, PlanetaryPosition> | null = null;

jest.mock("next/dynamic", () => () => {
  const Stub = () => null;
  Stub.displayName = "DynamicStub";
  return Stub;
});
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated", data: null }),
}));
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("@/contexts/AlchemicalContext/hooks", () => ({
  useAlchemicalSafe: () =>
    mockAlchPositions
      ? { planetaryPositions: mockAlchPositions, isDaytime: true }
      : null,
}));
jest.mock("@/hooks/useUserElementalBias", () => ({
  biasQueryParam: () => null,
  useUserElementalBias: () => ({
    hydrated: true,
    table: [],
    chartOn: false,
    chartSunGlyph: null,
    composite: null,
    bias: null,
    source: null,
    tableSize: 0,
  }),
}));
jest.mock("@/components/home/quiz/QuizBar", () => ({ QuizBar: () => null }));
jest.mock("@/components/home/quiz/QuizSurface", () => ({ QuizSurface: () => null }));
jest.mock("@/components/home/quiz/QuizProvider", () => ({
  QuizProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/components/economy/LivePriceTicker", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/home/KitchenTipStrip", () => ({
  KitchenTipStrip: () => null,
}));
jest.mock("@/components/home/RecipeMintPromo", () => ({
  RecipeMintPromo: () => null,
}));

const SAMPLE_POSITIONS: Record<string, PlanetaryPosition> = {
  Sun: {
    sign: "capricorn",
    degree: 7,
    minute: 14,
    exactLongitude: 277.23,
    isRetrograde: false,
  },
  Moon: {
    sign: "leo",
    degree: 19,
    minute: 42,
    exactLongitude: 139.7,
    isRetrograde: false,
  },
  Jupiter: {
    sign: "cancer",
    degree: 12,
    minute: 5,
    exactLongitude: 102.08,
    isRetrograde: true,
  },
};

const PLANETARY_API_PAYLOAD = {
  isDiurnal: true,
  timestamp: "2026-12-28T21:00:00.000Z",
  planets: [
    {
      name: "Sun",
      position: {
        sign: "capricorn",
        degree: 7,
        minute: 14,
        exactLongitude: 277.23,
        isRetrograde: false,
      },
      esms: { Spirit: 1, Essence: 0, Matter: 0, Substance: 0 },
      signElement: "Earth",
      sectElement: "Fire",
      signQuality: "Cardinal",
      transition: {
        nextSign: "aquarius",
        estimatedDate: "2027-01-20T08:00:00.000Z",
        daysUntil: 22.5,
        direction: "forward",
      },
    },
    {
      name: "Moon",
      position: {
        sign: "leo",
        degree: 19,
        minute: 42,
        exactLongitude: 139.7,
        isRetrograde: false,
      },
      esms: { Spirit: 0, Essence: 1, Matter: 1, Substance: 0 },
      signElement: "Fire",
      sectElement: "Water",
      signQuality: "Fixed",
      transition: {
        nextSign: "virgo",
        estimatedDate: "2026-12-29T18:00:00.000Z",
        daysUntil: 0.9,
        direction: "forward",
      },
    },
    {
      name: "Jupiter",
      position: {
        sign: "cancer",
        degree: 12,
        minute: 5,
        exactLongitude: 102.08,
        isRetrograde: true,
      },
      esms: { Spirit: 1, Essence: 1, Matter: 0, Substance: 0 },
      signElement: "Water",
      sectElement: "Fire",
      signQuality: "Cardinal",
      transition: {
        nextSign: "leo",
        estimatedDate: "2027-06-30T10:00:00.000Z",
        daysUntil: 183.5,
        direction: "forward",
      },
    },
  ],
};

const ECHO_API_PAYLOAD = {
  success: true,
  recipes: [],
  echo: {
    planet: "Sun",
    reference: {
      iso: "2026-12-28T21:00:00.000Z",
      ts: 1798491600000,
      longitude: 277.23,
      sign: "capricorn",
      degree: 7,
      minute: 14,
      snapshot: [
        {
          planet: "Sun",
          longitude: 277.23,
          sign: "capricorn",
          degree: 7,
          minute: 14,
          isRetrograde: false,
        },
        {
          planet: "Mars",
          longitude: 155.1,
          sign: "virgo",
          degree: 5,
          minute: 6,
          isRetrograde: false,
        },
      ],
      alchemical: {
        esms: { Spirit: 4, Essence: 5, Matter: 4, Substance: 2 },
        thermodynamicProperties: { heat: 0.1, entropy: 0.2, reactivity: 0.3, gregsEnergy: 0.04 },
        kalchm: 1.2,
        monica: 0.5,
      },
    },
    echo: {
      iso: "2025-12-28T15:00:00.000Z",
      ts: 1766934000000,
      yearsAgo: 1,
      deltaArcminutes: 0.4,
      longitude: 277.23,
      sign: "capricorn",
      degree: 7,
      minute: 14,
      snapshot: [
        {
          planet: "Sun",
          longitude: 277.23,
          sign: "capricorn",
          degree: 7,
          minute: 14,
          isRetrograde: false,
        },
        {
          planet: "Mars",
          longitude: 280.4,
          sign: "capricorn",
          degree: 10,
          minute: 24,
          isRetrograde: false,
        },
      ],
      alchemical: {
        esms: { Spirit: 4, Essence: 4, Matter: 4, Substance: 2 },
        thermodynamicProperties: { heat: 0.09, entropy: 0.18, reactivity: 0.25, gregsEnergy: 0.03 },
        kalchm: 1.1,
        monica: 0.45,
      },
    },
    delta: {
      aNumber: 1,
      spirit: 0,
      essence: 1,
      matter: 0,
      substance: 0,
      heat: 0.01,
      entropy: 0.02,
      reactivity: 0.05,
      gregsEnergy: 0.01,
    },
    search: { coarseStageMs: 5, refineStageMs: 2, iterations: 12 },
    cuisineMatches: [],
  },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  mockAlchPositions = null;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: true,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
  installFetchMock(
    jest.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/alchm-quantities/planetary")) {
        return Promise.resolve(jsonResponse(PLANETARY_API_PAYLOAD));
      }
      if (url.includes("/api/alchm-quantities/echoes")) {
        return Promise.resolve(jsonResponse(ECHO_API_PAYLOAD));
      }
      return Promise.resolve(jsonResponse({}));
    }),
  );
});

describe("PlanetaryChart", () => {
  it("renders astronomical symbols, zodiac labels, degrees, retrograde marker, and updates center hub on interaction", () => {
    render(<PlanetaryChart positions={SAMPLE_POSITIONS} isDiurnal />);

    expect(screen.getByText("☉")).toBeInTheDocument();
    expect(screen.getByText("☽")).toBeInTheDocument();
    expect(screen.getByText("♃")).toBeInTheDocument();
    expect(screen.getByText("CAP")).toBeInTheDocument();
    expect(screen.getByText("7°14′")).toBeInTheDocument();
    expect(screen.getByText("℞")).toBeInTheDocument();
    expect(screen.getByText("LIVE SKY")).toBeInTheDocument();

    const jupiterNode = screen.getByRole("button", {
      name: /Jupiter: 12 degrees 5 minutes cancer, retrograde/i,
    });
    fireEvent.click(jupiterNode);
    expect(screen.getByText("JUPITER")).toBeInTheDocument();
    expect(screen.getByText("12°05′ CAN")).toBeInTheDocument();
    expect(screen.getByText("WATER · ℞")).toBeInTheDocument();

    fireEvent.keyDown(jupiterNode, { key: "Enter" });
    expect(screen.getByText("LIVE SKY")).toBeInTheDocument();
  });
});

describe("PlanetaryContributionsChart", () => {
  it("renders explicit current placements, filters by element/retrograde, and toggles cards vs ledger table", async () => {
    render(<PlanetaryContributionsChart />);

    await waitFor(() => {
      expect(screen.getAllByText(/07°14′/).length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getAllByText(/Capricorn/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/℞ Rx/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Sign: Earth/i)).toBeInTheDocument();
    expect(screen.getAllByText(/🝇 1/).length).toBeGreaterThanOrEqual(2);

    // Filter to Fire signs — Moon (Leo) card stays visible, Jupiter (Cancer) card is filtered out
    // (the full-sky wheel retains all planets as interactive SVG buttons)
    fireEvent.click(screen.getByRole("button", { name: /^Fire \(1\)$/i }));
    expect(screen.queryByRole("button", { name: /Jupiter.*Cardinal.*Cancer/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Moon.*Fixed.*Leo/i })).toBeInTheDocument();

    // Reset filter to All, switch to Ledger table view
    fireEvent.click(screen.getByRole("button", { name: /^All \(3\)$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Ledger$/i }));
    const region = screen.getByRole("region", { name: "Current planetary placements ledger" });
    expect(within(region).getByRole("table")).toBeInTheDocument();
    expect(within(region).getByRole("rowheader", { name: /Jupiter/i })).toBeInTheDocument();
    expect(region.querySelectorAll("tbody td > .pcp-cell-val")).toHaveLength(18);

    // Pressing Enter on Jupiter's row updates the Selected Placement inspector
    const jupiterRow = within(region).getByRole("rowheader", { name: /Jupiter/i }).closest("tr");
    expect(jupiterRow).not.toBeNull();
    if (jupiterRow) {
      fireEvent.keyDown(jupiterRow, { key: "Enter" });
    }
    expect(screen.getByText(/Jupiter in/i)).toBeInTheDocument();
  });

  it("hydrates deterministically on SSR and falls back to AlchemicalContext after mount while API is pending", async () => {
    mockAlchPositions = SAMPLE_POSITIONS;
    installFetchMock(jest.fn(() => new Promise<Response>(() => {})));

    const ssrHtml = renderToString(<PlanetaryContributionsChart />);
    expect(ssrHtml).toContain("animate-pulse");
    expect(ssrHtml).not.toContain("Capricorn");

    render(<PlanetaryContributionsChart />);
    await waitFor(() => {
      expect(screen.getAllByText(/07°14′/).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/Capricorn/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe("Historical Return ordering invariant", () => {
  it("renders Current Chart Placements BEFORE Solar Return inside HistoricalEchoes", async () => {
    render(<HistoricalEchoes />);

    const currentHeading = await screen.findByText("Current Chart Placements · Right Now");
    const returnHeading = await screen.findByText(/Solar Return ·/);

    expect(
      currentHeading.compareDocumentPosition(returnHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renders #tonight-placements BEFORE #tonight-historical-return on the main page", () => {
    const { container } = render(<AlchmKitchenHome />);

    const placementsSection = container.querySelector("#tonight-placements");
    const historicalSection = container.querySelector("#tonight-historical-return");

    expect(placementsSection).not.toBeNull();
    expect(historicalSection).not.toBeNull();
    if (placementsSection && historicalSection) {
      expect(
        placementsSection.compareDocumentPosition(historicalSection) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});
