/**
 * The menu dialog says so when no menu could be read, instead of reporting a
 * success, and why when a submission is refused. It saves a menu it read that
 * is not stored, by POST, only for a signed-in viewer.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { AlchemizeMenuModal } from "../AlchemizeMenuModal";

const mockToast = jest.fn();
jest.mock("@/components/ToastProvider", () => ({ useToast: () => ({ showToast: mockToast }) }));
jest.mock("../RateDishModal", () => ({ RateDishModal: () => null }));
const mockSession = { status: "unauthenticated" };
jest.mock("next-auth/react", () => ({ useSession: () => ({ status: mockSession.status, data: null }) }));

beforeEach(() => {
  mockSession.status = "unauthenticated";
});

function menu(sourceType: string): Record<string, unknown> {
  return {
    restaurantId: "r1",
    restaurantName: "Bistro",
    sourceType,
    elementalSignature: { Fire: 25, Water: 25, Earth: 25, Air: 25, dominant: "Fire" },
    topIngredients: [],
    dishes: [],
    summary: { archetype: "Hearth", dishCount: 0, topTechnique: "Charred" },
    extractionFailed: true,
  };
}

function respond(body: unknown, status = 200): { ok: boolean; status: number; json: () => Promise<unknown> } {
  return { ok: status < 300, status, json: async () => body };
}

/** Opens the dialog's form for a restaurant with this stored address. */
async function openForm(websiteUrl?: string): Promise<void> {
  const restaurant = { id: "r1", name: "Bistro", ...(websiteUrl ? { websiteUrl } : {}) };
  render(<AlchemizeMenuModal restaurant={restaurant} onClose={() => undefined} />);
  await screen.findByRole("status");
  fireEvent.click(screen.getByRole("button", { name: /Ingest/ }));
}

/**
 * Opens the dialog, then submits a pasted menu that the server answers with
 * `submission`. Returns the fetch mock.
 */
async function submitMenu(submission: ReturnType<typeof respond>, websiteUrl?: string): Promise<jest.Mock> {
  const fetchMock = installFetchMock(
    jest
      .fn()
      .mockResolvedValueOnce(respond({ success: true, menu: menu("curated") }))
      .mockResolvedValueOnce(submission),
  );
  await openForm(websiteUrl);
  fireEvent.change(screen.getByLabelText(/Paste Raw Menu Text/), { target: { value: "Soup $6" } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Alchemize & Ingest/ }));
  });
  return fetchMock;
}

describe("AlchemizeMenuModal when a submission is refused", () => {
  beforeEach(() => mockToast.mockClear());

  it.each([
    [401, { success: false, error: "Sign in required" }, "Sign in to add or refresh a menu."],
    [403, { success: false, error: "This menu is curated. Only an admin can replace it." }, undefined],
    [503, { success: false, error: "Could not check whether this menu is curated." }, undefined],
    [403, { success: false }, "Failed to alchemize menu."],
    [403, null, "Failed to alchemize menu."],
    [500, { success: false, error: "Failed to alchemize restaurant menu" }, "Failed to alchemize menu."],
  ])("says why after a %s", async (status, body, ownMessage) => {
    await submitMenu(respond(body, status));

    expect(mockToast).toHaveBeenCalledTimes(1);
    // Without a message of its own, the dialog repeats the server's.
    expect(mockToast).toHaveBeenCalledWith(ownMessage ?? body?.error, "error");
    expect(screen.getByLabelText(/Paste Raw Menu Text/)).toBeTruthy();
  });

  it("copes with a refusal that is not JSON", async () => {
    await submitMenu({
      ok: false,
      status: 403,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    expect(mockToast).toHaveBeenCalledWith("Failed to alchemize menu.", "error");
  });
});

describe("AlchemizeMenuModal with a stored address", () => {
  beforeEach(() => mockToast.mockClear());

  it("still submits a pasted menu when the stored address is a path, and says why it was refused", async () => {
    const refusal = "This menu is curated. Only an admin can replace it.";
    const fetchMock = await submitMenu(
      respond({ success: false, error: refusal }, 403),
      "/restaurants/partner_alchm_trattoria/menu",
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/restaurants/alchemize-menu",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ restaurantId: "r1", restaurantName: "Bistro", menuText: "Soup $6", refresh: true }),
      }),
    );
    expect(mockToast).toHaveBeenCalledWith(refusal, "error");
  });

  it.each([
    ["https://bistro.example.com/menu", "https://bistro.example.com/menu"],
    ["http://bistro.example.com/menu", "http://bistro.example.com/menu"],
    ["HTTPS://Bistro.example.com/menu", "HTTPS://Bistro.example.com/menu"],
    ["/restaurants/partner_alchm_trattoria/menu", ""],
    ["//bistro.example.com/menu", ""],
    ["bistro.example.com/menu", ""],
    ["ftp://bistro.example.com/menu", ""],
    ["https://", ""],
  ])("starts the address field for %s with \"%s\"", async (websiteUrl, expected) => {
    installFetchMock(jest.fn().mockResolvedValue(respond({ success: true, menu: menu("curated") })));
    await openForm(websiteUrl);

    const field = screen.getByLabelText(/Restaurant Website/);
    expect(field).toHaveValue(expected);
    expect(field).toBeValid();
  });
});

