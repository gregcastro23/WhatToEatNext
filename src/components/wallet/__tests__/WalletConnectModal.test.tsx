/**
 * @jest-environment jsdom
 */

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { WALLET_STATUS_EVENT } from "@/lib/privy/walletEvents";
import WalletConnectModal from "../WalletConnectModal";

const mockLogin = jest.fn();
const mockGetAccessToken = jest.fn();

let mockPrivyState = {
  ready: true,
  authenticated: false,
  login: mockLogin,
  getAccessToken: mockGetAccessToken,
};
let mockWallets: Array<{ address: string; walletClientType: string }> = [];

jest.mock("@privy-io/react-auth", () => ({
  PrivyProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  usePrivy: () => mockPrivyState,
  useWallets: () => ({ wallets: mockWallets }),
}));

const WALLET = "0x1234567890abcdef1234567890abcdef12345678";

type MockFetchFn = jest.Mock<
  Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>,
  [RequestInfo | URL, RequestInit?]
>;

function installFetchMock(): MockFetchFn {
  const fetchMock: MockFetchFn = jest.fn();
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    writable: true,
    value: fetchMock,
  });
  return fetchMock;
}

describe("WalletConnectModal", () => {
  beforeEach(() => {
    jest.useRealTimers();
    mockLogin.mockReset();
    mockGetAccessToken.mockReset();
    mockGetAccessToken.mockResolvedValue("privy-jwt-token");
    mockPrivyState = {
      ready: true,
      authenticated: false,
      login: mockLogin,
      getAccessToken: mockGetAccessToken,
    };
    mockWallets = [];
    installFetchMock();
  });

  it("auto-invokes Privy login() once when ready and unauthenticated", () => {
    const onClose = jest.fn();
    const onConnected = jest.fn();

    render(<WalletConnectModal onClose={onClose} onConnected={onConnected} />);

    expect(mockLogin).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog", { name: /connect wallet/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open wallet prompt/i })).toBeInTheDocument();
  });

  it("links via POST /api/account/privy, emits WALLET_STATUS_EVENT, and calls onConnected with non-null walletAddress", async () => {
    mockPrivyState.authenticated = true;
    mockWallets = [{ address: WALLET, walletClientType: "privy" }];

    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        privyDid: "did:privy:••••1234",
        walletAddress: WALLET,
      }),
    });

    const eventListener = jest.fn();
    window.addEventListener(WALLET_STATUS_EVENT, eventListener);

    const onClose = jest.fn();
    const onConnected = jest.fn();

    render(<WalletConnectModal onClose={onClose} onConnected={onConnected} />);

    await waitFor(() => {
      expect(onConnected).toHaveBeenCalledWith(WALLET);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/account/privy",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      }),
    );
    expect(eventListener).toHaveBeenCalledTimes(1);
    window.removeEventListener(WALLET_STATUS_EVENT, eventListener);
  });

  it("waits for non-null walletAddress before calling onConnected when wallet is initially provisioning", async () => {
    jest.useFakeTimers();
    mockPrivyState.authenticated = true;
    mockWallets = [{ address: WALLET, walletClientType: "privy" }];

    const fetchMock = installFetchMock();
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          privyDid: "did:privy:••••1234",
          walletAddress: null,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          privyDid: "did:privy:••••1234",
          walletAddress: WALLET,
        }),
      });

    const onConnected = jest.fn();
    render(<WalletConnectModal onClose={jest.fn()} onConnected={onConnected} />);

    // Flush the initial hydrated effect + getAccessToken() + fetch() microtasks under fake timers.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onConnected).not.toHaveBeenCalled();
    expect(screen.getByText(/provisioning your base wallet/i)).toBeInTheDocument();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1300);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onConnected).toHaveBeenCalledWith(WALLET);
  });

  it("handles 409 DID conflicts in-place without calling onConnected", async () => {
    mockPrivyState.authenticated = true;
    mockWallets = [{ address: WALLET, walletClientType: "privy" }];

    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        success: false,
        error: "This Privy identity is already linked to a different account.",
      }),
    });

    const onConnected = jest.fn();
    render(<WalletConnectModal onClose={jest.fn()} onConnected={onConnected} />);

    const alert = await screen.findByRole("alertdialog", { name: /attunement conflict/i });
    expect(alert).toBeInTheDocument();
    expect(
      screen.getByText(/already linked to a different account/i),
    ).toBeInTheDocument();
    expect(onConnected).not.toHaveBeenCalled();
  });

  it("closes on Escape and Cancel", () => {
    const onClose = jest.fn();
    render(<WalletConnectModal onClose={onClose} onConnected={jest.fn()} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
