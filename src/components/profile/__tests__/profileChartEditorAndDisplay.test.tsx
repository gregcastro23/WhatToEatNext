/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { ProfileSettingsPanel } from "@/app/(alchm)/profile/components/ProfileSettingsPanel";
import { DEFAULT_PREFERENCES } from "@/app/(alchm)/profile/components/types";
import { ProfileChartEditorModal } from "@/components/profile/ProfileChartEditorModal";
import { ProfileHeroCard } from "@/components/profile/ProfileHeroCard";
import { formatBirthCoordinatesSummary } from "@/utils/astrology/birthDisplay";
import type { NatalChart } from "@/types/natalChart";

jest.mock("next-auth/react", () => ({
  signOut: jest.fn(async () => undefined),
}));

const BASE_CHART: NatalChart = {
  birthData: {
    dateTime: "1990-07-15T14:30:00.000Z",
    utcInstant: "1990-07-15T19:30:00.000Z",
    latitude: 41.8781,
    longitude: -87.6298,
    timezone: "America/Chicago",
    location: "Chicago, IL, United States",
  },
  planets: [
    { name: "Sun", sign: "cancer", position: 113.1 },
    { name: "Moon", sign: "aries", position: 18.4 },
    { name: "Ascendant", sign: "scorpio", position: 220.0 },
  ],
  ascendant: "scorpio",
  planetaryPositions: {
    Sun: "cancer",
    Moon: "aries",
    Mercury: "leo",
    Venus: "gemini",
    Mars: "taurus",
    Jupiter: "cancer",
    Saturn: "capricorn",
    Uranus: "capricorn",
    Neptune: "capricorn",
    Pluto: "scorpio",
    Ascendant: "scorpio",
  },
  dominantElement: "Water",
  dominantModality: "Cardinal",
  elementalBalance: { Fire: 0.25, Water: 0.35, Earth: 0.25, Air: 0.15 },
  alchemicalProperties: { Spirit: 3, Essence: 5, Matter: 2, Substance: 1 },
  calculatedAt: "2026-12-01T00:00:00.000Z",
};

