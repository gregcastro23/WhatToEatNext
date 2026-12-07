/**
 * The menu dialog says so when no menu could be read, instead of reporting a
 * success.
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

function respond(body: unknown): { ok: boolean; status: number; json: () => Promise<unknown> } {
  return { ok: true, status: 200, json: async () => body };
}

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
