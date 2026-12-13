/**
 * @jest-environment jsdom
 *
 * A burn driven through the real storefront UI, each network answer and the
 * signature held until the test releases it. Pins that each phase is
 * announced in the polite status region as it happens (Preparing → Awaiting
 * signature → Burning on-chain), that a repeatable order sends ONE nonce on
 * both steps, and that a burn whose unlock did not record offers Retry, which
 * resumes THAT order (same nonce, "Reconciling entitlement", no new
 * signature) instead of paying again. Nothing is signed with a wallet other
 * than the linked one, or while Privy's session is locked.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ShopStorefront from "../ShopStorefront";
import {
  EXPLORER,
  WALLET,
  catalogBody,
  jsonResponse,
  privySigner,
  serveFetch,
  walletStatus,
  wireItem,
  type FetchCall,
  type FetchRoute,
} from "./helpers/shopStorefrontHarness";
import type { JSX, ReactNode } from "react";

const mockPrivy = { ready: true, authenticated: true, login: jest.fn<void, []>() };
let mockWallets: Array<ReturnType<typeof privySigner>> = [];

jest.mock("@privy-io/react-auth", () => ({
  PrivyProvider: function MockPrivyProvider({ children }: { children: ReactNode }): JSX.Element {
    return <>{children}</>;
  },
  usePrivy: (): typeof mockPrivy => mockPrivy,
  useWallets: (): { wallets: typeof mockWallets } => ({ wallets: mockWallets }),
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
const PURCHASE = "/api/economy/shop/purchase";
const TX = `0x${"ab".repeat(32)}`;
const ORDER = `0x${"cd".repeat(32)}`;
const SIGNATURE = "0xabcdef";
const FREEZE = wireItem("streak-freeze", "Streak Freeze", "freeze", { isOneTime: false, fulfillable: true });
const SIGN_STEP = {
  mode: "sign",
  orderId: ORDER,
  deadline: "1999999999",
  challenge: {
    domain: { name: "EsmsToken", version: "1", chainId: 84532, verifyingContract: "0x00000000000000000000000000000000000000e5" },
    types: { RedeemAuthorization: [{ name: "from", type: "address" }] },
    primaryType: "RedeemAuthorization",
    message: { from: WALLET },
  },
};

type Replies = Array<PromiseWithResolvers<Response>>;

/** Every purchase POST waits for the test to answer it, in order. Each signed step 2 burns 25 essence. */
function serveShop(replies: Replies): FetchCall[] {
  let burns = 0;
  const status: FetchRoute = () => {
    const essence = 100 - 25 * burns;
    return jsonResponse(walletStatus({ onchain: { spirit: 0, essence, matter: 0, substance: 0 } }));
  };
  const purchase: FetchRoute = (call) => {
    if (call.body?.signature !== undefined) burns += 1;
    const reply = Promise.withResolvers<Response>();
    replies.push(reply);
    return reply.promise;
  };
  return serveFetch({ [CATALOG]: () => jsonResponse(catalogBody(true, [FREEZE])), [STATUS]: status, [PURCHASE]: purchase });
}

function answer(replies: Replies, index: number, body: unknown, status = 200): void {
  const reply = replies[index];
  if (reply === undefined) throw new Error(`purchase request ${index + 1} was never sent`);
  reply.resolve(jsonResponse(body, status));
}

function sent(calls: FetchCall[], url: string): Array<FetchCall["body"]> {
  return calls.filter((call) => call.url === url).map((call) => call.body);
}