describe("Birth coordinates display, ProfileSettingsPanel, ProfileHeroCard, and ProfileChartEditorModal", () => {
  const showModalMock = jest.fn(function showModalImpl(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  const closeMock = jest.fn(function closeImpl(this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });

  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      writable: true,
      value: showModalMock,
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      writable: true,
      value: closeMock,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    showModalMock.mockClear();
    closeMock.mockClear();
  });

  it("formats local wall-clock time and DST-aware UTC offset without touching local Date getters", () => {
    const spies = [
      jest.spyOn(Date.prototype, "getFullYear").mockReturnValue(1888),
      jest.spyOn(Date.prototype, "getHours").mockReturnValue(3),
      jest.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(999),
    ];
    try {
      const summer = formatBirthCoordinatesSummary(BASE_CHART.birthData);
      expect(summer.summaryLine).toBe(
        "Jul 15, 1990 · 14:30 · Chicago, IL, United States · America/Chicago (UTC-5)",
      );

      const winter = formatBirthCoordinatesSummary({
        ...BASE_CHART.birthData,
        dateTime: "1990-01-15T14:30:00.000Z",
      });
      expect(winter.summaryLine).toBe(
        "Jan 15, 1990 · 14:30 · Chicago, IL, United States · America/Chicago (UTC-6)",
      );
    } finally {
      for (const s of spies) s.mockRestore();
    }
  });

  it("renders exact local wall-clock summary in ProfileSettingsPanel and triggers actions", () => {
    const onEditBirthData = jest.fn();
    const onSyncFromAgents = jest.fn();

    render(
      <ProfileSettingsPanel
        sessionUser={{ name: "Aria", email: "aria@alchm.kitchen" }}
        displayName="Aria"
        natalChart={BASE_CHART}
        preferences={DEFAULT_PREFERENCES}
        onEditBirthData={onEditBirthData}
        onEditPreferences={jest.fn()}
        onSyncFromAgents={onSyncFromAgents}
      />,
    );

    expect(
      screen.getByText("Jul 15, 1990 · 14:30 · Chicago, IL, United States · America/Chicago (UTC-5)"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Recalibrate" }));
    expect(onEditBirthData).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Import from Planetary Agents" }));
    expect(onSyncFromAgents).toHaveBeenCalledTimes(1);
  });

  it("renders Birth Coordinates Summary Strip in ProfileHeroCard and flags missing city", () => {
    const onEditProfile = jest.fn();
    const { rerender } = render(
      <ProfileHeroCard
        userName="Aria"
        email="aria@alchm.kitchen"
        natalChart={BASE_CHART}
        isOperator={false}
        onEditProfile={onEditProfile}
        onOpenSettings={jest.fn()}
      />,
    );

    const strip = screen.getByTestId("birth-coordinates-summary-strip");
    expect(strip).toHaveTextContent("Jul 15, 1990");
    expect(strip).toHaveTextContent("14:30");
    expect(strip).toHaveTextContent("Chicago, IL, United States");
    expect(strip).toHaveTextContent("America/Chicago (UTC-5)");

    const chartWithoutCity: NatalChart = {
      ...BASE_CHART,
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        timezone: "America/Chicago",
      },
    };
    rerender(
      <ProfileHeroCard
        userName="Aria"
        email="aria@alchm.kitchen"
        natalChart={chartWithoutCity}
        isOperator={false}
        onEditProfile={onEditProfile}
        onOpenSettings={jest.fn()}
      />,
    );

    const setCityBtn = screen.getByRole("button", { name: "Set birth city" });
    fireEvent.click(setCityBtn);
    expect(onEditProfile).toHaveBeenCalledTimes(1);
  });

  it("opens native <dialog> via showModal(), renders live preview, and saves edits in place", async () => {
    const fetchMock = installFetchMock(
      jest.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/onboarding") {
          return {
            ok: true,
            json: async () => ({
              success: true,
              natalChart: BASE_CHART,
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({ success: true }),
        };
      }),
    );

    const onClose = jest.fn();
    const onSaved = jest.fn();

    render(
      <ProfileChartEditorModal
        open
        onClose={onClose}
        email="aria@alchm.kitchen"
        initialName="Aria"
        initialBirthData={BASE_CHART.birthData}
        onSaved={onSaved}
      />,
    );

    expect(showModalMock).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole("dialog", { name: "Edit Your Birth Chart" });
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog).not.toHaveAttribute("role");
    expect(dialog).not.toHaveAttribute("aria-modal");
    expect(screen.getByTestId("birth-timezone-offset-badge")).toHaveTextContent("UTC-5");
    expect(screen.getByTestId("live-chart-preview")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Display Name"), {
      target: { value: "Aria Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save & Recalculate Chart" }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/onboarding",
      expect.objectContaining({
        method: "POST",
      }),
    );
    const onboardingCall = fetchMock.mock.calls.find((c) => c[0] === "/api/onboarding");
    const requestInit = onboardingCall?.[1];
    const bodyText = typeof requestInit?.body === "string" ? requestInit.body : "";
    expect(JSON.parse(bodyText)).toMatchObject({
      email: "aria@alchm.kitchen",
      name: "Aria Updated",
      birthData: {
        dateTime: "1990-07-15T14:30:00.000Z",
        latitude: 41.8781,
        longitude: -87.6298,
        timezone: "America/Chicago",
        location: "Chicago, IL, United States",
      },
    });
  });

  it("imports chart from Planetary Agents inside ProfileChartEditorModal", async () => {
    installFetchMock(
      jest.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/user/profile/sync-agents") {
          return {
            ok: true,
            json: async () => ({
              success: true,
              found: true,
              profile: { name: "Aria Synced" },
              natalChart: BASE_CHART,
              birthData: BASE_CHART.birthData,
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      }),
    );

    const onSaved = jest.fn();

    render(
      <ProfileChartEditorModal
        open
        onClose={jest.fn()}
        email="aria@alchm.kitchen"
        initialName="Aria"
        initialBirthData={BASE_CHART.birthData}
        onSaved={onSaved}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Import Chart from Planetary Agents" }),
    );

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Aria Synced",
          birthData: BASE_CHART.birthData,
          natalChart: BASE_CHART,
        }),
      );
    });
  });
});
