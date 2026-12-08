import { act, render, screen } from "@testing-library/react";
import React from "react";
import { SpacetimeProvider, useSpacetime } from "@/contexts/SpacetimeContext";

let mockConfig: { uri: string; moduleName: string } | null = null;

jest.mock("@/lib/spacetime/config", () => ({
  SPACETIME_TOKEN_STORAGE_KEY: "wten.stdb.token",
  getSpacetimeConfig: () => mockConfig,
}));

jest.mock("@/utils/logger", () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }),
}));

interface MockIdentity {
  toHexString: () => string;
}

interface MockConnectionInstance {
  disconnect: jest.Mock;
}

type OnConnectHandler = (
  conn: MockConnectionInstance,
  identity: MockIdentity,
  token: string,
) => void;
type OnErrorHandler = (_ctx: unknown, error: Error) => void;
type OnDisconnectHandler = () => void;

let capturedOnConnect: OnConnectHandler | null = null;
const mockDisconnect = jest.fn();
const mockBuiltConn: MockConnectionInstance = { disconnect: mockDisconnect };
const mockBuild = jest.fn(() => mockBuiltConn);

const mockBuilder = {
  withUri: jest.fn().mockReturnThis(),
  withDatabaseName: jest.fn().mockReturnThis(),
  withToken: jest.fn().mockReturnThis(),
  onConnect: jest.fn((cb: OnConnectHandler) => {
    capturedOnConnect = cb;
    return mockBuilder;
  }),
  onConnectError: jest.fn((_cb: OnErrorHandler) => mockBuilder),
  onDisconnect: jest.fn((_cb: OnDisconnectHandler) => mockBuilder),
  build: mockBuild,
};

const mockBuilderFactory = jest.fn(() => mockBuilder);

jest.mock("@/lib/spacetime/generated", () => ({
  DbConnection: {
    builder: () => mockBuilderFactory(),
  },
}));

function StatusProbe() {
  const { status, identityHex, connection } = useSpacetime();
  return (
    <div
      data-testid="probe"
      data-status={status}
      data-identity={identityHex ?? ""}
      data-has-conn={connection ? "yes" : "no"}
    />
  );
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("SpacetimeProvider", () => {
  beforeEach(() => {
    mockConfig = null;
    capturedOnConnect = null;
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  it("stays disabled and skips building DbConnection when config is null", async () => {
    mockConfig = null;

    render(
      <SpacetimeProvider>
        <StatusProbe />
      </SpacetimeProvider>,
    );

    await flushMicrotasks();

    const probe = screen.getByTestId("probe");
    expect(probe.getAttribute("data-status")).toBe("disabled");
    expect(probe.getAttribute("data-has-conn")).toBe("no");
    expect(mockBuilderFactory).not.toHaveBeenCalled();
  });

  it("lazily imports DbConnection, connects, and disconnects on unmount", async () => {
    mockConfig = { uri: "ws://127.0.0.1:3001", moduleName: "wten_test" };

    const { unmount } = render(
      <SpacetimeProvider>
        <StatusProbe />
      </SpacetimeProvider>,
    );

    const probe = screen.getByTestId("probe");
    expect(probe.getAttribute("data-status")).toBe("connecting");

    await flushMicrotasks();

    expect(mockBuilderFactory).toHaveBeenCalledTimes(1);
    expect(mockBuilder.withUri).toHaveBeenCalledWith("ws://127.0.0.1:3001");
    expect(mockBuilder.withDatabaseName).toHaveBeenCalledWith("wten_test");
    expect(mockBuild).toHaveBeenCalledTimes(1);
    expect(capturedOnConnect).not.toBeNull();

    act(() => {
      capturedOnConnect?.(
        mockBuiltConn,
        { toHexString: () => "0xdeadbeef" },
        "tok_123",
      );
    });

    expect(probe.getAttribute("data-status")).toBe("connected");
    expect(probe.getAttribute("data-identity")).toBe("0xdeadbeef");
    expect(probe.getAttribute("data-has-conn")).toBe("yes");
    expect(window.localStorage.getItem("wten.stdb.token")).toBe("tok_123");

    unmount();
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it("does not build a connection if unmounted before the dynamic import resolves", async () => {
    mockConfig = { uri: "ws://127.0.0.1:3001", moduleName: "wten_test" };

    const { unmount } = render(
      <SpacetimeProvider>
        <StatusProbe />
      </SpacetimeProvider>,
    );

    // Unmount immediately before the lazy import promise microtask resolves
    unmount();
    await flushMicrotasks();

    expect(mockBuilderFactory).not.toHaveBeenCalled();
    expect(mockBuild).not.toHaveBeenCalled();
  });
});