describe("AlchemizeMenuModal without a readable menu", () => {
  it("labels a sample, and keeps the form when a refresh cannot be read", async () => {
    installFetchMock(
      jest
        .fn()
        .mockResolvedValueOnce(respond({ success: true, menu: menu("culinary_alchemy_engine") }))
        .mockResolvedValueOnce(respond({ success: true, menu: menu("html_semantic") })),
    );
    render(<AlchemizeMenuModal restaurant={{ id: "r1", name: "Bistro" }} onClose={() => undefined} />);

    const notice = await screen.findByRole("status");
    expect(notice.textContent).toBe("No menu could be read. These are sample dishes, and nothing was saved.");

    fireEvent.click(screen.getByRole("button", { name: /Ingest/ }));
    fireEvent.change(screen.getByLabelText(/Restaurant Website/), {
      target: { value: "https://bistro.example.com/menu" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Alchemize & Ingest/ }));
    });

    expect(mockToast).toHaveBeenLastCalledWith(
      "No menu could be read. This is the saved menu, unchanged.",
      "error",
    );
    expect(screen.getByLabelText(/Restaurant Website/)).toBeTruthy();
  });
});

const SITE = "https://bistro.example.com/menu";

/** A menu whose dishes were read. */
function readMenu(): Record<string, unknown> {
  const dish = {
    id: "d1",
    name: "Page Dish",
    category: "Mains",
    description: "Fresh",
    ingredients: [],
    elementalProfile: { Fire: 25, Water: 25, Earth: 25, Air: 25 },
    dominantElement: "Earth",
    techniques: [],
    textures: [],
    dietaryTags: [],
  };
  return { ...menu("html_semantic"), dishes: [dish], extractionFailed: false };
}

const UNSTORED = { success: true, menu: readMenu(), stored: false };

/** Opens the dialog on this view; any later request gets `saved`. */
function openView(
  answer: unknown,
  { websiteUrl = SITE, saved = Promise.resolve(respond({ success: true, menu: readMenu() })) } = {},
): { fetchMock: jest.Mock; renderAgain: () => void } {
  const fetchMock = installFetchMock(
    jest
      .fn()
      .mockResolvedValueOnce(respond(answer))
      .mockImplementation(() => saved),
  );
  const dialog = (
    <AlchemizeMenuModal restaurant={{ id: "r1", name: "Bistro", websiteUrl }} onClose={() => undefined} />
  );
  const { rerender } = render(dialog);
  return { fetchMock, renderAgain: () => rerender(React.cloneElement(dialog)) };
}

/** Lets effects and settled requests run. */
async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Waits for the view's answer to be on screen, and for what follows it. */
async function viewShown(): Promise<void> {
  await screen.findByText("Hearth");
  await settle();
}

function expectOneSave(fetchMock: jest.Mock): void {
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock).toHaveBeenLastCalledWith("/api/restaurants/alchemize-menu", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ restaurantId: "r1", restaurantName: "Bistro", url: SITE }),
  });
}

describe("AlchemizeMenuModal saving a menu that is not stored", () => {
  beforeEach(() => {
    mockToast.mockClear();
    mockSession.status = "authenticated";
  });

  it("saves it with one POST, without refresh, for a signed-in viewer", async () => {
    const { fetchMock, renderAgain } = openView(UNSTORED);
    await viewShown();
    renderAgain();
    await settle();

    expectOneSave(fetchMock);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `/api/restaurants/alchemize-menu?restaurantId=r1&url=${encodeURIComponent(SITE)}`,
    );
  });

  it.each([
    ["the menu is stored", "authenticated", { ...UNSTORED, stored: true }],
    ["the answer does not say whether it is stored", "authenticated", { success: true, menu: readMenu() }],
    [
      "no dishes could be read",
      "authenticated",
      { success: true, menu: menu("culinary_alchemy_engine"), stored: false },
    ],
    ["the viewer is signed out", "unauthenticated", UNSTORED],
    ["the viewer is signed out and the menu is stored", "unauthenticated", { ...UNSTORED, stored: true }],
    ["the session is still loading", "loading", UNSTORED],
  ])("sends no POST when %s", async (_label, status, answer) => {
    mockSession.status = status;
    const { fetchMock } = openView(answer);
    await viewShown();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([[""], ["/restaurants/r1/menu"], ["ftp://bistro.example.com/menu"]])(
    "sends no POST when the restaurant's address is \"%s\"",
    async (websiteUrl) => {
      const { fetchMock } = openView(UNSTORED, { websiteUrl });
      await viewShown();

      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("saves once the session turns out to be signed in, and only once", async () => {
    mockSession.status = "loading";
    const { fetchMock, renderAgain } = openView(UNSTORED);
    await viewShown();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    for (const status of ["authenticated", "loading", "authenticated"]) {
      mockSession.status = status;
      renderAgain();
      await settle();
    }

    expectOneSave(fetchMock);
  });

  it.each([
    ["refused", () => Promise.resolve(respond({ success: false, error: "This menu is curated." }, 403))],
    ["answered with an error", () => Promise.resolve(respond({ success: false }, 500))],
    ["never answered", () => Promise.reject(new Error("offline"))],
    ["answered with a sample", () => Promise.resolve(respond({ success: true, menu: menu("culinary_alchemy_engine") }))],
  ])("keeps showing the menu, without a message, when the save is %s", async (_label, save) => {
    const saved = save();
    saved.catch(() => undefined);
    const { fetchMock } = openView(UNSTORED, { saved });
    await viewShown();

    expectOneSave(fetchMock);
    expect(screen.getByText("Page Dish")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(mockToast).not.toHaveBeenCalled();
  });
});
