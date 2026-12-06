/**
 * "Your first recipe" on the profile, over the real routes: the card's own
 * read, the full-recipe page it opens, and that page's Like. Only auth,
 * navigation, rewards and the database client are faked.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextRequest } from "next/server";
import React from "react";
import { cookbookFake } from "@/__tests__/helpers/cookbookFake";
import GeneratedRecipePage from "@/app/(alchm)/generated-recipe/[id]/page";
import { VALID_RECIPE } from "@/app/api/generate-cosmic-recipe/__tests__/helpers/validCosmicRecipe";
import { GET as readRecipe } from "@/app/api/recipes/custom/route";
import { GET as readFirstRecipe } from "@/app/api/users/me/recipes/custom/onboarding/route";
import { POST as likeRecipe } from "@/app/api/users/me/recipes/custom/route";
import { FirstRecipeCard } from "@/components/profile/FirstRecipeCard";
import { saveOnboardingRecipe } from "@/lib/recipes/onboardingCookbook";

const mockCookbook = cookbookFake();
jest.mock("@/lib/database", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockCookbook.executeQuery(sql, params),
}));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params?: unknown[]) => mockCookbook.executeQuery(sql, params),
}));
const mockAuth = jest.fn();
jest.mock("@/lib/auth/auth", () => ({ auth: () => mockAuth() }));
const mockQuest = jest.fn(async (): Promise<unknown[]> => []);
jest.mock("@/services/QuestService", () => ({ questService: { reportEvent: () => mockQuest() } }));
jest.mock("@/services/userInteractionsService", () => ({ recordInteraction: async () => undefined }));
let mockPageId = "";
jest.mock("next/navigation", () => ({
  useParams: () => ({ id: mockPageId }),
  useRouter: () => ({ back: () => undefined }),
  notFound: (): never => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children?: React.ReactNode }) =>
    React.createElement("a", { href }, children),
}));
jest.mock("@/utils/generatedRecipeStore", () => ({ getRecipeFromStore: () => undefined }));

const RECIPE = {
  ...VALID_RECIPE,
  title: "Saffron Hearth Broth",
  short_description: "A restorative broth for a first night.",
  cuisine: "Persian",
  ingredients: [{ name: "saffron", quantity: "1/2", unit: "tsp", optional: false, substitutions: [] }],
  steps: [{ step_number: 1, instruction: "Bloom the saffron.", time_minutes: 5, cooking_method: "mix", tips: [] }],
};

const originalFetch = globalThis.fetch;
/** Answers whose bodies the page has finished reading. */
let answersRead = 0;

async function route(url: string, init?: RequestInit): Promise<Response> {
  if (url === "/api/users/me/recipes/custom/onboarding") return readFirstRecipe();
  if (url.startsWith("/api/recipes/custom?")) return readRecipe(new Request(`http://localhost${url}`));
  if (url === "/api/users/me/recipes/custom") {
    return likeRecipe(new NextRequest(`http://localhost${url}`, { method: "POST", body: String(init?.body) }));
  }
  throw new Error(`unexpected fetch ${url}`);
}

function counted(response: Response): Response {
  const read = response.json.bind(response);
  response.json = async () => {
    const body: unknown = await read();
    answersRead += 1;
    return body;
  };
  return response;
}

/** Waits until the card has read its answer and shown the result. */
async function answered(): Promise<void> {
  await waitFor(() => expect(answersRead).toBeGreaterThan(0));
  await act(async () => undefined);
}

