import { fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import EnhancedCookingMethodRecommender from "@/components/recommendations/EnhancedCookingMethodRecommender";

const MOCK_SESSION = { status: "unauthenticated", data: null };
const MOCK_PLANETARY_POSITIONS = {
  Sun: "Aries",
  Moon: "Cancer",
  Mercury: "Gemini",
  Venus: "Taurus",
  Mars: "Leo",
  Jupiter: "Sagittarius",
  Saturn: "Capricorn",
  Uranus: "Taurus",
  Neptune: "Pisces",
  Pluto: "Aquarius",
};
const MOCK_REFRESH = jest.fn().mockResolvedValue({});
const MOCK_ALCHEMICAL_CONTEXT = {
  planetaryPositions: MOCK_PLANETARY_POSITIONS,
  refreshPlanetaryPositions: MOCK_REFRESH,
};
const MOCK_BIAS = {
  hydrated: true,
  table: [],
  chartOn: false,
  chartSunGlyph: null,
  composite: null,
  bias: null,
  source: null,
  tableSize: 0,
};

jest.mock("next-auth/react", () => ({
  useSession: () => MOCK_SESSION,
}));

jest.mock("@/contexts/AlchemicalContext/hooks", () => ({
  useAlchemical: () => MOCK_ALCHEMICAL_CONTEXT,
}));

jest.mock("@/hooks/useUserElementalBias", () => ({
  useUserElementalBias: () => MOCK_BIAS,
}));

jest.mock("@/components/CookingEquipmentPanel", () => ({
  CookingEquipmentPanel: () => React.createElement("div", { "data-testid": "mock-equipment" }),
}));

jest.mock("@/components/cooking-methods/MethodPhysicsPanels", () => ({
  ConditionsTab: () => React.createElement("div"),
  CookTimeExplorer: () => React.createElement("div"),
  EquipmentPhysicsPanel: () => React.createElement("div"),
  PhysicsTab: () => React.createElement("div"),
  ReactionsTab: () => React.createElement("div"),
}));

jest.mock("@/lib/api/json", () => ({
  readJson: jest.fn().mockResolvedValue(null),
}));

beforeEach(() => {
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    writable: true,
    value: jest.fn().mockResolvedValue({ ok: false, status: 404 }),
  });
});

describe("EnhancedCookingMethodRecommender v2 UI", () => {
  it("defaults to All Methods, renders Overall Score badges + 5-axis readouts, and omits % Match labels", () => {
    const { container } = render(<EnhancedCookingMethodRecommender />);

    expect(screen.getByRole("heading", { name: "All Methods" })).toBeInTheDocument();
    expect(screen.getByText(/26_METHODS/)).toBeInTheDocument();

    const badges = screen.getAllByLabelText(/^Overall Score /);
    expect(badges.length).toBeGreaterThanOrEqual(26);
    for (const badge of badges) {
      expect(badge.textContent).not.toMatch(/%/);
      expect(badge.textContent).toMatch(/S · Prime|A · Strong|B · Balanced|C · Subdued/);
    }
    expect(container.textContent).not.toMatch(/%\s*match/i);
    expect(screen.getAllByText(/Elem \d+\.\d/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Thermo \d+\.\d/).length).toBeGreaterThan(0);

    const methodPhotos = screen.getAllByRole("img", {
      name: /culinary cooking technique photograph/i,
    });
    expect(methodPhotos.length).toBeGreaterThanOrEqual(26);
    const firstSrc = decodeURIComponent(methodPhotos[0]?.getAttribute("src") ?? "");
    expect(firstSrc).toMatch(/\/images\/methods\/[a-z_]+\.webp/);
  });

  it("filters by category tab and physics filter chips", () => {
    render(<EnhancedCookingMethodRecommender />);

    fireEvent.click(screen.getByRole("button", { name: /^💧\s*Wet Heat$/i }));
    expect(screen.getByRole("heading", { name: "Wet Heat" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^✦\s*All Methods$/i }));
    const highHeatBtn = screen.getByRole("button", { name: "High Heat / Maillard" });
    fireEvent.click(highHeatBtn);
    expect(highHeatBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("26_METHODS")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Clear \(1\)/i }));
    expect(screen.getByText(/26_METHODS/)).toBeInTheDocument();
  });

  it("expands Overview 5-axis breakdown and supports Compare Delta View without % Harmony", () => {
    const { container } = render(<EnhancedCookingMethodRecommender />);

    const firstRow = container.querySelector('[role="button"][tabindex="0"]');
    expect(firstRow).not.toBeNull();
    if (firstRow) fireEvent.click(firstRow);

    expect(screen.getByText("Overall Score")).toBeInTheDocument();
    expect(screen.getByText("5-Axis Score Breakdown")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Compare/i }));
    const rows = container.querySelectorAll('[role="button"][tabindex="0"]');
    expect(rows.length).toBeGreaterThanOrEqual(2);
    const row0 = rows.item(0);
    const row1 = rows.item(1);
    fireEvent.click(row0);
    fireEvent.click(row1);

    const deltaHeading = screen.getByText(/Overall Score & Alchemical Breakdown/i);
    expect(deltaHeading).toBeInTheDocument();
    const deltaCard = deltaHeading.closest("div")?.parentElement;
    expect(deltaCard).not.toBeNull();
    if (deltaCard) {
      expect(within(deltaCard).getAllByText("Kinetic resistance")).toHaveLength(2);
      expect(deltaCard.textContent).not.toMatch(/Harmony/i);
    }
  });
});
