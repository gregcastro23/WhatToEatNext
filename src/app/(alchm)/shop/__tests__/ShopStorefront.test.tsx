/**
 * @jest-environment jsdom
 *
 * The /shop storefront in a DOM, with Privy, the price ticker and next/link
 * stubbed and the network routed by URL (helpers/shopStorefrontHarness.ts).
 * Pins what a visitor sees: the public catalog signed out (a real login link,
 * no wallet reads), a failed load with Retry, the category pills with live
 * counts, the polite status region, and an unreadable on-chain balance shown
 * as unknown, never as zero or "not enough".
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { _logger } from "@/lib/logger";
import ShopStorefront from "../ShopStorefront";
import {
  NO_COST,
  catalogBody,
  jsonResponse,
  serveFetch,
  walletStatus,
  wireItem,
  type WireItem,
} from "./helpers/shopStorefrontHarness";
import type { JSX, ReactNode } from "react";

const mockPrivy = { ready: true, authenticated: false, login: (): void => undefined };

jest.mock("@privy-io/react-auth", () => ({
  PrivyProvider: function MockPrivyProvider({ children }: { children: ReactNode }): JSX.Element {
    return <>{children}</>;
  },
  usePrivy: (): typeof mockPrivy => mockPrivy,
  useWallets: (): { wallets: never[] } => ({ wallets: [] }),
}));
jest.mock("@/components/economy/LivePriceTicker", () => ({
  __esModule: true,
  default: function MockLivePriceTicker(): JSX.Element {
    return <div data-testid="live-price-ticker" />;
  },
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: function MockLink({ href, children }: { href: string; children?: ReactNode }): JSX.Element {
    return <a href={href}>{children}</a>;
  },
}));

const CATALOG = "/api/economy/shop?category=all";
const STATUS = "/api/economy/claim-onchain";
const LOGIN = "/login?callbackUrl=/shop";
const ITEMS: WireItem[] = [
  wireItem("unlock-restaurant-creator", "Restaurant Creator Access", "feature", { fulfillable: true }),
  wireItem("theme-celestial", "Celestial Theme", "theme"),
  wireItem("streak-freeze", "Streak Freeze", "freeze", { isOneTime: false, baseCost: NO_COST, liveCost: NO_COST }),
];

async function renderShop(): Promise<void> {
  render(<ShopStorefront />);
  await screen.findByRole("heading", { name: "Restaurant Creator Access" });
}

function card(title: string): HTMLElement {
  return screen.getByRole("article", { name: title });
}

function servePublicCatalog(): ReturnType<typeof serveFetch> {
  return serveFetch({ [CATALOG]: () => jsonResponse(catalogBody(false, ITEMS)) });
}

describe("signed out", () => {
  it("shows the catalog with a real sign-in link, and reads no wallet data", async () => {
    const calls = servePublicCatalog();
    await renderShop();
    const signIn = screen.getByRole("link", { name: "Sign in to buy" });
    expect(signIn).toHaveAttribute("href", LOGIN);
    expect(within(signIn).queryByRole("button")).toBeNull();
    expect(signIn.closest("button")).toBeNull();
    const loginLinks = screen.getAllByRole("link").filter((link) => link.getAttribute("href")?.startsWith("/login"));
    expect(loginLinks.map((link) => link.getAttribute("href"))).toEqual([LOGIN, LOGIN]);
    expect(calls.map((call) => call.url)).toEqual([CATALOG]);
  });

  it("says why each Burn is off: sign in, coming soon, or not priced yet", async () => {
    servePublicCatalog();
    await renderShop();
    const burn = within(card("Restaurant Creator Access")).getByRole("button", { name: "Burn to buy" });
    expect(burn).toBeDisabled();
    expect(burn).toHaveAccessibleDescription(/Sign in to buy with your claimed ESMS/);
    const theme = card("Celestial Theme");
    expect(within(theme).getByText("Coming soon")).toBeInTheDocument();
    expect(within(theme).queryByRole("button")).toBeNull();
    expect(within(card("Streak Freeze")).getByText("Pricing TBA")).toBeInTheDocument();
  });

  it("points recipe minting at the recipe pages instead of selling it", async () => {
    servePublicCatalog();
    await renderShop();
    const mint = card("Recipe NFT minting");
    expect(within(mint).getByRole("link", { name: /Build a recipe to mint/ })).toHaveAttribute("href", "/recipe-builder");
    expect(within(mint).queryByRole("button")).toBeNull();
  });

  it("keeps a polite live region mounted, empty until a purchase starts", async () => {
    servePublicCatalog();
    await renderShop();
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toBeEmptyDOMElement();
  });
});

describe("browsing", () => {
  it("narrows the grid by category, each pill counting what it would show", async () => {
    servePublicCatalog();
    await renderShop();
    expect(screen.getByRole("button", { name: "All, 3 items" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Consumables, 1 item" })).toBeInTheDocument();
    const themes = screen.getByRole("button", { name: "Themes, 1 item" });
    fireEvent.click(themes);
    expect(themes).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("article").map((article) => article.getAttribute("aria-labelledby"))).toEqual([
      "shop-item-theme-celestial",
    ]);
    expect(screen.getByRole("button", { name: "Available, 0 items" })).toBeInTheDocument();
  });

  it("gives the stalls an h2, so heading navigation reaches the catalog", async () => {
    servePublicCatalog();
    await renderShop();
    const stalls = screen.getByRole("heading", { level: 2, name: "Stalls" });
    const stallHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(stallHeadings.length).toBeGreaterThan(0);
    const follows = (h: HTMLElement): boolean => (stalls.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(stallHeadings.every(follows)).toBe(true);
  });

  it("reports a failed load with Retry instead of an empty market, then recovers", async () => {
    const logError = jest.spyOn(_logger, "error").mockImplementation((): void => undefined);
    let attempt = 0;
    serveFetch({
      [CATALOG]: (): Response => {
        attempt += 1;
        return attempt === 1 ? jsonResponse({ success: false }, 503) : jsonResponse(catalogBody(false, ITEMS));
      },
    });
    render(<ShopStorefront />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The Bazaar couldn't load its stalls (HTTP 503).");
    expect(logError).toHaveBeenCalledWith("[shop] catalog load failed:", expect.any(Error));
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("heading", { name: "Restaurant Creator Access" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("signed in", () => {
  it("shows an unreadable on-chain balance as unknown, never as zero or short", async () => {
    const calls = serveFetch({
      [CATALOG]: () => jsonResponse(catalogBody(true, ITEMS)),
      [STATUS]: () => jsonResponse(walletStatus({ onchain: null })),
    });
    await renderShop();
    expect(await screen.findByText("On-chain balance unavailable right now.")).toBeInTheDocument();
    const burn = within(card("Restaurant Creator Access")).getByRole("button", { name: "Burn to buy" });
    expect(burn).toBeDisabled();
    expect(burn).toHaveAccessibleDescription(/on-chain balance couldn't be read right now/);
    expect(screen.queryByText(/Not enough claimed ESMS/)).toBeNull();
    expect(calls.map((call) => call.url)).toEqual([CATALOG, STATUS]);
  });
});
