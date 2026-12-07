/**
 * The menu dialog says so when no menu could be read, instead of reporting a
 * success, and why when a submission is refused.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { AlchemizeMenuModal } from "../AlchemizeMenuModal";

const mockToast = jest.fn();
jest.mock("@/components/ToastProvider", () => ({ useToast: () => ({ showToast: mockToast }) }));
jest.mock("../RateDishModal", () => ({ RateDishModal: () => null }));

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