beforeEach(() => {
  mockCookbook.reset();
  mockQuest.mockClear();
  mockAuth.mockReset();
  mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  answersRead = 0;
  globalThis.fetch = async (input, init) => counted(await route(String(input), init));
  const quiet: Array<"log" | "info" | "warn" | "error"> = ["log", "info", "warn", "error"];
  for (const level of quiet) {
    jest.spyOn(console, level).mockImplementation(() => {});
  }
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe("the profile's first-recipe card", () => {
  it("shows the owner's first recipe and links to the full recipe", async () => {
    await saveOnboardingRecipe("user-1", RECIPE);
    render(<FirstRecipeCard />);

    expect(await screen.findByText("Your first recipe")).toBeInTheDocument();
    expect(screen.getByText("Saffron Hearth Broth")).toBeInTheDocument();
    expect(screen.getByText("Persian")).toBeInTheDocument();
    expect(screen.getByText("A restorative broth for a first night.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open recipe/i })).toHaveAttribute(
      "href",
      `/generated-recipe/${mockCookbook.rows[0]?.id}`,
    );
  });

  it.each([
    ["there is none", "user-1", { user: { id: "user-1" } }],
    ["it is someone else's", "user-2", { user: { id: "user-1" } }],
    ["no one is signed in", "user-1", null],
  ])("shows nothing when %s", async (label, owner, session) => {
    mockCookbook.seed({ user_id: "user-1", name: "A liked recipe", source: "generator", source_recipe_id: "cosmic-1", payload: {} });
    if (label !== "there is none") await saveOnboardingRecipe(owner, RECIPE);
    mockAuth.mockResolvedValue(session);
    const { container } = render(<FirstRecipeCard />);
    await answered();
    expect(container).toBeEmptyDOMElement();
  });

  it("says it could not check, and checks again when asked", async () => {
    await saveOnboardingRecipe("user-1", RECIPE);
    mockCookbook.failNext("FROM user_custom_recipes");
    render(<FirstRecipeCard />);

    expect(await screen.findByText("We couldn't check for your first recipe just now.")).toBeInTheDocument();
    expect(screen.queryByText("Your first recipe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Saffron Hearth Broth")).toBeInTheDocument();
    expect(screen.queryByText("We couldn't check for your first recipe just now.")).toBeNull();
  });

  it("shows each account only the recipe its own onboarding saved", async () => {
    await saveOnboardingRecipe("user-1", RECIPE);
    const [original] = mockCookbook.rows;

    // A second account cannot open that recipe, and a copy of it saved the way
    // a Like saves, before that account's onboarding, is not its first recipe.
    mockAuth.mockResolvedValue({ user: { id: "user-2" } });
    const refused = await readRecipe(new Request(`http://localhost/api/recipes/custom?id=${original?.id}`));
    expect(refused.status).toBe(404);
    await likeRecipe(
      new NextRequest("http://localhost/api/users/me/recipes/custom", {
        method: "POST",
        body: JSON.stringify({
          name: original?.name,
          source: "generator",
          sourceRecipeId: original?.source_recipe_id,
          payload: original?.payload,
          action: "like",
        }),
      }),
    );
    expect(mockCookbook.rows.map((row) => row.user_id)).toEqual(["user-1", "user-2"]);

    answersRead = 0;
    const before = render(<FirstRecipeCard />);
    await answered();
    expect(before.container).toBeEmptyDOMElement();
    before.unmount();

    await saveOnboardingRecipe("user-2", { ...RECIPE, title: "Cedar Night Stew" });
    render(<FirstRecipeCard />);
    expect(await screen.findByText("Cedar Night Stew")).toBeInTheDocument();
    expect(screen.queryByText("Saffron Hearth Broth")).toBeNull();
    expect(screen.getByRole("link", { name: /open recipe/i })).toHaveAttribute(
      "href",
      `/generated-recipe/${mockCookbook.rows[2]?.id}`,
    );
  });

  it.each([
    ["a recipe without a name", { recipe: { id: "x", cuisine: null, description: null } }],
    ["no recipe field at all", { authenticated: true }],
  ])("fills in nothing for %s", async (_label, body) => {
    globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });
    render(<FirstRecipeCard />);
    expect(await screen.findByText("We couldn't check for your first recipe just now.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("ignores a stale earlier response settling after a newer request", async () => {
    let resolveStale: ((res: Response) => void) | undefined;
    let call = 0;
    globalThis.fetch = () => {
      call += 1;
      if (call === 1) {
        return new Promise<Response>((resolve) => {
          resolveStale = resolve;
        });
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            recipe: { id: "fresh-id", name: "Fresh Recipe", cuisine: "Persian", description: null },
          }),
          { status: 200 },
        ),
      );
    };

    render(
      <React.StrictMode>
        <FirstRecipeCard />
      </React.StrictMode>,
    );
    expect(await screen.findByText("Fresh Recipe")).toBeInTheDocument();
    if (!resolveStale) throw new Error("stale fetch did not start");
    const finishStale = resolveStale;
    await act(async () => {
      finishStale(
        new Response(
          JSON.stringify({
            recipe: { id: "stale-id", name: "Stale Recipe", cuisine: "Nordic", description: null },
          }),
          { status: 200 },
        ),
      );
    });
    expect(screen.getByText("Fresh Recipe")).toBeInTheDocument();
    expect(screen.queryByText("Stale Recipe")).toBeNull();
  });
});

describe("opening the first recipe", () => {
  async function openIt(): Promise<void> {
    await saveOnboardingRecipe("user-1", RECIPE);
    mockPageId = mockCookbook.rows[0]?.id ?? "";
    render(<GeneratedRecipePage />);
    await screen.findByText("Saffron Hearth Broth");
  }

  it("shows the full recipe, with its quantities as written", async () => {
    await openIt();
    expect(screen.getByText("saffron")).toBeInTheDocument();
    expect(screen.getByText("1/2 tsp")).toBeInTheDocument();
    expect(screen.getByText("Bloom the saffron.")).toBeInTheDocument();
  });

  it("keeps one copy, and reports no new recipe, when liked there", async () => {
    await openIt();
    fireEvent.click(screen.getByText("Like Recipe"));
    expect(await screen.findByText("Already in your cookbook. Preferences refreshed.")).toBeInTheDocument();
    expect(mockCookbook.rows).toHaveLength(1);
    expect(mockQuest).not.toHaveBeenCalled();
    // The liked row is still the one the profile card shows.
    answersRead = 0;
    render(<FirstRecipeCard />);
    expect(await screen.findByText("Your first recipe")).toBeInTheDocument();
  });
});
