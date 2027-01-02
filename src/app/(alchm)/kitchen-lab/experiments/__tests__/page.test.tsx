/** @jest-environment jsdom */

/**
 * Tests the dedicated `/kitchen-lab/experiments` route and verifies the main
 * page links directly to it instead of embedding the interactive vessel bench.
 */

import { render, screen, waitFor } from "@testing-library/react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import AlchmKitchenHome from "@/app/(alchm)/HomePageClient";
import { LiveHero } from "@/components/home/LiveHero";
import VesselExperimentsPage from "../page";

jest.mock("next/dynamic", () => () => {
  const Stub = (): null => null;
  Stub.displayName = "DynamicStub";
  return Stub;
});
jest.mock("next-auth/react", () => ({
  useSession: (): { status: "unauthenticated"; data: null } => ({
    status: "unauthenticated",
    data: null,
  }),
}));
jest.mock("next/navigation", () => ({
  useSearchParams: (): URLSearchParams => new URLSearchParams(),
}));
jest.mock("@/contexts/AlchemicalContext/hooks", () => ({
  useAlchemicalSafe: (): null => null,
}));
jest.mock("@/hooks/useUserElementalBias", () => ({
  biasQueryParam: (): null => null,
  useUserElementalBias: (): Record<string, unknown> => ({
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
jest.mock("@/components/home/quiz/QuizBar", () => ({ QuizBar: (): null => null }));
jest.mock("@/components/home/quiz/QuizSurface", () => ({ QuizSurface: (): null => null }));
jest.mock("@/components/home/quiz/QuizProvider", () => ({
  QuizProvider: ({ children }: { children: React.ReactNode }): React.ReactNode => children,
}));
jest.mock("@/components/home/KitchenTipStrip", () => ({ KitchenTipStrip: (): null => null }));
jest.mock("@/components/home/RecipeMintPromo", () => ({ RecipeMintPromo: (): null => null }));

beforeEach((): void => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string): { matches: boolean; media: string; addEventListener: jest.Mock; removeEventListener: jest.Mock } => ({
      matches: true,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
  installFetchMock(
    jest.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ quantities: { Spirit: 3, Essence: 2, Matter: 1, Substance: 1 }, planets: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    ),
  );
});

describe("/kitchen-lab/experiments dedicated route & main-page links", (): void => {
  it("renders VesselExperimentSession and honors ?axis=Spirit on /kitchen-lab/experiments", async (): Promise<void> => {
    const view = await VesselExperimentsPage({
      searchParams: Promise.resolve({ axis: "Spirit" }),
    });
    render(view);

    await waitFor((): void => {
      expect(screen.getByRole("heading", { level: 1, name: /Vessel Experiments/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Distillatio/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: /Spirit catalyst/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /← Home/i })).toHaveAttribute("href", "/");
  });

  it("links to /kitchen-lab/experiments from LiveHero and HomePageClient without embedding the bench", (): void => {
    render(<LiveHero />);
    expect(screen.getByRole("link", { name: /Start Vessel Experiment/i })).toHaveAttribute(
      "href",
      "/kitchen-lab/experiments",
    );

    const { container } = render(<AlchmKitchenHome />);
    expect(screen.getByRole("link", { name: /Launch Vessel Experiment/i })).toHaveAttribute(
      "href",
      "/kitchen-lab/experiments",
    );
    expect(screen.getByRole("link", { name: /Spirit · Distillatio/i })).toHaveAttribute(
      "href",
      "/kitchen-lab/experiments?axis=Spirit",
    );
    expect(screen.queryByRole("button", { name: /Ignite Vessel & Seal Chart of the Moment/i })).not.toBeInTheDocument();
    expect(container.querySelector("#tonight-placements")).not.toBeNull();
    expect(container.querySelector("#tonight-historical-return")).not.toBeNull();
  });
});
