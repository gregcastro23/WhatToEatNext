/**
 * @jest-environment jsdom
 */

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WALLET_STATUS_EVENT } from "@/lib/privy/walletEvents";
import { WalletUtilityStrip } from "../WalletUtilityStrip";

const mockPush = jest.fn();
let mockPathname = "/";
let mockSessionState: {
  status: "authenticated" | "unauthenticated" | "loading";
  data: { user: { id: string; email: string } } | null;
} = {
  status: "authenticated",
  data: { user: { id: "user-123", email: "ada@alchm.kitchen" } },
};

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("next-auth/react", () => ({
  useSession: () => mockSessionState,
}));

jest.mock("next/dynamic", () => () => {
  const MockModal = ({
    onClose,
    onConnected,
    hasPendingClaim,
  }: {
    onClose: () => void;
    onConnected: (addr: string) => void;
    hasPendingClaim?: boolean;
  }) => (
    <div data-testid="mock-wallet-modal" data-pending={String(Boolean(hasPendingClaim))}>
      <button type="button" onClick={() => onConnected("0xabc0000000000000000000000000000000000123")}>
        Complete Connect
      </button>
      <button type="button" onClick={onClose}>
        Close Modal
      </button>
    </div>
  );
  MockModal.displayName = "MockWalletConnectModal";
  return MockModal;
});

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

describe("WalletUtilityStrip", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockPathname = "/";
    mockSessionState = {
      status: "authenticated",
      data: { user: { id: "user-123", email: "ada@alchm.kitchen" } },
    };
    sessionStorage.clear();
    installFetchMock();
  });

  it("renders nothing and makes zero fetch calls when unauthenticated", () => {
    mockSessionState = { status: "unauthenticated", data: null };
    const fetchMock = installFetchMock();

    const { container } = render(<WalletUtilityStrip />);
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("renders nothing when wallet is already linked", async () => {
    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        connected: true,
        privyDid: "did:privy:••••1234",
        walletAddress: "0x1111111111111111111111111111111111111111",
        hasPendingClaim: false,
      }),
    });

    const { container } = render(<WalletUtilityStrip />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(container).toBeEmptyDOMElement();
  });

  it("renders default prompt when unlinked and persists dismiss in sessionStorage", async () => {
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

    render(<WalletUtilityStrip />);

    const region = await screen.findByRole("region", { name: /wallet connection prompt/i });
    expect(region).toHaveTextContent(/claim ESMS on-chain and open your Vessel/i);

    fireEvent.click(screen.getByRole("button", { name: /dismiss wallet prompt/i }));
    expect(screen.queryByRole("region", { name: /wallet connection prompt/i })).not.toBeInTheDocument();
  });

  it("shows escalated pending-claim prompt even if default prompt was dismissed", async () => {
    sessionStorage.setItem("alchm:wallet-strip:dismissed:user-123:default", "1");
    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        connected: false,
        privyDid: null,
        walletAddress: null,
        hasPendingClaim: true,
      }),
    });

    render(<WalletUtilityStrip />);

    const region = await screen.findByRole("region", { name: /wallet connection prompt/i });
    expect(region).toHaveTextContent(/pending ESMS claim waiting/i);
  });

  it("opens lazy modal on Connect Wallet and redirects to /vessel when connected", async () => {
    const fetchMock = installFetchMock();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        connected: false,
        privyDid: null,
        walletAddress: null,
        hasPendingClaim: true,
      }),
    });

    render(<WalletUtilityStrip />);

    await screen.findByRole("region", { name: /wallet connection prompt/i });
    expect(screen.queryByTestId("mock-wallet-modal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /connect wallet/i }));
    const modal = screen.getByTestId("mock-wallet-modal");
    expect(modal).toHaveAttribute("data-pending", "true");

    fireEvent.click(screen.getByRole("button", { name: /complete connect/i }));
    expect(mockPush).toHaveBeenCalledWith("/vessel");
    expect(screen.queryByRole("region", { name: /wallet connection prompt/i })).not.toBeInTheDocument();
  });

  it("re-fetches when WALLET_STATUS_EVENT is dispatched", async () => {
    const fetchMock = installFetchMock();
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          connected: false,
          privyDid: null,
          walletAddress: null,
          hasPendingClaim: false,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          connected: true,
          privyDid: "did:privy:••••1234",
          walletAddress: "0x1111111111111111111111111111111111111111",
          hasPendingClaim: false,
        }),
      });

    render(<WalletUtilityStrip />);
    await screen.findByRole("region", { name: /wallet connection prompt/i });

    await act(async () => {
      window.dispatchEvent(new CustomEvent(WALLET_STATUS_EVENT));
    });

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: /wallet connection prompt/i })).not.toBeInTheDocument();
    });
  });
});
