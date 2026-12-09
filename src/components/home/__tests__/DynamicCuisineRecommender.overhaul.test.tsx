/** @jest-environment jsdom */

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RecipeQueueProvider, useRecipeQueue } from "@/contexts/RecipeQueueContext";
import { getCuisineOverhaulRecommendations } from "@/lib/cuisines/cuisineRecommendationService";
import type { CuisineOverhaulWireResponse } from "@/lib/cuisines/types";
import DynamicCuisineRecommender from "../DynamicCuisineRecommender";

const FIXED_DATE = new Date("2026-05-15T18:00:00.000Z");

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock("@/lib/economy/practiceClient", () => ({
  firePractice: jest.fn(),
}));

jest.mock("@/contexts/UserContext", () => ({
  useOptionalUser: () => null,
}));

jest.mock("@/hooks/useUserElementalBias", () => ({
  biasQueryParam: () => "0.31,0.22,0.27,0.20",
  useUserElementalBias: () => ({
    hydrated: true,
    bias: { Fire: 0.31, Earth: 0.22, Air: 0.27, Water: 0.20 },
    source: "sky",
    table: [],
    chartOn: false,
    chartSunGlyph: null,
    composite: null,
    tableSize: 0,
  }),
}));

const mockFetchWithRetry = jest.fn<Promise<Response>, [string, RequestInit?]>();
jest.mock("@/utils/apiUtils", () => ({
  fetchWithRetry: (url: string, init?: RequestInit): Promise<Response> => mockFetchWithRetry(url, init),
}));

function jsonResponse(body: CuisineOverhaulWireResponse): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function QueueCounterProbe(): React.JSX.Element {
  const { queue } = useRecipeQueue();
  return <span data-testid="queue-count">{queue.length}</span>;
}

describe("DynamicCuisineRecommender overhaul UI", () => {
  let defaultPayload: CuisineOverhaulWireResponse;
  let lowSodiumPayload: CuisineOverhaulWireResponse;

  beforeAll(async () => {
    defaultPayload = await getCuisineOverhaulRecommendations(new URLSearchParams("v=2"), FIXED_DATE);
    lowSodiumPayload = await getCuisineOverhaulRecommendations(
      new URLSearchParams("v=2&lowSodium=1"),
      FIXED_DATE,
    );
  });

  beforeEach(() => {
    localStorage.clear();
    global.fetch = jest.fn(async () => new Response(null, { status: 404 }));
    mockFetchWithRetry.mockReset();
    mockFetchWithRetry.mockImplementation(async (url: string) => {
      if (url.includes("strictLowSodium=1") && url.includes("vegan=1")) {
        return jsonResponse({
          ...lowSodiumPayload,
          filterSummary: {
            ...lowSodiumPayload.filterSummary,
            qualifyingRecipes: 0,
            qualifyingCuisines: 0,
          },
          topRecipesCrossCuisine: [],
          scoredCuisines: lowSodiumPayload.scoredCuisines.map((c) => ({
            ...c,
            qualifyingRecipeCount: 0,
            topRecipes: [],
          })),
        });
      }
      if (url.includes("lowSodium=1")) {
        return jsonResponse(lowSodiumPayload);
      }
      return jsonResponse(defaultPayload);
    });
  });

  it("renders Top Matched Recipes by Cuisine on initial load with zero percentage labels", async () => {
    const { container } = render(<DynamicCuisineRecommender />);

    await waitFor(() => {
      expect(screen.getByText("Top Matched Recipes by Cuisine")).toBeInTheDocument();
    });

    const firstDish = defaultPayload.scoredCuisines[0]?.topRecipes[0];
    expect(firstDish).toBeDefined();
    if (!firstDish) return;

    expect(screen.getByText(firstDish.name)).toBeInTheDocument();
    const recipeLink = screen.getByRole("link", { name: firstDish.name });
    expect(recipeLink).toHaveAttribute("href", `/recipes/${encodeURIComponent(firstDish.id)}`);

    expect(container.textContent).not.toContain("%");
  });

  it("re-queries with lowSodium=1 when clicking the Low Sodium chip and queues a dish", async () => {
    render(
      <RecipeQueueProvider>
        <QueueCounterProbe />
        <DynamicCuisineRecommender />
      </RecipeQueueProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Top Matched Recipes by Cuisine")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Low Sodium/i }));

    await waitFor(() => {
      const calledLowNa = mockFetchWithRetry.mock.calls.some(([url]) => url.includes("lowSodium=1"));
      expect(calledLowNa).toBe(true);
    });

    const queueButtons = screen.getAllByRole("button", { name: "Queue" });
    expect(queueButtons.length).toBeGreaterThan(0);
    fireEvent.click(queueButtons[0]);

    await waitFor(() => {
      expect(screen.getByTestId("queue-count").textContent).toBe("1");
    });
    expect(screen.getAllByRole("button", { name: "✓ Queued" }).length).toBeGreaterThan(0);
  });

  it("shows empty-state feedback and resets filters back to qualifying dishes", async () => {
    render(<DynamicCuisineRecommender />);

    await waitFor(() => {
      expect(screen.getByText("Top Matched Recipes by Cuisine")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Strict Low Sodium/i }));
    fireEvent.click(screen.getByRole("button", { name: "Vegan" }));

    await waitFor(() => {
      expect(screen.getByText(/No dishes match the active filters/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));

    await waitFor(() => {
      expect(screen.queryByText(/No dishes match the active filters/i)).not.toBeInTheDocument();
    });
  });
});
