/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import VesselClient from "../VesselClient";

let mockSessionState: {
  status: "authenticated" | "unauthenticated" | "loading";
  data: { user: { id: string; email: string } } | null;
} = {
  status: "authenticated",
  data: { user: { id: "user-123", email: "ada@alchm.kitchen" } },
};

jest.mock("next-auth/react", () => ({
  useSession: () => mockSessionState,
}));

jest.mock("next/dynamic", () => () => {
  const MockModal = ({
    onClose,
    onConnected,
  }: {
    onClose: () => void;
    onConnected: (addr: string) => void;
  }) => (
    <div data-testid="vessel-wallet-modal">
      <button type="button" onClick={() => onConnected("0xabc0000000000000000000000000000000000999")}>
        Finish Link
      </button>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
  MockModal.displayName = "MockVesselWalletConnectModal";
  return MockModal;
});

jest.mock("@/components/economy/TokenBalanceBar", () => ({
  TokenBalanceBar: () => <div data-testid="token-balance-bar" />,
}));

jest.mock("@/components/economy/AlchmVesselKitchen", () => ({
  AlchmVesselKitchen: () => <div data-testid="alchm-vessel-kitchen" />,
}));

jest.mock("@/components/account/OnchainEsmsPanel", () => ({
  OnchainEsmsPanel: () => <div data-testid="onchain-esms-panel" />,
}));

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

describe("VesselClient", () => {
  beforeEach(() => {
    mockSessionState = {
      status: "authenticated",
      data: { user: { id: "user-123", email: "ada@alchm.kitchen" } },
    };
    installFetchMock();
  });

  it("renders TokenBalanceBar, AlchmVesselKitchen, OnchainEsmsPanel, and Connect Wallet when unlinked", async () => {
    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        connected: false,
        privyDid: null,
        walletAddress: null,
        hasPendingClaim: false,
      }),
    });

    render(<VesselClient />);

    expect(screen.getByTestId("token-balance-bar")).toBeInTheDocument();
    expect(screen.getByTestId("alchm-vessel-kitchen")).toBeInTheDocument();
    expect(screen.getByTestId("onchain-esms-panel")).toBeInTheDocument();

    const connectBtn = await screen.findByRole("button", { name: /connect wallet/i });
    fireEvent.click(connectBtn);

    expect(screen.getByTestId("vessel-wallet-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /finish link/i }));

    await waitFor(() => {
      expect(screen.getByText("0xabc0…0999")).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: /manage wallet/i })).toHaveAttribute("href", "/account");
  });

  it("renders signed-out overview and makes zero /api/account/privy fetch calls when unauthenticated", () => {
    mockSessionState = { status: "unauthenticated", data: null };
    const fetchMock = installFetchMock();

    render(<VesselClient />);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId("token-balance-bar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("onchain-esms-panel")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in to open your vessel/i })).toHaveAttribute(
      "href",
      "/login?callbackUrl=/vessel",
    );
  });
});
