/** @jest-environment jsdom */

/**
 * The dashboard gate (Restaurant Creator) shows the price the server quotes
 * for this user, which is the price a purchase charges, never a price written
 * into the page. It sends that price back with the purchase, so a price that
 * rose in the meantime is re-quoted, not charged.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { TokenGate } from "../TokenGate";

interface Reply {
  status: number;
  body: unknown;
}

interface Sent {
  method: string;
  body: unknown;
}

const SLUG = "unlock-restaurant-creator";
const QUOTE = { spirit: 0, essence: 11.54, matter: 11.54, substance: 0 };
const RISEN = { spirit: 0, essence: 11.6, matter: 11.6, substance: 0 };
const originalFetch = globalThis.fetch;

function gate(hasAccess: boolean): Reply {
  return {
    status: 200,
    body: {
      success: true,
      hasAccess,
      item: { slug: SLUG, isOneTime: true, cost: { spirit: 0, essence: 10, matter: 10, substance: 0 }, liveCost: QUOTE },
    },
  };
}

function refusal(reason: string, extra: Record<string, unknown> = {}): Reply {
  return { status: 409, body: { success: false, reason, message: `refused: ${reason}`, ...extra } };
}

const BOUGHT: Reply = { status: 200, body: { success: true } };

/** Answer the access check with `check` and each purchase with the next of `purchases`; record what was sent. */
function serve(check: Reply, purchases: Reply[] = []): Sent[] {
  const queue = [...purchases];
  const sent: Sent[] = [];
  globalThis.fetch = (_input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? "GET";
    const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    sent.push({ method, body });
    const reply = method === "POST" ? queue.shift() : check;
    if (!reply) return Promise.reject(new Error(`unexpected ${method}`));
    return Promise.resolve(
      new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json" } }),
    );
  };
  return sent;
}

function purchasesSent(sent: Sent[]): unknown[] {
  return sent.filter((entry) => entry.method === "POST").map((entry) => entry.body);
}

function renderGate(): void {
  render(
    <TokenGate shopItemSlug={SLUG} featureName="Restaurant Creator">
      <p>restaurant builder</p>
    </TokenGate>,
  );
}

async function unlockButton(): Promise<HTMLElement> {
  return screen.findByRole("button", { name: /unlock with tokens/i });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("TokenGate price", () => {
  it("shows the price the server quotes for this user, not a price written into the page", async () => {
    serve(gate(false));
    renderGate();
    await unlockButton();
    expect(screen.getAllByText("11.54")).toHaveLength(2);
    expect(screen.queryByText("10")).toBeNull();
    expect(screen.queryByText("restaurant builder")).toBeNull();
  });

  it("sends the shown price back with the purchase, and opens when it succeeds", async () => {
    const sent = serve(gate(false), [BOUGHT]);
    renderGate();
    fireEvent.click(await unlockButton());
    expect(await screen.findByText("restaurant builder")).toBeInTheDocument();
    expect(purchasesSent(sent)).toEqual([{ shopItemSlug: SLUG, maxCost: QUOTE }]);
  });

  it("shows the new price instead of charging a price that rose, then buys at the new price", async () => {
    const sent = serve(gate(false), [refusal("price_changed", { liveCost: RISEN }), BOUGHT]);
    renderGate();
    fireEvent.click(await unlockButton());
    expect(await screen.findByText("refused: price_changed")).toBeInTheDocument();
    expect(screen.getAllByText("11.60")).toHaveLength(2);
    expect(screen.queryByText("restaurant builder")).toBeNull();

    fireEvent.click(await unlockButton());
    expect(await screen.findByText("restaurant builder")).toBeInTheDocument();
    expect(purchasesSent(sent)).toEqual([
      { shopItemSlug: SLUG, maxCost: QUOTE },
      { shopItemSlug: SLUG, maxCost: RISEN },
    ]);
  });

  it("without a quote shows no price, and asks the server to quote before it charges", async () => {
    const sent = serve({ status: 500, body: { success: false } }, [refusal("price_changed", { liveCost: QUOTE })]);
    renderGate();
    fireEvent.click(await unlockButton());
    expect(await screen.findByText("refused: price_changed")).toBeInTheDocument();
    expect(screen.getAllByText("11.54")).toHaveLength(2);
    expect(purchasesSent(sent)).toEqual([
      { shopItemSlug: SLUG, maxCost: { spirit: 0, essence: 0, matter: 0, substance: 0 } },
    ]);
  });
});

describe("TokenGate access", () => {
  it("opens straight away for a buyer who already has access, without buying", async () => {
    const sent = serve(gate(true));
    renderGate();
    expect(await screen.findByText("restaurant builder")).toBeInTheDocument();
    expect(purchasesSent(sent)).toEqual([]);
  });

  it("opens for a buyer the server says already owns it", async () => {
    serve(gate(false), [refusal("already_owned")]);
    renderGate();
    fireEvent.click(await unlockButton());
    expect(await screen.findByText("restaurant builder")).toBeInTheDocument();
  });

  it("stays locked and says why when the purchase is refused for another reason", async () => {
    serve(gate(false), [{ status: 402, body: { success: false, reason: "insufficient_funds", message: "Insufficient tokens" } }]);
    renderGate();
    fireEvent.click(await unlockButton());
    expect(await screen.findByText("Insufficient tokens")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("restaurant builder")).toBeNull());
  });
});
