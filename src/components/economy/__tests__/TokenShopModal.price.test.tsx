/** @jest-environment jsdom */

/**
 * The token-shop modal buys at the price it shows. It sends that price back
 * with the purchase, so a price that rose since the catalog loaded is
 * refused and re-quoted, not charged, and the buyer is told why.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import TokenShopModal from "../TokenShopModal";

interface Reply {
  status: number;
  body: unknown;
}

interface Sent {
  url: string;
  method: string;
  body: unknown;
}

const SLUG = "unlock-restaurant-creator";
const QUOTE = { spirit: 0, essence: 11.54, matter: 11.54, substance: 0 };
const RISEN = { spirit: 0, essence: 11.6, matter: 11.6, substance: 0 };
const originalFetch = globalThis.fetch;

function catalog(liveCost: typeof QUOTE): Reply {
  return {
    status: 200,
    body: {
      success: true,
      authenticated: true,
      balances: { spirit: 50, essence: 50, matter: 50, substance: 50 },
      pricing: { multiplier: 1.15, aNumber: 6.2, dominantElement: "Fire", timestamp: "2026-12-14T12:00:00.000Z" },
      items: [
        {
          id: "item-1", slug: SLUG, title: "Restaurant Creator", description: null, category: "feature",
          isOneTime: true, baseCost: { spirit: 0, essence: 10, matter: 10, substance: 0 }, liveCost,
          canAfford: true, owned: false, fulfillable: true,
        },
      ],
    },
  };
}

/** Answer catalog reads in turn from `catalogs` and each purchase from `purchases`. */
function serve(catalogs: Reply[], purchases: Reply[]): Sent[] {
  const sent: Sent[] = [];
  let read = 0;
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    sent.push({ url, method, body });
    const reply = method === "POST" ? purchases.shift() : catalogs[Math.min(read++, catalogs.length - 1)];
    if (!reply) return Promise.reject(new Error(`unexpected ${method} ${url}`));
    return Promise.resolve(
      new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json" } }),
    );
  };
  return sent;
}

async function openShop(): Promise<void> {
  render(<TokenShopModal />);
  act(() => {
    window.dispatchEvent(new Event("open-token-shop"));
  });
  await screen.findByText("Restaurant Creator");
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("TokenShopModal price", () => {
  it("sends the price it shows with the purchase", async () => {
    const sent = serve([catalog(QUOTE)], [{ status: 200, body: { success: true } }]);
    await openShop();
    expect(screen.getAllByText("11.54")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Purchase" }));
    await screen.findByRole("button", { name: "Purchase" });
    expect(sent.filter((entry) => entry.method === "POST").map((entry) => entry.body)).toEqual([
      { shopItemSlug: SLUG, maxCost: QUOTE },
    ]);
  });

  it("shows the new price and says why, instead of charging a price that rose", async () => {
    const refusal = {
      success: false,
      reason: "price_changed",
      message: "The price changed since it was shown. Check the new price and try again.",
      liveCost: RISEN,
    };
    serve([catalog(QUOTE), catalog(RISEN)], [{ status: 409, body: refusal }]);
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Purchase" }));
    expect(await screen.findByText(refusal.message)).toBeInTheDocument();
    expect(await screen.findAllByText("11.60")).toHaveLength(2);
    expect(screen.queryByText("11.54")).toBeNull();
  });
});
