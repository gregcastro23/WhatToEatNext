/**
 * Both profile dashboards, registered and operator, open on the first-recipe
 * card. Their other panels read their own data and are left out here.
 */
import { render, screen } from "@testing-library/react";
import React from "react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { OperatorDashboard } from "@/app/(alchm)/profile/components/OperatorDashboard";
import { RegisteredDashboard } from "@/app/(alchm)/profile/components/RegisteredDashboard";
import { DEFAULT_PREFERENCES, type DashboardProps } from "@/app/(alchm)/profile/components/types";
import type { NatalChart } from "@/types/natalChart";

jest.mock("framer-motion", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  const plain =
    (tag: string) =>
    ({ children }: { children?: React.ReactNode }) =>
      createElement(tag, null, children);
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
    motion: { div: plain("div"), header: plain("header") },
  };
});
jest.mock("next/dynamic", () => ({ __esModule: true, default: () => (): null => null }));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children?: React.ReactNode }) =>
    React.createElement("a", { href }, children),
}));
jest.mock("next-auth/react", () => ({ signOut: jest.fn() }));
jest.mock("@/components/economy/AlchmVesselKitchen", () => ({ AlchmVesselKitchen: () => null }));
jest.mock("@/components/economy/DailyAlignmentWidget", () => ({ DailyAlignmentWidget: () => null }));
jest.mock("@/components/economy/LiveLedgerFeed", () => ({ LiveLedgerFeed: () => null }));
jest.mock("@/components/economy/TokenBalanceBar", () => ({ TokenBalanceBar: () => null }));
jest.mock("@/components/profile/AlchemicalConstitutionPanel", () => ({ AlchemicalConstitutionPanel: () => null }));
jest.mock("@/components/profile/ElementalWheel", () => ({ ElementalWheel: () => null }));
jest.mock("@/components/profile/ProfileHeroCard", () => ({ ProfileHeroCard: () => null }));
jest.mock("@/app/(alchm)/profile/components/ProfileSettingsPanel", () => ({ ProfileSettingsPanel: () => null }));

const NATAL_CHART: NatalChart = {
  birthData: { dateTime: "1990-05-15T10:30:00.000Z", latitude: 40.7, longitude: -74 },
  planets: [],
  ascendant: "leo",
  planetaryPositions: {
    Sun: "taurus",
    Moon: "cancer",
    Mercury: "taurus",
    Venus: "aries",
    Mars: "pisces",
    Jupiter: "cancer",
    Saturn: "capricorn",
    Uranus: "capricorn",
    Neptune: "capricorn",
    Pluto: "scorpio",
    Ascendant: "leo",
  },
  dominantElement: "Earth",
  dominantModality: "Fixed",
  elementalBalance: { Fire: 0.2, Water: 0.3, Earth: 0.4, Air: 0.1 },
  alchemicalProperties: { Spirit: 4, Essence: 6, Matter: 1, Substance: 1 },
  calculatedAt: "2026-11-28T00:00:00.000Z",
};

const PROPS: DashboardProps = {
  session: { user: { id: "user-1", name: "New" }, expires: "2027-01-01T00:00:00.000Z" },
  profileData: null,
  natalChart: NATAL_CHART,
  preferences: DEFAULT_PREFERENCES,
  onEditBirthData: () => undefined,
  onEditPreferences: () => undefined,
};

it.each([
  ["registered", RegisteredDashboard],
  ["operator", OperatorDashboard],
])("the %s dashboard shows the first recipe on its first tab", async (_label, Dashboard) => {
  const fetch = installFetchMock(
    jest.fn(async () => ({
      ok: true,
      json: async () => ({
        authenticated: true,
        recipe: { id: "row-1", name: "Saffron Hearth Broth", cuisine: "Persian", description: null },
      }),
    })),
  );
  render(<Dashboard {...PROPS} />);
  expect(await screen.findByText("Your first recipe")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /open recipe/i })).toHaveAttribute("href", "/generated-recipe/row-1");
  expect(fetch).toHaveBeenCalledWith("/api/users/me/recipes/custom/onboarding", { credentials: "same-origin" });
});