async function enabledBurnButton(): Promise<HTMLElement> {
  const article = await screen.findByRole("article", { name: "Streak Freeze" });
  const button = within(article).getByRole("button", { name: "Burn to buy" });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

beforeEach(() => {
  mockPrivy.authenticated = true;
});

it("announces each phase as it happens and sends one nonce on both steps", async () => {
  const replies: Replies = [];
  const signature = Promise.withResolvers<unknown>();
  mockWallets = [privySigner(() => signature.promise)];
  const calls = serveShop(replies);
  render(<ShopStorefront />);
  fireEvent.click(await enabledBurnButton());
  const region = screen.getByRole("status");
  expect(region).toHaveTextContent("Preparing: Streak Freeze…");
  answer(replies, 0, SIGN_STEP);
  await waitFor(() => expect(region).toHaveTextContent("Awaiting signature: Streak Freeze…"));
  signature.resolve(SIGNATURE);
  await waitFor(() => expect(region).toHaveTextContent("Burning on-chain: Streak Freeze…"));
  answer(replies, 1, { ok: true, txHash: TX, orderId: ORDER });
  await waitFor(() => expect(region).toHaveTextContent("Streak Freeze acquired. ESMS burned on-chain."));
  expect(within(region).getByRole("link", { name: /view burn/ })).toHaveAttribute("href", `${EXPLORER}/tx/${TX}`);
  const [first, second] = sent(calls, PURCHASE);
  expect(first).toEqual({ itemId: "streak-freeze", nonce: expect.stringMatching(/^[0-9a-f-]{32,36}$/) });
  expect(second).toEqual({ itemId: "streak-freeze", nonce: first?.nonce, signature: SIGNATURE, deadline: "1999999999" });
  // The wallet strip re-reads spendable ESMS once the attempt settles.
  expect(await screen.findByText("75")).toBeInTheDocument();
});

it("resumes the same order on Retry after an unrecorded unlock, without signing again", async () => {
  const replies: Replies = [];
  const sign = jest.fn<Promise<unknown>, []>(() => Promise.resolve(SIGNATURE));
  mockWallets = [privySigner(sign)];
  const calls = serveShop(replies);
  render(<ShopStorefront />);
  fireEvent.click(await enabledBurnButton());
  answer(replies, 0, SIGN_STEP);
  await waitFor(() => expect(replies).toHaveLength(2));
  answer(replies, 1, { ok: false, entitlementPending: true, retryable: true, code: "entitlement_pending", txHash: TX }, 202);
  const region = screen.getByRole("status");
  const retry = await within(region).findByRole("button", { name: "Retry" });
  expect(region).toHaveTextContent("is confirmed on-chain, but the unlock didn't record");
  await waitFor(() => expect(sent(calls, STATUS)).toHaveLength(2));
  fireEvent.click(retry);
  expect(region).toHaveTextContent("Reconciling entitlement: Streak Freeze…");
  answer(replies, 2, { ok: true, reconciled: true, orderId: ORDER });
  await waitFor(() => expect(region).toHaveTextContent("Streak Freeze unlocked. Your earlier burn was reconciled."));
  const [first, , resumed] = sent(calls, PURCHASE);
  expect(resumed).toEqual({ itemId: "streak-freeze", nonce: first?.nonce });
  expect(typeof first?.nonce).toBe("string");
  expect(sign).toHaveBeenCalledTimes(1);
  // Let the post-attempt balance re-read land inside the test.
  await waitFor(() => expect(sent(calls, STATUS)).toHaveLength(3));
});

it("keeps a resumed order open when its retry is declined, and never claims nothing was spent", async () => {
  const replies: Replies = [];
  const sign = jest
    .fn<Promise<unknown>, []>()
    .mockResolvedValueOnce(SIGNATURE)
    .mockRejectedValueOnce(new Error("User rejected the request."));
  mockWallets = [privySigner(sign)];
  const calls = serveShop(replies);
  render(<ShopStorefront />);
  fireEvent.click(await enabledBurnButton());
  answer(replies, 0, SIGN_STEP);
  await waitFor(() => expect(replies).toHaveLength(2));
  answer(replies, 1, { ok: false, retryable: true, code: "burn_unconfirmed", txHash: TX }, 502);
  const region = screen.getByRole("status");
  fireEvent.click(await within(region).findByRole("button", { name: "Retry" }));
  await waitFor(() => expect(replies).toHaveLength(3));
  // The first burn is still unconfirmed, so the server asks for a signature again; the user declines.
  answer(replies, 2, SIGN_STEP);
  await waitFor(() => expect(region).toHaveTextContent("An earlier burn for this order may still settle"));
  expect(region).not.toHaveTextContent("Nothing was spent");
  expect(within(region).getByRole("button", { name: "Retry" })).toBeInTheDocument();
  const [first, , resumed] = sent(calls, PURCHASE);
  expect(resumed).toEqual({ itemId: "streak-freeze", nonce: first?.nonce });
  expect(sign).toHaveBeenCalledTimes(2);
  // Let the post-attempt balance re-read land inside the test.
  await waitFor(() => expect(sent(calls, STATUS)).toHaveLength(3));
});

it("refuses to sign with a Privy wallet other than the linked one, and spends nothing", async () => {
  const replies: Replies = [];
  const sign = jest.fn<Promise<unknown>, []>(() => Promise.resolve(SIGNATURE));
  mockWallets = [{ ...privySigner(sign), address: "0x9999999999999999999999999999999999999999" }];
  const calls = serveShop(replies);
  render(<ShopStorefront />);
  fireEvent.click(await enabledBurnButton());
  answer(replies, 0, SIGN_STEP);
  const region = screen.getByRole("status");
  await waitFor(() => expect(region).toHaveTextContent("Your Privy wallet doesn't match your linked wallet."));
  expect(sign).not.toHaveBeenCalled();
  expect(sent(calls, PURCHASE)).toHaveLength(1);
  await waitFor(() => expect(sent(calls, STATUS)).toHaveLength(2));
});

it("asks Privy to unlock signing while its session is locked, and spends nothing", async () => {
  const replies: Replies = [];
  const sign = jest.fn<Promise<unknown>, []>(() => Promise.resolve(SIGNATURE));
  mockWallets = [privySigner(sign)];
  mockPrivy.authenticated = false;
  const calls = serveShop(replies);
  render(<ShopStorefront />);
  fireEvent.click(await enabledBurnButton());
  answer(replies, 0, SIGN_STEP);
  const region = screen.getByRole("status");
  await waitFor(() => expect(region).toHaveTextContent("Unlock signing with Privy, then tap Burn again. Nothing was spent."));
  expect(mockPrivy.login).toHaveBeenCalledTimes(1);
  expect(sign).not.toHaveBeenCalled();
  expect(sent(calls, PURCHASE)).toHaveLength(1);
  await waitFor(() => expect(sent(calls, STATUS)).toHaveLength(2));
});
